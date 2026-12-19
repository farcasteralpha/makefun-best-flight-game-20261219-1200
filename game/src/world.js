// World building: one seeded archipelago per route — islands with rice
// terraces and stilt villages, lantern rings, parcel docks, storm cells,
// kite-birds and the home landing strip at the end of the course.

import { makeRng, rngRange, seedFromText } from './random.js';

const ISLAND_NAMES = [
  'Pulau Lentera', 'Pulau Karang', 'Pulau Senja', 'Pulau Ombak', 'Pulau Cengkeh',
  'Pulau Nelayan', 'Pulau Bintang', 'Pulau Rempah', 'Pulau Angin', 'Pulau Terumbu',
];

export function buildWorld(route, seed) {
  const rng = makeRng(seedFromText(route.name) ^ (seed * 2654435761));
  const courseLength = 700 + route.rings * 320 + route.drops * 540 + 700;

  const islands = [];
  for (let z = 160; z < courseLength + 700; z += rngRange(rng, 150, 240)) {
    const side = rng() < 0.5 ? -1 : 1;
    islands.push({
      x: side * rngRange(rng, 55, 300),
      z,
      radius: rngRange(rng, 42, 96),
      peak: rngRange(rng, 28, 80),
      volcano: route.id === 3 && z > courseLength * 0.45 && z < courseLength * 0.45 + 260,
      terraces: rng() < 0.65,
      village: rng() < 0.7,
      palms: Math.floor(rngRange(rng, 4, 11)),
      hue: rng(),
      name: ISLAND_NAMES[Math.floor(rng() * ISLAND_NAMES.length)],
      seed: Math.floor(rng() * 1e9),
    });
  }
  // One generous home island carries the landing strip.
  islands.push({
    x: 0, z: courseLength + 260, radius: 150, peak: 22, volcano: false,
    terraces: true, village: true, palms: 12, hue: 0.4,
    name: 'Pulau Pulang', seed: 777,
  });

  const rings = [];
  for (let i = 0; i < route.rings; i++) {
    rings.push({
      x: rngRange(rng, -88, 88),
      y: rngRange(rng, 52, 148),
      z: 620 + i * 320 + rngRange(rng, -40, 40),
      radius: route.ringRadius / 3.2,
      passed: false, missed: false,
    });
  }

  const docks = [];
  for (let i = 0; i < route.drops; i++) {
    docks.push({
      x: rngRange(rng, -70, 70),
      z: 1050 + route.rings * 320 + i * 540,
      radius: 19, delivered: false, name: ISLAND_NAMES[(i * 3 + route.id) % ISLAND_NAMES.length],
    });
  }

  const storms = [];
  for (let i = 0; i < route.storms; i++) {
    storms.push({
      x: rngRange(rng, -110, 110),
      y: rngRange(rng, 85, 165),
      z: 1000 + i * ((courseLength - 1400) / Math.max(1, route.storms)) + rngRange(rng, -80, 80),
      radius: rngRange(rng, 30, 46), seed: Math.floor(rng() * 1e9),
    });
  }

  const birds = [];
  for (let i = 0; i < route.birds; i++) {
    birds.push({
      baseX: rngRange(rng, -100, 100), y: rngRange(rng, 60, 150),
      z: 800 + i * ((courseLength - 1200) / Math.max(1, route.birds)),
      phase: rng() * Math.PI * 2, sway: rngRange(rng, 26, 60), hit: false,
    });
  }

  return {
    route, islands, rings, docks, storms, birds, courseLength,
    strip: { x: 0, z: courseLength + 260, width: 26, length: 240 },
    parcels: [], splashes: [], sparks: [],
  };
}

// Next objective the HUD arrow points at: rings in order, then docks,
// then the landing strip once every delivery is done.
export function nextObjective(world) {
  const ring = world.rings.find((r) => !r.passed && !r.missed);
  if (ring) return { kind: 'ring', x: ring.x, y: ring.y, z: ring.z, label: 'Lantern ring' };
  const dock = world.docks.find((d) => !d.delivered);
  if (dock) return { kind: 'dock', x: dock.x, y: 72, z: dock.z, label: `Drop parcel — ${dock.name}` };
  return { kind: 'strip', x: world.strip.x, y: 58, z: world.strip.z, label: 'Land on Pulau Pulang — descend at the lanterns' };
}

export function objectivesDone(world) {
  return world.rings.every((r) => r.passed || r.missed)
    && world.docks.every((d) => d.delivered);
}
