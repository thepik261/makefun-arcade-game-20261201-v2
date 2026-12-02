// Salvage tug: the ship the player pilots along the bottom of the screen.
// One job: hold the tug's position, move it from keyboard or mouse input,
// and draw it (hull, cabin, salvage claw, engine flame, shield blink).

const DASH_MS = 180;
const DASH_COOLDOWN_MS = 1600;
const DASH_SPEED_MULT = 2.6;

export function createShip(playWidth, playHeight) {
  return {
    width: 92,
    height: 36,
    x: playWidth / 2 - 46,
    y: playHeight - 96,
    speed: 560,
    shieldUntil: 0,
    dashUntil: 0,
    dashCooldownUntil: 0,
    flamePhase: 0,
  };
}

export function resetShip(ship, playWidth, playHeight) {
  ship.x = playWidth / 2 - ship.width / 2;
  ship.y = playHeight - 96;
  ship.shieldUntil = 0;
  ship.dashUntil = 0;
  ship.dashCooldownUntil = 0;
}

// Dash: a short speed burst with brief invulnerability. Returns false while
// the cooldown is still running.
export function startDash(ship, now) {
  if (now < ship.dashCooldownUntil) return false;
  ship.dashUntil = now + DASH_MS;
  ship.dashCooldownUntil = now + DASH_COOLDOWN_MS;
  return true;
}

export function shipIsDashing(ship, now) {
  return now < ship.dashUntil;
}

// 0..1 readiness of the dash: 1 means ready to dash again.
export function dashReadiness(ship, now) {
  if (now >= ship.dashCooldownUntil) return 1;
  const span = DASH_COOLDOWN_MS - DASH_MS;
  return Math.max(0, Math.min(1, (now - ship.dashUntil) / span));
}

export function updateShip(ship, input, dt, playWidth, now) {
  let direction = 0;
  if (input.left) direction -= 1;
  if (input.right) direction += 1;
  const speed = ship.speed * (shipIsDashing(ship, now) ? DASH_SPEED_MULT : 1);
  if (direction !== 0) {
    ship.x += direction * speed * dt;
  } else if (input.mouseX !== null) {
    // Mouse steering: ease toward the pointer, same frame, no lag.
    const target = input.mouseX - ship.width / 2;
    const diff = target - ship.x;
    const step = speed * 1.6 * dt;
    ship.x += Math.max(-step, Math.min(step, diff));
  }
  if (ship.x < 8) ship.x = 8;
  if (ship.x > playWidth - ship.width - 8) ship.x = playWidth - ship.width - 8;
  ship.flamePhase += dt;
}

export function shipIsShielded(ship, now) {
  // The post-hit shield and the dash both grant brief invulnerability.
  return now < ship.shieldUntil || shipIsDashing(ship, now);
}

export function drawShip(ctx, ship, now, time) {
  // Shield blink: while shielded, the tug flickers so the player sees the grace period.
  if (shipIsShielded(ship, now) && Math.floor(now / 110) % 2 === 0) return;
  const cx = ship.x + ship.width / 2;
  const cy = ship.y + ship.height / 2;

  // Engine flame: longer and brighter while dashing.
  const dashing = shipIsDashing(ship, now);
  const flicker = (14 + Math.sin(time * 31 + ship.flamePhase * 9) * 5) * (dashing ? 2.1 : 1);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(cx - 13, ship.y + ship.height - 2);
  ctx.lineTo(cx + 13, ship.y + ship.height - 2);
  ctx.lineTo(cx, ship.y + ship.height + flicker);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.moveTo(cx - 7, ship.y + ship.height - 2);
  ctx.lineTo(cx + 7, ship.y + ship.height - 2);
  ctx.lineTo(cx, ship.y + ship.height + flicker * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Hull.
  ctx.save();
  ctx.fillStyle = '#2f6fb2';
  ctx.strokeStyle = '#9fd0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ship.x + 4, ship.y + ship.height);
  ctx.lineTo(ship.x + 10, ship.y + 10);
  ctx.lineTo(ship.x + 26, ship.y);
  ctx.lineTo(ship.x + ship.width - 26, ship.y);
  ctx.lineTo(ship.x + ship.width - 10, ship.y + 10);
  ctx.lineTo(ship.x + ship.width - 4, ship.y + ship.height);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cabin dome.
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.arc(cx, ship.y + 12, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#123a5e';
  ctx.fillRect(ship.x + 14, ship.y + 22, 10, 6);
  ctx.fillRect(ship.x + ship.width - 24, ship.y + 22, 10, 6);
  // Salvage claw on top: the scoop that catches shards.
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 22, ship.y + 2);
  ctx.quadraticCurveTo(cx - 26, ship.y - 12, cx - 12, ship.y - 12);
  ctx.moveTo(cx + 22, ship.y + 2);
  ctx.quadraticCurveTo(cx + 26, ship.y - 12, cx + 12, ship.y - 12);
  ctx.stroke();
  ctx.restore();

  // Shield ring while protected; cyan dash ring while dashing.
  if (shipIsShielded(ship, now)) {
    ctx.save();
    ctx.strokeStyle = dashing ? 'rgba(120, 240, 255, 0.95)' : 'rgba(120, 220, 255, 0.8)';
    ctx.lineWidth = dashing ? 4 : 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
