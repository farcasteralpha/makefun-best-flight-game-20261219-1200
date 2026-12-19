// Input: keyboard and mouse steering, throttle, parcel drop and menus.
// The mouse sets a target bank/pitch; keys nudge the same targets, so both
// devices feel like one stick.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0.5, mouseY: 0.5, mouseActive: false,
    pressed: new Set(),
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) / rect.width;
    input.mouseY = (event.clientY - rect.top) / rect.height;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) / rect.width;
    input.mouseY = (event.clientY - rect.top) / rect.height;
    input.mouseActive = true;
    input.pressed.add('click');
  });

  return input;
}

export function takePressed(input, key) {
  if (!input.pressed.has(key)) return false;
  input.pressed.delete(key);
  return true;
}

export function clearPressed(input) {
  input.pressed.clear();
}

// Desired bank (-1..1, right positive) and pitch (-1..1, climb positive).
export function steerTargets(input) {
  let bank = 0;
  let pitch = 0;
  if (input.mouseActive) {
    bank = clamp((input.mouseX - 0.5) * 2.4, -1, 1);
    pitch = clamp((0.52 - input.mouseY) * 2.2, -1, 1);
  }
  if (input.keys.has('a') || input.keys.has('arrowleft')) bank = -1;
  if (input.keys.has('d') || input.keys.has('arrowright')) bank = 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) pitch = 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) pitch = -1;
  return { bank, pitch };
}

export function throttleHeld(input) {
  return input.keys.has('shift') ? 1 : (input.keys.has('control') || input.keys.has('c') ? -1 : 0);
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
