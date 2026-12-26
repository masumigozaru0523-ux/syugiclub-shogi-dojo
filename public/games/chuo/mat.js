/* 見た目の材料：1 枚の「重ね合わせテクスチャ」に全部の模様を入れて、町のかたまり 1 つを 1 回で描く（iPad でも軽い） */
import * as THREE from 'three';
export const LOW = !!window.YG_LOW;
const Q = LOW ? 256 : 512;
export const J = '"M PLUS 1p","Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif';
export const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); f(x, w, h); return c; };
let sd = 7; export const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; export const seed = v => { sd = (v * 7919 + 13) % 2147483646 + 1; };
const noise = (x, n, a, b, r) => { for (let i = 0; i < n; i++) { const v = rnd(); x.fillStyle = `rgba(${v < .5 ? a : b},${.04 + rnd() * .1})`; const q = r * (.3 + rnd()); x.fillRect(rnd() * 512, rnd() * 512, q, q); } };
/* 窓は「光るところ」としておぼえておく（夜に明かりがつく） */
let G = null; const win = (x, a, b, w, h, c1, c2) => { const g = x.createLinearGradient(a, b, a + w * .5, b + h); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(a, b, w, h); G.push([a, b, w, h]); };
const DRAW = [
  x => { x.fillStyle = '#c9c6c0'; x.fillRect(0, 0, 512, 512); noise(x, 900, '90,86,80', '255,255,255', 26); x.strokeStyle = 'rgba(80,76,70,.25)'; x.lineWidth = 2; for (let i = 0; i <= 2; i++) { x.strokeRect(0, i * 256, 512, 256); } for (let i = 0; i < 24; i++) { x.fillStyle = 'rgba(70,66,60,.08)'; x.fillRect(rnd() * 512, 0, 4 + rnd() * 12, 200 + rnd() * 300); } },
  /* マンション：ベランダ。2 階ぶん×2 部屋 */
  x => { x.fillStyle = '#e4ded4'; x.fillRect(0, 0, 512, 512); noise(x, 300, '120,110,100', '255,255,255', 20); for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const X = c * 256, Y = r * 256; x.fillStyle = '#6d6a68'; x.fillRect(X + 14, Y + 26, 228, 150); win(x, X + 24, Y + 40, 96, 130, '#5a6c7c', '#2e3a46'); win(x, X + 134, Y + 40, 98, 130, '#64788a', '#33404c'); x.fillStyle = '#d8d4cc'; x.fillRect(X + 120, Y + 36, 12, 140); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(X + 14, Y + 26, 228, 22); if (rnd() > .4) { ['#f4f4f0', '#8fb0d0', '#e0a8a0', '#d8d0a0'].forEach((k, i) => { x.fillStyle = k; x.fillRect(X + 40 + i * 26, Y + 84, 18, 40); }); } x.fillStyle = '#f2eee6'; x.fillRect(X + 6, Y + 156, 244, 66); x.fillStyle = 'rgba(90,84,76,.35)'; for (let i = 0; i < 15; i++) x.fillRect(X + 14 + i * 16, Y + 164, 3, 50); x.fillStyle = '#fbf8f2'; x.fillRect(X + 2, Y + 150, 252, 9); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X, Y + 222, 256, 6); x.fillStyle = '#bfb8ae'; x.fillRect(X + 248, Y, 9, 256); } },
  /* 事務所のビル：横長の窓 */
  x => { x.fillStyle = '#b9bcc0'; x.fillRect(0, 0, 512, 512); noise(x, 300, '80,84,90', '255,255,255', 18); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { win(x, c * 128 + 9, r * 128 + 26, 110, 70, '#7f97a8', '#36444f'); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(c * 128 + 62, r * 128 + 26, 4, 70); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(c * 128 + 9, r * 128 + 26, 110, 7); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(c * 128 + 5, r * 128 + 97, 118, 5); } },
  /* ガラスのビル */
  x => { x.fillStyle = '#8b98a4'; x.fillRect(0, 0, 512, 512); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = 90 + rnd() * 60 | 0; win(x, c * 128 + 4, r * 128 + 4, 120, 92, `rgb(${v},${v + 34},${v + 56})`, `rgb(${v * .45 | 0},${v * .6 | 0},${v * .72 | 0})`); x.fillStyle = '#56636f'; x.fillRect(c * 128 + 4, r * 128 + 98, 120, 26); } x.fillStyle = 'rgba(255,255,255,.10)'; x.beginPath(); x.moveTo(0, 380); x.lineTo(380, 0); x.lineTo(500, 0); x.lineTo(0, 500); x.fill(); },
  /* 家（よこ張りの外かべ） */
  x => { x.fillStyle = '#efe9dd'; x.fillRect(0, 0, 512, 512); x.fillStyle = 'rgba(110,96,80,.16)'; for (let i = 0; i < 32; i++) x.fillRect(0, i * 16, 512, 2); for (let r = 0; r < 2; r++) { const Y = r * 256; [[50, 150], [310, 120]].forEach(([a, w]) => { x.fillStyle = '#fbfaf6'; x.fillRect(a - 8, Y + 62, w + 16, 122); win(x, a, Y + 70, w, 106, '#7e909c', '#3b4750'); x.fillStyle = '#f4f2ee'; x.fillRect(a + w / 2 - 3, Y + 70, 6, 106); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(a - 8, Y + 184, w + 16, 5); }); x.fillStyle = 'rgba(100,84,70,.35)'; x.fillRect(0, Y + 246, 512, 10); } },
  /* 家（ぬり壁・濃い帯） */
  x => { x.fillStyle = '#dcd3c6'; x.fillRect(0, 0, 512, 512); noise(x, 1200, '120,104,86', '255,250,240', 9); for (let r = 0; r < 2; r++) { const Y = r * 256; x.fillStyle = '#7b5a42'; if (r) x.fillRect(200, Y, 120, 256); [[40, 110], [226, 68], [366, 110]].forEach(([a, w]) => { x.fillStyle = '#4b4642'; x.fillRect(a - 6, Y + 66, w + 12, 116); win(x, a, Y + 72, w, 104, '#8397a2', '#37424b'); x.fillStyle = '#4b4642'; x.fillRect(a + w / 2 - 2, Y + 72, 4, 104); }); } },
  /* 店の 1 階 */
  x => { x.fillStyle = '#d6d2ca'; x.fillRect(0, 0, 512, 512); const C = ['#c8402e', '#2c6aa8', '#e0a020', '#2f8a5a']; for (let i = 0; i < 2; i++) { const X = i * 256; x.fillStyle = C[i * 2 + 1]; x.fillRect(X + 8, 30, 240, 90); G.push([X + 8, 30, 240, 90]); x.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { x.fillRect(X + 40 + k * 46, 56, 32, 8); x.fillRect(X + 40 + k * 46, 74, 32, 8); x.fillRect(X + 52 + k * 46, 50, 8, 48); } for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#fff' : C[(i * 2 + 2) % 4]; x.fillRect(X + 8 + k * 30, 124, 30, 34); } win(x, X + 14, 164, 140, 330, '#c8d2d0', '#5a6a70'); win(x, X + 164, 164, 78, 330, '#b8c4c4', '#4a585e'); x.fillStyle = '#5a5650'; x.fillRect(X + 154, 160, 10, 352); x.fillStyle = 'rgba(200,150,90,.5)'; x.fillRect(X + 24, 380, 120, 100); } },
  /* 石積みのよう壁 */
  x => { x.fillStyle = '#8d8a80'; x.fillRect(0, 0, 512, 512); for (let r = 0; r < 8; r++) for (let c = -1; c < 8; c++) { const v = 128 + rnd() * 44 | 0; x.fillStyle = `rgb(${v},${v - 3},${v - 12})`; x.fillRect(c * 64 + (r % 2) * 32 + 3, r * 64 + 3, 58, 58); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(c * 64 + (r % 2) * 32 + 3, r * 64 + 54, 58, 7); } noise(x, 700, '60,70,40', '180,176,160', 16); },
  /* かわら屋根 */
  x => { x.fillStyle = '#8c8c90'; x.fillRect(0, 0, 512, 512); for (let r = 0; r < 16; r++) { for (let c = 0; c < 16; c++) { const g = x.createLinearGradient(c * 32, 0, c * 32 + 32, 0); g.addColorStop(0, '#6c6c72'); g.addColorStop(.5, '#b4b4ba'); g.addColorStop(1, '#707076'); x.fillStyle = g; x.fillRect(c * 32, r * 32, 32, 27); } x.fillStyle = '#4a4a50'; x.fillRect(0, r * 32 + 27, 512, 5); } },
  /* ホームの床 */
  x => { x.fillStyle = '#a9a7a3'; x.fillRect(0, 0, 512, 512); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = 160 + rnd() * 16 | 0; x.fillStyle = `rgb(${v},${v - 1},${v - 5})`; x.fillRect(c * 128 + 2, r * 128 + 2, 124, 124); } noise(x, 900, '60,58,54', '240,240,236', 8); },
  /* 砂利 */
  x => { x.fillStyle = '#76706a'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const v = 88 + rnd() * 92 | 0; x.fillStyle = `rgb(${v},${v * .95 | 0},${v * .88 | 0})`; x.beginPath(); const a = rnd() * 512, b = rnd() * 512, r = 3 + rnd() * 6; x.ellipse(a, b, r, r * (.5 + rnd() * .5), rnd() * 6, 0, 7); x.fill(); x.fillStyle = 'rgba(20,16,12,.25)'; x.fillRect(a - r * .4, b + r * .4, r, 1.5); } },
  /* 線路（まくら木つき）：横 3m・たて 2.4m に 4 本 */
  x => { DRAW[10](x); for (let i = 0; i < 4; i++) { const y = i * 128 + 40; x.fillStyle = 'rgba(20,16,12,.35)'; x.fillRect(44, y + 5, 424, 52); const g = x.createLinearGradient(0, y, 0, y + 50); g.addColorStop(0, '#b6b0a6'); g.addColorStop(.5, '#c6c0b6'); g.addColorStop(1, '#8c867c'); x.fillStyle = g; x.fillRect(46, y, 420, 48); x.fillStyle = 'rgba(110,70,40,.45)'; for (const a of [148, 340]) x.fillRect(a - 8, y, 34, 48); x.fillStyle = '#4c443c'; for (const a of [140, 176, 334, 370]) x.fillRect(a - 5, y + 10, 12, 28); } x.fillStyle = 'rgba(96,60,34,.20)'; x.fillRect(120, 0, 86, 512); x.fillRect(312, 0, 86, 512); },
  /* 草 */
  x => { x.fillStyle = '#b9bd9c'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 6500; i++) { const v = 130 + rnd() * 110 | 0; x.strokeStyle = `rgba(${v},${v},${v * .72 | 0},.55)`; x.lineWidth = 1 + rnd() * 2; const a = rnd() * 512, b = rnd() * 512; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd() * 10 - 5, b - 6 - rnd() * 12); x.stroke(); } },
  /* 町の地面 */
  x => { x.fillStyle = '#a5a4a0'; x.fillRect(0, 0, 512, 512); noise(x, 2600, '70,70,70', '230,228,222', 14); },
  /* 金属の板 */
  x => { x.fillStyle = '#d6d9dc'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(60,66,72,.32)'; x.fillRect(i * 32, 0, 3, 512); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(i * 32 + 4, 0, 3, 512); } noise(x, 260, '90,90,90', '255,255,255', 24); },
  /* 葉 */
  x => { x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 4200; i++) { const v = 90 + rnd() * 165 | 0; x.fillStyle = `rgba(${v},${v},${v},.7)`; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 512, 5 + rnd() * 9, 3 + rnd() * 4, rnd() * 6, 0, 7); x.fill(); } }
];
export const LAY = { conc: 0, man: 1, off: 2, glass: 3, hA: 4, hB: 5, shop: 6, stone: 7, tile: 8, plat: 9, bal: 10, trk: 11, grass: 12, city: 13, metal: 14, leaf: 15 };
export const U = { night: { value: 0 }, wet: { value: 0 }, snow: { value: 0 }, amb: { value: 1 } };
export function arrayMat() {
  const n = DRAW.length, buf = new Uint8Array(Q * Q * 4 * n); seed(3);
  DRAW.forEach((f, i) => { G = []; const c = cv(512, 512, f), q = Q === 512 ? c : cv(Q, Q, x => { x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, Q, Q); }), d = q.getContext('2d').getImageData(0, 0, Q, Q).data; for (const [a, b, w, h] of G) { const k = Q / 512; for (let y = Math.ceil(b * k); y < (b + h) * k; y++) for (let x = Math.ceil(a * k); x < (a + w) * k; x++) d[(y * Q + x) * 4 + 3] = 0; } buf.set(d, i * Q * Q * 4); });
  const t = new THREE.DataArrayTexture(buf, Q, Q, n); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = LOW ? 4 : 8; t.flipY = false; t.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: { value: t }, uN: U.night, uS: U.snow, uW: U.wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tuv;attribute vec2 lay;varying vec2 vT;varying vec2 vL;varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tuv;vL=lay;vUp=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray uT;uniform float uN,uS,uW;varying vec2 vT;varying vec2 vL;varying float vUp;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
      .replace('#include <map_fragment>', `float L_=floor(vL.x+.5);vec4 tx=texture(uT,vec3(vT,L_));diffuseColor.rgb*=tx.rgb*1.12;
        float w_=(1.-tx.a);float grid=L_==1.||L_>=4.?2.:4.;vec2 cell=floor(vT*grid);float r_=hs(cell+floor(vL.y+.5)*37.);
        float lit=step(L_==6.?0.:(L_==2.||L_==3.?.52:.42),r_)*w_*uN;
        float sn=uS*smoothstep(.45,.8,vUp)*(L_==11.?.45:(L_==9.?.5:.95));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.93,.97),sn);
        diffuseColor.rgb*=1.-uW*.35*smoothstep(.3,.9,vUp);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=lit*mix(vec3(1.,.72,.38),vec3(.85,.93,1.),step(.78,fract(r_*7.3)))*(L_==6.?1.25:.8)*(.6+.4*fract(r_*13.));`);
  };
  return m;
}
/* 形をためて 1 つのメッシュにする */
export class Bin {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.l = []; this.i = []; this.k = 0; }
  v(x, y, z, nx, ny, nz, u, w, c, l, sd) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); this.t.push(u, w); this.l.push(l, sd || 0); return this.k++; }
  quad(a, b, c, d, uv, col, l, sd, nn) {                                 // a,b,c,d … 左回り
    let n = nn; if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const m = Math.hypot(...n) || 1; n = [n[0] / m, n[1] / m, n[2] / m]; }
    const i = this.k; [a, b, c, d].forEach((q, j) => this.v(q[0], q[1], q[2], n[0], n[1], n[2], uv[j * 2], uv[j * 2 + 1], col, l, sd)); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /* 向きつきの箱。f … {x,y,z,c,s}（中心と向き）。su,sv … 模様 1 枚の大きさ(m) */
  box(f, x, y, z, w, h, d, col, l, o) {
    o = o || {}; const su = o.su || 4, sv = o.sv || 4, lt = o.top === undefined ? l : o.top, tc = o.tc || col, sd = o.sd || 0, P = (a, b, c) => [f.x + a * f.c + c * f.s, f.y + b, f.z + a * f.s - c * f.c], x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2, U = w / su, V = h / sv, W = d / su, sk = o.skip || '';
    const wl = (a, b, u) => this.quad(P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y1, b[1]), P(a[0], y1, a[1]), [0, V, u, V, u, 0, 0, 0], col, l, sd);
    if (!sk.includes('f')) wl([x0, z0], [x1, z0], U); if (!sk.includes('b')) wl([x1, z1], [x0, z1], U); if (!sk.includes('r')) wl([x1, z0], [x1, z1], W); if (!sk.includes('l')) wl([x0, z1], [x0, z0], W);
    if (!sk.includes('t')) this.quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), [0, 0, w / 4, 0, w / 4, d / 4, 0, d / 4], tc, lt, 0, [0, 1, 0]);
    if (o.bot) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x0, y0, z0), [0, 0, w / 4, 0, w / 4, d / 4, 0, d / 4], col, l, 0, [0, -1, 0]);
  }
  /* 切妻の屋根 */
  gable(f, x, y, z, w, d, h, ov, col, wall, wl, sd) { const P = (a, b, c) => [f.x + a * f.c + c * f.s, f.y + b, f.z + a * f.s - c * f.c], a = w / 2 + ov, b = d / 2 + ov, q = h * ov / (w / 2), y0 = y - q, y1 = y + h, m = Math.hypot(a, h + q); this.quad(P(x + a, y0, z - b), P(x + a, y0, z + b), P(x, y1, z + b), P(x, y1, z - b), [0, m / 3, d / 3, m / 3, d / 3, 0, 0, 0], col, LAY.tile); this.quad(P(x - a, y0, z + b), P(x - a, y0, z - b), P(x, y1, z - b), P(x, y1, z + b), [0, m / 3, d / 3, m / 3, d / 3, 0, 0, 0], col, LAY.tile); for (const s of [-1, 1]) { const A = P(x + s * w / 2, y, z + s * d / 2), B = P(x - s * w / 2, y, z + s * d / 2), C = P(x, y1, z + s * d / 2); this.quad(A, B, C, C, [0, 1, 1, 1, .5, 0, .5, 0].map(v => v * .2), wall, 0, sd); } }
  /* 木 */
  tree(x, y, z, h, r, col, bare) { const T = [.36, .28, .21], n = 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, q = r * .09 + .06; this.quad([x + Math.sin(a) * q, y, z + Math.cos(a) * q], [x + Math.sin(b) * q, y, z + Math.cos(b) * q], [x + Math.sin(b) * q * .5, y + h * .6, z + Math.cos(b) * q * .5], [x + Math.sin(a) * q * .5, y + h * .6, z + Math.cos(a) * q * .5], [0, 0, 1, 0, 1, 1, 0, 1], T, 0); } if (bare) { for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, e = r * (.5 + rnd() * .5), y0 = y + h * (.3 + i * .035), X = x + Math.sin(a) * e, Zz = z + Math.cos(a) * e, q = .035 + r * .012, Yy = y0 + h * (.22 + rnd() * .2); this.quad([x - q, y0, z], [x + q, y0, z], [X + .01, Yy, Zz], [X - .01, Yy, Zz], [0, 0, 1, 0, 1, 1, 0, 1], T, 0, 0, [0, .7, .7]); this.quad([x, y0, z + q], [x, y0, z - q], [X, Yy, Zz - .01], [X, Yy, Zz + .01], [0, 0, 1, 0, 1, 1, 0, 1], T, 0, 0, [0, .7, .7]); } return; }
    const k = this.k, cy = y + h * .66, ry = h * .38, e = rnd() * 9; for (const [a, b, c] of ICO.v) { const q = 1 + .20 * Math.sin(a * 5 + e) * Math.cos(c * 4.3 + e * 2) + .10 * Math.sin(b * 9 + e), sh = .62 + .38 * (b * .5 + .5); this.v(x + a * r * q, cy + b * ry * q, z + c * r * q, a, b * .8 + .3, c, (a + c * .6) * r * .45, b * ry * .45 + c * .2, [col[0] * sh, col[1] * sh, col[2] * sh], LAY.leaf); } for (const q of ICO.i) this.i.push(k + q); }
  geo() { const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('tuv', this.t, 2); A('lay', this.l, 2); g.setIndex(this.k > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g; }
}
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, LOW ? 1 : 2), p = g.attributes.position, M = new Map(), v = [], i = []; for (let k = 0; k < p.count; k++) { const a = [p.getX(k), p.getY(k), p.getZ(k)], q = a.map(e => e.toFixed(3)).join(); if (!M.has(q)) { M.set(q, v.length); v.push(a); } i.push(M.get(q)); } return { v, i }; })();
export const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
