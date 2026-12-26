/* tools: work/boat/mkstage.py で作成。タワーの水上スタジアムと同じ会場・艇の部品 */
(function () {
  const MT_JP = '"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN",sans-serif', ART = {}, place = () => {}, box = () => {};
  function artCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  const T2 = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }, cachedT = (k, mk) => ART[k] || (ART[k] = T2(mk()));
  function MB() {
    const P = [], N = [], U = [], C = [];
    const v = (p, n, u, c) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); U.push(u[0], u[1]); C.push(c, c, c); };
    const M = {
      quad(a, b, c, d, n, uv, k) { const q = [a, b, c, d], u = uv || [[0, 0], [1, 0], [1, 1], [0, 1]], e = i => k ? k[i] : 1; const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cr = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], m = Array.isArray(n[0]) ? n : [n, n, n, n], f = cr[0] * m[0][0] + cr[1] * m[0][1] + cr[2] * m[0][2] >= 0; (f ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).forEach(i => v(q[i], m[i], u[i], e(i))); return M; },
      box(cx, cy, cz, w, h, d, k) { const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2, e = [k || 1, k || 1, k || 1, k || 1];
        M.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], e); M.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], e);
        M.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], e); M.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], e);
        M.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], e); M.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], e); return M; },
      /* 断面 prof=[[内へ出る量, 高さ]…] を四角い部屋の内側（inn=1）か柱の外側（inn=-1）にぐるりと回す。角は留め継ぎ */
      loop(prof, cx, cz, hx, hz, inn, skip) {
        const nn = nrm(prof); let L = 0;
        for (let i = 0; i < prof.length - 1; i++) {
          const a = prof[i], b = prof[i + 1], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s < 1e-6) continue;
          [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz], k) => {
            if (skip && skip.includes(k)) return; const pt = (o, y, e) => { const X = hx - o * inn, Z = hz - o * inn; return dx ? [cx + dx * X, y, cz + e * Z] : [cx + e * X, y, cz + dz * Z]; }, nm = q => [-dx * inn * q[0], q[1], -dz * inn * q[0]], ln = dx ? hz : hx;
            M.quad(pt(a[0], a[1], -1), pt(a[0], a[1], 1), pt(b[0], b[1], 1), pt(b[0], b[1], -1), [nm(nn[i][1]), nm(nn[i][1]), nm(nn[i + 1][0]), nm(nn[i + 1][0])], [[-ln, L], [ln, L], [ln, L + s], [-ln, L + s]]);
          }); L += s;
        } return M;
      },
      /* 壁の上の四角い額縁：W＝壁（原点・横・内向き）、prof=[[ふちから内へ, 手前へ]…]、fill なら中の板も張る */
      frame(W, u0, y0, w, h, prof, fill, k) {
        const at = (u, y, o) => [W.o[0] + W.u[0] * u + W.n[0] * o, y, W.o[2] + W.u[2] * u + W.n[2] * o], nn = nrm(prof.map(p => [p[1], p[0]]));
        for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([du, dv]) => {
          const p = (q, e) => { const X = w / 2 - q[0], Y = h / 2 - q[0]; return du ? at(u0 + du * X, y0 + e * Y, q[1]) : at(u0 + e * X, y0 + dv * Y, q[1]); }, nm = q => { const r = -q[1], o = q[0]; return [W.n[0] * o + W.u[0] * du * r, dv * r, W.n[2] * o + W.u[2] * du * r]; };
          const A = nm(nn[i][1]), B = nm(nn[i + 1][0]), l = du ? h / 2 : w / 2; M.quad(p(a, -1), p(a, 1), p(b, 1), p(b, -1), [A, A, B, B], [[-l, a[0]], [l, a[0]], [l, b[0]], [-l, b[0]]]); }); }
        if (fill) { const q = prof[prof.length - 1], X = w / 2 - q[0], Y = h / 2 - q[0]; M.quad(at(u0 - X, y0 - Y, q[1]), at(u0 + X, y0 - Y, q[1]), at(u0 + X, y0 + Y, q[1]), at(u0 - X, y0 + Y, q[1]), W.n, [[u0 - X, y0 - Y], [u0 + X, y0 - Y], [u0 + X, y0 + Y], [u0 - X, y0 + Y]], k); } return M;
      },
      lathe(prof, x, y, z, n) { const nn = nrm(prof); for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < n; k++) { const a0 = k / n * 6.28319, a1 = (k + 1) / n * 6.28319, p = (q, a) => [x + Math.cos(a) * q[0], y + q[1], z + Math.sin(a) * q[0]], m = (q, a) => [-q[0] * Math.cos(a), -q[1], -q[0] * Math.sin(a)]; M.quad(p(prof[i], a0), p(prof[i], a1), p(prof[i + 1], a1), p(prof[i + 1], a0), [m(nn[i][1], a0), m(nn[i][1], a1), m(nn[i + 1][0], a1), m(nn[i + 1][0], a0)]); } return M; },
      mesh(T, mat, g, opt) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (mat.vertexColors) b.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(b, mat); m.receiveShadow = true; m.castShadow = !!(opt && opt.cast); m.userData.shell = 1; g.add(m); return m; }
    };
    /* 断面の点ごとの向き（なだらかな所はつなげ、角は分ける） */
    function nrm(p) { const s = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i + 1][0] - p[i][0], b = p[i + 1][1] - p[i][1], l = Math.hypot(a, b) || 1; s.push([b / l, -a / l]); } return p.map((_, i) => { const a = s[i - 1] || s[i], b = s[i] || s[i - 1]; if (a[0] * b[0] + a[1] * b[1] < .55) return [a, b]; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1, n = [x / l, y / l]; return [n, n]; }); }
    return M;
  }

  const rmStd = (T, o) => { const m = new T.MeshStandardMaterial(o); m.userData.cm = 1; m.userData.envSet = 1; if (m.color && !o.map) m.color.convertSRGBToLinear(); else if (o.color != null) m.color.convertSRGBToLinear(); m.envMapIntensity = o.metalness > .5 ? 1.1 : .5; return m; };
  const rmTex = (T, id, w, h, draw) => cachedT('rm_' + id, () => { const k = window.YG_LOW ? .5 : 1; return artCanvas(w * k, h * k, x => { x.scale(k, k); draw(x, w, h, seedR(id)); }); });
  const seedR = id => { let s = 7; for (const c of id) s = (s * 31 + c.charCodeAt(0)) % 2147483647; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; };
  const rmRep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 8; return t; };
  function rmPlank(x, X, Y, w, h, hue, sat, lum, R, vert) { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = `hsl(${hue + (R() - .5) * 5},${sat}%,${lum + (R() - .5) * 9}%)`; x.fillRect(X, Y, w, h); const L = vert ? h : w, B = vert ? w : h, ph = R() * 9, c = R() * B; for (let i = 0; i < B / 1.7; i++) { const b0 = i * 1.7 + R(), k = Math.exp(-Math.abs(b0 - c) / (B * .3)); x.strokeStyle = `hsla(${hue - 6},${sat}%,${lum * .5}%,${.10 + R() * .26})`; x.lineWidth = .5 + R() * .9; x.beginPath(); for (let j = 0; j <= 12; j++) { const l = j / 12 * L, b = b0 + Math.sin(l * .012 + ph) * 2.4 + k * Math.sin(l / L * 3.14) * (b0 - c) * .35; vert ? x.lineTo(X + b, Y + l) : x.lineTo(X + l, Y + b); } x.stroke(); } x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 1.6; x.strokeRect(X + .5, Y + .5, w - 1, h - 1); x.strokeStyle = 'rgba(255,240,210,.16)'; x.lineWidth = 1; x.strokeRect(X + 2, Y + 2, w - 4, h - 4); x.restore(); }
  const mtBasic = (T, o) => { const m = new T.MeshBasicMaterial(Object.assign({ toneMapped: false }, o)); m.userData.cm = 1; return m; };
  const mtPanel = (T, par, tex, w, h, x, y, z, ry, k) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), mtBasic(T, { map: tex, color: new T.Color(k || .92, k || .92, k || .92) })); p.position.set(x, y, z); p.rotation.y = ry || 0; par.add(p); return p; };
  const mtText = (x, t, X, Y, size, col, al, w, fam) => { x.font = `${w || 900} ${size}px ${fam || MT_JP}`; x.textAlign = al || 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(t, X, Y); };
  const mtMark = (x, cx, cy, r, bg, fg) => { x.fillStyle = bg; x.beginPath(); [[0, -1.05], [.72, -.72], [.92, .95], [-.92, .95], [-.72, -.72]].forEach(p => x.lineTo(cx + p[0] * r, cy + p[1] * r)); x.closePath(); x.fill(); mtText(x, 'J', cx, cy + r * .16, r * 1.3, fg, 'center', 900, '"Arial Black",Arial'); };
  const mtName = (T, id, nm, en, prev, next) => rmTex(T, 'stn_' + id, 1024, 384, (x, w, h) => { x.fillStyle = '#f6f4ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#0f6a78'; x.fillRect(0, h * .72, w, h * .14); x.fillStyle = '#d8a63c'; x.fillRect(0, h * .86, w, 8); mtMark(x, 96, 132, 58, '#0f6a78', '#fff'); mtText(x, nm, w / 2 + 40, 108, nm.length > 6 ? 104 : 120, '#14181c'); mtText(x, en, w / 2 + 40, 208, 44, '#3a4248', 'center', 700); mtText(x, prev, 40, h * .79, 34, '#fff', 'left', 800); mtText(x, next, w - 40, h * .79, 34, '#fff', 'right', 800); mtText(x, 'JISSEN LINE', w / 2, h * .94, 26, '#8a7a50', 'center', 700); });
/* ボートレース「JISSEN 水上スタジアム」の舟券の計算。サーバーと画面の両方で同じものを使う（画面側は組み立てのときに取り込む） */
const BTM = (() => {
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

  /* ======================================================================
     競馬「JISSEN TURF」：コース・馬の動き・場内の画面
     コース：芝（外）とダート（内）の楕円。ホームストレッチは手前（スタンド側）で、馬は左から右へ走る（左回り）。
     サーバーが送る「走った距離 d（0..L）と内ラチからの距離 lane」を、コースの上の位置に直して馬を置く。
     ====================================================================== */
  const KBC = { xf: 15, S: 35, zc: -36, ratio: 1.44, stand: 11, turf: { zN: -12, R: 24, W: 12 }, dirt: { zN: -22, R: 14, W: 9 }, pad: { x: 52, z: 5.2, rx: 7, rz: 4.2 } };
  const KB_WAKU = [0xf4f4f4, 0x1a1a1a, 0xd8201c, 0x1c4ad8, 0xf2d01c, 0x1c9a3a, 0xf08a1c, 0xf27fb0];
  const KB_WAKU_T = ['#222', '#fff', '#fff', '#fff', '#222', '#fff', '#fff', '#222'];
  const KB_COAT = [['鹿毛', 0x7a3f1c, 0x141010, 0x141010], ['黒鹿毛', 0x4a2814, 0x100c0c, 0x100c0c], ['青鹿毛', 0x2a1a12, 0x0c0a0a, 0x0c0a0a], ['青毛', 0x151316, 0x0c0b0d, 0x0c0b0d],
    ['栗毛', 0xa8541e, 0x8a4418, 0xb8743a], ['栃栗毛', 0x6e2c12, 0x5a2410, 0x8a4a2a], ['芦毛', 0xa2a4aa, 0x5a5c62, 0xcdced2], ['白毛', 0xefefea, 0xe6e6e0, 0xf6f6f2]];
  const KB_SILK = [0xd8201c, 0x1c4ad8, 0xf2d01c, 0x1c9a3a, 0xf4f4f4, 0x1a1a1a, 0x7a2ab8, 0xf08a1c, 0xf27fb0, 0x14205a, 0x48b4f0, 0x7a1424];
  const KB_STYLE = ['逃げ', '先行', '差し', '追込'];
  function kbPath(c) {
    const R = c.R, zN = c.zN, zc = zN - R, xf = KBC.xf, S = KBC.S, a1 = S - xf, a2 = Math.PI * R, a3 = 2 * S, a4 = Math.PI * R, a5 = xf + S, lap = a1 + a2 + a3 + a4 + a5;
    function at(s, lane) {
      s = ((s % lap) + lap) % lap; let x, z, hx, hz, nx, nz;
      if (s < a1) { x = xf + s; z = zN; hx = 1; hz = 0; nx = 0; nz = 1; }
      else if ((s -= a1) < a2) { const th = s / R; x = S + R * Math.sin(th); z = zc + R * Math.cos(th); hx = Math.cos(th); hz = -Math.sin(th); nx = Math.sin(th); nz = Math.cos(th); }
      else if ((s -= a2) < a3) { x = S - s; z = zc - R; hx = -1; hz = 0; nx = 0; nz = -1; }
      else if ((s -= a3) < a4) { const th = s / R; x = -S - R * Math.sin(th); z = zc - R * Math.cos(th); hx = -Math.cos(th); hz = Math.sin(th); nx = -Math.sin(th); nz = -Math.cos(th); }
      else { s -= a4; x = -S + s; z = zN; hx = 1; hz = 0; nx = 0; nz = 1; }
      return [x + nx * lane, z + nz * lane, hx, hz];
    }
    return { lap, at, c, len: lap * KBC.ratio };
  }
  const KBP = { turf: kbPath(KBC.turf), dirt: kbPath(KBC.dirt) };
  const kbCourseOf = card => (card && card.surf ? KBP.dirt : KBP.turf);

  /* ======================================================================
     競馬場を細かく見せる道具：材質（色をリニアに直す）・地面のむら・草の株・木・花・水・街・空・銅像
     すべて計算で作る（画像の読み込みなし）。YG_LOW（軽い設定）のときは数を減らす
     ====================================================================== */
  const KBTC = { value: 0 };  /* 中継のとき、カメラのすぐ前の木を消す距離（m）。0 なら消さない */
  const KBT = { value: 0 };   /* 風・水面・雲の時刻（秒） */
  const kbLin = c => new THREE.Color(c).convertSRGBToLinear();
  function kbMt(T, o, K) { const q = Object.assign({}, o); if (q.color != null) q.color = kbLin(q.color); if (q.emissive != null) q.emissive = kbLin(q.emissive); const m = new (K || T.MeshStandardMaterial)(q); m.userData.cm = m.userData.lin = m.userData.envSet = 1; m.envMapIntensity = q.envMapIntensity || .45; return m; }
  const KB_NZ = `float kh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float kn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(kh(i), kh(i + vec3(1,0,0)), f.x), mix(kh(i + vec3(0,1,0)), kh(i + vec3(1,1,0)), f.x), f.y), mix(mix(kh(i + vec3(0,0,1)), kh(i + vec3(1,0,1)), f.x), mix(kh(i + vec3(0,1,1)), kh(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float kf(vec3 p){ return kn(p) * .5 + kn(p * 2.03 + 7.) * .25 + kn(p * 4.1 + 3.) * .15 + kn(p * 8.2) * .1; }\n`;
  /* 材質に計算の模様を足す。kind：ground 地面のむら／coat 馬の毛／hair たてがみ／silk 布のしわ */
  function kbFx(m, kind) {
    m.userData.cm = m.userData.lin = m.userData.envSet = 1;
    m.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 vKo; varying vec3 vKw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKo = position; vKw = (modelMatrix * vec4(position, 1.)).xyz;');
      let col = '', bmp = '';
      if (kind === 'ground') col = 'float g1 = kf(vec3(vKw.xz * .07, 1.)), g2 = kf(vec3(vKw.xz * .55, 4.)), g3 = kn(vec3(vKw.xz * 7., 2.)); diffuseColor.rgb *= .58 + .50 * g1 + .26 * g2 + .16 * g3; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 1.05, .62), smoothstep(.52, .78, g1) * .5);';
      if (kind === 'coat') { col = 'float c1 = kf(vKo * vec3(5., 5., 5.)), c2 = kn(vKo * vec3(260., 60., 90.)), c3 = kn(vKo * vec3(130., 34., 50.) + 5.); diffuseColor.rgb *= .70 + .34 * c1 + .16 * c2 + .16 * c3; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.12, .92), smoothstep(.5, .8, c1) * .35);'; bmp = '(kn(vKo * vec3(240., 50., 80.)) * .0016 + kn(vKo * vec3(110., 30., 42.)) * .0022 + kn(vKo * vec3(16., 9., 12.)) * .012 + kn(vKo * vec3(34., 7., 30.)) * .0035)'; }
      if (kind === 'hair') { col = 'float c1 = kn(vKo * vec3(90., 14., 90.)); diffuseColor.rgb *= .45 + .95 * c1;'; bmp = '(kn(vKo * vec3(110., 12., 110.)) * .010)'; }
      if (kind === 'silk') { col = 'float w1 = sin(vKo.x * 1500.) * sin(vKo.y * 1500.); diffuseColor.rgb *= .90 + .05 * w1 + .14 * kn(vKo * 14.);'; bmp = '(kn(vKo * vec3(20., 34., 16.)) * .014 + kn(vKo * vec3(46., 60., 30.)) * .005)'; }
      s.fragmentShader = 'varying vec3 vKo; varying vec3 vKw;\n' + KB_NZ + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{' + col + '}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (bmp ? '{ float hb = ' + bmp + '; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(hb), hy = dFdy(hb); vec3 kr1 = cross(dpy, normal), kr2 = cross(normal, dpx); float dt = dot(dpx, kr1); vec3 gr = sign(dt) * (hx * kr1 + hy * kr2); float fw = length(dpx) + length(dpy); float kk = clamp(1.6 - fw * 90., 0., 1.); normal = normalize(mix(normal, normalize(abs(dt) * normal - gr), kk)); }' : ''));
    };
    m.customProgramCacheKey = () => 'kbfx-' + kind; m.needsUpdate = true; return m;
  }
  /* 葉や草：裏から見ても、表と同じ向きの法線で明るくする */
  const kbFlat = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  /* 風でゆれる材質（頂点の色つき・しならせる量は高さで） */
  function kbSway(m, amt, key) { m.onBeforeCompile = s => { s.uniforms.uKt = KBT; s.uniforms.uKn = KBTC; s.vertexShader = 'uniform float uKt, uKn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 wp = position;\n#ifdef USE_INSTANCING\nwp = (instanceMatrix * vec4(position, 1.)).xyz;\n#endif\n float a = ${amt.toFixed(4)} * position.y; transformed.x += a * (sin(uKt * 1.7 + wp.x * .7 + wp.z * .5) + .5 * sin(uKt * 4.3 + wp.x * 3.1)); transformed.z += a * .6 * cos(uKt * 1.3 + wp.z * .9);${key === 'tree' ? '\n#ifdef USE_INSTANCING\nif (distance(cameraPosition.xz, instanceMatrix[3].xz) < uKn) transformed = vec3(0.);\n#endif\n' : ''} }`); kbFlat(s); }; m.customProgramCacheKey = () => 'kbsway-' + key; return m; }
  /* 三角形をためて 1 つの形にする（位置・法線・色） */
  function kbGeo(T) {
    const P = [], N = [], C = [], c = new T.Color();
    const o = { tri(a, b, d, n, ca, cb, cd) { [a, b, d].forEach(v => P.push(v[0], v[1], v[2])); (Array.isArray(n[0]) ? n : [n, n, n]).forEach(v => N.push(v[0], v[1], v[2])); [ca, cb || ca, cd || cb || ca].forEach(h => { const q = typeof h === 'number' ? kbLin(h) : h; C.push(q.r, q.g, q.b); }); },
      quad(a, b, d, e, n, ca, cd) { cd = cd || ca; o.tri(a, b, d, n, ca, ca, cd); o.tri(a, d, e, n, ca, cd, cd); },
      /* 先が細くなる曲がった管 */
      limb(pts, rs, n, col, col2) { for (let i = 0; i < pts.length - 1; i++) { const A = new T.Vector3(...pts[i]), B = new T.Vector3(...pts[i + 1]), d = B.clone().sub(A).normalize(), u = new T.Vector3(.31, .2, .93).cross(d).normalize(), v = d.clone().cross(u); for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, q = (O, r, t) => { const w = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)); return [[O.x + w.x * r, O.y + w.y * r, O.z + w.z * r], [w.x, w.y, w.z]]; }; const p1 = q(A, rs[i], a), p2 = q(A, rs[i], b), p3 = q(B, rs[i + 1], b), p4 = q(B, rs[i + 1], a), cc = k % 2 ? col : col2 || col; o.tri(p1[0], p2[0], p3[0], [p1[1], p2[1], p3[1]], cc); o.tri(p1[0], p3[0], p4[0], [p1[1], p3[1], p4[1]], cc); } } },
      blob(cx, cy, cz, rx, ry, rz, col, col2) { const g = new T.IcosahedronGeometry(1, 1), p = (g.index ? g.toNonIndexed() : g).attributes.position; for (let i = 0; i < p.count; i += 3) { const V = [0, 1, 2].map(k => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]); o.tri(...V.map(v => [cx + v[0] * rx, cy + v[1] * ry, cz + v[2] * rz]), V, col, col, col2 || col); } },
      make() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; } };
    return o;
  }
  const kbRnd = sd => () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  /* 葉の 1 枚：根元から先へ、まん中で折れたひし形（2 枚の三角） */
  function kbLeaf(G, T, p, nn, up, L, W, col, col2) { const s = new T.Vector3().crossVectors(up, nn).normalize(); if (!isFinite(s.x) || s.lengthSq() < .1) s.set(1, 0, 0); const n = [nn.x, nn.y + .35, nn.z], a = [p.x - up.x * L * .5, p.y - up.y * L * .5, p.z - up.z * L * .5], b = [p.x + s.x * W - nn.x * W * .3, p.y + s.y * W - nn.y * W * .3, p.z + s.z * W - nn.z * W * .3], c = [p.x + up.x * L * .5, p.y + up.y * L * .5, p.z + up.z * L * .5], d = [p.x - s.x * W - nn.x * W * .3, p.y - s.y * W - nn.y * W * .3, p.z - s.z * W - nn.z * W * .3]; G.tri(a, b, c, n, col, col, col2); G.tri(a, c, d, n, col, col2, col); }
  /* 木：根張り → 幹 → 枝 → 葉のかたまり（1 枚ずつの葉） */
  function kbTreeGeo(T, seed, tall) {
    const G = kbGeo(T), R = kbRnd(seed * 977 + 31), H = tall ? 3.0 : 2.1, bark = 0x5a4230, bark2 = 0x46331f, X = (R() - .5) * .3, Z = (R() - .5) * .3;
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + R(); G.limb([[Math.cos(a) * .42, -.02, Math.sin(a) * .42], [Math.cos(a) * .17, .12, Math.sin(a) * .17], [0, .5, 0]], [.02, .07, .10], 5, bark, bark2); }
    G.limb([[0, 0, 0], [X * .3, H * .35, Z * .3], [X, H * .75, Z], [X * 1.2, H * 1.25, Z * 1.2]], [.21, .165, .135, .07], 9, bark, bark2);
    const cl = [], n = tall ? 9 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4 + R() * .5, k = i / (n - 1), r = (tall ? .95 : 1.25) * (1 - k * .62) + R() * .2, y = H * .92 + k * (tall ? 2.5 : 1.75) + R() * .2, q = (tall ? .74 : .84) * (1.08 - k * .28) + R() * .12, c = [X + Math.cos(a) * r, y, Z + Math.sin(a) * r, q]; cl.push(c); G.limb([[X * .9, H * (.6 + k * .35), Z * .9], [X + Math.cos(a) * r * .5, H * (.75 + k * .4) + .15, Z + Math.sin(a) * r * .5], [c[0], c[1] - .05, c[2]]], [.075, .05, .02], 5, bark, bark2); }
    cl.push([X, H + (tall ? 2.5 : 1.75), Z, .66]); const p = new T.Vector3(), nn = new T.Vector3(), up = new T.Vector3(), c1 = new T.Color(), c2 = new T.Color();
    cl.forEach(([x, y, z, r]) => { G.blob(x, y, z, r * .78, r * .62, r * .78, 0x10260e, 0x18340f); const m = 150; for (let i = 0; i < m; i++) { const v = 1 - 2 * (i + .5) / m, a = i * 2.39996 + R() * .6, q = Math.sqrt(1 - v * v); if (v < -.75) continue; nn.set(Math.cos(a) * q, v, Math.sin(a) * q); const k = .80 + R() * .30; p.set(x + nn.x * r * k, y + nn.y * r * .78 * k, z + nn.z * r * k); up.set(nn.x + (R() - .5) * 1.4, nn.y * .4 - .15 + (R() - .5) * .9, nn.z + (R() - .5) * 1.4).normalize(); const l = .10 + .20 * (v * .5 + .5) + R() * .07; c1.setHSL(.245 + R() * .06, .52 + R() * .2, l * .62).convertSRGBToLinear(); c2.setHSL(.235 + R() * .05, .55 + R() * .2, l * 1.12).convertSRGBToLinear(); kbLeaf(G, T, p, nn, up, .26 + R() * .12, .070 + R() * .03, c1, c2); } });
    return G.make();
  }
  /* 生け垣：刈り込んだ角の丸い箱（長さ 2.9m）に葉をびっしり */
  function kbHedgeGeo(T) {
    const G = kbGeo(T), R = kbRnd(4711), p = new T.Vector3(), nn = new T.Vector3(), up = new T.Vector3(), c1 = new T.Color(), c2 = new T.Color(); const g = new T.BoxGeometry(2.98, .82, .70), q = g.toNonIndexed().attributes.position; for (let i = 0; i < q.count; i += 3) { const V = [0, 1, 2].map(k => [q.getX(i + k), q.getY(i + k) + .46, q.getZ(i + k)]); G.tri(...V, [0, 1, 0], 0x0e220c); }
    for (let i = 0; i < 760; i++) { const f = R(); if (f < .36) { nn.set(0, 1, 0); p.set((R() - .5) * 3.1, .90 + R() * .05, (R() - .5) * .80); } else if (f < .95) { const s = R() < .5 ? 1 : -1; nn.set(0, .1, s); p.set((R() - .5) * 3.1, .06 + R() * .86, s * (.36 + R() * .06)); } else { const s = R() < .5 ? 1 : -1; nn.set(s, .1, 0); p.set(s * (1.50 + R() * .05), .06 + R() * .86, (R() - .5) * .8); } up.set(nn.x * .3 + (R() - .5), .5 + R() * .4, nn.z * .3 + (R() - .5)).normalize(); const l = .09 + .13 * p.y + R() * .08; c1.setHSL(.27 + R() * .05, .5, l * .7).convertSRGBToLinear(); c2.setHSL(.25 + R() * .05, .55, l * 1.25).convertSRGBToLinear(); kbLeaf(G, T, p, nn, up, .13 + R() * .05, .036, c1, c2); }
    return G.make();
  }
  function kbTuftGeo(T, n, h, cols) { const G = kbGeo(T), R = kbRnd(77 + n); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() * .05, x = Math.cos(a) * r, z = Math.sin(a) * r, H = h * (.6 + R() * .6), b = R() * 6.28, w = .008 + R() * .005, lx = Math.cos(b) * H * .45, lz = Math.sin(b) * H * .45, sx = -Math.sin(b) * w, sz = Math.cos(b) * w; G.quad([x - sx, 0, z - sz], [x + sx, 0, z + sz], [x + sx * .7 + lx * .35, H * .6, z + sz * .7 + lz * .35], [x - sx * .7 + lx * .35, H * .6, z - sz * .7 + lz * .35], [0, 1, 0], cols[0], cols[1]); G.tri([x - sx * .7 + lx * .35, H * .6, z - sz * .7 + lz * .35], [x + sx * .7 + lx * .35, H * .6, z + sz * .7 + lz * .35], [x + lx, H, z + lz], [0, 1, 0], cols[1], cols[1], cols[2]); } return G.make(); }
  function kbFlowerGeo(T) { const G = kbGeo(T), W = { r: 1, g: 1, b: 1 }, W2 = { r: .72, g: .72, b: .72 }; G.limb([[0, 0, 0], [.01, .14, 0], [0, .25, .01]], [.006, .005, .004], 4, 0x3a7a2a); [0, 2.1, 4.2].forEach(a => G.quad([0, .02, 0], [Math.cos(a) * .07 - .02 * Math.sin(a), .10, Math.sin(a) * .07 + .02 * Math.cos(a)], [Math.cos(a) * .13, .15, Math.sin(a) * .13], [Math.cos(a) * .07 + .02 * Math.sin(a), .10, Math.sin(a) * .07 - .02 * Math.cos(a)], [0, 1, 0], 0x2f6a24, 0x5aa040)); for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), s = Math.sin(a); G.quad([0, .25, 0], [c * .045 - s * .026, .272, s * .045 + c * .026], [c * .085, .262, s * .085], [c * .045 + s * .026, .272, s * .045 - c * .026], [c * .3, .95, s * .3], W2, W); } G.blob(0, .262, 0, .018, .014, .018, 0xffc21a); return G.make(); }
  function kbScatter(T, geo, mat, list, grp, sh) { if (!list.length) return null; const im = new T.InstancedMesh(geo, mat, list.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), Y = new T.Vector3(0, 1, 0), C = new T.Color(); list.forEach(([x, y, z, r, s, c], i) => { Q.setFromAxisAngle(Y, r); V.set(x, y, z); S.setScalar(s); M4.compose(V, Q, S); im.setMatrixAt(i, M4); if (c != null) im.setColorAt(i, typeof c === 'number' ? kbLin(c) : C.setRGB(c[0], c[1], c[2])); }); im.castShadow = !!sh; im.receiveShadow = true; im.frustumCulled = false; grp.add(im); return im; }
  /* 水面：さざ波・空の映り込み・きらめき */
  function kbWater(T) { return new T.ShaderMaterial({ uniforms: { uT: KBT, fogColor: { value: null } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform float uT; varying vec3 vW;\n' + KB_NZ + 'void main(){ vec2 p = vW.xz; float e = .06; vec3 q = vec3(p * 1.4 + vec2(uT * .25, uT * .1), uT * .35); float a = kf(q), b = kf(q + vec3(e, 0, 0)), c = kf(q + vec3(0, e, 0)); vec3 n = normalize(vec3((a - b) * 1.1, 1., (a - c) * 1.1)), v = normalize(cameraPosition - vW), r = reflect(-v, n); float f = .06 + .94 * pow(1. - max(0., dot(n, v)), 4.); vec3 sky = mix(vec3(.55, .70, .84), vec3(.10, .26, .56), pow(max(0., r.y), .6)); vec3 deep = mix(vec3(.010, .075, .075), vec3(.03, .15, .12), a); float s = pow(max(0., dot(r, normalize(vec3(30., 60., 40.)))), 220.); vec3 col = mix(deep, sky, clamp(f * 1.15, 0., 1.)) + vec3(1., .94, .8) * s * 2.2; gl_FragColor = vec4(pow(col, vec3(1. / 2.2)), 1.); }' }); }
  /* 金の馬の像（競走馬のモデルを走る姿で止めて、台に載せる） */
  function kbStatue(T, P, grp, x, z, ry) {
    const o = P.get('kb_horse_lo'); if (!o) return; const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; grp.add(g);
    const gold = kbMt(T, { color: 0xc8923a, metalness: 1, roughness: .3, envMapIntensity: 1.3 }), dk = kbMt(T, { color: 0x1a1c20, roughness: .16, metalness: .1, envMapIntensity: 1 }), trim = kbMt(T, { color: 0xd8a848, metalness: 1, roughness: .25, envMapIntensity: 1.2 });
    const b = (w, h, d, y, m) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.y = y; q.castShadow = q.receiveShadow = true; g.add(q); }; b(1.9, .14, 3.3, .07, dk); b(1.94, .03, 3.34, .155, trim); b(1.55, .95, 2.9, .64, dk); b(1.62, .05, 2.97, 1.135, trim); b(1.48, .10, 2.8, 1.21, dk);
    kbBind(T, o); const goldS = gold.clone(); goldS.skinning = true; goldS.userData = Object.assign({}, gold.userData); o.traverse(m => { if (m.isMesh) { m.userData.mn = m.material.name; m.material = m.isSkinnedMesh ? goldS : gold; m.castShadow = true; } }); kbPose(kbRig(o), 2, .80, 1); o.traverse(m => { if (m.name === 'kb_jockey' || /kb_tackg/.test(m.name) || m.material && /kb_(leather|pad|steel)/.test(m.userData.mn || '')) m.visible = false; }); o.position.y = 1.26; o.rotation.x = -.10; g.add(o);
    const t = T2(artCanvas(1024, 256, (c, w, h) => { c.fillStyle = lg(c, 0, 0, w, h, ['#f0cc78', '#b07c28', '#f8e0a0', '#9a6818']); c.fillRect(0, 0, w, h); c.strokeStyle = '#4a2c06'; c.lineWidth = 6; c.strokeRect(16, 16, w - 32, h - 32); c.fillStyle = '#2c1804'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 100px Georgia,serif'; c.fillText('JISSEN TURF', w / 2, 104); c.font = '700 42px "Zen Kaku Gothic New",sans-serif'; c.fillText('JISSEN競馬場　疾風の像', w / 2, 198); })), pm = new T.MeshBasicMaterial({ map: t }); pm.userData.cm = pm.userData.lin = 1; [1, -1].forEach(s => { const p = new T.Mesh(new T.PlaneGeometry(2.1, .52), pm); p.position.set(s * .782, .66, 0); p.rotation.y = s * Math.PI / 2; g.add(p); });
  }
  /* ゴール板：黒みかげの台・金の輪・赤い的・金の玉 */
  function kbGoalPost(T, grp, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z); grp.add(g); const W = kbMt(T, { color: 0xf4f4f0, roughness: .25, envMapIntensity: .8 }), Go = kbMt(T, { color: 0xe0ac48, metalness: 1, roughness: .22, envMapIntensity: 1.3 }), Dk = kbMt(T, { color: 0x18191c, roughness: .2, envMapIntensity: .9 }), Re = kbMt(T, { color: 0xc8141c, roughness: .22, envMapIntensity: .8 });
    const add = (ge, m, y, rx, z2) => { const o = new T.Mesh(ge, m); o.position.set(0, y, z2 || 0); if (rx) o.rotation.x = rx; o.castShadow = true; g.add(o); return o; }; add(new T.BoxGeometry(.8, .16, .8), Dk, .08); add(new T.BoxGeometry(.62, .16, .62), Dk, .24); add(new T.BoxGeometry(.66, .02, .66), Go, .325); add(new T.CylinderGeometry(.075, .095, 3.7, 20), W, 2.15); [.45, 1.6, 2.8, 3.85].forEach(y => add(new T.TorusGeometry(.10, .022, 8, 24), Go, y, Math.PI / 2));
    const d = (r, m, w) => { const o = add(new T.CylinderGeometry(r, r, w, 48), m, 4.55); o.rotation.z = Math.PI / 2; }; d(.72, W, .07); d(.60, Re, .076); d(.44, W, .082); d(.28, Re, .088); d(.12, Go, .10); const t = add(new T.TorusGeometry(.72, .045, 12, 56), Go, 4.55); t.rotation.y = Math.PI / 2; add(new T.SphereGeometry(.10, 20, 14), Go, 5.40); add(new T.ConeGeometry(.035, .24, 12), Go, 5.58);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, o = new T.Mesh(kbGoalPost.b || (kbGoalPost.b = new T.SphereGeometry(.022, 8, 6)), kbGoalPost.m || (kbGoalPost.m = new T.MeshBasicMaterial({ color: 0xfff0b0 }))); [-.05, .05].forEach(q => { const u = o.clone(); u.position.set(q, 4.55 + Math.sin(a) * .66, Math.cos(a) * .66); g.add(u); }); }
  }

  /* ---------- 地面の絵 ---------- */
  function kbTex(w, h, draw, rep) { const c = artCanvas(w, h, draw), t = T2(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }
  /* 芝の葉を 1 本ずつ描く。base 地の色、lo/hi 葉の色の幅 */
  const kbBlades = (x, x0, w, h, n, H, S, L, LV, R) => { for (let i = 0; i < n; i++) { const a = x0 + R() * w, b = R() * h, l = 5 + R() * 12, g = (R() - .5) * 7; x.strokeStyle = `hsla(${H + (R() - .5) * 22},${S + R() * 18}%,${L + (R() - .5) * LV}%,${.35 + R() * .5})`; x.lineWidth = .8 + R() * 1.1; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + g * .3, b - l * .6, a + g, b - l); x.stroke(); if (b < 18) { x.beginPath(); x.moveTo(a, b + h); x.quadraticCurveTo(a + g * .3, b + h - l * .6, a + g, b + h - l); x.stroke(); } } };
  const KQ = () => window.YG_LOW ? 512 : 1024;
  const kbTurfT = () => kbTex(KQ(), KQ(), (x, w, h) => { const R = kbRnd(9), k = w / 1024; [['#2f5a1c', 0], ['#3a6a22', 1]].forEach(([c, i]) => { x.save(); x.beginPath(); x.rect(i * w / 2, 0, w / 2, h); x.clip(); x.fillStyle = c; x.fillRect(i * w / 2, 0, w / 2, h); kbBlades(x, i * w / 2, w / 2, h, 13000 * k * k, 92, 46, i ? 34 : 27, 20, R); x.restore(); }); }, true);
  const kbDirtT = () => kbTex(KQ(), KQ(), (x, w, h) => { const R = kbRnd(21), k = w / 1024; x.fillStyle = '#80603f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60000 * k * k; i++) { const v = R(); x.fillStyle = v < .5 ? `rgba(60,40,22,${.1 + R() * .35})` : `rgba(196,164,120,${.08 + R() * .3})`; const s = .8 + R() * R() * 3.4; x.fillRect(R() * w, R() * h, s, s * .8); }
    for (let y = 0; y < h; y += 20 * k) { x.strokeStyle = 'rgba(48,30,14,.42)'; x.lineWidth = 3 * k; x.beginPath(); for (let a = 0; a <= w; a += 16) x.lineTo(a, y + Math.sin(a / w * 12.566 + y) * 1.6 + (R() - .5) * 1.6); x.stroke(); x.strokeStyle = 'rgba(214,180,134,.30)'; x.lineWidth = 2 * k; x.beginPath(); for (let a = 0; a <= w; a += 16) x.lineTo(a, y + 5 * k + (R() - .5) * 1.6); x.stroke(); }
    for (let i = 0; i < 46; i++) { const a = R() * w, b = R() * h, s = (13 + R() * 5) * k; x.save(); x.translate(a, b); x.rotate(Math.PI / 2 + (R() - .5) * .5); x.strokeStyle = 'rgba(40,24,10,.5)'; x.lineWidth = 4.5 * k; x.beginPath(); x.arc(0, 0, s, Math.PI * .85, Math.PI * 2.15); x.stroke(); x.strokeStyle = 'rgba(220,186,140,.35)'; x.lineWidth = 2 * k; x.beginPath(); x.arc(0, 1.5, s + 4 * k, Math.PI * .85, Math.PI * 2.15); x.stroke(); x.restore(); } }, true);
  const kbGrassT = () => kbTex(KQ(), KQ(), (x, w, h) => { const R = kbRnd(5), k = w / 1024; x.fillStyle = '#35601e'; x.fillRect(0, 0, w, h); kbBlades(x, 0, w, h, 26000 * k * k, 90, 42, 31, 24, R); for (let i = 0; i < 90; i++) { const a = R() * w, b = R() * h; x.fillStyle = R() < .6 ? 'rgba(240,240,225,.85)' : 'rgba(250,214,70,.85)'; x.beginPath(); x.arc(a, b, (1.6 + R() * 1.6) * k, 0, 7); x.fill(); } }, true);
  /* 敷石（スタンドの前の広場）：大きさのそろった石を ずらして並べ、色を少しずつ変える */
  const kbPaveT = () => kbTex(1024, 1024, (x, w, h) => {
    const R = kbRnd(61); x.fillStyle = '#6e6a62'; x.fillRect(0, 0, w, h); const st = (a, b, ww, hh, base) => { const v = base + (R() - .5) * 16, t = R() * 10; x.fillStyle = `rgb(${v + t | 0},${v + t * .6 - 4 | 0},${v - 14 | 0})`; x.fillRect(a + 2, b + 2, ww - 4, hh - 4); for (let i = 0; i < ww * hh / 26; i++) { x.fillStyle = R() < .5 ? `rgba(255,250,240,${R() * .22})` : `rgba(30,26,20,${R() * .25})`; x.fillRect(a + 3 + R() * (ww - 7), b + 3 + R() * (hh - 7), 1.6, 1.6); } x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(a + 2, b + 2, ww - 4, 2); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(a + 2, b + hh - 4, ww - 4, 2); };
    /* やはず張り（ヘリンボーン）と、黒みかげの帯 */
    const u = 64; x.save(); for (let j = -2; j < h / u + 2; j++) for (let i = -4; i < w / u + 4; i++) { const k = ((i - j) % 4 + 4) % 4; if (k === 0) st(i * u, j * u, u * 2, u, 150); if (k === 2) st(i * u + u, j * u - u, u, u * 2, 145); } x.restore();
    for (let i = 0; i < w; i += 128) { st(i, 0, 128, 64, 66); st(i, h - 64, 128, 64, 66); }
  }, true);
  /* 同じモデルを たくさん並べる（1 回の描画にまとめる＝スマホでも重くならない）。list：[x, z, 向き, 大きさ] */
  function kbInst(T, P, name, list, grp, shadow) {
    const o = P && P.get(name); if (!o || !list.length) return;
    o.updateMatrixWorld(true); const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    o.traverse(m => {
      if (!m.isMesh) return;
      const im = new T.InstancedMesh(m.geometry, m.material, list.length);
      list.forEach(([x, z, ry, sc], i) => { Q.setFromAxisAngle(Y, ry || 0); V.set(x, 0, z); S.setScalar(sc || 1); M4.compose(V, Q, S).multiply(m.matrixWorld); im.setMatrixAt(i, M4); });
      im.castShadow = shadow !== false; im.receiveShadow = true; im.frustumCulled = false; grp.add(im);
    });
  }
  /* 飾り：スタンド前の広場（街灯・ベンチ・植え込み・ごみ箱・屋台・パラソル席）、
     コースの外（木・生け垣・旗）、内馬場の木、パドックのまわり */
  function kbDecor(T, P, grp) {
    if (!P) return [];
    const ob = []; let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const PI = Math.PI, t = KBP.turf, farZ = t.c.zN - 2 * t.c.R - t.c.W, endX = KBC.S + t.c.R + t.c.W;
    /* 広場：手前（コース側）に街灯、ベンチはコースを向く */
    kbInst(T, P, 'kb_lamp', [-64, -56, -40, -28, -16, -5, 5, 16, 28, 39, 62].map(x => [x, 1.2, 0]), grp);
    kbInst(T, P, 'kb_bench', [-34, -22, -10.5, 10.5, 22, 34].flatMap(x => [[x - 1.1, 2.4, PI], [x + 1.1, 2.4, PI]]), grp);
    [-34, -22, -10.5, 10.5, 22, 34].forEach(x => ob.push([x, 2.4, 2.1, .4]));
    kbInst(T, P, 'kb_planter', [-40, -20, 20].map(x => [x, 6.4, 0]), grp); [-40, -20, 20].forEach(x => ob.push([x, 6.4, .85, .38]));
    [-64, -56, -40, -28, -16, -5, 5, 16, 28, 39, 62].forEach(x => ob.push([x, 1.2, .25, .25]));
    kbInst(T, P, 'kb_bin', [-20, 0, 20].map(x => [x + 1.6, 10.1, PI]), grp); [-20, 0, 20].forEach(x => ob.push([x + 1.6, 10.1, .5, .3]));
    /* 屋台とパラソル席（左の端、正門の近く） */
    const stalls = [['やきそば', '#c8282c', -38.5], ['からあげ', '#e08a1c', -34.5], ['ドリンク', '#1c6ad8', 58.5]];
    stalls.forEach(([nm, col, x]) => {
      const o = P.get('kb_stall'); if (!o) return; o.position.set(x, 0, 9.4); o.rotation.y = PI; grp.add(o); ob.push([x, 9.4, 1.6, 1.1]);
      o.traverse(m => { if (m.isMesh && /kb_stall_sign/.test(m.name)) { const tx = T2(artCanvas(512, 96, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 64px "Zen Kaku Gothic New",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, w / 2, h / 2 + 3); })); tx.flipY = false; m.material = new T.MeshBasicMaterial({ map: tx, toneMapped: false }); } });
    });
    kbInst(T, P, 'kb_parasol', [[-40, 5.2, .3], [-35.5, 4.4, 1.1]], grp); ob.push([-40, 5.2, 1, 1], [-35.5, 4.4, 1, 1]);
    /* パドックのまわり：生け垣と木 */
    const pd = KBC.pad, hed = [];
    for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; if (Math.abs(a - PI) < .5) continue; hed.push([pd.x + Math.cos(a) * pd.rx * 1.62, pd.z + Math.sin(a) * pd.rz * 1.75, -a + PI / 2]); }
    const hin = hed.filter(h => h[1] > .9 && h[1] < 10.6); const hedM = kbMt(T, { vertexColors: true, roughness: .85, side: T.DoubleSide, envMapIntensity: .2 }); hedM.onBeforeCompile = kbFlat; hedM.customProgramCacheKey = () => 'kbflat'; if (window.YG_LOW) kbInst(T, P, 'kb_hedge', hin, grp); else kbScatter(T, kbHedgeGeo(T), hedM, hin.map(([x, z, r]) => [x, 0, z, r, .8, [1, 1, .9]]), grp, true); hin.forEach(h => ob.push([h[0], h[1], 1.1, 1.1]));
    /* コースの外：奥の直線の向こうに旗と木の列、左右の端にも木 */
    const flags = []; for (let x = -30; x <= 50; x += 10) flags.push([x, farZ - 4, 0]);
    const fl = P.get('kb_flag'); flags.forEach(([x, z], i) => { const o = fl ? P.get('kb_flag') : null; if (!o) return; o.position.set(x, 0, z); o.rotation.y = 0; grp.add(o);
      o.traverse(m => { if (m.isMesh && /kb_flag_cloth/.test(m.name)) { const cols = [['#163a24', '#ffe08a'], ['#c8282c', '#fff'], ['#1c4ad8', '#fff'], ['#f2c020', '#222']][i % 4]; const tx = T2(artCanvas(256, 170, (c, w, h) => { c.fillStyle = cols[0]; c.fillRect(0, 0, w, h); c.fillStyle = cols[1]; c.font = '900 40px "Arial Black",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('JISSEN', w / 2, h / 2 - 22); c.font = '900 34px "Arial Black",Arial'; c.fillText('TURF', w / 2, h / 2 + 24); })); tx.flipY = false; m.material = kbMt(T, { map: tx, side: T.DoubleSide, roughness: .8 }); } }); });
    const trees = [];
    for (let x = -70; x <= 90; x += 9) trees.push([x + (rnd() - .5) * 3, farZ - 10 - rnd() * 6, rnd() * 6, .9 + rnd() * .35]);
    for (let z = -70; z <= -4; z += 9) { trees.push([-endX + KBC.xf - 8 - rnd() * 4, z + (rnd() - .5) * 3, rnd() * 6, .9 + rnd() * .3]); trees.push([endX + KBC.xf + 8 + rnd() * 4, z + (rnd() - .5) * 3, rnd() * 6, .9 + rnd() * .3]); }
    /* 内馬場（池と花壇をよけて） */
    [[-30, -30], [-28, -42], [30, -28], [31, -43], [-36, -36], [36, -36], [-22, -46], [24, -46], [0, -26], [6, -45], [-4, -44]].forEach(([x, z]) => trees.push([x, z, rnd() * 6, .8 + rnd() * .3]));
    if (window.YG_LOW) kbInst(T, P, 'kb_tree', trees, grp); else { const tm = kbSway(kbMt(T, { vertexColors: true, roughness: .8, side: T.DoubleSide, envMapIntensity: .25 }), .010, 'tree'); [0, 1, 2].forEach(k => kbScatter(T, kbTreeGeo(T, k + 1, k === 1), tm, trees.filter((q, i) => i % 3 === k).map(([x, z, r, s]) => { const v = .82 + rnd() * .36; return [x, 0, z, r, s * 1.12, [v * (.92 + rnd() * .2), v, v * .92]]; }), grp, true)); }
    /* 生け垣：コースの外の芝生と広場のさかい（左右の端） */
    const hg = []; for (let z = -2; z >= -60; z -= 3.1) { hg.push([-endX + KBC.xf - 3.2, z, PI / 2]); hg.push([endX + KBC.xf + 3.2, z, PI / 2]); }
    for (let x = -endX + KBC.xf; x <= endX + KBC.xf; x += 3.1) hg.push([x, farZ - 2.6, 0]);
    if (window.YG_LOW) kbInst(T, P, 'kb_hedge', hg, grp, false); else kbScatter(T, kbHedgeGeo(T), hedM, hg.map(([x, z, r]) => [x, 0, z, r, 1.05, [.9 + rnd() * .2, .9 + rnd() * .2, .9]]), grp);
    if (P) kbStatue(T, P, grp, 0, 6.3, Math.PI / 2); ob.push([0, 6.3, 1.7, 1.0]);
    return ob;
  }

  /* 帯（コースの面）：path の内ラチ i0 から外 i1 まで */
  function kbBand(T, path, l0, l1, mat, step, y, uScale) {
    const pos = [], uv = [], idx = []; let k = 0;
    for (let s = 0; s <= path.lap + .01; s += step) {
      const a = path.at(s, l0), b = path.at(s, l1);
      pos.push(a[0], y, a[1], b[0], y, b[1]); uv.push(s / uScale, 0, s / uScale, (l1 - l0) / uScale);
      if (k) { const i = k * 2; idx.push(i - 2, i, i - 1, i - 1, i, i + 1); } k++;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    /* 面の向き：上から見える向きにそろえる（逆だと上から見えず、下の床が透けて見える） */
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t_ = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t_; } g.computeVertexNormals(); }
    const m = new T.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  /* ラチ（白い柵）：上の管と柱 */
  function kbRail(T, path, lane, grp, railMat, h) {
    const pts = []; for (let s = 0; s < path.lap; s += 3) { const p = path.at(s, lane); pts.push(new T.Vector3(p[0], h, p[1])); }
    const cv = new T.CatmullRomCurve3(pts, true); grp.add(new T.Mesh(new T.TubeGeometry(cv, Math.ceil(path.lap / 1.5), .055, 6, true), railMat));
    const n = Math.ceil(path.lap / 2.0), side = lane < 0 ? -1 : 1, bent = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.30, 0, 0), new T.Vector3(.29, h * .45, 0), new T.Vector3(.20, h * .82, 0), new T.Vector3(0, h, 0)]), 10, .030, 8), post = new T.InstancedMesh(bent, railMat, n), foot = new T.InstancedMesh(new T.CylinderGeometry(.06, .075, .05, 12), kbMt(T, { color: 0x8a8e94, metalness: .6, roughness: .4 }), n), M4 = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), S = new T.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) { const p = path.at(i * 2.0, lane), a = Math.atan2(p[2], p[3]), nx = Math.cos(a) , q0 = path.at(i * 2.0, lane + side), dx = q0[0] - p[0], dz = q0[1] - p[1]; Q.setFromAxisAngle(Y, Math.atan2(-dz, dx)); M4.compose(new T.Vector3(p[0], 0, p[1]), Q, S); post.setMatrixAt(i, M4); M4.makeTranslation(p[0] + dx * .30, .025, p[1] + dz * .30); foot.setMatrixAt(i, M4); }
    post.castShadow = true; grp.add(post, foot);
  }
  const KBN = { value: 0 };   /* 夜の窓明かり（0 昼〜1 夜） */
  function kbCityMat(T) {
    /* 街：階ごとの窓・窓枠・ガラスの映り込みを計算で描く（箱の大きさに合わせて窓の数が変わる） */
    const bm = kbMt(T, { color: 0xffffff, roughness: .55, metalness: .1, envMapIntensity: .6 });
    bm.onBeforeCompile = q => { q.uniforms.uNi = KBN; q.vertexShader = 'varying vec3 vB; varying vec3 vBn; varying float vBi;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vB = (position + .5) * sc; vBn = normal; vBi = fract(instanceMatrix[3].x * .137 + instanceMatrix[3].z * .071); }');
      q.fragmentShader = 'uniform float uNi; varying vec3 vB; varying vec3 vBn; varying float vBi; vec3 kbLit;\n' + KB_NZ + q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 an = abs(vBn); vec3 wall = vBi < .25 ? vec3(.50,.47,.42) : vBi < .5 ? vec3(.30,.33,.38) : vBi < .72 ? vec3(.62,.62,.60) : vec3(.24,.17,.13); wall *= .75 + .5 * fract(vBi * 17.); wall *= 1. - .72 * uNi;
          if (an.y > .5) diffuseColor.rgb = wall * (.55 + .3 * kn(vB * .4)); else { vec2 p = vec2(an.x > .5 ? vB.z : vB.x, vB.y); float curt = step(.62, fract(vBi * 7.3)); vec2 cs = mix(vec2(3.2, 3.6), vec2(1.7, 3.6), curt), g = p / cs, id = floor(g), f = fract(g), fw = fwidth(g); vec2 lo = mix(vec2(.16, .24), vec2(.05, .10), curt), hi = 1. - mix(vec2(.16, .16), vec2(.05, .05), curt); vec2 w2 = smoothstep(lo - fw, lo + fw, f) * (1. - smoothstep(hi - fw, hi + fw, f)); float win = w2.x * w2.y; win = mix(win, (hi.x - lo.x) * (hi.y - lo.y), clamp(max(fw.x, fw.y) * 1.3 - .2, 0., 1.)); float rn = kh(vec3(id, vBi * 50.)); vec3 gl = mix(vec3(.05,.085,.13), vec3(.30,.45,.62), smoothstep(0., 60., vB.y) * .7 + .35 * kn(vec3(p * .05, vBi * 9.))); gl = mix(gl, vec3(.70,.60,.42), step(.88, rn) * .55); gl *= .75 + .5 * kh(vec3(id.yx, vBi)); float fl = smoothstep(.93, .97, f.y); wall *= 1. - .25 * fl; gl *= 1. - .8 * uNi; diffuseColor.rgb = mix(wall, gl, win); float on = step(.66, kh(vec3(id * 1.7 + 3., vBi * 91.))) * uNi; kbLit = mix(vec3(1., .72, .38), vec3(.75, .88, 1.), step(.62, fract(vBi * 5.1 + rn * .3))) * win * on * (.45 + .55 * rn); } }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += kbLit * .85;').replace('{ vec3 an = abs(vBn);', '{ kbLit = vec3(0.); vec3 an = abs(vBn);'); };
    bm.customProgramCacheKey = () => 'kbcity';
    return bm;
  }

  /* ---------- 空と遠くの街（B0：地面の高さ。はじめは競馬場の地面のすぐ下） ---------- */
  function kbSky(T, grp, B0) {
    const Y0 = B0 == null ? -.6 : B0, oct = window.YG_LOW ? 3 : 5;
    const sky = new T.Mesh(new T.SphereGeometry(900, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uT: KBT },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uT; varying vec3 vP;\n${KB_NZ}
        float fb(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < ${oct}; i++) { s += a * kn(p); p = p * 2.07 + 11.3; a *= .5; } return s; }
        void main(){ vec3 d = normalize(vP); float h = d.y; vec3 sun = normalize(vec3(30., 60., 40.)); float sd = max(0., dot(d, sun));
          vec3 top = vec3(.105,.30,.68), mid = vec3(.36,.60,.90), hor = vec3(.80,.88,.94), low = vec3(.50,.56,.62);
          vec3 c = h > 0. ? mix(mix(hor, mid, smoothstep(0., .22, h)), top, smoothstep(.15, .85, h)) : mix(hor, low, min(1., -h * 6.));
          c += vec3(1., .86, .62) * (pow(sd, 8.) * .16 + pow(sd, 400.) * .9);
          if (h > .012) { vec2 u = d.xz / (h + .13); vec3 q = vec3(u * 1.25 + vec2(uT * .006, 0.), uT * .004); float n = fb(q) , n2 = fb(q + vec3(sun.x, sun.z, 0.) * .16); float cv = smoothstep(.50, .74, n) * smoothstep(.012, .11, h); float lit = clamp(.62 + (n - n2) * 3.4, 0., 1.); vec3 cc = mix(vec3(.62,.68,.78), vec3(1.,.985,.95), lit); cc = mix(cc, hor, (1. - smoothstep(.0, .25, h)) * .45); c = mix(c, cc, cv * .94); float ci = smoothstep(.52, .8, fb(vec3(u.x * .5, u.y * 2.6, 3.))) * .28 * smoothstep(.1, .4, h); c = mix(c, vec3(1.), ci * (1. - cv)); }
          float az = atan(d.z, d.x); float m1 = .030 + .030 * fb(vec3(az * 7., 1., 0.)) , m2 = .012 + .026 * fb(vec3(az * 13., 9., 0.)); if (h < m1 && h > -.02) c = mix(vec3(.52,.64,.78), hor, .35); if (h < m2 && h > -.02) c = mix(vec3(.36,.50,.60), hor, .22);
          gl_FragColor = vec4(c, 1.); }` }));
    sky.renderOrder = -10; grp.add(sky);
    const bm = kbCityMat(T);
    const R = kbRnd(404), N = window.YG_LOW ? 150 : 260, U = [], Rf = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), Sx = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) { const a = R() * 6.283, r = 175 + R() * 430, w = 15 + R() * 28, d = 15 + R() * 24, h = R() < .14 ? 62 + R() * 85 : 12 + R() * 36, x = Math.cos(a) * r + 10, z = Math.sin(a) * r - 30, ry = R() * 1.57; U.push([x, Y0 + h / 2, z, ry, w, h, d]); const top = Y0 + h; if (h > 40) { U.push([x, top + 3, z, ry, w * .62, 6, d * .62]); Rf.push([x, top + 12, z, ry, .5, 14, .5]); } for (let k = 0; k < 3; k++) { const o = (R() - .5) * w * .6, e = (R() - .5) * d * .6; Rf.push([x + o * Math.cos(ry) + e * Math.sin(ry), top + 1, z - o * Math.sin(ry) + e * Math.cos(ry), ry, 2.4 + R() * 2.5, 2 + R() * 1.6, 2 + R() * 2]); } }
    const mk = (L, m) => { const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), m, L.length); L.forEach((q, i) => { Q.setFromAxisAngle(Y, q[3]); V.set(q[0], q[1], q[2]); Sx.set(q[4], q[5], q[6]); M4.compose(V, Q, Sx); im.setMatrixAt(i, M4); }); im.frustumCulled = false; grp.add(im); }; mk(U, bm); mk(Rf, kbMt(T, { color: 0x8c9096, roughness: .7 }));
    const gnd = new T.Mesh(new T.PlaneGeometry(3000, 3000), kbMt(T, { color: 0x5a6250, roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = Y0; grp.add(gnd);
  }

  /* ---------- コースいっさい（芝・ダート・内馬場・ラチ・ゴール・ハロン棒・パドック・地面） ---------- */
  function kbCourse(T, P, grp, opt) {
    opt = opt || {};
    /* 地面：芝生。スタンドの前の広場とパドックのまわりは敷石 */
    const lawnT = kbGrassT(); lawnT.repeat.set(48, 36);
    const deck = new T.Mesh(new T.PlaneGeometry(240, 180), kbFx(kbMt(T, { map: lawnT, roughness: 1 }), 'ground'));
    { const pv = kbPaveT(); pv.repeat.set(52, 5); const ap = new T.Mesh(new T.PlaneGeometry(150, 14.2), kbMt(T, { map: pv, roughness: .9 })); ap.rotation.x = -Math.PI / 2; ap.position.set(-6, -.008, 8.5); ap.receiveShadow = true; grp.add(ap);
      const cb = new T.Mesh(new T.BoxGeometry(120, .12, .25), kbMt(T, { color: 0xbdb8ae, roughness: .8 })); cb.scale.x = .775; cb.position.set(-4.5, .02, 1.45); grp.add(cb); } deck.rotation.x = -Math.PI / 2; deck.position.set(10, -.02, -30); deck.receiveShadow = true; grp.add(deck);
    const turfT = kbTurfT(), dirtT = kbDirtT(), grassT = kbGrassT();
    const turfM = kbFx(kbMt(T, { map: turfT, roughness: .95 }), 'ground'), dirtM = kbFx(kbMt(T, { map: dirtT, roughness: 1 }), 'ground'), grassM = kbFx(kbMt(T, { map: grassT, roughness: 1 }), 'ground');
    const t = KBP.turf, d = KBP.dirt;
    grp.add(kbBand(T, t, -1.2, t.c.W + 1.4, turfM, 2, .01, 8));
    grp.add(kbBand(T, d, -.3, d.c.W + .4, dirtM, 2, .015, 6));
    grp.add(kbBand(T, d, d.c.W + .4, (t.c.zN - d.c.zN) - 1.2 + .02, grassM, 2, .012, 10));
    /* 内馬場（芝生・池・花壇・木） */
    const inner = new T.Shape(); { const n = 80; for (let i = 0; i <= n; i++) { const p = d.at(i / n * d.lap, -.3); if (!i) inner.moveTo(p[0], -p[1]); else inner.lineTo(p[0], -p[1]); } }
    const im = new T.Mesh(new T.ShapeGeometry(inner, 4), kbFx(kbMt(T, { map: grassT, roughness: 1 }), 'ground')); im.rotation.x = -Math.PI / 2; im.position.y = .02; im.receiveShadow = true; grassT.repeat.set(.2, .2); grp.add(im);
    const pond = new T.Mesh(new T.CircleGeometry(1, 64), kbWater(T)); pond.scale.set(14, 5, 1); pond.rotation.x = -Math.PI / 2; pond.position.set(-12, .04, -33); grp.add(pond);
    { const R = kbRnd(88), rock = new T.IcosahedronGeometry(.42, 1); { const p = rock.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = .82 + .36 * Math.abs(Math.sin(v.x * 9 + v.y * 5) * Math.cos(v.z * 7)); p.setXYZ(i, v.x * k * 1.25, v.y * k * .62, v.z * k); } rock.computeVertexNormals(); }
      const st = []; for (let i = 0; i < 92; i++) { const a = i / 92 * 6.283; st.push([-12 + Math.cos(a) * (14 + R() * .3), .06, -33 + Math.sin(a) * (5 + R() * .3), R() * 6.28, .7 + R() * .75, [.5 + R() * .3, .5 + R() * .28, .47 + R() * .26]]); } kbScatter(T, rock, kbMt(T, { color: 0xb8b4aa, roughness: .9 }), st, grp, true);
      const pad = new T.CircleGeometry(.34, 18, .3, 5.7); pad.rotateX(-Math.PI / 2); const lp = []; for (let i = 0; i < 34; i++) { const a = R() * 6.28, r = .55 + R() * .36; lp.push([-12 + Math.cos(a) * 14 * r, .055, -33 + Math.sin(a) * 5 * r, R() * 6.28, .6 + R() * .7]); } kbScatter(T, pad, kbMt(T, { color: 0x3a7a34, roughness: .5, side: T.DoubleSide }), lp, grp);
      /* 花壇：土・れんがの縁・色ごとに輪になった花 */
      const el = (r, y, m) => { const e = new T.Mesh(new T.CircleGeometry(1, 56), m); e.scale.set(6.6 * r, 3.4 * r, 1); e.rotation.x = -Math.PI / 2; e.position.set(18, y, -33); e.receiveShadow = true; grp.add(e); }; el(1, .05, kbMt(T, { color: 0x3a2818, roughness: 1 })); const br = []; for (let i = 0; i < 110; i++) { const a = i / 110 * 6.283; br.push([18 + Math.cos(a) * 6.6, .09, -33 + Math.sin(a) * 3.4, -Math.atan2(Math.cos(a) * 3.4, -Math.sin(a) * 6.6), 1, [.8 + R() * .4, .8 + R() * .3, .8 + R() * .3]]); } kbScatter(T, new T.BoxGeometry(.28, .20, .16), kbMt(T, { color: 0x9a4a34, roughness: .9 }), br, grp, true);
      const fw = [], cols = [0xd8142c, 0xffffff, 0xffc818, 0xf0508c, 0x7a3ac8, 0xffffff, 0xff7a1c]; for (let k = 0; k < 13; k++) { const q = .96 - k * .073, n = Math.round((window.YG_LOW ? 40 : 105) * q); for (let i = 0; i < n; i++) { const a = (i + R() * .5) / n * 6.283; fw.push([18 + Math.cos(a) * 6.3 * q, .05, -33 + Math.sin(a) * 3.15 * q, R() * 6.28, 1.15 + R() * .5, cols[(k >> 1) % 7]]); } } kbScatter(T, kbFlowerGeo(T), kbSway(kbMt(T, { vertexColors: true, roughness: .7, side: T.DoubleSide }), .06, 'fl'), fw, grp);
      if (!window.YG_LOW) {
        /* 草の株：柵の足もと・池のまわり・ホームストレッチの芝 */
        const tf = [], gt = (x, z, s) => tf.push([x, .012, z, R() * 6.28, s, [.8 + R() * .4, .85 + R() * .3, .8]]); [[t, -.35, 1.0], [t, t.c.W + .4, 1.0], [d, d.c.W + .42, .9]].forEach(([p, l, k]) => { for (let s = 0; s < p.lap; s += .22) { const q = p.at(s, l + (R() - .5) * .35); gt(q[0], q[1], k * (.8 + R() * .8)); } }); for (let i = 0; i < 260; i++) { const a = R() * 6.28; gt(-12 + Math.cos(a) * (14.5 + R()), -33 + Math.sin(a) * (5.5 + R() * .8), 1.6 + R() * 1.6); }
        for (let i = 0; i < 9000; i++) { const s = -42 + R() * 74, q = t.at(s, .2 + R() * (t.c.W - .4)); gt(q[0], q[1], .42 + R() * .3); }
        const gm = kbSway(kbMt(T, { vertexColors: true, roughness: .9, side: T.DoubleSide, envMapIntensity: .15 }), .22, 'grass'); kbScatter(T, kbTuftGeo(T, 6, .17, [0x24451a, 0x47782c, 0x86b04a]), gm, tf, grp);
      } }
    /* 内馬場の木は kbDecor（Blender の木）で置く */
    /* ラチ */
    const railM = kbMt(T, { color: 0xf6f6f2, roughness: .28, envMapIntensity: .8 });
    kbRail(T, t, -.25, grp, railM, 1.0); kbRail(T, t, t.c.W + .3, grp, railM, 1.0); kbRail(T, d, -.25, grp, railM, .9); kbRail(T, d, d.c.W + .3, grp, railM, .9);
    /* ゴールの線とゴール板 */
    const lineM = new T.MeshBasicMaterial({ color: 0xffffff });
    [[t, -.2, t.c.W + .2], [d, -.2, d.c.W + .2]].forEach(([p, a, b]) => { const A = p.at(0, a), B = p.at(0, b), ln = new T.Mesh(new T.PlaneGeometry(.25, Math.abs(B[1] - A[1])), lineM); ln.rotation.x = -Math.PI / 2; ln.position.set(KBC.xf, .03, (A[1] + B[1]) / 2); grp.add(ln); });
    [t.c.zN - .85, d.c.zN - .85].forEach(z => kbGoalPost(T, grp, KBC.xf, z));
    /* ハロン棒（残りの距離の目印） */
    [t, d].forEach(p => { for (let k = 1; k <= 6; k++) { const s = -p.len * k / 8, q = p.at(s, -.7), pole = new T.Mesh(new T.CylinderGeometry(.06, .06, 2.2, 8), kbMt(T, { color: k % 2 ? 0xd8201c : 0xffffff })); pole.position.set(q[0], 1.1, q[1]); grp.add(pole); const top = new T.Mesh(new T.BoxGeometry(.5, .5, .08), kbMt(T, { color: 0xffffff })); top.position.set(q[0], 2.3, q[1]); top.rotation.y = Math.atan2(q[2], q[3]) + Math.PI / 2; grp.add(top); } });
    /* パドック（スタンドの右の端） */
    const pd = KBC.pad, ringPts = [];
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; ringPts.push([pd.x + Math.cos(a) * pd.rx, pd.z + Math.sin(a) * pd.rz]); }
    const ring = (r0, r1, mat, y) => { const sh = new T.Shape(); ringPts.forEach(([x, z], i) => { const X = pd.x + (x - pd.x) * r1, Z = pd.z + (z - pd.z) * r1; i ? sh.lineTo(X, -Z) : sh.moveTo(X, -Z); }); if (r0 > 0) { const ho = new T.Path(); ringPts.forEach(([x, z], i) => { const X = pd.x + (x - pd.x) * r0, Z = pd.z + (z - pd.z) * r0; i ? ho.lineTo(X, -Z) : ho.moveTo(X, -Z); }); sh.holes.push(ho); } const m = new T.Mesh(new T.ShapeGeometry(sh, 2), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; grp.add(m); };
    ring(0, 1.35, grassM, .015); ring(.82, 1.18, dirtM, .025);
    [.8, 1.2].forEach(k => { const pts = ringPts.map(([x, z]) => new T.Vector3(pd.x + (x - pd.x) * k, .9, pd.z + (z - pd.z) * k)); grp.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 64, .05, 6, true), railM)); });
    const roofM = kbMt(T, { color: 0xf2f2f0, roughness: .5 }), canopy = new T.Mesh(new T.BoxGeometry(8, .25, 3), roofM); canopy.position.set(pd.x, 3.6, pd.z + pd.rz * 1.35 + 1.6); grp.add(canopy);
    [-3.6, 3.6].forEach(dx => { const c = new T.Mesh(new T.CylinderGeometry(.1, .1, 3.6, 8), roofM); c.position.set(pd.x + dx, 1.8, pd.z + pd.rz * 1.35 + 2.8); grp.add(c); });
    const pdSign = new T.Mesh(new T.PlaneGeometry(6, .9), new T.MeshBasicMaterial({ map: T2(artCanvas(512, 80, (x, w, h) => { x.fillStyle = '#163a24'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe08a'; x.font = '700 46px "Zen Kaku Gothic New",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('パドック  PADDOCK', w / 2, h / 2 + 2); })), toneMapped: false }));
    pdSign.position.set(pd.x, 3.2, pd.z + pd.rz * 1.35 + .09 + 1.6 - 1.5); pdSign.rotation.y = Math.PI; grp.add(pdSign);
    return grp;
  }

  /* ---------- 馬：見た目を出走表に合わせる ---------- */
  const kbCloth = (e, card) => artCanvas(512, 384, (x, w, h) => {
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { x.fillStyle = 'rgba(120,110,90,.05)'; x.fillRect(i, 0, 1, h); x.fillRect(0, i * h / w, w, 1); }
    const wk = '#' + KB_WAKU[(e.waku || 1) - 1].toString(16).padStart(6, '0'); x.fillStyle = '#14305a'; x.fillRect(0, 0, w, 12); x.fillRect(0, h - 12, w, 12); x.fillRect(0, 0, 12, h); x.fillRect(w - 12, 0, 12, h);
    x.fillStyle = '#121212'; x.font = '900 212px "Arial Black",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(e.no), w / 2, h * .57); x.fillStyle = wk; x.fillRect(40, h - 74, w - 80, 46); x.fillStyle = KB_WAKU_T[(e.waku || 1) - 1]; x.font = '800 34px "Zen Kaku Gothic New",sans-serif'; x.fillText(e.name || '', w / 2, h - 50, w - 100);
  });
  function kbDressHorse(T, o, e, card) {
    const coat = KB_COAT[e.coat] || KB_COAT[0], silk = e.silk || [0, 4, 0], c1 = KB_SILK[silk[0] % 12], c2 = KB_SILK[(silk[1] === silk[0] ? silk[1] + 3 : silk[1]) % 12], pat = silk[2] | 0;
    const cloth = T2(kbCloth(e, card)); cloth.flipY = false;
    const mats = {}, lin = h => new T.Color(h).convertSRGBToLinear(); kbBind(T, o); const nn = e.no * 7 + (e.age || 3) * 3, sk = k => e.coat < 6 && (nn * k + 1) % 5 < 2 ? .17 + ((nn * k) % 7) * .035 : 0;
    const mk = (m, col, fx, key) => { const k = key || m.name; if (mats[k]) return mats[k]; const n = m.clone(); if (col != null) n.color.setHex(col).convertSRGBToLinear(); if (fx) { kbFx(n, fx); if (fx === 'coat') { n.roughness = .46; if (n.clearcoat != null) n.clearcoat = .12; n.envMapIntensity = .55; } if (fx === 'silk') { n.roughness = .42; n.envMapIntensity = .5; } if (fx === 'hair') { n.roughness = .5; } } mats[k] = n; return n; };
    const sock = [3, 5, 7, 11].map(q => (e.no * q + (e.age || 3)) % 5 < 2 && e.coat < 6);   /* 白い足（ソックス）は馬ごとに決まる */
    o.traverse(m => {
      if (!m.isMesh) return; const nm = m.material.name;
      if (nm === 'kb_coat') m.material = mats.hide || (mats.hide = kbHide(T, m.material, 'hide', { c1: lin(coat[1]), pt: lin(coat[2]), sock: new T.Vector4(sk(3), sk(4), sk(7), sk(9)), blz: e.coat < 6 ? [0, 0, .010, .016, .024][nn % 5] : 0, dap: e.coat === 6 ? 1 : 0, seed: nn % 13 }));
      else if (nm === 'kb_silk') m.material = mats.silk || (mats.silk = kbHide(T, m.material, 'silk', { c1: lin(c1), c2: lin(pat ? c2 : c1), pat }));
      else if (nm === 'kb_coat_old') m.material = mk(m.material, coat[1], 'coat');
      else if (nm === 'kb_points') { const lg4 = /kb_(fet|knee)_(fl|fr|hl|hr)/.exec(m.name + ' ' + (m.parent && m.parent.name || '')), wh = lg4 && lg4[1] === 'fet' && sock[['fl', 'fr', 'hl', 'hr'].indexOf(lg4[2])]; m.material = wh ? mk(m.material, 0xe8e4da, 'coat', 'sock') : mk(m.material, coat[2], 'coat'); }
      else if (nm === 'kb_hair') m.material = mk(m.material, coat[3], 'hair');
      else if (nm === 'kb_muzzle') m.material = mk(m.material, e.coat === 7 ? 0xd8b0b0 : e.coat === 6 ? 0x3a3a3e : 0x2a2220);
            else if (nm === 'kb_silk2') m.material = mk(m.material, pat === 0 ? c1 : c2, 'silk');
      else if (nm === 'kb_cap') m.material = mk(m.material, KB_WAKU[(e.waku || 1) - 1]);
      else if (nm === 'kb_numcloth') { if (!mats.cloth) { mats.cloth = m.material.clone(); mats.cloth.map = cloth; mats.cloth.color.setHex(0xffffff); } m.material = mats.cloth; }
      if (/kb_pat_sash/.test(m.name)) m.visible = pat === 1 || pat === 5;
      else if (/kb_pat_band/.test(m.name)) m.visible = pat === 2;
      else if (/kb_pat_yoke/.test(m.name)) m.visible = pat === 3;
    });
  }
  /* 骨で曲がる皮：複製した馬ごとに、骨のつながりを自分の節へ付け直す */
  function kbBind(T, o) {
    const by = {}; o.traverse(x => { if (x.name) by[x.name] = x; }); const L = []; o.traverse(m => { if (m.isSkinnedMesh) L.push(m); });
    L.forEach(m => { const sk = m.skeleton; if (!sk) return; m.bind(new T.Skeleton(sk.bones.map(b => by[b.name] || b), sk.boneInverses), m.bindMatrix); m.frustumCulled = false; }); return o;
  }
  /* 皮：毛色 → 脚先の濃い色・白い足・鼻筋の白・鼻と目のまわり・銭形・毛並み。勝負服：胴と そでの色分けと柄。どちらも型の座標で計算する */
  const KB_BUMP = b => `{ float hb = ${b}; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(hb), hy = dFdy(hb); vec3 kr1 = cross(dpy, normal), kr2 = cross(normal, dpx); float dt = dot(dpx, kr1); vec3 gr = sign(dt) * (hx * kr1 + hy * kr2); float fw = length(dpx) + length(dpy); float kk = clamp(1.6 - fw * 90., 0., 1.); normal = normalize(mix(normal, normalize(abs(dt) * normal - gr), kk)); }`;
  function kbHide(T, src, kind, U) {
    const m = new T.MeshPhysicalMaterial({ color: U.c1, roughness: kind === 'hide' ? .47 : .40, metalness: 0, clearcoat: kind === 'hide' ? .10 : .18, clearcoatRoughness: .42 }); m.skinning = !!src.skinning; m.name = src.name; m.userData.cm = m.userData.lin = m.userData.envSet = 1; m.envMapIntensity = .55;
    const u = {}; Object.keys(U).forEach(k => { if (k !== 'c1') u['u_' + k] = { value: U[k] }; });
    const decl = kind === 'hide' ? 'uniform vec3 u_pt; uniform vec4 u_sock; uniform float u_blz, u_dap, u_seed;' : 'uniform vec3 u_c2; uniform float u_pat;';
    const col = kind === 'hide' ? `vec3 bc = diffuseColor.rgb; float c1 = kf(vKo * 4.5 + u_seed), c2 = kn(vKo * vec3(300., 70., 110.)), c3 = kn(vKo * vec3(150., 40., 60.) + 5.);
      float f = -vKo.z, y = vKo.y, belly = smoothstep(1.16, .96, y) * step(f, .75) * step(-.75, f); bc = mix(bc, bc * vec3(1.30, 1.14, .98), smoothstep(.42, .80, c1) * .30 + belly * .30);
      if (u_dap > 0.) { float d = kn(vKo * 27. + 3.) * .6 + kn(vKo * 52.) * .4; bc *= 1. + u_dap * (smoothstep(.45, .72, d) * .55 - .22) * smoothstep(.95, 1.3, y); }
      bc = mix(bc, u_pt, vMk.r); float leg = smoothstep(.62, .52, y), sk = vKo.x > 0. ? (f > 0. ? u_sock.x : u_sock.z) : (f > 0. ? u_sock.y : u_sock.w); bc = mix(bc, vec3(.80, .77, .71), smoothstep(.012, -.012, y - sk * (1. + .10 * (kn(vKo * 60.) - .5))) * step(.01, sk));
      float hs = (f - 1.115) * .629 - (y - 2.165) * .777, ht = (f - 1.115) * .777 + (y - 2.165) * .629, bw = u_blz * (.75 + .55 * kn(vec3(hs * 9., u_seed, 1.)) + .5 * exp(-pow((hs - .13) / .035, 2.))); bc = mix(bc, vec3(.84, .82, .77), smoothstep(.0035, -.0035, abs(vKo.x + .010 * (kn(vec3(hs * 7., 2., u_seed)) - .5)) - bw) * smoothstep(-.012, .012, ht) * smoothstep(.085, .105, hs) * step(.001, bw) * step(1., f));
      bc = mix(bc, bc * vec3(.16, .15, .16) + vec3(.006, .005, .006), vMk.b * .86); bc = mix(bc, vec3(.030, .018, .016), vMk.a * .7); bc *= .80 + .16 * c2 + .16 * c3; diffuseColor.rgb = bc * mix(.42, 1., vMk.g);`
      : `float f = -vKo.z, p = 0.; vec3 a = diffuseColor.rgb; if (u_pat > .5) { p = vMk.r; float body = 1. - vMk.r; float q = u_pat < 1.5 || u_pat > 4.5 ? smoothstep(.004, -.004, abs(vKo.x * .80 + f - .10) - .048) : u_pat < 2.5 ? smoothstep(.004, -.004, abs(f - .10) - .050) + smoothstep(.004, -.004, abs(f + .07) - .030) : u_pat < 3.5 ? smoothstep(-.004, .004, f - .215) : smoothstep(.006, -.006, abs(vKo.x) + abs(f - .12) * .9 - .085); p = max(p, q * body); } diffuseColor.rgb = mix(a, u_c2, clamp(p, 0., 1.)) * (.88 + .16 * kn(vKo * 16.) + .04 * sin(vKo.x * 1500.) * sin(vKo.y * 1500.)) * mix(.45, 1., vMk.g);`;
    const bmp = kind === 'hide' ? '(kn(vKo * vec3(260., 55., 90.)) * .0010 + kn(vKo * vec3(120., 32., 46.)) * .0012 + kn(vKo * vec3(24., 10., 18.)) * .0040)' : '(kn(vKo * vec3(24., 40., 20.)) * .0085 + kn(vKo * vec3(56., 74., 40.)) * .0032)';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec4 _mask; varying vec4 vMk; varying vec3 vKo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKo = position; vMk = _mask;'); s.fragmentShader = 'varying vec4 vMk; varying vec3 vKo; ' + decl + '\n' + KB_NZ + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{' + col + '}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + KB_BUMP(bmp)); }; m.customProgramCacheKey = () => 'kbhide-' + kind; return m;
  }
  /* 節（関節）を名前で集める。脚は「付け根 → ひざ（後ろ脚は飛節）→ 球節」の長さと向きも覚えておく */
  function kbRig(o) {
    const R = { legs: {} }, byN = n => { let f = null; o.traverse(x => { if (!f && x !== o && x.name === n) f = x; }); return f; };
    ['fl', 'fr', 'hl', 'hr'].forEach(k => {
      const L = { up: byN('kb_leg_' + k), lo: byN('kb_knee_' + k), fe: byN('kb_fet_' + k), front: k[0] === 'f' };
      if (L.up && L.lo && L.fe) {
        /* (前, 下) の 2 次元で：前 = -z、下 = -y */
        const u = L.lo.position, l = L.fe.position;
        L.top = [-L.up.position.z, -L.up.position.y]; L.L1 = Math.hypot(u.z, u.y); L.L2 = Math.hypot(l.z, l.y);
        L.a1 = Math.atan2(-u.z, -u.y); L.a2 = Math.atan2(-l.z, -l.y);
        L.fh = -(L.up.position.y + u.y + l.y);   /* 立っている時の球節の高さ（の符号反転＝下向き座標） */
        L.p0 = [L.up.position.y, L.up.position.z];
      }
      R.legs[k] = L;
    });
    R.neck = byN('kb_neck'); R.tail = byN('kb_tail'); R.jockey = byN('kb_jockey'); R.root = byN('kb_horse') || byN('kb_horse_lo') || o;
    R.base = {}; [R.neck, R.tail, R.jockey, R.root].concat(...Object.values(R.legs).map(l => [l.up, l.lo, l.fe])).forEach(n => { if (n) R.base[n.uuid] = [n.rotation.x, n.rotation.y, n.rotation.z, n.position.y]; });
    return R;
  }
  const kbRot = (R, n, x, z) => { if (!n) return; const b = R.base[n.uuid]; n.rotation.x = b[0] + x; if (z != null) n.rotation.z = b[2] + z; };
  const kbSS = u => u * u * (3 - 2 * u), kbFr = v => ((v % 1) + 1) % 1;
  /* 歩き方（ひづめの通り道を決めて、脚の関節の角度を逆算する＝IK）
     ・接地中のひづめは地面に止まったまま、体の後ろへ流れる（滑らない）
     ・ひづめが浮いている間は、前脚はひざから下を後ろへたたみ、後ろ脚は飛節を曲げて体の下へ引き込む
     ・襲歩（ギャロップ）は 左後 → 右後 → 左前 → 右前 の順に着地して、最後に 4 本とも浮く（右手前） */
  const KBG = {
    2: { stride: 4.6, off: { hl: 0, hr: .13, fl: .33, fr: .46 }, duty: { f: .16, h: .18 }, reach: { f: .34, h: .26 }, lift: { f: .46, h: .3 }, scap: { f: .12, h: .05 }, flex: { f: 1.5, h: 1.1 } },
    1: { stride: 1.05, off: { hl: 0, fl: .25, hr: .5, fr: .75 }, duty: { f: .62, h: .62 }, reach: { f: .3, h: .22 }, lift: { f: .09, h: .09 }, scap: { f: .1, h: .05 }, flex: { f: .55, h: .45 } }
  };
  function kbLeg(L, pitch, by, gt, f, amp) {
    const fr = L.front, dty = gt.duty[fr ? 'f' : 'h'], sweep = dty * gt.stride * amp, reach = gt.reach[fr ? 'f' : 'h'] * amp;
    /* 体の座標（前, 下）で、付け根の真下を 0 として ひづめ（球節）の前後位置と高さ */
    let hf, hy, hoof = 0, flex = 0;
    if (f < dty) { const u = f / dty; hf = reach - sweep * u; hy = 0; hoof = (u > .7 ? (u - .7) / .3 : 0) * .55 - (u < .15 ? (1 - u / .15) * .12 : 0); }
    else { const u = (f - dty) / (1 - dty), e = kbSS(Math.min(1, u * 1.08)); hf = reach - sweep + sweep * e + Math.sin(Math.PI * u) * .05 * amp; hy = gt.lift[fr ? 'f' : 'h'] * amp * Math.pow(Math.sin(Math.PI * Math.pow(u, fr ? .75 : .9)), 1.2); flex = Math.sin(Math.PI * Math.min(1, u * 1.15)); }
    /* 地面（親の座標）→ 体（root）の座標へ。体は by だけ上下し pitch だけ前後に傾く */
    const fy = L.fh - hy, wf = L.top[0] + hf + .0, wd = fy;   /* wd：下向き座標で、地面の上の球節の位置（体が動かない時） */
    const c = Math.cos(-pitch), sn = Math.sin(-pitch);
    /* 親座標で (z, y) = (-wf, -wd + 0)。root は y に by 上がる → 体から見ると球節は by だけ下 */
    const zy = [-wf, -wd - by];
    const lz = zy[1] * sn + zy[0] * c, ly = zy[1] * c - zy[0] * sn;   /* Rx(-pitch) */
    let tf = -lz, td = -ly;
    /* 付け根も脚の振りに合わせて少し前後に動く（肩甲骨・腰） */
    const sw = Math.max(-1, Math.min(1, (hf) / .45)), sc = gt.scap[fr ? 'f' : 'h'] * amp;
    const T0 = L.top[0] + sw * sc, T1 = L.top[1] + Math.abs(sw) * sc * .25;
    if (L.up) { L.up.position.z = L.p0[1] - sw * sc; L.up.position.y = L.p0[0] - Math.abs(sw) * sc * .25; }
    let dx = tf - T0, dy = td - T1, D = Math.hypot(dx, dy); const Lmax = (L.L1 + L.L2) * .998, Lmin = Math.abs(L.L1 - L.L2) + .02;
    if (D > Lmax) { dx *= Lmax / D; dy *= Lmax / D; D = Lmax; } if (D < Lmin) { dx *= Lmin / D; dy *= Lmin / D; D = Lmin; }
    const ad = Math.atan2(dx, dy), al = Math.acos(Math.max(-1, Math.min(1, (L.L1 * L.L1 + D * D - L.L2 * L.L2) / (2 * L.L1 * D))));
    const au = fr ? ad + al : ad - al;   /* 前脚はひざが前、後ろ脚は飛節が後ろ */
    const kx = T0 + Math.sin(au) * L.L1, ky = T1 + Math.cos(au) * L.L1, alo = Math.atan2(T0 + dx - kx, T1 + dy - ky);
    const t1 = au - L.a1, t2 = alo - L.a2 - t1;
    /* ひづめ：接地中は地面と平行（蹴り出しで かかとが上がる）、浮いている間は球節を曲げて後ろへたたむ */
    const flat = -pitch - t1 - t2, t3 = f < dty ? flat - hoof : flat * (1 - Math.min(1, flex * 2)) - flex * gt.flex[fr ? 'f' : 'h'] * amp;
    L.up.rotation.x = t1; L.lo.rotation.x = t2; L.fe.rotation.x = t3;
  }
  /* 歩き方：gait 0 立ち・1 常歩（なみあし）・2 駈歩～襲歩（ギャロップ）。ph は 1 完歩ごとに 0→1 */
  function kbPose(R, gait, ph, amp) {
    const TAU = Math.PI * 2, gt = KBG[gait], rb = R.root ? R.base[R.root.uuid] : null;
    let pitch = 0, by = 0;
    if (gait === 2) {
      /* 後ろ脚で着地 → 前が上がる、前脚で着地 → 前が下がる。4 本とも浮く所で一番高い */
      pitch = Math.sin(TAU * (ph + .1)) * .06 * amp;
      const susp = kbFr(ph - .62) < .38 ? Math.sin(Math.PI * kbFr(ph - .62) / .38) : 0;
      by = (-.03 + susp * .06 + Math.sin(TAU * ph * 2) * .008) * amp;
      kbRot(R, R.neck, Math.sin(TAU * ph + 1.9) * .14 * amp - .06 * amp);
      kbRot(R, R.tail, -.7 * amp + Math.sin(TAU * ph) * .08, Math.sin(TAU * ph * .5) * .05);
      if (R.jockey) { kbRot(R, R.jockey, -pitch * .8 - .02 * amp); R.jockey.position.y = R.base[R.jockey.uuid][3] - by * .7 - Math.max(0, -by) * .5; }
    } else if (gait === 1) {
      pitch = Math.sin(TAU * ph * 2) * .01; by = -.035 + Math.sin(TAU * ph * 2 + .6) * .01;
      kbRot(R, R.neck, Math.sin(TAU * ph * 2) * .06); kbRot(R, R.tail, -.05, Math.sin(TAU * ph) * .08);
      if (R.jockey) { kbRot(R, R.jockey, 0); R.jockey.position.y = R.base[R.jockey.uuid][3]; }
    } else {
      kbRot(R, R.neck, Math.sin(ph * 1.3) * .06 - .03); kbRot(R, R.tail, 0, Math.sin(ph * 2.1) * .12);
      if (R.jockey) { kbRot(R, R.jockey, 0); R.jockey.position.y = R.base[R.jockey.uuid][3]; }
    }
    if (R.root && rb) { R.root.rotation.x = rb[0] + pitch; R.root.position.y = rb[3] + by; }
    for (const k in R.legs) {
      const L = R.legs[k]; if (!L.L1) continue;
      if (!gt) { L.up.rotation.x = 0; L.lo.rotation.x = 0; L.fe.rotation.x = 0; L.up.position.y = L.p0[0]; L.up.position.z = L.p0[1]; continue; }
      kbLeg(L, pitch, by, gt, kbFr(ph - gt.off[k]), gait === 2 ? amp : 1);
    }
  }
  kbPose.stride = g => KBG[g] ? KBG[g].stride : 1;

  /* ---------- ゲート（12 枠 ＋ 両端の塔） ---------- */
  function kbGate(T, P, path, n) {
    const g = new T.Group(), doors = [], s0 = -path.len;
    const p = path.at(s0 + .6, 0), yaw = Math.atan2(p[2], p[3]);
    for (let i = 0; i < n + 2; i++) {
      const lane = .8 + (i - 1) * .95, q = path.at(s0 + .6, lane);
      const o = (i === 0 || i === n + 1) ? P.get('kb_gate_end') : P.get('kb_gate_stall'); if (!o) continue;
      o.position.set(q[0] + p[2] * 0, 0, q[1]); o.rotation.y = yaw; g.add(o);
      if (i > 0 && i <= n) {
        o.traverse(m => { if (m.name === 'kb_gate_doorL' || m.name === 'kb_gate_doorR') doors.push([m, m.name === 'kb_gate_doorL' ? 1 : -1, m.rotation.y]); if (m.isMesh && m.name === 'kb_gate_num') m.material = new T.MeshBasicMaterial({ map: (tx => (tx.flipY = false, tx))(T2(artCanvas(128, 80, (x, w, h) => { x.fillStyle = KB_WAKU[KBM.wakuOf(i, n) - 1] === 0x1a1a1a ? '#1a1a1a' : '#' + KB_WAKU[KBM.wakuOf(i, n) - 1].toString(16).padStart(6, '0'); x.fillRect(0, 0, w, h); x.fillStyle = KB_WAKU_T[KBM.wakuOf(i, n) - 1]; x.font = '900 60px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i), w / 2, h / 2 + 2); }))), toneMapped: false }); });
      }
    }
    return { g, open(k) { doors.forEach(([d, s, b]) => { d.rotation.y = b + s * 1.5 * k; }); } };
  }

  /* ---------- 馬たちの動き（場内とテレビで共用） ----------
     t（レースの時刻）の決め方：締切前はパドックを歩く、本馬場入場からゲートの後ろ、発走から中継のとおり、そのあとはゆっくり止まる */
  function kbHerd(T, P, grp) {
    const H = { list: [], card: null, gate: null, gateId: -1 };
    function setup(card) {
      H.list.forEach(h => { grp.remove(h.hi); if (h.lo) grp.remove(h.lo); }); H.list = [];
      if (H.gate) { grp.remove(H.gate.g); H.gate = null; }
      H.card = card; if (!card || !P) return;
      card.entries.forEach((e, i) => {
        /* 近くは作り込んだ馬（kb_horse）、遠くは軽い馬（kb_horse_lo） */
        const hi = P.get('kb_horse'), lo = P.get('kb_horse_lo') || null; if (!hi) return;
        [hi, lo].forEach(o => { if (!o) return; kbDressHorse(T, o, e, card); o.rotation.order = 'YXZ'; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } }); grp.add(o); });
        if (lo) hi.visible = false;
        H.list.push({ o: lo || hi, hi, lo, RH: kbRig(hi), RL: lo ? kbRig(lo) : null, near: !lo, e, i });
      });
      const path = kbCourseOf(card); H.gate = kbGate(T, P, path, card.entries.length); grp.add(H.gate.g);
    }
    /* d を時刻 t の距離に。走り終わってからは減速して止まる */
    function sample(run, i, t) {
      const D = run.d[i], Ln = run.l[i], k = t / run.dt, n = D.length - 1;
      if (k <= 0) return [D[0], Ln[0], 0];
      if (k < n) { const a = Math.floor(k), f = k - a; return [D[a] + (D[a + 1] - D[a]) * f, Ln[a] + (Ln[a + 1] - Ln[a]) * f, (D[a + 1] - D[a]) / run.dt]; }
      const v0 = (D[n] - D[n - 1]) / run.dt, tt = (k - n) * run.dt, tau = 2.4;
      return [D[n] + v0 * tau * (1 - Math.exp(-tt / tau)), Ln[n], v0 * Math.exp(-tt / tau)];
    }
    H.sample = sample;
    /* now：サーバーの時刻（ms）。rt を渡すとレースの時刻をそれにする（リプレイ用） */
    H.update = function (now, run, rt, eye) {
      const card = H.card; if (!card || !H.list.length) return;
      const el = now - card.t0, T_ = card.T, path = kbCourseOf(card), lm = card.surf ? .8 : 1;
      const raceOn = run && run.id === card.id && (rt != null || now >= run.start);
      const sec = now / 1000;
      if (H.gate) H.gate.open(raceOn ? Math.min(1, ((rt != null ? rt * 1000 : now - run.start)) / 400) : 0);
      H.list.forEach(h => {
        let x, z, yaw, gait, ph, amp = 1;
        if (raceOn) {
          const t = rt != null ? rt : (now - run.start) / 1000, s = sample(run, h.i, t), sd = s[0] / run.L * path.len - path.len;
          const p = path.at(sd, s[1] * lm), p2 = path.at(sd + .8, s[1] * lm);
          x = p[0]; z = p[1]; yaw = Math.atan2(p2[0] - p[0], p2[1] - p[1]);
          const vw = s[2] / run.L * path.len; gait = vw > 2.2 ? 2 : vw > .25 ? 1 : 0; const wd = s[0] / run.L * path.len;   /* 実際に走った長さ（画面の単位）で脚を運ぶ＝ひづめが滑らない */
          ph = gait === 2 ? wd / KBG[2].stride + h.i * .13 : gait === 1 ? wd / KBG[1].stride : sec + h.i; amp = gait === 2 ? Math.min(1, vw / 6) : 1;
        } else if (el >= T_.post) {
          /* ゲートの後ろ → ゲートの中 */
          const k = Math.min(1, Math.max(0, (el - T_.gate) / 4000)), lane = .8 + h.i * .95, sd = -path.len - 4.5 + k * 4.5;
          const p = path.at(sd, lane * lm); x = p[0]; z = p[1]; yaw = Math.atan2(p[2], p[3]);
          gait = k > 0 && k < 1 ? 1 : 0; ph = gait ? (sd + path.len + 4.5) / KBG[1].stride : sec + h.i;
        } else {
          /* パドックを周回（右回り） */
          const pd = KBC.pad, per = Math.PI * (pd.rx + pd.rz), u = ((-(sec * 1.4) / per + h.i / card.entries.length) % 1 + 1) % 1, a = u * Math.PI * 2;
          x = pd.x + Math.cos(a) * pd.rx; z = pd.z + Math.sin(a) * pd.rz; yaw = Math.atan2(Math.sin(a) * pd.rx, -Math.cos(a) * pd.rz);
          gait = 1; ph = sec * 1.4 / KBG[1].stride + h.i * .37;
        }
        if (h.lo && eye) { const d2 = (eye.x - x) * (eye.x - x) + (eye.z - z) * (eye.z - z), near = h.near ? d2 < 26 * 26 : d2 < 20 * 20; if (near !== h.near) { h.near = near; h.hi.visible = near; h.lo.visible = !near; } }
        const O = h.near ? h.hi : h.lo, R = h.near ? h.RH : h.RL; h.o = O;
        O.position.set(x, 0, z); O.rotation.y = yaw;
        kbPose(R, gait, ph, amp);
        if (R.jockey) R.jockey.visible = raceOn || el >= T_.close - 30000;   /* 締切 30 秒前に騎乗 */
      });
    };
    H.setup = setup;
    return H;
  }
  /* 今の並び（先頭から）と、それぞれの位置 */
  function kbOrderAt(run, t) {
    if (!run) return [];
    const o = run.d.map((D, i) => { const k = Math.min(D.length - 1, Math.max(0, t / run.dt)), a = Math.floor(k), f = k - a; return [i, a + 1 < D.length ? D[a] + (D[a + 1] - D[a]) * f : D[a]]; });
    return o.sort((a, b) => b[1] - a[1]);
  }
  function kbFinishT(run) { return run.d.map(D => { const k = D.findIndex(v => v >= run.L); return k <= 0 ? 999 : (k - 1 + (run.L - D[k - 1]) / Math.max(.001, D[k] - D[k - 1])) * run.dt; }); }

  /* ======================================================================
     ボートレース「JISSEN 水上スタジアム」：水面・大時計・ターンマーク・艇とレーサー・スタンド・ピット
     （会場・艇・選手はどれもオリジナル。レースの位置はサーバーから届く。コースの形は server/boatMath.js の BTM.at）
     ====================================================================== */
  const BW = -1.5, BB = 1.75;   /* 水面の高さ・艇の大きさの倍率 */
  const BT_COL = [0xf4f4f4, 0x1a1a1e, 0xd8201c, 0x1c54d8, 0xf6cf14, 0x189a46], BT_CSS = ['#f4f4f4', '#1a1a1e', '#d8201c', '#1c54d8', '#f6cf14', '#189a46'], BT_TX = ['#1a1a1e', '#fff', '#fff', '#fff', '#1a1a1e', '#fff'];
  const btSm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* 夜の水面：まわりの景色（空・街・照明）を 1 回だけ写し取った映り込みを、さざ波でゆらして見せる */
  const BTU = { env: { value: null }, on: { value: 0 }, line: { value: 0 }, win: { value: { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } } } };
  function btWater(T) {
    const low = window.YG_LOW; return new T.ShaderMaterial({ uniforms: { uT: KBT, env: BTU.env, eOn: BTU.on, ln: BTU.line, win: BTU.win }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, eOn, ln; uniform samplerCube env; uniform vec3 win; varying vec3 vW;\n${KB_NZ}
      float wv(vec2 p){ float a = 0.; vec2 d = vec2(.8, .6); float f = .32, m = .5; for (int i = 0; i < ${low ? 4 : 6}; i++) { a += m * (1. - abs(sin(dot(p, d) * f + uT * (1.1 + float(i) * .37) + 1.7 * kn(vec3(p * f * .35, float(i)))))); d = vec2(d.x * .36 - d.y * .93, d.x * .93 + d.y * .36); f *= 1.9; m *= .56; } return a; }
      vec3 en(vec3 r){ r.y = max(r.y, .012); return textureCube(env, r).rgb; }
      void main(){ vec2 p = vW.xz; vec3 V = cameraPosition - vW; float ds = length(V); V /= ds; float e = .10 + ds * .004, k = 1. / (1. + ds * .010); float h = wv(p), hx = wv(p + vec2(e, 0.)), hz = wv(p + vec2(0., e)); vec3 n = normalize(vec3((h - hx) / e * .24 * k, 1., (h - hz) / e * .24 * k));
        vec3 r = reflect(-V, n); float f = .05 + .95 * pow(1. - max(0., dot(n, V)), 4.); vec3 sky = eOn > .5 ? (en(r) * .4 + en(vec3(r.x, r.y * .45, r.z)) * .3 + en(vec3(r.x, r.y * 2.0 + .03, r.z)) * .3) * 1.5 : vec3(.03, .05, .12);
        float big = kn(vec3(p * .05, uT * .05)), in2 = smoothstep(130., 60., abs(p.x + 8.)) * smoothstep(-100., -86., p.y); vec3 deep = mix(vec3(.002, .010, .026), vec3(.004, .105, .140) * (.55 + .8 * h * big + .35 * big), in2);
        vec3 c = mix(deep, sky, clamp(f, 0., 1.)); vec3 F1 = normalize(vec3(-60., 40., -60.)), F2 = normalize(vec3(70., 40., -50.)); c += vec3(.85, .95, 1.) * (pow(max(0., dot(r, F1)), 420.) + pow(max(0., dot(r, F2)), 420.)) * .55 * in2;
        float q = abs(p.x + 30.); c += vec3(1., .36, .05) * (exp(-q * 1.6) * .9 + exp(-q * .28) * .22) * (.5 + .8 * h) * ln * step(-95., p.y); c += win * (.25 + .5 * h) * in2 * .5;
        float wall = smoothstep(1.4, 0., abs(p.y + .2)) + smoothstep(1.4, 0., abs(p.y + 94.5)); c += vec3(.25, .45, .55) * wall * smoothstep(.2, .55, kn(vec3(p * 3., uT * .5)) * kn(vec3(p * 1.1, uT * .3))) * .7;
        c = mix(c, vec3(.020, .024, .060), smoothstep(160., 900., ds) * .7); c = c / (1. + c * .35); gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.); }` });
  }
  /* 灯りの粒：位置・大きさ・色・またたき方をまとめて 1 回で描く */
  function btLamps(T, L, g) {
    const n = L.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), Q = new Float32Array(n * 3), c = new T.Color(); L.forEach(([x, y, z, s, col, ph, md], i) => { P.set([x, y, z], i * 3); c.set(col).convertSRGBToLinear(); C.set([c.r, c.g, c.b], i * 3); Q.set([s, ph || 0, md || 0], i * 3); }); const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('aC', new T.BufferAttribute(C, 3)); b.setAttribute('q', new T.BufferAttribute(Q, 3));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, uniforms: { uT: KBT, uH: BTL.h, uK: BTL.k, uG: BTL.g }, vertexShader: 'attribute vec3 aC, q; varying vec3 vC; uniform float uT, uH, uK; void main(){ vec3 p = position; float b = 1.; if (q.z > 3.5) { p.x += sin(uT * 5. + q.y) * .28 * (.35 + uK); p.y += abs(sin(uT * 5. + q.y)) * .30 * uK; b = .55 + .6 * uK; } else if (q.z > 2.5) b = .25 + .95 * step(.5, fract(uT * .9 + q.y)); else if (q.z > 1.5) b = .15 + 1.1 * pow(.5 + .5 * sin(uT * 2.2 - q.y), 3.); else if (q.z > .5) b = .75 + .35 * sin(uT * 3. + q.y * 9.); vC = aC * b; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(q.x * uH / max(.5, -v.z), 1.6, 260.); }', fragmentShader: 'varying vec3 vC; uniform float uG; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.; if (r > 1.) discard; float a = pow(1. - r, 2.4) * .75 + smoothstep(.26, .08, r) * 1.2; vec3 c = vC * a; gl_FragColor = vec4(uG > .5 ? pow(c, vec3(1. / 2.2)) * min(1., a * 1.4) : c, 1.); }' }), o = new T.Points(b, m); o.frustumCulled = false; o.renderOrder = 6; g.add(o); return o;
  }
  const BTL = { h: { value: 700 }, k: { value: 0 }, g: { value: 1 } };
  /* ---------- 艇：断面をつないだ船体・カウル・ハンドル・モーター・番号の旗 ---------- */
  function btBoatGeo(T, no) {
    const G = kbGeo(T), wh = 0xf2f4f2, col = BT_COL[no - 1], dk = 0x23272b, wd = 0xc9a26a;
    /* 断面：[前後 z, 半幅, 底の高さ, 角の高さ, 甲板の高さ] */
    const S = [[-1.42, .60, .0, .10, .34], [-.9, .665, .0, .10, .36], [-.2, .668, .0, .11, .38], [.35, .655, .015, .13, .40], [.75, .60, .05, .17, .41], [1.05, .50, .11, .23, .40], [1.28, .34, .20, .29, .385], [1.44, .12, .29, .33, .37]];
    const N3 = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(x => x / l); };
    const Q = (a, b, c, d, k, out) => { let n = N3(a, b, c); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { n = n.map(x => -x); G.quad(a, d, c, b, n, k); } else G.quad(a, b, c, d, n, k); };
    for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; for (const s of [-1, 1]) { const P = (q, j) => [[0, q[2], q[0]], [s * q[1] * .78, q[2] + .01, q[0]], [s * q[1], q[3], q[0]], [s * q[1] * 1.0, q[4] - .05, q[0]], [s * q[1] * .94, q[4], q[0]]][j]; Q(P(a, 0), P(a, 1), P(b, 1), P(b, 0), wd, [0, -1, 0]); Q(P(a, 1), P(a, 2), P(b, 2), P(b, 1), wd, [s, -.5, 0]); Q(P(a, 2), P(a, 3), P(b, 3), P(b, 2), i % 1 ? wh : col, [s, 0, 0]); Q(P(a, 3), P(a, 4), P(b, 4), P(b, 3), wh, [s, .6, 0]);
      /* 甲板（前半は閉じ、後ろは座る所をあけて床を低く） */
      if (a[0] >= .30) Q([0, a[4] + .015, a[0]], P(a, 4), P(b, 4), [0, b[4] + .015, b[0]], wh, [0, 1, 0]); else { const m = q => [s * q[1] * .60, q[4], q[0]], f = q => [s * q[1] * .60, .07, q[0]]; Q(m(a), P(a, 4), P(b, 4), m(b), wh, [0, 1, 0]); Q(f(a), m(a), m(b), f(b), dk, [-s, 0, 0]); Q([0, .07, a[0]], f(a), f(b), [0, .07, b[0]], 0x3a3f44, [0, 1, 0]); } } }
    { const a = S[0]; Q([-a[1], .10, a[0]], [a[1], .10, a[0]], [a[1] * .94, a[4], a[0]], [-a[1] * .94, a[4], a[0]], wh, [0, 0, -1]); Q([-a[1] * .78, 0, a[0]], [a[1] * .78, 0, a[0]], [a[1], .10, a[0]], [-a[1], .10, a[0]], wd, [0, 0, -1]); Q([-.4, .07, .34], [.4, .07, .34], [.4, .40, .34], [-.4, .40, .34], wh, [0, 0, -1]); }
    /* 甲板の色の帯・カウル（風よけ） */
    [[-.34, -.20], [.20, .34]].forEach(([x0, x1]) => Q([x0, .425, .42], [x1, .425, .42], [x1 * .72, .424, 1.06], [x0 * .72, .424, 1.06], col, [0, 1, 0]));
    const cw = [[.92, .02, .02], [.78, .20, .10], [.58, .28, .20], [.38, .31, .26], [.24, .31, .265]]; for (let i = 0; i < cw.length - 1; i++) { const a = cw[i], b = cw[i + 1], ar = (q, t) => { const w = q[1], h = q[2], u = t * Math.PI; return [Math.cos(u) * w, .415 + Math.sin(u) * h, q[0]]; }; for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, mid = (t0 + t1) / 2 * Math.PI; Q(ar(a, t0), ar(a, t1), ar(b, t1), ar(b, t0), i === 1 ? col : wh, [Math.cos(mid), Math.sin(mid) + .2, .3]); } }
    /* ハンドル・スロットル */
    G.limb([[0, .50, .30], [0, .62, .10]], [.018, .018], 6, dk); { const R = .13, c = [0, .63, .09]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, p = q => [c[0] + Math.cos(q) * R, c[1] + Math.sin(q) * R * .72, c[2] - Math.sin(q) * R * .55]; G.limb([p(a), p(b)], [.012, .012], 5, dk); } } G.limb([[-.30, .40, .02], [-.31, .54, -.02]], [.012, .016], 5, 0xb8bec4, 0xd8201c);
    /* モーター：カウル・フライホイール・排気管・ギヤケース・ペラ */
    G.limb([[0, .28, -1.46], [0, .62, -1.46]], [.12, .12], 8, 0x2c3136); G.blob(0, .74, -1.47, .15, .15, .18, 0x8f979d); G.limb([[0, .80, -1.47], [0, .885, -1.47], [0, .89, -1.47]], [.13, .125, .02], 12, 0xc4cacf, 0xe4e8ea); G.limb([[.10, .62, -1.52], [.20, .50, -1.62], [.18, .16, -1.66]], [.035, .04, .034], 7, 0x6a5a48); G.limb([[0, .30, -1.50], [0, -.18, -1.52]], [.06, .045], 7, 0x9aa2a8); G.limb([[0, -.18, -1.40], [0, -.18, -1.66]], [.035, .055], 7, 0x9aa2a8); [0, 2.09, 4.19].forEach(a => Q([0, -.18, -1.68], [Math.cos(a) * .10, -.18 + Math.sin(a) * .10, -1.66], [Math.cos(a + .7) * .10, -.18 + Math.sin(a + .7) * .10, -1.70], [0, -.18, -1.69], 0xc8923a, [0, 0, -1])); G.limb([[-.24, .34, -1.44], [.24, .34, -1.44]], [.03, .03], 6, dk);
    /* 前の旗ざお */
    G.limb([[0, .40, 1.18], [0, .86, 1.12]], [.010, .008], 5, 0xd8dde0); return G.make();
  }
  /* レーサー：ひざ立ちの脚（艇に固定）と、上半身（ターンで立ち上がる） */
  function btRacerGeo(T, no, hue) {
    const L = kbGeo(T), U = kbGeo(T), c = BT_COL[no - 1], tr = [0xd8201c, 0xf6cf14, 0x1c54d8, 0x18a058, 0xf08a1c, 0x8a2ab8, 0x48b4f0, 0xf27fb0, 0x202428, 0xe8e8ea, 0x7a1424, 0x14305a][hue], gl = 0x1c1f23, wh = 0xeef0ee;
    [-1, 1].forEach(s => { L.limb([[s * .12, .14, -.72], [s * .15, .16, -.42], [s * .14, .20, -.20]], [.055, .075, .085], 8, wh, wh); L.limb([[s * .14, .20, -.20], [s * .13, .38, -.44], [s * .10, .46, -.58]], [.09, .11, .13], 9, tr, wh); L.blob(s * .12, .13, -.80, .06, .06, .11, gl); });
    /* 胴（番号色の勝負服）・ジャケット・腕・手袋・ヘルメット・シールド */
    U.blob(0, .52, -.58, .185, .15, .17, wh); U.limb([[0, .50, -.58], [0, .66, -.40], [0, .84, -.20]], [.17, .20, .185], 12, c, c); U.blob(0, .82, -.21, .21, .13, .15, c); U.limb([[0, .60, -.50], [0, .80, -.25]], [.215, .222], 12, 0x2a3036, c);
    [-1, 1].forEach(s => { U.blob(s * .20, .84, -.19, .085, .085, .085, tr); U.limb([[s * .21, .83, -.18], [s * .30, .66, -.08], [s * (s < 0 ? .27 : .11), .60, .06]], [.075, .062, .045], 8, c, tr); U.blob(s < 0 ? -.29 : .11, .58, .08, .05, .05, .06, gl); });
    U.limb([[0, .90, -.18], [0, 1.0, -.13]], [.07, .07], 8, 0xf0c8a0); U.blob(0, 1.08, -.10, .150, .160, .185, c); U.limb([[0, 1.045, .055], [0, 1.045, .085]], [.105, .085], 10, 0x14181c, 0x2a4a68); U.blob(0, .985, .045, .085, .05, .06, tr); U.limb([[-.02, 1.235, -.22], [-.02, 1.245, 0]], [.02, .02], 5, tr);
    return [L.make(), U.make()];
  }
  const btFlagTex = T => rmTex(T, 'btflags', 768, 128, (x, w, h) => { for (let i = 0; i < 6; i++) { x.fillStyle = BT_CSS[i]; x.fillRect(i * 128, 0, 128, 128); mtText(x, String(i + 1), i * 128 + 64, 68, 108, BT_TX[i], 'center', 900, 'Arial'); } });
  const btSoft = T => rmTex(T, 'btsoft', 128, 128, (x) => { const R = seedR('sp'); for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = R() * 34, X = 64 + Math.cos(a) * r, Y = 64 + Math.sin(a) * r, q = 8 + R() * 18, g = x.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });
  /* ---------- 6 艇の動き ---------- */
  function btFleet(T, grp0) {
    const grp = new T.Group(), out0 = {}; grp0.add(grp);
    const mat = kbMt(T, { vertexColors: true, roughness: .34, side: T.DoubleSide, envMapIntensity: .8 }), cl = kbMt(T, { vertexColors: true, roughness: .62, side: T.DoubleSide, envMapIntensity: .4 }), fm = mtBasic(T, { map: btFlagTex(T), side: T.DoubleSide }), list = [];
    for (let i = 0; i < 6; i++) { const o = new T.Group(), b = new T.Group(); o.add(b); b.scale.setScalar(BB); const hull = new T.Mesh(btBoatGeo(T, i + 1), mat); hull.castShadow = true; b.add(hull); const fg = new T.PlaneGeometry(.34, .26, 5, 1); { const u = fg.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (i + u.getX(k)) / 6); } const fl = new T.Mesh(fg, fm); fl.position.set(0, .74, .94); fl.rotation.y = Math.PI / 2; b.add(fl); const up = new T.Group(); b.add(up); grp.add(o); list.push({ o, b, fl, up, legs: null, m: 0, yaw: 0, hue: -1 }); }
    /* 艇番の色の光：水面ににじむ輪と、へさきの灯り。夜でもどの艇かひと目でわかる */
    const gt = rmTex(T, 'btglow', 256, 256, x => { const q = x.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); }), GC = [0xdfeaff, 0x7a5cff, 0xff2a20, 0x2a7cff, 0xffc814, 0x20e070]; out0.lights = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), mtBasic(T, { map: gt, color: GC[i], transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.scale.set(6.4, 10.5, 1); m.renderOrder = 1; grp.add(m); const h = new T.Mesh(new T.SphereGeometry(.06, 8, 6), mtBasic(T, { color: 0xffffff })); h.position.set(0, .46, 1.36); list[i].b.add(h); out0.lights.push(m); }
    /* 航跡（リボン 6 本を 1 つに）・水しぶき（点） */
    const K = window.YG_LOW ? 34 : 56, wg = new T.BufferGeometry(), wp = new Float32Array(6 * K * 2 * 3), wa = new Float32Array(6 * K * 2 * 2), ix = []; for (let b = 0; b < 6; b++) for (let k = 0; k < K; k++) { const q = (b * K + k) * 2; wa[q * 2] = 0; wa[q * 2 + 1] = k / (K - 1); wa[q * 2 + 2] = 1; wa[q * 2 + 3] = k / (K - 1); if (k < K - 1) ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } wg.setAttribute('position', new T.BufferAttribute(wp, 3)); wg.setAttribute('uv', new T.BufferAttribute(wa, 2)); wg.setIndex(ix);
    const wm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: KBT }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vW;\n${KB_NZ} void main(){ float e = abs(vU.x * 2. - 1.), n = kn(vec3(vW.xz * 1.6, uT * .7)) * .6 + kn(vec3(vW.xz * 4.5, uT)) * .4, k = vU.y; float a = smoothstep(1., .55, e) * smoothstep(k * .60 + .02, k * .60 + .34, n) * (1. - smoothstep(.55, 1., k)); a = max(a, smoothstep(.10, .0, abs(e - .82)) * (1. - k) * .55 * step(.02, k)); if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.62, .80, .92), vec3(.86, .95, 1.), a), a * (.74 - vU.y * .34)); }` }), wk = new T.Mesh(wg, wm); wk.frustumCulled = false; wk.renderOrder = 2; grp.add(wk);
    const SN = window.YG_LOW ? 26 : 54, sg = new T.BufferGeometry(), sp = new Float32Array(6 * SN * 3), sa = new Float32Array(6 * SN * 2); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('q', new T.BufferAttribute(sa, 2)); const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: btSoft(T) }, uH: { value: 700 } }, vertexShader: 'attribute vec2 q; varying float a; uniform float uH; void main(){ a = q.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(160., q.x * uH / max(.5, -p.z)); }', fragmentShader: 'uniform sampler2D map; varying float a; void main(){ float t = texture2D(map, gl_PointCoord).a; if (t * a < .01) discard; gl_FragColor = vec4(.95, .98, 1., t * a); }' }), sm2 = new T.Points(sg, sm); sm2.frustumCulled = false; sm2.renderOrder = 3; grp.add(sm2); const rs = Array.from({ length: SN }, (_, i) => [Math.sin(i * 91.7) * .5 + .5, Math.sin(i * 47.3 + 2) * .5 + .5, Math.sin(i * 23.9 + 5) * .5 + .5]);
    const setup = c => c.entries.forEach((e, i) => { const q = list[i]; if (q.hue === e.hue) return; q.hue = e.hue; if (q.legs) { q.b.remove(q.legs); q.up.remove(q.torso); q.legs.geometry.dispose(); q.torso.geometry.dispose(); } const [a, b] = btRacerGeo(T, i + 1, e.hue); q.legs = new T.Mesh(a, cl); q.torso = new T.Mesh(b, cl); q.torso.castShadow = true; q.b.add(q.legs); q.up.add(q.torso); });
    const out = {}, pit = i => [-104 + i * 5.2, -88.5, 0, 1], bez = (A, B, C, D, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };
    /* 時刻 t（スタートからの秒）の、艇 i の位置 [x, z]。el はレースの始まりからの秒 */
    function P(i, t, el, run, C) {
      if (out.ext) return out.ext.at(i, out.now - t);
      const V = BTM.CO.V, goIn = (x, z, lane, u) => [x, z];
      const back = (s, lane, i2) => { const e = BTM.LAP * 0 + BTM.A1 + BTM.TURN, k = s - e; if (k < 60) return BTM.at(s, lane); const p = BTM.at(e + 60, lane), g = Math.min(1, (k - 60) / 90), q = pit(i2), r = bez([p[0], p[1]], [p[0] - 34, p[1]], [q[0], q[1] + 26], q, btSm(0, 1, g) * .5 + g * .5); return r; };
      if (el < 72) { const u = el - 8 - i * 1.5; if (u <= 0) return pit(i); const D = 13; if (u < D) return bez(pit(i), [-168 - i, -92], [-196, BTM.CO.zN + 6], [BTM.CO.x0 - 95, BTM.CO.zN + 6], u / D); const s = -95 + 17.5 * (u - D); return s < BTM.LAP ? BTM.at(s, 6) : back(s - BTM.LAP, 6, i); }
      if (!run || t < -26) return pit(i); const c = run.course.indexOf(i), lane = 2.4 + c * 3.5, T0 = -run.st[i];
      if (t < 0) { const q = BTM.before(c, t + T0), w = BTM.run(c), a = -26 + c * .35, b = a + 13.5; if (t < a) return pit(i); if (t < b) { const u = (t - a) / (b - a); return bez(pit(i), [-172 - c * 3, -92], [-206 - c * 3, BTM.CO.zN + lane], [BTM.CO.x0 - w.d - 6, BTM.CO.zN + lane], u * (1.6 - .6 * u)); } if (q <= -w.d + .01) return [BTM.CO.x0 - w.d - 6 + 6 * btSm(b, b + 5, t), BTM.CO.zN + lane]; return BTM.at(q, lane); }
      const D = run.d[i], L = run.l[i], n = D.length, k = t / run.dt; if (k < n - 1) { const j = Math.floor(k), f = k - j; return BTM.at(D[j] + (D[j + 1] - D[j]) * f, L[j] + (L[j + 1] - L[j]) * f); }
      const te = (n - 1) * run.dt, s = D[n - 1] + 15 * (t - te) - BTM.LEN; return s < 0 ? BTM.at(s + BTM.LEN, L[n - 1]) : back(s, L[n - 1] + (6 - L[n - 1]) * Math.min(1, (t - te) / 4), i);
    }
    const pos = []; Object.assign(out, { list, pos, setup, lead: 0, now: 0, grp });
    out.update = (now, dt, c, run) => {
      if (!c) { list.forEach((q, i) => { const p = pit(i); q.o.position.set(p[0], BW, p[1]); }); return; }
      const el = (now - c.t0) / 1000, t = el - c.T.start / 1000, r = run && run.id === c.id ? run : null; out.now = t; sm.uniforms.uH.value = innerHeight * .9; let lead = -1e9;
      for (let i = 0; i < 6; i++) { const q = list[i], a = P(i, t, el, r, c), b = P(i, t - .12, el - .12, r, c), z = P(i, t + .22, el + .22, r, c); const vx = (a[0] - b[0]) / .12, vz = (a[1] - b[1]) / .12, sp = Math.hypot(vx, vz), h0 = Math.atan2(vx, vz), h1 = Math.atan2(z[0] - a[0], z[1] - a[1]); let dh = h1 - h0; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); const turn = sp > 6 ? Math.max(-1, Math.min(1, dh / .22 / .95)) : 0; q.m += (Math.abs(turn) - q.m) * Math.min(1, dt * 6); const k = Math.min(1, sp / 21), T0 = KBT.value;
        q.o.position.set(a[0], BW + .05 + k * .10 + Math.sin(T0 * 1.7 + i) * .05 * (1 - k) + Math.abs(Math.sin(T0 * 13 + i * 2)) * .05 * k, a[1]); if (sp > .6) { let y = h0 + turn * .34, d = y - q.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); q.yaw += d * Math.min(1, dt * 12); } else if (el < 4 && !out.ext) q.yaw = 0; if (out.ext) { q.yaw = out.ext.h(i); q.m = out.ext.m(i); } q.o.rotation.y = q.yaw; q.b.rotation.set(-.035 * k - Math.abs(turn) * .03 + Math.sin(T0 * 15 + i * 3) * .012 * k, 0, -turn * .20 + Math.sin(T0 * 1.3 + i) * .03 * (1 - k));
        { const L = out0.lights[i]; L.position.set(a[0] - Math.sin(q.yaw) * .6, BW + .07 + i * .002, a[1] - Math.cos(q.yaw) * .6); L.rotation.y = q.yaw; }
        q.up.position.set(turn * -.30 * q.m + (turn > 0 ? .10 : 0) * 0, .20 * q.m, .06 * k + .04 * q.m); q.up.rotation.set(.10 * k - .30 * q.m, 0, turn * -.30); { const f = q.fl.geometry.attributes.position; for (let v = 0; v < f.count; v++) { const X = f.getX(v) + .17; f.setZ(v, Math.sin(T0 * 16 - X * 14 + i) * .05 * X / .34 * (.3 + k)); } f.needsUpdate = true; }
        pos[i] = { x: a[0], z: a[1], vx, vz, sp, turn }; if (r && t >= 0) { const D = r.d[i], g = D[Math.min(D.length - 1, Math.floor(t / r.dt))]; if (g > lead && !r.F.includes(i + 1)) { lead = g; out.lead = i; } }
        /* 航跡 */
        const sX = Math.sin(q.yaw), cX = Math.cos(q.yaw), step = .17; let pr = a; for (let j = 0; j < K; j++) { const p = j ? P(i, t - j * step, el - j * step, r, c) : [a[0] - sX * 1.4 * BB, a[1] - cX * 1.4 * BB]; let dx = pr[0] - p[0], dz = pr[1] - p[1]; const l = Math.hypot(dx, dz), v = l / step, w = Math.min(1, v / 9) * (.55 + j / K * 3.0) * (1 + Math.abs(turn) * .5); if (l > .01) { dx /= l; dz /= l; } const o = (i * K + j) * 6; wp[o] = p[0] - dz * w; wp[o + 1] = BW + .04 + i * .003; wp[o + 2] = p[1] + dx * w; wp[o + 3] = p[0] + dz * w; wp[o + 4] = BW + .04 + i * .003; wp[o + 5] = p[1] - dx * w; pr = p; if (j && l > 12) { wp[o] = wp[o + 3]; wp[o + 2] = wp[o + 5]; } }
        /* しぶき：後ろへ上がる尾と、ターンの外へ広がる幕 */
        for (let j = 0; j < SN; j++) { const s = rs[j], life = .35 + s[0] * .5, age = ((T0 / life + s[1]) % 1) * life, bo = P(i, t - age, el - age, r, c), o = i * SN + j, u = age / life, on = Math.min(1, Math.max(0, (sp - 5) / 11)); const side = j % 3 === 0; const ox = side ? (s[2] < .5 ? -1 : 1) * .6 * BB : 0, bk = side ? .3 : 1.55, X = bo[0] - sX * bk * BB + cX * ox, Z = bo[1] - cX * bk * BB - sX * ox, vy = side ? 1.4 + s[0] * 1.6 + Math.abs(turn) * 3.4 : 3.0 + s[2] * 2.6, vs = side ? Math.sign(ox) * (1.6 + 1.8 * s[1]) - turn * 5 * s[2] : (s[1] - .5) * 1.2 - turn * 5.5 * s[0], back = side ? 1 : -3 * s[0]; sp_(o, X + cX * vs * age + sX * back * age, BW + .25 + vy * age - 5.2 * age * age, Z - sX * vs * age + cX * back * age, (.5 + u * 1.5) * (1 + Math.abs(turn) * .5), on * (1 - u) * .62); } }
      function sp_(o, x, y, z, s, a) { sp[o * 3] = x; sp[o * 3 + 1] = Math.max(BW, y); sp[o * 3 + 2] = z; sa[o * 2] = s; sa[o * 2 + 1] = a; }
      wg.attributes.position.needsUpdate = sg.attributes.position.needsUpdate = sg.attributes.q.needsUpdate = true;
    }; return out;
  }
  /* ---------- 夜の会場：客船のスタンド・光のアーチ・1 マーク観戦デッキ・照明塔・港の夜景 ---------- */
  function btVenue(T, g, r, box) {
    const low = window.YG_LOW, R = kbRnd(909), PI = Math.PI, out = { hide: [] }, LG = [], lp = (x, y, z, s, c, ph, md) => LG.push([x, y, z, s, c, ph, md]), X0 = BTM.CO.x0, zc = BTM.CO.zN - BTM.CO.R;
    /* 空：夕焼けの残りと星と月 */
    const sky = new T.Mesh(new T.SphereGeometry(1300, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uT: KBT, uG: BTL.g }, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT, uG; varying vec3 vP;\n${KB_NZ} void main(){ vec3 d = normalize(vP); float h = max(0., d.y); float w = .5 + .5 * dot(normalize(vec3(d.x, 0., d.z)), normalize(vec3(-.75, 0., -.66))); vec3 c = mix(vec3(.030, .030, .085), vec3(.0035, .006, .024), smoothstep(0., .55, h)); c += vec3(.62, .16, .16) * pow(w, 5.) * exp(-h * 9.) * .75 + vec3(.95, .42, .12) * pow(w, 10.) * exp(-h * 22.) * .9 + vec3(.10, .06, .22) * exp(-h * 5.);
      vec3 q = floor(d * 240.); float s = kh(q), s2 = kh(q + 7.3); c += vec3(.8, .9, 1.) * step(.9968, s) * smoothstep(.10, .45, h) * (.35 + .65 * s2) * (.6 + .4 * sin(uT * 2. + s2 * 60.)); vec3 md = normalize(vec3(.42, .46, -.78)); float m = dot(d, md); c += vec3(1., .96, .84) * (smoothstep(.99925, .99945, m) * (.72 + .35 * kn(d * 90.)) + pow(max(0., m), 700.) * .28 + pow(max(0., m), 40.) * .035);
      vec2 p = d.xz / (h + .18); float cl = smoothstep(.50, .78, kn(vec3(p * 1.3 + uT * .004, 3.)) * .6 + kn(vec3(p * 3.1, 9.)) * .4) * smoothstep(.03, .2, h); c = mix(c, vec3(.050, .040, .090) + vec3(.30, .10, .10) * pow(w, 4.) * exp(-h * 5.) + vec3(.16, .15, .14) * pow(max(0., m), 14.), cl * .6); gl_FragColor = vec4(uG > .5 ? pow(c, vec3(1. / 2.2)) : c, 1.); }` })); sky.renderOrder = -10; g.add(sky);
    const wat = new T.Mesh(new T.PlaneGeometry(2400, 1400), btWater(T)); wat.rotation.x = -PI / 2; wat.position.set(0, BW, -699.8); g.add(wat); out.hide.push(wat);
    /* 材質ごとの入れ物。Nb/Nw/No/Np/Ng は光る線（ネオン） */
    const C = MB(), D = MB(), W = MB(), O = MB(), Nv = MB(), Ye = MB(), Gl = MB(), St = MB(), Go = MB(), Wn = MB(), Nb = MB(), Nw = MB(), No = MB(), Np = MB(), Rd = MB();
    /* 床：ぬれた色の木のデッキ */
    const wd = rmTex(T, 'btdk', 1024, 1024, (x, w, h, Q) => { for (let i = 0; i < 16; i++) { let y = -Q() * 500; while (y < h) { const l = 380 + Q() * 300; rmPlank(x, i * 64, y, 63, l, 20 + Q() * 8, 26 + Q() * 10, 17 + Q() * 9, Q, true); y += l + 2; } x.fillStyle = '#080605'; x.fillRect(i * 64 - 2, 0, 4, h); } }), fl = MB(), fq = (a, b, c, d, y) => fl.quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], [0, 1, 0], [[a / 3.2, -b / 3.2], [c / 3.2, -b / 3.2], [c / 3.2, -d / 3.2], [a / 3.2, -d / 3.2]]); fq(-82, .2, 63, 13.6, 0); fq(42, -8.6, 58, .2, 0); const ft = rmRep(wd.clone(), 1, 1); ft.needsUpdate = true; const fm = kbMt(T, { map: ft, color: 0xd8d0cc, roughness: .26, metalness: .05, envMapIntensity: 1.2 }); fl.mesh(T, fm, g); C.box(0, -.03, 36, 300, .04, 45); C.box(-116, -.02, 7, 68, .03, 14); C.box(92, -.02, 7, 58, .03, 14); C.box(-10, -.05, -122, 300, .06, 54); out.wet = [fm];
    /* 岸壁・桟橋・青い光の線・ガラスの手すり */
    C.box(0, -1.4, .55, 260, 2.74, .7); C.box(0, -1.4, -95.3, 300, 2.8, .7); for (let x = -128; x < 129; x += 4) if (x < 41 || x > 59) D.box(x, -.95, .16, .34, 1.3, .16); for (let i = 0; i < 4; i++) for (const x of [42.6, 57.4]) D.box(x, -1.3, -1 - i * 2.4, .42, 2.5, .42); D.box(50, -.16, -4.2, 16, .24, 8.8);
    const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.2)), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let i = 0; i <= n; i++) St.box(x0 + ux * L * i / n, .52, z0 + uz * L * i / n, .05, 1.04, .05); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = Math.abs(ux) > .5; Gl.box(cx, .54, cz, hx ? L : .014, .78, hx ? .014 : L); St.box(cx, 1.05, cz, hx ? L : .09, .05, hx ? .09 : L); Nb.box(cx, .985, cz, hx ? L : .03, .025, hx ? .03 : L); Nb.box(cx, .03, cz + (hx ? .16 : 0), hx ? L : .05, .03, hx ? .05 : L); };
    rail(-70, .42, 42, .42); rail(58, .42, 63, .42); rail(42.2, .42, 42.2, -8.3); rail(57.8, .42, 57.8, -8.3); rail(42.2, -8.3, 57.8, -8.3); for (const x of [46, 54]) Nw.box(x, .008, -3.6, .05, .012, 8.6);
    /* 観戦デッキの双眼鏡・看板 */
    [45.2, 54.8].forEach(x => { St.box(x, .55, -7.4, .09, 1.1, .09); D.box(x, 1.22, -7.5, .34, .20, .42); [-1, 1].forEach(s => Nb.box(x + s * .09, 1.22, -7.715, .10, .10, .01)); box(x, -7.4, .2, .2); }); [43, 57].forEach(x => St.box(x, 1.9, .55, .14, 3.8, .14));
    const neon = (id, t, w, h, x, y, z, ry, c1, c2, sub) => mtPanel(T, g, rmTex(T, id, 1024, Math.round(1024 * h / w), (k, W2, H2) => { k.fillStyle = '#050a18'; k.fillRect(0, 0, W2, H2); const sz = Math.min(H2 * (sub ? .46 : .66), W2 / t.length * .92); for (const [b, a] of [[H2 * .16, .9], [H2 * .06, 1]]) { k.shadowColor = c1; k.shadowBlur = b; mtText(k, t, W2 / 2, H2 * (sub ? .40 : .54), sz, c1, 'center', 400, '"Dela Gothic One",' + MT_JP); } k.shadowBlur = 0; mtText(k, t, W2 / 2, H2 * (sub ? .40 : .54), sz, c2 || '#ffffff', 'center', 400, '"Dela Gothic One",' + MT_JP); if (sub) mtText(k, sub, W2 / 2, H2 * .80, H2 * .17, c1, 'center', 800); k.strokeStyle = c1; k.lineWidth = 7; k.strokeRect(9, 9, W2 - 18, H2 - 18); }), w, h, x, y, z, ry, 1); neon('btdkS', '1マーク観戦デッキ', 13.8, 1.6, 50, 3.2, .62, 0, '#3ac8ff', '#e8fbff', '目の前を時速 80km でかけぬける！'); neon('btdkS', '1マーク観戦デッキ', 13.8, 1.6, 50, 3.2, .50, PI, '#3ac8ff', '#e8fbff', '目の前を時速 80km でかけぬける！'); lp(50, 3.2, 1.4, 9, 0x0c3a55);
    /* 光のアーチ（駅から会場へ）：色が流れる */
    out.arch = []; for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.TorusGeometry(3.7, .075, 8, 30, PI), mtBasic(T, { color: 0x3ac8ff })); m.position.set(-61 + i * 3.1, .4, 5.4); m.rotation.y = PI / 2; m.scale.set(1.25, 1, 1); g.add(m); out.arch.push(m); [-1, 1].forEach(s => { D.box(-61 + i * 3.1, .22, 5.4 + s * 4.62, .5, .44, .5); }); }
    /* 駅：ガラスの箱と、青い光のひさし */
    { const x = -74.5, z = 5.2; Gl.box(x + 3.6, 2.3, z - 5.2, .08, 4.4, 4.4); Gl.box(x + 3.6, 2.3, z + 5.2, .08, 4.4, 4.4); Gl.box(x, 2.3, z - 7.4, 7.2, 4.4, .08); Gl.box(x, 2.3, z + 7.4, 7.2, 4.4, .08); W.box(x, 4.75, z, 9.4, .32, 17); D.box(x - 3.7, 2.3, z, .3, 4.6, 15); Nb.box(x + 4.72, 4.75, z, .04, .10, 17); for (let i = 0; i < 6; i++) Nw.box(x, 4.56, z - 6 + i * 2.4, 6.4, .05, .22); for (const s of [-1, 1]) for (const e of [-3, 3.6]) St.box(x + e, 2.3, z + s * 3.0, .16, 4.6, .16); neon('btsta', '水上スタジアム前駅', 7.6, 1.15, x + 4.80, 5.75, z, PI / 2, '#3ac8ff', '#ffffff', 'Suijō Stadium Sta.　JISSEN LINE'); mtPanel(T, g, mtName(T, 'g-boat', '水上スタジアム前', 'Suijō Stadium', '◀ 競馬場前', ''), 3.6, 1.35, x - 3.5, 2.3, z, PI / 2, .9); for (const s of [-1, 0, 1]) { D.box(x + 1.4, .5, z + s * 1.5, 1.2, 1.0, .22); Nb.box(x + 1.4, 1.02, z + s * 1.5, .9, .03, .12); } lp(x + 2, 3.4, z, 12, 0x18405a); box(x + 3.6, z - 5.2, .2, 2.2); box(x + 3.6, z + 5.2, .2, 2.2); }
    /* 入口の柱：いかりと灯台の形のランプ */
    [[-33.4, 1.6], [-33.4, 10.2]].forEach(([x, z]) => { W.lathe([[.62, 0], [.62, .35], [.40, .5], [.30, 3.4], [.44, 3.5], [.44, 3.6]], x, 0, z, 16); Wn.box(x, 3.95, z, .46, .66, .46); Nv.lathe([[.52, 4.28], [.05, 4.75]], x, 0, z, 16); lp(x, 3.95, z, 5, 0xffb45a, x, 1); box(x, z, .62, .62); });
    /* ---- 客船スタンド「ジッセン号」 ---- */
    { const zf = 14.0, hull = (x) => { const u = (x + 47) / 96; return { z: zf + (u > .78 ? Math.pow((u - .78) / .22, 2) * 8.4 : u < .05 ? (1 - u / .05) * 2 : 0), y: 4.4 + (u > .7 ? Math.pow((u - .7) / .3, 2) * 1.8 : 0) }; }, n = 48; for (let i = 0; i < n; i++) { const a = -47 + 96 * i / n, b = -47 + 96 * (i + 1) / n, A = hull(a), Bh = hull(b), nn = [-(Bh.z - A.z) / (b - a), 0, -1], l = Math.hypot(nn[0], 1), N = [nn[0] / l * -1 * -1, 0, -1 / l]; const seg = (m, y0, y1, e0, e1) => m.quad([a, y0 < 9 ? y0 : A.y, A.z + e0], [b, y0 < 9 ? y0 : Bh.y, Bh.z + e0], [b, y1 < 9 ? y1 : Bh.y, Bh.z + e1], [a, y1 < 9 ? y1 : A.y, A.z + e1], [-N[0], 0, -1]); seg(Rd, 0, .55, .55, .5); seg(Nv, .55, 1.55, .5, .36); seg(W, 1.55, 99, .36, -.12); seg(Go, .55, .62, .49, .47); C.quad([a, A.y, A.z - .12], [b, Bh.y, Bh.z - .12], [b, Bh.y, 30], [a, A.y, 30], [0, 1, 0]); St.quad([a, A.y + 1.0, A.z - .05], [b, Bh.y + 1.0, Bh.z - .05], [b, Bh.y + 1.06, Bh.z - .05], [a, A.y + 1.06, A.z - .05], [0, 0, -1]); Nw.quad([a, 1.60, A.z + .34], [b, 1.60, Bh.z + .34], [b, 1.66, Bh.z + .33], [a, 1.66, A.z + .33], [0, 0, -1]); St.box(a, A.y + .5, A.z - .05, .05, 1.0, .05); }
      for (let i = 0; i < 28; i++) { const x = -42 + i * 2.9, h = hull(x), z = h.z + .12; const p = new T.Object3D(); Wn.lathe([[.001, 0], [.33, 0]], 0, 0, 0, 3); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, b = (k + 1) / 12 * 6.283; Wn.quad([x, 3.1, z - .05], [x + Math.cos(a) * .33, 3.1 + Math.sin(a) * .33, z - .05], [x + Math.cos(b) * .33, 3.1 + Math.sin(b) * .33, z - .05], [x, 3.1, z - .05], [0, 0, -1]); Go.quad([x + Math.cos(a) * .33, 3.1 + Math.sin(a) * .33, z - .07], [x + Math.cos(b) * .33, 3.1 + Math.sin(b) * .33, z - .07], [x + Math.cos(b) * .43, 3.1 + Math.sin(b) * .43, z - .04], [x + Math.cos(a) * .43, 3.1 + Math.sin(a) * .43, z - .04], [0, 0, -1]); } if (i % 2) lp(x, 3.1, z - .3, 2.2, 0x5a3a14); }
      /* 段々のデッキ・客室の窓・光る床の線・人 */
      const ppl = []; [[4.4, -39, 31, 14.2, 19.0], [7.5, -34, 24, 16.6, 21.2], [10.6, -29, 17, 18.8, 23.4]].forEach(([y, a, b, zr, zw], q) => { const w = b - a, m = (a + b) / 2; if (q) { W.box(m, y - .14, (zr + 31) / 2 - .4, w + 2, .28, 31 - zr); Nb.box(m, y - .12, zr - .42, w + 2, .07, .05); for (let x = a; x <= b; x += 2.2) St.box(x, y + .5, zr - .2, .05, 1.0, .05); St.box(m, y + 1.02, zr - .2, w, .06, .08); Gl.box(m, y + .5, zr - .2, w, .8, .012); } W.box(m, y + 1.42, zw + 1.5, w - 3, 2.84, 3); for (let x = a + 2.6; x < b - 2; x += 2.3) { Wn.box(x, y + 1.5, zw - .02, 1.75, 1.7, .06); D.box(x, y + 1.5, zw - .06, .05, 1.7, .03); Go.box(x, y + 2.40, zw - .05, 1.9, .07, .05); } for (let x = a + 3; x < b; x += 4.6) lp(x, y + 2.7, zw - 1.0, 2.6, 0xffc070); for (let x = a + 1.5; x < b - 1; x += low ? 2.3 : 1.05) if (R() < .72) ppl.push([x + R() * .4, y, zr + .35 + R() * .5]); if (!low) for (let x = a + 3; x < b - 2; x += 1.9) if (R() < .5) ppl.push([x, y, zr + 1.6 + R()]); });
      W.box(-6, 13.6, 27, 46, .3, 10); /* 操舵室・煙突・マスト */ W.box(19.5, 12.4, 24, 6.2, 3.6, 8); D.box(22.65, 13.0, 24, .1, 1.3, 7.2); Wn.box(22.72, 13.0, 24, .04, 1.1, 6.8); D.box(19.5, 13.0, 19.98, 5.6, 1.3, .06); Wn.box(19.5, 13.0, 19.94, 5.2, 1.1, .04); Nb.box(19.5, 14.24, 19.96, 6.2, .06, .06); [-18, -5].forEach(x => { Nv.lathe([[1.9, 13.6], [1.8, 19.4], [1.55, 19.4], [1.5, 18.6]], x, 0, 25, 24); Go.lathe([[1.905, 15.6], [1.89, 16.0]], x, 0, 25, 24); Rd.lathe([[1.885, 16.0], [1.86, 17.4]], x, 0, 25, 24); Go.lathe([[1.865, 17.4], [1.85, 17.8]], x, 0, 25, 24); lp(x, 14.2, 22.4, 8, 0x2a4a7a); }); St.box(20, 18.6, 24, .22, 9, .22); St.box(20, 20.5, 24, 5, .12, .12); for (let i = 0; i < 6; i++) { W.box(-31 + i * 8.4, 8.6 + (i % 2) * 0, 15.7, 3.6, .8, 1.3); O.box(-31 + i * 8.4, 9.05, 15.7, 3.4, .22, 1.1); }
      /* 満艦飾の電球 */
      const st = (A, Bp, k, sg) => { for (let i = 0; i <= k; i++) { const u = i / k; lp(A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u - Math.sin(u * PI) * sg, A[2] + (Bp[2] - A[2]) * u, 1.15, [0xffd890, 0xff6a5a, 0x6ad0ff, 0xffe08a, 0x7af0a0][i % 5], i * .5, 1); } }; st([48, 6.6, 20], [20, 23, 24], low ? 18 : 34, 1.4); st([20, 23, 24], [-5, 20, 25], low ? 14 : 26, 1.2); st([-5, 20, 25], [-18, 20, 25], low ? 8 : 14, .7); st([-18, 20, 25], [-46, 6, 18], low ? 18 : 32, 1.6);
      /* 船名・流れる文字の帯 */
      neon('btshp', '観戦船 ジッセン号', 17, 1.35, -6, 9.0, 20.6, PI, '#ffb03a', '#fff4d8'); out.rc = artCanvas(2048, 64, () => {}); out.rt = T2(out.rc); out.rt.wrapS = T.RepeatWrapping; mtPanel(T, g, out.rt, 70, 1.35, -4, 4.98, 13.72, PI, 1); D.box(-4, 4.98, 13.82, 70.4, 1.6, .16); Nb.box(-4, 5.80, 13.72, 70.4, .05, .05); Nb.box(-4, 4.16, 13.72, 70.4, .05, .05);
      const pg = kbGeo(T); [-1, 1].forEach(s => pg.limb([[s * .09, 0, 0], [s * .09, .45, .02], [s * .08, .86, 0]], [.07, .075, .09], 5, 0x3a3e48)); pg.limb([[0, .82, 0], [0, 1.1, .01], [0, 1.42, 0]], [.16, .19, .15], 7, 0xffffff); [-1, 1].forEach(s => pg.limb([[s * .20, 1.38, 0], [s * .25, 1.12, -.08], [s * .16, 1.02, -.30]], [.055, .05, .04], 5, 0xffffff)); const hg = kbGeo(T); hg.blob(0, 1.60, 0, .11, .13, .12, 0xf0c8a4); hg.blob(0, 1.655, .025, .12, .11, .125, 0x2a2018); const pm = new T.InstancedMesh(pg.make(), kbMt(T, { vertexColors: true, roughness: .8, side: T.DoubleSide }), ppl.length), hm = new T.InstancedMesh(hg.make(), kbMt(T, { vertexColors: true, roughness: .8 }), ppl.length), M = new T.Matrix4(), cs = [0xd84a3a, 0x3a6ad8, 0xf0c23a, 0x3aa85a, 0xf4f4f0, 0x2a2e38, 0xe88ab0, 0x7a5ad0, 0xe88a3a, 0x6ac0d8]; ppl.forEach(([x, y, z], i) => { M.makeTranslation(x, y, z); pm.setMatrixAt(i, M); hm.setMatrixAt(i, M); pm.setColorAt(i, kbLin(cs[(R() * 10) | 0])); if (R() < .62) lp(x + .2, y + 1.5, z - .32, .62, [0xffffff, 0x4a90ff, 0xff4a40, 0xffe04a, 0x40e080, 0xff7ad0][(R() * 6) | 0], R() * 9, 4); }); [pm, hm].forEach(m => { m.frustumCulled = false; g.add(m); }); out.cheer = (t, k) => { BTL.k.value += (k - BTL.k.value) * .06; if (k < .05 && !out.ch) return; out.ch = k >= .05; for (let i = 0; i < ppl.length; i++) { const p = ppl[i]; M.makeTranslation(p[0], p[1] + Math.max(0, Math.sin(t * 9 + i * 1.7)) * .22 * k, p[2]); pm.setMatrixAt(i, M); hm.setMatrixAt(i, M); } pm.instanceMatrix.needsUpdate = hm.instanceMatrix.needsUpdate = true; };
      /* 乗り場のタラップ・係船柱・とも綱 */
      for (let i = 0; i < 11; i++) W.box(33 + i * .52, .2 + i * .42, 13.0 - 0, .56, .10, 1.5); [-1, 1].forEach(s => { for (let i = 0; i < 11; i += 2) St.box(33 + i * .52, .75 + i * .42, 13.0 + s * .72, .04, 1.0, .04); }); [-38, -20, 12, 30].forEach(x => { D.lathe([[.22, 0], [.20, .4], [.32, .45], [.32, .58], [.05, .62]], x, 0, 12.4, 14); }); }
    /* 舟券カウンター：光る波の枠・ななめの画面 */
    const cv = artCanvas(1024, 448, () => {}), vt = T2(cv); out.cv = cv; out.vt = vt; [-24, -8, 8, 24].forEach((x, i) => { W.box(x, .52, 11.6, 4.2, 1.04, .8); Nv.box(x, 1.07, 11.55, 4.4, .07, 1.0); Nb.box(x, .10, 11.17, 4.1, .06, .05); Nb.box(x, 1.02, 11.05, 4.4, .05, .04); for (const s of [-1, 1]) { D.box(x + s * 1.0, 1.55, 11.68, 1.8, .92, .10); const p = mtPanel(T, g, vt, 1.7, .744, x + s * 1.0, 1.56, 11.61, PI, .95); p.rotation.x = .12; } [-1, 1].forEach(s => St.box(x + s * 2.15, 1.7, 11.9, .10, 3.4, .10)); D.box(x, 3.25, 11.9, 4.5, .95, .16); neon('btbk', '舟 券', 4.4, .86, x, 3.25, 11.80, PI, '#ff5ab0', '#fff0fa'); lp(x, 3.2, 11.0, 6, 0x5a1a40);  box(x, 11.6, 2.2, .5); });
    /* 屋台・ベンチ・パラソル形の灯り */
    [[-43, 11.6, 'もつ煮込み', '#ff7a3a'], [-37.5, 11.6, 'たこ焼き', '#ffb03a']].forEach(([x, z, n2, c], q) => { W.box(x, .5, z, 3.4, 1.0, 1.1); D.box(x, 1.03, z, 3.5, .06, 1.2); [-1, 1].forEach(a => [-1, 1].forEach(b => St.box(x + a * 1.65, 1.3, z + b * .6, .06, 2.6, .06))); neon('btya' + q, n2, 3.5, .75, x, 2.45, z - .72, PI, c, '#fff6e0'); (q ? O : Rd).box(x, 2.95, z, 3.9, .12, 1.9); for (let k = 0; k < 6; k++) lp(x - 1.6 + k * .64, 2.0, z - .85, 1.6, 0xffb050, k, 1); box(x, z, 1.8, .7); }); r.chairs = []; [[-14, 3.0], [2, 3.0], [18, 3.0], [33, 3.0], [50, -5.6]].forEach(([x, z]) => { D.box(x, .42, z, 2.2, .10, .55); [-.85, .85].forEach(d => St.box(x + d, .2, z, .08, .4, .5)); Nb.box(x, .35, z, 2.0, .03, .42); [-.6, .6].forEach(d => r.chairs.push({ x: x + d, z: z - .02, ry: PI })); box(x, z + .1, 1.1, .22); });
    for (let i = 0; i < 9; i++) { const x = -30 + i * 9; if (x > 40) continue; D.box(x, 1.7, 1.1, .08, 3.4, .08); D.lathe([[.05, 3.35], [.62, 3.2], [.60, 3.16], [.05, 3.28]], x, 0, 1.1, 16); Nw.lathe([[.55, 3.15], [.30, 3.17]], x, 0, 1.1, 16); lp(x, 3.0, 1.1, 4.2, 0xffd8a0, i, 0); }
    /* スタートライン：両岸の柱とオレンジの光、空中線の灯り */
    [-.35, -95].forEach(z => { for (let k = 0; k < 8; k++) (k % 2 ? W : No).box(X0, .3 + k * .55, z, .24, .55, .24); lp(X0, 5.2, z, 9, 0xff7a20); }); No.box(X0, .012, 4.4, .14, .012, 7.8); [45, 85, 125].forEach((d, k) => { const x = X0 - d; [-.35, -95].forEach(z => St.box(x, 3.2, z, .10, 6.6, .10)); for (let i = 0; i < 12; i++) lp(x, 6.0, -4 - i * 7.6, 1.5, [0xffb03a, 0xff6a3a, 0x3ac8ff][k], i * .6, 2); }); BTU.line.value = 1;
    /* 大時計：光る文字盤 */
    { const G = new T.Group(); G.position.set(X0 + 10, 7.4, -95.6); g.add(G); const d = rmTex(T, 'btclk', 1024, 1024, (x, w, h) => { const q = x.createRadialGradient(512, 512, 60, 512, 512, 512); q.addColorStop(0, '#fffef4'); q.addColorStop(1, '#ffeec0'); x.fillStyle = q; x.beginPath(); x.arc(512, 512, 512, 0, 7); x.fill(); x.translate(512, 512); for (let i = 0; i < 60; i++) { x.save(); x.rotate(i / 60 * 6.2832); x.fillStyle = '#10151a'; x.fillRect(i % 5 ? -5 : -15, -492, i % 5 ? 10 : 30, i % 5 ? 40 : 86); x.restore(); } x.fillStyle = 'rgba(216,32,28,.24)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 486, -PI / 2, -PI / 2 + 6.2832 / 12); x.fill(); [['0', 0, -350, '#d8201c'], ['3', 350, 8], ['6', 0, 354], ['9', -350, 8]].forEach(([t, a, b, c]) => mtText(x, t, a, b, 110, c || '#10151a', 'center', 900, 'Arial')); x.setTransform(1, 0, 0, 1, 0, 0); }); const f = new T.Mesh(new T.CircleGeometry(4.6, 64), mtBasic(T, { map: d })); f.position.z = .32; G.add(f); const rg = new T.Mesh(new T.TorusGeometry(4.95, .17, 10, 72), mtBasic(T, { color: 0x3ac8ff })); rg.position.z = .3; G.add(rg); out.ring = rg; const bk = new T.Mesh(new T.CylinderGeometry(5.3, 5.3, .5, 48), kbMt(T, { color: 0x0e1c34, roughness: .4 })); bk.rotation.x = PI / 2; G.add(bk); const hand = (l, w, c, z) => { const s = new T.Shape(); [[-w, -.7], [w, -.7], [w * .55, l], [-w * .55, l]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); const m = new T.Mesh(new T.ShapeGeometry(s), mtBasic(T, { color: c })); m.position.z = z; G.add(m); return m; }; out.h60 = hand(3.0, .34, 0xf08a1c, .40); out.h12 = hand(4.3, .20, 0x10151a, .46); const cp = new T.Mesh(new T.CircleGeometry(.42, 24), mtBasic(T, { color: 0xd8201c })); cp.position.z = .5; G.add(cp); [-2.6, 2.6].forEach(x => St.box(X0 + 10 + x, .8, -95.9, .5, 5.2, .5)); lp(X0 + 10, 7.4, -94.6, 24, 0x4a3a18); }
    /* ターンマーク：中から光る円すい */
    const buoy = (x, z, s, c1, c2, em) => { const G = kbGeo(T); G.limb([[0, -.3, 0], [0, .15, 0], [0, .25, 0]], [.95, .95, .7], 18, c2, c2); for (let i = 0; i < 5; i++) { const a = .7 - i * .12, b = .7 - (i + 1) * .12; G.limb([[0, .25 + i * .42, 0], [0, .67 + i * .42, 0]], [a, b], 18, i % 2 ? c2 : c1); } G.blob(0, 2.4, 0, .17, .17, .17, 0xffffff); const m = new T.Mesh(G.make(), mtBasic(T, { vertexColors: true, color: new T.Color(.95, .95, .95) })); m.scale.setScalar(s); m.position.set(x, BW, z); g.add(m); lp(x, BW + 1.6 * s, z, 11 * s, em, x, 1); lp(x, BW + 2.5 * s, z, 5 * s, 0xffffff, x * .01, 3); r.anim.push(t => { m.rotation.x = Math.sin(t * 1.1 + x) * .05; m.rotation.z = Math.cos(t * .9 + z) * .05; m.position.y = BW + Math.sin(t * 1.4 + x) * .06; }); }; buoy(BTM.CO.S, zc, 1.5, 0xff3a2a, 0xffffff, 0x8a1c10); buoy(-BTM.CO.S, zc, 1.5, 0xff3a2a, 0xffffff, 0x8a1c10); buoy(BTM.CO.S - 17, zc, .8, 0xffd83a, 0xff8a2a, 0x7a4a10); buoy(-BTM.CO.S + 17, zc, .8, 0xffd83a, 0xff8a2a, 0x7a4a10); for (let i = 0; i < (low ? 27 : 53); i++) { const x = -52 + i * 104 / (low ? 26 : 52); lp(x, BW + .12, zc + Math.sin(i * .35) * .25, 1.3, i % 4 < 2 ? 0xff8a2a : 0x7ad0ff, i * .35, 2); }
    /* 照明塔と光の柱 */
    const beam = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, uniforms: { uT: KBT }, vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vec4 v = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-v.xyz); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec2 vU; varying vec3 vN, vV; uniform float uT; void main(){ float e = pow(abs(dot(vN, vV)), 1.6); float a = e * pow(vU.y, 1.7) * .13; gl_FragColor = vec4(vec3(.72, .86, 1.) * a, 1.); }' }); out.hide.push();
    [[-112, -98, 26], [-2, -101, 26], [96, -97, 26], [70, 12.5, 22], [-52, 13.4, 22]].forEach(([x, z, h], i) => { St.box(x, h / 2, z, .7, h, .7); D.box(x, h + 1.2, z, 5.4, 3.0, .5); const d = z < 0 ? 1 : -1; for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) { Nw.box(x - 1.9 + a * 1.27, h + .5 + b * 1.35, z + d * .28, 1.0, 1.0, .06); } lp(x, h + 1.2, z + d * .9, 17, 0xbcd8ff); if (!low || i < 3) { const L = 58, co = new T.Mesh(new T.CylinderGeometry(1.4, 13, L, 26, 1, true), beam); const v = new T.Vector3(-x * .22, -h - 1, d * 46).normalize(); co.position.set(x, h + 1.2, z).addScaledVector(v, L / 2); co.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), v); co.renderOrder = 5; g.add(co); out.hide.push(co); } });
    /* ピット */
    W.box(-90, 3.9, -96.2, 36, .24, 8.4); Nb.box(-90, 3.70, -91.95, 36.2, .10, .08); for (let i = 0; i < 7; i++) { St.box(-106.6 + i * 5.2, 1.6, -92.4, .16, 4.6, .16); C.box(-106.6 + i * 5.2, BW + .1, -89.5, .5, .5, 7.2); Nb.box(-106.6 + i * 5.2, BW + .37, -89.5, .10, .04, 7.0); } C.box(-91, BW + .2, -93.2, 33, .7, 1.0); { const t = btFlagTex(T); for (let i = 0; i < 6; i++) { const pg = new T.PlaneGeometry(1.4, 1.4), u = pg.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (i + u.getX(k)) / 6); const m = new T.Mesh(pg, mtBasic(T, { map: t })); m.position.set(-104 + i * 5.2, 2.9, -91.8); g.add(m); lp(-104 + i * 5.2, 3.4, -93, 5, 0x6a90b0); } } Nv.box(-90, 5.6, -104, 40, 11, 9); for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) if (R() < .8) Wn.box(-108 + i * 3.3, 2.2 + k * 3.3, -99.46, 2.7, 1.9, .06); neon('btpit', '競技本部・ピット', 16, 2, -90, 12.3, -99.4, 0, '#3ac8ff', '#ffffff');
    /* 大型ビジョン */
    D.box(26, 9.4, -97.4, 31, 14.0, 1.6); mtPanel(T, g, vt, 29, 12.69, 26, 9.6, -96.55, 0, 1); [-9, 9].forEach(d => St.box(26 + d, 1.0, -97.6, 1.1, 5.4, 1.1)); Np.box(26, 16.55, -96.5, 31, .14, .1); Np.box(26, 2.45, -96.5, 31, .14, .1); [-1, 1].forEach(s => Np.box(26 + s * 15.4, 9.5, -96.5, .14, 14.1, .1)); 
    /* 夜の街：光る窓のビル・赤い航空灯 */
    { const n = low ? 70 : 150, im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mtBasic(T, { map: rmTex(T, 'btbn', 256, 512, (x, w, h, Q) => { x.fillStyle = '#04060f'; x.fillRect(0, 0, w, h); for (let j = 0; j < 36; j++) { const fl2 = Q() < .16; for (let i = 0; i < 12; i++) { if (Q() < (fl2 ? .85 : .42)) { x.fillStyle = Q() < .72 ? `hsl(${32 + Q() * 16},${70 + Q() * 25}%,${46 + Q() * 34}%)` : `hsl(205,70%,${55 + Q() * 25}%)`; x.fillRect(5 + i * 21, 6 + j * 14, 13, 8); } } } }) }), n), M = new T.Matrix4(), Q = new T.Quaternion(); for (let i = 0; i < n; i++) { const a = -.25 + R() * 3.6, d = 300 + R() * 240, h = 18 + R() * R() * 120, x = Math.cos(a) * d * 1.5, z = -Math.sin(a) * d - 20; M.compose(new T.Vector3(x, h / 2 - 2, z), Q, new T.Vector3(14 + R() * 22, h, 16)); im.setMatrixAt(i, M); im.setColorAt(i, new T.Color().setHSL(.08 + R() * .1, .25, .32 + R() * .3)); if (h > 74) { lp(x, h, z + 8, 5, 0xff2a20, R(), 3); lp(x, h * .6, z + 9, 4, 0xff2a20, R(), 3); } } im.frustumCulled = false; g.add(im); D.box(0, -2.2, -470, 2200, 3, 330); for (let i = 0; i < (low ? 60 : 140); i++) lp(-620 + i * (low ? 20.6 : 8.9), 1 + R() * 3, -302, 3 + R() * 3, R() < .75 ? 0xffb860 : 0x9ad0ff, R() * 9, 1); }
    /* 観覧車：色が回る */
    { const G = new T.Group(); G.position.set(-168, 41, -205); g.add(G); const wh = new T.Group(); G.add(wh); const L2 = [], rr = 34, col = new T.Color(); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; for (let j = 1; j < (low ? 7 : 12); j++) { col.setHSL((k / 24 + j * .03) % 1, .9, .55); L2.push([Math.cos(a) * rr * j / (low ? 7 : 12), Math.sin(a) * rr * j / (low ? 7 : 12), 0, 2.6, col.getHex(), j * .55 + k * .26, 2]); } col.setHSL(k / 24, .9, .6); L2.push([Math.cos(a) * rr, Math.sin(a) * rr, 0, 5.5, col.getHex(), k * .5, 1]); } btLamps(T, L2, wh); const ri = new T.Mesh(new T.TorusGeometry(rr, .35, 6, 90), mtBasic(T, { color: 0x7ad8ff })); wh.add(ri); const cb = new T.InstancedMesh(new T.BoxGeometry(3, 3.4, 3), mtBasic(T, { color: 0xffffff }), 24), M = new T.Matrix4(); for (let k = 0; k < 24; k++) cb.setColorAt(k, new T.Color().setHSL(k / 24, .7, .5)); G.add(cb); [-1, 1].forEach(s => { const m = new T.Mesh(new T.BoxGeometry(1.4, 46, 1.4), kbMt(T, { color: 0xc8d8ec, roughness: .5, emissive: 0x1a2a44 })); m.position.set(s * 9, -21, -2); m.rotation.z = s * .42; G.add(m); }); r.anim.push(t => { wh.rotation.z = t * .05; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283 + t * .05; M.makeTranslation(Math.cos(a) * (rr + 1.6), Math.sin(a) * (rr + 1.6), 0); cb.setMatrixAt(k, M); } cb.instanceMatrix.needsUpdate = true; ri.material.color.setHSL((t * .04) % 1, .8, .55); }); }
    /* 光る橋と、走る車の灯り */
    { const B = MB(), Cb = MB(); B.box(200, 14, -230, 420, 1.2, 9); [100, 280].forEach(x => { [-1, 1].forEach(s => B.box(x, 26, -230 + s * 4.4, 2.4, 58, 2.0)); B.box(x, 44, -230, 2.2, 2, 9); B.box(x, 53, -230, 2.2, 2, 9); for (let k = 1; k < 10; k++) [-1, 1].forEach(s => { const e = x + s * k * 9; Cb.quad([x, 54 - k, -225.6], [x, 54.5 - k, -225.6], [e, 14.7, -225.6], [e, 14.2, -225.6], [0, 0, 1]); lp(x + s * k * 4.5, 34 - k * .5 + 0, -225, 2.2, 0x8ac8ff, k, 0); }); lp(x, 56, -230, 8, 0xff2a20, 0, 3); lp(x, 30, -224, 26, 0x1c3a6a); }); B.mesh(T, kbMt(T, { color: 0xb8c8dc, roughness: .5, emissive: 0x141e34 }), g); Cb.mesh(T, mtBasic(T, { color: 0x7ab0e8, side: T.DoubleSide }), g); for (let i = 0; i < 36; i++) lp(0 + i * 11.4, 16.2, -225.4, 3.2, 0xffc070); const car = []; for (let i = 0; i < 20; i++) car.push([(i * 21) % 420 - 10, 15.4, i % 2 ? -226.6 : -232.4, 2.6, i % 2 ? 0xfff2d0 : 0xff3a28, 0, 0]); const cg = new T.Group(), cc = btLamps(T, car, cg); g.add(cg); r.anim.push(t => { const p = cc.geometry.attributes.position; for (let i = 0; i < 20; i++) p.setX(i, ((i * 21 + (i % 2 ? t : -t) * 13) % 420 + 420) % 420 - 10); p.needsUpdate = true; }); }
    /* 灯台：回る光 */
    { const lh = kbGeo(T); for (let k = 0; k < 6; k++) lh.limb([[0, k * 2.6, 0], [0, (k + 1) * 2.6, 0]], [2.1 - k * .16, 2.1 - (k + 1) * .16], 20, k % 2 ? 0xd8322a : 0xf6f6f2); lh.limb([[0, 15.6, 0], [0, 15.9, 0]], [1.9, 1.9], 20, 0x2a3036); lh.limb([[0, 17.6, 0], [0, 19.0, 0]], [1.4, .05], 16, 0xd8322a); const l = new T.Mesh(lh.make(), kbMt(T, { vertexColors: true, roughness: .5 })); l.position.set(122, 0, -108); g.add(l); Wn.box(122, 16.7, -108, 1.3, 1.6, 1.3); lp(122, 16.7, -107, 18, 0xffd890); const bm = new T.Mesh(new T.CylinderGeometry(.6, 9, 90, 20, 1, true), beam); bm.geometry.translate(0, -45, 0); bm.rotation.z = PI / 2 - .04; const pv = new T.Group(); pv.position.set(122, 16.8, -108); pv.add(bm); g.add(pv); out.hide.push(pv); r.anim.push(t => { pv.rotation.y = t * .7; }); }
    /* 木（下から照らす） */
    { const tr = [], tm = kbSway(kbMt(T, { vertexColors: true, roughness: .8, side: T.DoubleSide, envMapIntensity: .25 }), .010, 'tree'); for (let i = 0; i < (low ? 12 : 26); i++) { const x = -142 + i * (low ? 22 : 10.5); if (x > -114 && x < -66 || x > 8 && x < 44 || Math.abs(x - X0 - 10) < 8 || Math.abs(x + 2) < 5) continue; const z = -101 - R() * 8; tr.push([x, -.05, z, R() * 6, 1.3 + R() * .7, [1.1, 1.1, 1.0]]); lp(x, .8, z + 1.6, 6, i % 2 ? 0x2a7a50 : 0x2a5a90); } kbScatter(T, kbTreeGeo(T, 3, false), tm, tr, g, false); place(g, 'jt_tower', 40, -2, -440, .5, .85); }
    /* 選手体験用の桟橋 */
    { const x = 14, p = MB(); for (let i = 0; i < 18; i++) p.box(x - 4 + i * .5, -.98, -3.4, .46, .10, 6.2); p.mesh(T, fm, g); [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) { D.box(x + s * 4.4, -1.1, -1.2 - k * 2.4, .20, 1.9, .20); lp(x + s * 4.4, -.05, -1.2 - k * 2.4, 2, 0x3ac8ff); } }); const mt = kbMt(T, { vertexColors: true, roughness: .30, side: T.DoubleSide }); [[0, 3], [1, 4]].forEach(([k, no]) => { const b = new T.Mesh(btBoatGeo(T, no), mt); b.scale.setScalar(BB); b.position.set(x - 2.2 + k * 4.6, BW + .05, -8.4); b.rotation.y = PI; g.add(b); r.anim.push(t => { b.position.y = BW + .06 + Math.sin(t * 1.5 + k * 2) * .06; b.rotation.z = Math.sin(t * 1.1 + k) * .03; }); }); [-1.6, 1.6].forEach(e => St.box(x + e, 1.6, .9, .07, 3.2, .07)); neon('btgm', 'ボートレーサー体験', 3.4, .62, x, 2.85, .96, 0, '#7af0a0', '#ffffff'); neon('btgm', 'ボートレーサー体験', 3.4, .62, x, 2.85, .84, PI, '#7af0a0', '#ffffff'); }
    /* 花火 */
    { const NB = low ? 4 : 7, NP = low ? 60 : 110, b = new T.BufferGeometry(), n = NB * NP, P = new Float32Array(n * 3), Q = new Float32Array(n * 4); for (let k = 0; k < NB; k++) for (let i = 0; i < NP; i++) { const v = 1 - 2 * (i + .5) / NP, a = i * 2.39996, q = Math.sqrt(1 - v * v), sp = .82 + R() * .25, o = k * NP + i; P.set([Math.cos(a) * q * sp, v * sp, Math.sin(a) * q * sp], o * 3); Q.set([k, R(), k / NB, i % 5 ? 0 : 1], o * 4); } b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('q', new T.BufferAttribute(Q, 4)); const u = { uT: { value: -99 }, uH: BTL.h, uC: { value: new T.Vector3(1, .8, .4) } }, m = new T.Points(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, uniforms: u, vertexShader: 'attribute vec4 q; uniform float uT, uH; uniform vec3 uC; varying vec3 vC; void main(){ float t = uT - q.x * .55, c = mod(floor(t / 3.6), 4.), l = t < 0. ? -1. : mod(t, 3.6); float s1 = fract(sin(q.x * 12.9 + c * 7.1) * 437.5), s2 = fract(sin(q.x * 78.2 + c * 3.7) * 137.5); vec3 o = vec3(-75. + 150. * s1, 40. + 24. * s2, -150. - 40. * s2); vec3 p; float a; if (l < 0. || uT > 16.) { p = o; a = 0.; } else if (l < .9) { p = vec3(o.x, mix(0., o.y, 1. - pow(1. - l / .9, 2.)), o.z); a = q.y < .06 ? 1. : 0.; vC = vec3(1., .8, .5); } else { float e = l - .9; p = o + position * 24. * (1. - exp(-e * 2.6)) - vec3(0., 3.4 * e * e, 0.); a = max(0., 1. - e / 2.4); a *= .6 + .4 * sin(e * 30. + q.y * 60.); vC = q.w > .5 ? vec3(1.) : mix(uC, .5 + .5 * cos(6.283 * (q.z + c * .27 + vec3(0., .33, .67))), .55); } vC *= a * 1.3; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = a <= 0. ? 0. : clamp(1.7 * uH / -v.z, 2., 40.); }', fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; gl_FragColor = vec4(pow(vC * pow(1. - r, 1.6), vec3(1. / 2.2)), 1.); }' })); m.frustumCulled = false; m.renderOrder = 7; g.add(m); out.fire = (t, c) => { u.uT.value = t; if (c != null) { const q = new T.Color(c); u.uC.value.set(q.r, q.g, q.b); } const f = t > .9 && t < 16 ? Math.max(0, Math.sin(t * 5.2)) * .10 : 0; BTU.win.value.set(u.uC.value.x * f, u.uC.value.y * f, u.uC.value.z * f); }; }
    btLamps(T, LG, g);
    const gm = new T.MeshPhysicalMaterial({ color: 0x9cd0e8, transparent: true, opacity: .16, roughness: .05, depthWrite: false }); gm.userData.cm = 1; Gl.mesh(T, gm, g).renderOrder = 4; out.neon = {};
    [[C, { color: 0x5a646c, roughness: .8 }], [D, { color: 0x12161e, roughness: .4 }], [W, { color: 0xe8eef4, roughness: .38 }], [O, { color: 0xf06a14, roughness: .5 }], [Nv, { color: 0x14284e, roughness: .28 }], [Ye, { color: 0xf0c020, roughness: .5 }], [St, { color: 0xb8c0c6, roughness: .24, metalness: .8 }], [Go, { color: 0xd8a848, roughness: .25, metalness: 1 }], [Rd, { color: 0x9a1c1c, roughness: .4 }]].forEach(([m, o]) => { const mt = kbMt(T, o), q = m.mesh(T, mt, g, { cast: m === W || m === St }); if (m !== C) out.wet.push(mt); });
    [['w', Wn, 0xffc878], ['b', Nb, 0x3ac0ff], ['n', Nw, 0xf4faff], ['o', No, 0xff6a14], ['p', Np, 0xc04aff]].forEach(([k, m, c]) => { const q = mtBasic(T, { color: c }); out.neon[k] = q; m.mesh(T, q, g); });
    /* 動く光：アーチの色の流れ・リング・帯の文字 */
    r.anim.push(t => { out.arch.forEach((m, i) => m.material.color.setHSL((.52 + .16 * Math.sin(t * .8 - i * .5) + .05) % 1, .95, .55 + .12 * Math.sin(t * 2.4 - i * .8))); if (out.rt) out.rt.offset.x = (t * .035) % 1; out.neon.p.color.setHSL(.78 + .12 * Math.sin(t * .5), .95, .6); BTL.h.value = innerHeight * .9 * Math.min(2, devicePixelRatio || 1) * (window.__btPR || 1); });
    out.ribbon = s => { if (out.rs === s) return; out.rs = s; const x = out.rc.getContext('2d'); x.fillStyle = '#04060e'; x.fillRect(0, 0, 2048, 64); x.fillStyle = '#0a1226'; for (let i = 0; i < 2048; i += 4) x.fillRect(i, 0, 1, 64); x.font = '900 44px ' + MT_JP; x.textBaseline = 'middle'; x.fillStyle = '#ffb83a'; const w = x.measureText(s).width; for (let k = 0; k * (w + 160) < 2048; k++) x.fillText(s, 40 + k * (w + 160), 34); out.rt.needsUpdate = true; }; out.ribbon('JISSEN 水上スタジアム　ナイター開催中　　舟券は 10 枚から');
    /* 映り込みの写し取り（艇・水面・光の柱はかくして 1 回だけ） */
    out.capture = (GL, scene, more) => { const h = out.hide.concat(more || []).filter(Boolean), v = h.map(o => o.visible); h.forEach(o => o.visible = false); const rt = new T.WebGLCubeRenderTarget(low ? 256 : 512, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.5, 1600, rt); cc.position.set(4, BW + 2.2, -46); const f = scene.fog; scene.fog = null; BTL.g.value = 0; const sh = GL.shadowMap.autoUpdate; GL.shadowMap.autoUpdate = false; cc.update(GL, scene); GL.shadowMap.autoUpdate = sh; BTL.g.value = 1; scene.fog = f; h.forEach((o, i) => o.visible = v[i]); if (BTU.env.value) BTU.env.value.dispose && BTU.env.value.dispose(); BTU.env.value = rt.texture; BTU.on.value = 1; try { const pm = new T.PMREMGenerator(GL), e = pm.fromCubemap(rt.texture).texture; out.wet.forEach((m, i) => { m.envMap = e; m.envMapIntensity = i ? .8 : 1.5; m.needsUpdate = true; }); pm.dispose(); } catch (e) { console.warn(e); } };
    /* 歩けない所：水の上・客船 */
    box(-14.5, -4.6, 56.2, 5.1); box(61.5, -4.6, 3.4, 5.1); box(0, 19.5, 50, 6.3); return out;
  }

  window.BTM = BTM; window.STG = { MB, rmTex, rmRep, rmPlank, rmStd, seedR, kbRnd, kbSway, kbTreeGeo, kbScatter, btLamps, BTL, mtName, MT_JP, btVenue, btFleet, KBT, KBTC, KB_NZ, kbMt, kbGeo, kbLin, mtText, mtBasic, mtPanel, artCanvas, T2, BW, BB, BT_COL, BT_CSS, BT_TX, btSm };
})();
