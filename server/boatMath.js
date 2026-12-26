/* ボートレース「JISSEN 水上スタジアム」の舟券の計算。サーバーと画面の両方で同じものを使う（画面側は組み立てのときに取り込む） */
export const BTM = (() => {
  const TYPES = ['santan', 'sanfuku', 'nitan', 'nifuku', 'kaku', 'tan', 'fuku'];
  const NAME = { santan: '3連単', sanfuku: '3連複', nitan: '2連単', nifuku: '2連複', kaku: '拡連複', tan: '単勝', fuku: '複勝' };
  const NSEL = { santan: 3, sanfuku: 3, nitan: 2, nifuku: 2, kaku: 2, tan: 1, fuku: 1 };
  const ORDERED = { santan: true, nitan: true };
  const TAKE = .25;   /* 本物のボートレースと同じ控除率 */
  const VPOOL = { santan: 700000, sanfuku: 200000, nitan: 260000, nifuku: 120000, kaku: 100000, tan: 80000, fuku: 80000 };
  const P3 = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) if (a !== b && b !== c && a !== c) P3.push([a, b, c]);
  const key = (t, s) => { const q = s.map(v => v | 0); if (!ORDERED[t]) q.sort((a, b) => a - b); return q.join('-'); };
  const validSel = (t, s) => Array.isArray(s) && s.length === NSEL[t] && s.every(v => Number.isInteger(v) && v >= 1 && v <= 6) && new Set(s).size === s.length;
  /* 3 着までの並び 120 通りの確率 p から、券種ごとの確率 */
  function shares(p) {
    const S = {}; TYPES.forEach(t => S[t] = {}); const add = (t, k, v) => { S[t][k] = (S[t][k] || 0) + v; };
    P3.forEach(([a, b, c], i) => { const v = p[i]; add('santan', a + '-' + b + '-' + c, v); add('sanfuku', key('sanfuku', [a, b, c]), v); add('nitan', a + '-' + b, v); add('nifuku', key('nifuku', [a, b]), v); add('tan', '' + a, v); add('fuku', '' + a, v / 2); add('fuku', '' + b, v / 2); [[a, b], [a, c], [b, c]].forEach(q => add('kaku', key('kaku', q), v / 3)); });
    return S;
  }
  function pools(sh, real) { const P = {}; TYPES.forEach(t => { const r = (real && real[t]) || {}, tot = Object.values(r).reduce((a, b) => a + b, 0); P[t] = { total: VPOOL[t] + tot, on: k => VPOOL[t] * (sh[t][k] || 0) + (r[k] || 0) }; }); return P; }
  const fl = v => Math.max(1, Math.floor(v * 10 + 1e-9) / 10);
  const odds1 = (P, t, k) => { const on = P[t].on(k); return on > 0 ? fl((1 - TAKE) * P[t].total / on) : 0; };
  /* いくつか同時に当たる券種（複勝 2・拡連複 3） */
  function oddsN(P, t, ks) { const on = ks.map(k => P[t].on(k)), sum = on.reduce((a, b) => a + b, 0), pr = Math.max(0, (1 - TAKE) * P[t].total - sum); return on.map(o => o > 0 ? fl(1 + pr / ks.length / o) : 0); }
  function range(P, t, k) {
    let lo = 1e9, hi = 0; const s = k.split('-').map(Number);
    if (t === 'fuku') for (let j = 1; j <= 6; j++) { if (j === s[0]) continue; const v = oddsN(P, t, [k, '' + j])[0]; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    else for (let c = 1; c <= 6; c++) { if (s.includes(c)) continue; const v = oddsN(P, t, [k, key(t, [s[0], c]), key(t, [s[1], c])])[0]; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return [lo, hi];
  }
  /* 払戻。F（フライング）の艇を含む舟券は別に「返還」 */
  function payouts(P, o) {
    const [a, b, c] = o, R = {}, one = (t, k) => { R[t] = [[k, odds1(P, t, k)]]; };
    one('santan', a + '-' + b + '-' + c); one('sanfuku', key('sanfuku', [a, b, c])); one('nitan', a + '-' + b); one('nifuku', key('nifuku', [a, b])); one('tan', '' + a);
    const f = ['' + a, '' + b], fo = oddsN(P, 'fuku', f); R.fuku = f.map((k, i) => [k, fo[i]]); const w = [[a, b], [a, c], [b, c]].map(q => key('kaku', q)), wo = oddsN(P, 'kaku', w); R.kaku = w.map((k, i) => [k, wo[i]]);
    return R;
  }
  function expand(t, mode, A, B, C) {
    const n = NSEL[t], out = [], seen = new Set(), push = s => { if (new Set(s).size !== s.length) return; const k = key(t, s); if (seen.has(k)) return; seen.add(k); out.push(k.split('-').map(Number)); };
    if (n === 1) { (A || []).forEach(x => push([x])); return out; }
    if (mode === 'box') { for (const x of A) for (const y of A) if (n === 2) push([x, y]); else for (const z of A) push([x, y, z]); return out; }
    for (const x of A || []) for (const y of B || []) if (n === 2) push([x, y]); else for (const z of C || []) push([x, y, z]);
    return out;
  }
  /* ---- コースの形（右へ走って、左まわり）。lane は内側の線からの距離（m） ---- */
  const CO = { S: 75, R: 9, zN: -34, x0: -30, V: 21, laps: 3 };
  const TURN = Math.PI * CO.R, LAP = 4 * CO.S + 2 * TURN, A1 = CO.S - CO.x0, LEN = LAP * CO.laps;
  function at(s, lane) {
    const zc = CO.zN - CO.R, R = CO.R; if (s < 0) return [CO.x0 + s, CO.zN + lane, 1, 0];
    s = s % LAP; let th;
    if (s < A1) return [CO.x0 + s, CO.zN + lane, 1, 0]; s -= A1;
    if (s < TURN) { th = s / R; return [CO.S + (R + lane) * Math.sin(th), zc + (R + lane) * Math.cos(th), Math.cos(th), -Math.sin(th)]; } s -= TURN;
    if (s < 2 * CO.S) return [CO.S - s, zc - R - lane, -1, 0]; s -= 2 * CO.S;
    if (s < TURN) { th = s / R; return [-CO.S - (R + lane) * Math.sin(th), zc - (R + lane) * Math.cos(th), -Math.cos(th), Math.sin(th)]; } s -= TURN;
    return [-CO.S + s, CO.zN + lane, 1, 0];
  }
  /* スタート前：スロー（1〜3 コース）は 95m、ダッシュは 150m 手前から */
  const run = c => c < 3 ? { d: 95 + c * 4, r: 6 } : { d: 146 + c * 3, r: 6.4 };
  function before(c, t) { const q = run(c), T0 = q.d / CO.V + q.r / 2, u = t + T0; if (u <= 0) return -q.d; return -q.d + (u < q.r ? CO.V * u * u / (2 * q.r) : CO.V * (u - q.r / 2)); }
  return { TYPES, NAME, NSEL, ORDERED, TAKE, VPOOL, P3, key, validSel, shares, pools, odds1, oddsN, range, payouts, expand, CO, TURN, LAP, A1, LEN, at, before, run };
})();
