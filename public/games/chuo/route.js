/* 路線：八王子(0km)→豊田(4.3)→日野(6.6)→立川(9.9)。駅間は実際のキロ数。曲がり方・坂・まわりの景色はゲーム用に作ったもの
   s … 八王子駅の中心からの距離(m)。d … 線路の横方向(上り方向を見て右が＋)。h … 高さ */
export const S0 = -900, S1 = 10900, N = S1 - S0;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const smooth = sm;
const lerpT = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * sm(a[0], b[0], x); } return T[T.length - 1][1]; };
/* 曲線：[はじまり, おわり, 曲がる角度(度・右が＋)] */
export const CURVES = [[500, 1100, 22], [2300, 2900, -14], [4900, 5700, -54], [6950, 7500, 22], [9000, 9450, 16]];
const kap = new Float32Array(N + 1);
for (const [a, b, g] of CURVES) { const L = b - a, tr = 90, k = g * Math.PI / 180 / (L - tr); for (let s = a; s <= b; s++) kap[s - S0] += k * Math.min(1, (s - a) / tr, (b - s) / tr); }
const Y = [[-900, 6], [600, 6], [1450, 3], [1900, 3], [3100, 8], [4000, 7], [4900, 7], [5500, 7], [6300, 0], [7000, 0], [7700, -2.5], [8400, -2.5], [9300, 1], [10900, 1]];
export const X = new Float64Array(N + 1), Z = new Float64Array(N + 1), H = new Float64Array(N + 1), A = new Float64Array(N + 1);
{ let x = 0, z = 0, a = 70 * Math.PI / 180; for (let i = 0; i <= N; i++) { X[i] = x; Z[i] = z; A[i] = a; H[i] = lerpT(Y, i + S0); a += kap[i]; x += Math.sin(a); z -= Math.cos(a); } }
const at = (T, s) => { s = Math.min(N - 1e-6, Math.max(0, s - S0)); const i = s | 0, f = s - i; return T[i] + (T[i + 1] - T[i]) * f; };
export const ang = s => at(A, s), hgt = s => at(H, s), curv = s => kap[Math.min(N, Math.max(0, Math.round(s - S0)))];
export const grade = s => (hgt(s + 20) - hgt(s - 20)) / 40;          // 上り方向の坂
export function pos(s, d, h, o) { const a = ang(s), c = Math.cos(a), n = Math.sin(a); o.x = at(X, s) + c * d; o.y = hgt(s) + h; o.z = at(Z, s) + n * d; return o; }
/* 駅。isl … 島式ホームの中心、w … 幅、up/dn … 上り・下りの線の位置、ex … ほかの線 */
export const PL = 130;                                                // ホームの長さの半分
export const STA = [
  { id: 'hachioji', n: '八王子', k: 'はちおうじ', r: 'Hachioji', s: 0, isl: [-8.4, 8.4], up: -2.4, dn: 2.4, ex: [-14.4, 14.4] },
  { id: 'toyoda', n: '豊田', k: 'とよだ', r: 'Toyoda', s: 4300, isl: [-8.4, 8.4], up: -14.4, dn: 2.4, ex: [-2.4, 14.4] },
  { id: 'hino', n: '日野', k: 'ひの', r: 'Hino', s: 6600, isl: [0], up: -6, dn: 6, ex: [] },
  { id: 'tachikawa', n: '立川', k: 'たちかわ', r: 'Tachikawa', s: 9900, isl: [-16.8, 0, 16.8], up: -6, dn: 6, ex: [-22.8, -10.8, 10.8, 22.8] }
];
const MAIN = 1.9, B0 = PL + 20, B1 = PL + 260;
export function off(k, s) { for (const t of STA) { const u = Math.abs(s - t.s); if (u < B1) { const m = k === 'up' ? -MAIN : MAIN; return m + (t[k] - m) * (1 - sm(B0, B1, u)); } } return k === 'up' ? -MAIN : MAIN; }
export function offEx(t, e, s) { const u = Math.abs(s - t.s); if (u > B1) return null; const near = Math.abs(e - t.up) < Math.abs(e - t.dn) ? 'up' : 'dn', m = off(near, s); return m + (e - (near === 'up' ? t.up : t.dn)) * (1 - sm(B0, B1 - 20, u)); }
export const near = s => STA.find(t => Math.abs(s - t.s) < B1);
/* 線路から見た地面の高さ [左, 右] */
const GL = [[-900, 0], [1250, 0], [1480, -7], [1530, -9.5], [1740, -9.5], [1800, -6], [2300, 0], [3900, 0], [4050, 5.5], [4900, 5.5], [5100, 6], [5750, 6], [6150, -5.5], [7500, -7], [7780, -8], [7830, -11], [8240, -11], [8300, -7], [8900, -3], [9300, 0], [10900, 0]];
const GR = [[-900, 0], [1250, 0], [1480, -7], [1530, -9.5], [1740, -9.5], [1800, -6], [2300, -1], [3900, -2], [4100, -6], [4850, -6], [5080, 5], [5750, 5], [6150, -6], [7500, -7], [7780, -8], [7830, -11], [8240, -11], [8300, -7], [8900, -3], [9300, 0], [10900, 0]];
export const gnd = (s, right) => lerpT(right ? GR : GL, s);
export const RIV = [{ a: 1510, b: 1760, n: '浅川' }, { a: 7800, b: 8270, n: '多摩川' }];
export const river = s => RIV.find(r => s > r.a && s < r.b);
export const BRG = RIV.map(r => [r.a - 6, r.b + 6]);
export const onBridge = s => BRG.some(b => s > b[0] && s < b[1]);
export const OVER = [{ s: 700, k: 'road' }, { s: 2620, k: 'road' }, { s: 5250, k: 'road' }, { s: 5560, k: 'road' }, { s: 7230, k: 'hwy' }, { s: 8980, k: 'road' }, { s: 9742, k: 'mono' }];
/* 制限速度 [どこから, どこまで, km/h]（ゲーム用の数字） */
export const LIM = [[-900, 320, 65], [4900, 5720, 85], [9480, 10900, 60]];
export const VMAX = 100;
export const limAt = s => { for (const l of LIM) if (s >= l[0] && s < l[1]) return l[2]; return VMAX; };
/* まわりの町のようす：[どこから, 建物の多さ0-1, 高い建物の割合, 最大の階数] */
const CITY = [[-900, 1, .55, 14], [500, .95, .3, 9], [1200, .8, .12, 5], [2000, .85, .12, 6], [3000, .7, .18, 8], [4000, .9, .35, 11], [4800, .75, .15, 7], [5800, .8, .18, 7], [6350, .9, .3, 10], [7000, .7, .12, 6], [7500, .4, .1, 4], [8300, .6, .15, 6], [8900, .95, .3, 10], [9400, 1, .7, 18]];
export const city = s => { let r = CITY[0]; for (const c of CITY) if (s >= c[0]) r = c; return r; };
/* 向き dir：1=上り(立川ゆき) -1=下り(八王子ゆき)。p … 進んだ距離 */
export const TLEN = 240, STOPP = 122;
export const p2s = (p, dir) => dir > 0 ? p : 9900 - p, s2p = (s, dir) => dir > 0 ? s : 9900 - s;
export const stations = dir => (dir > 0 ? STA : [...STA].reverse()).map(t => ({ t, p: s2p(t.s, dir) + STOPP }));
/* ホームがどちら側か（進む向きから見て右=1 左=-1） */
export const side = (t, dir) => { const d = dir > 0 ? t.up : t.dn; let b = 1e9, q = 1; for (const c of t.isl) if (Math.abs(Math.abs(c - d) - 6) < .5 && Math.abs(c) <= b) { b = Math.abs(c); q = Math.sign(c - d) * dir; } return q; };
export const islOf = (t, dir) => { const d = dir > 0 ? t.up : t.dn; return t.isl.filter(c => Math.abs(Math.abs(c - d) - 6) < .5).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; };
