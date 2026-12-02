// Meteors: the threat, in four flavours. One job: spawn tumbling rocks, let
// them fall and spin, and draw them as cratered boulders with a hot rim.
//   normal   — the classic rock.
//   fast     — small, quick, less warning.
//   splitter — big and cracked; dashing through it breaks it into two small
//              fast rocks (a bomb clears it whole, no split).
//   zigzag   — weaves side to side, hard to read at a glance.
// Which foes appear is driven by the wave: fast joins at wave 2, splitter at
// wave 4, zigzag at wave 6, and the mix keeps getting meaner to wave 12.

export function makeMeteor(x, y, fallSpeed, radius, type) {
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
    type: type || 'normal',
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
    // Brief spawn grace (ms timestamp): split kids cannot collide until
    // they have fallen clear of the ship that shattered their parent.
    spawnGraceUntil: 0,
    // Zigzag weave state.
    zigPhase: Math.random() * Math.PI * 2,
    zigAmp: 110 + Math.random() * 60,
    zigFreq: 2.2 + Math.random() * 1.2,
  };
}

// Pick a foe type for the wave. Waves 1-12 escalate; past 12 the wave-12 mix
// holds and speed keeps climbing in the caller.
export function pickMeteorType(wave) {
  const roll = Math.random();
  if (wave >= 6) {
    if (roll < 0.42) return 'normal';
    if (roll < 0.66) return 'fast';
    if (roll < 0.84) return 'splitter';
    return 'zigzag';
  }
  if (wave >= 4) {
    if (roll < 0.5) return 'normal';
    if (roll < 0.74) return 'fast';
    return 'splitter';
  }
  if (wave >= 2) {
    if (roll < 0.68) return 'normal';
    return 'fast';
  }
  return 'normal';
}

export function spawnMeteor(list, playWidth, fallSpeed, wave) {
  const type = pickMeteorType(wave || 1);
  let radius = 17 + Math.random() * 13;
  let speed = fallSpeed;
  if (type === 'fast') {
    radius = 11 + Math.random() * 4;
    speed = fallSpeed * 1.6;
  } else if (type === 'splitter') {
    radius = 25 + Math.random() * 6;
    speed = fallSpeed * 0.8;
  } else if (type === 'zigzag') {
    radius = 16 + Math.random() * 7;
    speed = fallSpeed * 1.05;
  }
  const x = radius + 12 + Math.random() * (playWidth - 2 * (radius + 12));
  list.push(makeMeteor(x, -radius - 10, speed, radius, type));
}

// A splitter shattered by a dash breaks into two small fast rocks. They
// pop up above the impact point with a short collision grace, so they read
// as a fresh threat to dodge instead of instantly re-shattering on the
// still-dashing ship.
export function splitMeteor(meteor) {
  const kids = [];
  for (const side of [-1, 1]) {
    const kid = makeMeteor(
      meteor.x + side * meteor.radius * 0.6,
      meteor.y - 150,
      meteor.fallSpeed * 1.7,
      10 + Math.random() * 3,
      'fast',
    );
    kid.drift = side * 70;
    kid.spawnGraceUntil = performance.now() + 300;
    kids.push(kid);
  }
  return kids;
}

export function updateMeteors(list, dt) {
  for (const meteor of list) {
    meteor.y += meteor.fallSpeed * dt;
    meteor.x += meteor.drift * dt;
    if (meteor.type === 'zigzag') {
      meteor.zigPhase += meteor.zigFreq * dt;
      meteor.x += Math.cos(meteor.zigPhase) * meteor.zigAmp * dt;
    }
    meteor.spin += meteor.spinSpeed * dt;
    meteor.trail.push({ x: meteor.x, y: meteor.y });
    if (meteor.trail.length > 7) meteor.trail.shift();
  }
}

const TYPE_COLORS = {
  normal: { body: '#8a5a3b', rim: '#ffb347', crater: '#5d3a24' },
  fast: { body: '#7a3b2e', rim: '#ff5d3d', crater: '#4d2118' },
  splitter: { body: '#6e4a63', rim: '#ff9a3d', crater: '#452a3d' },
  zigzag: { body: '#4a3d8a', rim: '#b78cff', crater: '#2c2358' },
};

export function drawMeteor(ctx, meteor) {
  const colors = TYPE_COLORS[meteor.type] || TYPE_COLORS.normal;
  ctx.save();
  // Faint ember trail.
  for (let i = 0; i < meteor.trail.length; i++) {
    const p = meteor.trail[i];
    ctx.globalAlpha = (i / meteor.trail.length) * 0.25;
    ctx.fillStyle = colors.rim;
    ctx.beginPath();
    ctx.arc(p.x, p.y, meteor.radius * (0.4 + 0.5 * (i / meteor.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.translate(meteor.x, meteor.y);
  ctx.rotate(meteor.spin);
  // Rocky body: a lumpy polygon built from the radius.
  ctx.fillStyle = colors.body;
  ctx.strokeStyle = colors.rim;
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
  ctx.fillStyle = colors.crater;
  for (const crater of meteor.craters) {
    ctx.beginPath();
    ctx.arc(crater.dx, crater.dy, crater.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Splitter crack: a bright seam across the rock, warning it will break.
  if (meteor.type === 'splitter') {
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-meteor.radius * 0.7, -meteor.radius * 0.5);
    ctx.lineTo(0, 0);
    ctx.lineTo(meteor.radius * 0.7, meteor.radius * 0.55);
    ctx.stroke();
  }
  // Hot rim on the leading edge.
  ctx.strokeStyle = colors.rim;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, meteor.radius - 2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}
