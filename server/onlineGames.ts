/* =====================================================================
   実戦タワー：全ゲーム共通のオンライン対戦（部屋・ランダム対戦・中継・再接続）
   クライアントからのメッセージはすべて type が "og_" で始まる
   ===================================================================== */
import { WebSocket } from 'ws';

type Send = (ws: WebSocket, d: any) => void;
type Meta = (ws: WebSocket) => { pid: string; icon: string; lv: number; look: any; admin?: boolean } | null;

interface OGPlayer { ws: WebSocket | null; token: string; name: string; seat: number; connected: boolean; missed: any[]; leftTimer?: NodeJS.Timeout; bot?: boolean; meta?: any; }
interface OGRoom {
  sc?: Record<number, { v: number; done: boolean; txt: string }>; gone?: Set<number>; humans0?: OGPlayer[]; finalized?: boolean; deadT?: NodeJS.Timeout;
  code: string; game: string; min: number; max: number; isPublic: boolean;
  players: OGPlayer[]; started: boolean; seed: number; startedAt: number; created: number;
  autoTimer?: NodeJS.Timeout; botTimer?: NodeJS.Timeout; botAt?: number;
  log?: { from: number; d: any }[]; watchers?: Set<WebSocket>;   // 観戦用：これまでの手と、見ている人
}
/* 観戦できるゲーム（手を順に並べれば同じ局面が作れるもの） */
const WATCHABLE = new Set(['shogi']);
const REACTS = ['👏', '✨', '😮', '🔥', '😂', 'うまい！', 'なるほど', 'がんばれ！', '惜しい！', 'すごい！'];

/* ゲームごとの人数（min 人そろえば部屋主がスタートできる。max でランダム対戦は自動スタート） */
const CFG: Record<string, { min: number; max: number }> = {
  chess: { min: 2, max: 2 }, shogi: { min: 2, max: 2 }, othello: { min: 2, max: 2 }, gomoku: { min: 2, max: 2 },
  mahjong: { min: 2, max: 4 }, darts: { min: 2, max: 4 }, pool: { min: 2, max: 4 },
  crane: { min: 2, max: 4 }, slot: { min: 2, max: 4 }, blackjack: { min: 2, max: 4 }, poker: { min: 2, max: 4 },
  roulette: { min: 2, max: 6 }, kart: { min: 2, max: 8 }
};
const GRACE_MS = 60000;            // 接続が切れてから「退出」とみなすまで
const QUICK_WAIT_MS = 15000;       // ランダム対戦：最少人数がそろってから自動で始まるまで
const BOT_WAIT_MS = 60000;         // ランダム対戦：60秒だれも来なければボットと対戦
const BOT_NAMES = ['ボット・タマ', 'ボット・ハヤテ', 'ボット・コテツ', 'ボット・ミケ', 'ボット・シロ', 'ボット・クロ', 'ボット・サクラ', 'ボット・ユキ'];
const BOT_LOOK = () => { const C = ['#3b5ea8', '#d9467a', '#4a8a5a', '#6b6f80', '#c9a24f', '#2b3a63', '#e86a10']; const r = (a: string[]) => a[Math.floor(Math.random() * a.length)]; return { p: Math.floor(Math.random() * 5), c1: r(C), c2: r(C), c3: r(['#1a1410', '#5a3a1a', '#cfcfd6', '#7a4a1a']), sk: r(['#f6d5b8', '#f1c9a0', '#e0a878', '#c68a5e']), orig: true, v: 2, ...(Math.random() < .6 ? { vrm: r(['yukata1', 'yukata2', 'yukataM', 'seifuku', 'sweaterM', 'suitM', 'qipao', 'dress']) } : {}) }; };

/* 対戦の結果（サーバーで数える：月間ランキングと対戦記録に使う） */
export interface MatchResult { game: string; at: number; bots: number; players: { pid: string; name: string; bot: boolean; win: boolean; txt: string }[]; }
/* ゲームごとの制限時間（秒）。これを過ぎたら今のスコアで確定 */
const LIMITS: Record<string, number> = { mahjong: 480, darts: 300, pool: 480, crane: 360, slot: 480, blackjack: 480, poker: 360, roulette: 480, kart: 420, chess: 7200, shogi: 7200, othello: 3600, gomoku: 3600 };
export function createOnlineGames(sendJson: Send, metaOf: Meta = () => null, onMatch: (m: MatchResult) => void = () => {}) {
  const rooms = new Map<string, OGRoom>();
  const byWs = new Map<WebSocket, { room: OGRoom; p: OGPlayer }>();
  const watching = new Map<WebSocket, OGRoom>();
  const reactAt = new Map<WebSocket, number>();

  const newCode = () => { for (let i = 0; i < 50; i++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!rooms.has('og' + c)) return c; } return String(Date.now() % 100000); };
  const clean = (s: any, n = 12) => String(s ?? '').replace(/[<>&"']/g, '').slice(0, n) || 'ゲスト';
  const humans = (r: OGRoom) => r.players.filter(p => !p.bot);
  const host = (r: OGRoom) => { const h = humans(r), c = h.filter(p => p.connected); const L = c.length ? c : h.length ? h : r.players; return L.reduce((a, b) => (a.seat <= b.seat ? a : b), L[0]); };
  const pinfo = (p: OGPlayer) => ({ seat: p.seat, name: p.name, connected: p.connected, bot: !!p.bot, ...(p.meta || {}) });
  const info = (r: OGRoom) => ({ type: 'og_room', code: r.code, game: r.game, min: r.min, max: r.max, started: r.started, isPublic: r.isPublic, host: r.players.length ? host(r).seat : -1, botIn: r.botAt ? Math.max(0, r.botAt - Date.now()) : 0, players: r.players.map(pinfo) });
  const toP = (p: OGPlayer, d: any) => { if (p.bot) return; if (p.connected && p.ws && p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, d); else if (p.missed.length < 400) p.missed.push(d); };
  const toW = (r: OGRoom, d: any) => r.watchers?.forEach(w => { if (w.readyState === WebSocket.OPEN) sendJson(w, d); });
  const all = (r: OGRoom, d: any, except?: OGPlayer) => { r.players.forEach(p => { if (p !== except) toP(p, d); }); toW(r, d); };
  const watchCount = (r: OGRoom) => { const n = r.watchers ? r.watchers.size : 0; all(r, { type: 'og_watchers', n }); };
  const update = (r: OGRoom) => all(r, info(r));

  function finalize(r: OGRoom, force = false) {
    if (!r.started || r.finalized || !r.humans0) return;
    const all = r.humans0.concat(r.players.filter(p => p.bot && !r.humans0!.includes(p)));
    const sc = r.sc || {}, gone = r.gone || new Set<number>();
    const alive = all.filter(p => !gone.has(p.seat));
    const allDone = alive.every(p => sc[p.seat] && sc[p.seat].done);
    const aliveHum = alive.filter(p => !p.bot).length;
    if (!force && !allDone && !(aliveHum <= 1 && alive.length <= 1)) return;
    r.finalized = true; if (r.deadT) clearTimeout(r.deadT);
    const val = (p: OGPlayer) => (gone.has(p.seat) ? -Infinity : sc[p.seat] ? sc[p.seat].v : -Infinity);
    // 1人だけ残った（ほかは途中退出）なら、その人の勝ち
    const best = Math.max(...all.map(val));
    const win = all.filter(p => val(p) === best && best > -Infinity);
    const single = win.length === 1 ? win[0] : null;        // 同点は勝ちにしない
    try {
      onMatch({ game: r.game, at: Date.now(), bots: all.filter(p => p.bot).length,
        players: all.map(p => ({ pid: (p.meta && p.meta.pid) || '', name: p.name, bot: !!p.bot, win: p === single, txt: gone.has(p.seat) ? '退出' : sc[p.seat] ? sc[p.seat].txt : '-' })) });
    } catch (e) { console.error('onMatch', e); }
  }
  function destroy(r: OGRoom) {
    finalize(r, true);
    if (r.deadT) clearTimeout(r.deadT);
    if (r.autoTimer) clearTimeout(r.autoTimer);
    if (r.botTimer) clearTimeout(r.botTimer);
    r.players.forEach(p => { if (p.leftTimer) clearTimeout(p.leftTimer); if (p.ws) byWs.delete(p.ws); });
    toW(r, { type: 'og_watch_end', code: r.code }); r.watchers?.forEach(w => watching.delete(w)); r.watchers?.clear();
    rooms.delete('og' + r.code);
  }
  function start(r: OGRoom) {
    if (r.started || r.players.length < r.min) return;
    if (r.autoTimer) { clearTimeout(r.autoTimer); r.autoTimer = undefined; }
    if (r.botTimer) { clearTimeout(r.botTimer); r.botTimer = undefined; } r.botAt = 0;
    r.started = true; r.seed = Math.floor(Math.random() * 2 ** 31); r.startedAt = Date.now();
    r.sc = {}; r.gone = new Set(); r.humans0 = r.players.filter(p => !p.bot); r.log = []; r.watchers = new Set();
    r.deadT = setTimeout(() => finalize(r, true), ((LIMITS[r.game] || 600) + 45) * 1000);
    const players = r.players.map(p => ({ seat: p.seat, name: p.name, bot: !!p.bot, ...(p.meta || {}) }));
    r.players.forEach(p => toP(p, { type: 'og_start', code: r.code, game: r.game, seed: r.seed, players, you: p.seat }));
    update(r);
  }
  function remove(r: OGRoom, p: OGPlayer, why: string) {
    if (p.leftTimer) clearTimeout(p.leftTimer);
    if (p.ws) byWs.delete(p.ws);
    r.players = r.players.filter(x => x !== p);
    if (r.started && r.gone) { if (!(r.sc && r.sc[p.seat] && r.sc[p.seat].done)) r.gone.add(p.seat); finalize(r); }
    if (!humans(r).length) { destroy(r); return; }
    if (!r.started && r.botTimer && humans(r).length !== 1) { clearTimeout(r.botTimer); r.botTimer = undefined; r.botAt = 0; }
    all(r, { type: 'og_left', seat: p.seat, name: p.name, why });
    if (!r.started && r.autoTimer && r.players.length < r.min) { clearTimeout(r.autoTimer); r.autoTimer = undefined; }
    update(r);
  }
  function join(ws: WebSocket, r: OGRoom, name: string, token: string) {
    leave(ws, '別の部屋へ移動');
    const used = new Set(r.players.map(p => p.seat)); let seat = 0; while (used.has(seat)) seat++;
    const meta = metaOf(ws) || undefined;
    const p: OGPlayer = { ws, token, name: meta && meta.admin ? '運営' : name, seat, connected: true, missed: [], meta };
    r.players.push(p); byWs.set(ws, { room: r, p });
    sendJson(ws, { type: 'og_joined', code: r.code, game: r.game, you: seat });
    /* ランダム対戦で1人のまま60秒たったらボットと対戦 */
    if (r.isPublic && humans(r).length === 1 && !r.botTimer) { r.botAt = Date.now() + BOT_WAIT_MS; r.botTimer = setTimeout(() => { r.botTimer = undefined; if (!r.started && humans(r).length === 1) { addBots(r); start(r); } }, BOT_WAIT_MS); }
    else if (r.botTimer && humans(r).length > 1) { clearTimeout(r.botTimer); r.botTimer = undefined; r.botAt = 0; }
    update(r);
    if (r.players.length >= r.max) { start(r); return; }   // 満員なら（友だち部屋でも）すぐ開始
    if (r.isPublic) {
      if (r.players.length >= r.max) start(r);
      else if (r.players.length >= r.min && !r.autoTimer) { r.autoTimer = setTimeout(() => { r.autoTimer = undefined; start(r); }, QUICK_WAIT_MS); all(r, { type: 'og_countdown', ms: QUICK_WAIT_MS }); }
    }
  }
  /* ボットを最少人数まで足す（2人用は1体） */
  function addBots(r: OGRoom) {
    const used = new Set(r.players.map(p => p.name));
    while (r.players.length < r.min) {
      const seats = new Set(r.players.map(p => p.seat)); let seat = 0; while (seats.has(seat)) seat++;
      const name = BOT_NAMES.filter(n => !used.has(n))[Math.floor(Math.random() * 6)] || 'ボット'; used.add(name);
      r.players.push({ ws: null, token: '', name, seat, connected: true, missed: [], bot: true, meta: { icon: '🤖', lv: 5 + Math.floor(Math.random() * 20), look: BOT_LOOK() } });
    }
  }
  function leave(ws: WebSocket, why = '退出しました') { const c = byWs.get(ws); if (c) remove(c.room, c.p, why); }

  function handle(ws: WebSocket, d: any): boolean {
    if (typeof d?.type !== 'string' || !d.type.startsWith('og_')) return false;
    const cfgOf = (g: any) => CFG[String(g)];
    switch (d.type) {
      case 'og_quick': {
        const cfg = cfgOf(d.game); if (!cfg) return true;
        let r = [...rooms.values()].find(x => x.isPublic && !x.started && x.game === d.game && x.players.length < x.max && !x.players.some(p => p.ws === ws || (!!d.token && p.token === String(d.token).slice(0, 64))));
        if (!r) { r = { code: newCode(), game: d.game, min: cfg.min, max: cfg.max, isPublic: true, players: [], started: false, seed: 0, startedAt: 0, created: Date.now() }; rooms.set('og' + r.code, r); }
        join(ws, r, clean(d.name), String(d.token || '').slice(0, 64));
        return true;
      }
      case 'og_create': {
        const cfg = cfgOf(d.game); if (!cfg) return true;
        const r: OGRoom = { code: newCode(), game: d.game, min: cfg.min, max: cfg.max, isPublic: false, players: [], started: false, seed: 0, startedAt: 0, created: Date.now() };
        rooms.set('og' + r.code, r); join(ws, r, clean(d.name), String(d.token || '').slice(0, 64));
        return true;
      }
      case 'og_join': {
        const r = rooms.get('og' + String(d.code || '').replace(/\D/g, ''));
        if (!r) { sendJson(ws, { type: 'og_error', message: 'その番号の部屋は見つかりませんでした' }); return true; }
        if (r.game !== d.game) { sendJson(ws, { type: 'og_error', message: 'その部屋は別のゲームの部屋です' }); return true; }
        if (r.started) { sendJson(ws, { type: 'og_error', message: 'その部屋はもう始まっています' }); return true; }
        if (r.players.length >= r.max) { sendJson(ws, { type: 'og_error', message: 'その部屋は満員です' }); return true; }
        join(ws, r, clean(d.name), String(d.token || '').slice(0, 64));
        return true;
      }
      case 'og_start': {
        const c = byWs.get(ws); if (!c) return true;
        if (host(c.room) !== c.p) { sendJson(ws, { type: 'og_error', message: '部屋主だけがスタートできます' }); return true; }
        if (c.room.players.length < c.room.min) { sendJson(ws, { type: 'og_error', message: 'あと ' + (c.room.min - c.room.players.length) + ' 人そろうと始められます' }); return true; }
        start(c.room); return true;
      }
      case 'og_msg': {
        const c = byWs.get(ws); if (!c || !c.room.started) return true;
        const s = JSON.stringify(d.d ?? null); if (s.length > 4000) return true;   // 大きすぎるものは中継しない
        /* スコアはサーバーでも控える（ボットの分は部屋主だけが出せる） */
        const m = d.d;
        if (m && m.k === 'sc' && typeof m.v === 'number' && c.room.sc) {
          let seat = c.p.seat;
          if (m.as != null) { const b = c.room.players.find(p => p.seat === Number(m.as)); seat = b && b.bot && host(c.room) === c.p ? b.seat : -1; }
          if (seat >= 0 && !(c.room.sc[seat] && c.room.sc[seat].done)) { c.room.sc[seat] = { v: m.v, done: !!m.done, txt: String(m.txt || '').slice(0, 24) }; finalize(c.room); }
        }
        if (WATCHABLE.has(c.room.game) && c.room.log && c.room.log.length < 1500) c.room.log.push({ from: c.p.seat, d: d.d });
        all(c.room, { type: 'og_msg', from: c.p.seat, d: d.d }, d.self ? undefined : c.p);
        return true;
      }
      /* ---- 観戦 ---- */
      case 'og_live': {   // いま観戦できる対局の一覧
        const list = [...rooms.values()].filter(r => r.started && !r.finalized && WATCHABLE.has(r.game) && (!d.game || r.game === d.game))
          .map(r => ({ code: r.code, game: r.game, startedAt: r.startedAt, moves: (r.log || []).filter(x => x.d && x.d.k === 'mv').length, watchers: r.watchers ? r.watchers.size : 0, players: r.players.map(pinfo) }))
          .sort((a, b) => b.watchers - a.watchers || b.startedAt - a.startedAt).slice(0, 30);
        sendJson(ws, { type: 'og_live', list }); return true;
      }
      case 'og_watch': {
        const r = rooms.get('og' + String(d.code || '').replace(/\D/g, ''));
        if (!r || !r.started || r.finalized || !WATCHABLE.has(r.game)) { sendJson(ws, { type: 'og_error', message: 'その対局はもう終わったか、観戦できません' }); return true; }
        if (byWs.has(ws)) { sendJson(ws, { type: 'og_error', message: '対戦中は観戦できません' }); return true; }
        const old = watching.get(ws); if (old && old !== r) { old.watchers?.delete(ws); watchCount(old); }
        r.watchers = r.watchers || new Set(); r.watchers.add(ws); watching.set(ws, r);
        sendJson(ws, { type: 'og_watch_ok', code: r.code, game: r.game, seed: r.seed, startedAt: r.startedAt, players: r.players.map(pinfo), log: r.log || [] });
        watchCount(r); return true;
      }
      case 'og_unwatch': { const r = watching.get(ws); if (r) { r.watchers?.delete(ws); watching.delete(ws); watchCount(r); } return true; }
      case 'og_react': {   // 観戦している人・対局している人の一言（1秒に1回まで）
        const r = watching.get(ws) || byWs.get(ws)?.room; if (!r || !r.started) return true;
        const e = String(d.e || ''); if (!REACTS.includes(e)) return true;
        const now = Date.now(); if (now - (reactAt.get(ws) || 0) < 1000) return true; reactAt.set(ws, now);
        const me = byWs.get(ws)?.p, meta = metaOf(ws);
        all(r, { type: 'og_react', e, name: me ? me.name : clean(d.name, 10), icon: meta ? meta.icon : '', watcher: !me });
        return true;
      }
      case 'og_bot': {
        const c = byWs.get(ws); if (!c || c.room.started) return true;
        if (host(c.room) !== c.p) { sendJson(ws, { type: 'og_error', message: '部屋主だけが決められます' }); return true; }
        addBots(c.room); start(c.room); return true;
      }
      case 'og_leave': { leave(ws); sendJson(ws, { type: 'og_bye' }); return true; }
      case 'og_rejoin': {
        const r = rooms.get('og' + String(d.code || '').replace(/\D/g, ''));
        const p = r && r.players.find(x => x.token && x.token === String(d.token || ''));
        if (!r || !p) { sendJson(ws, { type: 'og_rejoin_failed' }); return true; }
        if (p.ws && p.ws !== ws) byWs.delete(p.ws);
        if (p.leftTimer) { clearTimeout(p.leftTimer); p.leftTimer = undefined; }
        p.ws = ws; p.connected = true; byWs.set(ws, { room: r, p });
        sendJson(ws, { type: 'og_rejoined', code: r.code, you: p.seat, started: r.started, seed: r.seed, players: r.players.map(pinfo) });
        const q = p.missed; p.missed = []; q.forEach(m => sendJson(ws, m));
        all(r, { type: 'og_back', seat: p.seat }, p); update(r);
        return true;
      }
    }
    return true;
  }
  function onClose(ws: WebSocket) {
    const wr = watching.get(ws); if (wr) { wr.watchers?.delete(ws); watching.delete(ws); watchCount(wr); } reactAt.delete(ws);
    const c = byWs.get(ws); if (!c) return;
    const { room: r, p } = c; byWs.delete(ws);
    p.connected = false; p.ws = null;
    all(r, { type: 'og_away', seat: p.seat }, p); update(r);
    p.leftTimer = setTimeout(() => remove(r, p, '接続が切れたままでした'), r.started ? GRACE_MS : 20000);
  }
  /* 古い部屋の片づけ（6時間） */
  setInterval(() => { const now = Date.now(); rooms.forEach(r => { if (now - r.created > 6 * 3600e3) destroy(r); }); }, 600e3).unref?.();
  /* 運営：部屋の一覧と、閉じる（成績には数えない） */
  const adm = () => [...rooms.values()].map(r => ({ code: r.code, game: r.game, names: r.players.map(p => p.name + (p.bot ? '🤖' : p.connected ? '' : '（切断中）')), started: r.started, at: r.created, x: r.watchers && r.watchers.size ? '観戦 ' + r.watchers.size : '' }));
  const admClose = (code: string) => { const r = rooms.get('og' + code); if (!r) return null; const L = humans(r).map(p => p.ws).filter(Boolean) as WebSocket[]; r.finalized = true; r.players.forEach(p => toP(p, { type: 'og_error', message: '運営がこの部屋を閉じました' })); destroy(r); return L; };
  const peers = (ws: WebSocket) => { const c = byWs.get(ws); return c ? { id: 'og' + c.room.code + '-' + c.room.created, game: c.room.game, list: humans(c.room).map(p => p.ws) } : null; };   /* チャット用：同じ部屋の人 */
  return { peers, handle, onClose, adm, admClose, admOut: (ws: WebSocket) => leave(ws) };
}
