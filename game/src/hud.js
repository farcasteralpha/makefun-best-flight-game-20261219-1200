// HUD and screens: lit brass instruments (altitude, speed, heading), route
// progress, fuel and hull gauges, objective arrow, title, pause and the
// win / loss debriefs. Drawn on the same canvas as the world.

import { PALETTE, ROUTES, VIEW } from './config.js';
import { project } from './render.js';
import { nextObjective } from './world.js';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(24,14,46,${alpha})`;
  ctx.strokeStyle = 'rgba(255,184,77,.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill(); ctx.stroke();
}

function text(ctx, value, x, y, size, color = PALETTE.parchment, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function gauge(ctx, x, y, w, label, ratio, color) {
  text(ctx, label, x, y - 6, 13, '#cdbcf5');
  ctx.fillStyle = 'rgba(255,243,214,.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 12, 6); ctx.fill();
  ctx.fillStyle = ratio < 0.22 ? '#ff6b57' : color;
  if (ratio > 0.01) {
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * ratio), 12, 6); ctx.fill();
  }
}

// One round brass dial with a needle, ticks and a lit face.
function dial(ctx, cx, cy, r, label, value, min, max, unit) {
  ctx.fillStyle = '#1c1236';
  ctx.strokeStyle = '#c98d4e';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,226,154,.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const needle = Math.PI * 0.75 + t * Math.PI * 1.5;
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * r * 0.8, cy + Math.sin(needle) * r * 0.8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, label, cx, cy + r * 0.52, 12, '#cdbcf5', 'center');
  text(ctx, `${Math.round(value)}${unit}`, cx, cy - r * 0.34, 19, PALETTE.parchment, 'center');
}

export function drawHud(ctx, state, now) {
  const { plane, world, sortie } = state;

  // Top-left: route, score, combo, clock.
  panel(ctx, 22, 20, 330, 118);
  text(ctx, `✈ ${world.route.name}`, 42, 52, 25, PALETTE.lanternHot);
  text(ctx, `Score ${sortie.score.toLocaleString('en-US')}`, 42, 84, 21);
  text(ctx, sortie.combo > 1 ? `Combo ×${sortie.combo}` : 'Thread rings for combo', 42, 112, 16, '#cdbcf5');
  const clock = Math.max(0, Math.ceil(sortie.timeLeft));
  text(ctx, `◷ ${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, '0')}`, 332, 52, 24,
    clock < 20 ? '#ff8a75' : PALETTE.parchment, 'right');

  // Top-right: objectives checklist.
  panel(ctx, VIEW.width - 352, 20, 330, 118);
  text(ctx, 'ROUTE MANIFEST', VIEW.width - 332, 48, 15, '#cdbcf5');
  text(ctx, `◎ Lantern rings  ${sortie.ringsHit} / ${world.rings.length}`, VIEW.width - 332, 78, 19);
  text(ctx, `▣ Parcels delivered  ${sortie.delivered} / ${world.docks.length}`, VIEW.width - 332, 106, 19);
  text(ctx, `▣ In hold: ${plane.parcelsLeft}   ·   Space drops`, VIEW.width - 332, 130, 15, '#cdbcf5');

  // Heading tape across the top centre.
  panel(ctx, 470, 20, 340, 52, 0.6);
  const heading = Math.round(plane.heading);
  text(ctx, `${String(heading).padStart(3, '0')}°`, 640, 56, 26, PALETTE.parchment, 'center');
  ctx.font = 'bold 15px Georgia, serif';
  for (const [deg, label] of [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']]) {
    let off = ((deg - plane.heading + 540) % 360) - 180;
    if (Math.abs(off) > 62) continue;
    text(ctx, label, 640 + off * 2.4, 40, 14, deg === 0 ? PALETTE.lanternHot : '#cdbcf5', 'center');
  }
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath(); ctx.moveTo(640, 62); ctx.lineTo(632, 74); ctx.lineTo(648, 74); ctx.closePath(); ctx.fill();

  // Objective arrow + label, pointing at the next ring, dock or strip.
  const objective = nextObjective(world);
  const target = project(state, objective.x, objective.y, objective.z);
  const dist = Math.max(0, Math.round(objective.z - plane.z));
  const ax = Math.max(90, Math.min(VIEW.width - 90, target.sx));
  const ay = Math.max(110, Math.min(430, target.sy));
  ctx.save();
  ctx.translate(ax, ay - 58 + Math.sin(now * 4) * 4);
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.shadowColor = PALETTE.lantern;
  ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(-13, -8); ctx.lineTo(13, -8); ctx.closePath(); ctx.fill();
  ctx.restore();
  panel(ctx, ax - 150, ay - 112, 300, 38, 0.62);
  text(ctx, `${objective.label} · ${dist} m`, ax, ay - 87, 17, PALETTE.parchment, 'center');

  // Bottom instrument cluster: altitude + speed dials, fuel + hull gauges.
  panel(ctx, 22, VIEW.height - 172, 430, 150, 0.78);
  dial(ctx, 104, VIEW.height - 98, 58, 'ALTITUDE m', plane.y * 3, 0, 650, '');
  dial(ctx, 248, VIEW.height - 98, 58, 'SPEED km/h', plane.speed * 1.9, 0, 340, '');
  gauge(ctx, 332, VIEW.height - 140, 100, 'FUEL', plane.fuel / 100, PALETTE.lantern);
  gauge(ctx, 332, VIEW.height - 96, 100, 'HULL', plane.hull / 100, '#6ee6a0');
  text(ctx, plane.stall ? '⚠ STALL — nose down!' : `Throttle ${plane.speed > 130 ? 'BOOST' : plane.speed < 60 ? 'IDLE' : 'CRUISE'}`,
    332, VIEW.height - 48, 14, plane.stall ? '#ff8a75' : '#cdbcf5');

  // Controls reminder, bottom-right.
  panel(ctx, VIEW.width - 392, VIEW.height - 118, 370, 96, 0.62);
  text(ctx, 'Mouse / WASD steer · Shift boost · Ctrl slow', VIEW.width - 372, VIEW.height - 84, 16);
  text(ctx, 'Space / Click drop parcel · P pause · R restart', VIEW.width - 372, VIEW.height - 56, 16);
  text(ctx, 'Land slow between the lanterns to finish', VIEW.width - 372, VIEW.height - 30, 15, '#cdbcf5');

  if (sortie.message && now < sortie.messageUntil) {
    panel(ctx, 390, 150, 500, 48, 0.78);
    text(ctx, sortie.message, 640, 182, 21, PALETTE.lanternHot, 'center');
  }
  if (plane.fuel < 20) {
    text(ctx, '⚠ FUEL LOW', 640, 232, 24, '#ff8a75', 'center');
  }
}

export function drawTitle(ctx, state, now) {
  drawHudBackdrop(ctx);
  panel(ctx, 290, 96, 700, 560, 0.82);
  text(ctx, '🏮 LENTERA LANGIT 🏮', 640, 176, 54, PALETTE.lanternHot, 'center');
  text(ctx, 'Kurir Senja Nusantara — the dusk courier of the archipelago', 640, 216, 21, '#e8dcff', 'center');
  text(ctx, 'Thread lantern rings, drop parcels on glowing docks,', 640, 262, 20, PALETTE.parchment, 'center');
  text(ctx, 'dodge storm cells and kite-birds, then land between the lanterns.', 640, 290, 20, PALETTE.parchment, 'center');

  ROUTES.forEach((route, i) => {
    const y = 336 + i * 74;
    const selected = state.routeIndex === i;
    if (selected) {
      ctx.fillStyle = 'rgba(255,184,77,.18)';
      ctx.strokeStyle = PALETTE.lantern;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(370, y - 34, 540, 62, 12); ctx.fill(); ctx.stroke();
    }
    text(ctx, `${i + 1}. ${route.name}`, 400, y - 2, 25, selected ? PALETTE.lanternHot : PALETTE.parchment);
    text(ctx, `${route.rings} rings · ${route.drops} parcels`, 880, y - 2, 17, PALETTE.parchment, 'right');
    text(ctx, route.subtitle, 400, y + 22, 15, '#cdbcf5');
  });

  text(ctx, 'Press 1–3 to choose a route · ENTER to take off', 640, 584, 23, PALETTE.lanternHot, 'center');
  text(ctx, 'Mouse / WASD steer · Shift throttle · Space drop parcel · P pause', 640, 620, 17, '#cdbcf5', 'center');
  void now;
}

function drawHudBackdrop(ctx) {
  ctx.fillStyle = 'rgba(13,8,32,.34)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawPause(ctx) {
  drawHudBackdrop(ctx);
  panel(ctx, 440, 300, 400, 190, 0.88);
  text(ctx, '⏸ PAUSED', 640, 372, 40, PALETTE.lanternHot, 'center');
  text(ctx, 'P or Enter — back to the sky', 640, 420, 19, PALETTE.parchment, 'center');
  text(ctx, 'R — restart route · Esc — title', 640, 452, 17, '#cdbcf5', 'center');
}

export function drawDebrief(ctx, state) {
  const { sortie, world, plane } = state;
  const won = sortie.outcome === 'win';
  drawHudBackdrop(ctx);
  panel(ctx, 300, 130, 680, 520, 0.88);
  text(ctx, won ? '🏮 ROUTE COMPLETE!' : '🌊 SORTIE LOST', 640, 212, 46,
    won ? PALETTE.lanternHot : '#ff9a85', 'center');
  text(ctx, sortie.reason, 640, 256, 20, PALETTE.parchment, 'center');
  text(ctx, world.route.name, 640, 300, 24, '#cdbcf5', 'center');

  const rows = [
    ['Lantern rings threaded', `${sortie.ringsHit} / ${world.rings.length}`],
    ['Parcels delivered', `${sortie.delivered} / ${world.docks.length}`],
    ['Best combo chain', `×${Math.max(1, sortie.combo)}`],
    ['Fuel remaining', `${Math.max(0, Math.round(plane.fuel))}%`],
    ['Hull remaining', `${Math.max(0, Math.round(plane.hull))}%`],
    ['Time in the air', `${Math.floor(sortie.elapsed / 60)}:${String(Math.floor(sortie.elapsed % 60)).padStart(2, '0')}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 352 + i * 38;
    text(ctx, label, 420, y, 20, '#e8dcff');
    text(ctx, value, 860, y, 20, PALETTE.parchment, 'right');
  });
  text(ctx, `FINAL SCORE  ${sortie.score.toLocaleString('en-US')}`, 640, 592, 30, PALETTE.lanternHot, 'center');
  text(ctx, won && state.routeIndex < ROUTES.length - 1
    ? 'ENTER — next route · R — fly it again · Esc — title'
    : 'ENTER / R — fly again · Esc — title', 640, 630, 18, '#cdbcf5', 'center');
}
