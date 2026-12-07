// SPDX-License-Identifier: MIT
// jurus.js — dossier §10: the signature abilities. One job: the named
// Shaolin moves that belong to specific players and open with the chain.
// These sit ON TOP of the 8 basic tricks — the chain/meter rules do not
// change; a signature move is simply what happens when its owner, with
// the chain already burning, does the thing only he can do.
//
//   Kaki Kilat  (KaliGesing wing, #7)    — WHIRLWIND LEGS
//   Kepala Besi (KaliGesing defender #4) — IRON HEAD
//   Kapten      (KaliGesing striker #10) — TIGER CURVE (in ball.js)
//   Lonceng Besi (KaliUrang keeper #1)   — IRON BELL (in ball.js)
//
// Every firing prints its NAME — banner, event feed and a float — so the
// move reads in a screenshot, not just in the code.
import { PASS_STOPPAGE } from './config.js';
import { dist, clamp } from './random.js';
import { addEvent, addFloat, showBanner } from './world.js';
import { passBall } from './ball.js';

export const JURUS_UNLOCK_CHAIN = 2; // the chain must be burning first
const WHIRLWIND_CD = 6;
const IRON_HEAD_CD = 8;
const IRON_HEAD_MIN_DIST = 260; // it is a LONG pass or it is just a pass

export function isKakiKilat(p) { return p.team === 'home' && p.num === 7; }
export function isKepalaBesi(p) { return p.team === 'home' && p.num === 4; }

export function updateJurus(g, dt) {
  for (const p of g.players) {
    p.jurusCd = Math.max(0, (p.jurusCd || 0) - dt);
    p.spinT = Math.max(0, (p.spinT || 0) - dt);
  }
}

function nearestFoe(g, p, maxD) {
  let best = null, bd = maxD;
  for (const q of g.players) {
    if (q.team === p.team || q.pos === 'keeper') continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

// WHIRLWIND LEGS — Kaki Kilat, with the ball and a man to beat, spins
// through him instead of playing a basic trick: the defender is left
// stunned, the carrier bursts past, +2 chain. Never read, never missed —
// it is a signature, rationed by its cooldown and the chain unlock.
export function tryWhirlwind(g) {
  const w = g.world;
  const p = g.controlled;
  if (!p || !p.hasBall || !isKakiKilat(p)) return false;
  if (w.chain < JURUS_UNLOCK_CHAIN || (p.jurusCd || 0) > 0) return false;
  const foe = nearestFoe(g, p, 120);
  if (!foe) return false;
  foe.stun = 1.2;
  // Burst past the man, along the line through him.
  const dx = foe.x - p.x, dy = foe.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  p.x = clamp(p.x + (dx / d) * 88, 30, 1170);
  p.y = clamp(p.y + (dy / d) * 88, 30, 610);
  p.facing = Math.atan2(dy, dx);
  p.spinT = 0.55;
  p.trickT = 0.7;
  p.trickName = 'WHIRLWIND LEGS';
  p.trickCd = 2.2;
  p.jurusCd = WHIRLWIND_CD;
  w.chain += 2;
  w.maxChain = Math.max(w.maxChain, w.chain);
  w.style += 2;
  w.stats.tricksDone += 1;
  showBanner(w, 'WHIRLWIND LEGS!', 'Kaki Kilat spins past his man — +2 CHAIN', 'jurus', 1.8);
  addFloat(w, p.x, p.y - 52, 'WHIRLWIND LEGS +2', '#ffd94a');
  addEvent(w, 'WHIRLWIND LEGS +2 CHAIN — KAKI KILAT');
  g.audio.trick();
  return true;
}

// IRON HEAD — Kepala Besi, launching a long pass: the header rides a
// shockwave arc that no opponent can cut out, and it lands for +2 chain.
// Returns true when the pass went out as an Iron Head.
export function tryIronHeadPass(g, from, target) {
  const w = g.world;
  if (!isKepalaBesi(from)) return false;
  if (w.chain < JURUS_UNLOCK_CHAIN || (from.jurusCd || 0) > 0) return false;
  if (dist(from.x, from.y, target.x, target.y) < IRON_HEAD_MIN_DIST) return false;
  passBall(g, from, target, false);
  const b = g.ball;
  b.ironHead = true;
  b.vz = 380; // the shockwave arc — it travels ABOVE the cut-out lanes
  b.vx *= 1.22; b.vy *= 1.22;
  from.jurusCd = IRON_HEAD_CD;
  from.kickFlash = 0.35;
  showBanner(w, 'IRON HEAD!', 'Kepala Besi launches it — no one cuts this out', 'jurus', 1.6);
  addFloat(w, from.x, from.y - 52, 'IRON HEAD!', '#ffd94a');
  addEvent(w, 'IRON HEAD — KEPALA BESI LAUNCHES IT');
  return true;
}
