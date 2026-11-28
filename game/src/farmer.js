// Farmer Pruitt: the gap he keeps behind Clementine, in world units, and the speech bubble he
// shouts when he closes in. The gap is the game's tension meter as well as its difficulty curve:
// it drains on its own, drops hard on a hit and creeps back up on a clean dodge or a kernel of
// corn, and hitting zero means Pruitt's hand closes on the bird.

import {
  BASE_CATCHUP_PER_SEC,
  CORN_GAP_BONUS,
  DODGE_GAP_BONUS,
  HIT_GAP_PENALTY,
  MAX_GAP,
  ZONE_CATCHUP_STEP,
} from './config.js';

export function createFarmer(startGap) {
  return {
    gap: startGap,
    dialogueLine: '',
    dialogueT: 0,
    lungePhase: 0,
    closestGapThisRun: startGap,
  };
}

// 0 when Pruitt is at his farthest, 1 when he is right on Clementine's heels: render.js uses
// this to decide how much of him has risen into view from the bottom edge of the screen.
export function farmerProximityFraction(farmer) {
  const t = Math.max(0, Math.min(1, farmer.gap / MAX_GAP));
  return 1 - t;
}

export function isFarmerLunging(farmer) {
  return farmer.gap < 90;
}

export function applyHit(farmer, gapPenaltyScale) {
  farmer.gap = Math.max(0, farmer.gap - HIT_GAP_PENALTY * gapPenaltyScale);
  farmer.closestGapThisRun = Math.min(farmer.closestGapThisRun, farmer.gap);
}

export function applyDodgeBonus(farmer) {
  farmer.gap = Math.min(MAX_GAP, farmer.gap + DODGE_GAP_BONUS);
}

export function applyCornBonus(farmer) {
  farmer.gap = Math.min(MAX_GAP, farmer.gap + CORN_GAP_BONUS);
}

export function updateFarmer(farmer, dt, zoneIndex, urgencyMultiplier = 1) {
  const catchUpRate = (BASE_CATCHUP_PER_SEC + zoneIndex * ZONE_CATCHUP_STEP) * urgencyMultiplier;
  farmer.gap = Math.max(0, farmer.gap - catchUpRate * dt);
  farmer.closestGapThisRun = Math.min(farmer.closestGapThisRun, farmer.gap);
  farmer.lungePhase += dt * (isFarmerLunging(farmer) ? 10 : 3);
  if (farmer.dialogueT > 0) farmer.dialogueT -= dt;
}

export function hasFarmerCaughtUp(farmer) {
  return farmer.gap <= 0;
}

export function speakDialogue(farmer, line, duration = 2.4) {
  farmer.dialogueLine = line;
  farmer.dialogueT = duration;
}
