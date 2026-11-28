// Hazards and pickups: spawning them ahead of Clementine, sliding them toward her at the
// zone's running speed, and resolving what crossing her row means. A hurdle is beaten by
// jumping, an overhead hazard by ducking, and a blocker only by already standing in another
// lane — so dodging one is a standing choice, not a last-instant reflex alone.

import { HAZARD_KINDS, LANE_COUNT, PICKUPS, TURKEY_Y } from './config.js';
import { isDucking, isJumping } from './player.js';

const SPAWN_RANGE = 650;
const TOP_Y = 44;
const HIT_WINDOW = 20;
const PICKUP_CHANCE = 0.3;
const ACORN_CHANCE = 0.08;

let nextHazardId = 1;

export function hazardScreenY(entity, scrollDistance) {
  const ahead = entity.distance - scrollDistance;
  const t = 1 - ahead / SPAWN_RANGE;
  return TOP_Y + t * (TURKEY_Y - TOP_Y);
}

export function spawnHazard(zone, scrollDistance, playerLane, rng) {
  const def = zone.hazards[Math.floor(rng() * zone.hazards.length)];
  const lane = Math.floor(rng() * LANE_COUNT);
  return {
    id: nextHazardId++,
    type: 'hazard',
    kind: def.kind,
    label: def.label,
    lane,
    spawnLane: playerLane,
    distance: scrollDistance + SPAWN_RANGE,
    resolved: false,
  };
}

export function maybeSpawnPickup(scrollDistance, rng) {
  if (rng() > PICKUP_CHANCE) return null;
  const isAcorn = rng() < ACORN_CHANCE;
  return {
    id: nextHazardId++,
    type: 'pickup',
    kind: isAcorn ? 'acorn' : 'corn',
    lane: Math.floor(rng() * LANE_COUNT),
    distance: scrollDistance + SPAWN_RANGE,
    resolved: false,
  };
}

export function updateEntities(entities, scrollDistance) {
  for (let i = entities.length - 1; i >= 0; i--) {
    if (entities[i].distance - scrollDistance < -60) entities.splice(i, 1);
  }
}

function hazardAvoided(hazard, player) {
  if (hazard.kind === HAZARD_KINDS.BLOCKER) return hazard.lane !== player.lane;
  if (hazard.lane !== player.lane) return true;
  if (hazard.kind === HAZARD_KINDS.HURDLE) return isJumping(player);
  if (hazard.kind === HAZARD_KINDS.OVERHEAD) return isDucking(player);
  return false;
}

function isSkillfulDodge(hazard, player) {
  if (hazard.lane === player.lane) {
    if (hazard.kind === HAZARD_KINDS.HURDLE) return isJumping(player);
    if (hazard.kind === HAZARD_KINDS.OVERHEAD) return isDucking(player);
    return false;
  }
  return hazard.spawnLane === hazard.lane && hazard.lane !== player.lane;
}

export function resolveCollisions(entities, player, scrollDistance, options = {}) {
  const { cornMagnet = false, windowScale = 1, autoDodgeLabels = [] } = options;
  const window_ = HIT_WINDOW * windowScale;
  const events = { hit: null, dodged: [], collected: [] };
  for (const entity of entities) {
    if (entity.resolved) continue;
    const ahead = entity.distance - scrollDistance;
    if (Math.abs(ahead) > window_) continue;

    if (entity.type === 'pickup') {
      const laneMatches = entity.lane === player.lane || (cornMagnet && Math.abs(entity.lane - player.lane) === 1);
      if (laneMatches) {
        entity.resolved = true;
        events.collected.push(entity);
      }
      continue;
    }

    if (ahead > window_ * 0.5) continue; // not close enough yet to resolve a hazard
    entity.resolved = true;
    if (hazardAvoided(entity, player) || autoDodgeLabels.includes(entity.label)) {
      if (isSkillfulDodge(entity, player)) events.dodged.push(entity);
    } else {
      events.hit = entity;
    }
  }
  return events;
}
