// Star shards: the golden pickups. One job: spawn them, let them fall with a
// gentle sway, and draw them as glowing four-point stars.

export function makeShard(x, y, fallSpeed, swayPhase) {
  return {
    kind: 'shard',
    x,
    y,
    radius: 15,
    fallSpeed,
    swayPhase,
    swayAmp: 26,
    spin: 0,
  };
}

export function spawnShard(list, playWidth, fallSpeed) {
  const x = 30 + Math.random() * (playWidth - 60);
  list.push(makeShard(x, -24, fallSpeed, Math.random() * Math.PI * 2));
}

export function updateShards(list, dt, time) {
  for (const shard of list) {
    shard.y += shard.fallSpeed * dt;
    shard.x += Math.sin(time * 2.2 + shard.swayPhase) * shard.swayAmp * dt;
    shard.spin += dt * 2;
  }
}

export function drawShard(ctx, shard, time) {
  const twinkle = 0.75 + Math.sin(time * 6 + shard.spin * 3) * 0.25;
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(Math.sin(shard.spin) * 0.35);
  // Glow.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, `rgba(255, 214, 90, ${0.55 * twinkle})`);
  glow.addColorStop(1, 'rgba(255, 214, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  // Four-point star.
  ctx.fillStyle = '#ffd65a';
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.quadraticCurveTo(3, -3, 17, 0);
  ctx.quadraticCurveTo(3, 3, 0, 17);
  ctx.quadraticCurveTo(-3, 3, -17, 0);
  ctx.quadraticCurveTo(-3, -3, 0, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8d6';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
