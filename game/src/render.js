// SPDX-License-Identifier: MIT
// render.js — PLATE COMPOSITOR (v3, on Ndoro's order 8 Dec 2026).
//
// The visual layer no longer draws the scene from code primitives. The
// kampung cage is a painted backdrop plate (game/assets/backdrop.jpg,
// produced by the main chat) drawn full-frame; gameplay elements are
// composited onto it through a perspective homography fitted to the
// plate's painted pitch, so players, ball and effects sit ON the
// painting's asphalt at the painting's scale.
//
// Player and tiger visuals are IMAGE SPRITES supplied by the main chat
// (game/assets/sprites/). Until a sprite file exists, a player is shown
// as a ground shadow + team marker disc + name tag at the exact anchor
// and height the sprite will occupy — a calibration placeholder, not a
// drawn figure. Dropping the sprite files in replaces them 1:1.
//
// All gameplay logic lives in the other modules and is untouched.

import { VIEW_W, VIEW_H, PITCH_W, PITCH_H, TEAMS } from './config.js';
import { clamp } from './random.js';

// --- plate geometry -------------------------------------------------------
// The plate is 1920x1280, drawn cover-fit into the 1280x720 frame.
// PLATE v2 (8 Dec, Ndoro's direction correction): both goals are
// painted into the plate itself — no composited goal cutout.
const PLATE_SCALE = VIEW_W / 1920; // 0.6667
const PLATE_OFF_X = 0;
const PLATE_OFF_Y = (VIEW_H - 1280 * PLATE_SCALE) / 2; // -66.7

// The painted pitch's four corners, in plate pixels, fitted by eye to
// the asphalt mass inside the fences (calibration v1 — one constant to
// adjust when the main chat reviews the composite):
//   world (0,0) far-left ... world (1200,640) near-right.
const QUAD_PLATE = {
  tl: [163, 195], // world (0, 0)       derived from the anchor fit below
  tr: [1591, 676], // world (1200, 0)
  br: [1889, 1184], // world (1200, 640)
  bl: [713, 787], // world (0, 640)
};
// PLATE v2's pitch runs diagonally (home goal far-left, away goal
// near-right), so the quad was fitted through four painted anchors:
// (0,320)->(465,520) home goal mouth, (1200,320)->(1755,955) away
// goal mouth, (600,0)->(875,435) and (600,640)->(1300,985) the two
// ends of the painted centre line. The corners above are what that
// homography derives; every gameplay check point lands on the asphalt.

function plateToScreen(px, py) {
  return [px * PLATE_SCALE + PLATE_OFF_X, py * PLATE_SCALE + PLATE_OFF_Y];
}

const QUAD = {
  tl: plateToScreen(...QUAD_PLATE.tl),
  tr: plateToScreen(...QUAD_PLATE.tr),
  br: plateToScreen(...QUAD_PLATE.br),
  bl: plateToScreen(...QUAD_PLATE.bl),
};

// --- homography (world -> screen) ----------------------------------------
// Solve the 8x8 DLT system for the 3x3 projective map through the quad.
function solveHomography(src, dst) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]); b.push(X);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]); b.push(Y);
  }
  // Gaussian elimination.
  const n = 8;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]];
    [b[col], b[piv]] = [b[piv], b[col]];
    const d = A[col][col];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col] / d;
      for (let c = col; c < n; c++) A[r][c] -= f * A[col][c];
      b[r] -= f * b[col];
    }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
}

function invert3(M) {
  const [a, b, c] = M[0];
  const [d, e, f] = M[1];
  const [g, h, i] = M[2];
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
}

const H_MAT = solveHomography(
  [[0, 0], [PITCH_W, 0], [PITCH_W, PITCH_H], [0, PITCH_H]],
  [QUAD.tl, QUAD.tr, QUAD.br, QUAD.bl],
);
const H_INV = invert3(H_MAT);

function applyH(M, x, y) {
  const w = M[2][0] * x + M[2][1] * y + M[2][2];
  return [
    (M[0][0] * x + M[0][1] * y + M[0][2]) / w,
    (M[1][0] * x + M[1][1] * y + M[1][2]) / w,
  ];
}

/** Project a world ground point to screen pixels. */
export function project(x, y) {
  return applyH(H_MAT, x, y);
}

/** Inverse projection for mouse aim. */
export function screenToWorld(g, mx, my) {
  const [x, y] = applyH(H_INV, mx, my);
  return { x: clamp(x, 0, PITCH_W), y: clamp(y, 0, PITCH_H) };
}

// Local ground scale (screen px per world unit) at a point — sizes the
// ball, shadows and rings so they grow as they come toward the camera.
function groundScale(x, y) {
  const [ax] = applyH(H_MAT, x + 10, y);
  const [bx] = applyH(H_MAT, x - 10, y);
  return Math.abs(ax - bx) / 20;
}

// Area scale of the projection at a point (geometric mean of the two
// axis scales) — PLATE v2's perspective runs along the diagonal, so
// figure size follows position, not depth alone.
function detScale(x, y) {
  const M = H_MAT;
  const w = M[2][0] * x + M[2][1] * y + M[2][2];
  const u = (M[0][0] * x + M[0][1] * y + M[0][2]) / w;
  const v = (M[1][0] * x + M[1][1] * y + M[1][2]) / w;
  const dudx = (M[0][0] - u * M[2][0]) / w;
  const dudy = (M[0][1] - u * M[2][1]) / w;
  const dvdx = (M[1][0] - v * M[2][0]) / w;
  const dvdy = (M[1][1] - v * M[2][1]) / w;
  return Math.sqrt(Math.abs(dudx * dvdy - dudy * dvdx));
}

// Figure height in screen px at a world position: ±120 px target on
// the 720p frame at mid-pitch, following the plate's own perspective.
export function figureHeight(x, y) {
  return clamp(185 * detScale(x, y), 70, 150);
}

// Sprite height in screen px for a standing figure at world depth y.
// Blueprint target: players read at ±120 px on the 720p frame — the
// range is capped to 70 (far touchline) .. 120 (near touchline).
const SPRITE_FAR_H = 70;
const SPRITE_NEAR_H = 120;
export function spriteHeight(y) {
  const v = clamp(y / PITCH_H, 0, 1);
  return SPRITE_FAR_H + (SPRITE_NEAR_H - SPRITE_FAR_H) * Math.pow(v, 0.9);
}

// --- assets ---------------------------------------------------------------
const backdrop = new Image();
backdrop.src = 'assets/backdrop.jpg';
let backdropReady = false;
backdrop.onload = () => { backdropReady = true; };

// Sprite registry: files the main chat drops into game/assets/sprites/.
// Missing files simply leave the calibration placeholder in place.
const SPRITES = {};
function loadSprite(key, file) {
  const img = new Image();
  img.src = 'assets/sprites/' + file;
  SPRITES[key] = { img, ready: false };
  img.onload = () => { SPRITES[key].ready = true; };
}
// Per-player keys are tried in order: "<team>-<num>", "<team>-keeper",
// "<team>-player". First ready sprite wins.
for (const team of ['home', 'away']) {
  loadSprite(team + '-keeper', team + '-keeper.png');
  loadSprite(team + '-player', team + '-player.png');
  for (const n of [1, 3, 4, 5, 7, 8, 9, 10, 11]) loadSprite(team + '-' + n, team + '-' + n + '.png');
}
loadSprite('away-10-bicycle', 'away-10-bicycle.png');
loadSprite('home-1-dive', 'home-1-dive.png');

function playerSprite(p) {
  // BRICK WALL in action: while Tembok dives he wears his painted
  // diving cut; his standing ready cut is the default.
  if (p.team === 'home' && p.pos === 'keeper' && (p.dive || 0) > 0.02) {
    const d = SPRITES['home-1-dive'];
    if (d && d.ready) return d.img;
  }
  // GOLDEN BICYCLE: while Si Pamer's kick flash burns he wears the
  // as-painted upside-down bicycle sprite; the rotated cut is his
  // general-play sprite.
  if (p.team === 'away' && p.num === 10 && (p.kickFlash || 0) > 0) {
    const b = SPRITES['away-10-bicycle'];
    if (b && b.ready) return b.img;
  }
  const keys = [p.team + '-' + p.num, p.team + (p.pos === 'keeper' ? '-keeper' : '-player')];
  for (const k of keys) if (SPRITES[k] && SPRITES[k].ready) return SPRITES[k].img;
  return null;
}

// Painted facing of each sprite: 'R' front points right, 'L' left,
// 'F' front-on. Flipping a sprite mirrors its painted jersey number,
// so drawPlayer re-draws the number from the unflipped art (NUMRECT,
// fractions of the sprite box) whenever a sprite is flipped.
const ORIENT = {
  'home-1': 'L', 'home-4': 'R', 'home-7': 'R', 'home-8': 'R', 'home-9': 'R',
  'away-1': 'F', 'away-3': 'R', 'away-5': 'R', 'away-10': 'R', 'away-11': 'R',
};
const NUMRECT = {
  'home-1': [0.34, 0.28, 0.46, 0.44], 'home-4': [0.36, 0.28, 0.54, 0.46],
  'home-7': [0.48, 0.40, 0.62, 0.54], 'home-8': [0.34, 0.28, 0.48, 0.46],
  'home-9': [0.42, 0.31, 0.57, 0.49], 'away-3': [0.38, 0.35, 0.52, 0.52],
  'away-5': [0.45, 0.40, 0.60, 0.55], 'away-10': [0.485, 0.34, 0.665, 0.49],
  'away-11': [0.40, 0.31, 0.57, 0.47],
};

// Per-sprite height compensation: Si Pamer's painted runner leans
// diagonally, so at equal box height his body reads ~2/3 of a
// teammate's. 1.25 puts him in the same ±120px band at his depth.
const SPRITE_SCALE = {};

function playerSpriteKey(p) {
  if (p.team === 'home' && p.pos === 'keeper' && (p.dive || 0) > 0.02) {
    const d = SPRITES['home-1-dive'];
    if (d && d.ready) return 'home-1-dive';
  }
  if (p.team === 'away' && p.num === 10 && (p.kickFlash || 0) > 0) {
    const b = SPRITES['away-10-bicycle'];
    if (b && b.ready) return 'away-10-bicycle';
  }
  const keys = [p.team + '-' + p.num, p.team + (p.pos === 'keeper' ? '-keeper' : '-player')];
  for (const k of keys) if (SPRITES[k] && SPRITES[k].ready) return k;
  return null;
}

// LIVE FACING RULE (Ndoro, 8 Dec): keepers always face the ball; a
// player whose team is defending — or who is near a loose ball —
// faces the ball or its carrier; the carrier and his support face
// the goal they attack; everyone else follows his movement. The
// flip is presentational only: gameplay keeps using p.facing.
function facingFlip(g, p, key) {
  const orient = ORIENT[key];
  if (!orient || orient === 'F') return false;
  const b = g.ball;
  let tx;
  if (p.pos === 'keeper') tx = b.owner ? b.owner.x : b.x;
  else if (b.owner === p) tx = p.team === 'home' ? 1200 : 0;
  else if (b.owner) tx = b.owner.team !== p.team ? b.owner.x : (p.team === 'home' ? 1200 : 0);
  else if (Math.abs(b.x - p.x) < 300 && Math.abs(b.y - p.y) < 300) tx = b.x;
  else tx = p.x + (Math.abs(p.vx || 0) > 5 ? p.vx : (p.team === 'home' ? 60 : -60));
  const wantRight = tx >= p.x;
  // Sticky facing with hysteresis (Ndoro's flicker fix, 8 Dec): the
  // target computation above is unchanged, but the flip only APPLIES
  // on a clear 24-unit crossing, and after any turn the facing locks
  // for 0.25s of world time — a defender chasing or overshooting the
  // carrier no longer strobes left/right frame by frame.
  if (p.faceRight === undefined) p.faceRight = wantRight;
  else if (wantRight !== p.faceRight && Math.abs(tx - p.x) > 24
    && g.world.time >= (p.faceLockT || 0)) {
    p.faceRight = wantRight;
    p.faceLockT = g.world.time + 0.25;
  }
  return orient === 'R' ? !p.faceRight : p.faceRight;
}

// --- camera (kept for API compatibility; the plate is a fixed frame) ----
export function createCamera() {
  return { x: PITCH_W / 2, y: PITCH_H / 2, wide: true };
}
export function updateCamera() {}

// --- drawing ----------------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPlate(ctx) {
  if (backdropReady) {
    ctx.drawImage(backdrop, PLATE_OFF_X, PLATE_OFF_Y, 1920 * PLATE_SCALE, 1280 * PLATE_SCALE);
  } else {
    ctx.fillStyle = '#101623';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawPlayer(ctx, g, p) {
  const [sx, sy] = project(p.x, p.y);
  const skey = playerSpriteKey(p);
  const h = figureHeight(p.x, p.y) * (p.pos === 'keeper' ? 1.24 : 1)
    * (SPRITE_SCALE[skey] || 1);
  const gs = groundScale(p.x, p.y);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 26 * gs, 7 * gs, 0, 0, Math.PI * 2);
  ctx.fill();
  if (g.controlled === p) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 31 * gs, 9 * gs, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const img = playerSprite(p);
  const flip = img ? facingFlip(g, p, skey) : false;
  const isDiveCut = img && SPRITES['home-1-dive'] && img === SPRITES['home-1-dive'].img;
  if (img) {
    // Sprite anchored at the feet, flipped by facing, squashed a touch
    // while diving.
    const wpx = h * (img.width / img.height);
    ctx.save();
    ctx.translate(sx, sy);
    if (p.dive > 0 && !isDiveCut) ctx.rotate(-0.7 * (p.diveDir || 1));
    if (p.spinT > 0) {
      // WHIRLWIND LEGS: the sprite spins around its own centre.
      ctx.translate(0, -h / 2);
      ctx.rotate(((0.55 - p.spinT) / 0.55) * Math.PI * 2 * (Math.cos(p.facing) >= 0 ? 1 : -1));
      ctx.translate(0, h / 2);
    }
    ctx.scale(flip ? -1 : 1, 1);
    ctx.drawImage(img, -wpx / 2, -h, wpx, h);
    ctx.restore();
    if (flip && !(p.dive > 0) && !(p.spinT > 0) && NUMRECT[skey]) {
      // Re-draw the jersey number from the unflipped art, exactly
      // over its mirrored position, so the digit never reads mirrored.
      const [fx0, fy0, fx1, fy1] = NUMRECT[skey];
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      ctx.drawImage(img, fx0 * iw, fy0 * ih, (fx1 - fx0) * iw, (fy1 - fy0) * ih,
        sx + wpx / 2 - fx1 * wpx, sy - h + fy0 * h, (fx1 - fx0) * wpx, (fy1 - fy0) * h);
    }
  } else {
    // Calibration placeholder: team marker disc + number at the
    // sprite's chest height, tag at its head height.
    const team = TEAMS[p.team];
    const cy = sy - h * 0.55;
    ctx.fillStyle = p.pos === 'keeper' ? (p.team === 'home' ? '#2e6b4f' : '#d4a017') : team.jersey;
    ctx.beginPath(); ctx.arc(sx, cy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#101018'; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), sx, cy + 0.5);
    if (p.stun > 0) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 13px Arial';
      ctx.fillText('★ ★', sx, sy - h - 16);
    }
  }
  const tagged = g.controlled === p || p.pos === 'keeper' || p.hasBall;
  if (tagged) {
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,12,20,0.85)';
    const label = p.name.toUpperCase();
    ctx.strokeText(label, sx, sy - h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, sx, sy - h - 8);
  }
  if (g.controlled === p) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(sx, sy - h - 22); ctx.lineTo(sx - 7, sy - h - 32); ctx.lineTo(sx + 7, sy - h - 32);
    ctx.closePath(); ctx.fill();
  }
}

function drawBall(ctx, g) {
  const b = g.ball;
  const [sx, syGround] = project(b.x, b.y);
  const gs = groundScale(b.x, b.y);
  const r = Math.max(4, 13 * gs);
  const sy = syGround - b.z * gs * 1.4;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(sx, syGround + 2, r * 0.95, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tiger Curve (Ndoro's FINAL ruling): no tiger, no head — the jurus
  // is a CURVING FIREBALL with a fire trail, exactly like the reference
  // super shot. The name lives in the HUD/log; the visual is only the
  // burning ball and the arc it leaves behind.
  if (b.jurus) {
    // Fire trail along the ball's recent path.
    for (const tp of b.trail) {
      const [tx, tyG] = project(tp.x, tp.y);
      const age = tp.t / 0.5; // trail points live 0.5s in ball.js
      const tr = r * (2.3 - age * 1.5);
      if (tr <= 0.5) continue;
      const ty = tyG - b.z * gs * 1.4 * (1 - age * 0.4);
      ctx.fillStyle = age < 0.4 ? 'rgba(255,120,25,0.5)' : 'rgba(230,50,10,0.32)';
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
    }
    // Aura glow.
    const flick = 1 + Math.sin(g.world.time * 31) * 0.08;
    const aura = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 3.4 * flick);
    aura.addColorStop(0, 'rgba(255,170,50,0.65)');
    aura.addColorStop(0.5, 'rgba(255,95,20,0.35)');
    aura.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(sx, sy, r * 3.4 * flick, 0, Math.PI * 2); ctx.fill();
    // The fireball itself: white-hot core, orange body, red rim.
    ctx.fillStyle = '#ff7a1e';
    ctx.beginPath(); ctx.arc(sx, sy, r * 1.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath(); ctx.arc(sx, sy, r * 1.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sx, sy, r * 0.66, 0, Math.PI * 2); ctx.fill();
    return;
  }
  ctx.fillStyle = '#f7f4ec';
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#101018'; ctx.stroke();
  ctx.fillStyle = '#101018';
  ctx.beginPath(); ctx.arc(sx, sy, r * 0.42, 0, Math.PI * 2); ctx.fill();
}

function drawFloats(ctx, g) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of g.world.floats) {
    const [sx, sy] = project(f.x, f.y);
    const rise = (0.9 - Math.max(0, f.t)) * 26;
    ctx.font = 'bold 21px Arial';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,12,20,0.85)';
    ctx.strokeText(f.text, sx, sy - 44 - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, sx, sy - 44 - rise);
  }
}

export function render(g, dt) {
  const ctx = g.ctx;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawPlate(ctx);
  const sorted = [...g.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, g, p);
  drawBall(ctx, g);
  drawFloats(ctx, g);
  // A whisper of vignette to seat the HUD over the painting.
  const vg = ctx.createRadialGradient(640, 380, 320, 640, 380, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(5,8,20,0.30)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
