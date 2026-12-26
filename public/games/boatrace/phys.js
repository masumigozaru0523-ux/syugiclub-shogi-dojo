/* 艇の動き（人も CPU も同じ計算）と、周回の数え方。画面がなくても動く */
(function (G) {
  const B = G.BTM, C = B.CO, ZC = C.zN - C.R, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  /* ペラ（プロペラ）：伸び型＝最高速、出足型＝加速、まわり足型＝ターン */
  const PROP = { nobi: { n: '伸び型', v: 1.018, a: .90, t: .95, d: 'まっすぐが速い。まくり向き' }, bal: { n: 'バランス型', v: 1, a: 1, t: 1, d: 'くせがなく、あつかいやすい' }, mawa: { n: 'まわり足型', v: .985, a: 1.10, t: 1.10, d: 'ターンと立ち上がりが強い。差し向き' } };
  const V0 = 22;
  function mk(no, course, prop) { const w = B.run(course), lane = 2.4 + course * 3.5; return { no, course, x: C.x0 - w.d, z: C.zN + lane, h: Math.PI / 2, vx: 0, vz: 0, thr: 0, st: 0, mk: 0, roll: 0, cav: 0, slow: 0, s: -w.d, ps: -w.d, lap: 0, STt: null, F: 0, fin: 0, p: PROP[prop] || PROP.bal, hit: 0, air: 0 }; }
  /* 位置 → コースの上の進み（0..LAP）。まん中のロープより手前なら手前の直線、というふうに分ける */
  function prog(x, z) { const S = C.S, R = C.R; if (x >= -S && x <= S) return z > ZC ? (x >= C.x0 ? x - C.x0 : B.LAP - (C.x0 - x)) : B.A1 + B.TURN + (S - x); if (x > S) { const a = Math.atan2(x - S, z - ZC); return B.A1 + a * R; } const a = Math.atan2(-S - x, -(z - ZC)); return B.A1 + B.TURN + 2 * S + a * R; }
  function step(b, inp, dt, all, t) {
    const sp = Math.hypot(b.vx, b.vz), P = b.p; b.st += (clamp(inp.st, -1, 1) - b.st) * Math.min(1, dt * 7); b.thr += (clamp(inp.thr, 0, 1) - b.thr) * Math.min(1, dt * (inp.thr > b.thr ? 3.2 : 5)); b.mk += ((inp.mk ? 1 : 0) - b.mk) * Math.min(1, dt * 8);
    /* 引き波：ほかの艇のうしろのあわを踏むと、グリップと速さが落ちる */
    let wake = 0; for (const o of all) { if (o === b) continue; const dx = b.x - o.x, dz = b.z - o.z, os = Math.hypot(o.vx, o.vz); if (os < 7) continue; const ux = o.vx / os, uz = o.vz / os, al = -(dx * ux + dz * uz), sd = Math.abs(dx * uz - dz * ux); if (al > 2.5 && al < 30 && sd < 1.5 + al * .045) wake = Math.max(wake, 1 - al / 34); }
    b.wake = wake; const turn = Math.abs(b.st), mon = b.mk * turn, k = clamp(sp / 12, .25, 1);
    let rate = b.st * k * (1.30 + .62 * b.mk) * P.t * (1 - wake * .22); if (sp > 17) rate *= 1 - (sp - 17) * .030;
    b.h += rate * dt; const fx = Math.sin(b.h), fz = Math.cos(b.h);
    /* 進む向きは、へさきの向きに少しおくれてついてくる（横すべり） */
    let al = b.vx * fx + b.vz * fz, lt = b.vx * fz - b.vz * fx; const grip = (3.1 + 1.5 * b.mk) * (1 - wake * .35) * (b.cav > 0 ? .35 : 1), loss = Math.abs(lt) * grip * (.27 - .10 * b.mk); lt -= lt * Math.min(1, grip * dt);
    const vmax = V0 * P.v * (1 - wake * .10) * (b.slow > 0 ? .62 : 1) * (b.mk > .3 && turn < .25 ? .90 : 1), acc = (vmax * b.thr - al) * (al < vmax * b.thr ? .62 * P.a : .50) * (b.cav > 0 ? .25 : 1); al += acc * dt - loss * dt * .9;
    /* 立ちすぎると艇が浮いて空転（キャビテーション） */
    b.roll += (mon * (sp > 15 ? 1 : .4) * (1 + wake * .8) - b.roll * 1.05 - (b.mk < .4 ? .9 : 0)) * dt; b.roll = clamp(b.roll, 0, 1.4); if (b.roll > 1.18 && b.cav <= 0) { b.cav = 1.0; b.roll = .4; b.ev = 'cav'; } b.cav = Math.max(0, b.cav - dt); b.slow = Math.max(0, b.slow - dt);
    b.vx = fx * al + fz * lt; b.vz = fz * al - fx * lt; b.x += b.vx * dt; b.z += b.vz * dt; b.lt = lt; b.sp = Math.hypot(b.vx, b.vz);
    /* 岸・ロープ・ターンマーク */
    const bounce = (nx, nz, d) => { b.x += nx * d; b.z += nz * d; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v * 1.35; b.vz -= nz * v * 1.35; b.vx *= .80; b.vz *= .80; if (v < -3) b.ev = 'wall'; } };
    if (b.z > -2.2) bounce(0, -1, b.z + 2.2); if (b.z < -91) bounce(0, 1, -91 - b.z); if (b.x > 124) bounce(-1, 0, b.x - 124); if (b.x < -222) bounce(1, 0, -222 - b.x);
    if (Math.abs(b.x) < C.S - 1) { const d = b.z - ZC, sd = (b.side = b.side == null ? (d >= 0 ? 1 : -1) : b.side); if (d * sd < 1.3) bounce(0, sd, 1.3 - d * sd); } else b.side = null;
    for (const m of [C.S, -C.S]) { const dx = b.x - m, dz = b.z - ZC, d = Math.hypot(dx, dz) || 1; if (d < 2.6) { bounce(dx / d, dz / d, 2.6 - d); if (!(b.slow > 0)) { b.slow = .7; b.ev = 'mark'; } } }
    /* 進み */
    const q = prog(b.x, b.z); if (t < 0 || (b.STt == null && b.x < C.x0 + 1)) { b.s = Math.min(b.x - C.x0, 60); b.ps = b.s < 0 ? null : q; } else { if (b.ps == null) b.ps = q; let d = q - b.ps; if (d > B.LAP / 2) d -= B.LAP; if (d < -B.LAP / 2) d += B.LAP; b.s += d; b.ps = q; }
    if (b.STt == null && b.x >= C.x0) { b.STt = t; b.s = b.x - C.x0; b.ps = prog(b.x, b.z); if (t < 0) { b.F = 1; b.ev = 'F'; } else b.ev = 'ST'; }
    b.lap = clamp(Math.floor(b.s / B.LAP), 0, 99);
  }
  function collide(all) { for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01; if (d > 3.0) continue; const nx = dx / d, nz = dz / d, p = (3.0 - d) / 2, wa = a.ghost ? 0 : 1, wb = b.ghost ? 0 : 1; a.x -= nx * p * wa; a.z -= nz * p * wa; b.x += nx * p * wb; b.z += nz * p * wb; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v < 0) { const q = v * .62; a.vx += nx * q * wa; a.vz += nz * q * wa; b.vx -= nx * q * wb; b.vz -= nz * q * wb; if (v < -2.5) { a.ev2 = b.ev2 = 1; } } } }
  /* ---------- CPU ---------- */
  function ai(b, all, t, L) {
    if (!b.ai) b.ai = { st: .10 + Math.random() * (L === 2 ? .10 : L === 1 ? .16 : .26), n: Math.random() * 9, off: 0, tac: Math.random(), err: Math.random() < [.7, .5, .32][L] ? 2.6 + Math.random() * 2.6 : 0 };
    const A = b.ai, w = B.run(b.course), inp = { st: 0, thr: 0, mk: 0 }; const sp = Math.hypot(b.vx, b.vz);
    if (b.STt == null) { /* 大時計を見て、線に着く時刻が 0.1 秒台になるようにレバーをにぎる */ const d = C.x0 - b.x, rem = A.st - t, vm = V0 * b.p.v, k = .62 * b.p.a, need = (() => { let v = sp, x = 0, q = 0, th = b.thr; while (x < d && q < 30) { th += (1 - th) * Math.min(1, .05 * 3.2); v += (vm * th - v) * k * .05; x += v * .05; q += .05; } return q; })(); inp.thr = need >= rem - .02 ? 1 : sp > 3 ? .35 : 0; inp.st = clamp((C.zN + 2.4 + b.course * 3.5 - b.z) * -.12 + wrap(b.h - Math.PI / 2) * 1.6 * 1, -1, 1) * -1; inp.st = clamp(wrap(Math.PI / 2 + (b.z - (C.zN + 2.4 + b.course * 3.5)) * .06 - b.h) * 2, -1, 1); return inp; }
    const s = ((b.s % B.LAP) + B.LAP) % B.LAP, mks = [B.A1, B.A1 + B.TURN + 2 * C.S], first = b.s < B.A1 + B.TURN, nx = mks.map(m => { let d = m - s; if (d < -B.TURN - 12) d += B.LAP; return d; }).sort((p, q) => Math.abs(p) < Math.abs(q) && p > -B.TURN - 12 ? -1 : 1)[0];
    let lane; const wide = 6.2 + Math.sin(A.n + b.lap) * 1.2; if (nx > 34) lane = first ? 2.4 + b.course * 3.0 : 5; else if (nx > 2) lane = first ? 4.6 + b.course * (A.tac < .5 ? 1.7 : 2.2) : wide; else if (nx > -B.TURN * .55) lane = first ? (A.tac < .5 ? 2.6 + b.course * .55 : 1.4) + A.err * (b.course < 2 ? 1 : .35) : 1.4; else lane = first ? 4 + b.course * .6 : 4.5;
    /* 前の艇の引き波をさける */
    let av = 0; for (const o of all) { if (o === b) continue; let d = (o.s || 0) - b.s; if (d > .5 && d < 11) { const dx = o.x - b.x, dz = o.z - b.z, side = dx * Math.cos(b.h) - dz * Math.sin(b.h); if (Math.abs(side) < 2.4) av += side > 0 ? -1.7 : 1.7; } } A.off += (clamp(av, -2.6, 2.6) - A.off) * .06; const near = nx < 2 && nx > -B.TURN;
    const look = near ? 7.5 : 11 + sp * .25, p = B.at(((b.s + look) % B.LAP + B.LAP) % B.LAP, Math.max(1, lane)), tx = p[0] + (near ? 0 : p[3] * -A.off), tz = p[1] + (near ? 0 : p[2] * A.off), want = Math.atan2(tx - b.x, tz - b.z), dh = wrap(want - b.h);
    inp.st = clamp(dh * 2.6 + Math.sin(t * 1.3 + A.n) * (.07 - L * .02), -1, 1); inp.mk = Math.abs(dh) > .32 && sp > 13 && b.roll < (L === 2 ? 1.02 : .8) ? 1 : 0; inp.thr = near && Math.abs(dh) > .75 && sp > 17 ? (L === 2 ? .72 : .55) : 1; inp.thr *= [.955, .985, 1.0][L]; return inp;
  }
  G.PHY = { mk, step, collide, ai, prog, PROP, V0, ZC, wrap, clamp };
})(typeof window !== 'undefined' ? window : globalThis);
