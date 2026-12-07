// input.js — keyboard + mouse, satu objek keadaan yang dibaca world.js.
// WASD/panah gerak, X umpan, C terobosan, Z/Spasi tembak, Shift sprint,
// P jeda, R ulang, 1/2/3 cuaca, Enter mulai. Klik mouse: rekan = umpan,
// gawang = tembak, ruang kosong = terobosan.

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    sprint: false, space: false,
    mouseX: 640, mouseY: 360, mouseDown: false,
    pressedPass: false, pressedThrough: false, pressedShoot: false,
    pressedClick: false, pressedPause: false, pressedRestart: false,
    pressedEnter: false, weatherKey: null, shotPower: 70,
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'space',
};

export function bindInput(input, canvas, hooks) {
  window.addEventListener('keydown', (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) { input[mapped] = true; e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'KeyX') input.pressedPass = true;
    if (e.code === 'KeyC') input.pressedThrough = true;
    if (e.code === 'KeyZ') input.pressedShoot = true;
    if (e.code === 'KeyP') input.pressedPause = true;
    if (e.code === 'KeyR') input.pressedRestart = true;
    if (e.code === 'Enter') input.pressedEnter = true;
    if (e.code === 'Digit1') input.weatherKey = 'kering';
    if (e.code === 'Digit2') input.weatherKey = 'hujan';
    if (e.code === 'Digit3') input.weatherKey = 'malam';
    if (hooks && hooks.onKey) hooks.onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    input.mouseY = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    input.mouseY = ((e.clientY - r.top) / r.height) * 720;
    input.mouseDown = true;
    input.pressedClick = true;
    if (hooks && hooks.onClick) hooks.onClick(input.mouseX, input.mouseY);
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.sprint = false; input.space = false;
  });
}
