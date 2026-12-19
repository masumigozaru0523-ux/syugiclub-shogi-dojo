// Map colliders (axis-aligned boxes authored with the Blender meshes), rays and the bot nav graph.
export class World {
  constructor(d) {
    this.d = d; this.b = d.col; this.half = d.half; this.smokes = [];
    this.buildNav();
  }
  // does an upright box (centre x,z, half width r) between y0 and y1 touch anything? returns the collider
  hit(x, y0, y1, z, r) {
    for (const b of this.b) if (x + r > b[0] && x - r < b[3] && y1 > b[1] && y0 < b[4] && z + r > b[2] && z - r < b[5]) return b;
    return null;
  }
  /* 下に落ちるとき：重なっている箱のうち、いちばん高い床（ただし maxTop より上のものは段ではないので外す） */
  floorAt(x, y0, y1, z, r, maxTop = 1e9) {
    let best = null;
    for (const b of this.b) if (x + r > b[0] && x - r < b[3] && y1 > b[1] && y0 < b[4] && z + r > b[2] && z - r < b[5] && b[4] <= maxTop && (!best || b[4] > best[4])) best = b;
    return best || this.hit(x, y0, y1, z, r);
  }
  /* 上にぶつかるとき：いちばん低い天井 */
  ceilAt(x, y0, y1, z, r) {
    let best = null;
    for (const b of this.b) if (x + r > b[0] && x - r < b[3] && y1 > b[1] && y0 < b[4] && z + r > b[2] && z - r < b[5] && (!best || b[1] < best[1])) best = b;
    return best;
  }
  ray(o, d, max = 200) {           // -> {t, n} of the nearest solid, skipping the invisible outer bounds
    let best = max, n = null;
    for (const b of this.b) {
      if (!b[6]) continue;
      let t0 = 0, t1 = best, ax = -1, sg = 0, ok = true;
      for (let i = 0; i < 3; i++) {
        const oi = i === 0 ? o.x : i === 1 ? o.y : o.z, di = i === 0 ? d.x : i === 1 ? d.y : d.z;
        if (Math.abs(di) < 1e-9) { if (oi < b[i] || oi > b[i + 3]) { ok = false; break; } continue; }
        let a = (b[i] - oi) / di, c = (b[i + 3] - oi) / di, s = -1;
        if (a > c) { const q = a; a = c; c = q; s = 1; }
        if (a > t0) { t0 = a; ax = i; sg = s; }
        if (c < t1) t1 = c;
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && ax >= 0 && t0 < best) { best = t0; n = [0, 0, 0]; n[ax] = sg; }
    }
    return n ? { t: best, n } : null;
  }
  clear(a, b) {                    // line of sight between two points, smoke included
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1e-6, d = { x: dx / L, y: dy / L, z: dz / L };
    for (const s of this.smokes) {
      if (s.r < 1) continue;
      const t = Math.max(0, Math.min(L, (s.x - a.x) * d.x + (s.y - a.y) * d.y + (s.z - a.z) * d.z));
      if (Math.hypot(a.x + d.x * t - s.x, a.y + d.y * t - s.y, a.z + d.z * t - s.z) < s.r * .85) return false;
    }
    return !this.ray(a, d, L - .02);
  }
  buildNav() {
    const C = this.C = .75, [X, Z] = this.half, nx = this.nx = Math.floor(X * 2 / C), nz = this.nz = Math.floor(Z * 2 / C);
    this.nodes = []; this.cells = Array.from({ length: nx * nz }, () => []);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const x = -X + (i + .5) * C, z = -Z + (k + .5) * C, ys = [];
      for (const b of this.b) if (b[6] && x > b[0] && x < b[3] && z > b[2] && z < b[5] && Math.min(b[3] - b[0], b[5] - b[2]) > .38) ys.push(b[4]);
      for (const y of new Set(ys)) {
        if (y > 4.5 || this.hit(x, y + .62, y + 1.75, z, .33)) continue;
        if (this.hit(x, y + .02, y + .6, z, .05)) continue;
        const n = { id: this.nodes.length, x, y, z, i, k, e: [] };
        this.nodes.push(n); this.cells[i * nz + k].push(n);
      }
    }
    const at = (i, k) => i < 0 || k < 0 || i >= nx || k >= nz ? [] : this.cells[i * nz + k];
    for (const n of this.nodes) for (let di = -1; di < 2; di++) for (let dk = -1; dk < 2; dk++) {
      if (!di && !dk) continue;
      const D = Math.hypot(di, dk) * C;
      if (di && dk && (!at(n.i + di, n.k).some(m => Math.abs(m.y - n.y) < .65) || !at(n.i, n.k + dk).some(m => Math.abs(m.y - n.y) < .65))) continue; // no corner cutting
      for (const m of at(n.i + di, n.k + dk)) {
        const dy = m.y - n.y;
        if (Math.abs(dy) <= .62) n.e.push([m.id, D + Math.abs(dy), 0]);
        else if (dy > 0 && dy <= 1.2 && !(di && dk)) n.e.push([m.id, D + 2.5, 1]);          // jump up
        else if (dy < 0 && dy > -4.2 && !(di && dk) && !this.hit((n.x + m.x) / 2, n.y + .62, n.y + 1.7, (n.z + m.z) / 2, .3)) n.e.push([m.id, D + 1.2, 2]);
      }
    }
    // keep the component reachable from the spawn
    const s = this.near({ x: this.d.spawnA[0][0], y: 0, z: this.d.spawnA[0][2] }), seen = new Set([s.id]), st = [s];
    while (st.length) for (const [j] of st.pop().e) if (!seen.has(j)) { seen.add(j); st.push(this.nodes[j]); }
    this.reach = this.nodes.filter(n => seen.has(n.id)); this.ok = seen;
  }
  near(p) {
    let best = null, bd = 1e9;
    const ci = Math.floor((p.x + this.half[0]) / this.C), ck = Math.floor((p.z + this.half[1]) / this.C);
    for (let r = 2; r < 60 && !best; r += 4) for (let i = ci - r; i <= ci + r; i++) for (let k = ck - r; k <= ck + r; k++) {
      if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) continue;
      for (const n of this.cells[i * this.nz + k]) {
        if (this.ok && !this.ok.has(n.id)) continue;
        const d = (n.x - p.x) ** 2 + (n.z - p.z) ** 2 + ((n.y - p.y) * 2) ** 2; if (d < bd) { bd = d; best = n; }
      }
    }
    return best;
  }
  path(from, to, danger) {         // A*; optional danger(node) adds cost so bots can flank
    const a = this.near(from), b = this.near(to); if (!a || !b) return null;
    const N = this.nodes, g = new Map([[a.id, 0]]), prev = new Map(), closed = new Set();
    const h = n => Math.hypot(n.x - b.x, n.z - b.z) + Math.abs(n.y - b.y) * .5 * 0;
    const heap = [[h(a), a.id]];
    const push = v => { let i = heap.push(v) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    while (heap.length) {
      const id = pop()[1]; if (closed.has(id)) continue; closed.add(id);
      if (id === b.id) { const out = []; let c = id, l = 0; while (c !== undefined) { const q = prev.get(c); out.push({ x: N[c].x, y: N[c].y, z: N[c].z, jump: q ? q[1] : 0 }); c = q ? q[0] : undefined; l++; } return out.reverse(); }
      for (const [j, w, t] of N[id].e) {
        if (closed.has(j)) continue;
        const c = g.get(id) + w + (danger ? danger(N[j]) : 0);
        if (c < (g.get(j) ?? 1e9)) { g.set(j, c); prev.set(j, [id, t]); push([c + h(N[j]), j]); }
      }
    }
    return null;
  }
  walkable(a, b) {                 // can a bot go straight from a to b on the same level?
    if (Math.abs(a.y - b.y) > .15) return false;
    const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / .3);
    for (let i = 1; i <= n; i++) {
      const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
      if (this.hit(x, a.y + .1, a.y + 1.7, z, .4) || !this.hit(x, a.y - .3, a.y, z, .1)) return false;
    }
    return true;
  }
}
