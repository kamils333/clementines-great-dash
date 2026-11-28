// Checks a run's stats against every achievement's condition and returns the ids newly earned,
// so main.js can hand them to storage.js and screens.js can show the toast.

import { ACHIEVEMENTS, ZONE_CLEAR_ACHIEVEMENTS } from './config.js';
import { unlockAchievement } from './storage.js';

export function checkRunAchievements(save, runStats, highestZoneCleared, escaped) {
  const newlyUnlocked = [];
  const tryUnlock = (id) => {
    if (unlockAchievement(save, id)) newlyUnlocked.push(id);
  };

  tryUnlock('firstDash');

  for (let i = 0; i <= highestZoneCleared && i < ZONE_CLEAR_ACHIEVEMENTS.length; i++) {
    tryUnlock(ZONE_CLEAR_ACHIEVEMENTS[i]);
  }

  if (escaped) {
    tryUnlock('escapeArtist');
    if (runStats.livesLost === 0) tryUnlock('ironFeathers');
    if (runStats.closestGap < 20) tryUnlock('comeback');
  }

  if (runStats.anyZoneCleanRun) tryUnlock('noHitZone');
  if (save.totalCorn >= 100) tryUnlock('cornCollector');
  if (save.totalCorn >= 500) tryUnlock('cornBaron');
  if (runStats.dodgeCount >= 10) tryUnlock('nearMissMaster');
  if (save.endlessUnlocked) tryUnlock('endlessUnlocked');
  if (runStats.endless && runStats.distance >= 1000) tryUnlock('endlessThousand');

  return newlyUnlocked.map((id) => ACHIEVEMENTS.find((a) => a.id === id));
}
