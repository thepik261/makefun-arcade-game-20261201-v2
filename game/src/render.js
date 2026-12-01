// Canvas drawing for everything that is not an entity: the starfield
// background, the HUD (score at the top, lives in a corner, wave number),
// event banners, the title screen and the game-over screen.

export function makeStarfield(count, width, height) {
  // Fixed-seed generator: the same sky every load, no surprises.
  let seed = 20261201;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: next() * width,
      y: next() * height,
      size: 0.6 + next() * 1.9,
      twinkle: next() * Math.PI * 2,
      speed: 6 + next() * 18,
    });
  }
  return stars;
}

export function drawBackground(ctx, stars, width, height, time, dt) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#070b1d');
  sky.addColorStop(0.55, '#0d1533');
  sky.addColorStop(1, '#1a0f33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Two soft nebula blobs, drawn in code.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#3d2b8f';
  ctx.beginPath();
  ctx.ellipse(width * 0.2, height * 0.3, 260, 150, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f5e6e';
  ctx.beginPath();
  ctx.ellipse(width * 0.85, height * 0.65, 300, 170, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drifting, twinkling stars.
  ctx.save();
  for (const star of stars) {
    star.y += star.speed * dt;
    if (star.y > height + 2) {
      star.y = -2;
    }
    const alpha = 0.45 + Math.sin(time * 2 + star.twinkle) * 0.35;
    ctx.globalAlpha = Math.max(0.15, alpha);
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.restore();

  // Floor line: the deck the shards must not touch.
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(0, height - 38);
  ctx.lineTo(width, height - 38);
  ctx.stroke();
  ctx.restore();
}

export function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, -2, 2, 4, 1);
  ctx.bezierCurveTo(6, 0, 8, 2, 8, 4);
  ctx.bezierCurveTo(8, 2, 10, 0, 12, 1);
  ctx.bezierCurveTo(18, 2, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d73' : 'rgba(255, 93, 115, 0.18)';
  ctx.fill();
  if (filled) {
    ctx.strokeStyle = '#ffd3da';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHud(ctx, game, width) {
  const { score, lives, maxLives, wave, combo } = game;
  ctx.save();
  // Score at the top, dead centre, big and unmissable.
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillStyle = '#ffd65a';
  ctx.shadowColor = 'rgba(255, 214, 90, 0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(score).padStart(6, '0'), width / 2, 52);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('SCORE', width / 2, 22);

  // Lives in the top-left corner.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('LIVES', 20, 22);
  for (let i = 0; i < maxLives; i++) {
    drawHeart(ctx, 26 + i * 34, 34, 24, i < lives);
  }

  // Wave number in the top-right corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('WAVE', width - 20, 22);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = '#8fd8ff';
  ctx.fillText(String(wave), width - 20, 56);

  // Combo meter under the score, only while a streak is alive.
  if (combo > 1) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = combo >= 6 ? '#ff9a3d' : '#ffe66d';
    ctx.fillText(`COMBO x${combo}`, width / 2, 86);
  }
  ctx.restore();
}

export function drawBanner(ctx, banner, width, height) {
  if (!banner) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = banner.color;
  ctx.shadowColor = banner.color;
  ctx.shadowBlur = 18;
  ctx.fillText(banner.text, width / 2, height * 0.38);
  ctx.shadowBlur = 0;
  if (banner.sub) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#e8f1ff';
    ctx.fillText(banner.sub, width / 2, height * 0.38 + 34);
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, game, width, height, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.45)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  const bob = Math.sin(time * 2) * 6;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillStyle = '#ffd65a';
  ctx.shadowColor = 'rgba(255, 214, 90, 0.7)';
  ctx.shadowBlur = 26;
  ctx.fillText('STAR SALVAGE', width / 2, height * 0.32 + bob);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#8fd8ff';
  ctx.fillText('Catch the falling star shards. Dodge the meteors.', width / 2, height * 0.32 + 52 + bob);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#dfeaff';
  ctx.fillText('Shard caught: 10 pts x combo (up to x8)  ·  Shard hits the floor: combo lost', width / 2, height * 0.48);
  ctx.fillText('Meteor hit: -1 life  ·  Near miss: +5  ·  Every 12 catches: a faster wave', width / 2, height * 0.48 + 30);
  ctx.fillText('Move: ← → or A / D, or steer with the mouse  ·  M: mute', width / 2, height * 0.48 + 60);
  if (game.best > 0) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffd65a';
    ctx.fillText(`BEST SCORE  ${game.best}`, width / 2, height * 0.48 + 104);
  }
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = Math.floor(time * 2) % 2 === 0 ? '#ffffff' : '#ffd65a';
  ctx.fillText('PRESS SPACE OR CLICK TO START', width / 2, height * 0.72);
  ctx.restore();
}

export function drawGameOverScreen(ctx, game, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 12, 0.62)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillStyle = '#ff5d73';
  ctx.shadowColor = 'rgba(255, 93, 115, 0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('SALVAGE LOST', width / 2, height * 0.3);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffb3bd';
  ctx.fillText(game.deathReason || 'The tug went down with the salvage.', width / 2, height * 0.3 + 40);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('FINAL SCORE', width / 2, height * 0.46);
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillStyle = '#ffd65a';
  ctx.fillText(String(game.score), width / 2, height * 0.46 + 74);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#dfeaff';
  ctx.fillText(
    `Wave ${game.wave}  ·  ${game.stats.caught} shards salvaged  ·  ${game.stats.nearMisses} near misses  ·  Best ${game.best}`,
    width / 2,
    height * 0.46 + 118,
  );
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS R OR SPACE TO PLAY AGAIN', width / 2, height * 0.78);
  ctx.restore();
}
