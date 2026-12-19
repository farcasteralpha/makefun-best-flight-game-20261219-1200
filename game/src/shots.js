// Screenshot poses: ?shot=play|title|win|loss&seed=N freezes a rich,
// deterministic moment of the real game so the maker can capture it.
// Nothing here fakes art — it only places the plane and the manifest.

export function applyShot(state, shot) {
  const { plane, world, sortie } = state;
  if (shot === 'title') {
    state.screen = 'title';
    plane.z = 420; plane.y = 104; plane.bank = 0.34; plane.pitch = 0.12;
    return;
  }
  if (shot === 'play') {
    state.screen = 'fly';
    // Mid-route: first ring threaded, next ring dead ahead, dock glowing.
    const ring = world.rings[1] || world.rings[0];
    plane.x = ring.x - 14;
    plane.y = ring.y + 4;
    plane.z = ring.z - 300;
    plane.bank = 0.38; plane.pitch = 0.14; plane.speed = 118;
    plane.fuel = 74; plane.hull = 88; plane.parcelsLeft = 4;
    world.rings[0].passed = true;
    sortie.ringsHit = 1; sortie.combo = 2; sortie.score = 1240;
    sortie.delivered = 1; sortie.timeLeft = 96; sortie.elapsed = 54;
    if (world.docks[0]) world.docks[0].delivered = true;
    sortie.message = 'Ring threaded! +280 · combo ×2';
    sortie.messageUntil = Number.MAX_SAFE_INTEGER;
    return;
  }
  if (shot === 'win') {
    state.screen = 'debrief';
    plane.z = world.strip.z - 520; plane.y = 58; plane.bank = 0.1; plane.speed = 84;
    plane.fuel = 41; plane.hull = 76; plane.parcelsLeft = 1;
    world.rings.forEach((r) => { r.passed = true; });
    world.docks.forEach((d) => { d.delivered = true; });
    sortie.ringsHit = world.rings.length;
    sortie.delivered = world.docks.length;
    sortie.combo = 5; sortie.score = 4860; sortie.elapsed = 118; sortie.timeLeft = 32;
    sortie.outcome = 'win';
    sortie.reason = 'Wheels down between the lanterns. Every parcel home.';
    return;
  }
  if (shot === 'loss') {
    state.screen = 'debrief';
    const storm = world.storms[0];
    plane.x = storm ? storm.x - 30 : 0;
    plane.y = 72; plane.z = storm ? storm.z - 380 : 1400;
    plane.bank = -0.55; plane.pitch = -0.3; plane.speed = 64;
    plane.fuel = 9; plane.hull = 14; plane.parcelsLeft = 2;
    sortie.ringsHit = 2; sortie.delivered = 0; sortie.combo = 0;
    sortie.score = 640; sortie.elapsed = 87; sortie.timeLeft = 12;
    sortie.outcome = 'loss';
    sortie.reason = 'The little plane came apart over the strait.';
  }
}
