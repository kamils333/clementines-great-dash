// A debug helper, not part of play: reading ?shot=<name> from the URL lets a screenshot be set
// up on a real running instance of the game (a hazard placed exactly where it reads best, the
// farmer at the gap that tells the story) without touching how an ordinary player experiences
// it. Every shot still runs the real render, player, farmer and hazard code; nothing here draws
// anything of its own.

export function readShotParams() {
  const url = new URL(window.location.href);
  const shot = url.searchParams.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(url.searchParams.get('seed') ?? '1') };
}

export function applyShotPreset(params, context) {
  const { gs, startRun, SCREENS } = context;

  if (params.shot === 'title') {
    gs.screen = SCREENS.TITLE;
    return;
  }

  if (params.shot === 'chase') {
    startRun(false);
    const run = gs.run;
    run.scrollDistance = 6050;
    run.score = 2140;
    run.cornThisRun = 18;
    run.lives = 1;
    run.farmer.gap = 150;
    run.farmer.dialogueLine = 'This is it, bird, dinner time!';
    run.farmer.dialogueT = 3;
    run.entities = [
      { id: 9001, type: 'hazard', kind: 'overhead', label: 'carving knife', lane: 1, spawnLane: 1, distance: run.scrollDistance + 230, resolved: false },
      { id: 9002, type: 'pickup', kind: 'corn', lane: 0, distance: run.scrollDistance + 160, resolved: false },
      { id: 9003, type: 'hazard', kind: 'hurdle', label: 'hot tray', lane: 2, spawnLane: 2, distance: run.scrollDistance + 420, resolved: false },
    ];
    return;
  }

  if (params.shot === 'garden') {
    startRun(false);
    const run = gs.run;
    run.scrollDistance = 2280;
    run.score = 640;
    run.cornThisRun = 7;
    run.lives = 3;
    run.farmer.gap = 210;
    run.farmer.dialogueLine = 'Not through my garden you don’t!';
    run.farmer.dialogueT = 3;
    run.entities = [
      { id: 9101, type: 'hazard', kind: 'overhead', label: 'scarecrow swipe', lane: 0, spawnLane: 0, distance: run.scrollDistance + 210, resolved: false },
      { id: 9102, type: 'hazard', kind: 'hurdle', label: 'pumpkin', lane: 2, spawnLane: 2, distance: run.scrollDistance + 280, resolved: false },
      { id: 9103, type: 'pickup', kind: 'acorn', lane: 1, distance: run.scrollDistance + 150, resolved: false },
    ];
    return;
  }

  if (params.shot === 'escaped') {
    startRun(false);
    const run = gs.run;
    run.scrollDistance = 7000;
    run.score = 3380;
    run.cornThisRun = 24;
    run.livesLost = 1;
    run.dodgeCount = 14;
    run.nestEggEarned = 30;
    run.highestZoneCleared = 5;
    context.endRun('escaped');
    return;
  }
}
