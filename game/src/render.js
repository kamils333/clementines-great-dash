// Every pixel of the running game: the zone's sky and ground, the margin set-dressing that
// names each zone at a glance, Clementine and Farmer Pruitt, every hazard and pickup, and the
// HUD (score, distance to Bramble Woods, lives and the tension meter that is Pruitt's gap).

import { CANVAS_H, CANVAS_W, HAZARD_KINDS, LANE_X, TOTAL_FARM_DISTANCE, TURKEY_Y } from './config.js';
import { hazardScreenY } from './hazards.js';
import { isDucking, isInvincibleFlash, isJumping, jumpProgress } from './player.js';
import { farmerProximityFraction, isFarmerLunging } from './farmer.js';

const DECOR_COLORS = {
  fencePost: '#8a6a3a',
  haybale: '#d9b35a',
  puddle: '#7fb0c9',
  barn: '#a33b2e',
  pitchfork: '#7a5a34',
  bucket: '#9aa0a6',
  scarecrow: '#c9a24a',
  pumpkinPatch: '#d9752a',
  sprinkler: '#6a8caa',
  appleTree: '#4f7a3a',
  beehive: '#caa23a',
  lowBranch: '#4f7a3a',
  porchLight: '#f0c96a',
  laundryLine: '#d9d3c4',
  flowerPots: '#c96a3a',
  ovenGlow: '#e8762f',
  potSteam: '#e8e8e8',
  carvingKnife: '#c9ccd0',
  cornStalk: '#c9b23a',
  crowPerch: '#3a2e1c',
  wheelbarrow: '#9a5a2e',
  lanternGlow: '#f0c25a',
  reeds: '#6a8a4a',
  lilyPad: '#4a7a4a',
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function drawBackground(ctx, zone, worldDistance) {
  const [skyTop, skyBottom] = zone.sky;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, TURKEY_Y + 40);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(1, skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, TURKEY_Y + 40);

  ctx.fillStyle = zone.ground;
  ctx.fillRect(0, TURKEY_Y + 40, CANVAS_W, CANVAS_H - TURKEY_Y - 40);

  ctx.strokeStyle = zone.groundLine;
  ctx.lineWidth = 3;
  for (const laneX of LANE_X) {
    ctx.beginPath();
    ctx.moveTo(laneX - 118, 44);
    ctx.lineTo(laneX - 160, TURKEY_Y + 70);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(laneX + 118, 44);
    ctx.lineTo(laneX + 160, TURKEY_Y + 70);
    ctx.stroke();
  }

  drawMarginDecorations(ctx, zone, worldDistance);
}

function drawMarginDecorations(ctx, zone, worldDistance) {
  const rowSpacing = 118;
  const scrollOffset = (worldDistance * 0.4) % rowSpacing;
  const rows = Math.ceil(CANVAS_H / rowSpacing) + 1;
  for (let i = 0; i < rows; i++) {
    const y = -scrollOffset + i * rowSpacing + 20;
    drawDecor(ctx, zone.decorations[i % zone.decorations.length], 46, y, 0.72);
    drawDecor(ctx, zone.decorations[(i + 2) % zone.decorations.length], CANVAS_W - 46, y, 0.72);
  }

  // smaller ground clutter in the gaps between lanes, on its own slower scroll so it never
  // lines up with the margins and the ground never reads as two empty gutters either side
  const innerSpacing = 150;
  const innerOffset = (worldDistance * 0.4) % innerSpacing;
  const innerRows = Math.ceil(CANVAS_H / innerSpacing) + 1;
  const innerX = [(LANE_X[0] + LANE_X[1]) / 2, (LANE_X[1] + LANE_X[2]) / 2];
  for (let i = 0; i < innerRows; i++) {
    const y = -innerOffset + i * innerSpacing + 70;
    innerX.forEach((x, col) => {
      drawDecor(ctx, zone.decorations[(i + col) % zone.decorations.length], x, y, 0.4);
    });
  }
}

export function drawDecor(ctx, name, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = DECOR_COLORS[name] ?? '#999';
  switch (name) {
    case 'fencePost':
      ctx.fillRect(-6, -30, 12, 40);
      break;
    case 'barn':
      ctx.fillRect(-26, -34, 52, 44);
      ctx.beginPath();
      ctx.moveTo(-30, -34);
      ctx.lineTo(0, -58);
      ctx.lineTo(30, -34);
      ctx.closePath();
      ctx.fill();
      break;
    case 'haybale':
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'puddle':
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.ellipse(0, 10, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'scarecrow':
      ctx.fillRect(-4, -40, 8, 50);
      ctx.fillRect(-26, -24, 52, 8);
      ctx.beginPath();
      ctx.arc(0, -48, 12, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'pumpkinPatch':
      for (const dx of [-16, 0, 16]) {
        ctx.beginPath();
        ctx.arc(dx, 8, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'appleTree':
      ctx.fillStyle = '#5c3a22';
      ctx.fillRect(-6, -10, 12, 40);
      ctx.fillStyle = DECOR_COLORS.appleTree;
      ctx.beginPath();
      ctx.arc(0, -30, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c23b2e';
      ctx.beginPath();
      ctx.arc(-10, -24, 5, 0, Math.PI * 2);
      ctx.arc(14, -34, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'beehive':
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'porchLight':
      ctx.fillStyle = '#3a2c26';
      ctx.fillRect(-3, -40, 6, 40);
      ctx.fillStyle = DECOR_COLORS.porchLight;
      ctx.beginPath();
      ctx.arc(0, -44, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'laundryLine':
      ctx.fillRect(-30, -40, 60, 3);
      ctx.fillStyle = '#e3eef2';
      ctx.fillRect(-20, -38, 10, 20);
      ctx.fillRect(4, -38, 10, 16);
      break;
    case 'flowerPots':
      ctx.fillRect(-10, 0, 20, 14);
      ctx.fillStyle = '#d9507a';
      ctx.beginPath();
      ctx.arc(0, -4, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ovenGlow': {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
      glow.addColorStop(0, '#ffd27a');
      glow.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'potSteam':
      ctx.fillStyle = '#6b4a36';
      ctx.fillRect(-16, 0, 32, 16);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.quadraticCurveTo(-12, -24, -2, -34);
      ctx.moveTo(6, -4);
      ctx.quadraticCurveTo(12, -20, 4, -32);
      ctx.stroke();
      break;
    case 'carvingKnife':
      ctx.save();
      ctx.rotate(Math.PI / 10);
      ctx.fillStyle = '#c9ccd0';
      ctx.beginPath();
      ctx.moveTo(-6, -30);
      ctx.lineTo(6, -30);
      ctx.lineTo(4, 14);
      ctx.lineTo(-4, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5c3a22';
      ctx.fillRect(-5, 14, 10, 16);
      ctx.restore();
      break;
    case 'pitchfork':
      ctx.fillRect(-3, -10, 6, 44);
      for (const dx of [-8, 0, 8]) ctx.fillRect(dx - 2, -30, 4, 22);
      break;
    case 'bucket':
      ctx.beginPath();
      ctx.ellipse(0, 4, 14, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'sprinkler':
      ctx.fillRect(-3, -4, 6, 20);
      ctx.strokeStyle = 'rgba(120,180,220,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-16, -22);
      ctx.moveTo(0, -4);
      ctx.lineTo(16, -22);
      ctx.stroke();
      break;
    case 'lowBranch':
      ctx.fillStyle = '#5c3a22';
      ctx.fillRect(-34, -2, 68, 8);
      ctx.fillStyle = DECOR_COLORS.lowBranch;
      for (const dx of [-24, -4, 16]) {
        ctx.beginPath();
        ctx.ellipse(dx, -8, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'cornStalk':
      ctx.fillStyle = '#4f7a2e';
      ctx.fillRect(-4, -46, 8, 56);
      ctx.fillStyle = DECOR_COLORS.cornStalk;
      for (const dy of [-44, -30]) {
        ctx.beginPath();
        ctx.ellipse(8, dy, 10, 5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'crowPerch':
      ctx.fillStyle = '#8a6a3a';
      ctx.fillRect(-3, -4, 6, 30);
      ctx.fillStyle = DECOR_COLORS.crowPerch;
      ctx.beginPath();
      ctx.ellipse(6, -10, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -11);
      ctx.lineTo(20, -9);
      ctx.lineTo(14, -7);
      ctx.closePath();
      ctx.fill();
      break;
    case 'wheelbarrow':
      ctx.fillStyle = DECOR_COLORS.wheelbarrow;
      ctx.fillRect(-16, -8, 32, 12);
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(0, 8, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'lanternGlow': {
      const glow = ctx.createRadialGradient(0, -20, 2, 0, -20, 26);
      glow.addColorStop(0, 'rgba(240,194,90,0.85)');
      glow.addColorStop(1, 'rgba(240,194,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -20, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2c1a';
      ctx.fillRect(-2, -20, 4, 24);
      ctx.fillStyle = DECOR_COLORS.lanternGlow;
      ctx.fillRect(-6, -28, 12, 14);
      break;
    }
    case 'reeds':
      ctx.strokeStyle = DECOR_COLORS.reeds;
      ctx.lineWidth = 3;
      for (const dx of [-10, 0, 10, 18]) {
        ctx.beginPath();
        ctx.moveTo(dx, 10);
        ctx.quadraticCurveTo(dx + 4, -14, dx + 2, -30);
        ctx.stroke();
      }
      break;
    case 'lilyPad':
      ctx.fillStyle = DECOR_COLORS.lilyPad;
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a6a3a';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(16, 2);
      ctx.lineTo(10, 7);
      ctx.closePath();
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

export function drawHazard(ctx, hazard, scrollDistance) {
  const x = LANE_X[hazard.lane];
  const y = hazardScreenY(hazard, scrollDistance);
  const scale = lerp(0.45, 1, Math.max(0, Math.min(1, (y - 40) / (TURKEY_Y - 40))));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (hazard.kind === HAZARD_KINDS.OVERHEAD) {
    ctx.strokeStyle = 'rgba(80,60,40,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.lineTo(0, -14);
    ctx.stroke();
  }

  switch (hazard.label) {
    case 'haybale':
    case 'fallen apples':
    case 'hot tray':
    case 'pumpkin':
    case 'flower pot':
    case 'rolling bucket':
    case 'fallen corncob':
    case 'mud slick': {
      const hurdleColors = {
        pumpkin: '#d9752a',
        'fallen apples': '#c23b2e',
        'fallen corncob': '#e8c23a',
        'mud slick': '#5c4428',
      };
      ctx.fillStyle = hurdleColors[hazard.label] ?? '#c9a35a';
      ctx.beginPath();
      ctx.ellipse(0, 0, hazard.label === 'mud slick' ? 28 : 22, hazard.label === 'mud slick' ? 11 : 16, 0, 0, Math.PI * 2);
      ctx.fill();
      if (hazard.label === 'fallen corncob') {
        ctx.fillStyle = '#8a6a1a';
        for (const dx of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.arc(dx, 0, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'pitchfork swing':
      ctx.strokeStyle = '#7a5a34';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-28, -14);
      ctx.lineTo(28, -14);
      ctx.stroke();
      ctx.fillStyle = '#d9d3c4';
      for (const dx of [-24, 0, 24]) ctx.fillRect(dx - 2, -14, 4, 16);
      break;
    case 'scarecrow swipe':
      ctx.strokeStyle = '#c9a24a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-32, -10);
      ctx.lineTo(32, -10);
      ctx.stroke();
      break;
    case 'low branch':
      ctx.fillStyle = '#5c3a22';
      ctx.fillRect(-34, -16, 68, 10);
      ctx.fillStyle = '#4f7a3a';
      for (const dx of [-24, -2, 20]) {
        ctx.beginPath();
        ctx.ellipse(dx, -20, 13, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'laundry line':
      ctx.fillStyle = '#d9d3c4';
      ctx.fillRect(-34, -18, 68, 4);
      ctx.fillStyle = '#e3eef2';
      ctx.fillRect(-20, -14, 14, 20);
      ctx.fillStyle = '#9fc7e8';
      ctx.fillRect(6, -14, 14, 18);
      break;
    case 'carving knife': {
      const swing = Math.sin(hazard.distance * 0.02) * 0.5;
      ctx.save();
      ctx.rotate(swing);
      ctx.fillStyle = '#c9ccd0';
      ctx.beginPath();
      ctx.moveTo(-8, -36);
      ctx.lineTo(8, -36);
      ctx.lineTo(5, 16);
      ctx.lineTo(-5, 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5c3a22';
      ctx.fillRect(-6, 16, 12, 18);
      ctx.restore();
      break;
    }
    case 'sprinkler spray':
      ctx.fillStyle = 'rgba(120,180,220,0.55)';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-30, 18);
      ctx.lineTo(30, 18);
      ctx.closePath();
      ctx.fill();
      break;
    case 'feed trough':
    case 'tractor':
    case 'beehive buzz':
    case 'Biscuit the dog':
    case 'boiling pot steam':
    case 'grain cart':
    case 'pumpkin cart':
    case 'snapping turtle': {
      const blockerColors = {
        tractor: '#3b7a3e',
        'Biscuit the dog': '#8a5a34',
        'grain cart': '#8a6a2e',
        'pumpkin cart': '#c9742a',
        'snapping turtle': '#4a6a3a',
      };
      ctx.fillStyle = blockerColors[hazard.label] ?? '#caa23a';
      ctx.fillRect(-40, -22, 80, 36);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(-40, -22, 80, 8);
      if (hazard.label === 'snapping turtle') {
        ctx.fillStyle = '#2f4a26';
        ctx.beginPath();
        ctx.ellipse(0, -4, 22, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e8c23a';
        ctx.beginPath();
        ctx.moveTo(18, -4);
        ctx.lineTo(30, -8);
        ctx.lineTo(30, 0);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'crow swoop': {
      const swoop = Math.sin(hazard.distance * 0.015) * 14;
      ctx.fillStyle = '#241c14';
      ctx.beginPath();
      ctx.moveTo(-28, -10 + swoop);
      ctx.lineTo(0, -2 + swoop);
      ctx.lineTo(28, -10 + swoop);
      ctx.lineTo(0, 6 + swoop);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hay hook': {
      const swing = Math.sin(hazard.distance * 0.02) * 0.4;
      ctx.save();
      ctx.rotate(swing);
      ctx.strokeStyle = '#6a5a3a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -46);
      ctx.lineTo(0, -4);
      ctx.stroke();
      ctx.strokeStyle = '#9aa0a6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 6, 10, Math.PI, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'loose hen':
      ctx.fillStyle = '#f2ead9';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c23b2e';
      ctx.beginPath();
      ctx.arc(10, -6, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.fillStyle = '#999';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
  }

  if (!hazard.resolved) {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 120);
    ctx.strokeStyle = `rgba(255,70,70,${0.25 + pulse * 0.25})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -2, 30, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPickup(ctx, pickup, scrollDistance) {
  const x = LANE_X[pickup.lane];
  const y = hazardScreenY(pickup, scrollDistance);
  const scale = lerp(0.45, 1, Math.max(0, Math.min(1, (y - 40) / (TURKEY_Y - 40))));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (pickup.kind === 'acorn') {
    ctx.fillStyle = '#f0c94a';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8862a';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f0d24a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFarmer(ctx, farmer, playerLaneX, illustrationScale = 1) {
  const proximityT = farmerProximityFraction(farmer);
  const y = lerp(CANVAS_H + 60, TURKEY_Y + 20, proximityT);
  const scale = lerp(0.74, 1.28, proximityT) * illustrationScale;
  const lunging = isFarmerLunging(farmer);
  const bob = Math.sin(farmer.lungePhase) * (lunging ? 6 : 3);

  ctx.save();
  ctx.translate(playerLaneX, y + bob);
  ctx.scale(scale, scale);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // body (overalls)
  ctx.fillStyle = '#3b6ea8';
  ctx.fillRect(-18, -8, 36, 34);
  // shirt sleeves
  ctx.fillStyle = '#c9412e';
  ctx.fillRect(-26, -8, 10, 20);
  ctx.fillRect(16, -8, 10, 20);
  // head
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -20, 14, 0, Math.PI * 2);
  ctx.fill();
  // hat
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath();
  ctx.ellipse(0, -28, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -34, 11, Math.PI, 0);
  ctx.fill();
  // angry brows
  ctx.strokeStyle = '#5c3a22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -22);
  ctx.lineTo(-2, -19);
  ctx.moveTo(8, -22);
  ctx.lineTo(2, -19);
  ctx.stroke();

  if (lunging) {
    ctx.strokeStyle = '#5c3a22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(14, 2);
    ctx.lineTo(34, -6);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPlayer(ctx, player, illustrationScale = 1) {
  const jumping = isJumping(player);
  const ducking = isDucking(player);
  const jumpArc = jumping ? Math.sin(jumpProgress(player) * Math.PI) : 0;
  const liftY = jumpArc * 46;
  const squashY = ducking ? 0.6 : 1;
  const stretchX = ducking ? 1.25 : jumping ? 0.92 : 1;

  ctx.save();
  ctx.translate(player.x, TURKEY_Y - liftY);
  ctx.scale(illustrationScale, illustrationScale);

  // shadow shrinks as the turkey lifts off the ground
  ctx.fillStyle = `rgba(0,0,0,${0.3 - jumpArc * 0.18})`;
  ctx.beginPath();
  ctx.ellipse(0, liftY + 4, 26 - jumpArc * 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(stretchX, squashY);

  if (isInvincibleFlash(player) && Math.floor(performance.now() / 90) % 2 === 0) {
    ctx.globalAlpha = 0.4;
  }

  const waddle = Math.sin(player.waddlePhase) * 4;

  // tail fan
  ctx.fillStyle = '#b8541f';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate((i * 14 * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(0, 20, 7, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#d9752a';
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.rotate((i * 14 * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(0, 18, 5, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // body
  ctx.fillStyle = '#7a3f22';
  ctx.beginPath();
  ctx.ellipse(0, 2, 20, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // wing detail
  ctx.fillStyle = '#5c2f1a';
  ctx.beginPath();
  ctx.ellipse(-6 + waddle * 0.3, 4, 10, 12, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // head and neck
  ctx.fillStyle = '#7a3f22';
  ctx.beginPath();
  ctx.ellipse(16, -12, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // wattle
  ctx.fillStyle = '#c9412e';
  ctx.beginPath();
  ctx.ellipse(20, -6, 3, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // beak
  ctx.fillStyle = '#e8a23a';
  ctx.beginPath();
  ctx.moveTo(22, -14);
  ctx.lineTo(29, -12);
  ctx.lineTo(22, -10);
  ctx.closePath();
  ctx.fill();

  // eye
  ctx.fillStyle = '#20150e';
  ctx.beginPath();
  ctx.arc(18, -14, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // legs
  if (!jumping) {
    ctx.strokeStyle = '#e8a23a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(-6 + waddle, 28);
    ctx.moveTo(6, 16);
    ctx.lineTo(6 - waddle, 28);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawSpeechBubble(ctx, text, anchorX, anchorY) {
  if (!text) return;
  ctx.save();
  ctx.font = '600 15px "Trebuchet MS", "Segoe UI", sans-serif';
  const padding = 10;
  const metrics = ctx.measureText(text);
  const w = metrics.width + padding * 2;
  const h = 30;
  const x = Math.max(8, Math.min(CANVAS_W - w - 8, anchorX - w / 2));
  const y = anchorY;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = '#2c1710';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(anchorX - 6, y + h);
  ctx.lineTo(anchorX + 6, y + h);
  ctx.lineTo(anchorX, y + h + 10);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill();
  ctx.fillStyle = '#2c1710';
  ctx.fillText(text, x + padding, y + h / 2 + 5);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHud(ctx, state) {
  ctx.save();
  ctx.font = '700 18px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(20,12,8,0.78)';
  roundRect(ctx, 14, 12, 230, 70, 10);
  ctx.fill();

  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(`Score  ${Math.floor(state.score)}`, 26, 34);
  ctx.font = '600 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(`Corn  ${state.cornThisRun}`, 26, 54);
  ctx.fillText(`Nest Eggs  ${state.nestEggs}`, 120, 54);

  for (let i = 0; i < state.maxLives; i++) {
    ctx.fillStyle = i < state.lives ? '#e86a3a' : 'rgba(255,255,255,0.25)';
    drawFeather(ctx, 150 + i * 22, 70);
  }
  ctx.restore();

  // distance bar
  ctx.save();
  const barX = CANVAS_W / 2 - 170;
  const barW = 340;
  ctx.fillStyle = 'rgba(20,12,8,0.6)';
  roundRect(ctx, barX, 14, barW, 18, 9);
  ctx.fill();
  const progress = Math.max(0, Math.min(1, state.farmProgress));
  ctx.fillStyle = '#7fbf5a';
  roundRect(ctx, barX + 2, 16, Math.max(6, (barW - 4) * progress), 14, 7);
  ctx.fill();
  ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center';
  ctx.fillText(state.zoneName + (state.endless ? ` · Lap ${state.lap + 1}` : ''), barX + barW / 2, 27);
  ctx.textAlign = 'left';
  ctx.restore();

  // tension meter
  ctx.save();
  const tensionX = CANVAS_W - 190;
  ctx.fillStyle = 'rgba(20,12,8,0.78)';
  roundRect(ctx, tensionX, 12, 176, 46, 10);
  ctx.fill();
  ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffd4b8';
  ctx.fillText("Pruitt's distance", tensionX + 12, 28);
  const meterW = 150;
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, tensionX + 12, 34, meterW, 10, 5);
  ctx.fill();
  const tensionRatio = Math.max(0, Math.min(1, state.farmerGap / state.maxGap));
  ctx.fillStyle = tensionRatio < 0.25 ? '#e8503a' : tensionRatio < 0.5 ? '#e8a23a' : '#7fbf5a';
  roundRect(ctx, tensionX + 12, 34, meterW * tensionRatio, 10, 5);
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function worldProgressFraction(distance) {
  return (distance % TOTAL_FARM_DISTANCE) / TOTAL_FARM_DISTANCE;
}
