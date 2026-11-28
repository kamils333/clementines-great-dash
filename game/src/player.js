// Clementine the turkey: lane position, the jump/duck arcs that dodge hurdles and overhead
// hazards, and the hit-flash that follows a bad dodge. hazards.js reads isJumping/isDucking to
// decide what a hazard's reach actually touches.

import { LANE_COUNT, LANE_X } from './config.js';

const LANE_SLIDE_SPEED = 10; // lanes per second of easing, not a literal speed
const BASE_JUMP_DURATION = 0.46;
const BASE_DUCK_DURATION = 0.5;
const HIT_FLASH_DURATION = 0.9;

export function createPlayer() {
  return {
    lane: 1,
    x: LANE_X[1],
    jumpT: 0,
    jumpDuration: BASE_JUMP_DURATION,
    ducking: false,
    duckT: 0,
    duckDuration: BASE_DUCK_DURATION,
    hitFlashT: 0,
    waddlePhase: 0,
    shieldedThisRun: false,
  };
}

export function isJumping(player) {
  return player.jumpT > 0;
}

export function isDucking(player) {
  return player.ducking && player.duckT > 0;
}

export function isInvincibleFlash(player) {
  return player.hitFlashT > 0;
}

export function applySpeedUpgrades(player, ownsQuickWings) {
  const factor = ownsQuickWings ? 0.72 : 1;
  player.jumpDuration = BASE_JUMP_DURATION * factor;
  player.duckDuration = BASE_DUCK_DURATION * factor;
}

export function movePlayerLeft(player) {
  player.lane = Math.max(0, player.lane - 1);
}

export function movePlayerRight(player) {
  player.lane = Math.min(LANE_COUNT - 1, player.lane + 1);
}

export function startJump(player) {
  if (isJumping(player) || isDucking(player)) return;
  player.jumpT = player.jumpDuration;
}

export function startDuck(player) {
  if (isJumping(player) || isDucking(player)) return;
  player.ducking = true;
  player.duckT = player.duckDuration;
}

export function flashHit(player) {
  player.hitFlashT = HIT_FLASH_DURATION;
}

export function jumpProgress(player) {
  if (!isJumping(player)) return 0;
  const elapsed = player.jumpDuration - player.jumpT;
  return elapsed / player.jumpDuration;
}

export function updatePlayer(player, dt) {
  const targetX = LANE_X[player.lane];
  player.x += (targetX - player.x) * Math.min(1, LANE_SLIDE_SPEED * dt);

  if (player.jumpT > 0) {
    player.jumpT = Math.max(0, player.jumpT - dt);
  }
  if (player.ducking) {
    player.duckT = Math.max(0, player.duckT - dt);
    if (player.duckT === 0) player.ducking = false;
  }
  if (player.hitFlashT > 0) {
    player.hitFlashT = Math.max(0, player.hitFlashT - dt);
  }
  player.waddlePhase += dt * 9;
}
