/* 運転の計算。画面とは関係なく動く（自動テストもこれを使う） */
import * as R from './route.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), K = 3.6;
export const MODES = {
  rapid: { n: '快速', stops: [1, 1, 1, 1], d: '全部の駅にとまる、基本の運転' },
  tokkai: { n: '通勤特快', stops: [1, 0, 0, 1], d: '豊田と日野を通過して、一気に走る' }
};
export const LV = {
  easy: { n: 'やさしい', tol: 3.0, sl: 14, door: 1, head: 240, d: 'とまる位置が広め。ブレーキの目安が出る' },
  norm: { n: 'ふつう', tol: 1.5, sl: 7, door: 1, head: 170, d: '時刻と乗りごこちも大事' },
  hard: { n: '本格', tol: .8, sl: 4, door: 0, head: 135, d: '前の電車が近い。目安なし、信号をよく見て' }
};
/* 信号：進む向きごと */
export function signals(dir) {
  const st = R.stations(dir), L = [];
  st.forEach((q, i) => { L.push({ p: q.p + 22, k: 'start', i }); if (i < st.length - 1) { const a = q.p + 22, b = st[i + 1].p - R.TLEN - 60, n = Math.max(1, Math.round((b - a) / 620)); for (let j = 1; j <= n; j++) L.push({ p: a + (b - a) * j / n, k: j === n ? 'home' : 'block', i: i + 1 }); } });
  L.sort((a, b) => a.p - b.p); L.forEach(s => s.s = R.p2s(s.p, dir)); return L;
}
export const ASP = { R: 0, Y: 45, YG: 75, G: 999 };
export class Sim {
  constructor(o) {
    Object.assign(this, { dir: 1, mode: 'rapid', lv: 'norm', from: 0, to: 3, auto: false, crew: false, prof: null }, o);
    this.L = LV[this.lv]; this.st = R.stations(this.dir); const M = MODES[this.mode].stops; this.stop = this.st.map((q, i) => i === this.from || i === this.to || !!(this.dir > 0 ? M[i] : M[3 - i]));
    this.sig = signals(this.dir); this.asp = this.sig.map(() => 'G');
    this.cur = this.from; this.p = this.st[this.from].p; this.v = 0; this.a = 0; this.f = 0; this.b = .7; this.n = -7; this.t = 0; this.door = 1; this.doorCmd = 1; this.phase = 'dwell'; this.dep = 24;
    this.log = []; this.ev = []; this.score = 0; this.sc = { stop: 0, time: 0, ride: 0, safe: 0, plus: 0 }; this.rideBad = 0; this.over = 0; this.pat = 0; this.eb = 0; this.last = 0; this.jerk = 0; this.back = false; this.done = false; this.late = 0; this.seen = {}; this.buz = 0; this.rideT = 0; this.maxV = 0;
    this.tt = null; if (this.prof !== 0) this.makeTable();
  }
  /* 自動運転で 1 回走らせて、時刻表と「前の電車」の動きを作る */
  makeTable() {
    const k = [this.dir, this.mode, this.from, this.to].join(); if (!CACHE[k]) { const q = new Sim({ dir: this.dir, mode: this.mode, from: this.from, to: this.to, lv: 'norm', auto: true, prof: 0 }), T = []; let i = 0; q.arr = []; q.depa = []; for (; i < 20000 && !q.done; i++) { q.step(.1); if (i % 5 === 0) T.push(q.p); } CACHE[k] = { T, arr: q.arr, depa: q.depa }; }
    const c = CACHE[k]; this.P = c.T; let add = 0; this.tt = this.st.map((q, i) => { if (i < this.from || i > this.to) return null; if (i === this.from) return { a: 0, d: 24 }; add += this.stop[i] ? 7 : 2; const a = Math.round((c.arr[i] + add) / 5) * 5, d = i === this.to ? a : this.stop[i] ? a + 30 : a; add += d - a - (c.depa[i] !== undefined ? c.depa[i] - c.arr[i] : 0); return { a, d }; });
  }
  leadP() { if (!this.P) return 1e9; const t = this.t + this.L.head, i = t / .5; const j = i | 0; if (j >= this.P.length - 1) return 1e9; let q = this.P[j] + (this.P[j + 1] - this.P[j]) * (i - j); return q; }
  say(k, d) { this.ev.push(Object.assign({ k }, d)); }
  add(c, v, why) { v = Math.round(v); if (!v) return; this.sc[c] += v; this.score += v; this.say('pt', { v, why }); }
  next() { for (let i = this.cur + (this.phase === 'run' ? 0 : 1); i < this.st.length; i++) if (this.stop[i]) return i; return this.to; }
  goal() { return this.phase === 'run' ? this.cur : this.next(); }
  /* 先の制限から、いま出してよい速さ(m/s)。why … 理由 */
  allow(br, marg) {
    let m = R.VMAX / K, why = 'line'; const s = R.p2s(this.p, this.dir);
    for (const l of R.LIM) { const a = this.dir > 0 ? R.s2p(l[0], 1) : R.s2p(l[1], -1), b = this.dir > 0 ? R.s2p(l[1], 1) : R.s2p(l[0], -1); if (this.p > b + R.TLEN || a - this.p > 1600) continue; const v = l[2] / K, g = Math.max(0, a - this.p), w = Math.sqrt(v * v + 2 * br * g); if (w < m) { m = w; why = 'lim'; } }
    for (let i = 0; i < this.sig.length; i++) { const q = this.sig[i]; const g = q.p - this.p; if (g < -.5 || g > 1600) continue; const A = this.asp[i]; if (A === 'G') continue; const v = ASP[A] / K, w = Math.sqrt(v * v + 2 * br * Math.max(0, g - (A === 'R' ? 12 : 0))); if (w < m) { m = w; why = A; } }
    if (this.hold && this.hold / K < m) { m = this.hold / K; why = 'Y'; }
    return { v: m + (marg || 0) / K, why };
  }
  limNow() { let m = R.VMAX; for (const l of R.LIM) { const a = this.dir > 0 ? R.s2p(l[0], 1) : R.s2p(l[1], -1), b = this.dir > 0 ? R.s2p(l[1], 1) : R.s2p(l[0], -1); if (this.p >= a && this.p - R.TLEN < b) m = Math.min(m, l[2]); } if (this.hold) m = Math.min(m, this.hold); return m; }
  /* 自動運転：いまのノッチを決める */
  autoN() {
    if (this.phase !== 'run') return this.door > 0 || this.phase === 'dwell' ? -6 : this.go() ? 4 : -6;
    const D = this.st[this.cur].p - this.p, v = this.v, A = this.allow(.62, -3), g = R.grade(R.p2s(this.p, this.dir)) * this.dir * 9.8; let n;
    const need = v * v / 2 / Math.max(.04, D - .1) - g;
    if (this.abk || (need > .66 && D < 900)) { this.abk = 1; n = -clamp(Math.round(need / .15), 1, 7); if (D < .12) n = -4; else if (v < .7 && D > .3) n = v < .35 ? 1 : 0; else if (v < 2 && n < -4) n = -4; if (need < .4 && D > 6) this.abk = 0; if (v < .2 && D < .35) n = -3; return n; }
    if (v > A.v + .6) return -clamp(Math.ceil((v - A.v) * 1.6), 2, 6); if (v > A.v) return -1; if (v > A.v - 1.2) return this.n > 0 ? 0 : this.n; return 5;
  }
  go() { return this.phase === 'ready' && this.door === 0 && this.asp[this.startSig()] !== 'R' && (!this.crew || this.buz); }
  startSig() { return this.sig.findIndex(q => q.k === 'start' && q.i === this.cur); }
  setN(n) { n = clamp(Math.round(n), -9, 5); if (this.auto) return; this.n = n; }
  doors(open) { if (open) { if (this.phase === 'arr' && this.v === 0 && !this.back) { this.doorCmd = 1; this.phase = 'dwell'; this.say('open'); } } else if (this.phase === 'dwell' && this.doorCmd && this.t >= this.dep - 8) { this.doorCmd = 0; this.say('close'); } }
  buzz() { if (this.phase === 'ready' && !this.buz) { this.buz = 1; this.say('buzz'); } }
  /* 指差確認：信号の手前で押すと加点 */
  point() { let r = null; for (let i = 0; i < this.sig.length; i++) { const g = this.sig[i].p - this.p; if (g > -2 && g < 380 && !this.seen[i]) { this.seen[i] = 1; r = this.asp[i]; this.add('plus', 5, '指差確認'); break; } } if (!r && this.phase === 'ready' && !this.seen['d' + this.cur]) { this.seen['d' + this.cur] = 1; r = 'door'; this.add('plus', 5, '指差確認'); } this.say('point', { r }); return r; }
  signalsStep() {
    const lp = this.leadP(); let bi = 99; if (lp < 1e8) for (let i = 0; i < this.sig.length; i++) if (lp - R.TLEN >= this.sig[i].p || (lp >= this.sig[i].p && lp - R.TLEN < this.sig[i].p)) bi = lp - R.TLEN < this.sig[i].p ? Math.min(bi, i) : i;
    const ss = this.startSig();
    for (let i = 0; i < this.sig.length; i++) { const g = bi - i; let a = 'G'; if (bi < 99 && this.sig[i].p > this.p - 5 && g >= 0) a = g === 0 ? 'R' : g === 1 ? 'Y' : g === 2 ? 'YG' : 'G'; if (this.sig[i].k === 'start') { const j = this.sig[i].i; if (j === this.to) a = 'R'; else if (this.stop[j] && (this.phase === 'run' && j === this.cur)) a = this.p > this.st[j].p - 700 ? 'R' : a; else if (i === ss && (this.phase === 'arr' || (this.phase === 'dwell' && this.t < this.dep - 14))) a = 'R'; } if (this.asp[i] !== a) { this.asp[i] = a; this.say('asp', { i, a }); } }
  }
  step(dt) {
    if (this.done) return; this.t += dt; if (this.fin && this.t > this.fin) { this.finish(); return; } const dir = this.dir, s = R.p2s(this.p, dir);
    if ((this.sT = (this.sT || 0) + dt) > .25 || !this.sT0) { this.sT0 = 1; this.sT = 0; this.signalsStep(); }
    if (this.auto) this.n = this.autoN();
    /* ドア */
    if (this.door !== this.doorCmd) { this.door = clamp(this.door + (this.doorCmd ? 1 : -1) * dt / 2.2, 0, 1); if (this.door === 0 && this.phase === 'dwell') { this.phase = 'ready'; this.buz = 0; if (this.depa) this.depa[this.cur] = this.t; this.say('ready'); } }
    if (this.phase === 'dwell' && !this.crew && this.doorCmd && this.t > this.dep - 5 && (this.auto || this.L.door || this.t > this.dep + 12)) this.doors(false);
    if (this.phase === 'ready' && this.crew && !this.buz && this.t > this.dep + 25) this.buzz();
    if (this.phase === 'arr' && !this.crew && this.t > this.arrT + (this.auto ? .8 : this.L.door ? 1.2 : 9)) this.doors(true);
    /* 保安装置：信号と制限速度をこえそうなら自動でブレーキ */
    let n = this.n; const al = this.allow(.95, 6); this.al = al;
    if (this.v > al.v + .05 && this.phase === 'run') { if (!this.pat) { this.pat = 1; this.say('pattern', { why: al.why }); if (!this.auto) this.add('safe', al.why === 'lim' || al.why === 'line' ? -8 : -15, '保安装置が作動'); } } else if (this.pat && this.v < al.v - 1.2) { this.pat = 0; this.say('patoff'); }
    if (this.pat) n = Math.min(n, -7); if (this.eb) n = -9;
    if (this.phase !== 'run' && !this.go()) { if (n > 0) { n = 0; if (!this.warnT || this.t - this.warnT > 3) { this.warnT = this.t; this.say('nogo', { why: this.phase === 'dwell' ? 'door' : this.phase === 'arr' ? 'door' : this.crew && !this.buz ? 'buz' : 'sig' }); } } }
    /* 力：ノッチ→力行/ブレーキ。少し遅れて効く */
    const v = this.v, pw = n > 0 ? .83 * [0, .28, .5, .7, .86, 1][n] * (v < 12.5 ? 1 : 12.5 / v * (v < 22 ? 1 : 22 / v)) * (n < 3 && v > n * 9 ? .25 : 1) : 0, bk = n < 0 ? (n === -9 ? 1.4 : -n * .15) : 0;
    this.f += (pw - this.f) * Math.min(1, dt / .55); this.b += (bk - this.b) * Math.min(1, dt / (bk > this.b ? .45 : .6));
    const g = R.grade(s) * dir * 9.8, res = v > .01 ? .012 + .00021 * v * v * .3 : 0; let a = this.f - g - res; if (v > 0) a -= this.b; else a = this.f > this.b + Math.max(0, g) + .01 ? a : 0; if (v === 0 && this.phase !== 'run' && !this.go()) a = 0;
    if (this.back) { this.v = 0; const T = this.st[this.cur].p; this.p -= Math.min(1.1 * dt, this.p - T); a = 0; if (this.p <= T + .02) { this.back = false; this.arrive(0, true); } }
    else { let nv = v + a * dt; if (nv <= 0) { if (v > 0) { const e = this.b; if (!this.auto && this.phase === 'run' && e > .52) { this.rideBad++; this.say('jolt'); this.add('ride', -Math.min(12, e * 9), 'とまる時にガクッ'); } this.kick = e; } nv = 0; } this.v = nv; this.p += (v + nv) / 2 * dt; if (this.phase === 'ready' && nv > .05 && this.go()) { this.phase = 'run'; this.leave(); } }
    this.a += (a - this.a) * Math.min(1, dt * 6); const jk = Math.abs(a - this.last) / dt; this.last = a; this.jerk += (Math.min(jk, 6) - this.jerk) * Math.min(1, dt * 3);
    if (this.phase === 'run') {
      this.maxV = Math.max(this.maxV, this.v); if (n === -9 && !this.auto && this.v > 3 && !this.ebp) { this.ebp = 1; this.add('ride', -15, '非常ブレーキ'); } if (this.v < 1) this.ebp = 0;
      this.rideT += dt; const lim = this.limNow(); if (this.v * K > lim + 1.5 && !this.auto) { this.over += dt; if (this.over > 1.5) { this.over = -4; this.add('safe', -5, '制限速度オーバー'); this.say('speed'); } } else this.over = Math.min(0, this.over + dt);
      const T = this.st[this.cur], D = T.p - this.p; this.D = D;
      if (!this.stop[this.cur]) { if (D < 0) { this.say('pass', { i: this.cur }); const e = this.t - this.tt?.[this.cur]?.a; if (this.tt && !this.auto) { this.late = e; this.add('time', Math.abs(e) < 10 ? 20 : Math.abs(e) < 25 ? 10 : 0, '通過時刻'); } if (this.arr) this.arr[this.cur] = this.t; this.cur++; this.p0 = this.p; } }
      else {
        if (this.v === 0 && this.b > .1) {
          const tol = this.L.tol; if (Math.abs(D) <= tol) this.arrive(-D);
          else if (D < 0 && D > -40) { if (!this.back) { this.back = true; this.say('over', { d: -D }); this.add('stop', -Math.min(25, 8 + -D), '行きすぎ'); } }
          else if (D > 0 && D < 30 && !this.short) { this.short = 1; this.say('short', { d: D }); }
        } else if (this.v > .5) this.short = 0;
        if (D < -45) { this.say('missed', { i: this.cur }); if (this.cur === this.to) { this.finish(true); return; } this.add('stop', -40, '駅を行きすぎた'); this.cur++; }
      }
    }
  }
  leave() { this.say('depart', { i: this.cur }); const e = this.tt ? this.t - this.tt[this.cur].d : 0; this.late = e; if (this.tt && !this.auto && this.cur !== this.from) this.add('time', Math.abs(e) < 8 ? 10 : 0, '定時に発車'); this.cur++; this.kick = 0; this.runT = this.t; this.rideBad = 0; this.p0 = this.p; }
  arrive(e, fix) {
    const i = this.cur; this.phase = 'arr'; this.arrT = this.t; this.v = 0; const c = Math.abs(e) * 100; const tl = this.tt ? this.t - this.tt[i].a : 0; this.late = tl; if (this.arr) this.arr[i] = this.t;
    const g = fix ? 'FIX' : c <= 15 ? 'PERFECT' : c <= 50 ? 'GREAT' : c <= 150 ? 'GOOD' : 'OK', w = { FIX: 0, PERFECT: 50, GREAT: 38, GOOD: 25, OK: 12 }[g];
    if (!this.auto) { this.add('stop', w, 'とまる位置'); const x = Math.abs(tl); this.add('time', x <= 5 ? 30 : x <= 12 ? 22 : x <= 25 ? 12 : x <= 45 ? 5 : 0, '到着時刻'); if (!this.rideBad) this.add('ride', 20, 'なめらかな運転'); this.add('safe', 10, '安全運転'); }
    const r = { i, e, tl, g, v: this.maxV * K }; this.log.push(r); this.maxV = 0; this.say('arrive', r); this.dep = Math.max(this.t + 18, this.tt ? this.tt[i].d : this.t + 24); if (i === this.to) this.fin = this.t + 5;
    if (i === this.to) { this.phase = 'arr'; }
  }
  tick(dt) { let k = Math.min(1, dt); while (k > 1e-6) { const d = Math.min(.05, k); this.step(d); k -= d; } }
  full() { const m = this.log.length || 1, st = this.stop.filter((x, i) => x && i > this.from && i <= this.to).length, ps = this.stop.filter((x, i) => !x && i > this.from && i < this.to).length; return st * 110 + ps * 20 + Math.max(0, st - 1) * 10 + 50; }
  finish(bad) { this.done = true; const r = Math.max(0, this.score) / this.full(), rk = bad ? 'D' : r >= .95 ? 'S' : r >= .8 ? 'A' : r >= .6 ? 'B' : r >= .35 ? 'C' : 'D'; this.res = { score: this.score, full: this.full(), rk, sc: this.sc, log: this.log, bad: !!bad }; this.say('end', this.res); }
  pack() { return { t: +this.t.toFixed(2), p: +this.p.toFixed(2), v: +this.v.toFixed(3), a: +this.a.toFixed(2), n: this.n, dr: +this.door.toFixed(2), dc: this.doorCmd, ph: this.phase, c: this.cur, dp: +this.dep.toFixed(1), lt: +this.late.toFixed(1), bz: this.buz, sc: this.score, as: this.asp.map(a => ({ G: 0, YG: 1, Y: 2, R: 3 })[a]).join(''), b: +this.b.toFixed(2), f: +this.f.toFixed(2), x: this.done ? 1 : 0 }; }
  unpack(o, soft) { const e = o.p - this.p; this.t = o.t; this.p = soft && Math.abs(e) < 12 ? this.p + e * .25 : o.p; this.v = o.v; this.a = o.a; this.n = o.n; this.door = o.dr; this.doorCmd = o.dc; this.phase = o.ph; this.cur = o.c; this.dep = o.dp; this.late = o.lt; this.buz = o.bz; this.score = o.sc; this.b = o.b; this.f = o.f; this.asp = [...o.as].map(c => ['G', 'YG', 'Y', 'R'][c]); }
  /* 引きつぎ・再開 */
}
const CACHE = {};
