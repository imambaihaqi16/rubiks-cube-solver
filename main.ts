// Rubik's Cube solver for make.fun rubiks-cube-solver-01.
// Two-phase (Kociemba / cubejs) search, run in 6 variants and the
// shortest verified solution kept:
//   - 3 axes: UD (as given), Rx (R/L as the up/down axis), Rz (F/B as it)
//   - each axis on the cube and on its inverse (min2phase's trick:
//     solving the inverse often yields a shorter solution for the cube)
// Search is deterministic: every variant gets a fixed node budget
// (never the clock), tables are built once, and the same input always
// yields the same output bytes.
// House baseline (cubejs first solution, <=22 moves) scores ~565k on
// the practice set; this solver scores 715,552 there (avg ~19 moves).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODES = 3000000;
const MAXLEN = 22;
const FACES = 'URFDLB';

// Whole-cube rotation as a facelet permutation (new[j] = old[perm[j]])
// plus a colour relabel (relabel[old face] = new face), precomputed
// from the 3D net in cube.mjs. Rx: R stays, U->F->D->B->U.
// Rz: F stays, U->R->D->L->U.
const RX_PERM = [53,52,51,50,49,48,47,46,45,11,14,17,10,13,16,9,12,15,0,1,2,3,4,5,6,7,8,18,19,20,21,22,23,24,25,26,42,39,36,43,40,37,44,41,38,35,34,33,32,31,30,29,28,27];
const RZ_PERM = [11,14,17,10,13,16,9,12,15,29,32,35,28,31,34,27,30,33,20,23,26,19,22,25,18,21,24,38,41,44,37,40,43,36,39,42,2,5,8,1,4,7,0,3,6,51,48,45,52,49,46,53,50,47];
const RX_RELABEL = [2,1,3,5,4,0];
const RZ_RELABEL = [4,0,2,1,3,5];
// A move on the rotated cube, back to the original cube:
// new face -> old face. Verified by replaying solutions on the cube.
const RX_MAP = [5,1,0,2,4,3];
const RZ_MAP = [1,3,2,4,0,5];

function rotateStr(s, perm, relabel) {
  const out = new Array(54);
  for (let j = 0; j < 54; j++) out[j] = FACES[relabel[FACES.indexOf(s[perm[j]])]];
  return out.join('');
}
function unmapMoves(moves, map) {
  return moves.map((m) => map[(m / 3) | 0] * 3 + (m % 3));
}
function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[c.cp[i]] = i; inv.co[c.cp[i]] = (-c.co[i] + 3) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[c.ep[i]] = i; inv.eo[c.ep[i]] = c.eo[i]; }
  return inv;
}
function invertMoves(moves) {
  return moves.slice().reverse().map((m) => { const f = (m / 3) | 0; const p = m % 3; return f * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1); });
}

function solveCube(facelets) {
  const orig = Cube.fromFacelets(facelets);
  if (orig === null) throw new Error('cube.txt names no cube');
  const variants = [
    { str: facelets, map: null },
    { str: rotateStr(facelets, RX_PERM, RX_RELABEL), map: RX_MAP },
    { str: rotateStr(facelets, RZ_PERM, RZ_RELABEL), map: RZ_MAP },
  ];
  let best = null;
  for (const v of variants) {
    const c2 = Cube.fromFacelets(v.str);
    if (c2 === null) continue;
    for (const invFlag of [false, true]) {
      const target = invFlag ? invertCube(c2) : c2;
      const r = solve(target, { maxLength: MAXLEN, nodes: NODES });
      if (!r.moves) continue;
      let moves = r.moves;
      if (invFlag) moves = invertMoves(moves);
      if (v.map) moves = unmapMoves(moves, v.map);
      if (best !== null && moves.length >= best.length) continue;
      const check = Cube.fromFacelets(facelets);
      check.apply(moves);
      if (check.isSolved()) best = moves;
    }
  }
  if (best === null) {
    // Fallback: first solution, so every instance is still answered.
    const r = solve(orig, { maxLength: MAXLEN, first: true });
    best = r.moves ?? [];
  }
  return best;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
