// バトロワ用の広い世界：起伏のある地面（高さの格子）＋箱の当たり＋1.5m ますの道さがし。
// 箱だけの World を広げた物なので、動き・弾・ボットのコードはそのまま使える。
import { World } from './world.js';
const L3 = 5;                      // 1 ますに持つ床の数（地面・2 階・3 階・屋上）
export class BigWorld extends World {
  constructor(d) { super(d); }
  // ---- 地面
  ground(x, z) {
    const d = this.d, n = d.hn, g = d.hg, H = d.H; let u = (x + this.half[0]) / g, v = (z + this.half[1]) / g; u = u < 0 ? 0 : u > n - 1.001 ? n - 1.001 : u; v = v < 0 ? 0 : v > n - 1.001 ? n - 1.001 : v;
    const i = u | 0, k = v | 0, a = u - i, b = v - k, o = k * n + i, h00 = H[o], h10 = H[o + 1], h01 = H[o + n], h11 = H[o + n + 1];
    return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);   // 描く三角形と同じ分け方
  }
  slope(x, z) { const e = .7; return Math.hypot(this.ground(x + e, z) - this.ground(x - e, z), this.ground(x, z + e) - this.ground(x, z - e)) / (2 * e); }
  gbox(x, z, g, ok) { return [x - 1, g - 6, z - 1, x + 1, g, z + 1, ok]; }
  hit(x, y0, y1, z, r) {
    const b = super.hit(x, y0, y1, z, r); if (b) return b; const g = this.ground(x, z);
    return g > y0 && y1 > g - 6 ? this.gbox(x, z, g, this.slope(x, z) > 1.35 ? 0 : 1) : null;
  }
  floorAt(x, y0, y1, z, r, maxTop = 1e9) {
    const g = this.ground(x, z); let best = null;
    this.around(x - r, z - r, x + r, z + r, b => { if (x + r > b[0] && x - r < b[3] && y1 > b[1] && y0 < b[4] && z + r > b[2] && z - r < b[5] && b[4] <= maxTop && (!best || b[4] > best[4])) best = b; return false; });
    if (g > y0 && (!best || g > best[4])) return this.gbox(x, z, g, 1);
    return best || super.hit(x, y0, y1, z, r);
  }
  ray(o, d, max = 200) {
    if (!(max <= 1e4) || !(o.x + o.y + o.z + d.x + d.y + d.z < 1e6)) return null;   // 数でない値が来ても固まらないように
    const h = super.ray(o, d, max), T = h ? h.t : max; let pt = 0, ph = o.y - this.ground(o.x, o.z); if (ph < 0) return h;
    for (let t = Math.min(T, 1.5); ;) {
      const y = o.y + d.y * t - this.ground(o.x + d.x * t, o.z + d.z * t);
      if (y < 0) { let a = pt, b = t; for (let k = 0; k < 9; k++) { const m = (a + b) / 2; if (o.y + d.y * m < this.ground(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } const x = o.x + d.x * a, z = o.z + d.z * a, e = .5, nx = this.ground(x - e, z) - this.ground(x + e, z), nz = this.ground(x, z - e) - this.ground(x, z + e), l = Math.hypot(nx, 2 * e, nz); return { t: a, n: [nx / l, 2 * e / l, nz / l] }; }
      if (t >= T || (d.y >= 0 && y > 45)) return h; pt = t; t = Math.min(T, t + Math.max(1.2, Math.min(7, y * .35)));
    }
  }
  // ---- 道：1.5m ます × 3 段。となりへ行けるかは、使う時に調べて覚えておく
  buildNav() {
    const C = this.C = 1.5, n = this.nx = this.nz = Math.floor(this.half[0] * 2 / C), Y = this.ny = new Float32Array(n * n * L3).fill(NaN); this.pas = new Uint16Array(n * n * L3); this.g_ = new Float32Array(n * n * L3); this.p_ = new Int32Array(n * n * L3); this.s_ = new Uint32Array(n * n * L3); this.run_ = 0;
    const X = this.half[0], ys = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      const x = -X + (i + .5) * C, z = -X + (k + .5) * C, g = this.ground(x, z); ys.length = 0;
      if (g > (this.d.water ?? -99) - .75 && this.slope(x, z) < 1.1) ys.push(g);
      this.around(x, z, x, z, b => { if (b[6] && x > b[0] && x < b[3] && z > b[2] && z < b[5] && b[4] > g - .1 && b[4] < g + 16 && Math.min(b[3] - b[0], b[5] - b[2]) > .45) ys.push(b[4]); return false; });
      ys.sort((a, b) => a - b); let c = 0, last = -99; for (const y of ys) { if (c >= L3) break; if (y - last < .3) { if (super.hit(x, y + .5, y + 1.75, z, .3)) continue; if (c) { Y[(i * n + k) * L3 + c - 1] = y; last = y; } continue; } if (super.hit(x, y + .5, y + 1.75, z, .3)) continue; Y[(i * n + k) * L3 + c++] = last = y; }
    }
    this.reach = []; this.ok = null;
  }
  at(id) { const n = this.nx, c = id / L3 | 0; return { id, x: -this.half[0] + ((c / n | 0) + .5) * this.C, y: this.ny[id], z: -this.half[1] + (c % n + .5) * this.C }; }
  link(id, dir) {                  // dir 0..3：+x −x +z −z → となりの番号（行けなければ −1）
    const n = this.nx, c = id / L3 | 0, i = c / n | 0, k = c % n, di = dir < 2 ? 1 - dir * 2 : 0, dk = dir > 1 ? 5 - dir * 2 : 0, I = i + di, K = k + dk; if (I < 0 || K < 0 || I >= n || K >= n) return -1;
    const v = this.pas[id] >> dir * 3 & 7; if (v) return v === 7 ? -1 : (I * n + K) * L3 + v - 1;
    const y = this.ny[id], o = (I * n + K) * L3; let r = 7, bd = 9; const x = -this.half[0] + (i + .5) * this.C, z = -this.half[1] + (k + .5) * this.C;
    for (let l = L3 - 1; l >= 0 && r === 7; l--) { const m = this.ny[o + l], e = m - y; if (!(e < 1.15)) continue; if (e < -4.5) break; if (bd < 9) break; bd = 0;   /* いちばん上の床だけを見る（床をすりぬけて下の階へは行けない） */ const top = Math.max(m, y); if (super.hit(x + di * .75, top + .55, top + 1.7, z + dk * .75, .3)) continue; r = l + 1; }
    this.pas[id] |= r << dir * 3; return r === 7 ? -1 : o + r - 1;
  }
  nearId(p, R = 5) {
    const n = this.nx, ci = Math.floor((p.x + this.half[0]) / this.C), ck = Math.floor((p.z + this.half[1]) / this.C); let best = -1, bd = 1e9;
    for (let r = 1; r <= R && best < 0; r += 2) for (let i = Math.max(0, ci - r); i <= Math.min(n - 1, ci + r); i++) for (let k = Math.max(0, ck - r); k <= Math.min(n - 1, ck + r); k++) for (let l = 0; l < L3; l++) { const y = this.ny[(i * n + k) * L3 + l]; if (!(y === y)) break; const d = (-this.half[0] + (i + .5) * this.C - p.x) ** 2 + (-this.half[1] + (k + .5) * this.C - p.z) ** 2 + ((y - p.y) * 2.4) ** 2; if (d < bd) { bd = d; best = (i * n + k) * L3 + l; } }
    return best;
  }
  near(p) { let q = p, id = this.nearId(p, 9); if (id < 0) { const X = this.half[0] - 25; q = { x: Math.max(-X, Math.min(X, p.x * .8)), y: p.y, z: Math.max(-X, Math.min(X, p.z * .8)) }; id = this.nearId(q, 41); } return id < 0 ? null : this.at(id); }
  /* p のまわり r m の、立てる所をでたらめに 1 つ */
  some(p, r) { for (let k = 0; k < 12; k++) { const a = Math.random() * 6.283, q = r * Math.sqrt(Math.random()), x = p.x + Math.cos(a) * q, z = p.z + Math.sin(a) * q; if (Math.abs(x) > this.half[0] - 6 || Math.abs(z) > this.half[1] - 6) continue; const id = this.nearId({ x, y: this.ground(x, z), z }, 3); if (id >= 0) return this.at(id); } return this.near(p); }
  path(from, to, danger, cap = 5000) {
    const a = this.nearId(from), b0 = this.nearId(to, 9); if (a < 0 || b0 < 0) return null; const n = this.nx, C = this.C, g = this.g_, P = this.p_, S = this.s_, run = this.run_ += 2, bc = b0 / L3 | 0, bi = bc / n | 0, bk = bc % n;   // S＝run：開いた、run+1：閉じた
    const hh = id => { const c = id / L3 | 0, x = Math.abs((c / n | 0) - bi), z = Math.abs(c % n - bk); return (Math.max(x, z) + .414 * Math.min(x, z)) * C; };
    const F = [hh(a)], Q = [a]; g[a] = 0; P[a] = -1; S[a] = run; let best = a, bh = F[0], cnt = 0;
    const push = (f, id) => { let i = F.length; F.push(f); Q.push(id); while (i) { const p = i - 1 >> 1; if (F[p] <= f) break; F[i] = F[p]; Q[i] = Q[p]; i = p; } F[i] = f; Q[i] = id; };
    const pop = () => { const r = Q[0], f = F.pop(), q = Q.pop(), m = F.length; if (m) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && F[c + 1] < F[c]) c++; if (f <= F[c]) break; F[i] = F[c]; Q[i] = Q[c]; i = c; } F[i] = f; Q[i] = q; } return r; };
    const relax = (id, j, w) => { if (S[j] === run + 1) return; const e = this.ny[j] - this.ny[id], c = g[id] + w + Math.abs(e) * .5 + (e > .6 ? .8 : 0) + (danger ? danger(this.at(j)) : 0); if (S[j] !== run || c < g[j]) { g[j] = c; P[j] = id; S[j] = run; push(c + hh(j), j); } };
    while (F.length && cnt++ < cap) {
      const id = pop(); if (S[id] === run + 1) continue; S[id] = run + 1; const h = hh(id); if (h < bh) { bh = h; best = id; } if (id === b0) { best = id; break; }
      const E = [this.link(id, 0), this.link(id, 1), this.link(id, 2), this.link(id, 3)]; for (const j of E) if (j >= 0) relax(id, j, C);
      for (let x = 0; x < 2; x++) for (let z = 2; z < 4; z++) if (E[x] >= 0 && E[z] >= 0) { const j = this.link(E[x], z); if (j >= 0 && j === this.link(E[z], x) && Math.abs(this.ny[j] - this.ny[id]) < .9) relax(id, j, C * 1.414); }
    }
    if (best === a) return null; const out = []; for (let id = best; id >= 0; id = P[id]) { const q = this.at(id); out.push({ x: q.x, y: q.y, z: q.z, jump: P[id] >= 0 && q.y - this.ny[P[id]] > .6 && !this.stair(q) ? 1 : 0 }); } return out.reverse();
  }
  /* p への「流れ」：どこからでも近い方へたどれば着く（リングへ向かう時に使う。段差を飛びおりる一方通行も正しくあつかう） */
  field(p) {
    const n = this.nx, F = new Uint16Array(n * n * L3).fill(65535), s = this.nearId(p, 21); if (s < 0) return F; const Q = [s]; F[s] = 0;
    for (let h = 0; h < Q.length; h++) { const id = Q[h], c = id / L3 | 0, i = c / n | 0, k = c % n, d = F[id] + 1; for (let r = 0; r < 4; r++) { const I = i + (r === 0 ? 1 : r === 1 ? -1 : 0), K = k + (r === 2 ? 1 : r === 3 ? -1 : 0); if (I < 0 || K < 0 || I >= n || K >= n) continue; const o = (I * n + K) * L3; for (let l = 0; l < L3; l++) if (F[o + l] === 65535 && this.ny[o + l] === this.ny[o + l] && this.link(o + l, r ^ 1) === id) { F[o + l] = d; Q.push(o + l); } } }
    return F;
  }
  descend(F, from, len = 26) {
    let id = this.nearId(from); if (id < 0 || F[id] === 65535) return null; const out = [], add = (j, e) => { const q = this.at(j); out.push({ x: q.x, y: q.y, z: q.z, jump: e > .6 && !this.stair(q) ? 1 : 0 }); }; add(id, 0);
    while (len-- && F[id] > 0) { let b = -1, bd = F[id]; const s = Math.random() * 4 | 0; for (let q = 0; q < 4; q++) { const j = this.link(id, q + s & 3); if (j >= 0 && F[j] < bd) { bd = F[j]; b = j; } } if (b < 0) break; add(b, this.ny[b] - this.ny[id]); id = b; }
    return out;
  }
  stair(q) { return !!super.hit(q.x, q.y - .5, q.y - .3, q.z, .1) || this.ground(q.x, q.z) > q.y - .1; }
  walkable(a, b) {
    if (Math.abs(a.y - b.y) > 2) return false; const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / .5); if (L > 14) return false; let y = a.y;
    for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (super.hit(x, y + .5, y + 1.6, z, .4)) return false; const f = this.floorAt(x, y - .6, y + .6, z, .1, y + .55); if (!f || Math.abs(f[4] - y) > .55) return false; y = f[4]; }
    return Math.abs(y - b.y) < .5;
  }
}
