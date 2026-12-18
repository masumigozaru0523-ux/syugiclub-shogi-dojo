/* ======================================================================
   競馬「JISSEN TURF」：3 分ごとにみんなで同じレースに賭ける
   ・出走表（12 頭）→ 締切 → 本馬場入場・ファンファーレ → レース → 確定
   ・レースの中身（各馬の位置）はサーバーで計算して、全員に同じものを送る
   ・オッズは「見えない大勢のお客さん」の売上 ＋ 実際に買われた分 で決まる
   ・馬の戦績は server/keiba.json に残す（Git には入れない）
   ====================================================================== */
import fs from 'fs';
import path from 'path';
import type { WebSocket } from 'ws';
import { KBM } from './keibaMath.js';

const FILE = path.resolve(process.cwd(), 'server', 'keiba.json');
export const KB_CYCLE = 180000;
export const KB_T = { close: 110000, post: 112000, gate: 118000, start: 124000 };
const L = 400;           /* 中継の上で走る長さ（メートル）。表示の距離とは別 */
const DT = 0.25;         /* 位置を送る間隔（秒） */
const N = 12;

type Horse = {
  id: number; name: string; coat: number; sex: number; age: number; style: number;
  spd: number; sta: number; dirt: number; jockey?: number; silk: number[]; w: number;
  rec: { runs: number; w: number; p2: number; p3: number; last: number[] };
};
type Entry = { no: number; waku: number; hid: number; name: string; coat: number; sex: number; age: number; style: number; jockey: string; silk: number[]; w: number; wd: number; cond: number; rec: Horse['rec']; dirt: number };
type Race = {
  id: number; no: number; name: string; grade: string; dist: number; surf: number; going: number; t0: number;
  entries: Entry[]; p: number[]; form: number[]; real: Record<string, Record<string, number>>;
  bets: { ws: WebSocket; n: string; t: string; k: string; a: number }[];
  run?: any; result?: any; done?: boolean; oddsAt?: number; oddsDirty?: boolean;
};

const NAMES = ['タチカワダッシュ', 'ハチカイエレベータ', 'ジッセンタワー', 'モノレールキング', 'オウテビシャ', 'ツメショウギ', 'ドーパミンボーイ', 'ベガスタイガー',
  'ネオンストリート', 'コインシャワー', 'ヨルノエキマエ', 'サングラスノトラ', 'ストライクロード', 'クレーンキャッチ', 'ミラクルリーチ', 'キュインキュイン',
  'マッハプリン', 'ホシフルヨゾラ', 'ハナビアガール', 'シャチホコダンス', 'オニギリボンバー', 'ゴロゴロカミナリ', 'テンチョウノユメ', 'ヒミツノサクセン',
  'ダイマンガンボーイ', 'ビルノテッペン', 'アマグモブルース', 'トンカツテイショク'];
const JOCKEYS = ['立川 一馬', '多摩 疾風', '武蔵野 翔', '高尾 しずく', '昭島 剛', '国立 葵', '府中 鉄心', '日野 ひかり', '八王子 豪', '青梅 隼人', '福生 ミライ', '拝島 蓮', '砂川 律', '柴崎 大河'];
/* 毛色：鹿毛・黒鹿毛・青鹿毛・青毛・栗毛・栃栗毛・芦毛・白毛 */
const COAT_W = [30, 22, 8, 4, 18, 6, 10, 2];
const STYLE_W = [14, 34, 34, 18];   /* 逃げ・先行・差し・追込 */
const DISTS = [[1200, 0], [1400, 0], [1600, 0], [1800, 0], [2000, 0], [2400, 0], [1200, 1], [1400, 1], [1700, 1], [1800, 1], [2500, 0], [3000, 0]];
const RACE_NAMES = ['立川特別', '多摩川ステークス', 'モノレール賞', '昭和記念公園カップ', 'ファーレ立川特別', '残堀川ステークス', '玉川上水賞', '武蔵野ステークス', '高尾山特別', '夜景ステークス', '天空カップ', 'ネオン特別'];
const MAIN = [['G1', '実戦タワーカップ'], ['G2', '立川記念'], ['G3', 'タイガーステークス'], ['G1', '天空グランプリ']];

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pickW = (r: () => number, w: number[]) => { let x = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; };
const gauss = (r: () => number) => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

function newRoster(): Horse[] {
  const r = rng(20261218);
  const R: Horse[] = NAMES.map((name, i) => ({
    id: i + 1, name, coat: pickW(r, COAT_W), sex: r() < .62 ? 0 : r() < .8 ? 1 : 2, age: 3 + Math.floor(r() * 4), style: pickW(r, STYLE_W),
    spd: .988 + r() * .024, sta: r(), dirt: r() * 2 - 1,
    silk: [Math.floor(r() * 12), Math.floor(r() * 12), Math.floor(r() * 6)], w: 440 + Math.floor(r() * 80),
    rec: { runs: 0, w: 0, p2: 0, p3: 0, last: [] }
  }));
  /* 脚質ごとの平均の強さをそろえる（たまたま差し馬だけ弱い、などをなくす） */
  [0, 1, 2, 3].forEach(st => { const g = R.filter(h => h.style === st); if (!g.length) return; const m = g.reduce((a, h) => a + h.spd, 0) / g.length; g.forEach(h => h.spd += 1 - m); });
  return R;
}

/* ---------- レースのシミュレーション ----------
   進み具合 x（0..1）ごとに脚質で速さが変わる。逃げ・先行は前半速く、差し・追込は最後の直線で伸びる。
   ハイペースなら前の馬はばてる。スタミナは長い距離で効く。 */
const STY = [[1.045, 1.0, .962], [1.022, 1.0, .987], [.986, 1.0, 1.014], [.972, .996, 1.031]];
function simulate(race: { dist: number; surf: number; going: number; entries: Entry[] }, form: number[], seed: number, record: boolean) {
  const r = rng(seed), E = race.entries, n = E.length;
  const staW = Math.max(-.3, Math.min(1, (race.dist - 1600) / 1400)) + race.going * .12;
  const front = E.filter(e => e.style <= 1).length, pace = front >= 6 ? 1 : front <= 3 ? -1 : 0;
  const base = L / 42;
  const H = E.map((e, i) => {
    const hr = HMAP.get(e.hid)!;
    let a = hr.spd * (1 + form[i]) * (1 + e.cond * .006) * (1 + (race.surf ? hr.dirt * .008 : -hr.dirt * .003));
    a *= 1 + (hr.sta - .5) * .025 * staW;
    if (race.dist <= 1400) a *= 1 - (e.no - 1) * .0012;     /* 短い距離は外枠が少し不利 */
    return { e, a, d: 0, v: 0, lane: .8 + (e.no - 1) * .95, noise: 0, block: r() < (e.style >= 2 ? .28 : .08) ? .72 + r() * .1 : -1, bt: 0, fin: 0 };
  });
  const D: number[][] = H.map(() => []), LN: number[][] = H.map(() => []);
  let t = 0, finished = 0, after = 0;
  while (t < 80) {
    const order = record ? H.map((h, i) => i).sort((i, j) => H[j].d - H[i].d) : [];
    H.forEach((h, i) => {
      const x = Math.min(1, h.d / L), sp = STY[h.e.style];
      let m = x < .25 ? sp[0] + (sp[1] - sp[0]) * (x / .25) : x < .7 ? sp[1] : sp[1] + (sp[2] - sp[1]) * Math.min(1, (x - .7) / .15);
      if (x > .7 && h.e.style <= 1) m -= pace * .012 * Math.min(1, (x - .7) / .2);
      if (x > .7 && h.e.style >= 2) m += pace * .008;
      if (h.block > 0 && x > h.block && x < h.block + .05) m *= .94;
      h.noise += (gauss(r) * .1 - h.noise) * .05;
      const target = h.fin ? base * .55 : base * h.a * (m + h.noise) * (race.going >= 2 ? .985 : 1);
      const acc = t < 2.5 ? .9 : .35;
      h.v += (target - h.v) * Math.min(1, acc * DT * (t < 2.5 ? 2 : 1.2));
      const pd = h.d; h.d += h.v * DT;
      if (!h.fin && h.d >= L) { h.fin = t + DT * (L - pd) / Math.max(.01, h.d - pd); finished++; }
    });
    /* 走るコース（内ラチからの距離）：前の馬と重ならないように、内へ寄せる／最後の直線では差し馬が外へ */
    const taken: { d: number; l: number }[] = [];
    if (record) order.forEach(i => {
      const h = H[i], x = h.d / L;
      let want = x > .78 && h.e.style >= 2 ? 3 + h.e.style * 1.3 : .7;
      if (x < .12) want = Math.max(want, .8 + (h.e.no - 1) * .95 * (1 - x / .12));
      let l = want;
      for (let g = 0; g < 30; g++) { if (l >= 10.8 || !taken.some(o => Math.abs(o.d - h.d) < 3.2 && Math.abs(o.l - l) < 1.05)) break; l += .35; }
      l = Math.min(l, 10.8);
      const mv = 1.3 * DT; h.lane += Math.max(-mv, Math.min(mv, l - h.lane));
      taken.push({ d: h.d, l: h.lane });
    });
    if (record) H.forEach((h, i) => { D[i].push(Math.round(h.d * 10) / 10); LN[i].push(Math.round(h.lane * 10) / 10); });
    t += DT;
    if (finished === n) { after += DT; if (after > 4) break; }
  }
  const fin = H.map((h, i) => ({ i, t: h.fin || 99 })).sort((a, b) => a.t - b.t);
  return { order: fin.map(f => H[f.i].e.no), times: fin.map(f => f.t), D, LN };
}

let HMAP = new Map<number, Horse>();
export const __kb = { simulate, newRoster, setMap: (m: Map<number, Horse>) => { HMAP = m; } };

export function createKeiba(o0: { all: () => { ws: WebSocket; n: string; muted: boolean }[]; send: (ws: WebSocket, d: any) => void }) {
  /* 画面側の時計あわせのため、送るものすべてにサーバーの時刻を付ける */
  const o = { all: o0.all, send: (ws: WebSocket, d: any) => o0.send(ws, d && typeof d === 'object' && String(d.type || '').startsWith('kb_') ? { ...d, sv: Date.now() } : d) };
  let roster: Horse[] = [];
  let history: any[] = [];
  try { if (fs.existsSync(FILE)) { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (Array.isArray(j.roster) && j.roster.length === NAMES.length) roster = j.roster; if (Array.isArray(j.history)) history = j.history.slice(-12); } } catch (e) { console.error('keiba.json の読み込みに失敗:', e); }
  if (!roster.length) roster = newRoster();
  HMAP = new Map(roster.map(h => [h.id, h]));
  let saveT: NodeJS.Timeout | null = null;
  const save = () => { if (saveT) return; saveT = setTimeout(() => { saveT = null; try { const tmp = FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify({ roster, history }), 'utf8'); fs.renameSync(tmp, FILE); } catch (e) { console.error('keiba.json の保存に失敗:', e); } }, 2000); };

  let race: Race | null = null;
  const bcast = (d: any) => { for (const p of o.all()) try { o.send(p.ws, d); } catch (e) {} };

  function makeRace(cycle: number): Race {
    const r = rng(cycle * 7919 + 17), no = (cycle % 12) + 1, day = Math.floor(cycle / 12);
    let name: string, grade = '';
    if (no === 11) { const m = MAIN[day % MAIN.length]; grade = m[0]; name = m[1]; }
    else if (no <= 4) name = ['3歳未勝利', '2歳新馬', '3歳未勝利', '1勝クラス'][no - 1];
    else if (no === 12) name = '最終レース 2勝クラス';
    else name = RACE_NAMES[(day * 3 + no) % RACE_NAMES.length];
    const dd = DISTS[Math.floor(r() * DISTS.length)], going = pickW(r, [60, 22, 12, 6]);
    /* 出走馬：最近走っていない馬を優先して 12 頭 */
    const pool = roster.slice().sort((a, b) => (a.rec.runs + r() * 3) - (b.rec.runs + r() * 3)).slice(0, N);
    pool.sort(() => r() - .5);
    const jk = JOCKEYS.slice().sort(() => r() - .5);
    const entries: Entry[] = pool.map((h, i) => {
      const cond = pickW(r, [8, 22, 40, 20, 10]) - 2, wd = Math.round(gauss(r) * 4 + (cond < 0 ? 4 : 0)) & ~1;
      h.w = Math.max(400, Math.min(560, h.w + wd));
      return { no: i + 1, waku: KBM.wakuOf(i + 1, N), hid: h.id, name: h.name, coat: h.coat, sex: h.sex, age: h.age, style: h.style, jockey: jk[i % jk.length], silk: h.silk, w: h.w, wd, cond, rec: { ...h.rec, last: h.rec.last.slice(-5) }, dirt: h.dirt };
    });
    const form = entries.map(() => gauss(r) * .012);
    const R0: Race = { id: cycle, no, name, grade, dist: dd[0], surf: dd[1], going, t0: cycle * KB_CYCLE, entries, p: [], form, real: {}, bets: [] };
    /* お客さんの予想：その日の調子（form）は知らないので、それ以外が同じ条件で何度も走らせて勝つ確率を出す */
    const wins = new Array(N).fill(0), MC = 1500;
    for (let k = 0; k < MC; k++) { const f = entries.map(() => gauss(r) * .012), res = simulate(R0, f, cycle * 131 + k, false); wins[res.order[0] - 1]++; }
    let p = wins.map(w => Math.pow((w + .5) / (MC + N * .5), .9));    /* 人気薄が少し買われすぎる（本物と同じ傾向） */
    const s = p.reduce((a, b) => a + b, 0); R0.p = p.map(v => v / s);
    return R0;
  }

  const pub = (rc: Race) => ({
    id: rc.id, no: rc.no, name: rc.name, grade: rc.grade, dist: rc.dist, surf: rc.surf, going: rc.going, t0: rc.t0, T: KB_T, cycle: KB_CYCLE,
    entries: rc.entries.map(e => ({ ...e, hid: undefined })), p: rc.p.map(v => Math.round(v * 1e5) / 1e5)
  });
  const oddsMsg = (rc: Race) => {
    const P = KBM.pools(KBM.shares(rc.p), rc.real);
    return { type: 'kb_odds', id: rc.id, real: rc.real, win: rc.entries.map(e => KBM.odds1(P, 'tan', String(e.no))), fuku: KBM.fukuRange(P, N) };
  };

  function settle(rc: Race) {
    const res = rc.run, order: number[] = res.order;
    const P = KBM.pools(KBM.shares(rc.p), rc.real), pays = KBM.payouts(P, order, N);
    const margins = res.times.map((t: number, i: number) => {
      if (!i) return '';
      const dl = (t - res.times[i - 1]) * rc.dist / 42 / 2.4;   /* 馬身 */
      return dl < .05 ? 'ハナ' : dl < .15 ? 'アタマ' : dl < .3 ? 'クビ' : dl < .6 ? '1/2' : dl < .85 ? '3/4' : dl < 1.15 ? '1' : dl < 1.4 ? '1 1/4' : dl < 1.65 ? '1 1/2' : dl < 1.9 ? '1 3/4' : dl < 2.25 ? '2' : dl < 2.75 ? '2 1/2' : dl < 3.5 ? '3' : dl < 4.5 ? '4' : dl < 5.5 ? '5' : '大差';
    });
    const spd = 16.6;
    const scale = (rc.dist / spd) / 42 * (1 + rc.going * .006);
    const times = res.times.map((t: number) => Math.round(t * scale * 10) / 10);
    const photo = res.times[1] - res.times[0] < .03;
    rc.result = { type: 'kb_result', id: rc.id, no: rc.no, name: rc.name, grade: rc.grade, order, times, margins, photo, pays, names: order.map(no => rc.entries[no - 1].name) };
    /* 戦績を残す */
    order.forEach((no, i) => { const h = HMAP.get(rc.entries[no - 1].hid)!; h.rec.runs++; if (i === 0) h.rec.w++; else if (i === 1) h.rec.p2++; else if (i === 2) h.rec.p3++; h.rec.last = h.rec.last.concat(i + 1).slice(-5); });
    history = history.concat({ id: rc.id, no: rc.no, name: rc.name, grade: rc.grade, order, names: rc.result.names, pays, times, margins }).slice(-12);
    save();
    bcast(rc.result);
    /* 大穴の的中をビル中へ（50 倍以上。1 レース 3 件まで） */
    const hits: { n: string; t: string; k: string; o: number }[] = [];
    const muted = new Set(o.all().filter(p => p.muted).map(p => p.ws));
    rc.bets.forEach(b => { if (muted.has(b.ws)) return; const hit = (pays as any)[b.t].find((x: any) => x[0] === b.k); if (hit && hit[1] >= 50 && !hits.some(h => h.n === b.n && h.t === b.t && h.k === b.k)) hits.push({ n: b.n, t: b.t, k: b.k, o: hit[1] }); });
    hits.sort((a, b) => b.o - a.o).slice(0, 3).forEach(h => bcast({ type: 'dojo_ann', kind: 'keiba', n: h.n, v: Math.round(h.o * 100), bt: KBM.NAME[h.t as keyof typeof KBM.NAME], k: h.k, race: rc.no + 'R ' + rc.name, floor: '屋上' }));
  }

  function tick() {
    const now = Date.now(), cycle = Math.floor(now / KB_CYCLE), el = now - cycle * KB_CYCLE;
    if (!race || race.id !== cycle) {
      if (race && race.run && !race.done) { race.done = true; settle(race); }
      race = makeRace(cycle);
      bcast({ type: 'kb_card', card: pub(race) });
      bcast(oddsMsg(race));
    }
    const rc = race;
    if (el < KB_T.close && rc.oddsDirty && (!rc.oddsAt || now - rc.oddsAt > 4000)) { rc.oddsDirty = false; rc.oddsAt = now; bcast(oddsMsg(rc)); }
    if (el >= KB_T.post && !rc.run) {
      const res = simulate(rc, rc.form, rc.id * 977 + 3, true);
      rc.run = res;
      bcast({ type: 'kb_run', id: rc.id, start: rc.t0 + KB_T.start, dt: DT, L, d: res.D, l: res.LN, final: oddsMsg(rc) });
    }
    if (rc.run && !rc.done && now >= rc.t0 + KB_T.start + (rc.run.times[N - 1] + (rc.run.times[1] - rc.run.times[0] < .03 ? 5 : 2.5)) * 1000) { rc.done = true; settle(rc); }
  }
  const timer = setInterval(tick, 500);
  tick();

  const lastBet = new WeakMap<WebSocket, number>();
  return {
    stop: () => clearInterval(timer),
    handle(ws: WebSocket, d: any, who: { n: string } | null) {
      if (!race) return;
      if (d.type === 'kb_hello') {
        o.send(ws, { type: 'kb_card', card: pub(race) });
        o.send(ws, oddsMsg(race));
        if (race.run) o.send(ws, { type: 'kb_run', id: race.id, start: race.t0 + KB_T.start, dt: DT, L, d: race.run.D, l: race.run.LN, final: oddsMsg(race) });
        if (race.result) o.send(ws, race.result);
        o.send(ws, { type: 'kb_hist', list: history });
        return;
      }
      if (d.type === 'kb_bet') {
        const now = Date.now();
        if ((lastBet.get(ws) || 0) > now - 300) return o.send(ws, { type: 'kb_ack', ok: false, rid: d.rid, why: '少し待ってから買ってください' });
        lastBet.set(ws, now);
        const rc = race;
        if (!who || d.id !== rc.id || now - rc.t0 >= KB_T.close) return o.send(ws, { type: 'kb_ack', ok: false, rid: d.rid, why: '締め切りました' });
        const list = Array.isArray(d.bets) ? d.bets.slice(0, 300) : [];
        const mine = rc.bets.filter(b => b.ws === ws).length;
        const ok: any[] = [];
        let total = 0;
        for (const b of list) {
          const t = String(b && b.t), a = Math.floor(Number(b && b.a));
          if (!(KBM.TYPES as string[]).includes(t) || !Number.isFinite(a) || a < 10 || a > 10000 || a % 10) continue;
          const sel = Array.isArray(b.s) ? b.s.map((v: any) => Number(v)) : [];
          if (!KBM.validSel(t, sel, N)) continue;
          if (mine + ok.length >= 400) break;
          total += a; if (total > 100000) break;
          ok.push({ t, k: KBM.key(t, sel), a });
        }
        ok.forEach(b => { (rc.real[b.t] ||= {})[b.k] = (rc.real[b.t][b.k] || 0) + b.a; rc.bets.push({ ws, n: who.n, ...b }); });
        if (ok.length) rc.oddsDirty = true;
        o.send(ws, { type: 'kb_ack', ok: true, rid: d.rid, id: rc.id, n: ok.length, bets: ok });
        return;
      }
    }
  };
}
