// 3D地図の描画。VIEW.S に状態を入れて VIEW.frame() を毎フレーム呼ぶ。
(function () {
'use strict';
// 地図だけを SC 倍に広げる(駒の大きさとルール上の距離はそのまま)
const SC = 1.75, big = a => a.map(v => v * SC);
const T = THREE, M = SIM, N = M.N, PV = M.PV.map(p => ({ ...p, p: big(p.p), a: p.a * SC * SC, g: p.g.map(pl => pl.map(big)), s: p.s.map(s => [s[0], ...big(s.slice(1))]) })), CTX = MAP.ctx.map(pl => pl.map(big)), H = .55, INK = 0x14212b;
const gl = document.getElementById('gl'), ov = document.getElementById('ov'), g2 = ov.getContext('2d');
const V = window.VIEW = { S: null, sel: -1, arm: new Set(), targets: null, hits: [], shake: 0 };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
const scene = new T.Scene(), SKY = new T.Color('#a9dbe6'); scene.background = SKY; scene.fog = new T.Fog(SKY, 120, 300);
const cam = new T.PerspectiveCamera(38, 1, .5, 700);
scene.add(new T.HemisphereLight(0xffffff, 0xb9c9b0, .72)); const sun = new T.DirectionalLight(0xfff3dc, .46); sun.position.set(-30, 60, 25); scene.add(sun);
const v3 = new T.Vector3(), col = new T.Color(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), sc = new T.Vector3();
let seed = 7; const rs = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 海:岸に近いほど明るい ---------------------------------------------
{
  const c = document.createElement('canvas'), n = c.width = c.height = 2048, g = c.getContext('2d'), W0 = 170 * SC, s = n / W0;
  g.fillStyle = '#1f86a8'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); g.scale(s, s); g.lineJoin = 'round';
  const path = new Path2D(); const add = r => { for (let i = 0; i < r.length; i += 2) i ? path.lineTo(r[i], r[i + 1]) : path.moveTo(r[i], r[i + 1]); path.closePath() };
  PV.forEach(p => p.g.forEach(pl => add(pl[0]))); CTX.forEach(pl => add(pl[0]));
  [[10, '#2590b1'], [6.5, '#2f9dba'], [3.8, '#43b0c5'], [2, '#6cc9d2'], [.8, '#b5e8e4']].forEach(([w, f]) => { g.lineWidth = w; g.strokeStyle = f; g.stroke(path) });
  const tx = new T.CanvasTexture(c); tx.anisotropy = 4;
  const mt = new T.ShaderMaterial({ uniforms: { m: { value: tx }, t: { value: 0 }, f: { value: SKY } }, vertexShader: 'varying vec2 p;varying float d;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;vec4 v=viewMatrix*w;d=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'uniform sampler2D m;uniform float t;uniform vec3 f;varying vec2 p;varying float d;void main(){vec2 u=vec2(p.x,-p.y)/297.5+.5;vec3 c=u.x<0.||u.x>1.||u.y<0.||u.y>1.?vec3(.122,.525,.659):texture2D(m,u).rgb;float w=sin(p.x*1.7+sin(p.y*.9+t*.5)*1.6+t*.6)*sin(p.y*2.3-t*.45+sin(p.x*.6)*2.);c+=smoothstep(.86,.97,w)*.13*(1.-smoothstep(45.,120.,d));c=mix(c,f,smoothstep(130.,320.,d));gl_FragColor=vec4(c,1.);}' });
  const sea = new T.Mesh(new T.PlaneGeometry(1000, 1000), mt); sea.rotation.x = -Math.PI / 2; scene.add(sea); V.sea = mt;
}
// 陸 ----------------------------------------------------------------
const pos = [], nor = [], cl = [], rng = [], topTri = [];
function slab(pl, h, top, side) {
  const toV = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new T.Vector2(r[i], r[i + 1])); return o };
  let o = toV(pl[0]); const hs = pl.slice(1).map(toV); const all = o.concat(...hs); if (T.ShapeUtils.isClockWise(o)) { } const f = T.ShapeUtils.triangulateShape(o, hs);
  for (const [a, b, c] of f) { const A = all[a], B = all[b], C = all[c]; const s = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x); for (const q of s > 0 ? [A, C, B] : [A, B, C]) { top.push(q.x, h, q.y) } }
  for (const r of [o, ...hs]) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; side.push(a, b, h) }
}
const pushV = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); cl.push(0, 0, 0) };
const sideQuad = (a, b, h) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = dy / l, nz = -dx / l; for (const [p, y] of [[a, h], [b, h], [a, -.2], [b, h], [b, -.2], [a, -.2]]) pushV(p.x, y, p.y, nx, 0, nz) };
PV.forEach((p, i) => { const h = H + (p.m ? .1 : 0), tp = [], sd = []; p.g.forEach(pl => slab(pl, h, tp, sd)); topTri[i] = tp; const s = pos.length / 3; for (let k = 0; k < tp.length; k += 3)pushV(tp[k], tp[k + 1], tp[k + 2], 0, 1, 0); rng.push([s, pos.length / 3]);
  p.g.forEach((pl, a) => pl.forEach((r, b) => { const L = r.length / 2; for (let k = 0; k < L; k++) if (p.e[a][b][k] < 0) sideQuad({ x: r[k * 2], y: r[k * 2 + 1] }, { x: r[(k + 1) % L * 2], y: r[(k + 1) % L * 2 + 1] }, h) })) });
{ const s0 = pos.length / 3, tp = [], sd = []; CTX.forEach(pl => slab(pl, .3, tp, sd)); for (let k = 0; k < tp.length; k += 3)pushV(tp[k], tp[k + 1], tp[k + 2], 0, 1, 0); for (let i = s0; i < pos.length / 3; i++) { cl[i * 3] = .83; cl[i * 3 + 1] = .82; cl[i * 3 + 2] = .74 } const s1 = pos.length / 3; for (let k = 0; k < sd.length; k += 3)sideQuad(sd[k], sd[k + 1], .3); for (let i = s1; i < pos.length / 3; i++) { cl[i * 3] = .5; cl[i * 3 + 1] = .52; cl[i * 3 + 2] = .46 } }
const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); const cA = new T.Float32BufferAttribute(cl, 3); lg.setAttribute('color', cA);
{ const a = cA.array; let prev = 0; PV.forEach((p, i) => { const e = i + 1 < N ? rng[i + 1][0] : rng[i][1]; for (let k = rng[i][1]; k < e; k++) { a[k * 3] = .13; a[k * 3 + 1] = .18; a[k * 3 + 2] = .22 } }); }
scene.add(new T.Mesh(lg, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
const vary = PV.map(() => rs() * .1 - .05);
// 境界線 --------------------------------------------------------------
const SEG = []; PV.forEach((p, i) => p.g.forEach((pl, a) => pl.forEach((r, b) => { const L = r.length / 2; for (let k = 0; k < L; k++) { const x = r[k * 2], y = r[k * 2 + 1], x2 = r[(k + 1) % L * 2], y2 = r[(k + 1) % L * 2 + 1], l = Math.hypot(x2 - x, y2 - y); if (l > .004) SEG.push([i, p.e[a][b][k], x, y, x2, y2, l, 1]) } })));
// 内側の向きを調べる
PV.forEach((p, i) => p.g.forEach(pl => { let s = 0; const r = pl[0], L = r.length / 2; for (let k = 0; k < L; k++) s += r[k * 2] * r[(k + 1) % L * 2 + 1] - r[(k + 1) % L * 2] * r[k * 2 + 1]; pl.sgn = s > 0 ? 1 : -1 }));
{ let z = 0; PV.forEach(p => p.g.forEach(pl => pl.forEach((r, b) => { let s = 0; const L = r.length / 2; for (let k = 0; k < L; k++) s += r[k * 2] * r[(k + 1) % L * 2 + 1] - r[(k + 1) % L * 2] * r[k * 2 + 1]; const d = (s > 0 ? 1 : -1) * (b ? -1 : 1); for (let k = 0; k < L; k++) { const l = Math.hypot(r[(k + 1) % L * 2] - r[k * 2], r[(k + 1) % L * 2 + 1] - r[k * 2 + 1]); if (l > .004) SEG[z++][7] = d } }))) }
const bp = new Float32Array(SEG.length * 12), bc = new Float32Array(SEG.length * 12), bi = []; for (let i = 0; i < SEG.length; i++) { const k = i * 4; bi.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) }
const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bp, 3)); bg.setAttribute('color', new T.BufferAttribute(bc, 3)); bg.setIndex(bi);
const bm = new T.Mesh(bg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); bm.frustumCulled = false; scene.add(bm);
const cInk = new T.Color(INK), cRed = new T.Color('#f0372b'), cWhite = new T.Color('#ffffff');
function paint() {
  const S = V.S, a = cA.array; PV.forEach((p, i) => { col.set(S.C[S.P[i].o].col).lerp(cWhite, .1); col.offsetHSL(0, .02, vary[i]); for (let k = rng[i][0]; k < rng[i][1]; k++) { a[k * 3] = col.r; a[k * 3 + 1] = col.g; a[k * 3 + 2] = col.b } }); cA.needsUpdate = true;
  SEG.forEach((s, z) => {
    const o = S.P[s[0]].o, e = s[1], q = e >= 0 ? S.P[e].o : null; let w = .05, y = H + .012, c = cInk; const h = PV[s[0]].m ? .1 : 0;
    if (e >= 0 && q === o) { w = .022 } else if (e >= 0) { w = .11; y += .004; if (M.atWar(S, o, q)) { w = .2; c = cRed } else if (o === S.me) { w = .14; c = cWhite } } else if (o === S.me) { w = .1; c = cWhite }
    const nx = -(s[5] - s[3]) / s[6] * s[7] * w, ny = (s[4] - s[2]) / s[6] * s[7] * w, ex = (s[4] - s[2]) / s[6] * w * .3, ey = (s[5] - s[3]) / s[6] * w * .3, k = z * 12; y += h;
    bp.set([s[2] - ex, y, s[3] - ey, s[4] + ex, y, s[5] + ey, s[2] + nx - ex, y, s[3] + ny - ey, s[4] + nx + ex, y, s[5] + ny + ey], k); for (let v = 0; v < 4; v++) { bc[k + v * 3] = c.r; bc[k + v * 3 + 1] = c.g; bc[k + v * 3 + 2] = c.b }
  }); bg.attributes.position.needsUpdate = bg.attributes.color.needsUpdate = true; names(); flags()
}
// 選択の光 -------------------------------------------------------------
const hl = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, depthWrite: false, side: T.DoubleSide })); hl.position.y = .02; hl.frustumCulled = false; scene.add(hl); let hlk = '';
const tg = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xff4436, transparent: true, opacity: .45, depthWrite: false, side: T.DoubleSide })); tg.position.y = .022; tg.frustumCulled = false; scene.add(tg); let tgk = '';
const fill = (m, l) => { m.geometry.dispose(); m.geometry = new T.BufferGeometry(); const a = []; for (const i of l) for (const v of topTri[i]) a.push(v); m.geometry.setAttribute('position', new T.Float32BufferAttribute(a, 3)); m.visible = !!l.length };
// 部品づくり ------------------------------------------------------------
function merge(parts) { const p = [], n = [], c = []; for (const [g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) { const h = g.index ? g.toNonIndexed() : g; m4.compose(v3.set(x, y, z), q4.setFromEuler(new T.Euler(rx, ry, rz)), sc.set(1, 1, 1)); h.applyMatrix4(m4); h.computeVertexNormals(); p.push(...h.attributes.position.array); n.push(...h.attributes.normal.array); col.set(color); for (let i = 0; i < h.attributes.position.count; i++)c.push(col.r, col.g, col.b) } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); o.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return o }
const box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n), ball = r => new T.SphereGeometry(r, 10, 8);
const mat = new T.MeshLambertMaterial({ vertexColors: true, transparent: true }); // 地面の国名より後に描くため transparent
const inst = (g, n) => { const m = new T.InstancedMesh(g, mat, n); for (let i = 0; i < n; i++)m.setColorAt(i, cWhite); m.count = 0; m.renderOrder = 2; m.frustumCulled = false; scene.add(m); return m };
const put = (m, i, x, y, z, ry = 0, s = 1, rx = 0) => { q4.setFromEuler(new T.Euler(rx, ry, 0, 'YXZ')); m4.compose(v3.set(x, y, z), q4, sc.setScalar(s)); m.setMatrixAt(i, m4) };
// 兵隊の駒:台座+体(国の色)+顔や銃(固定色)
const SOL = [inst(merge([[cyl(.4, .44, .1, 16), '#fff', 0, .05], [cyl(.17, .24, .42), '#fff', 0, .56], [box(.15, .3, .17), '#ddd', -.1, .25], [box(.15, .3, .17), '#ddd', .1, .25], [box(.1, .34, .12), '#eee', -.25, .58, .06, -.7], [box(.1, .34, .12), '#eee', .25, .58, .06, -.7], [new T.SphereGeometry(.2, 12, 6, 0, 6.3, 0, 1.6), '#ccc', 0, .98, 0]]), 700), inst(merge([[ball(.155), '#f4cfa4', 0, .93, .02], [box(.06, .07, .85), '#3a2d24', .05, .62, .3, 0, -.15], [box(.36, .06, .3), '#2a2f33', 0, .42, 0], [cyl(.215, .215, .035, 12), '#2a2f33', 0, .97, 0], [box(.28, .28, .12), '#6d5335', 0, .64, -.2]]), 700)];
const TNK = [inst(merge([[box(.78, .2, 1.1), '#fff', 0, .34], [box(.5, .2, .55), '#ddd', 0, .54, -.05], [box(.62, .08, .9), '#eee', 0, .46, 0]]), 300), inst(merge([[box(.22, .28, 1.2), '#2a2f33', -.4, .2], [box(.22, .28, 1.2), '#2a2f33', .4, .2], [cyl(.05, .06, .85, 8), '#3b4248', 0, .56, .6, Math.PI / 2], [cyl(.12, .12, .06, 10), '#3b4248', .1, .66, -.12]]), 300)];
const BOT = [inst(merge([[box(.55, .25, 1.3), '#fff', 0, .12], [new T.ConeGeometry(.39, .5, 4), '#fff', 0, .12, .88, Math.PI / 2, 0, 0], [box(.34, .24, .4), '#eee', 0, .36, -.25]]), 200), inst(merge([[cyl(.07, .09, .3, 8), '#e8503f', 0, .58, -.25], [box(.6, .06, 1.34), '#2a2f33', 0, .26, 0], [box(.12, .1, .4), '#39424a', 0, .34, .4]]), 200)];
const PLN = inst(merge([[cyl(.1, .06, 1.2, 8), '#e9eef0', 0, 0, 0, Math.PI / 2], [box(1.5, .04, .34), '#cfd8dc', 0, 0, .08], [box(.6, .04, .2), '#cfd8dc', 0, 0, -.5], [box(.04, .28, .22), '#ea4a3d', 0, .14, -.5]]), 60), MIS = inst(merge([[cyl(.08, .08, .9, 8), '#fff', 0, 0, 0, Math.PI / 2], [new T.ConeGeometry(.08, .25, 8), '#ea4a3d', 0, 0, .57, Math.PI / 2], [box(.36, .03, .18), '#39424a', 0, 0, -.38]]), 60);
const PUF = inst(merge([[new T.IcosahedronGeometry(.3, 0), '#fff']]), 160), puffs = [];
const SHD = new T.InstancedMesh(new T.CircleGeometry(.5, 14).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x0a1a22, transparent: true, opacity: .25, depthWrite: false }), 800); SHD.frustumCulled = false; SHD.renderOrder = 1.5; scene.add(SHD);
// 木・山・都市 ------------------------------------------------------------
const inR = (x, y, r) => { let o = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) o = !o; return o };
const BB = PV.map(p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.g.forEach(pl => { const r = pl[0]; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]) } }); return [a, b, c, d] });
const inP = (x, y, i) => { const b = BB[i]; return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && PV[i].g.some(pl => inR(x, y, pl[0]) && !pl.slice(1).some(h => inR(x, y, h))) };
V.at = (x, y) => { let f = -1; for (let i = 0; i < N; i++)if (inP(x, y, i)) { f = i; if (PV[i].m) return i } return f };
{
  const tr = []; PV.forEach((p, i) => { if (p.m) return; const b = BB[i], n = Math.min(16, p.a * .15 * (p.p[1] < -5 ? 1.6 : 1)); for (let k = 0, t = 0; k < n && t < 90; t++) { const x = b[0] + rs() * (b[2] - b[0]), y = b[1] + rs() * (b[3] - b[1]); if (!inP(x, y, i) || !inP(x + .3, y, i) || !inP(x - .3, y, i) || PV.some(q => Math.hypot(q.p[0] - x, q.p[1] - y) < 1.25)) continue; tr.push([x, y, .7 + rs() * .6]); k++ } });
  const TR = inst(merge([[cyl(.05, .07, .18, 6), '#6b4a2f', 0, .09], [new T.ConeGeometry(.24, .42, 7), '#2f7d4f', 0, .36], [new T.ConeGeometry(.17, .34, 7), '#3d9560', 0, .58]]), tr.length); TR.count = tr.length; tr.forEach((t, i) => put(TR, i, t[0], H, t[1], rs() * 6, t[2]));
  const mt = []; MAP.mt.forEach(([x0, y0, h0]) => { const x = x0 * SC, y = y0 * SC, h = h0 * 1.25; for (let k = 0; k < 5; k++) { const a = x + (rs() - .5) * 2.4, b = y + (rs() - .5) * 2; if (V.at(a, b) >= 0 && !PV.some(q => Math.hypot(q.p[0] - a, q.p[1] - b) < 1.3)) mt.push([a, b, h * (.6 + rs() * .55)]) } });
  const MT = inst(merge([[new T.ConeGeometry(.62, 1.15, 6), '#8d9691', 0, .56], [new T.ConeGeometry(.275, .5, 6), '#ffffff', 0, .9]]), mt.length); MT.count = mt.length; mt.forEach((t, i) => put(MT, i, t[0], H - .02, t[1], rs() * 6, t[2]));
  const CT = inst(merge([[cyl(.24, .28, .07, 18), '#fff', 0, .035], [cyl(.29, .29, .03, 18), '#14212b', 0, .012]]), N); CT.count = N; const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .2 : .48; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r) }
  const sg = new T.ExtrudeGeometry(st, { depth: .12, bevelEnabled: false }); sg.rotateX(-Math.PI / 2); const CP = inst(merge([[sg, '#ffd34a']]), 60); let c = 0; PV.forEach((p, i) => { put(CT, i, p.p[0], H + (p.m ? .1 : 0), p.p[1], 0, p.cap ? .01 : 1); if (p.cap) put(CP, c++, p.p[0], H + (p.m ? .1 : 0), p.p[1], 0, p.m ? .7 : 1) }); CP.count = c
}
// 旗 -----------------------------------------------------------------
const fi = {}; MAP.flags.forEach((f, i) => fi[f] = i); const FR = Math.ceil(MAP.flags.length / 8); const fim = new Image(); fim.src = FLAGS; const ftx = new T.Texture(fim); fim.onload = () => { ftx.needsUpdate = true };
V.flagCss = f => `background-image:url(${FLAGS});background-position:${fi[f] % 8 / 7 * 100}% ${(fi[f] / 8 | 0) / (FR - 1) * 100}%`;
const fmat = new T.MeshBasicMaterial({ map: ftx, side: T.DoubleSide }), FG = []; const pole = inst(merge([[cyl(.035, .045, 1.9, 6), '#f5f5f5', 0, .95], [ball(.075), '#ffc62e', 0, 1.93]]), 60);
{ let c = 0; PV.forEach((p, i) => { if (!p.cap) return; const s = p.m ? .6 : 1; put(pole, c++, p.p[0] + .42 * s, H, p.p[1] - .32 * s, 0, s); const g = new T.PlaneGeometry(1.1, .74, 5, 1); const m = new T.Mesh(g, fmat); m.position.set(p.p[0] + (.42 + .58) * s, H + 1.5 * s, p.p[1] - .32 * s); m.scale.setScalar(s); m.uv0 = g.attributes.uv.array.slice(); scene.add(m); FG.push([i, m, '']) }); pole.count = c }
function flags() { for (const F of FG) { const f = V.S.C[V.S.P[F[0]].o].f; if (F[2] === f) continue; F[2] = f; const k = fi[f], a = F[1].geometry.attributes.uv; for (let i = 0; i < a.count; i++) { a.array[i * 2] = (k % 8 + .02 + F[1].uv0[i * 2] * .96) / 8; a.array[i * 2 + 1] = 1 - ((k / 8 | 0) + .98 - F[1].uv0[i * 2 + 1] * .96) / FR } a.needsUpdate = true } }
// 地面の国名 ------------------------------------------------------------
const NM = {}; function names() {
  const S = V.S, g = {}; PV.forEach((p, i) => { (g[S.P[i].o] = g[S.P[i].o] || []).push(i) });
  for (const c in S.C) {
    const L = g[c]; let n = NM[c]; if (!L || L.every(i => PV[i].m)) { if (n) n.visible = false; continue }
    // 一番大きい地続きの領土
    const left = new Set(L); let best = [], ba = 0; while (left.size) { const s = [left.values().next().value]; left.delete(s[0]); for (let k = 0; k < s.length; k++)for (const j of PV[s[k]].l) if (left.has(j)) { left.delete(j); s.push(j) } const a = s.reduce((t, i) => t + PV[i].a, 0); if (a > ba) { ba = a; best = s } }
    let W = 0, x = 0, y = 0; const P = []; for (const i of best) { const b = BB[i], w = PV[i].a, cx = (PV[i].p[0] + (b[0] + b[2]) / 2) / 2, cy = (PV[i].p[1] + (b[1] + b[3]) / 2) / 2, rx = (b[2] - b[0]) ** 2 / 14, ry = (b[3] - b[1]) ** 2 / 14; P.push([cx, cy, w, rx, ry]); W += w; x += cx * w; y += cy * w } x /= W; y /= W; let xx = 0, yy = 0, xy = 0; for (const p of P) { xx += p[2] * ((p[0] - x) ** 2 + p[3]); yy += p[2] * ((p[1] - y) ** 2 + p[4]); xy += p[2] * (p[0] - x) * (p[1] - y) } xx /= W; yy /= W; xy /= W;
    let an = .5 * Math.atan2(2 * xy, xx - yy); const tr = (xx + yy) / 2, dt = Math.hypot((xx - yy) / 2, xy), l1 = Math.sqrt(tr + dt), l2 = Math.sqrt(Math.max(.05, tr - dt)); let len = l1 * 2.7, hh = l2 * 1.5; if (Math.abs(an) > 1.05) { an = 0; len = Math.sqrt(xx) * 2.9; hh = Math.sqrt(yy) * 1.2 }
    if (!n) { n = NM[c] = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false, depthFunc: T.GreaterDepth })); n.renderOrder = 1; scene.add(n) } n.visible = true; const nm = S.C[c].n, k = nm.length;
    if (n.t !== nm) { n.t = nm; const cv = document.createElement('canvas'), G = cv.getContext('2d'); cv.width = k * 96; cv.height = 112; G.font = "800 88px 'M PLUS Rounded 1c','Hiragino Sans',sans-serif"; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillStyle = '#14212b'; for (let i = 0; i < k; i++)G.fillText(nm[i], i * 96 + 48, 60); if (n.material.map) n.material.map.dispose(); n.material.map = new T.CanvasTexture(cv); n.material.map.minFilter = T.LinearFilter; n.material.needsUpdate = true }
    const h = Math.min(len / k * 1.15, hh, 12), w = Math.min(len, h * k * 1.25); n.scale.set(w, 1, h); n.rotation.y = -an; n.position.set(x, H - .04, y)
  }
}
V.refont = () => { for (const c in NM) NM[c].t = ''; if (V.S) names() };
// カメラ -----------------------------------------------------------------
const C = V.cam = { x: 4, z: 4, d: 110, yaw: 0, tx: 4, tz: 4, td: 110, tyaw: 0, off: 0, offy: 0 }; let W = 1, HH = 1, dpr = 1;
V.resize = () => { W = innerWidth; HH = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(dpr); R.setSize(W, HH, false); ov.width = W * dpr; ov.height = HH * dpr; cam.aspect = W / HH; cam.updateProjectionMatrix() };
addEventListener('resize', V.resize); V.resize();
V.focus = (i, d) => { C.tx = PV[i].p[0]; C.tz = PV[i].p[1]; if (d) C.td = d };
V.clampCam = () => { C.td = Math.max(11, Math.min(175, C.td)); C.tx = Math.max(-102, Math.min(102, C.tx)); C.tz = Math.max(-88, Math.min(74, C.tz)) };
const ray = new T.Raycaster(), pl = new T.Plane(UP, -H), nd = new T.Vector2();
V.ground = (x, y) => { nd.set(x / W * 2 - 1, 1 - y / HH * 2); ray.setFromCamera(nd, cam); const p = ray.ray.intersectPlane(pl, new T.Vector3()); return p && [p.x, p.z] };
V.pick = (x, y) => { for (let k = V.hits.length - 1; k >= 0; k--) { const h = V.hits[k]; if (x > h[0] - 5 && x < h[2] + 5 && y > h[1] - 5 && y < h[3] + 5) return { a: h[4] } } const g = V.ground(x, y); return { p: g ? V.at(g[0], g[1]) : -1 } };
const scr = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * HH, v3.z] };
const man = n => n >= 1e4 ? (n / 1e4).toFixed(n >= 1e5 ? 0 : 1) + '万' : n >= 1000 ? Math.round(n / 100) / 10 + '千' : Math.max(0, Math.round(n)) + ''; V.man = man;
V.boom = (i, big) => { const p = PV[i].p; for (let k = 0; k < (big ? 22 : 5); k++)puffs.push({ x: p[0] + (Math.random() - .5) * (big ? 1.2 : .9), z: p[1] + (Math.random() - .5) * (big ? 1.2 : .9), y: H + .2, t: 0, l: .5 + Math.random() * .6, s: (big ? 1.5 : .6) * (.5 + Math.random()), v: Math.random() * (big ? 2.5 : .8), c: Math.random() < .5 ? '#ffb13d' : Math.random() < .5 ? '#ff6b3d' : '#f4f1ea' }); if (big && !calm) V.shake = .35 };
// 部隊の位置 ----------------------------------------------------------------
// 各領土の中に、たがいに離れた待機場所を用意する
const SLOT = PV.map((p, i) => {
  const b = BB[i], c = [], o = []; for (let t = 0; t < 260; t++) { const x = b[0] + rs() * (b[2] - b[0]), y = b[1] + rs() * (b[3] - b[1]), e = .55; if (Math.hypot(x - p.p[0], y - p.p[1]) > 1 && inP(x, y, i) && inP(x + e, y, i) && inP(x - e, y, i) && inP(x, y + e, i) && inP(x, y - e, i)) c.push([x, y]) }
  while (o.length < 12 && c.length) { let k = 0, m = -1; c.forEach((q, j) => { const near = Math.min(...o.map(w => Math.hypot(w[0] - q[0], w[1] - q[1])), 99), home = Math.hypot(q[0] - p.p[0], q[1] - p.p[1]), v = o.length ? Math.min(near, 3.4) - home * .12 : -Math.abs(home - 1.5) + 50; if (v > m) { m = v; k = j } }); const q = c.splice(k, 1)[0]; if (o.length && Math.min(...o.map(w => Math.hypot(w[0] - q[0], w[1] - q[1]))) < 1.15) break; o.push(q) }
  return o
});
// 場所が足りなければ、既存の場所のすぐ横に並べる(海の上には出さない)
const spot = (i, k) => { const L = SLOT[i]; if (L[k]) return L[k]; const z = L.length, b = z ? L[k % z] : PV[i].p, r = z ? .5 + .2 * (k / z | 0) : PV[i].m ? .6 : .8; for (let t = 0; t < 8; t++) { const a = k * 2.4 + 2.1 + t * .8, x = b[0] + Math.cos(a) * r, y = b[1] + Math.sin(a) * r; if (inP(x, y, i)) return [x, y] } return b };
function place(S) {
  const used = {}; for (const u of S.A) { if (u.sp !== u.p) { u.sp = u.p; u.k = -1 } const s = used[u.p] = used[u.p] || new Set(); if (u.k >= 0) { if (s.has(u.k)) u.k = -1; else s.add(u.k) } }
  for (const u of S.A) if (u.k < 0) { const s = used[u.p], n = Math.max(SLOT[u.p].length, s.size + 1); let b = -1, bd = 1e9; for (let k = 0; k < n; k++)if (!s.has(k)) { const q = spot(u.p, k), d = u.x == null ? k : Math.hypot(q[0] - u.x, q[1] - u.z); if (d < bd) { bd = d; b = k } } u.k = b; s.add(b) }
  for (const u of S.A) {
    let [x, z] = spot(u.p, u.k), ry = u.ry == null ? .4 : u.ry, sea = 0; const x0 = x, z0 = z;
    if (u.path.length && u.pr > 0) { const q = PV[u.path[0]].p, e = M.edge(u.p, u.path[0]); let pts = [[x, z], [q[0], q[1]]]; if (e && e.sea) { const s = PV[u.p].s.find(s => s[0] === u.path[0]); if (s) pts = [[x, z], [s[1], s[2]], [s[3], s[4]], q] } const ls = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])); let d = u.pr * ls.reduce((a, b) => a + b, 0), i = 0; while (i < ls.length - 1 && d > ls[i]) d -= ls[i++]; const f = ls[i] ? Math.min(1, d / ls[i]) : 0, A = pts[i], B = pts[i + 1], L = ls[i] || 1, off = (u.id * 7 % 5 - 2) * .5 * Math.sin(u.pr * Math.PI); x = A[0] + (B[0] - A[0]) * f - (B[1] - A[1]) / L * off; z = A[1] + (B[1] - A[1]) * f + (B[0] - A[0]) / L * off; ry = Math.atan2(B[0] - A[0], B[1] - A[1]); sea = e && e.sea && i === 1 ? 1 : 0 }
    if (u.x == null || Math.hypot(u.x - x, u.z - z) > 12) { u.x = x; u.z = z } else { const dx = x - u.x, dz = z - u.z; if (!u.path.length && Math.hypot(dx, dz) > .3) ry = Math.atan2(dx, dz); const kk = Math.hypot(dx, dz) > 1.2 ? .045 : .1; u.x += dx * kk; u.z += dz * kk } u.ry = ry; u.sea = sea
  }
}
let t0 = 0, dirty = true; V.dirty = () => { dirty = true }; V.paint = paint;
V.frame = now => {
  const S = V.S; if (!S) return; const dt = Math.max(0, Math.min(.05, (now - t0) / 1000 || 0)); t0 = now; const tt = now / 1000;
  if (dirty) { dirty = false; paint() }
  V.clampCam(); const k = calm ? 1 : 1 - Math.exp(-dt * 11); C.x += (C.tx - C.x) * k; C.z += (C.tz - C.z) * k; C.d += (C.td - C.d) * k; C.yaw += (C.tyaw - C.yaw) * k;
  const pit = .78 + Math.min(1, Math.max(0, (C.d - 14) / 110)) * .34, cp = Math.cos(pit) * C.d; let sx = 0; if (V.shake > 0) { V.shake -= dt; sx = Math.sin(tt * 70) * V.shake * .5 }
  cam.position.set(C.x + Math.sin(C.yaw) * cp + sx, Math.sin(pit) * C.d, C.z + Math.cos(C.yaw) * cp); cam.lookAt(C.x + sx, 0, C.z); cam.setViewOffset(W, HH, -C.off * W, -C.offy * HH, W, HH); scene.fog.near = C.d + 50; scene.fog.far = C.d + 220; V.sea.uniforms.t.value = calm ? 0 : tt; cam.updateMatrixWorld();
  for (const n in NM) NM[n].material.opacity = C.d < 32 ? .22 : .5;
  const hk = V.sel + ''; if (hk !== hlk) { hlk = hk; fill(hl, V.sel >= 0 ? [V.sel] : []) } hl.material.opacity = .34 + Math.sin(tt * 4) * .1; const tk = V.targets ? V.targets.join() : ''; if (tk !== tgk) { tgk = tk; fill(tg, V.targets || []) } tg.material.opacity = .34 + Math.sin(tt * 5) * .12;
  if (!calm) for (const F of FG) { const a = F[1].geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, Math.sin(tt * 4 + x * 4 + F[0]) * .07 * (x + .55)) } a.needsUpdate = true }
  place(S); let s = 0, t = 0, b = 0, sh = 0; const us = Math.max(.8, Math.min(1.9, C.d / 52));
  for (const u of S.A) { const hop = u.path.length && u.pr > 0 && !u.sea && !calm ? Math.abs(Math.sin(tt * 7 + u.id)) * (u.t === 'inf' ? .03 : .008) : u.bt && !calm ? Math.abs(Math.sin(tt * 16 + u.id)) * .025 : 0; let K, i; if (u.sea) { K = BOT; i = b++ } else if (u.t === 'tank') { K = TNK; i = t++ } else { K = SOL; i = s++ } if (i >= K[0].instanceMatrix.count) continue; col.set(S.C[u.o].col).lerp(cWhite, .06); for (const m of K) put(m, i, u.x, (u.sea ? .05 : H) + hop * us, u.z, u.ry, us); K[0].setColorAt(i, col); if (!u.sea && sh < 800) put(SHD, sh++, u.x + .12 * us, H + .03, u.z + .06 * us, 0, us) }
  SOL.forEach(m => { m.count = Math.min(700, s) }); TNK.forEach(m => { m.count = Math.min(300, t) }); BOT.forEach(m => { m.count = Math.min(200, b) }); SHD.count = sh; SHD.instanceMatrix.needsUpdate = true; for (const K of [SOL, TNK, BOT]) { K[0].instanceMatrix.needsUpdate = K[1].instanceMatrix.needsUpdate = true; K[0].instanceColor.needsUpdate = true }
  let pa = 0, mi = 0; for (const f of S.F) { const A = PV[f.a].p, B = PV[f.b].p, r = Math.min(1, f.pr), x = A[0] + (B[0] - A[0]) * r, z = A[1] + (B[1] - A[1]) * r, y = H + Math.sin(r * Math.PI) * (f.k === 'air' ? 2.2 : f.d * 2) + .4, ry = Math.atan2(B[0] - A[0], B[1] - A[1]); if (f.k === 'air') pa < 60 && put(PLN, pa++, x, y, z, ry, us * 1.25); else mi < 60 && put(MIS, mi++, x, y, z, ry, us * 1.2, -Math.cos(r * Math.PI) * .9) } PLN.count = pa; MIS.count = mi; PLN.instanceMatrix.needsUpdate = MIS.instanceMatrix.needsUpdate = true;
  if (V.run) for (const u of S.A) if (u.bt && !u.pr && Math.random() < dt * 3.5 && puffs.length < 120) V.boom(u.p); let n = 0; for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; if (p.t > p.l) { puffs.splice(i, 1); continue } if (n < 160) { const r = p.t / p.l; put(PUF, n, p.x, p.y + p.v * r, p.z, p.t * 3, p.s * Math.sin(r * Math.PI)); PUF.setColorAt(n++, col.set(p.c)) } } PUF.count = n; PUF.instanceMatrix.needsUpdate = PUF.instanceColor.needsUpdate = true;
  R.render(scene, cam); overlay(S)
};
// 文字と部隊札 ------------------------------------------------------------
const F = "'M PLUS Rounded 1c','Hiragino Sans',sans-serif"; const rr = (x, y, w, h, r) => { g2.beginPath(); g2.moveTo(x + r, y); g2.arcTo(x + w, y, x + w, y + h, r); g2.arcTo(x + w, y + h, x, y + h, r); g2.arcTo(x, y + h, x, y, r); g2.arcTo(x, y, x + w, y, r); g2.closePath() };
function overlay(S) {
  g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W, HH); V.hits = []; g2.lineJoin = 'round'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; const d = C.d, me = S.me;
  // 移動の矢印
  for (const u of S.A) if (u.o === me && u.path.length) { const on = V.arm.has(u.id); g2.beginPath(); let p = scr(u.x, H, u.z); g2.moveTo(p[0], p[1]); for (const i of u.path) { p = scr(PV[i].p[0], H, PV[i].p[1]); g2.lineTo(p[0], p[1]) } g2.strokeStyle = '#14212b'; g2.lineWidth = on ? 7 : 5; g2.setLineDash([]); g2.globalAlpha = on ? 1 : .55; g2.stroke(); g2.strokeStyle = M.atWar(S, me, S.P[u.path[u.path.length - 1]].o) ? '#ff5a4c' : '#ffd34a'; g2.lineWidth = on ? 3.5 : 2; g2.stroke(); g2.globalAlpha = 1 }
  const late = []; // 占領の進みぐあいは部隊札より手前に描く
  for (let i = 0; i < N; i++) {
    const p = PV[i], P = S.P[i], show = i === V.sel || (p.cap ? d < 72 : d < 42 && !(p.m)) || P.k > 0; if (!show) continue; const s = scr(p.p[0], H, p.p[1]); if (s[2] > 1 || s[0] < -60 || s[0] > W + 60 || s[1] < -30 || s[1] > HH + 60) continue;
    const sz = i === V.sel ? 16 : p.cap ? 14 : 13; g2.font = '800 ' + sz + 'px ' + F; const y = s[1] + 12 + 190 / d; if (P.k > 0 || i === V.sel || d < (p.cap ? 72 : 42)) { g2.strokeStyle = '#ffffffee'; g2.lineWidth = 4; g2.strokeText(p.n, s[0], y); g2.fillStyle = '#14212b'; g2.fillText(p.n, s[0], y) }
    if (P.k > 0) late.push(() => { const w = 54; g2.fillStyle = '#14212b'; rr(s[0] - w / 2 - 2, y + 9, w + 4, 11, 5); g2.fill(); g2.fillStyle = '#ff5a4c'; g2.fillRect(s[0] - w / 2, y + 11, w * Math.min(1, P.k), 7);
      const n = S.A.reduce((t, u) => u.o === P.kb && u.p === i && !u.pr ? t + u.n : t, 0); if (n) { const t = '占領まで' + Math.ceil(M.capDays(S, i, n, P.kb) * (1 - P.k)) + '日'; g2.font = '800 13px ' + F; g2.strokeStyle = '#ffffffee'; g2.lineWidth = 4; g2.strokeText(t, s[0], y + 30); g2.fillStyle = '#c22a1e'; g2.fillText(t, s[0], y + 30) } });
  }
  // 部隊札:同じ国・同じ場所はまとめる
  const G = new Map(); for (const u of S.A) { const mine = u.o === me, war = M.atWar(S, me, u.o); if (!mine && !war && d > 60) continue; const k = u.o + (u.pr > 0 || d < 58 ? 'm' + u.id : 'p' + u.p); const o = G.get(k) || G.set(k, { u: [], n: 0, x: u.x, z: u.z, o: u.o, bt: 0, mine, war }).get(k); o.u.push(u.id); o.n += u.n; o.bt |= u.bt }
  const us = Math.max(.8, Math.min(1.9, d / 52)), list = [...G.values()].map(o => { const s = scr(o.x, H + 1.3 * us, o.z); return { ...o, s } }).filter(o => o.s[2] < 1 && o.s[0] > -50 && o.s[0] < W + 50 && o.s[1] > -20 && o.s[1] < HH + 20).sort((a, b) => a.mine - b.mine || a.s[1] - b.s[1]); const small = d > 95; const used = [];
  for (const o of list) {
    const txt = man(o.n), w = small ? 46 : 62, h = small ? 17 : 22; let x = o.s[0] - w / 2, y = o.s[1] - h; for (let t = 0; t < 4; t++) { const c = used.find(r => Math.abs(r[0] - x) < w && Math.abs(r[1] - y) < h); if (!c) break; y = c[1] - h - 1 } used.push([x, y]); const on = o.u.some(i => V.arm.has(i));
    rr(x, y, w, h, 6); g2.fillStyle = on ? '#ffc62e' : o.mine ? '#ffffff' : o.war ? '#f0473a' : M.allied(S, me, o.o) ? '#cfe6ff' : '#dfe6e9'; g2.fill(); g2.lineWidth = on ? 3 : 2; g2.strokeStyle = '#14212b'; g2.stroke();
    const k = fi[S.C[o.o].f], fw = small ? 15 : 20, fh = fw * .75; if (fim.complete) g2.drawImage(fim, k % 8 * 96, (k / 8 | 0) * 72, 96, 72, x + 4, y + (h - fh) / 2, fw, fh); g2.fillStyle = o.war && !on ? '#fff' : '#14212b'; g2.font = '800 ' + (small ? 12 : 14) + 'px ' + F; g2.fillText(txt, x + fw + 4 + (w - fw - 6) / 2, y + h / 2 + 1);
    if (o.u.length > 1 && !small) { g2.fillStyle = '#14212b'; g2.beginPath(); g2.arc(x + w, y, 8, 0, 7); g2.fill(); g2.fillStyle = '#fff'; g2.font = '800 12px ' + F; g2.fillText(o.u.length, x + w, y + .5) } if (o.mine) V.hits.push([x, y, x + w, y + h, o.u])
  }
  late.forEach(f => f())
}
})();
