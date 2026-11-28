// Which zone Clementine is in right now, and the running speed and spawn pace that come with
// it. Endless Hayride loops back to the Coop Yard with every lap faster than the last, so the
// farm never runs out of ground to cover.

import { TOTAL_FARM_DISTANCE, ZONES } from './config.js';

export function zoneForDistance(distance) {
  const wrapped = distance % TOTAL_FARM_DISTANCE;
  for (const zone of ZONES) {
    if (wrapped >= zone.distanceStart && wrapped < zone.distanceEnd) return zone;
  }
  return ZONES[ZONES.length - 1];
}

export function zoneIndexForDistance(distance) {
  const wrapped = distance % TOTAL_FARM_DISTANCE;
  return ZONES.findIndex((zone) => wrapped >= zone.distanceStart && wrapped < zone.distanceEnd);
}

export function lapCountForDistance(distance) {
  return Math.floor(distance / TOTAL_FARM_DISTANCE);
}

export function zoneProgress(distance) {
  const wrapped = distance % TOTAL_FARM_DISTANCE;
  const zone = zoneForDistance(distance);
  return (wrapped - zone.distanceStart) / (zone.distanceEnd - zone.distanceStart);
}

// Tuned so the last zone (Kitchen Threshold, index 9) lands on the same speed and spawn
// pace the old 6-zone farm's Kitchen Threshold (index 5) had, however many zones ZONES holds.
const FINAL_ZONE_INDEX = ZONES.length - 1;
const SPEED_STEP = (350 - 230) / FINAL_ZONE_INDEX;
const SPAWN_STEP = (1.05 - 0.7) / FINAL_ZONE_INDEX;

export function speedForDistance(distance, endless) {
  const zoneIndex = Math.max(0, zoneIndexForDistance(distance));
  const lap = endless ? lapCountForDistance(distance) : 0;
  const base = 230 + zoneIndex * SPEED_STEP;
  const lapBoost = lap * 30;
  return Math.min(620, base + lapBoost);
}

export function spawnIntervalForDistance(distance, endless) {
  const zoneIndex = Math.max(0, zoneIndexForDistance(distance));
  const lap = endless ? lapCountForDistance(distance) : 0;
  const base = 1.05 - zoneIndex * SPAWN_STEP - lap * 0.08;
  return Math.max(0.42, base);
}

export function hasReachedEscape(distance) {
  return distance >= TOTAL_FARM_DISTANCE;
}
