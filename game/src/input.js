// Keyboard and mouse input. One job: turn keys, pointer movement and clicks
// into one small state the game loop reads every frame.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    mouseX: null,
    mouseSeen: false,
    clicked: false,
    startPressed: false,
    mutePressed: false,
    dashPressed: false,
    bombPressed: false,
  };

  const KEY_ACTIONS = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (action) {
      input[action] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code === 'KeyR' || event.code === 'Enter') {
      input.startPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyM') input.mutePressed = true;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.dashPressed = true;
    if (event.code === 'KeyB') input.bombPressed = true;
  }

  function onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (action) input[action] = false;
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseSeen = true;
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseSeen = true;
    input.clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  // Edge-triggered flags: the loop takes each press exactly once.
  input.takeStart = function takeStart() {
    const pressed = input.startPressed || input.clicked;
    input.startPressed = false;
    input.clicked = false;
    return pressed;
  };

  // Keyboard start only (R / Space / Enter): a mouse click mid-game steers,
  // it must never restart the run.
  input.takeKeyStart = function takeKeyStart() {
    const pressed = input.startPressed;
    input.startPressed = false;
    return pressed;
  };

  input.takeClick = function takeClick() {
    const pressed = input.clicked;
    input.clicked = false;
    return pressed;
  };

  input.takeMute = function takeMute() {
    const pressed = input.mutePressed;
    input.mutePressed = false;
    return pressed;
  };

  // Dash (Shift) and bomb (B): edge-triggered, taken exactly once.
  input.takeDash = function takeDash() {
    const pressed = input.dashPressed;
    input.dashPressed = false;
    return pressed;
  };

  input.takeBomb = function takeBomb() {
    const pressed = input.bombPressed;
    input.bombPressed = false;
    return pressed;
  };

  return input;
}
