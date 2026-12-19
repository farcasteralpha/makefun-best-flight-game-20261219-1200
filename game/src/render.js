// Rendering: a painterly chase view over a dusk archipelago. Everything is
// projected from world space (x across, y up, z ahead) with one camera
// behind the plane; no images, only canvas shapes in a single style.

import { PALETTE, VIEW } from './config.js';
import { makeRng } from './random.js';
import { nextObjective } from './world.js';

const HORIZON = 362;

export function project(state, x, y, z) {
  const dz = Math.max(6, z - state.plane.z);
  const s = 430 / dz;
  return {
    sx: VIEW.width / 2 + (x - state.plane.x) * s * 2.6,
    sy: HORIZON + (state.plane.y - y) * s * 2.6,
    s, dz,
  };
}

export function drawScene(ctx, state, now) {
  drawSky(ctx, state, now);
  drawSea(ctx, state, now);

  const drawables = [];
  for (const island of state.world.islands) drawables.push({ z: island.z, kind: 'island', item: island });
  drawables.push({ z: state.world.strip.z, kind: 'strip', item: state.world.strip });
  for (const dock of state.world.docks) drawables.push({ z: dock.z, kind: 'dock', item: dock });
  for (const ring of state.world.rings) drawables.push({ z: ring.z, kind: 'ring', item: ring });
  for (const storm of state.world.storms) drawables.push({ z: storm.z, kind: 'storm', item: storm });
  for (const bird of state.world.birds) if (!bird.hit) drawables.push({ z: bird.z, kind: 'bird', item: bird });
  for (const parcel of state.world.parcels) drawables.push({ z: parcel.z, kind: 'parcel', item: parcel });
  drawables.sort((a, b) => b.z - a.z);

  const objective = nextObjective(state.world);
  for (const d of drawables) {
    if (d.z - state.plane.z < -80 || d.z - state.plane.z > 2600) continue;
    if (d.kind === 'island') drawIsland(ctx, state, d.item, now);
    else if (d.kind === 'strip') drawStrip(ctx, state, d.item, now);
    else if (d.kind === 'dock') drawDock(ctx, state, d.item, now);
    else if (d.kind === 'ring') drawRing(ctx, state, d.item, now, objective);
    else if (d.kind === 'storm') drawStorm(ctx, state, d.item, now);
    else if (d.kind === 'bird') drawBird(ctx, state, d.item, now);
    else if (d.kind === 'parcel') drawParcel(ctx, state, d.item);
  }

  drawSparksAndSplashes(ctx, state);
  drawPlane(ctx, state, now);
  drawVignette(ctx);
}

function drawSky(ctx, state, now) {
  const stops = state.world.route.sky;
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  stops.forEach((color, i) => grad.addColorStop(i / (stops.length - 1), color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, HORIZON + 60);

  // Early stars prick through the violet, more of them on the night route.
  const rng = makeRng(4242);
  ctx.fillStyle = 'rgba(255,243,214,.85)';
  const starCount = state.world.route.id === 3 ? 150 : 60;
  for (let i = 0; i < starCount; i++) {
    const x = rng() * VIEW.width;
    const y = rng() * 240;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(now * 1.4 + i));
    ctx.globalAlpha = twinkle * (1 - y / 300);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The sun sits low over the strait, dragging a glitter path on the sea.
  const sunX = VIEW.width * 0.68 - state.plane.bank * 26;
  const sunY = HORIZON - 64;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,226,154,.95)');
  glow.addColorStop(0.25, 'rgba(255,184,77,.55)');
  glow.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(226,105,92,.5)';
  ctx.fillRect(sunX - 42, sunY + 16, 84, 5);
  ctx.fillRect(sunX - 42, sunY + 28, 84, 4);

  // Layered dusk clouds drifting past at three depths.
  for (let layer = 0; layer < 3; layer++) {
    const rngC = makeRng(900 + layer * 77);
    for (let i = 0; i < 9; i++) {
      const span = 2600;
      let cz = (rngC() * span + state.plane.z * (0.25 + layer * 0.22)) % span;
      const cx = ((rngC() * 1.6 - 0.3) * VIEW.width - state.plane.x * (2 + layer * 3) + VIEW.width) % (VIEW.width + 360) - 180;
      const cy = 40 + rngC() * 210 - layer * 12;
      const w = 130 + rngC() * 220 - layer * 24;
      void cz;
      ctx.fillStyle = layer === 0 ? 'rgba(75,42,114,.55)' : layer === 1 ? 'rgba(156,74,110,.5)' : 'rgba(255,150,110,.42)';
      cloudPuffs(ctx, cx, cy, w, 16 + layer * 5);
    }
  }
}

function cloudPuffs(ctx, cx, cy, width, height) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const px = cx - width / 2 + t * width;
    const py = cy - Math.sin(t * Math.PI) * height * 0.9;
    ctx.ellipse(px, py, width * 0.17, height, 0, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawSea(ctx, state, now) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, VIEW.height);
  grad.addColorStop(0, '#7a4a72');
  grad.addColorStop(0.18, PALETTE.seaShallow);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, VIEW.width, VIEW.height - HORIZON);

  // Sun glitter: broken gold dashes converging under the sun.
  const rng = makeRng(1234);
  ctx.fillStyle = 'rgba(255,205,120,.75)';
  for (let i = 0; i < 130; i++) {
    const depth = rng();
    const y = HORIZON + 8 + depth * depth * (VIEW.height - HORIZON - 20);
    const spread = 26 + depth * 300;
    const x = VIEW.width * 0.68 + (rng() - 0.5) * spread * 2
      + Math.sin(now * 2 + i * 1.7) * 4;
    const w = 4 + depth * 34 * rng();
    ctx.globalAlpha = 0.25 + depth * 0.6;
    ctx.fillRect(x - w / 2, y, w, 2 + depth * 2);
  }
  ctx.globalAlpha = 1;

  // Passing wave lanes sell the speed.
  ctx.strokeStyle = 'rgba(190,235,235,.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const laneZ = ((i * 173 - state.plane.z * 1.0) % 2400 + 2400) % 2400;
    const p = project(state, (i % 2 ? -1 : 1) * (60 + (i * 37) % 220), 0, state.plane.z + laneZ + 60);
    if (p.sy > VIEW.height) continue;
    ctx.beginPath();
    ctx.moveTo(p.sx - 30 * p.s, p.sy);
    ctx.quadraticCurveTo(p.sx, p.sy - 4 * p.s, p.sx + 30 * p.s, p.sy);
    ctx.stroke();
  }
}

function drawIsland(ctx, state, island, now) {
  const base = project(state, island.x, 0, island.z);
  const peak = project(state, island.x, island.peak, island.z);
  const halfW = island.radius * base.s * 2.6;
  if (base.sx + halfW < -60 || base.sx - halfW > VIEW.width + 60) return;
  const rng = makeRng(island.seed);

  // Sand rim, then the green cone with a dusk-lit face.
  ctx.fillStyle = 'rgba(242,212,146,.92)';
  ctx.beginPath(); ctx.ellipse(base.sx, base.sy + halfW * 0.02, halfW * 1.04, halfW * 0.085, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createLinearGradient(base.sx - halfW, 0, base.sx + halfW, 0);
  body.addColorStop(0, PALETTE.leafDark);
  body.addColorStop(0.55, island.hue > 0.5 ? '#3d8a52' : PALETTE.leaf);
  body.addColorStop(1, '#69a854');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(base.sx - halfW, base.sy);
  ctx.quadraticCurveTo(base.sx - halfW * 0.35, peak.sy + (base.sy - peak.sy) * 0.25, peak.sx, peak.sy);
  ctx.quadraticCurveTo(base.sx + halfW * 0.4, peak.sy + (base.sy - peak.sy) * 0.3, base.sx + halfW, base.sy);
  ctx.closePath(); ctx.fill();

  if (island.terraces && halfW > 46) {
    // Rice terraces: pale stepped arcs climbing the lit slope.
    ctx.strokeStyle = 'rgba(190,230,150,.75)';
    ctx.lineWidth = Math.max(1.5, base.s * 2.4);
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const y = base.sy - (base.sy - peak.sy) * t * 0.82;
      const w = halfW * (1 - t * 0.72);
      ctx.beginPath();
      ctx.ellipse(base.sx + halfW * 0.08, y, w, w * 0.13, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
    }
  }

  if (island.volcano) {
    ctx.fillStyle = '#5a3a52';
    ctx.beginPath();
    ctx.moveTo(peak.sx - halfW * 0.3, peak.sy + (base.sy - peak.sy) * 0.34);
    ctx.lineTo(peak.sx, peak.sy - halfW * 0.16);
    ctx.lineTo(peak.sx + halfW * 0.3, peak.sy + (base.sy - peak.sy) * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8a4d';
    ctx.beginPath(); ctx.ellipse(peak.sx, peak.sy - halfW * 0.16, halfW * 0.07, halfW * 0.025, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(230,220,240,.5)';
    for (let i = 0; i < 5; i++) {
      const rise = ((now * 14 + i * 26) % 130);
      cloudPuffs(ctx, peak.sx + rise * 0.35, peak.sy - halfW * 0.2 - rise, 34 + rise * 0.7, 10 + rise * 0.12);
    }
  }

  if (island.village && halfW > 34) {
    // Stilt houses with lit windows along the shore.
    for (let i = 0; i < 7; i++) {
      const t = rng();
      const hx = base.sx - halfW * 0.72 + t * halfW * 1.44;
      const hy = base.sy - halfW * 0.05 - Math.sin(t * Math.PI) * halfW * 0.1;
      const hs = Math.max(3, base.s * 7);
      ctx.fillStyle = '#6b4632';
      ctx.fillRect(hx - hs * 0.5, hy - hs, hs, hs);
      ctx.fillStyle = '#a34a3a';
      ctx.beginPath();
      ctx.moveTo(hx - hs * 0.75, hy - hs); ctx.lineTo(hx, hy - hs * 1.7); ctx.lineTo(hx + hs * 0.75, hy - hs);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.lanternHot;
      ctx.fillRect(hx - hs * 0.16, hy - hs * 0.72, hs * 0.32, hs * 0.36);
    }
  }

  if (halfW > 30) {
    ctx.strokeStyle = '#1d5c3a';
    ctx.lineWidth = Math.max(1.5, base.s * 2);
    for (let i = 0; i < island.palms; i++) {
      const t = rng();
      const px = base.sx - halfW * 0.8 + t * halfW * 1.6;
      const py = base.sy - Math.sin(t * Math.PI) * (base.sy - peak.sy) * 0.55;
      const ph = Math.max(6, base.s * 16);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + ph * 0.2, py - ph * 0.6, px + ph * 0.35, py - ph); ctx.stroke();
      ctx.beginPath();
      for (let f = -2; f <= 2; f++) {
        ctx.moveTo(px + ph * 0.35, py - ph);
        ctx.quadraticCurveTo(px + ph * 0.35 + f * ph * 0.4, py - ph * 1.25, px + ph * 0.35 + f * ph * 0.62, py - ph * 0.92);
      }
      ctx.stroke();
    }
  }
}

function drawStrip(ctx, state, strip, now) {
  const near = project(state, strip.x, 6, strip.z - strip.length / 2);
  const far = project(state, strip.x, 6, strip.z + strip.length / 2);
  if (far.dz > 2400) return;
  const nearHalf = strip.width * near.s * 2.6;
  const farHalf = strip.width * far.s * 2.6;
  ctx.fillStyle = '#3d3350';
  ctx.beginPath();
  ctx.moveTo(near.sx - nearHalf, near.sy);
  ctx.lineTo(far.sx - farHalf, far.sy);
  ctx.lineTo(far.sx + farHalf, far.sy);
  ctx.lineTo(near.sx + nearHalf, near.sy);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,.9)';
  ctx.setLineDash([14, 12]);
  ctx.lineWidth = Math.max(2, near.s * 3);
  ctx.beginPath(); ctx.moveTo(near.sx, near.sy); ctx.lineTo(far.sx, far.sy); ctx.stroke();
  ctx.setLineDash([]);
  // Lanterns edge the strip, brighter as you line up.
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const z = strip.z - strip.length / 2 + t * strip.length;
    for (const side of [-1, 1]) {
      const p = project(state, strip.x + side * (strip.width + 4), 8, z);
      const r = Math.max(2, p.s * 5) * (1 + 0.25 * Math.sin(now * 5 + i));
      ctx.fillStyle = PALETTE.lantern;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.lanternHot;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.45, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawDock(ctx, state, dock, now) {
  const p = project(state, dock.x, 2, dock.z);
  if (p.dz > 2200) return;
  const halfW = dock.radius * p.s * 2.6;
  // Glowing target raft with a pulsing beacon ring.
  ctx.fillStyle = dock.delivered ? 'rgba(90,200,140,.85)' : 'rgba(255,184,77,.9)';
  ctx.beginPath(); ctx.ellipse(p.sx, p.sy, halfW, halfW * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4632';
  ctx.beginPath(); ctx.ellipse(p.sx, p.sy - halfW * 0.06, halfW * 0.72, halfW * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  if (!dock.delivered) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 4);
    ctx.strokeStyle = `rgba(255,226,154,${0.45 + pulse * 0.5})`;
    ctx.lineWidth = Math.max(2, p.s * 3);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, halfW * (1.15 + pulse * 0.25), halfW * 0.34 * (1.15 + pulse * 0.25), 0, 0, Math.PI * 2);
    ctx.stroke();
    // Beacon of light so the drop point reads from far away.
    const beam = ctx.createLinearGradient(0, p.sy - halfW * 3.4, 0, p.sy);
    beam.addColorStop(0, 'rgba(255,226,154,0)');
    beam.addColorStop(1, 'rgba(255,226,154,.4)');
    ctx.fillStyle = beam;
    ctx.fillRect(p.sx - halfW * 0.3, p.sy - halfW * 3.4, halfW * 0.6, halfW * 3.4);
  }
  if (halfW > 26) {
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = `bold ${Math.max(11, p.s * 15)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(dock.delivered ? `${dock.name} ✓` : dock.name, p.sx, p.sy - halfW * 0.52);
  }
}

function drawRing(ctx, state, ring, now, objective) {
  const p = project(state, ring.x, ring.y, ring.z);
  if (p.dz > 2300) return;
  const r = ring.radius * p.s * 2.6;
  const isNext = objective.kind === 'ring' && objective.z === ring.z;
  const color = ring.passed ? 'rgba(110,230,160,.95)'
    : ring.missed ? 'rgba(150,140,170,.4)'
    : isNext ? PALETTE.lanternHot : PALETTE.lantern;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = isNext ? 26 : 12;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.beginPath(); ctx.ellipse(p.sx, p.sy, r, r * 0.94, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // Paper lanterns strung around the hoop.
  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + now * 0.25;
    const lx = p.sx + Math.cos(a) * r;
    const ly = p.sy + Math.sin(a) * r * 0.94;
    const lr = Math.max(2.5, r * 0.085) * (1 + 0.18 * Math.sin(now * 6 + i * 1.3));
    ctx.fillStyle = i % 3 === 0 ? PALETTE.coral : PALETTE.lantern;
    ctx.beginPath(); ctx.ellipse(lx, ly, lr, lr * 1.25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,214,.9)';
    ctx.beginPath(); ctx.ellipse(lx, ly, lr * 0.4, lr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (isNext && r > 18) {
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = `bold ${Math.max(12, r * 0.24)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('▼', p.sx, p.sy - r - 12 + Math.sin(now * 4) * 4);
  }
}

function drawStorm(ctx, state, storm, now) {
  const p = project(state, storm.x, storm.y, storm.z);
  if (p.dz > 2200) return;
  const w = storm.radius * p.s * 2.6 * 1.45;
  ctx.fillStyle = 'rgba(38,28,66,.82)';
  cloudPuffs(ctx, p.sx, p.sy, w, w * 0.2);
  ctx.fillStyle = 'rgba(64,48,102,.9)';
  cloudPuffs(ctx, p.sx, p.sy - w * 0.1, w * 0.8, w * 0.17);
  // Rain streaks and the odd lightning fork.
  ctx.strokeStyle = 'rgba(170,205,255,.55)';
  ctx.lineWidth = Math.max(1, p.s * 1.6);
  const rng = makeRng(storm.seed);
  ctx.beginPath();
  for (let i = 0; i < 22; i++) {
    const rx = p.sx - w / 2 + rng() * w;
    const ry = p.sy + ((rng() * 90 + now * 260) % 90) * p.s;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6 * p.s, ry + 20 * p.s);
  }
  ctx.stroke();
  if (Math.sin(now * 2.7 + storm.seed % 10) > 0.93) {
    ctx.strokeStyle = '#ffeeb0';
    ctx.lineWidth = Math.max(2, p.s * 3);
    ctx.beginPath();
    let lx = p.sx; let ly = p.sy + w * 0.08;
    ctx.moveTo(lx, ly);
    for (let i = 0; i < 4; i++) { lx += (rng() - 0.5) * w * 0.24; ly += w * 0.13; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
}

function drawBird(ctx, state, bird, now) {
  const bx = bird.baseX + Math.sin(now * 0.7 + bird.phase) * bird.sway;
  const p = project(state, bx, bird.y, bird.z);
  if (p.dz > 1800) return;
  const size = Math.max(5, p.s * 26);
  const flap = Math.sin(now * 9 + bird.phase) * 0.55;
  ctx.strokeStyle = '#2b1a4d';
  ctx.lineWidth = Math.max(2, size * 0.13);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.sx - size, p.sy - flap * size * 0.5);
  ctx.quadraticCurveTo(p.sx - size * 0.4, p.sy + size * 0.18, p.sx, p.sy);
  ctx.quadraticCurveTo(p.sx + size * 0.4, p.sy + size * 0.18, p.sx + size, p.sy - flap * size * 0.5);
  ctx.stroke();
  // A kite tail of tiny lanterns trails each bird.
  for (let i = 1; i <= 3; i++) {
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.arc(p.sx - i * size * 0.34, p.sy + i * size * 0.22 + Math.sin(now * 6 + i) * 2, Math.max(1.6, size * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParcel(ctx, state, parcel) {
  const p = project(state, parcel.x, parcel.y, parcel.z);
  const size = Math.max(4, p.s * 15);
  ctx.save();
  ctx.translate(p.sx, p.sy);
  ctx.rotate(Math.sin(parcel.spin) * 0.5);
  ctx.fillStyle = '#c98d4e';
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = Math.max(1, size * 0.1);
  ctx.strokeRect(-size / 2, -size / 2, size, size);
  ctx.beginPath();
  ctx.moveTo(-size / 2, 0); ctx.lineTo(size / 2, 0);
  ctx.moveTo(0, -size / 2); ctx.lineTo(0, size / 2);
  ctx.stroke();
  ctx.restore();
}

function drawSparksAndSplashes(ctx, state) {
  for (const spark of state.world.sparks) {
    const p = project(state, spark.x, spark.y, spark.z);
    ctx.fillStyle = `rgba(255,226,154,${Math.max(0, spark.life)})`;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, Math.max(2, p.s * 4), 0, Math.PI * 2); ctx.fill();
  }
  for (const splash of state.world.splashes) {
    const p = project(state, splash.x, 1, splash.z);
    ctx.strokeStyle = `rgba(220,245,245,${splash.life * 0.6})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, (1.5 - splash.life) * 60 * p.s + 10, (1.5 - splash.life) * 18 * p.s + 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The courier plane from behind: teak fuselage, batik wings, twin floats,
// a scarfed pilot and lanterns on the wingtips.
function drawPlane(ctx, state, now) {
  const plane = state.plane;
  const shakeX = plane.shake ? Math.sin(now * 47) * plane.shake * 7 : 0;
  const shakeY = plane.shake ? Math.cos(now * 53) * plane.shake * 5 : 0;
  const cx = VIEW.width / 2 + plane.bank * 46 + shakeX;
  const cy = 566 - plane.pitch * 34 + Math.sin(now * 2.1) * 3 + shakeY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.42);

  // Wake spray when skimming the sea.
  if (plane.y < 34) {
    ctx.fillStyle = 'rgba(230,248,248,.55)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 74, 96, 66, 13, side * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Main wing with batik bands and rounded tips.
  const wing = ctx.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, '#8a4a6e');
  wing.addColorStop(0.5, '#c95d63');
  wing.addColorStop(1, '#e2695c');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-224, 28);
  ctx.quadraticCurveTo(-232, -8, -194, -14);
  ctx.lineTo(194, -14);
  ctx.quadraticCurveTo(232, -8, 224, 28);
  ctx.quadraticCurveTo(120, 40, 0, 38);
  ctx.quadraticCurveTo(-120, 42, -224, 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,184,77,.85)';
  for (const bx of [-168, -112, 112, 168]) {
    ctx.beginPath(); ctx.ellipse(bx, 12, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(36,18,57,.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-224, 28); ctx.quadraticCurveTo(0, 46, 224, 28);
  ctx.stroke();

  // Wing struts down to the floats.
  ctx.strokeStyle = '#5a3a26';
  ctx.lineWidth = 7;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 44, 30); ctx.lineTo(side * 76, 88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 150, 24); ctx.lineTo(side * 80, 88); ctx.stroke();
  }
  // Twin floats.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1d7a7a';
    ctx.beginPath(); ctx.ellipse(side * 78, 98, 58, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath(); ctx.ellipse(side * 78, 92, 58, 7, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Fuselage: teak barrel tapering to the tail.
  const body = ctx.createLinearGradient(0, -64, 0, 66);
  body.addColorStop(0, '#a9713f');
  body.addColorStop(0.55, '#8a5a30');
  body.addColorStop(1, '#6b4222');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -72);
  ctx.quadraticCurveTo(46, -58, 48, 6);
  ctx.quadraticCurveTo(46, 52, 18, 72);
  ctx.lineTo(-18, 72);
  ctx.quadraticCurveTo(-46, 52, -48, 6);
  ctx.quadraticCurveTo(-46, -58, 0, -72);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(36,18,57,.4)';
  ctx.lineWidth = 2;
  for (const ry of [-34, -6, 24, 50]) {
    ctx.beginPath(); ctx.ellipse(0, ry, 47 - Math.abs(ry) * 0.24, 9, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }

  // Cargo crates strapped behind the cockpit.
  ctx.fillStyle = '#c98d4e';
  ctx.fillRect(-30, 26, 26, 24);
  ctx.fillRect(6, 30, 24, 22);
  ctx.strokeStyle = '#7a4a26';
  ctx.strokeRect(-30, 26, 26, 24);
  ctx.strokeRect(6, 30, 24, 22);

  // Cockpit, pilot and streaming scarf.
  ctx.fillStyle = '#2b1a4d';
  ctx.beginPath(); ctx.ellipse(0, -30, 27, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -38, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath(); ctx.arc(0, -43, 14.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -30);
  ctx.quadraticCurveTo(38, -22 + Math.sin(now * 9) * 6, 66, -8 + Math.sin(now * 11) * 9);
  ctx.stroke();

  // Tailplane and fin with a sun motif.
  ctx.fillStyle = '#c95d63';
  ctx.beginPath();
  ctx.moveTo(-96, 84); ctx.quadraticCurveTo(0, 68, 96, 84);
  ctx.quadraticCurveTo(0, 98, -96, 84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4a6e';
  ctx.beginPath();
  ctx.moveTo(-6, 88); ctx.lineTo(0, 34); ctx.lineTo(20, 88);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.beginPath(); ctx.arc(5, 66, 9, 0, Math.PI * 2); ctx.fill();

  // Propeller blur ahead of the nose, hinted above the fuselage.
  ctx.save();
  ctx.translate(0, -84);
  ctx.rotate(plane.propAngle);
  ctx.fillStyle = 'rgba(240,220,200,.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.PI / 2);
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(0, -84, 9, 0, Math.PI * 2); ctx.fill();

  // Wingtip lanterns, lit.
  for (const side of [-1, 1]) {
    const lx = side * 216; const ly = 6;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 40);
    glow.addColorStop(0, 'rgba(255,226,154,.95)');
    glow.addColorStop(1, 'rgba(255,184,77,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 42, ly - 42, 84, 84);
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath(); ctx.ellipse(lx, ly, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.lanternHot;
    ctx.beginPath(); ctx.ellipse(lx, ly, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
  grad.addColorStop(0, 'rgba(10,6,26,0)');
  grad.addColorStop(1, 'rgba(10,6,26,.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
