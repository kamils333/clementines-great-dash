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
    run.scrollDistance = 10400; // well inside Kitchen Threshold (9690-11190)
    run.score = 3140;
    run.cornThisRun = 24;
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

  if (params.shot === 'patch') {
    startRun(false);
    const run = gs.run;
    run.scrollDistance = 3100; // mid Hollowgourd Pumpkin Patch (2660-3660)
    run.score = 980;
    run.cornThisRun = 11;
    run.lives = 3;
    run.farmer.gap = 230;
    run.farmer.dialogueLine = "Don't trip on my gourds now!";
    run.farmer.dialogueT = 3;
    run.entities = [
      { id: 9101, type: 'hazard', kind: 'overhead', label: 'scarecrow swipe', lane: 0, spawnLane: 0, distance: run.scrollDistance + 210, resolved: false },
      { id: 9102, type: 'hazard', kind: 'hurdle', label: 'pumpkin', lane: 2, spawnLane: 2, distance: run.scrollDistance + 280, resolved: false },
      { id: 9103, type: 'hazard', kind: 'blocker', label: 'pumpkin cart', lane: 1, spawnLane: 1, distance: run.scrollDistance + 440, resolved: false },
      { id: 9104, type: 'pickup', kind: 'acorn', lane: 1, distance: run.scrollDistance + 150, resolved: false },
    ];
    return;
  }

  if (params.shot === 'escaped') {
    startRun(false);
    const run = gs.run;
    run.scrollDistance = 11190;
    run.score = 4920;
    run.cornThisRun = 34;
    run.livesLost = 1;
    run.dodgeCount = 22;
    run.nestEggEarned = 44;
    run.highestZoneCleared = 9;
    context.endRun('escaped');
    return;
  }
}
