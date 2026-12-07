// shots.js — the staged, reproducible screenshot scenes behind ?shot=.
// One job: put the real game into a composed late-game state and freeze it,
// so every screenshot is a render of the game's own code, never a mockup.
import { CLOCK_START } from './config.js';
import { resetPositions } from './players.js';

function setClock(w, mmss) {
  const [m, s] = mmss.split(':').map(Number);
  w.clock = m * 60 + s;
}

// Cover: the Tiger Curve is loose, chain high, stoppage running, crowd roaring.
function stageCover(g) {
  const w = g.world;
  resetPositions(g);
  w.phase = 'play';
  setClock(w, '89:52');
  w.chain = 7; w.maxChain = 7; w.stoppage = 12;
  w.stats.passesDone = 14; w.stats.shots = 3; w.stats.tricksDone = 4;
  const cap = g.players.find((p) => p.team === 'home' && p.captain);
  const foe = g.players.find((p) => p.team === 'away' && p.pos === 'striker');
  cap.x = 680; cap.y = 440; cap.facing = 0; cap.hasBall = false; cap.pose = 'kick';
  foe.x = 930; foe.y = 360; foe.stun = 1.5;
  const wing = g.players.find((p) => p.team === 'home' && p.pos === 'wing');
  wing.x = 580; wing.y = 200;
  const mid = g.players.find((p) => p.team === 'home' && p.pos === 'midfield');
  mid.x = 640; mid.y = 480;
  const pelari = g.players.find((p) => p.team === 'away' && p.pos === 'wing');
  pelari.x = 480; pelari.y = 450;
  const licik = g.players.find((p) => p.team === 'away' && p.idx === 2);
  licik.x = 430; licik.y = 220;
  const keeper = g.players.find((p) => p.team === 'away' && p.pos === 'keeper');
  keeper.x = 1110; keeper.y = 380; keeper.dive = 0.5; keeper.diveDir = 1;
  const b = g.ball;
  b.owner = null; b.flying = true; b.jurus = true;
  b.x = 980; b.y = 320; b.z = 40; b.vx = 900; b.vy = -60; b.vz = 120; b.curve = -200;
  b.trail = [];
  for (let i = 0; i < 22; i++) {
    b.trail.push({ x: 980 - i * 14, y: 320 + i * 2.2, t: i * 0.02 });
  }
  w.banner = { text: 'TIGER CURVE!', sub: 'The ball becomes a fireball — no keeper stops it', kind: 'jurus', t: 0.2, dur: 99 };
  w.events.unshift({ text: 'PASS +2s — CHAIN x7', t: 0 });
  w.events.unshift({ text: 'RAINBOW FLICK +2 CHAIN', t: 0 });
  w.events.unshift({ text: 'JURUS READY — TIGER CURVE!', t: 0 });
  g.camera.x = 980; g.camera.y = 320;
  w.frozen = true;
}

// Signature jurus: Kaki Kilat mid-WHIRLWIND LEGS, spinning past a
// stunned defender — the named move must read in the frame (dossier §10).
function stageTrick(g) {
  const w = g.world;
  resetPositions(g);
  w.phase = 'play';
  setClock(w, '89:41');
  w.chain = 5; w.maxChain = 5; w.stoppage = 8;
  w.stats.passesDone = 9; w.stats.tricksDone = 3;
  const kilat = g.players.find((p) => p.team === 'home' && p.num === 7);
  kilat.x = 620; kilat.y = 300; kilat.facing = 0; kilat.hasBall = true;
  kilat.spinT = 0.4; kilat.trickT = 0.6; kilat.trickName = 'WHIRLWIND LEGS';
  const foe = g.players.find((p) => p.team === 'away' && p.num === 5);
  foe.x = 692; foe.y = 288; foe.stun = 1.5;
  const cap = g.players.find((p) => p.team === 'home' && p.captain);
  cap.x = 480; cap.y = 430; cap.hasBall = false;
  const mid = g.players.find((p) => p.team === 'home' && p.pos === 'midfield');
  mid.x = 430; mid.y = 200;
  const fwd = g.players.find((p) => p.team === 'away' && p.pos === 'striker');
  fwd.x = 830; fwd.y = 400;
  const pelari = g.players.find((p) => p.team === 'away' && p.pos === 'wing');
  pelari.x = 850; pelari.y = 210;
  const b = g.ball;
  b.owner = kilat; b.x = kilat.x + 16; b.y = kilat.y; b.z = 0;
  w.banner = { text: 'WHIRLWIND LEGS!', sub: 'Kaki Kilat spins past his man — +2 CHAIN', kind: 'jurus', t: 0.2, dur: 99 };
  w.floats.push({ x: kilat.x, y: kilat.y - 52, text: 'WHIRLWIND LEGS +2', color: '#ffd94a', t: 0.1, dur: 99 });
  w.events.unshift({ text: 'PASS +2s — CHAIN x3', t: 0 });
  w.events.unshift({ text: 'WHIRLWIND LEGS +2 CHAIN — KAKI KILAT', t: 0 });
  w.frozen = true;
}

// Wide: the whole cage in one frame — both goals, both teams, scoreboard, clock.
function stageWide(g) {
  const w = g.world;
  resetPositions(g);
  w.phase = 'play';
  setClock(w, '89:31');
  w.chain = 3; w.maxChain = 4; w.stoppage = 6;
  w.stats.passesDone = 6;
  const cap = g.players.find((p) => p.team === 'home' && p.captain);
  cap.x = 640; cap.y = 300; cap.hasBall = true;
  const b = g.ball;
  b.owner = cap; b.x = cap.x + 16; b.y = cap.y;
  const awayFwd = g.players.find((p) => p.team === 'away' && p.pos === 'striker');
  awayFwd.x = 735; awayFwd.y = 395;
  // Spread the rest across the whole cage so the wide frame reads as a
  // full 5v5, not a centre-circle pile-up.
  const spread = [
    ['home', 'midfield', 430, 215], ['away', 'wing', 770, 205],
    ['home', 'wing', 300, 430],
  ];
  for (const [team, pos, x, y] of spread) {
    const p = g.players.find((q) => q.team === team && q.pos === pos && !q.captain);
    if (p) { p.x = x; p.y = y; }
  }
  const sikut = g.players.find((q) => q.team === 'away' && q.idx === 1);
  sikut.x = 905; sikut.y = 150;
  w.events.unshift({ text: 'PASS +2s — CHAIN x3', t: 0 });
  g.camera.wide = true;
  w.frozen = true;
}

// End: the full-time screen after the comeback, 2-1, with the stats.
function stageEnd(g) {
  const w = g.world;
  w.phase = 'fulltime';
  w.endKind = 'comeback';
  w.score = { home: 2, away: 1 };
  w.clock = 90 * 60;
  w.stoppage = 0;
  w.chain = 0; w.maxChain = 8;
  w.stats = { passes: 18, passesDone: 18, shots: 6, tricks: 5, tricksDone: 5, tackles: 3 };
  w.style = 23;
  w.goalChain = [{ team: 'home', chain: 6 }, { team: 'home', chain: 8 }];
  w.frozen = true;
}

export const SHOTS = { cover: stageCover, trick: stageTrick, wide: stageWide, end: stageEnd };

export function applyShot(g, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(g);
  return true;
}

// Dev hook for scripted playthroughs: current state as plain text.
export function stateText(g) {
  const w = g.world;
  const carrier = g.players.find((p) => p.hasBall);
  return [
    `phase=${w.phase}`,
    `clock=${w.clock.toFixed(1)}`,
    `score=${w.score.home}-${w.score.away}`,
    `chain=${w.chain} stoppage=${w.stoppage}`,
    `ball=${g.ball.x.toFixed(0)},${g.ball.y.toFixed(0)} owner=${carrier ? carrier.name : 'loose'}`,
    `players=${g.players.map((p) => `${p.name}@${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ')}`,
  ].join('\n');
}
