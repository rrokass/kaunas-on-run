// ---- blocks of the town are built a little in every picture. A whole block at once stopped the game for 0.1 to 0.2 s each time one came into reach. ----
// While a block is replaced by a finer or a coarser one, the old one stays in view until the new one is ready.
const DESK = () => !!(MT.job || BL.job || MDB.job || ST.job || NSG.jobs.length); // those paint for themselves
const SLICE = { job: null, ms: 0, max: 0, slow: [] };
const TRIMMED = new Map(); // the mapped lines of a block after all the cutting: the same for every level of detail
// (called once per picture)
function idleWork() { dsWarm(.6); }
function runSteps(it) { let r; do r = it.next(); while (!r.done); return r.value; }
function buildChunk(key, lite, level) { return runSteps(chunkSteps(key, lite, level)); }
const groundMesh = (n, mat, yOff = 0) => runSteps(groundSteps(n, mat, yOff));
function* nearSteps(C, level) { const x = C.cx * CH, z = C.cz * CH; setG(x, z, x + CH, z + CH); const m = yield* groundSteps(gridSteps[level], C.ground.material), old = C.ground.geometry; C.ground.geometry = m.geometry; old.dispose(); C.level = level; }
// A landmark is one object that moves from the old block to the new one: only at the very end, or it would be gone from view meanwhile.
function sliceHold(C) { C.late = []; const add = C.group.add; C.group.add = function (...o) { for (const q of o) if (q.parent && q.parent !== this) C.late.push(q); else add.call(this, q); return this; }; }
function sliceLate(C) { delete C.group.add; for (const q of C.late) C.group.add(q); delete C.late; }
function sliceStart(key, it, old, near) { SLICE.job = { key, it, old, near, st: [null, {}, false, scene, G] }; if (old) unloadBook(old, true); }
function sliceWork(ms) {
  if (ms < 1e8 && PAINT.q.length && !DESK() && paintStep()) return false;
  const J = SLICE.job, t0 = performance.now(), keep = [CK, D, LITE, G]; let r, a = t0, b; const had = PAINT.q.length; [CK, D, LITE, TGT, G] = J.st;
  SLICE.on = ms < 1e8; try { do { r = J.it.next(); b = performance.now(); if (window.__W && b - a > 8) SLICE.slow.push([J.key, CK?.level, J.n | 0, Math.round(b - a)]); J.n = (J.n | 0) + 1; a = b; } while (!r.done && r.value !== 'wait' && b - t0 < ms); for (let i = had; i < PAINT.q.length; i++) PAINT.q[i].slice = true; if (r.value === 'wait' && (J.hold = (J.hold | 0) + 1) % 3 === 0) paintStep(f => f.slice); J.st = [CK, D, LITE, TGT, G]; if (r.done) { SLICE.job = null; if (J.old) unloadBody(J.old, true); } } catch (e) { SLICE.job = null; throw e; } finally { SLICE.on = false; [CK, D, LITE, G] = keep; TGT = scene; }
  return !!r.done;
}
if (window.__W) window.__slice = () => SLICE;
