/* ======================================================================
   ボートレース「JISSEN 水上スタジアム」：3 分半ごとにみんなで同じレースに賭ける
   出走表 → 展示タイム → 締切 → ピット離れ・進入 → 大時計でスタート → 3 周 → 確定
   レースの中身はサーバーで計算して、全員に同じものを送る。選手はすべて架空。成績は server/boat.json（Git には入れない）
   ====================================================================== */
import fs from 'fs';
import path from 'path';
import type { WebSocket } from 'ws';
import { BTM } from './boatMath.js';

const FILE = path.resolve(process.cwd(), 'server', 'boat.json');
export const BT_CYCLE = 210000, BT_SHIFT = 90000;   /* 1 レース 3 分半 */
export const BT_T = { close: 100000, pit: 102000, start: 128000 };
const DT = .25;
type Racer = { id: number; name: string; from: string; cls: number; age: number; w: number; sk: number; st: number; tac: number; hue: number; rec: { n: number; w1: number; w2: number; w3: number; last: number[]; stS: number } };
type Entry = { no: number; rid: number; name: string; from: string; cls: number; age: number; w: number; hue: number; tac: number; motor: number; mr: number; boat: number; ex: number; tilt: number; ast: number; rate: number; rate2: number; last: number[]; pw: number; st: number };
type Race = { id: number; no: number; name: string; grade: string; wind: number; wdir: number; wave: number; wx: number; t0: number; entries: Entry[]; course: number[]; p: number[]; real: Record<string, Record<string, number>>; bets: { ws: WebSocket; n: string; t: string; k: string; a: number }[]; run?: any; result?: any; done?: boolean; dirty?: boolean; at?: number };

const SEI = ['青波', '白鷺', '潮見', '渡瀬', '早瀬', '水城', '海野', '汐留', '浜風', '磯部', '波多', '岸本', '湊', '帆足', '滝沢', '川霧', '泉谷', '瀬名', '灘', '鳴海', '沖田', '霧島', '澪', '砂原', '島津', '入江', '浦戸', '白波', '荒井', '七瀬', '水無月', '船越', '櫂', '錨', '渚', '雨宮'];
const MEI = ['翔', '疾風', '一颯', '大海', '龍之介', '蒼', '健吾', '凪', '颯太', '涼', '剛', '航', '雫', '美波', '汐里', '真帆', '拓海', '隼', '光', '迅', '岳', '海斗', '駿', '渉', '碧', '怜', '進', '直人', '帆乃香', '千尋', '武蔵', '哲', '樹', '千夏', '勝', '紬'];
const FROM = ['八王子', '立川', '多摩川', '江の島', '浜名', '琵琶湖', '瀬戸内', '博多', '長崎', '若狭', '霞ヶ浦', '松島'];
const NM = ['予選', '予選', '予選', '予選特選', '一般戦', 'タワー特選', '準優勝戦', '準優勝戦', '準優勝戦', '選抜戦', 'ドリーム戦', '優勝戦'];
const CUP: [string, string][] = [['SG', '実戦グランプリ'], ['G1', '水上タワー杯'], ['G2', '多摩ダービー'], ['G3', '新春スプラッシュ杯']];
function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const gauss = (r: () => number) => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
function roster(): Racer[] {
  const r = rng(20261226); return SEI.map((s, i) => { const cls = i < 9 ? 0 : i < 18 ? 1 : i < 30 ? 2 : 3, sk = [1.1, .35, -.35, -1.15][cls] + gauss(r) * .28; return { id: i + 1, name: s + '　' + MEI[(i * 7 + 3) % MEI.length], from: FROM[Math.floor(r() * FROM.length)], cls, age: 20 + Math.floor(r() * 30), w: 47 + Math.floor(r() * 9), sk, st: .135 + cls * .013 + r() * .02, tac: Math.floor(r() * 4), hue: Math.floor(r() * 12), rec: { n: 0, w1: 0, w2: 0, w3: 0, last: [], stS: 0 } }; });
}
/* ---------- レースの計算 ----------
   スタート順（ST）・コース・腕と機力で 1 マークの隊形が決まり、そのあとのターンごとに少しずつ入れかわる */
const CBASE = [0, -4.7, -5.0, -5.3, -7.3, -9.0];
export function decide(rc: { entries: Entry[]; course: number[]; wind: number; wdir: number }, r: () => number, rec: boolean) {
  const E = rc.entries, n = 6, cs = rc.course, st: number[] = [], off: number[][] = [], F: number[] = [];
  for (let i = 0; i < n; i++) { const e = E[i]; st[i] = Math.round((e.st + gauss(r) * .042 + (rc.wind > 5 ? gauss(r) * .012 : 0)) * 100) / 100; if (r() < .002) st[i] = -.01; if (st[i] < 0) F.push(i); }
  const sc = E.map((e, i) => { const c = cs.indexOf(i); let v = CBASE[c] - st[i] * 30 + e.pw * 1.15 + gauss(r) * 2.8; if (c === 0) v -= rc.wind * (rc.wdir ? .10 : .24); if (c >= 3 && rc.wdir === 0) v += rc.wind * .16; if (e.tac === 1 && c >= 2) v += .5; if (F.includes(i)) v = -999; return v; });
  /* 内の艇がへこむと、外からまくられて沈む */
  const o1 = sc.map((v, i) => i).sort((a, b) => sc[b] - sc[a]), w = o1[0], wc = cs.indexOf(w), nb = wc > 0 ? cs[wc - 1] : -1;
  let how = '逃げ'; if (wc > 0) { const ahead = nb >= 0 && st[w] < st[nb] - .025; how = wc === 1 ? (ahead ? 'まくり' : '差し') : ahead ? (r() < .72 ? 'まくり' : 'まくり差し') : (wc >= 4 || r() < .7 ? 'まくり差し' : '差し'); }
  if (how === 'まくり') for (let k = 0; k < wc; k++) sc[cs[k]] -= 2.2 + r() * 2; else if (how === '差し' && wc > 0) sc[cs[0]] -= .3;
  const pos = sc.map((v, i) => i).sort((a, b) => sc[b] - sc[a]); let d = 0; const cur: number[] = []; pos.forEach((i, k) => { if (k) { const g = Math.min(9, Math.max(1.6, (sc[pos[k - 1]] - sc[i]) * 1.35)); d -= sc[i] < -900 ? 60 : g; } cur[i] = d; });
  off.push(cur.slice()); const mean = E.reduce((a, e) => a + e.pw, 0) / n; let hot = false;
  for (let m = 1; m < 6; m++) { for (let i = 0; i < n; i++) if (!F.includes(i)) cur[i] += (E[i].pw - mean) * .34 + gauss(r) * .85; else cur[i] -= 40;
    /* 先頭はターンで少し逃げる。近い 2 艇は競る */
    const q = cur.map((v, i) => i).sort((a, b) => cur[b] - cur[a]); cur[q[0]] += .5; off.push(cur.slice()); hot = hot || (Math.abs(cur[q[0]] - cur[q[1]]) < 2); }
  const order = cur.map((v, i) => i).sort((a, b) => cur[b] - cur[a]); if (order[0] !== w) how = F.length ? '恵まれ' : '抜き'; if (F.length && cs.indexOf(F[0]) < wc && how !== '抜き') how = '恵まれ';
  const o: any = { order: order.map(i => i + 1), F: F.map(i => i + 1), st, how, off }; if (rec) { o.path = trace(rc, o, w, wc, r); const f = o.path.fin; o.order.sort((a: number, b: number) => (F.includes(a - 1) ? 900 : 0) + (f[a - 1] || 99) - (F.includes(b - 1) ? 900 : 0) - (f[b - 1] || 99)); } return o;
}
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function trace(rc: { course: number[] }, o: any, w: number, wc: number, r: () => number) {
  const C = BTM, V = C.CO.V, n = 6, cs = rc.course, D: number[][] = [], L: number[][] = [], lane: number[] = [], vl: number[] = []; for (let i = 0; i < n; i++) { D.push([]); L.push([]); lane[i] = 2.4 + cs.indexOf(i) * 3.5; vl[i] = 0; }
  const marks: number[] = []; for (let m = 0; m < 6; m++) marks.push(C.A1 + m * (2 * C.CO.S + C.TURN)); const o0 = o.st.map((s: number) => -s * V); let b = 0;
  const fin = new Array(n).fill(0); let done = 0, t = 0, extra = 0; const pd = o0.slice();
  while (t < 95) {
    const v = (() => { let q = V; for (const m of marks) { const x = b - m; if (x > -12 && x < C.TURN + 14) { const k = x < 0 ? sm(-12, 2, x) : 1 - sm(C.TURN - 4, C.TURN + 14, x); q = Math.min(q, V - 6.2 * k); } } return q; })();
    const offAt = (i: number) => { let q = o0[i] * (1 - .25 * sm(0, marks[0], b)); for (let m = 0; m < 6; m++) { const k = sm(marks[m] - 6, marks[m] + C.TURN + (m ? 30 : 16), b); const prev = m ? o.off[m - 1][i] : q; q = m ? prev + (o.off[m][i] - prev) * k : q + (o.off[0][i] - q) * k; if (b < marks[m] + C.TURN + 30) break; } return q; };
    const d = Array.from({ length: n }, (_, i) => Math.max(D[i].length ? D[i][D[i].length - 1] : -99, b + offAt(i))), ord = d.map((x, i) => i).sort((p, q) => d[q] - d[p]), used: { d: number; l: number }[] = [];
    ord.forEach((i, k) => { const x = d[i]; let m = 0; while (m < 5 && x > marks[m] + C.TURN + 34) m++; const u = x - marks[m], c = cs.indexOf(i); let want: number;
      if (m === 0) { const st = 2.4 + c * 3.5; const tac = i === w ? o.how0 || o.how : ''; if (u < -34) want = st; else if (u < C.TURN * .35) want = i === w ? (wc === 0 ? 3.0 : tac === 'まくり' ? 4.5 + c * .9 : 7 + c * 1.2) : Math.min(st, 3.4 + c * 2.0); else if (u < C.TURN + 4) want = i === w ? (tac === 'まくり' ? 4.6 : tac === '逃げ' ? 3.2 : 1.2) : 3.4 + k * 1.3; else want = 3 + k * 1.5; }
      else { want = u < -26 ? 4.5 + (k % 3) * 1.7 : u < 0 ? 5.6 + (k % 2) * 2.2 : u < C.TURN * .7 ? 1.6 + (k % 2) * 1.6 : 4.4 + (k % 3) * 1.5; }
      if (o.F.includes(i + 1) && b > marks[0]) want = 16 + c; let l = want; for (let g = 0; g < 26; g++) { if (!used.some(q => Math.abs(q.d - x) < 4.4 && Math.abs(q.l - l) < 2.0)) break; l += .5; }
      const lim = 7.5 * DT, dv = Math.max(-lim, Math.min(lim, l - lane[i])); vl[i] += (dv - vl[i]) * .55; lane[i] += vl[i]; used.push({ d: x, l: lane[i] }); });
    for (let i = 0; i < n; i++) { D[i].push(Math.round(d[i] * 10) / 10); L[i].push(Math.round(lane[i] * 10) / 10); if (!fin[i] && d[i] >= C.LEN) { fin[i] = t - DT * (d[i] - C.LEN) / Math.max(.01, d[i] - pd[i]); if (!o.F.includes(i + 1)) done++; } pd[i] = d[i]; }
    b += v * DT; t += DT; if (done >= n - o.F.length) { extra += DT; if (extra > 5) break; }
  }
  return { D, L, fin: fin.map((x: number) => Math.round(x * 1000) / 1000) };
}
export const __bt = { roster, rng };

export function createBoat(o0: { all: () => { ws: WebSocket; n: string; muted: boolean }[]; send: (ws: WebSocket, d: any) => void }) {
  const send = (ws: WebSocket, d: any) => o0.send(ws, String(d.type || '').startsWith('bt_') ? { ...d, sv: Date.now() } : d);
  let R: Racer[] = [], hist: any[] = []; try { if (fs.existsSync(FILE)) { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (Array.isArray(j.R) && j.R.length === SEI.length) R = j.R; if (Array.isArray(j.hist)) hist = j.hist.slice(-12); } } catch (e) { console.error('boat.json の読み込みに失敗:', e); }
  if (!R.length) R = roster(); const RM = new Map(R.map(x => [x.id, x])); let sT: NodeJS.Timeout | null = null;
  const save = () => { if (sT) return; sT = setTimeout(() => { sT = null; try { fs.writeFileSync(FILE + '.tmp', JSON.stringify({ R, hist }), 'utf8'); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { console.error('boat.json の保存に失敗:', e); } }, 2000); };
  let race: Race | null = null; const bcast = (d: any) => { for (const p of o0.all()) try { send(p.ws, d); } catch (e) {} };
  function make(cy: number): Race {
    const r = rng(cy * 9973 + 71), no = (cy % 12) + 1, day = Math.floor(cy / 12), cup = CUP[day % CUP.length], grade = cup[0];
    const top = no >= 10 ? 0 : no >= 7 ? 1 : 2, pool = R.slice().sort((a, b) => (a.rec.n + r() * 4 + (top === 0 ? a.cls * 6 : top === 1 ? a.cls * 1.5 : 0)) - (b.rec.n + r() * 4 + (top === 0 ? b.cls * 6 : top === 1 ? b.cls * 1.5 : 0))).slice(0, 6); if (no === 12) pool.sort((a, b) => b.sk - a.sk); else pool.sort(() => r() - .5);
    const wind = Math.min(9, Math.floor(Math.abs(gauss(r)) * 3)), wdir = r() < .5 ? 0 : 1, wx = r() < .62 ? 0 : r() < .8 ? 1 : 2;
    const entries: Entry[] = pool.map((x, i) => { const mr = Math.round((33 + gauss(r) * 7.5) * 10) / 10, ex = Math.round((6.78 - (mr - 33) * .0035 - x.sk * .012 + gauss(r) * .035) * 100) / 100, q = x.rec, base = [7.3, 6.0, 4.9, 3.5][x.cls]; return { no: i + 1, rid: x.id, name: x.name, from: x.from, cls: x.cls, age: x.age, w: x.w + Math.floor(r() * 3) - 1, hue: x.hue, tac: x.tac, motor: 10 + Math.floor(r() * 60), mr, boat: 10 + Math.floor(r() * 60), ex, tilt: [-.5, -.5, 0, 0, .5, 1][Math.floor(r() * 6)], ast: Math.round((q.n > 5 ? q.stS / q.n : x.st) * 100) / 100, rate: Math.round((base + (x.sk - [1.1, .35, -.35, -1.15][x.cls]) * 1.4) * 100) / 100, rate2: Math.round((q.n > 9 ? (q.w1 + q.w2) / q.n * 100 : [52, 41, 31, 18][x.cls] + x.sk * 3) * 10) / 10, last: q.last.slice(-6), pw: x.sk * 1.0 + (mr - 33) * .055 - (ex - 6.78) * 7, st: x.st }; });
    /* 進入：だいたい枠なり。ときどき前づけ */
    const course = [0, 1, 2, 3, 4, 5]; if (r() < .16) { const i = 3 + Math.floor(r() * 3), j = Math.max(1, i - 1 - Math.floor(r() * 2)); course.splice(j, 0, course.splice(i, 1)[0]); }
    const rc: Race = { id: cy, no, name: cup[1] + ' ' + NM[no - 1], grade, wind, wdir, wave: Math.max(0, Math.round(wind * .9 + gauss(r))), wx, t0: cy * BT_CYCLE + BT_SHIFT, entries, course, p: [], real: {}, bets: [] };
    const cnt = new Map<string, number>(), N = 3600, q = rng(cy * 131 + 9), mass = new Array(6).fill(0); for (let k = 0; k < N; k++) { const o = decide(rc, q, false).order; const s = o[0] + '-' + o[1] + '-' + o[2]; cnt.set(s, (cnt.get(s) || 0) + 1); mass[o[0] - 1]++; }
    let p = BTM.P3.map((s: number[]) => Math.pow(((cnt.get(s.join('-')) || 0) + .6) / (N + 72), .88)); const z = p.reduce((a: number, b: number) => a + b, 0); rc.p = p.map((v: number) => Math.round(v / z * 1e6) / 1e6); return rc;
  }
  const pub = (c: Race) => ({ id: c.id, no: c.no, name: c.name, grade: c.grade, wind: c.wind, wdir: c.wdir, wave: c.wave, wx: c.wx, t0: c.t0, T: BT_T, cycle: BT_CYCLE, p: c.p, entries: c.entries.map(e => ({ ...e, pw: undefined, st: undefined, rid: undefined })) });
  const odds = (c: Race) => ({ type: 'bt_odds', id: c.id, real: c.real });
  const runMsg = (c: Race) => ({ type: 'bt_run', id: c.id, start: c.t0 + BT_T.start, dt: DT, course: c.course, st: c.run.st, F: c.run.F, how: c.run.how, d: c.run.path.D, l: c.run.path.L, fin: c.run.path.fin });
  function settle(c: Race) {
    const o = c.run, pays = BTM.payouts(BTM.pools(BTM.shares(c.p), c.real), o.order), k = 1.95, w = o.path.fin; const times = o.order.map((no: number) => Math.round((w[no - 1] * k + 8) * 10) / 10);
    c.result = { type: 'bt_result', id: c.id, no: c.no, name: c.name, grade: c.grade, order: o.order, F: o.F, st: o.st, how: o.how, course: c.course, times, pays, names: o.order.map((n: number) => c.entries[n - 1].name) };
    o.order.forEach((no: number, i: number) => { const x = RM.get(c.entries[no - 1].rid)!; x.rec.n++; if (i === 0) x.rec.w1++; else if (i === 1) x.rec.w2++; else if (i === 2) x.rec.w3++; x.rec.last = x.rec.last.concat(o.F.includes(no) ? 0 : i + 1).slice(-6); x.rec.stS += Math.max(0, o.st[no - 1]); });
    hist = hist.concat({ ...c.result, type: undefined }).slice(-12); save(); bcast(c.result);
    const mu = new Set(o0.all().filter(p => p.muted).map(p => p.ws)), hits: any[] = []; c.bets.forEach(b => { if (mu.has(b.ws)) return; const h = (pays as any)[b.t].find((x: any) => x[0] === b.k); if (h && h[1] >= 50 && !hits.some(q => q.n === b.n && q.k === b.k)) hits.push({ n: b.n, t: b.t, k: b.k, o: h[1] }); });
    hits.sort((a, b) => b.o - a.o).slice(0, 3).forEach(h => bcast({ type: 'dojo_ann', kind: 'boat', n: h.n, v: Math.round(h.o * 100), bt: (BTM.NAME as any)[h.t], k: h.k, race: c.no + 'R' }));
  }
  function tick() {
    const now = Date.now(), cy = Math.floor((now - BT_SHIFT) / BT_CYCLE); if (!race || race.id !== cy) { if (race && race.run && !race.done) { race.done = true; settle(race); } race = make(cy); bcast({ type: 'bt_card', card: pub(race) }); bcast(odds(race)); }
    const c = race, el = now - c.t0; if (el < BT_T.close && c.dirty && now - (c.at || 0) > 4000) { c.dirty = false; c.at = now; bcast(odds(c)); }
    if (el >= BT_T.pit && !c.run) { c.run = decide(c, rng(c.id * 977 + 5), true); bcast(odds(c)); bcast(runMsg(c)); }
    if (c.run && !c.done && el >= BT_T.start + (Math.max(...c.run.path.fin.slice().sort((a: number, b: number) => a - b).slice(0, 3)) + 3.5) * 1000) { c.done = true; settle(c); }
  }
  const timer = setInterval(tick, 500); tick(); const lastB = new WeakMap<WebSocket, number>();
  return {
    stop: () => clearInterval(timer),
    handle(ws: WebSocket, d: any, who: { n: string } | null) {
      if (!race) return; const c = race, now = Date.now();
      if (d.type === 'bt_hello') { send(ws, { type: 'bt_card', card: pub(c) }); send(ws, odds(c)); if (c.run) send(ws, runMsg(c)); if (c.result) send(ws, c.result); send(ws, { type: 'bt_hist', list: hist }); return; }
      if (d.type !== 'bt_bet') return; const no = (why: string) => send(ws, { type: 'bt_ack', ok: false, rid: d.rid, why }); if ((lastB.get(ws) || 0) > now - 300) return no('少し待ってから買ってください'); lastB.set(ws, now);
      if (!who || d.id !== c.id || now - c.t0 >= BT_T.close) return no('締め切りました'); const ok: any[] = [], mine = c.bets.filter(b => b.ws === ws).length; let tot = 0;
      for (const b of Array.isArray(d.bets) ? d.bets.slice(0, 240) : []) { const t = String(b && b.t), a = Math.floor(Number(b && b.a)); if (!BTM.TYPES.includes(t) || !Number.isFinite(a) || a < 10 || a > 10000 || a % 10) continue; const s = Array.isArray(b.s) ? b.s.map(Number) : []; if (!BTM.validSel(t, s) || mine + ok.length >= 400) continue; tot += a; if (tot > 100000) break; ok.push({ t, k: BTM.key(t, s), a }); }
      ok.forEach(b => { (c.real[b.t] ||= {})[b.k] = (c.real[b.t][b.k] || 0) + b.a; c.bets.push({ ws, n: who.n, ...b }); }); if (ok.length) c.dirty = true; send(ws, { type: 'bt_ack', ok: true, rid: d.rid, id: c.id, bets: ok });
    }
  };
}
