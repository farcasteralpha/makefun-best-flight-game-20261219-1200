// Lentera Langit — main loop and screen flow.
// Title → route briefing on the title card → flight → debrief, with pause,
// restart and three routes of rising weather. Keyboard and mouse throughout.

import { ROUTES } from './config.js';
import { createAudio } from './audio.js';
import { dropParcel, newPlane, newSortie, stepFlight } from './flight.js';
import { drawDebrief, drawHud, drawPause, drawTitle } from './hud.js';
import { clearPressed, createInput, steerTargets, takePressed, throttleHeld } from './input.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';
import { buildWorld } from './world.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const state = {
  screen: 'title',
  routeIndex: 0,
  plane: newPlane(),
  world: buildWorld(ROUTES[0], seed),
  sortie: newSortie(ROUTES[0]),
  best: [0, 0, 0],
};

function startRoute(index) {
  state.routeIndex = Math.max(0, Math.min(ROUTES.length - 1, index));
  const route = ROUTES[state.routeIndex];
  state.plane = newPlane();
  state.world = buildWorld(route, seed);
  state.sortie = newSortie(route);
  state.screen = 'fly';
  state.sortie.message = `${route.name} — ${route.brief}`;
  state.sortie.messageUntil = performance.now() / 1000 + 4;
}

function toTitle() {
  state.screen = 'title';
  state.plane = newPlane();
  state.world = buildWorld(ROUTES[state.routeIndex], seed);
  state.sortie = newSortie(ROUTES[state.routeIndex]);
  state.plane.z = 420; state.plane.y = 104; state.plane.bank = 0.3;
}

if (shot) {
  startRoute(0);
  applyShot(state, shot);
} else {
  toTitle();
}

let last = performance.now() / 1000;
let alarmAt = 0;

function frame() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, Math.max(0.001, now - last));
  last = now;

  if (takePressed(input, 'm')) audio.toggleMute();
  if (input.pressed.size) audio.unlock();

  if (state.screen === 'title') {
    for (const key of ['1', '2', '3']) {
      if (takePressed(input, key)) {
        state.routeIndex = Number(key) - 1;
        state.world = buildWorld(ROUTES[state.routeIndex], seed);
      }
    }
    if (!shot) {
      state.plane.z += dt * 60;
      state.plane.bank = Math.sin(now * 0.5) * 0.3;
    }
    if (takePressed(input, 'enter') || takePressed(input, 'click')) startRoute(state.routeIndex);
  } else if (state.screen === 'fly') {
    if (takePressed(input, 'p') || takePressed(input, 'escape')) state.screen = 'pause';
    else if (takePressed(input, 'r')) startRoute(state.routeIndex);
    else {
      if (takePressed(input, ' ') || takePressed(input, 'click')) {
        if (dropParcel(state, now)) audio.drop();
      }
      const events = shot ? [] : stepFlight(state, steerTargets(input), throttleHeld(input), dt, now);
      for (const event of events) {
        if (event === 'ring') audio.ring(state.sortie.combo);
        else if (event === 'delivered') audio.delivered();
        else if (event === 'thud' || event === 'splash') audio.thud();
        else if (event === 'fanfare') audio.fanfare();
      }
      if ((state.plane.fuel < 20 || state.plane.stall) && now > alarmAt) {
        audio.alarm();
        alarmAt = now + 1.1;
      }
      if (state.sortie.outcome) {
        state.screen = 'debrief';
        state.best[state.routeIndex] = Math.max(state.best[state.routeIndex], state.sortie.score);
      }
    }
  } else if (state.screen === 'pause') {
    if (takePressed(input, 'p') || takePressed(input, 'enter')) state.screen = 'fly';
    else if (takePressed(input, 'r')) startRoute(state.routeIndex);
    else if (takePressed(input, 'escape')) toTitle();
  } else if (state.screen === 'debrief') {
    if (takePressed(input, 'enter')) {
      const next = state.sortie.outcome === 'win'
        ? Math.min(ROUTES.length - 1, state.routeIndex + 1)
        : state.routeIndex;
      startRoute(next);
    } else if (takePressed(input, 'r')) startRoute(state.routeIndex);
    else if (takePressed(input, 'escape')) toTitle();
  }
  clearPressed(input);

  audio.setEngine(state.plane.speed / 168, state.screen === 'fly');
  drawScene(ctx, state, shot ? 12.5 : now);
  if (state.screen === 'fly' || state.screen === 'pause') drawHud(ctx, state, shot ? 12.5 : now);
  if (state.screen === 'title') drawTitle(ctx, state, now);
  if (state.screen === 'pause') drawPause(ctx);
  if (state.screen === 'debrief') drawDebrief(ctx, state);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
