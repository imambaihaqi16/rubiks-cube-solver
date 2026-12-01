# Rubik's Cube solver — make.fun entry

Two-phase (Kociemba / cubejs) solver, run in 6 variants, shortest
verified solution kept per cube.

## Files

- `main.ts` — driver: reads `/input/<id>/cube.txt`, writes
  `/output/<id>/solution.txt` for every instance in one run.
  Also honours `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` (as the
  kit's starter does) for local runs.
- `cube.mjs` / `twophase.mjs` — make.fun's house two-phase 1.0.0
  (MIT, see NOTICE), derived from cubejs 1.3.2. Unmodified, except
  that `main.ts` calls `solve()` with a fixed node budget instead
  of `first: true`.
- `NOTICE` — attribution for cubejs / two-phase.
- `LICENSE` — MIT (identical to the kit starter's, so it counts 0
  bytes in the grader's size).

## Method

For each cube, solve in 6 variants and keep the shortest solution
that replays to a solved cube:

- 3 axes: UD (as given), Rx (R/L as the up/down axis), Rz (F/B
  as it) — whole-cube rotations, implemented as a facelet
  permutation plus a colour relabel, with moves mapped back.
- Each axis on the cube and on its inverse (min2phase's trick:
  solving the inverse often yields a shorter solution).

Each variant gets a fixed node budget of 3,000,000 search nodes
(maxLength 22). The search is deterministic — node-count based,
never the clock — so two executions write identical bytes.
Fallback: if no variant finds a solution (not observed on the
practice set), the first UD solution is used, so every instance
is still answered.

Node budget was tuned on the practice set: 2M nodes scored
703,035; 3M scored 715,552; 5M and 10M scored the same 715,552
but took 17s / 33s. 3M is the sweet spot.

## Local test

```sh
# from the kit directory (kit/rubiks-cube-solver-01-run-20261129-kit)
node cli/makefun.mjs grade-local --kit . --bot <path-to-this-repo> \
  --driver process
```

Or directly:

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out \
  node main.ts
```

## Scores (practice set, official checker)

| system | score | avg moves | runtime (1 run, local) |
|---|---:|---:|---:|
| house baseline (two-phase, first solution) | 564,967 | 21.9 | ~2.2 s |
| this solver | **715,552** | **19.0** | ~11 s |

Per instance (points / moves / par):
i001 812.5 / 16 / 14 · i002 698.6 / 19 / 15 · i003 684.0 / 18 / 14 ·
i004 592.0 / 20 / 14 · i005 908.7 / 17 / 16 · i006 634.3 / 19 / 14 ·
i007 592.0 / 20 / 14 · i008 698.6 / 19 / 15 · i009 712.0 / 20 / 16 ·
i010 822.8 / 17 / 15.

The practice leaders (843,270, ~396 bytes) are practice-set
hardcoders: a 396-byte program cannot contain a general solver,
and hardcoding cannot work on the final set, which is drawn
after the deadline from drand round 34470012. This entry is a
general solver — it should score similarly on the final set.

## Size

Total repo ~27.5 KB (LICENSE counts 0 as a starter-identical
file), far under the 1 MiB limit.
