// Particles and floating score text. One job: bursts of sparks and debris on
// catches and impacts, plus the little "+10" / "NEAR MISS +5" labels that
// float up and fade.

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.65);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: 0.45 + Math.random() * 0.45,
      age: 0,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

export function addFloater(floaters, x, y, text, color) {
  floaters.push({ x, y, text, color, age: 0, life: 1.1 });
}

// Bomb shockwave: an expanding ring that fades as it travels.
export function addShockwave(rings, x, y, color, maxRadius) {
  rings.push({ x, y, radius: 12, maxRadius: maxRadius || 460, age: 0, life: 0.55, color: color || '#8fd8ff' });
}

export function updateShockwaves(rings, dt) {
  for (let i = rings.length - 1; i >= 0; i--) {
    const ring = rings[i];
    ring.age += dt;
    const t = Math.min(1, ring.age / ring.life);
    ring.radius = 12 + (ring.maxRadius - 12) * (1 - Math.pow(1 - t, 3));
    if (ring.age >= ring.life) rings.splice(i, 1);
  }
}

export function drawShockwaves(ctx, rings) {
  ctx.save();
  for (const ring of rings) {
    const t = Math.min(1, ring.age / ring.life);
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 7 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = Math.max(0, 0.5 * (1 - t));
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

export function updateFloaters(floaters, dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.age += dt;
    f.y -= 42 * dt;
    if (f.age >= f.life) floaters.splice(i, 1);
  }
}

export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.restore();
}

export function drawFloaters(ctx, floaters) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui, sans-serif';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}
