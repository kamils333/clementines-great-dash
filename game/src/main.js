// The game loop and state machine for Clementine's Great Dash: title screen, the Nest Egg
// shop, the run itself and the Escaped/Caught end screens, each wired to the modules that own
// their own piece (player.js, farmer.js, hazards.js, zones.js, render.js, screens.js).

import * as audio from './audio.js';
import {
  CANVAS_H,
  CANVAS_W,
  MAX_GAP,
  START_GAP,
  START_LIVES,
  TOTAL_FARM_DISTANCE,
  UPGRADES,
  ZONES,
} from './config.js';
import {
  applyCornBonus,
  applyDodgeBonus,
  applyHit,
  createFarmer,
  hasFarmerCaughtUp,
  speakDialogue,
  updateFarmer,
} from './farmer.js';
import { maybeSpawnPickup, resolveCollisions, spawnHazard, updateEntities } from './hazards.js';
import { createInput, hitTestButton } from './input.js';
import {
  createPlayer,
  applySpeedUpgrades,
  flashHit,
  movePlayerLeft,
  movePlayerRight,
  startDuck,
  startJump,
  updatePlayer,
} from './player.js';
import { createRng } from './random.js';
import {
  drawBackground,
  drawFarmer,
  drawHazard,
  drawHud,
  drawPickup,
  drawPlayer,
  drawSpeechBubble,
} from './render.js';
import {
  drawEndScreen,
  drawTitleScreen,
  drawUpgradesScreen,
  getEndButtons,
  getTitleButtons,
  getUpgradeButtons,
} from './screens.js';
import { buyUpgrade, loadSave, ownsUpgrade, saveSave } from './storage.js';
import { checkRunAchievements } from './achievements.js';
import { readShotParams, applyShotPreset } from './shots.js';
import { hasReachedEscape, spawnIntervalForDistance, speedForDistance, zoneForDistance, zoneIndexForDistance } from './zones.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const save = loadSave();
const input = createInput(canvas);

const SCREENS = { TITLE: 'title', PLAYING: 'playing', UPGRADES: 'upgrades', END: 'end' };

const gs = {
  screen: SCREENS.TITLE,
  endResult: null,
  newlyUnlocked: [],
};

function activeUpgrades() {
  return {
    extraFeather: ownsUpgrade(save, 'extraFeather'),
    headStart: ownsUpgrade(save, 'headStart'),
    cornMagnet: ownsUpgrade(save, 'cornMagnet'),
    thickPlumage: ownsUpgrade(save, 'thickPlumage'),
    quickWings: ownsUpgrade(save, 'quickWings'),
    luckyFeather: ownsUpgrade(save, 'luckyFeather'),
    earlyWarning: ownsUpgrade(save, 'earlyWarning'),
    sureFooting: ownsUpgrade(save, 'sureFooting'),
    goldenBeak: ownsUpgrade(save, 'goldenBeak'),
    braveHeart: ownsUpgrade(save, 'braveHeart'),
  };
}

function startRun(endless) {
  const upgrades = activeUpgrades();
  const startGap = Math.min(
    MAX_GAP,
    START_GAP + (upgrades.headStart ? 100 : 0) + (upgrades.braveHeart ? 50 : 0),
  );

  gs.run = {
    endless,
    player: createPlayer(),
    farmer: createFarmer(startGap),
    entities: [],
    scrollDistance: 0,
    spawnClock: 0,
    score: 0,
    cornThisRun: 0,
    nestEggEarned: 0,
    lives: START_LIVES + (upgrades.extraFeather ? 1 : 0),
    maxLives: START_LIVES + (upgrades.extraFeather ? 1 : 0),
    dodgeCount: 0,
    livesLost: 0,
    closestGap: startGap,
    currentZoneId: ZONES[0].id,
    hitsInCurrentZone: 0,
    anyZoneCleanRun: false,
    highestZoneCleared: -1,
    thickPlumageUsed: false,
    upgrades,
    rng: createRng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0),
  };
  applySpeedUpgrades(gs.run.player, upgrades.quickWings);
  gs.screen = SCREENS.PLAYING;
  audio.resumeAudio();
}

function gapPenaltyScaleFor(upgrades) {
  return upgrades.braveHeart ? 0.8 : 1;
}

function autoDodgeLabelsFor(upgrades) {
  return upgrades.sureFooting ? ['sprinkler spray'] : [];
}

function windowScaleFor(upgrades) {
  return upgrades.earlyWarning ? 1.25 : 1;
}

function endRun(result) {
  const run = gs.run;
  gs.endResult = result;
  save.totalCorn += run.cornThisRun;
  save.nestEggs += run.nestEggEarned;
  save.bestScore = Math.max(save.bestScore, Math.floor(run.score));
  save.bestDistance = Math.max(save.bestDistance, Math.floor(run.scrollDistance));
  if (result === 'escaped') {
    save.escapes += 1;
    if (!save.endlessUnlocked) save.endlessUnlocked = true;
  }
  if (run.endless) {
    save.endlessBestDistance = Math.max(save.endlessBestDistance, Math.floor(run.scrollDistance));
  }

  const stats = {
    score: run.score,
    distance: run.scrollDistance,
    cornThisRun: run.cornThisRun,
    zonesCleared: Math.min(ZONES.length, run.highestZoneCleared + 1),
    livesLost: run.livesLost,
    dodgeCount: run.dodgeCount,
    closestGap: run.closestGap,
    nestEggEarned: run.nestEggEarned,
    anyZoneCleanRun: run.anyZoneCleanRun,
    endless: run.endless,
  };
  gs.newlyUnlocked = checkRunAchievements(save, stats, run.highestZoneCleared, result === 'escaped');
  gs.endStats = stats;
  saveSave(save);

  if (result === 'escaped') audio.playVictoryFanfare();
  else audio.playCaughtSting();

  gs.screen = SCREENS.END;
}

function updateZoneTracking(run) {
  const zoneIndex = Math.max(0, zoneIndexForDistance(run.scrollDistance));
  const zone = ZONES[zoneIndex];
  if (zone.id !== run.currentZoneId) {
    if (run.hitsInCurrentZone === 0) run.anyZoneCleanRun = true;
    run.currentZoneId = zone.id;
    run.hitsInCurrentZone = 0;
    run.highestZoneCleared = Math.max(run.highestZoneCleared, zoneIndex - 1);
    if (!run.endless) audio.playGobble();
  }
}

function updatePlaying(dt) {
  const run = gs.run;
  const zone = zoneForDistance(run.scrollDistance);
  const zoneIndex = Math.max(0, zoneIndexForDistance(run.scrollDistance));
  const speed = speedForDistance(run.scrollDistance, run.endless);

  run.scrollDistance += speed * dt;
  run.score += speed * dt * 0.05;
  updatePlayer(run.player, dt);

  const urgency = run.lives <= 0 ? 3 : run.lives === 1 ? 1.6 : 1;
  updateFarmer(run.farmer, dt, zoneIndex, urgency);
  run.closestGap = Math.min(run.closestGap, run.farmer.gap);

  run.spawnClock -= dt;
  if (run.spawnClock <= 0) {
    run.entities.push(spawnHazard(zone, run.scrollDistance, run.player.lane, run.rng));
    const pickup = maybeSpawnPickup(run.scrollDistance, run.rng);
    if (pickup) run.entities.push(pickup);
    run.spawnClock = spawnIntervalForDistance(run.scrollDistance, run.endless);
  }

  const events = resolveCollisions(run.entities, run.player, run.scrollDistance, {
    cornMagnet: run.upgrades.cornMagnet,
    windowScale: windowScaleFor(run.upgrades),
    autoDodgeLabels: autoDodgeLabelsFor(run.upgrades),
  });
  updateEntities(run.entities, run.scrollDistance);

  for (const pickup of events.collected) {
    if (pickup.kind === 'acorn') {
      run.score += 60;
      run.nestEggEarned += 4;
      audio.playAcornChime();
    } else {
      const goldenBeak = run.upgrades.goldenBeak ? 1.25 : 1;
      run.score += 15 * goldenBeak;
      run.cornThisRun += 1;
      run.nestEggEarned += 1;
      audio.playCornChime();
    }
    applyCornBonus(run.farmer);
  }

  for (const dodge of events.dodged) {
    void dodge;
    run.dodgeCount += 1;
    applyDodgeBonus(run.farmer);
  }

  if (events.hit) {
    let absorbed = false;
    if (run.upgrades.thickPlumage && !run.thickPlumageUsed) {
      run.thickPlumageUsed = true;
      absorbed = true;
    } else if (run.upgrades.luckyFeather && Math.random() < 0.1) {
      absorbed = true;
    }
    if (!absorbed) {
      run.lives = Math.max(0, run.lives - 1);
      run.livesLost += 1;
      run.hitsInCurrentZone += 1;
      applyHit(run.farmer, gapPenaltyScaleFor(run.upgrades));
      flashHit(run.player);
      audio.playHitThud();
    }
  }

  updateZoneTracking(run);

  if (run.farmer.dialogueT <= 0 && Math.random() < dt * 0.25) {
    speakDialogue(run.farmer, zone.dialogue[Math.floor(Math.random() * zone.dialogue.length)]);
  }

  if (hasFarmerCaughtUp(run.farmer)) {
    endRun('caught');
    return;
  }
  if (!run.endless && hasReachedEscape(run.scrollDistance)) {
    run.highestZoneCleared = ZONES.length - 1;
    endRun('escaped');
  }
}

function renderPlaying() {
  const run = gs.run;
  const zone = zoneForDistance(run.scrollDistance);
  drawBackground(ctx, zone, run.scrollDistance);
  for (const entity of run.entities) {
    if (entity.type === 'pickup') drawPickup(ctx, entity, run.scrollDistance);
    else drawHazard(ctx, entity, run.scrollDistance);
  }
  drawFarmer(ctx, run.farmer, run.player.x);
  drawPlayer(ctx, run.player, 1.15);
  if (run.farmer.dialogueT > 0) {
    drawSpeechBubble(ctx, run.farmer.dialogueLine, run.player.x, 300);
  }
  const zoneIndex = Math.max(0, zoneIndexForDistance(run.scrollDistance));
  const wrapped = run.scrollDistance % TOTAL_FARM_DISTANCE;
  drawHud(ctx, {
    score: run.score,
    cornThisRun: run.cornThisRun,
    nestEggs: save.nestEggs,
    lives: run.lives,
    maxLives: run.maxLives,
    farmProgress: (wrapped - zone.distanceStart) / (zone.distanceEnd - zone.distanceStart),
    zoneName: zone.name,
    endless: run.endless,
    lap: Math.floor(run.scrollDistance / TOTAL_FARM_DISTANCE),
    farmerGap: run.farmer.gap,
    maxGap: MAX_GAP,
  });
  void zoneIndex;
}

function handleButtonClick(id) {
  audio.playUiClick();
  if (gs.screen === SCREENS.TITLE) {
    if (id === 'start') startRun(false);
    else if (id === 'endless') startRun(true);
    else if (id === 'upgrades') gs.screen = SCREENS.UPGRADES;
    else if (id === 'mute') audio.toggleMute();
  } else if (gs.screen === SCREENS.UPGRADES) {
    if (id === 'back') gs.screen = SCREENS.TITLE;
    else if (id.startsWith('buy:')) {
      const upgradeId = id.slice(4);
      const upgrade = UPGRADES.find((u) => u.id === upgradeId);
      if (upgrade) buyUpgrade(save, upgrade);
    }
  } else if (gs.screen === SCREENS.END) {
    if (id === 'restart') startRun(false);
    else if (id === 'menu') gs.screen = SCREENS.TITLE;
  }
}

input.onPointer((x, y) => {
  if (gs.screen === SCREENS.PLAYING) {
    startJump(gs.run.player);
    audio.resumeAudio();
    return;
  }
  const buttons =
    gs.screen === SCREENS.TITLE
      ? getTitleButtons(save)
      : gs.screen === SCREENS.UPGRADES
        ? getUpgradeButtons(save)
        : gs.screen === SCREENS.END
          ? getEndButtons()
          : [];
  for (const button of buttons) {
    if (button.disabled) continue;
    if (hitTestButton(x, y, button)) {
      handleButtonClick(button.id);
      break;
    }
  }
});

input.onAction((action) => {
  if (gs.screen === SCREENS.TITLE && (action === 'jump' || action === 'left' || action === 'right')) {
    startRun(false);
    return;
  }
  if (gs.screen !== SCREENS.PLAYING) return;
  const player = gs.run.player;
  if (action === 'left') movePlayerLeft(player);
  else if (action === 'right') movePlayerRight(player);
  else if (action === 'jump') startJump(player);
  else if (action === 'duck') startDuck(player);
  audio.resumeAudio();
});

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (gs.screen === SCREENS.PLAYING) {
    updatePlaying(dt);
    if (gs.screen === SCREENS.PLAYING) renderPlaying();
    else if (gs.screen === SCREENS.END) {
      renderPlaying();
      drawEndScreen(ctx, gs.endResult, gs.endStats, gs.newlyUnlocked, save);
    }
  } else if (gs.screen === SCREENS.TITLE) {
    drawTitleScreen(ctx, save, audio.isMuted());
  } else if (gs.screen === SCREENS.UPGRADES) {
    drawUpgradesScreen(ctx, save);
  } else if (gs.screen === SCREENS.END) {
    drawEndScreen(ctx, gs.endResult, gs.endStats, gs.newlyUnlocked, save);
  }

  requestAnimationFrame(frame);
}

const shotParams = readShotParams();
if (shotParams) {
  applyShotPreset(shotParams, { gs, save, startRun, endRun, SCREENS, canvas });
}

if (new URL(window.location.href).searchParams.get('debug') === '1') {
  window.__clementineDebug = { gs, save, SCREENS };
}

requestAnimationFrame(frame);
