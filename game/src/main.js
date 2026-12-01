// Star Salvage: game loop, state machine (title / playing / game over),
// spawner, collisions and scoring. Wires the ship, shards, meteors,
// particles, audio, input and rendering modules together.

import { createShip, resetShip, updateShip, drawShip, shipIsShielded } from './ship.js';
import { spawnShard, updateShards, drawShard } from './shards.js';
import { spawnMeteor, updateMeteors, drawMeteor } from './meteors.js';
import { burst, addFloater, updateParticles, updateFloaters, drawParticles, drawFloaters } from './particles.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  makeStarfield,
  drawBackground,
  drawHud,
  drawBanner,
  drawTitleScreen,
  drawGameOverScreen,
} from './render.js';

const CATCHES_PER_WAVE = 12;
const MAX_COMBO = 8;
const SHIELD_MS = 2000;
const NEAR_MISS_POINTS = 5;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);

const game = {
  mode: 'title',
  score: 0,
  best: 0,
  lives: 3,
  maxLives: 3,
  wave: 1,
  combo: 1,
  catches: 0,
  stats: { caught: 0, nearMisses: 0, hits: 0 },
  deathReason: '',
  banner: null,
  bannerUntil: 0,
  shakeUntil: 0,
  shards: [],
  meteors: [],
  particles: [],
  floaters: [],
  demoShards: [],
  shardTimer: 0,
  meteorTimer: 0,
  demoTimer: 0,
  time: 0,
  width: 0,
  height: 0,
};

game.ship = createShip(1280, 800);
game.stars = makeStarfield(140, 1280, 800);

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.width = w;
  game.height = h;
  game.ship.y = h - 96;
  if (game.ship.x > w - game.ship.width - 8) {
    game.ship.x = Math.max(8, w - game.ship.width - 8);
  }
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function showBanner(text, sub, color, ms) {
  game.banner = { text, sub, color };
  game.bannerUntil = performance.now() + ms;
}

function shardFallSpeed() {
  return 150 + game.wave * 20;
}

function meteorFallSpeed() {
  return 180 + game.wave * 24;
}

function shardInterval() {
  return Math.max(0.42, 0.95 - game.wave * 0.06);
}

function meteorInterval() {
  return Math.max(0.85, 2.0 - game.wave * 0.13);
}

function startGame() {
  game.mode = 'playing';
  game.score = 0;
  game.lives = game.maxLives;
  game.wave = 1;
  game.combo = 1;
  game.catches = 0;
  game.stats = { caught: 0, nearMisses: 0, hits: 0 };
  game.deathReason = '';
  game.shards = [];
  game.meteors = [];
  game.particles = [];
  game.floaters = [];
  game.shardTimer = 0.4;
  game.meteorTimer = 1.4;
  resetShip(game.ship, game.width, game.height);
  audio.ensure();
  audio.start();
  showBanner('SALVAGE RUN!', 'Catch shards — dodge meteors', '#8fd8ff', 1600);
  announce(`Game started. Score 0, ${game.lives} lives, wave 1.`);
}

function endGame(reason) {
  game.mode = 'gameover';
  game.deathReason = reason;
  game.banner = null;
  if (game.score > game.best) game.best = game.score;
  audio.gameOver();
  announce(`Game over. Final score ${game.score}. ${reason}`);
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function onShardCaught(shard) {
  const points = 10 * game.combo;
  game.score += points;
  game.catches += 1;
  game.stats.caught += 1;
  addFloater(game.floaters, shard.x, shard.y, `+${points}`, '#ffd65a');
  burst(game.particles, shard.x, shard.y, '#ffd65a', 14, 190);
  audio.catchShard(game.combo);
  if (game.combo < MAX_COMBO) game.combo += 1;
  const newWave = Math.floor(game.catches / CATCHES_PER_WAVE) + 1;
  if (newWave > game.wave) {
    game.wave = newWave;
    audio.waveUp();
    showBanner(`WAVE ${newWave}`, 'Faster falls — denser sky', '#ff9a3d', 1800);
  }
}

function onShardLost(shard) {
  if (game.combo > 1) {
    game.combo = 1;
    addFloater(game.floaters, shard.x, game.height - 70, 'COMBO LOST', '#ff8fa0');
    audio.comboLost();
  }
}

function onMeteorHit(meteor) {
  game.lives -= 1;
  game.stats.hits += 1;
  game.ship.shieldUntil = performance.now() + SHIELD_MS;
  game.shakeUntil = performance.now() + 420;
  burst(game.particles, meteor.x, meteor.y, '#ff7a3d', 26, 320);
  burst(game.particles, meteor.x, meteor.y, '#8a5a3b', 16, 200);
  audio.meteorHit();
  if (game.lives <= 0) {
    endGame('METEOR STRIKE! Hull breach — the tug went down.');
  } else {
    showBanner('METEOR STRIKE!', `Hull breach — ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left`, '#ff5d73', 1600);
    announce(`Meteor strike. ${game.lives} lives left.`);
  }
}

function shipRect() {
  const s = game.ship;
  return { left: s.x, right: s.x + s.width, top: s.y, bottom: s.y + s.height };
}

function circleHitsRect(cx, cy, r, rect) {
  const nx = Math.max(rect.left, Math.min(cx, rect.right));
  const ny = Math.max(rect.top, Math.min(cy, rect.bottom));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function updatePlaying(dt, now) {
  const ship = game.ship;
  updateShip(ship, input, dt, game.width);

  // Spawner: shards rain steadily, meteors join as waves climb.
  game.shardTimer -= dt;
  if (game.shardTimer <= 0) {
    spawnShard(game.shards, game.width, shardFallSpeed());
    game.shardTimer = shardInterval() * (0.75 + Math.random() * 0.5);
  }
  game.meteorTimer -= dt;
  if (game.meteorTimer <= 0) {
    spawnMeteor(game.meteors, game.width, meteorFallSpeed());
    game.meteorTimer = meteorInterval() * (0.8 + Math.random() * 0.4);
  }

  updateShards(game.shards, dt, game.time);
  updateMeteors(game.meteors, dt);
  updateParticles(game.particles, dt);
  updateFloaters(game.floaters, dt);

  const rect = shipRect();
  const shipCenterX = ship.x + ship.width / 2;

  // Shards: catch, or lose them to the floor.
  for (let i = game.shards.length - 1; i >= 0; i--) {
    const shard = game.shards[i];
    if (circleHitsRect(shard.x, shard.y, shard.radius + 6, rect)) {
      game.shards.splice(i, 1);
      onShardCaught(shard);
    } else if (shard.y > game.height + 24) {
      game.shards.splice(i, 1);
      onShardLost(shard);
    }
  }

  // Meteors: a hit costs a life; a close pass pays a near-miss bonus.
  for (let i = game.meteors.length - 1; i >= 0; i--) {
    const meteor = game.meteors[i];
    if (circleHitsRect(meteor.x, meteor.y, meteor.radius - 2, rect)) {
      game.meteors.splice(i, 1);
      if (!shipIsShielded(ship, now)) onMeteorHit(meteor);
      continue;
    }
    if (!meteor.nearMissScored && meteor.y - meteor.radius > rect.bottom) {
      meteor.nearMissScored = true;
      if (Math.abs(meteor.x - shipCenterX) < 120) {
        game.score += NEAR_MISS_POINTS;
        game.stats.nearMisses += 1;
        addFloater(game.floaters, meteor.x, rect.top - 8, `NEAR MISS +${NEAR_MISS_POINTS}`, '#8fd8ff');
        audio.nearMiss();
      }
    }
    if (meteor.y - meteor.radius > game.height + 30) {
      game.meteors.splice(i, 1);
    }
  }

  if (game.banner && now > game.bannerUntil) game.banner = null;
}

function updateTitle(dt) {
  // Ambient drift behind the title: shards float down, nothing to catch.
  game.demoTimer -= dt;
  if (game.demoTimer <= 0) {
    spawnShard(game.demoShards, game.width, 60 + Math.random() * 60);
    game.demoTimer = 0.7 + Math.random() * 0.8;
  }
  updateShards(game.demoShards, dt, game.time);
  for (let i = game.demoShards.length - 1; i >= 0; i--) {
    if (game.demoShards[i].y > game.height + 24) game.demoShards.splice(i, 1);
  }
  updateParticles(game.particles, dt);
}

function render(now) {
  const shake = now < game.shakeUntil ? 1 : 0;
  ctx.save();
  if (shake) {
    ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
  }
  drawBackground(ctx, game.stars, game.width, game.height, game.time, 1 / 60);
  if (game.mode === 'title') {
    for (const shard of game.demoShards) drawShard(ctx, shard, game.time);
    drawParticles(ctx, game.particles);
    drawTitleScreen(ctx, game, game.width, game.height, game.time);
  } else {
    for (const shard of game.shards) drawShard(ctx, shard, game.time);
    for (const meteor of game.meteors) drawMeteor(ctx, meteor);
    drawShip(ctx, game.ship, now, game.time);
    drawParticles(ctx, game.particles);
    drawFloaters(ctx, game.floaters);
    drawHud(ctx, game, game.width);
    drawBanner(ctx, game.banner, game.width, game.height);
    if (game.mode === 'gameover') {
      drawGameOverScreen(ctx, game, game.width, game.height);
    }
  }
  ctx.restore();
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  game.time += dt;

  if (input.takeMute()) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }

  if (game.mode === 'title') {
    updateTitle(dt);
    if (input.takeStart()) startGame();
  } else if (game.mode === 'playing') {
    updatePlaying(dt, now);
    // Instant restart, any time: R / Space starts a fresh run. A click
    // mid-game steers the tug, so it never restarts.
    if (input.takeKeyStart()) startGame();
  } else if (game.mode === 'gameover') {
    updateParticles(game.particles, dt);
    updateFloaters(game.floaters, dt);
    if (input.takeStart()) startGame();
  }

  render(now);
  requestAnimationFrame(frame);
}

// Test hooks for automated play-testing: stage states and read live values
// without touching the game's own controls.
window.__starSalvage = {
  get state() {
    return {
      mode: game.mode,
      score: game.score,
      lives: game.lives,
      wave: game.wave,
      combo: game.combo,
      catches: game.catches,
      shards: game.shards.length,
      meteors: game.meteors.length,
      best: game.best,
      stats: { ...game.stats },
      shipX: game.ship.x,
    };
  },
  start: startGame,
  debugSpawnShardAboveShip() {
    const ship = game.ship;
    game.shards.push({
      kind: 'shard',
      x: ship.x + ship.width / 2,
      y: ship.y - 60,
      radius: 15,
      fallSpeed: 260,
      swayPhase: 0,
      swayAmp: 0,
      spin: 0,
    });
  },
  debugSpawnMeteorAboveShip() {
    const ship = game.ship;
    game.meteors.push({
      kind: 'meteor',
      x: ship.x + ship.width / 2,
      y: ship.y - 120,
      radius: 22,
      fallSpeed: 320,
      spin: 0,
      spinSpeed: 1,
      drift: 0,
      craters: [{ dx: 0, dy: 0, r: 5 }],
      nearMissScored: false,
      trail: [],
    });
  },
  debugSetWave(wave) {
    game.catches = (wave - 1) * CATCHES_PER_WAVE;
    game.wave = wave;
  },
  debugSetScore(score) {
    game.score = score;
  },
  debugEndGame(reason) {
    endGame(reason || 'METEOR STRIKE! Hull breach — the tug went down.');
  },
};

requestAnimationFrame(frame);
