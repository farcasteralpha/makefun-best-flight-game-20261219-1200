// Flight model and sortie rules: throttle, bank, stall, wind gusts, fuel,
// hull damage, ring threading, parcel drops and the final landing.

import { PLANE } from './config.js';
import { clamp } from './input.js';
import { objectivesDone } from './world.js';

export function newPlane() {
  return {
    x: 0, y: 96, z: 0, heading: 18, speed: PLANE.cruiseSpeed,
    bank: 0, pitch: 0, vy: 0, fuel: 100, hull: 100,
    parcelsLeft: 6, propAngle: 0, shake: 0, stall: false,
  };
}

export function newSortie(route) {
  return {
    score: 0, combo: 0, ringsHit: 0, delivered: 0,
    timeLeft: route.time, elapsed: 0, message: '', messageUntil: 0,
    outcome: null, reason: '',
  };
}

function say(sortie, text, now) {
  sortie.message = text;
  sortie.messageUntil = now + 2.6;
}

// Advance one frame. Returns event names the caller turns into sound.
export function stepFlight(state, steer, throttle, dt, now) {
  const { plane, world, sortie } = state;
  const events = [];
  sortie.elapsed += dt;
  sortie.timeLeft -= dt;
  if (sortie.timeLeft <= 0) return finish(state, false, 'Dusk fell before the last delivery.');

  // Stick response softens at low speed, sharpens with throttle.
  const authority = clamp(plane.speed / PLANE.cruiseSpeed, 0.45, 1.5);
  plane.bank += (steer.bank - plane.bank) * Math.min(1, dt * 3.2 * authority);
  plane.pitch += (steer.pitch - plane.pitch) * Math.min(1, dt * 2.8 * authority);

  const targetSpeed = throttle > 0 ? PLANE.maxSpeed
    : throttle < 0 ? PLANE.minSpeed + 8
    : PLANE.cruiseSpeed + plane.pitch * -18;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 0.55);
  plane.speed = clamp(plane.speed, PLANE.minSpeed, PLANE.maxSpeed);

  plane.stall = plane.speed < PLANE.stallSpeed && plane.pitch > 0.25;
  const lift = plane.stall ? -34 : plane.pitch * PLANE.climbRate * authority;
  plane.vy += (lift - plane.vy) * Math.min(1, dt * 2.4);
  plane.y += plane.vy * dt;

  // Wind: a slow seeded sway plus hard shoves inside storm cells.
  let wind = Math.sin(now * 0.35 + plane.z * 0.002) * world.route.wind * 7;
  for (const storm of world.storms) {
    const dz = storm.z - plane.z;
    if (Math.abs(dz) < storm.radius && Math.abs(storm.x - plane.x) < storm.radius
        && Math.abs(storm.y - plane.y) < storm.radius) {
      wind += Math.sin(now * 6.1) * 46;
      plane.shake = Math.max(plane.shake, 0.55);
      damage(state, dt * 3.2, events);
    }
  }
  plane.x += (plane.bank * 52 * authority + wind) * dt;
  plane.x = clamp(plane.x, -185, 185);
  plane.heading = (18 + plane.x * 0.22 + plane.bank * 26 + 360) % 360;
  plane.z += plane.speed * dt * 0.95;
  plane.propAngle += dt * (14 + plane.speed * 0.35);
  plane.shake = Math.max(0, plane.shake - dt * 1.6);

  plane.fuel -= dt * (throttle > 0 ? PLANE.boostBurn : PLANE.fuelBurn);
  if (plane.fuel <= 0) return finish(state, false, 'The tank ran dry over open sea.');

  // Touchdown: low and slow over the lantern strip settles her home.
  if (objectivesDone(world) && plane.y < 27 && plane.speed < 122
      && Math.abs(plane.x - world.strip.x) < world.strip.width + 8
      && Math.abs(plane.z - world.strip.z) < world.strip.length / 2) {
    return finish(state, true, 'Wheels down between the lanterns. Every parcel home.');
  }

  // Sea and island collisions.
  if (plane.y < 9) {
    const overStrip = Math.abs(plane.x - world.strip.x) < world.strip.width
      && Math.abs(plane.z - world.strip.z) < world.strip.length / 2;
    if (overStrip && objectivesDone(world) && plane.speed < 118) {
      return finish(state, true, 'Wheels down between the lanterns. Every parcel home.');
    }
    if (overStrip && !objectivesDone(world)) {
      plane.y = 9; plane.vy = Math.abs(plane.vy) * 0.4;
      say(sortie, 'Not yet — finish the route first!', now);
    } else if (objectivesDone(world) && plane.speed < 122
        && Math.abs(plane.x - world.strip.x) < 64
        && world.strip.z - plane.z > 0 && world.strip.z - plane.z < 460) {
      // Forgiving approach corridor: skimming the swell on final bounces
      // her back up with a warning instead of ending the sortie.
      plane.y = 11; plane.vy = 14;
      say(sortie, 'Flare! Ease her down between the lanterns.', now);
    } else {
      return finish(state, false, plane.speed > 120
        ? 'Too fast — the floats dug in and flipped her.'
        : 'Ditched in the swell, short of the dock.');
    }
  }
  plane.y = Math.min(plane.y, 205);
  for (const island of world.islands) {
    const dz = island.z - plane.z;
    if (Math.abs(dz) > island.radius) continue;
    const dx = island.x - plane.x;
    const ground = island.peak * Math.max(0, 1 - Math.hypot(dx, dz) / island.radius);
    if (plane.y < ground + 6 && ground > 12) {
      damage(state, 26, events);
      plane.y = ground + 16; plane.vy = 22; plane.shake = 1;
      say(sortie, `Clipped ${island.name}! Hull groaning.`, now);
      events.push('thud');
    }
  }

  // Rings: judged as the plane crosses each ring's plane.
  for (const ring of world.rings) {
    if (ring.passed || ring.missed || plane.z < ring.z) continue;
    const dist = Math.hypot(plane.x - ring.x, plane.y - ring.y);
    if (dist <= ring.radius + 4) {
      ring.passed = true;
      sortie.ringsHit += 1;
      sortie.combo += 1;
      const gained = 120 + sortie.combo * 30 + Math.round(plane.speed);
      sortie.score += gained;
      sortie.timeLeft += 4;
      say(sortie, `Ring threaded! +${gained} · combo ×${sortie.combo}`, now);
      burst(world, ring.x, ring.y, ring.z);
      events.push('ring');
    } else {
      ring.missed = true;
      sortie.combo = 0;
      say(sortie, 'Missed the ring — the lanterns dim.', now);
    }
  }

  // Kite-birds drift across the course; brushing one costs hull.
  for (const bird of world.birds) {
    if (bird.hit) continue;
    const bx = bird.baseX + Math.sin(now * 0.7 + bird.phase) * bird.sway;
    if (Math.abs(bird.z - plane.z) < 7 && Math.hypot(bx - plane.x, bird.y - plane.y) < 11) {
      bird.hit = true;
      damage(state, 12, events);
      plane.shake = 0.8;
      say(sortie, 'Kite-bird strike! Feathers everywhere.', now);
      events.push('thud');
    }
  }

  stepParcels(state, dt, now, events);
  if (plane.hull <= 0) return finish(state, false, 'The little plane came apart over the strait.');
  return events;
}

function damage(state, amount, events) {
  state.plane.hull = Math.max(0, state.plane.hull - amount);
  if (amount > 1) events.push('damage');
}

function burst(world, x, y, z) {
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    world.sparks.push({
      x, y, z, vx: Math.cos(angle) * 16, vy: Math.sin(angle) * 16, life: 0.9,
    });
  }
}

export function dropParcel(state, now) {
  const { plane, world, sortie } = state;
  if (plane.parcelsLeft <= 0) { say(sortie, 'No parcels left in the hold!', now); return false; }
  plane.parcelsLeft -= 1;
  world.parcels.push({
    x: plane.x, y: plane.y - 4, z: plane.z + 6,
    vx: plane.bank * 30, vy: -4, vz: plane.speed * 0.95, spin: 0,
  });
  say(sortie, 'Parcel away — watch the dock glow!', now);
  return true;
}

function stepParcels(state, dt, now, events) {
  const { world, sortie } = state;
  for (const parcel of world.parcels) {
    parcel.vy -= 55 * dt;
    parcel.x += parcel.vx * dt;
    parcel.y += parcel.vy * dt;
    parcel.z += parcel.vz * dt;
    parcel.spin += dt * 5;
    if (parcel.y > 4) continue;
    parcel.y = 4;
    parcel.landed = true;
    const dock = world.docks.find((d) => !d.delivered
      && Math.hypot(parcel.x - d.x, parcel.z - d.z) < d.radius + 14);
    if (dock) {
      dock.delivered = true;
      sortie.delivered += 1;
      sortie.score += 350;
      sortie.timeLeft += 8;
      say(sortie, `Delivered to ${dock.name}! +350`, now);
      events.push('delivered');
    } else {
      world.splashes.push({ x: parcel.x, z: parcel.z, life: 1.4 });
      say(sortie, 'Splash — that parcel is swimming.', now);
      events.push('splash');
    }
  }
  world.parcels = world.parcels.filter((p) => !p.landed);
  for (const splash of world.splashes) splash.life -= dt;
  world.splashes = world.splashes.filter((s) => s.life > 0);
  for (const spark of world.sparks) {
    spark.x += spark.vx * dt; spark.y += spark.vy * dt; spark.life -= dt;
  }
  world.sparks = world.sparks.filter((s) => s.life > 0);
}

function finish(state, won, reason) {
  state.sortie.outcome = won ? 'win' : 'loss';
  state.sortie.reason = reason;
  if (won) {
    state.sortie.score += Math.round(state.sortie.timeLeft) * 12
      + Math.round(state.plane.fuel) * 6 + Math.round(state.plane.hull) * 4;
  }
  return [won ? 'fanfare' : 'thud'];
}
