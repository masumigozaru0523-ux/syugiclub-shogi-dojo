/* ======================================================================
   国盗りゲーム（ヨーロッパ／アジアをコントロール）のオンライン対戦（AI なし・2〜8 人）
   ・eu_make で 4 けたの番号の部屋を作る（作った人がホスト）→ eu_join で入る → eu_pick で国を選ぶ → ホストが eu_start
   ・ゲームの計算はホストのブラウザでする：ホストは eu_st（状態。ふだんは変わった分だけ）・eu_ev（出来事）を全員へ、ほかの人は eu_cmd（操作）をホストへ
   ・席は「名前」ではなく接続の合言葉（key）で覚える：通信が切れても、つなぎ直すと自動で元の席にもどる（同じ名前の人がいてもよい）
   ・ホストの通信が切れた／画面が止まったら、動いている人が自動でホストを引きつぐ
   ・サーバーが入れ替わって部屋が消えたときは、参加者が持っている部屋の情報から作り直す
   ====================================================================== */
import type { WebSocket } from 'ws';

type Who = { n: string; key: string; muted: boolean };
type Mem = { ws: WebSocket | null; key: string; n: string; c: string; seen: number; off: number; told: boolean; need: boolean };
type Room = { code: string; pub: boolean; started: boolean; host: Mem | null; mem: Mem[]; at: number; stAt: number; empty: number };
const MAXP = 8;
const GONE_MS = 15000;      // 切れてから「抜けました」と知らせるまで
const HOST_MS = 6000;       // ホストの状態が届かなくなってから、交代するまで
const EMPTY_MS = 300000;    // だれもいなくなった対戦を残しておく時間

export function createEurope(o: { send: (ws: WebSocket, d: any) => void; who: (ws: WebSocket) => Who | null; announce: (d: any) => void }) {
  const rooms = new Map<string, Room>();
  const byWs = new Map<WebSocket, Room>();
  const subs = new Set<WebSocket>();
  const rate = new WeakMap<WebSocket, { t: number; n: number; b: number }>();
  const annAt = new Map<string, number>();
  const on = (m: Mem | null | undefined): m is Mem & { ws: WebSocket } => !!(m && m.ws && m.ws.readyState === 1);
  const live = (r: Room) => r.mem.filter(on);
  const info = (r: Room, me?: Mem) => ({ code: r.code, pub: r.pub, started: r.started, host: r.host ? r.host.n : '', you: me ? me.n : undefined, mem: r.mem.map(m => ({ n: m.n, c: m.c, on: on(m) })) });
  const lobby = () => ({ type: 'eu_lobby', rooms: [...rooms.values()].filter(r => (r.pub && !r.started) || r.started).map(r => ({ code: r.code, host: r.host ? r.host.n : '', n: live(r).length, started: r.started, pub: r.pub })).slice(0, 40) });
  let lobT: any = null;
  const tellLobby = () => { if (lobT) return; lobT = setTimeout(() => { lobT = null; const d = lobby(); subs.forEach(ws => { if (ws.readyState === 1) o.send(ws, d); else subs.delete(ws); }); }, 200); };
  const tellRoom = (r: Room) => live(r).forEach(m => o.send(m.ws, { type: 'eu_room', room: info(r, m) }));
  /* 部屋の中で名前が重ならないように番号をつける */
  const uniq = (r: Room, n: string, me?: Mem) => { let k = n || 'ゲスト', i = 2; while (r.mem.some(m => m !== me && m.n === k)) k = n + '(' + i++ + ')'; return k; };
  const needState = (r: Room, m: Mem) => { if (r.started && r.host !== m && on(r.host)) o.send(r.host.ws, { type: 'eu_need', n: m.n }); else m.need = true; };
  function setHost(r: Room, m: Mem) { r.host = m; r.stAt = Date.now(); if (on(m)) o.send(m.ws, { type: 'eu_host' }); tellRoom(r); tellLobby(); }
  /* 引きつぐ人：つながっていて、最近まで画面が動いている人 */
  const heir = (r: Room) => live(r).filter(m => m !== r.host).sort((a, b) => b.seen - a.seen)[0];
  function attach(r: Room, m: Mem, ws: WebSocket) {
    const was = m.told, old = m.ws; if (old && old !== ws) byWs.delete(old);
    m.ws = ws; m.off = 0; m.told = false; m.seen = Date.now(); byWs.set(ws, r); r.empty = 0;
    if (r.started && !on(r.host) && (!r.host || Date.now() - r.host.off > HOST_MS)) { r.host = m; r.stAt = Date.now(); o.send(ws, { type: 'eu_host' }); }
    if (!r.host) r.host = m;
    tellRoom(r); needState(r, m);
    if (was) live(r).forEach(x => x !== m && o.send(x.ws, { type: 'eu_back', n: m.n }));
    tellLobby();
  }
  /* 自分でやめたとき */
  function quit(ws: WebSocket) {
    const r = byWs.get(ws); if (!r) return; byWs.delete(ws);
    const m = r.mem.find(m => m.ws === ws); if (!m) return;
    if (r.started) { m.ws = null; m.off = Date.now(); m.told = true; } else r.mem.splice(r.mem.indexOf(m), 1);
    const left = live(r);
    if (!left.length) { rooms.delete(r.code); tellLobby(); return; }
    left.forEach(x => o.send(x.ws, { type: 'eu_left', n: m.n, why: 'leave' }));
    if (r.host === m) setHost(r, heir(r) || left[0]); else { tellRoom(r); tellLobby(); }
  }
  /* 1 秒ごとの見回り */
  const timer = setInterval(() => {
    const now = Date.now();
    for (const r of rooms.values()) {
      try {
        const L = live(r);
        if (!L.length) { if (!r.empty) r.empty = now; if (now - r.empty > (r.started ? EMPTY_MS : 60000)) { rooms.delete(r.code); tellLobby(); } continue; }
        let ch = false;
        for (const m of [...r.mem]) if (!on(m) && m.off && !m.told && now - m.off > GONE_MS) {
          m.told = true; ch = true; L.forEach(x => o.send(x.ws, { type: 'eu_left', n: m.n, why: 'disconnect' }));
          if (!r.started) r.mem.splice(r.mem.indexOf(m), 1);
        }
        if (r.started ? now - r.stAt > HOST_MS : !on(r.host) && (!r.host || now - r.host.off > HOST_MS)) {
          const h = heir(r); if (h && (!on(r.host) || now - h.seen < 5000)) { setHost(r, h); ch = false; }
        }
        if (ch) { tellRoom(r); tellLobby(); }
      } catch (e) { console.error('europe tick', e); }
    }
  }, 1000);
  (timer as any).unref?.();
  /* 回数と大きさの制限（ホストの状態は大きいので別のわく） */
  function ok(ws: WebSocket, bytes: number, maxN: number, maxB: number) {
    const now = Date.now(), r = rate.get(ws) || { t: now, n: 0, b: 0 };
    if (now - r.t > 1000) { r.t = now; r.n = 0; r.b = 0; }
    r.n++; r.b += bytes; rate.set(ws, r); return r.n <= maxN && r.b <= maxB;
  }
  const C_OK = /^[a-z]{2,3}$/;
  const mk = (ws: WebSocket | null, key: string, n: string, c = ''): Mem => ({ ws, key, n, c, seen: Date.now(), off: ws ? 0 : Date.now(), told: false, need: false });
  /* サーバーから部屋が消えていたとき：参加者の持つ情報から作り直す */
  function revive(code: string, d: any): Room | null {
    const R = d && d.re; if (!R || !Array.isArray(R.mem) || R.mem.length < 2 || R.mem.length > MAXP || rooms.size > 100) return null;
    const r: Room = { code, pub: false, started: true, host: null, mem: [], at: Date.now(), stAt: Date.now(), empty: 0 };
    for (const m of R.mem) { const n = String(m && m.n || '').slice(0, 16), c = String(m && m.c || ''); if (!n || !C_OK.test(c) || r.mem.some(x => x.n === n || x.c === c)) return null; r.mem.push(mk(null, '', n, c)); }
    r.host = r.mem.find(m => m.n === String(R.host || '')) || null; rooms.set(code, r); return r;
  }
  const codeOf = (v: any) => String(v || '').replace(/\D/g, '').slice(0, 4);
  return {
    /* 運営：部屋の一覧と、閉じる */
    adm: () => [...rooms.values()].map(r => ({ code: r.code, names: r.mem.map(m => m.n + (on(m) ? '' : '（切断中）')), started: r.started, x: r.pub ? '' : '番号の部屋' })),
    admClose(code: string) { const r = rooms.get(code); if (!r) return false; live(r).forEach(m => o.send(m.ws, { type: 'eu_err', why: '運営がこの部屋を閉じました' })); r.mem.forEach(m => m.ws && byWs.delete(m.ws)); rooms.delete(code); tellLobby(); return true; },
    admOut(ws: WebSocket) { quit(ws); },
    peers(ws: WebSocket) { const r = byWs.get(ws); return r ? { id: r.code + '-' + ((r as any).born ??= Date.now()), list: r.mem.map(m => m.ws) } : null; },
    /* つなぎ直した人を、元の席にもどす（ゲームからの合図を待たない） */
    resume(ws: WebSocket, key: string) {
      if (byWs.has(ws)) return;
      for (const r of rooms.values()) { const m = r.mem.find(m => m.key === key); if (m && !m.told) { attach(r, m, ws); return; } }
    },
    handle(ws: WebSocket, d: any) {
      const me = o.who(ws); if (!me) return;
      const t = d.type;
      if (t === 'eu_hello') {
        let r = byWs.get(ws);
        const code = codeOf(d.code);
        if (!r && code) {
          const rr = rooms.get(code) || revive(code, d);
          if (rr) { const you = String(d.you || ''); const seat = rr.mem.find(m => m.key === me.key) || rr.mem.find(m => !m.key && m.n === you); if (seat) { seat.key = me.key; attach(rr, seat, ws); r = rr; } }
          else o.send(ws, { type: 'eu_err', why: '部屋がなくなりました' });
        }
        const m = r && r.mem.find(x => x.ws === ws);
        if (m) m.seen = Date.now();
        o.send(ws, { type: 'eu_me', n: m ? m.n : me.n });
        if (r && m) o.send(ws, { type: 'eu_room', room: info(r, m) });
        return;
      }
      if (t === 'eu_lobby') { if (d.on) { subs.add(ws); o.send(ws, lobby()); } else subs.delete(ws); return; }
      if (t === 'eu_make') {
        quit(ws);
        if (rooms.size > 100) { o.send(ws, { type: 'eu_err', why: '部屋がいっぱいです' }); return; }
        let code = ''; for (let k = 0; k < 50 && (!code || rooms.has(code)); k++) code = String(1000 + Math.floor(Math.random() * 9000));
        const m = mk(ws, me.key, me.n), r: Room = { code, pub: !!d.pub, started: false, host: m, mem: [m], at: Date.now(), stAt: 0, empty: 0 };
        rooms.set(code, r); byWs.set(ws, r); tellRoom(r); tellLobby();
        if (r.pub && !me.muted && Date.now() - (annAt.get(me.n) || 0) > 120000) { annAt.set(me.n, Date.now()); o.announce({ type: 'dojo_ann', kind: 'europe_wait', n: me.n, floor: '1F' }); }
        return;
      }
      if (t === 'eu_join') {
        const code = codeOf(d.code), r = rooms.get(code);
        if (!r) { o.send(ws, { type: 'eu_err', why: code + ' の部屋はありません' }); return; }
        if (byWs.get(ws) === r) { tellRoom(r); return; }
        quit(ws);
        const seat = r.mem.find(m => m.key === me.key) || (r.started ? r.mem.find(m => !on(m) && (m.n === me.n || !m.key)) : undefined);
        if (seat) { seat.key = me.key; attach(r, seat, ws); return; }
        if (r.started) { o.send(ws, { type: 'eu_err', why: 'この部屋はもう始まっています' }); return; }
        if (r.mem.length >= MAXP) { o.send(ws, { type: 'eu_err', why: '部屋がいっぱいです（8 人まで）' }); return; }
        r.mem.push(mk(ws, me.key, uniq(r, me.n))); byWs.set(ws, r); tellRoom(r); tellLobby(); return;
      }
      const r = byWs.get(ws); if (!r) return;
      const m = r.mem.find(x => x.ws === ws); if (!m) return;
      m.seen = Date.now();
      if (t === 'eu_leave') { quit(ws); return; }
      if (t === 'eu_pick') {
        if (r.started) return; const c = String(d.c || '');
        if (c && (!C_OK.test(c) || r.mem.some(x => x !== m && x.c === c))) { o.send(ws, { type: 'eu_err', why: 'その国はほかの人が選んでいます' }); return; }
        m.c = c; tellRoom(r); return;
      }
      if (t === 'eu_start') {
        if (r.host !== m || r.started) return;
        const ms = live(r); if (ms.length < 2 || ms.some(x => !x.c)) { o.send(ws, { type: 'eu_err', why: '2 人以上で、全員が国を選ぶと始められます' }); return; }
        r.mem = r.mem.filter(x => x.c); r.started = true; r.at = r.stAt = Date.now();
        live(r).forEach(x => o.send(x.ws, { type: 'eu_start', room: info(r, x) })); tellLobby(); return;
      }
      if (!r.started) return;
      if (t === 'eu_st' || t === 'eu_ev') {                     // ホスト → みんな（または 1 人）
        if (r.host !== m) return;
        const raw = typeof d.d === 'string' ? d.d : ''; if (!raw || raw.length > (t === 'eu_st' ? 900000 : 60000)) return;
        if (t === 'eu_st') r.stAt = Date.now();
        if (!ok(ws, raw.length, 60, 6000000)) return;
        const out = { type: t, d: raw };
        live(r).forEach(x => {
          if (x === m || (d.to && d.to !== x.n)) return;
          /* 回線が細くてたまっている人には送りこまず、追いついたら全部の状態を取り直す */
          if (t === 'eu_st' && (x.ws as any).bufferedAmount > 1200000) { x.need = true; return; }
          o.send(x.ws, out);
          if (x.need && t === 'eu_st') { x.need = false; needState(r, x); }
        });
        return;
      }
      if (t === 'eu_gap') { if (ok(ws, 0, 25, 40000)) needState(r, m); return; }   // 状態を取りこぼした人からの頼み
      if (t === 'eu_cmd') {                                     // ほかの人 → ホスト（だれの操作かはサーバーが付ける）
        if (r.host === m) return;
        const raw = typeof d.d === 'string' ? d.d : ''; if (!raw || raw.length > 4000 || !ok(ws, raw.length, 40, 80000)) return;
        if (on(r.host)) o.send(r.host.ws, { type: 'eu_cmd', from: m.c, n: m.n, d: raw });
        return;
      }
      if (t === 'eu_chat') {
        const s = String(d.s || '').slice(0, 80); if (!s || me.muted || !ok(ws, s.length, 4, 400)) return;
        live(r).forEach(x => o.send(x.ws, { type: 'eu_chat', n: m.n, s }));
      }
    },
    onClose(ws: WebSocket) {
      subs.delete(ws); const r = byWs.get(ws); if (!r) return; byWs.delete(ws);
      const m = r.mem.find(m => m.ws === ws); if (!m) return; m.ws = null; m.off = Date.now(); m.told = false;
      if (r.host === m && r.started) r.stAt = Math.min(r.stAt, Date.now()); tellRoom(r);
    }
  };
}
