// Meteors: the threat. One job: spawn tumbling rocks, let them fall and spin,
// and draw them as cratered boulders with a hot rim.

export function makeMeteor(x, y, fallSpeed, radius) {
  const craters = [];
  const craterCount = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < craterCount; i++) {
    craters.push({
      dx: (Math.random() - 0.5) * radius,
      dy: (Math.random() - 0.5) * radius,
      r: radius * (0.18 + Math.random() * 0.16),
    });
  }
  return {
    kind: 'meteor',
    x,
    y,
    radius,
    fallSpeed,
    spin: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() - 0.5) * 3.2,
    drift: (Math.random() - 0.5) * 46,
    craters,
    nearMissScored: false,
    trail: [],
  };
}

export function spawnMeteor(list, playWidth, fallSpeed) {
  const radius = 17 + Math.random() * 13;
  const x = radius + 12 + Math.random() * (playWidth - 2 * (radius + 12));
  list.push(makeMeteor(x, -radius - 10, fallSpeed, radius));
}

export function updateMeteors(list, dt) {
  for (const meteor of list) {
    meteor.y += meteor.fallSpeed * dt;
    meteor.x += meteor.drift * dt;
    meteor.spin += meteor.spinSpeed * dt;
    meteor.trail.push({ x: meteor.x, y: meteor.y });
    if (meteor.trail.length > 7) meteor.trail.shift();
  }
}

export function drawMeteor(ctx, meteor) {
  ctx.save();
  // Faint ember trail.
  for (let i = 0; i < meteor.trail.length; i++) {
    const p = meteor.trail[i];
    ctx.globalAlpha = (i / meteor.trail.length) * 0.25;
    ctx.fillStyle = '#ff7a3d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, meteor.radius * (0.4 + 0.5 * (i / meteor.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.translate(meteor.x, meteor.y);
  ctx.rotate(meteor.spin);
  // Rocky body: a lumpy polygon built from the radius.
  ctx.fillStyle = '#8a5a3b';
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = meteor.radius * (0.86 + 0.14 * Math.sin(i * 2.7 + 1.3));
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Craters.
  ctx.fillStyle = '#5d3a24';
  for (const crater of meteor.craters) {
    ctx.beginPath();
    ctx.arc(crater.dx, crater.dy, crater.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hot rim on the leading edge.
  ctx.strokeStyle = 'rgba(255, 150, 60, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, meteor.radius - 2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}
