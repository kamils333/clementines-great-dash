// Persistent progress between runs (Nest Eggs, owned upgrades, unlocked achievements, best
// scores). Wrapped in try/catch so a browser that blocks localStorage (a strict file:// origin,
// for instance) degrades to an in-memory save instead of crashing the game.

import { STORAGE_KEY } from './config.js';

function defaultSave() {
  return {
    nestEggs: 0,
    ownedUpgrades: [],
    unlockedAchievements: [],
    bestScore: 0,
    bestDistance: 0,
    totalCorn: 0,
    escapes: 0,
    endlessUnlocked: false,
    endlessBestDistance: 0,
  };
}

let memoryFallback = null;

function readRaw() {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    return text ? JSON.parse(text) : null;
  } catch {
    return memoryFallback;
  }
}

function writeRaw(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    memoryFallback = data;
  }
}

export function loadSave() {
  const stored = readRaw();
  return { ...defaultSave(), ...(stored ?? {}) };
}

export function saveSave(save) {
  writeRaw(save);
}

export function grantNestEggs(save, amount) {
  save.nestEggs += amount;
  return save;
}

export function ownsUpgrade(save, upgradeId) {
  return save.ownedUpgrades.includes(upgradeId);
}

export function buyUpgrade(save, upgrade) {
  if (ownsUpgrade(save, upgrade.id) || save.nestEggs < upgrade.cost) return false;
  save.nestEggs -= upgrade.cost;
  save.ownedUpgrades.push(upgrade.id);
  saveSave(save);
  return true;
}

export function unlockAchievement(save, achievementId) {
  if (save.unlockedAchievements.includes(achievementId)) return false;
  save.unlockedAchievements.push(achievementId);
  return true;
}
