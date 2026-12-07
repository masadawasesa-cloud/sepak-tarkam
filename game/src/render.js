// render.js — everything the eye sees: the side-broadcast camera (tilted,
// ball-following, ±60% of the pitch), the kampung cage as one painted
// scene, comic cel-shaded players, the fence crowd, rain, the giant
// flaming tiger and the trick effects.
// One job: draw the world. The HUD lives in hud.js. All game logic lives
// elsewhere — this file only reads positions and turns them into pixels.
import { PITCH_W, PITCH_H, GOAL_HALF, VIEW_W, VIEW_H, TEAMS } from './config.js';
import { clamp, range } from './random.js';

// Broadcast framing: VIEW_WORLD_W world units across the 1280px frame,
// the ground plane compressed by TILT so the pitch reads as a tilted
// side view, its far edge GROUND_Y0 px from the top of the frame.
export const VIEW_WORLD_W = 780;
export const TILT = 0.50;
export const GROUND_Y0 = 112;
const WIDE_WORLD_W = 1260;
const WIDE_Y0 = 168;
const WIDE_TILT = 0.62;

let crowdFar = null;
let crowdNear = null;
let puddles = null;
let rainDrops = null;
let skyDots = null;

function buildStatics(rng) {
  crowdFar = [];
  for (let x = -30; x < PITCH_W + 30; x += 27) {
    crowdFar.push({ x: x + range(rng, -5, 5), h: range(rng, 40, 54), pose: Math.floor(rng() * 3), ph: rng() * 6.28, shirt: pickShirt(rng), skin: pickSkin(rng) });
  }
  crowdNear = [];
  for (let x = -30; x < PITCH_W + 30; x += 36) {
    crowdNear.push({ x: x + range(rng, -6, 6), h: range(rng, 52, 68), pose: Math.floor(rng() * 3), ph: rng() * 6.28, shirt: pickShirt(rng), skin: pickSkin(rng) });
  }
  puddles = [];
  for (let i = 0; i < 9; i++) {
    puddles.push({ x: range(rng, 80, PITCH_W - 80), y: range(rng, 60, PITCH_H - 60), rx: range(rng, 40, 110), ry: range(rng, 12, 26) });
  }
  rainDrops = [];
  for (let i = 0; i < 120; i++) {
    rainDrops.push({ x: rng(), y: rng(), s: range(rng, 480, 780), l: range(rng, 10, 18) });
  }
  skyDots = [];
  for (let i = 0; i < 160; i++) {
    skyDots.push({ x: rng() * VIEW_W, y: rng() * 120, r: range(rng, 1, 2.4) });
  }
}

function pickShirt(rng) {
  const c = ['#3b4a6b', '#5b3b4a', '#2e5b4a', '#6b5b2e', '#4a3b6b', '#7a3b2e', '#2e4a6b'];
  return c[Math.floor(rng() * c.length)];
}

function pickSkin(rng) {
  const c = ['#8a5a3b', '#6b4423', '#c68e5e', '#7a4a2b'];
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
  ctx.lineWidth = 2.5;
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

// --- view transform -------------------------------------------------------

function viewFor(g) {
  const wide = !!g.camera.wide;
  const worldW = wide ? WIDE_WORLD_W : VIEW_WORLD_W;
  return { S: VIEW_W / worldW, y0: wide ? WIDE_Y0 : GROUND_Y0, camX: g.camera.x, wide, tilt: wide ? WIDE_TILT : TILT };
}

function X(v, x) { return (x - v.camX) * v.S + VIEW_W / 2; }
function Y(v, y) { return v.y0 + y * v.S * v.tilt; }
function depth(y) { return 0.8 + 0.38 * (y / PITCH_H); }

export function screenToWorld(g, mx, my) {
  const v = viewFor(g);
  return {
    x: clamp(v.camX + (mx - VIEW_W / 2) / v.S, 0, PITCH_W),
    y: clamp((my - v.y0) / (v.S * v.tilt), 0, PITCH_H),
  };
}

export function createCamera() {
  return { x: 600, y: 320, wide: false };
}

export function updateCamera(g, dt) {
  const cam = g.camera;
  if (cam.wide) { cam.x = 600; return; }
  const half = VIEW_WORLD_W / 2;
  const tx = clamp(g.ball.x, half - 30, PITCH_W - half + 30);
  if (g.world.frozen) { cam.x = tx; return; }
  cam.x += (tx - cam.x) * Math.min(1, dt * 4);
}

// --- background: sky, houses, floodlights, far fence + crowd -------------

function drawSkyline(ctx, v, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, v.y0 + 30);
  grad.addColorStop(0, '#0d1530');
  grad.addColorStop(0.7, '#182744');
  grad.addColorStop(1, '#0a0f22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, v.y0 + 30);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (const d of skyDots) ctx.fillRect(d.x, d.y, d.r, d.r);
  // Kampung houses behind the far fence, slow parallax against the camera.
  const off = -((v.camX * v.S * 0.16) % 300);
  ctx.fillStyle = '#0a1226';
  for (let bx = off - 300; bx < VIEW_W + 300; bx += 300) {
    for (const [hx, hw, hh] of [[0, 110, 74], [128, 84, 56], [228, 66, 88]]) {
      const x = bx + hx;
      ctx.fillRect(x, v.y0 + 8 - hh, hw, hh);
      ctx.beginPath();
      ctx.moveTo(x - 8, v.y0 + 8 - hh); ctx.lineTo(x + hw / 2, v.y0 - 22 - hh); ctx.lineTo(x + hw + 8, v.y0 + 8 - hh);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255, 196, 90, 0.85)';
  for (let i = 0; i < 16; i++) {
    const wx = ((i * 173 - v.camX * v.S * 0.16) % 1400 + 1400) % 1400 - 60;
    const wy = v.y0 - 18 - ((i * 37) % 58);
    ctx.fillRect(wx, wy, 10, 12);
  }
  // Floodlight poles at both ends of the far side.
  for (const wx of [140, 1060]) {
    const sx = X(v, wx);
    if (sx < -80 || sx > VIEW_W + 80) continue;
    const glow = ctx.createRadialGradient(sx, v.y0 - 128, 6, sx, v.y0 - 128, 120);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.35)');
    glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 120, v.y0 - 248, 240, 240);
    ctx.strokeStyle = '#232c3e';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(sx, v.y0 + 6); ctx.lineTo(sx, v.y0 - 122); ctx.stroke();
    ctx.fillStyle = '#2c3850';
    rr(ctx, sx - 30, v.y0 - 148, 60, 28, 5); ctx.fill(); outline(ctx, 3);
    ctx.fillStyle = '#ffe2a0';
    for (let i = 0; i < 4; i++) ctx.fillRect(sx - 24 + i * 13, v.y0 - 141, 9, 13);
  }
}

function drawCrowdFigure(ctx, x, baseY, c, t, roar, big) {
  const bounce = Math.abs(Math.sin(t * 5 + c.ph)) * roar * (c.pose === 2 ? 1.4 : 0.65);
  const h = c.h * (big ? 1.25 : 1);
  const wdt = big ? 17 : 13;
  ctx.save();
  ctx.translate(x, baseY - bounce);
  ctx.fillStyle = c.shirt;
  ctx.strokeStyle = '#101018';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-wdt, 4); ctx.lineTo(-wdt + 3, -h + 16); ctx.lineTo(wdt - 3, -h + 16); ctx.lineTo(wdt, 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c.skin;
  ctx.beginPath(); ctx.arc(0, -h + 6, big ? 10 : 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#14141c';
  ctx.beginPath(); ctx.arc(0, -h + 3, big ? 10 : 8, Math.PI, 0); ctx.fill();
  if (c.pose === 1) {
    ctx.strokeStyle = c.skin; ctx.lineWidth = big ? 5 : 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-wdt + 3, -h + 24); ctx.lineTo(-wdt - 7, -h + 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wdt - 3, -h + 24); ctx.lineTo(wdt + 7, -h + 2); ctx.stroke();
  }
  ctx.restore();
}

function drawFarFenceAndCrowd(ctx, g, v, t) {
  const w = g.world;
  const roar = w.phase === 'goal' && w.lastScorer === 'home' ? 22 : 3 + w.chain * 1.5;
  // A low kampung wall BEHIND the far fence; kids sit on it, legs dangling
  // toward the fence. The crowd is outside the cage, never inside it.
  ctx.fillStyle = '#141a28';
  ctx.fillRect(0, v.y0 - 48, VIEW_W, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(0, v.y0 - 48, VIEW_W, 3);
  crowdFar.forEach((c, i) => {
    const sx = X(v, c.x);
    if (sx < -30 || sx > VIEW_W + 30) return;
    if (i % 7 === 3) {
      // Seated on the wall: torso above the wall top, legs hanging down
      // its front, still behind the fence mesh drawn below.
      ctx.save();
      ctx.translate(sx, v.y0 - 46);
      ctx.fillStyle = c.shirt;
      ctx.strokeStyle = '#101018'; ctx.lineWidth = 2;
      rr(ctx, -11, -26, 22, 24, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.skin;
      ctx.beginPath(); ctx.arc(0, -34, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#14141c';
      ctx.beginPath(); ctx.arc(0, -37, 8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#23232e';
      ctx.fillRect(-10, -2, 7, 17); ctx.fillRect(3, -2, 7, 17);
      ctx.fillStyle = '#f4f1e8';
      ctx.fillRect(-10, 13, 8, 3); ctx.fillRect(3, 13, 8, 3);
      ctx.restore();
    } else {
      drawCrowdFigure(ctx, sx, v.y0 + 6, c, t, roar, false);
    }
  });
  // Chain-link mesh over the crowd, posts, and the two rails of the cage.
  ctx.strokeStyle = 'rgba(180, 190, 205, 0.30)';
  ctx.lineWidth = 1;
  const top = v.y0 - 54, bot = v.y0 + 4;
  for (let x = -40; x < VIEW_W + 40; x += 15) {
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 58, bot); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 58, top); ctx.lineTo(x, bot); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190, 200, 215, 0.6)';
  ctx.lineWidth = 3;
  for (let x = -(Math.floor(v.camX * v.S) % 90); x < VIEW_W + 90; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
  }
  ctx.strokeStyle = '#101018';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(VIEW_W, top); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, bot); ctx.lineTo(VIEW_W, bot); ctx.stroke();
}

// --- the pitch plane --------------------------------------------------------

function drawPitchPlane(ctx, g, v) {
  ctx.save();
  ctx.translate(VIEW_W / 2, v.y0);
  ctx.scale(v.S, v.S * v.tilt);
  ctx.translate(-v.camX, 0);
  const x0 = v.camX - VIEW_W / v.S / 2 - 90;
  const x1 = v.camX + VIEW_W / v.S / 2 + 90;
  const yBot = (VIEW_H - v.y0) / (v.S * v.tilt) + 30;
  // Apron of darker asphalt around the playing rectangle.
  ctx.fillStyle = '#2c333d';
  ctx.fillRect(x0, -70, x1 - x0, yBot + 70);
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
  ctx.strokeStyle = 'rgba(16,16,24,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(180 + i * 120, 90 + (i % 3) * 180);
    ctx.lineTo(230 + i * 110, 110 + (i % 3) * 170);
    ctx.stroke();
  }
  // Puddles catching the floodlights.
  for (const p of puddles) {
    const gr = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
    gr.addColorStop(0, 'rgba(255, 190, 90, 0.20)');
    gr.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140, 180, 220, 0.16)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * 0.7, p.ry * 0.6, 0, 0, Math.PI * 2); ctx.fill();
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
  ctx.fillStyle = 'rgba(244,241,232,0.9)';
  ctx.beginPath(); ctx.arc(600, 320, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// --- goals ------------------------------------------------------------------

function drawGoal(ctx, v, gx, dir) {
  // Cage goal in broadcast view: two posts, a slanted crossbar between
  // their tops, and a net box extruded away from the pitch.
  const top = { x: X(v, gx), y: Y(v, 320 - GOAL_HALF) };
  const bot = { x: X(v, gx), y: Y(v, 320 + GOAL_HALF) };
  const postH = 118 * depth(320);
  const off = { x: dir * 36, y: -12 };
  ctx.save();
  ctx.fillStyle = 'rgba(220, 230, 240, 0.10)';
  ctx.beginPath();
  ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y);
  ctx.lineTo(bot.x + off.x, bot.y + off.y); ctx.lineTo(top.x + off.x, top.y + off.y);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(top.x, top.y - postH); ctx.lineTo(bot.x, bot.y - postH);
  ctx.lineTo(bot.x + off.x, bot.y + off.y - postH); ctx.lineTo(top.x + off.x, top.y + off.y - postH);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,230,240,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const f = i / 6;
    ctx.beginPath();
    ctx.moveTo(top.x + (bot.x - top.x) * f, top.y + (bot.y - top.y) * f - postH);
    ctx.lineTo(top.x + (bot.x - top.x) * f + off.x, top.y + (bot.y - top.y) * f + off.y - postH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(top.x + off.x * f, top.y + off.y * f);
    ctx.lineTo(top.x + off.x * f, top.y + off.y * f - postH);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f4f1e8';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(top.x, top.y - postH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bot.x, bot.y); ctx.lineTo(bot.x, bot.y - postH); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(top.x, top.y - postH); ctx.lineTo(bot.x, bot.y - postH); ctx.stroke();
  ctx.strokeStyle = '#101018';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(top.x, top.y - postH); ctx.stroke();
  ctx.restore();
}

// --- players ------------------------------------------------------------------

function hairStyle(p) {
  if (p.captain) return 'captain';
  if (p.name === 'Kepala Besi') return 'band';
  if (p.name === 'Si Pamer') return 'mohawk';
  return ['flat', 'spikes', 'arc', 'curly'][p.idx % 4];
}

function drawPlayer(ctx, g, v, p) {
  const team = TEAMS[p.team];
  const keeper = p.pos === 'keeper';
  const jersey = keeper ? (p.team === 'home' ? '#2e6b4f' : '#d4a017') : team.jersey;
  const jerseyDark = keeper ? (p.team === 'home' ? '#1d4a35' : '#96700a') : team.jerseyDark;
  const sx = X(v, p.x), gy = Y(v, p.y);
  const ds = depth(p.y);
  const H = (keeper ? 134 : 124) * ds;
  const u = H / 100;
  const skin = team.skin[p.idx];
  const speed = Math.hypot(p.vx, p.vy);
  const moving = speed > 30;
  const flip = Math.cos(p.facing) >= 0 ? 1 : -1;
  // Pose from state — nobody stands like a board in the middle of a match:
  // the carrier leans on the ball, chasers lean into the run, a beaten
  // defender stumbles, the keeper crouches ready, everyone else holds an
  // athletic ready stance with bent knees.
  let pose = 'ready';
  if (p.pose) pose = p.pose;
  else if (p.stun > 0) pose = 'stumble';
  else if (p.trickT > 0) pose = 'flick';
  else if (keeper) pose = 'crouch';
  else if (p.hasBall) pose = 'dribble';
  else if (moving) pose = 'run';
  const swing = Math.sin(p.runPhase) * 9;
  const bob = pose === 'run' ? Math.abs(Math.sin(p.runPhase)) * 2.4 * u : 0;
  const kw = keeper ? 1.22 : 1;

  // Ground shadow + controlled ring, flat on the plane.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(sx, gy + 3, 27 * ds, 7 * ds, 0, 0, Math.PI * 2); ctx.fill();
  if (g.controlled === p) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(sx, gy + 3, 32 * ds, 10 * ds, 0, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.save();
  ctx.translate(sx, gy - bob);
  if (p.dive > 0) {
    ctx.rotate(-0.8 * (p.diveDir || 1));
  } else {
    let lean = 0;
    if (pose === 'run') lean = clamp(p.vx * 0.00045, -0.15, 0.15);
    else if (pose === 'dribble') lean = 0.10 * flip;
    else if (pose === 'kick') lean = -0.13 * flip;
    else if (pose === 'flick') lean = -0.05 * flip;
    else if (pose === 'stumble') lean = -0.20 * flip;
    ctx.rotate(lean);
  }

  // Trick starburst behind the body.
  if (p.trickT > 0) {
    starburst(ctx, 0, -56 * u, (54 + (0.7 - p.trickT) * 26) * u, 8, 'rgba(255, 217, 74, 0.9)');
  }

  // Legs: each pose sets its foot targets; knees bend, socks are ankle
  // socks, shoes are flat futsal soles.
  let bodyDrop = 0;
  let feet;
  if (pose === 'run') feet = [{ hip: -8, fx: -7 + swing, fy: 0 }, { hip: 8, fx: 8 - swing, fy: 0 }];
  else if (pose === 'dribble') feet = [{ hip: -8, fx: -9, fy: 0 }, { hip: 8, fx: 15 * flip, fy: -3 }];
  else if (pose === 'kick') feet = [{ hip: -8, fx: -5, fy: 0 }, { hip: 8, fx: 30 * flip, fy: -38 }];
  else if (pose === 'flick') feet = [{ hip: -8, fx: -6, fy: 0 }, { hip: 8, fx: 17 * flip, fy: -30 }];
  else if (pose === 'stumble') feet = [{ hip: -8, fx: 4, fy: -4 }, { hip: 8, fx: -3, fy: 0 }];
  else if (pose === 'crouch') { bodyDrop = 7; feet = [{ hip: -10, fx: -19, fy: 0 }, { hip: 10, fx: 19, fy: 0 }]; }
  else { bodyDrop = 4; feet = [{ hip: -8, fx: -13, fy: 0 }, { hip: 8, fx: 13, fy: 0 }]; }
  const hipY = (-44 + bodyDrop) * u;
  for (const leg of feet) {
    const hipX = leg.hip * u, footX = leg.fx * u, footY = leg.fy * u;
    const kneeX = (hipX + footX) / 2 + (bodyDrop > 0 ? Math.sign(leg.hip) * 3.5 * u : 1.5 * u);
    const kneeY = (hipY + footY) / 2;
    ctx.strokeStyle = skin; ctx.lineCap = 'round';
    ctx.lineWidth = 7.5 * u;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kneeX, kneeY); ctx.stroke();
    const midX = kneeX + (footX - kneeX) * 0.45, midY = kneeY + (footY - kneeY) * 0.45;
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(midX, midY); ctx.stroke();
    ctx.strokeStyle = team.socks;
    ctx.lineWidth = 8 * u;
    ctx.beginPath(); ctx.moveTo(midX, midY); ctx.lineTo(footX, footY - 2 * u); ctx.stroke();
    ctx.fillStyle = '#1c1c22';
    rr(ctx, footX - 8 * u, footY - 6 * u, 18 * u, 6.5 * u, 3 * u); ctx.fill(); outline(ctx, 1.8 * u);
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(footX - 8 * u, footY - 1.6 * u, 18 * u, 1.8 * u);
  }

  // Upper body rides lower when the knees bend.
  ctx.save();
  ctx.translate(0, bodyDrop * u);
  // Shorts.
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.moveTo(-14 * u * kw, -56 * u); ctx.lineTo(14 * u * kw, -56 * u);
  ctx.lineTo(12 * u * kw, -32 * u); ctx.lineTo(2 * u, -36 * u); ctx.lineTo(-2 * u, -36 * u); ctx.lineTo(-12 * u * kw, -32 * u);
  ctx.closePath(); ctx.fill(); outline(ctx, 3 * u);
  // Torso: comic jersey, cel-shaded with a dark side panel + halftone dots.
  ctx.beginPath();
  ctx.moveTo(-16 * u * kw, -52 * u); ctx.lineTo(16 * u * kw, -52 * u);
  ctx.lineTo(21 * u * kw, -86 * u); ctx.lineTo(-21 * u * kw, -86 * u);
  ctx.closePath();
  ctx.fillStyle = jersey; ctx.fill(); outline(ctx, 3.4 * u);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = jerseyDark;
  ctx.beginPath();
  ctx.moveTo(4 * u * kw, -52 * u); ctx.lineTo(16 * u * kw, -52 * u);
  ctx.lineTo(21 * u * kw, -86 * u); ctx.lineTo(9 * u * kw, -86 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(16,16,24,0.20)';
  for (let rI = 0; rI < 3; rI++) {
    for (let cI = 0; cI < 2; cI++) {
      ctx.beginPath();
      ctx.arc((11 + cI * 6) * u * kw, (-80 + rI * 11) * u, 1.7 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${19 * u}px Arial`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(16,16,24,0.55)';
  ctx.strokeText(String(p.num), -3 * u, -68 * u);
  ctx.fillText(String(p.num), -3 * u, -68 * u);
  // Arms: sleeve stub, skin forearm — endpoints follow the pose. The
  // keeper's gloves ride wide and low in the crouch, out in a dive.
  let armMode = 'swing';
  if (pose === 'crouch') armMode = 'low';
  else if (pose === 'kick' || pose === 'flick') armMode = 'out';
  else if (pose === 'stumble') armMode = 'up';
  for (const sgn of [-1, 1]) {
    let ex, ey, hx, hy2;
    if (armMode === 'low') { ex = sgn * 30 * u * kw; ey = -62 * u; hx = sgn * 34 * u * kw; hy2 = -42 * u; }
    else if (armMode === 'out') { ex = sgn * 27 * u * kw; ey = -76 * u; hx = sgn * 37 * u * kw; hy2 = -70 * u; }
    else if (armMode === 'up') { ex = sgn * 24 * u * kw; ey = -88 * u; hx = sgn * 30 * u * kw; hy2 = -104 * u; }
    else {
      const sw = swing * 0.6 * sgn;
      ex = sgn * 26 * u * kw; ey = -70 * u; hx = sgn * 24 * u * kw + sw; hy2 = -52 * u - Math.abs(sw) * 0.4;
    }
    ctx.strokeStyle = jersey; ctx.lineWidth = 9 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sgn * 20 * u * kw, -82 * u); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = 6.5 * u;
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy2); ctx.stroke();
    if (keeper) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(hx, hy2, 8.5 * u, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2 * u);
    }
  }
  // Head + face + hair with each roster member's own silhouette.
  const hy = -99 * u, hr = 12.5 * u;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.8 * u);
  ctx.fillStyle = '#101018';
  ctx.beginPath(); ctx.arc(-4.4 * u, hy + 0.5 * u, 1.7 * u, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4.4 * u, hy + 0.5 * u, 1.7 * u, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#101018'; ctx.lineWidth = 1.8 * u;
  ctx.beginPath(); ctx.moveTo(-3 * u, hy + 5.5 * u); ctx.lineTo(3 * u, hy + 5.5 * u); ctx.stroke();
  const style = hairStyle(p);
  ctx.fillStyle = p.captain ? '#d42a1e' : '#14141c';
  if (style === 'captain') {
    ctx.beginPath();
    ctx.moveTo(-hr, hy - 2 * u);
    ctx.lineTo(-hr - 3 * u, hy - 15 * u); ctx.lineTo(-6 * u, hy - 9 * u); ctx.lineTo(-2 * u, hy - 18 * u);
    ctx.lineTo(3 * u, hy - 10 * u); ctx.lineTo(9 * u, hy - 16 * u); ctx.lineTo(hr + 2 * u, hy - 3 * u);
    ctx.closePath(); ctx.fill(); outline(ctx, 2 * u);
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(-hr, hy - 4.5 * u, hr * 2, 4.4 * u);
    ctx.strokeStyle = '#101018'; ctx.lineWidth = 1.6 * u;
    ctx.strokeRect(-hr, hy - 4.5 * u, hr * 2, 4.4 * u);
  } else if (style === 'band') {
    ctx.beginPath(); ctx.arc(0, hy - 2 * u, hr, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#9aa4ae';
    ctx.fillRect(-hr, hy - 6 * u, hr * 2, 5 * u);
  } else if (style === 'mohawk') {
    ctx.beginPath();
    ctx.moveTo(-3.4 * u, hy - hr + 2 * u); ctx.lineTo(0, hy - hr - 9 * u); ctx.lineTo(3.4 * u, hy - hr + 2 * u);
    ctx.closePath(); ctx.fill(); outline(ctx, 1.8 * u);
    ctx.beginPath(); ctx.arc(0, hy - 2.4 * u, hr, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
  } else if (style === 'spikes') {
    ctx.beginPath();
    ctx.moveTo(-hr, hy - 2 * u);
    ctx.lineTo(-hr + 2 * u, hy - hr - 4 * u); ctx.lineTo(-4 * u, hy - hr + 3 * u);
    ctx.lineTo(0, hy - hr - 5 * u); ctx.lineTo(5 * u, hy - hr + 3 * u); ctx.lineTo(hr - 1 * u, hy - hr - 3 * u);
    ctx.lineTo(hr, hy - 2 * u);
    ctx.closePath(); ctx.fill();
  } else if (style === 'curly') {
    for (const cx of [-8, -3, 3, 8]) {
      ctx.beginPath(); ctx.arc(cx * u, hy - hr + 2.4 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, hy - 2.4 * u, hr, Math.PI, 0); ctx.fill();
  } else if (style === 'arc') {
    ctx.beginPath(); ctx.arc(0, hy - 1.6 * u, hr, Math.PI, 0); ctx.fill();
  } else { // flat
    ctx.beginPath(); ctx.arc(0, hy - 2.6 * u, hr, Math.PI, 0); ctx.fill();
    ctx.fillRect(-hr, hy - 3.4 * u, hr * 2, 3 * u);
  }
  // Stun stars orbiting the head.
  if (p.stun > 0) {
    ctx.fillStyle = '#ffd94a';
    for (let i = 0; i < 3; i++) {
      const a = g.world.time * 6 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 17 * u, hy - 6 * u + Math.sin(a) * 5 * u, 3.2 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();

  // Controlled marker + name tag (screen space, always upright).
  if (g.controlled === p) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(sx, gy - H - 30); ctx.lineTo(sx - 7, gy - H - 40); ctx.lineTo(sx + 7, gy - H - 40);
    ctx.closePath(); ctx.fill();
  }
  const tagged = g.controlled === p || p.pos === 'keeper' || p.hasBall;
  if (tagged) {
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,12,20,0.85)';
    ctx.strokeText(p.name.toUpperCase(), sx, gy - H - 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.name.toUpperCase(), sx, gy - H - 16);
  }
}

// --- ball + tiger ---------------------------------------------------------------

function drawTiger(ctx, g, v) {
  const b = g.ball;
  if (!b.jurus) return;
  const ds = depth(b.y);
  const ang = Math.atan2(b.vy * v.tilt, b.vx);
  ctx.save();
  ctx.translate(X(v, b.x), Y(v, b.y) - 36 * ds);
  ctx.rotate(ang);
  ctx.scale(2.5 * ds, 2.5 * ds);
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = '#ff7a1a';
  ctx.strokeStyle = '#101018';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-30, 0, 62, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(38, -6, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(24, -26); ctx.lineTo(30, -40); ctx.lineTo(38, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, -26); ctx.lineTo(50, -40); ctx.lineTo(56, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffc21a';
  for (let i = 0; i < 5; i++) {
    const fx = -64 + i * 22;
    ctx.beginPath();
    ctx.moveTo(fx, -24); ctx.lineTo(fx + 8, -44); ctx.lineTo(fx + 16, -24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#ff7a1a';
  for (const lx of [-56, -18, 18, 52]) {
    ctx.beginPath(); ctx.ellipse(lx, 22, 10, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.strokeStyle = '#101018'; ctx.lineWidth = 3.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-58 + i * 22, -18); ctx.lineTo(-52 + i * 22, 14); ctx.stroke();
  }
  ctx.fillStyle = '#ffc21a';
  ctx.beginPath();
  ctx.moveTo(-88, 0);
  ctx.quadraticCurveTo(-124, -36, -106, 6);
  ctx.quadraticCurveTo(-132, 10, -98, 17);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(46, -12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#101018';
  ctx.beginPath(); ctx.arc(47, -12, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBall(ctx, g, v) {
  const b = g.ball;
  const ds = depth(b.y);
  if (b.trail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < b.trail.length; i++) {
      const a = b.trail[i], prev = b.trail[i - 1];
      const alpha = 0.85 * (1 - a.t / 0.5);
      if (alpha <= 0) continue;
      ctx.strokeStyle = `rgba(255, ${140 + Math.floor(60 * (1 - a.t / 0.5))}, 40, ${alpha})`;
      ctx.lineWidth = (16 * (1 - a.t / 0.5) + 3) * ds;
      ctx.beginPath();
      ctx.moveTo(X(v, prev.x), Y(v, prev.y) - 20 * ds);
      ctx.lineTo(X(v, a.x), Y(v, a.y) - 20 * ds);
      ctx.stroke();
    }
    ctx.restore();
  }
  const sx = X(v, b.x), gy = Y(v, b.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(sx, gy + 4, 13 * ds, 4.5 * ds, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(sx, gy - b.z * 1.05);
  ctx.rotate(b.spin * 0.2);
  const r = 13.5 * ds + 1.5;
  ctx.fillStyle = '#f8f6f0';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.4);
  ctx.fillStyle = '#14141c';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, r * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawEffects(ctx, g, v) {
  for (const e of g.effects) {
    const k = 1 - e.t / e.dur;
    const ds = depth(e.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, k);
    if (e.kind === 'rainbow') {
      ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(X(v, e.x), Y(v, e.y) - 52 * ds, 90 * ds * (1 - k * 0.3), Math.PI * 1.05, -0.05); ctx.stroke();
      ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(X(v, e.x), Y(v, e.y) - 52 * ds, 72 * ds * (1 - k * 0.3), Math.PI * 1.05, -0.05); ctx.stroke();
    } else {
      starburst(ctx, X(v, e.x), Y(v, e.y) - 34 * ds, (28 + (1 - k) * 24) * ds, 8, '#ffd94a');
    }
    ctx.restore();
  }
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of g.world.floats) {
    const k = f.t / f.dur;
    ctx.globalAlpha = 1 - k;
    ctx.font = 'bold 23px Arial';
    ctx.lineWidth = 5; ctx.strokeStyle = '#101018';
    const fx = X(v, f.x), fy = Y(v, f.y) - k * 36;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, fy);
  }
  ctx.restore();
}

// --- near fence + crowd (foreground) -------------------------------------------

function drawNearFenceAndCrowd(ctx, g, v, t) {
  const w = g.world;
  const roar = w.phase === 'goal' && w.lastScorer === 'home' ? 24 : 3 + w.chain * 1.6;
  // The street strip between the near touchline and the bottom of the
  // frame: darker asphalt, a kerb, and everything kampung life puts
  // there — all OUTSIDE the fence, never on the playing area.
  const stripTop = Y(v, PITCH_H) + 8;
  ctx.fillStyle = '#22272f';
  ctx.fillRect(0, stripTop, VIEW_W, VIEW_H - stripTop);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 26; i++) {
    ctx.fillRect((i * 173) % VIEW_W, stripTop + 8 + (i * 29) % 52, 34, 5);
  }
  ctx.fillStyle = '#3d4654';
  ctx.fillRect(0, stripTop, VIEW_W, 4);
  for (const c of crowdNear) {
    const sx = X(v, c.x);
    if (sx < -34 || sx > VIEW_W + 34) continue;
    drawCrowdFigure(ctx, sx, VIEW_H + 8, c, t, roar, true);
  }
  drawWarung(ctx, X(v, 46), VIEW_H);
  drawMotor(ctx, X(v, 1090), VIEW_H);
  // The near fence OVER their lower bodies: mesh, posts, rails. The
  // crowd watches from the street side, behind this fence.
  const fenceTop = VIEW_H - 56;
  ctx.strokeStyle = 'rgba(180, 190, 205, 0.30)';
  ctx.lineWidth = 1;
  for (let x = -40; x < VIEW_W + 40; x += 15) {
    ctx.beginPath(); ctx.moveTo(x, fenceTop); ctx.lineTo(x + 54, VIEW_H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 54, fenceTop); ctx.lineTo(x, VIEW_H); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190, 200, 215, 0.6)';
  ctx.lineWidth = 3;
  for (let x = -(Math.floor(v.camX * v.S) % 90); x < VIEW_W + 90; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, fenceTop); ctx.lineTo(x, VIEW_H); ctx.stroke();
  }
  ctx.strokeStyle = '#101018';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, fenceTop); ctx.lineTo(VIEW_W, fenceTop); ctx.stroke();
}

function drawWarung(ctx, sx, baseY) {
  if (sx < -150 || sx > VIEW_W + 150) return;
  ctx.save();
  ctx.translate(sx, baseY);
  // Corner warung stall: posts, counter, striped roof, lit sign.
  ctx.fillStyle = '#2c2016';
  ctx.fillRect(-52, -58, 7, 58); ctx.fillRect(45, -58, 7, 58);
  ctx.fillStyle = '#4a3421';
  rr(ctx, -58, -34, 116, 30, 3); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#7a2e1e';
  ctx.beginPath();
  ctx.moveTo(-66, -58); ctx.lineTo(66, -58); ctx.lineTo(52, -78); ctx.lineTo(-52, -78);
  ctx.closePath(); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#a83c26';
  for (let i = -3; i < 4; i++) ctx.fillRect(i * 17 - 4, -76, 8, 16);
  ctx.fillStyle = '#ffd94a';
  rr(ctx, -40, -72, 80, 17, 4); ctx.fill(); outline(ctx, 2);
  ctx.fillStyle = '#7a2e1e';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('WARUNG', 0, -63);
  ctx.fillStyle = '#ffe2a0';
  ctx.beginPath(); ctx.arc(-30, -44, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(28, -44, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMotor(ctx, sx, baseY) {
  if (sx < -130 || sx > VIEW_W + 130) return;
  ctx.save();
  ctx.translate(sx, baseY);
  // A parked motorbike with a spectator sitting on it, watching the game.
  ctx.strokeStyle = '#101018';
  ctx.fillStyle = '#171a21';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-30, -14, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(32, -14, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-30, -14); ctx.lineTo(-6, -34); ctx.lineTo(20, -36); ctx.lineTo(32, -14);
  ctx.lineTo(12, -12); ctx.lineTo(-12, -12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -36); ctx.lineTo(30, -50); ctx.stroke();
  ctx.fillStyle = '#8a2f23';
  rr(ctx, -14, -42, 30, 9, 4); ctx.fill(); outline(ctx, 2);
  // The rider: torso, head, one leg down to the ground.
  ctx.fillStyle = '#2e5b4a';
  rr(ctx, -12, -76, 24, 34, 6); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.arc(0, -84, 10, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
  ctx.fillStyle = '#14141c';
  ctx.beginPath(); ctx.arc(0, -87, 10, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#23232e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -42); ctx.lineTo(-16, -16); ctx.lineTo(-18, -2); ctx.stroke();
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(10, -68); ctx.lineTo(28, -52); ctx.stroke();
  ctx.restore();
}

function drawRain(ctx, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.33)';
  ctx.lineWidth = 1.5;
  for (const d of rainDrops) {
    const y = ((d.y * (VIEW_H + 60) + t * d.s) % (VIEW_H + 60)) - 30;
    const x = ((d.x * (VIEW_W + 120) + t * 60) % (VIEW_W + 120)) - 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + d.l); ctx.stroke();
  }
  ctx.restore();
}

export function render(g, dt) {
  const ctx = g.ctx;
  const w = g.world;
  if (!crowdFar) buildStatics(g.rng);
  updateCamera(g, dt);
  const v = viewFor(g);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSkyline(ctx, v, w.time);
  drawFarFenceAndCrowd(ctx, g, v, w.time);
  drawPitchPlane(ctx, g, v);
  drawGoal(ctx, v, 0, -1);
  drawGoal(ctx, v, PITCH_W, 1);
  drawTiger(ctx, g, v);
  const sorted = [...g.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, g, v, p);
  drawBall(ctx, g, v);
  drawEffects(ctx, g, v);
  drawNearFenceAndCrowd(ctx, g, v, w.time);
  drawRain(ctx, w.time);
  const vg = ctx.createRadialGradient(640, 380, 300, 640, 380, 800);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(5,8,20,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
