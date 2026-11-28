// The title screen, the Nest Egg upgrade shop and the two end screens (Escaped / Caught), each
// with the buttons a mouse click or tap resolves against. getButtons() is the single source of
// truth for hit-testing so drawing and input never drift apart.

import { ACHIEVEMENTS, CANVAS_H, CANVAS_W, UPGRADES, ZONES } from './config.js';
import { ownsUpgrade } from './storage.js';
import { drawDecor, drawFarmer, drawPlayer } from './render.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(ctx, button, hovered) {
  ctx.save();
  ctx.fillStyle = hovered ? '#e8a23a' : '#c9742a';
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#4a2c14';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#2c1710';
  ctx.font = '700 17px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

function backdropGradient(ctx, from, to) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, from);
  grad.addColorStop(1, to);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

export function getTitleButtons(save) {
  const buttons = [
    { id: 'start', x: CANVAS_W / 2 - 110, y: 352, w: 220, h: 48, label: 'Start the Dash' },
    { id: 'upgrades', x: CANVAS_W / 2 - 170, y: 410, w: 160, h: 38, label: 'Nest Egg Shop' },
    { id: 'mute', x: CANVAS_W - 54, y: 14, w: 40, h: 32, label: '♪' },
  ];
  if (save.endlessUnlocked) {
    buttons.push({ id: 'endless', x: CANVAS_W / 2 + 10, y: 410, w: 160, h: 38, label: 'Endless Hayride' });
  }
  return buttons;
}

export function drawTitleScreen(ctx, save, muted) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  skyGrad.addColorStop(0, '#f7d9a8');
  skyGrad.addColorStop(0.55, '#eeb77e');
  skyGrad.addColorStop(1, '#c98f4e');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // sun
  const sunGlow = ctx.createRadialGradient(810, 90, 4, 810, 90, 90);
  sunGlow.addColorStop(0, 'rgba(255,224,150,0.9)');
  sunGlow.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(810, 90, 90, 0, Math.PI * 2);
  ctx.fill();

  // clouds drifting in the upper sky
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [cx, cy, s] of [[90, 60, 1], [360, 40, 0.75], [620, 70, 0.6], [900, 55, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 24 * s, cy + 4 * s, 22 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 22 * s, cy + 5 * s, 20 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // a pair of birds
  ctx.strokeStyle = 'rgba(80,50,26,0.55)';
  ctx.lineWidth = 2;
  for (const [bx, by] of [[470, 50], [510, 68], [545, 48]]) {
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + 4);
    ctx.quadraticCurveTo(bx, by - 6, bx + 9, by + 4);
    ctx.stroke();
  }
  ctx.restore();

  // distant farm buildings and tree line
  ctx.save();
  ctx.globalAlpha = 0.5;
  drawDecor(ctx, 'barn', 110, 420, 1.1);
  drawDecor(ctx, 'beehive', 180, 432, 1.6);
  drawDecor(ctx, 'appleTree', 700, 420, 0.9);
  drawDecor(ctx, 'appleTree', 790, 430, 0.7);
  drawDecor(ctx, 'haybale', 610, 440, 0.8);
  drawDecor(ctx, 'haybale', 850, 442, 0.8);
  ctx.restore();

  ctx.strokeStyle = 'rgba(90,58,26,0.6)';
  ctx.lineWidth = 4;
  for (let x = 20; x < CANVAS_W; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x, 436);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(10, 450);
  ctx.lineTo(CANVAS_W - 10, 450);
  ctx.stroke();

  ctx.fillStyle = 'rgba(60,34,16,0.18)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(80 + i * 190, 500, 70, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.fillStyle = 'rgba(28,18,10,0.42)';
  roundRect(ctx, 100, 96, CANVAS_W - 200, 208, 18);
  ctx.fill();
  ctx.restore();

  // hero illustration: Clementine fleeing Farmer Pruitt, drawn with the real game sprites,
  // off to one side so neither the text panel nor the buttons ever cover her
  const heroPlayer = { x: 235, jumpT: 0, ducking: false, duckT: 0, hitFlashT: 0, waddlePhase: performance.now() / 90 };
  const heroFarmer = { gap: 60, lungePhase: performance.now() / 180, dialogueLine: '', dialogueT: 0 };
  drawFarmer(ctx, heroFarmer, heroPlayer.x, 1.35);
  drawPlayer(ctx, heroPlayer, 1.35);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3da';
  ctx.font = '800 52px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText("Clementine's Great Dash", CANVAS_W / 2, 152);
  ctx.font = '600 19px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffe4b8';
  ctx.fillText('A Thistledown Farm turkey escape, coop yard to kitchen door', CANVAS_W / 2, 184);

  ctx.font = '500 14px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff3da';
  ctx.fillText('Arrows / WASD to switch lanes, jump and duck · click to jump · click a button to choose', CANVAS_W / 2, 256);

  ctx.font = '600 15px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(
    `Best score ${save.bestScore} · Escapes ${save.escapes} · Achievements ${save.unlockedAchievements.length}/${ACHIEVEMENTS.length}`,
    CANVAS_W / 2,
    284,
  );
  ctx.textAlign = 'left';

  for (const button of getTitleButtons(save)) drawButton(ctx, button, false);
  ctx.save();
  ctx.fillStyle = '#2c1710';
  ctx.font = '700 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(muted ? '♪✕' : '♪', CANVAS_W - 34, 34);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function getUpgradeButtons(save) {
  const buttons = [{ id: 'back', x: 24, y: CANVAS_H - 60, w: 120, h: 40, label: 'Back' }];
  UPGRADES.forEach((upgrade, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 70 + col * 420;
    const y = 120 + row * 70;
    const owned = ownsUpgrade(save, upgrade.id);
    buttons.push({
      id: `buy:${upgrade.id}`,
      x: x + 300,
      y: y + 6,
      w: 100,
      h: 34,
      label: owned ? 'Owned' : `${upgrade.cost}`,
      disabled: owned || save.nestEggs < upgrade.cost,
    });
  });
  return buttons;
}

export function drawUpgradesScreen(ctx, save) {
  backdropGradient(ctx, '#2c1d16', '#4a3022');
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '800 30px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('Nest Egg Shop', 70, 60);
  ctx.font = '600 16px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(`Nest Eggs: ${save.nestEggs}`, 70, 88);

  UPGRADES.forEach((upgrade, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 70 + col * 420;
    const y = 120 + row * 70;
    const owned = ownsUpgrade(save, upgrade.id);

    ctx.fillStyle = owned ? 'rgba(127,191,90,0.18)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, y, 400, 58, 10);
    ctx.fill();

    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 16px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillText(upgrade.name, x + 14, y + 22);
    ctx.font = '500 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillStyle = '#d9c7a8';
    ctx.fillText(upgrade.desc, x + 14, y + 42);
  });

  for (const button of getUpgradeButtons(save)) drawButton(ctx, button, false);
}

export function getEndButtons() {
  return [
    { id: 'restart', x: CANVAS_W / 2 - 170, y: 430, w: 160, h: 46, label: 'Run Again' },
    { id: 'menu', x: CANVAS_W / 2 + 10, y: 430, w: 160, h: 46, label: 'Main Menu' },
  ];
}

export function drawEndScreen(ctx, result, stats, newlyUnlocked, save) {
  if (result === 'escaped') {
    backdropGradient(ctx, '#2a4a2e', '#16281a');
  } else {
    backdropGradient(ctx, '#4a2c1a', '#241209');
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = result === 'escaped' ? '#d9f0c9' : '#f0c9b8';
  ctx.font = '800 44px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(result === 'escaped' ? 'Escaped to Bramble Woods!' : 'Caught! Gobble, gobble...', CANVAS_W / 2, 110);

  ctx.font = '500 16px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#efe6d8';
  ctx.fillText(
    result === 'escaped'
      ? 'Clementine slips through the fence gap, safe for another Thanksgiving.'
      : "Farmer Pruitt's hand closes just shy of the back door. Maybe next year, bird.",
    CANVAS_W / 2,
    140,
  );

  ctx.font = '600 18px "Trebuchet MS", "Segoe UI", sans-serif';
  const lines = [
    `Score ${Math.floor(stats.score)}  ·  Distance ${Math.floor(stats.distance)}`,
    `Corn gathered ${stats.cornThisRun}  ·  Zones cleared ${stats.zonesCleared}/${ZONES.length}`,
    `Lives lost ${stats.livesLost}  ·  Clean dodges ${stats.dodgeCount}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, 190 + i * 26));

  if (newlyUnlocked.length > 0) {
    ctx.font = '700 15px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText('New achievements unlocked:', CANVAS_W / 2, 280);
    ctx.font = '500 14px "Trebuchet MS", "Segoe UI", sans-serif';
    newlyUnlocked.slice(0, 4).forEach((a, i) => {
      ctx.fillText(`★ ${a.name}`, CANVAS_W / 2, 302 + i * 20);
    });
  }

  ctx.font = '600 15px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#d9c7a8';
  ctx.fillText(`Nest Eggs earned this run: ${stats.nestEggEarned}  ·  Total: ${save.nestEggs}`, CANVAS_W / 2, 400);
  ctx.textAlign = 'left';

  for (const button of getEndButtons()) drawButton(ctx, button, false);
}
