// render.js — everything the eye sees: night cage pitch, comic players,
// the fence crowd, rain, the flaming tiger and the trick effects.
// One job: draw the world. The HUD lives in hud.js.
import { PITCH_W, PITCH_H, GOAL_HALF, VIEW_W, VIEW_H, TEAMS, CAM_H } from './config.js';
import { clamp, mulberry32, range } from './random.js';

let crowdTop = null;
let crowdBottom = null;
let puddles = null;
let rainDrops = null;
let halftone = null;

function buildStatics(rng) {
  crowdTop = [];
  crowdBottom = [];
  for (let x = 30; x < PITCH_W - 10; x += 26) {
    crowdTop.push({ x: x + range(rng, -6, 6), h: range(rng, 34, 52), pose: Math.floor(rng() * 3), ph: rng() * 6.28, shirt: pickShirt(rng) });
    crowdBottom.push({ x: x + range(rng, -6, 6), h: range(rng, 34, 52), pose: Math.floor(rng() * 3), ph: rng() * 6.28, shirt: pickShirt(rng) });
  }
  puddles = [];
  for (let i = 0; i < 9; i++) {
    puddles.push({ x: range(rng, 80, PITCH_W - 80), y: range(rng, 60, PITCH_H - 60), rx: range(rng, 40, 110), ry: range(rng, 12, 26) });
  }
  rainDrops = [];
  for (let i = 0; i < 130; i++) {
    rainDrops.push({ x: rng() * PITCH_W, y: rng() * (PITCH_H + 140) - 70, s: range(rng, 500, 800), l: range(rng, 10, 18) });
  }
  halftone = [];
  for (let i = 0; i < 220; i++) {
    halftone.push({ x: rng() * PITCH_W, y: rng() * 90, r: range(rng, 1, 2.6) });
  }
}

function pickShirt(rng) {
  const c = ['#3b4a6b', '#5b3b4a', '#2e5b4a', '#6b5b2e', '#4a3b6b', '#7a3b2e', '#2e4a6b'];
  return c[Math.floor(rng() * c.length)];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function outline(ctx, w) {
  ctx.lineWidth = w || 3;
  ctx.strokeStyle = '#101018';
  ctx.stroke();
}

function starburst(ctx, x, y, r, points, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#101018';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.38;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawNightSky(ctx, cam, t) {
  const g = ctx.createLinearGradient(0, cam.y - 270, 0, cam.y + 270);
  g.addColorStop(0, '#0d1530');
  g.addColorStop(0.6, '#182744');
  g.addColorStop(1, '#0a0f22');
  ctx.fillStyle = g;
  ctx.fillRect(cam.x - 480, cam.y - 270, 960, 540);
  // House silhouettes with lit windows, behind the top fence.
  ctx.save();
  ctx.fillStyle = '#0a1226';
  const houses = [[-40, 130, 90], [140, 170, 70], [330, 120, 100], [560, 160, 80], [760, 130, 95], [980, 170, 75]];
  for (const [hx, hw, hh] of houses) {
    ctx.fillRect(hx, -78 - hh, hw, hh);
    ctx.beginPath();
    ctx.moveTo(hx - 8, -78 - hh); ctx.lineTo(hx + hw / 2, -78 - hh - 34); ctx.lineTo(hx + hw + 8, -78 - hh);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 196, 90, 0.85)';
  for (let i = 0; i < 14; i++) {
    const wx = ((i * 173) % 1150) - 20;
    const wy = -78 - ((i * 37) % 60) - 12;
    ctx.fillRect(wx, wy, 10, 12);
  }
  // Halftone dots in the night sky.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (const d of halftone) ctx.fillRect(d.x, d.y - 90, d.r, d.r);
  ctx.restore();
}

function drawLampPools(ctx) {
  for (const p of puddles) {
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
    g.addColorStop(0, 'rgba(255, 190, 90, 0.20)');
    g.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(140, 180, 220, 0.16)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.7, p.ry * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx, t) {
  // Wet asphalt: layered texture — dark base, blotches, speckle, cracks.
  ctx.fillStyle = '#39434f';
  ctx.fillRect(0, 0, PITCH_W, PITCH_H);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 60; i++) {
    const x = ((i * 197) % 1200), y = ((i * 89) % 640);
    ctx.fillRect(x, y, 60 + (i % 5) * 14, 26 + (i % 3) * 10);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let i = 0; i < 40; i++) {
    const x = ((i * 311) % 1200), y = ((i * 131) % 640);
    ctx.beginPath(); ctx.ellipse(x, y, 30 + (i % 4) * 12, 10 + (i % 3) * 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Chalk lines: boundary, halfway, centre circle, boxes.
  ctx.strokeStyle = 'rgba(244, 241, 232, 0.92)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, PITCH_W - 28, PITCH_H - 28);
  ctx.beginPath(); ctx.moveTo(600, 14); ctx.lineTo(600, PITCH_H - 14); ctx.stroke();
  ctx.beginPath(); ctx.arc(600, 320, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(14, 320 - 150, 130, 300);
  ctx.strokeRect(PITCH_W - 144, 320 - 150, 130, 300);
  ctx.strokeRect(14, 320 - 70, 52, 140);
  ctx.strokeRect(PITCH_W - 66, 320 - 70, 52, 140);
  // Centre spot + worn patches where the game lives.
  ctx.fillStyle = 'rgba(244,241,232,0.9)';
  ctx.beginPath(); ctx.arc(600, 320, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(16,16,24,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(180 + i * 120, 90 + (i % 3) * 180);
    ctx.lineTo(230 + i * 110, 110 + (i % 3) * 170);
    ctx.stroke();
  }
  drawLampPools(ctx);
}

function drawGoal(ctx, x, facingRight) {
  // Cage goal: white posts, net mesh, thick outline.
  const dir = facingRight ? 1 : -1;
  ctx.save();
  ctx.translate(x, 320);
  ctx.fillStyle = 'rgba(220, 230, 240, 0.10)';
  ctx.fillRect(facingRight ? 0 : -34, -GOAL_HALF, 34, GOAL_HALF * 2);
  ctx.strokeStyle = 'rgba(220,230,240,0.35)';
  ctx.lineWidth = 1;
  for (let i = -GOAL_HALF; i <= GOAL_HALF; i += 18) {
    ctx.beginPath(); ctx.moveTo(facingRight ? 0 : -34, i); ctx.lineTo(facingRight ? 34 : 0, i); ctx.stroke();
  }
  for (let i = 0; i <= 34; i += 11) {
    ctx.beginPath(); ctx.moveTo(facingRight ? i : -i, -GOAL_HALF); ctx.lineTo(facingRight ? i : -i, GOAL_HALF); ctx.stroke();
  }
  ctx.strokeStyle = '#f4f1e8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -GOAL_HALF); ctx.lineTo(0, GOAL_HALF);
  ctx.moveTo(0, -GOAL_HALF); ctx.lineTo(dir * 34, -GOAL_HALF);
  ctx.moveTo(0, GOAL_HALF); ctx.lineTo(dir * 34, GOAL_HALF);
  ctx.stroke();
  ctx.restore();
}

function drawFenceAndCrowd(ctx, g, t) {
  const w = g.world;
  const roar = w.phase === 'goal' && w.lastScorer === 'home' ? 26 : 4 + w.chain * 1.6;
  // Fence: posts + chain-link mesh along both long sides. The crowd stands
  // right behind the fence, inside the visible frame (bands at the pitch edges).
  for (const fy of [64, 576]) {
    ctx.strokeStyle = 'rgba(180, 190, 205, 0.55)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= PITCH_W; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, fy - 56); ctx.lineTo(x, fy + (fy > 300 ? 56 : 0)); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(180,190,205,0.28)';
    ctx.lineWidth = 1;
    const y0 = fy > 300 ? fy : fy - 56;
    const y1 = fy > 300 ? fy + 56 : fy;
    for (let x = -60; x < PITCH_W + 60; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + 56, y1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 56, y0); ctx.lineTo(x, y1); ctx.stroke();
    }
    ctx.strokeStyle = '#101018';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, fy > 300 ? fy + 56 : fy - 56); ctx.lineTo(PITCH_W, fy > 300 ? fy + 56 : fy - 56); ctx.stroke();
  }
  drawCrowdStrip(ctx, crowdTop, 58, t, roar);
  drawCrowdStrip(ctx, crowdBottom, 582, t, roar);
  // Warung corner sign, bottom-left behind the fence.
  ctx.save();
  ctx.translate(46, PITCH_H + 44);
  ctx.fillStyle = '#7a2e1e';
  rr(ctx, -44, -16, 92, 32, 6); ctx.fill(); outline(ctx, 3);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 15px Arial';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('WARUNG', 2, 1);
  ctx.restore();
}

function drawCrowdStrip(ctx, strip, baseY, t, roar) {
  for (const c of strip) {
    const bounce = Math.abs(Math.sin(t * 5 + c.ph)) * roar * (c.pose === 2 ? 1.5 : 0.7);
    const y = baseY + 46 - bounce;
    ctx.save();
    ctx.translate(c.x, y);
    // Silhouette body, 2-3 poses: arms down, arms up, jumping.
    ctx.fillStyle = c.shirt;
    ctx.strokeStyle = '#101018';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 22); ctx.lineTo(-9, -2); ctx.lineTo(9, -2); ctx.lineTo(11, 22);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c68e5e';
    ctx.beginPath(); ctx.arc(0, -12, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14141c';
    ctx.beginPath(); ctx.arc(0, -14, 8, Math.PI, 0); ctx.fill();
    if (c.pose === 1) {
      ctx.strokeStyle = '#c68e5e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-16, -18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(16, -18); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, g, p) {
  const team = TEAMS[p.team];
  const keeper = p.pos === 'keeper';
  const jersey = keeper ? (p.team === 'home' ? '#2e6b4f' : '#d4a017') : team.jersey;
  const jerseyDark = keeper ? (p.team === 'home' ? '#1d4a35' : '#96700a') : team.jerseyDark;
  const run = Math.sin(p.runPhase) * 6;
  const moving = Math.hypot(p.vx, p.vy) > 30;
  const bob = moving ? Math.abs(Math.sin(p.runPhase)) * 3 : Math.sin(g.world.time * 2 + p.idx) * 1.2;
  ctx.save();
  ctx.translate(p.x, p.y - bob * 0.4);
  ctx.scale(1.5, 1.5);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 26 - bob * 0.4, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  const dir = Math.cos(p.facing) >= 0 ? 1 : -1;
  // Legs: socks in team colour, flat futsal shoes.
  ctx.strokeStyle = '#101018'; ctx.lineWidth = 2;
  const legSwing = moving ? run : 0;
  ctx.fillStyle = team.socks;
  rr(ctx, -9 + legSwing * 0.4, 2, 7, 22, 3); ctx.fill(); ctx.stroke();
  rr(ctx, 2 - legSwing * 0.4, 2, 7, 22, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1c1c22';
  rr(ctx, -11 + legSwing * 0.5, 20, 12, 6, 3); ctx.fill(); ctx.stroke();
  rr(ctx, 0 - legSwing * 0.5, 20, 12, 6, 3); ctx.fill(); ctx.stroke();
  // Shorts.
  ctx.fillStyle = team.shorts;
  rr(ctx, -11, -12, 22, 16, 4); ctx.fill(); ctx.stroke();
  // Torso: comic jersey with thick outline.
  ctx.fillStyle = jersey;
  rr(ctx, -13, -38, 26, 28, 7); ctx.fill(); outline(ctx, 3);
  ctx.fillStyle = jerseyDark;
  ctx.fillRect(-13, -16, 26, 6);
  // Arms.
  ctx.strokeStyle = team.skin[p.idx];
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  const armSwing = moving ? run * 0.7 : 2;
  ctx.beginPath(); ctx.moveTo(-12, -32); ctx.lineTo(-19, -14 + armSwing); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -32); ctx.lineTo(19, -14 - armSwing); ctx.stroke();
  if (keeper) {
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(-20, -12 + armSwing, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, -12 - armSwing, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Head + hair. The captain wears the red spiky hair from the mockup.
  ctx.fillStyle = team.skin[p.idx];
  ctx.beginPath(); ctx.arc(0, -48, 11, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  // Eyes, so the face reads at thumbnail size.
  ctx.fillStyle = '#101018';
  ctx.beginPath(); ctx.arc(-4, -49, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -49, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.captain ? '#d42a1e' : '#14141c';
  ctx.beginPath();
  if (p.captain) {
    ctx.moveTo(-11, -50);
    ctx.lineTo(-14, -62); ctx.lineTo(-6, -56); ctx.lineTo(-2, -66);
    ctx.lineTo(3, -57); ctx.lineTo(10, -63); ctx.lineTo(11, -50);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.arc(0, -51, 11, Math.PI, 0); ctx.fill();
  }
  if (p.captain) {
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(-11, -52, 22, 4);
  }
  // Shirt number, big and readable.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), 0, -24);
  // Stun stars.
  if (p.stun > 0) {
    ctx.fillStyle = '#ffd94a';
    for (let i = 0; i < 3; i++) {
      const a = g.world.time * 6 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 18, -48 + Math.sin(a) * 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Trick flash: gold starburst + motion arc.
  if (p.trickT > 0) {
    starburst(ctx, 0, -20, 30 + (0.7 - p.trickT) * 20, 8, 'rgba(255, 217, 74, 0.85)');
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -10, 34, -0.6, 1.2); ctx.stroke();
  }
  // Controlled player: white ring + name tag.
  if (g.controlled === p) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 26, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(-6, -82); ctx.lineTo(6, -82); ctx.closePath(); ctx.fill();
  }
  // Name tag: only the controlled player, the keepers and the ball carrier
  // get one — ten tags at once collide into unreadable noise.
  const tagged = g.controlled === p || p.pos === 'keeper' || p.hasBall;
  if (tagged) {
    ctx.font = 'bold 10px Arial';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(p.name.toUpperCase(), 0, -66);
  }
  ctx.restore();
}

function drawBall(ctx, g) {
  const b = g.ball;
  // Gold trail for the Tiger Curve.
  if (b.trail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < b.trail.length; i++) {
      const a = b.trail[i], prev = b.trail[i - 1];
      ctx.strokeStyle = `rgba(255, ${140 + Math.floor(60 * (1 - a.t / 0.5))}, 40, ${0.85 * (1 - a.t / 0.5)})`;
      ctx.lineWidth = 16 * (1 - a.t / 0.5) + 3;
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y - prev.t * 0); ctx.lineTo(a.x, a.y); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(b.x, b.y - b.z * 0.55);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, b.z * 0.55 + 8, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(b.spin * 0.2);
  ctx.fillStyle = '#f8f6f0';
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#14141c';
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawTiger(ctx, g) {
  const b = g.ball;
  if (!b.jurus) return;
  const ang = Math.atan2(b.vy, b.vx);
  ctx.save();
  ctx.translate(b.x, b.y - 30);
  ctx.rotate(ang);
  ctx.scale(1.7, 1.7);
  ctx.globalAlpha = 0.92;
  // Flaming tiger silhouette carrying the ball: body, head, tail of fire.
  ctx.fillStyle = '#ff7a1a';
  ctx.strokeStyle = '#101018';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(-30, 0, 62, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(38, -6, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(24, -26); ctx.lineTo(30, -40); ctx.lineTo(38, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, -26); ctx.lineTo(50, -40); ctx.lineTo(56, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Flame mane along the back + running legs, so it reads as a tiger, not a fish.
  ctx.fillStyle = '#ffc21a';
  for (let i = 0; i < 5; i++) {
    const fx = -64 + i * 22;
    ctx.beginPath();
    ctx.moveTo(fx, -24); ctx.lineTo(fx + 8, -42); ctx.lineTo(fx + 16, -24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#ff7a1a';
  for (const lx of [-56, -18, 18, 52]) {
    ctx.beginPath(); ctx.ellipse(lx, 22, 10, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Stripes.
  ctx.strokeStyle = '#101018'; ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-58 + i * 22, -18); ctx.lineTo(-52 + i * 22, 14); ctx.stroke();
  }
  // Flame tail.
  ctx.fillStyle = '#ffc21a';
  ctx.beginPath();
  ctx.moveTo(-88, 0);
  ctx.quadraticCurveTo(-120, -34, -104, 6);
  ctx.quadraticCurveTo(-128, 10, -96, 16);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Eye + jaw.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(46, -12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#101018';
  ctx.beginPath(); ctx.arc(47, -12, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawEffects(ctx, g) {
  for (const e of g.effects) {
    const k = 1 - e.t / e.dur;
    ctx.save();
    ctx.globalAlpha = Math.max(0, k);
    if (e.kind === 'rainbow') {
      ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(e.x, e.y - 30, 72 * (1 - k * 0.3), Math.PI * 1.05, -0.05); ctx.stroke();
      ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(e.x, e.y - 30, 58 * (1 - k * 0.3), Math.PI * 1.05, -0.05); ctx.stroke();
    } else {
      starburst(ctx, e.x, e.y - 30, 26 + (1 - k) * 22, 8, '#ffd94a');
    }
    ctx.restore();
  }
  // Floating +2s / chain texts.
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of g.world.floats) {
    const k = f.t / f.dur;
    ctx.globalAlpha = 1 - k;
    ctx.font = 'bold 22px Arial';
    ctx.lineWidth = 5; ctx.strokeStyle = '#101018';
    ctx.strokeText(f.text, f.x, f.y - k * 34);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - k * 34);
  }
  ctx.restore();
}

function drawRain(ctx, cam, t, dt) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.35)';
  ctx.lineWidth = 1.5;
  for (const d of rainDrops) {
    const y = ((d.y + t * d.s) % (PITCH_H + 140)) - 70;
    const x = d.x + (y * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + d.l); ctx.stroke();
  }
  ctx.restore();
}

export function createCamera() {
  return { x: 600, y: 320, wide: false };
}

export function updateCamera(g, dt) {
  const cam = g.camera;
  const scale = cam.wide ? VIEW_H / 740 : VIEW_H / CAM_H;
  const viewW = VIEW_W / scale;
  if (cam.wide) {
    cam.x = 600; cam.y = 320;
    return;
  }
  const tx = clamp(g.ball.x, viewW / 2 - 60, PITCH_W - viewW / 2 + 60);
  const ty = clamp(g.ball.y, CAM_H / 2 - 40, PITCH_H - CAM_H / 2 + 40);
  cam.x += (tx - cam.x) * Math.min(1, dt * 4);
  cam.y += (ty - cam.y) * Math.min(1, dt * 4);
}

export function render(g, dt) {
  const ctx = g.ctx;
  const w = g.world;
  if (!crowdTop) buildStatics(g.rng);
  updateCamera(g, dt);
  // The wide shot pulls back to show the whole cage at once.
  const scale = g.camera.wide ? VIEW_H / 740 : VIEW_H / CAM_H;
  const viewW = VIEW_W / scale;
  const cam = g.camera;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-(cam.x - viewW / 2), -(cam.y - CAM_H / 2));
  drawNightSky(ctx, cam, w.time);
  drawPitch(ctx, w.time);
  drawGoal(ctx, 0, false);
  drawGoal(ctx, PITCH_W, true);
  drawFenceAndCrowd(ctx, g, w.time);
  // Players Y-sorted so nearer feet overlap farther ones.
  const sorted = [...g.players].sort((a, b) => a.y - b.y);
  drawTiger(ctx, g);
  for (const p of sorted) drawPlayer(ctx, g, p);
  drawBall(ctx, g);
  drawEffects(ctx, g);
  drawRain(ctx, cam, w.time, dt);
  // Vignette: night mood through darkened edges, never by muting colours.
  const viewH = VIEW_H / scale;
  const vg = ctx.createRadialGradient(cam.x, cam.y, 220, cam.x, cam.y, 620);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(5,8,20,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(cam.x - viewW / 2, cam.y - viewH / 2, viewW, viewH);
  ctx.restore();
}
