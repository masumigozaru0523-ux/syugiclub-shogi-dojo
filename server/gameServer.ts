import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import { createHash } from 'crypto';
import {
  registerOrUpdatePlayer,
  recordMatchResult,
  getRankingsList,
  updatePlayerStats,
  flushRankings,
  mergePlayer,
  isNoName,
} from './rankingStore';
process.once('SIGTERM', () => { try { flushRankings(); } catch (e) {} process.exit(0); });
import { createOnlineGames } from './onlineGames';
import { createProfiles, isReservedName, treeBad } from './profiles';
import { createTalk } from './talk';
import { createKeiba } from './keiba';
import { createBoat } from './boat';
import { createDuel } from './duel';
import { createEurope } from './europe';
import { createRoyale } from './royale';
import { createPresence } from './presence';

/* 3D道場の部屋（チェスクラブ・遊技場を追加） */
const DOJO_ROOMS = ['lobby', 'hall', 'online', 'rank', 'study', 'bot', 'xmas', 'chess', 'slots', 'casino', 'games', 'amuse', 'turf', 'boat', 'arena', 'metro', 'train', 'sky'] as const;
type DojoRoomId = typeof DOJO_ROOMS[number] | `mine:${string}`;
const DOJO_ROOM_NAMES: Record<string, string> = { lobby: '1F ロビー', hall: '2F 広間', online: '2F 対局の間', rank: '2F 段位の間', study: '2F 稽古の間', bot: '2F ボット練習の間', xmas: 'クリスマスの間', chess: '2F チェスクラブ', slots: '3F 遊技場', casino: '3F カジノ', games: '2F ゲームラウンジ', amuse: '1F アミューズメント', turf: 'JISSEN 競馬場', boat: 'ボートレース場', arena: 'B1F 地下アリーナ', metro: 'B2F 実戦タワー駅', train: '地下鉄の車内', sky: '展望台' };
const toDojoRoom = (r: unknown): DojoRoomId => /^mine:[A-Z2-9]{2,8}$/.test(String(r)) ? (r as DojoRoomId) : (DOJO_ROOMS as readonly string[]).includes(r as string) ? (r as DojoRoomId) : 'hall';

interface Player {
  ws: WebSocket;
  token: string;
  side: number;
  connected: boolean;
}

interface Room {
  code: string;
  game: 'shogi' | 'chess';
  players: Player[];
  moves: any[];
  sides: number[];
  names: [string, string];
  profiles: [any, any];
  spectators: WebSocket[];
  timeoutTimer?: NodeJS.Timeout;
}

interface DojoPlayer {
  id: string;
  ws: WebSocket;
  token: string;
  key: string;            // 席を覚える合言葉（token。同じ token の別タブがあるときは cid を足す）
  cid: string;            // 開いているページごとの番号
  n: string;
  look: any;
  rk: string;
  room: DojoRoomId;
  x: number;
  z: number;
  ry: number;
  seat: number; // -1 for not seated, or 0..7
  say: string;
  sayTimer?: NodeJS.Timeout;
  lastActive: number;
  busy?: boolean; busyAt?: number;
  vt?: { t: number; mode: string; atLeft: number; got: number };
  vtAt?: number;
  annAt?: number;
}

export function setupGameWebSocket(wss: WebSocketServer) {
  const PF = createProfiles((ws, d) => sendJson(ws, d));
  const OG = createOnlineGames((ws, d) => sendJson(ws, d), ws => PF.metaOf(ws), m => PF.recordMatch(m));
  /* 番付は端末ごとのプロフィールID（なければ通信用トークン）でまとめる */
  const K = (t: string) => (t && PF.pidOfToken(t)) || t;
  const rooms = new Map<string, Room>();
  const statsLastAt = new Map<string, number>();
  let lastStatsBroadcast = 0;
  const quickQueue = new Map<string, { ws: WebSocket; token: string; name?: string; rank?: string }>();

  // 3D道場マルチプレイヤー状態
  const dojoPlayers = new Map<WebSocket, DojoPlayer>();
  /* その接続の人：名前と、つなぎ直しても変わらない合言葉（席を覚えるのに使う） */
  const whoOf = (ws: WebSocket) => { const p = dojoPlayers.get(ws); return p ? { n: PF.isAdminWs(p.ws) ? '運営' : p.n, key: p.key, muted: PF.isMutedWs(p.ws) } : null; };
  const resumeAll = (ws: WebSocket) => { const p = dojoPlayers.get(ws); if (p) for (const m of [DU, BR, EU, AS0, ER0, TR0, WW0, BX0, PA0, PR]) try { m.resume(ws, p.key); } catch (e) { console.error('resume', e); } };
  const hallBoards = ['', '', '', '']; // 4 boards
  /* 競馬（3 分ごとにビル中のみんなで同じレース） */
  const KB = createKeiba({ all: () => Array.from(dojoPlayers.values()).filter(p => p.ws.readyState === WebSocket.OPEN).map(p => ({ ws: p.ws, n: PF.isAdminWs(p.ws) ? '運営' : p.n, muted: PF.isMutedWs(p.ws) })), send: (ws, d) => sendJson(ws, d) });
  const BT = createBoat({ all: () => Array.from(dojoPlayers.values()).filter(p => p.ws.readyState === WebSocket.OPEN).map(p => ({ ws: p.ws, n: PF.isAdminWs(p.ws) ? '運営' : p.n, muted: PF.isMutedWs(p.ws) })), send: (ws, d) => sendJson(ws, d) });
  /* ガチデュエルのオンライン対戦（B1F） */
  const DU = createDuel({
    send: (ws, d) => sendJson(ws, d),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, d); }
  });
  /* ガチデュエル「バトロワ」（B1F） */
  const BR = createRoyale({ send: (ws, d) => sendJson(ws, d), who: whoOf, announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, d); } });
  /* ヨーロッパをコントロールのオンライン対戦（7F アミューズメント） */
  const EU = createEurope({
    send: (ws, d) => sendJson(ws, d),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, d); }
  });
  /* アジアをコントロールのオンライン対戦（1F アミューズメント）：しくみはヨーロッパと同じ。合図の頭だけ as_ に変える */
  const AS0 = createEurope({
    send: (ws, d) => sendJson(ws, { ...d, type: 'as_' + String(d.type).slice(3) }),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, { ...d, kind: 'asia_wait' }); }
  });
  const AS = { handle: (ws: any, d: any) => AS0.handle(ws, { ...d, type: 'eu_' + String(d.type).slice(3) }), onClose: (ws: any) => AS0.onClose(ws) };
  /* ヨーロッパをコントロール リアル：しくみは同じ。合図の頭だけ er_ に変える */
  const ER0 = createEurope({
    send: (ws, d) => sendJson(ws, { ...d, type: 'er_' + String(d.type).slice(3) }),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, { ...d, kind: 'euro2_wait' }); }
  });
  const ER = { handle: (ws: any, d: any) => ER0.handle(ws, { ...d, type: 'eu_' + String(d.type).slice(3) }), onClose: (ws: any) => ER0.onClose(ws) };
  /* 中央線 運転士「みんなで運転」（1F アミューズメント）：しくみは同じ。合図の頭だけ cl_ に変える */
  const TR0 = createEurope({
    send: (ws, d) => sendJson(ws, { ...d, type: 'cl_' + String(d.type).slice(3) }),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, { ...d, kind: 'chuo_wait' }); }
  });
  /* 世界をコントロール 1939（1F アミューズメント）：しくみは同じ。合図の頭だけ ww_ に変える */
  const WW0 = createEurope({
    send: (ws, d) => sendJson(ws, { ...d, type: 'ww_' + String(d.type).slice(3) }),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, { ...d, kind: 'ww2_wait' }); }
  });
  /* ボートレーサー体験（水上スタジアム）：しくみは同じ。合図の頭だけ bx_ に変える */
  const BX0 = createEurope({
    send: (ws, d) => sendJson(ws, { ...d, type: 'bx_' + String(d.type).slice(3) }),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, { ...d, kind: 'boatrace_wait' }); }
  });
  /* わいわい島パーティー：しくみは同じ。合図の頭だけ pa_ に変える */
  const PA0 = createEurope({
    send: (ws, d) => sendJson(ws, { ...d, type: 'pa_' + String(d.type).slice(3) }),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, { ...d, kind: 'party_wait' }); }
  });
  /* 実戦サッカー：しくみは同じ。合図の頭だけ sc_ に変える */
  const SC0 = createEurope({
    send: (ws, d) => sendJson(ws, { ...d, type: 'sc_' + String(d.type).slice(3) }),
    who: whoOf,
    announce: d => { for (const p of dojoPlayers.values()) if (p.ws.readyState === WebSocket.OPEN) sendJson(p.ws, { ...d, kind: 'soccer_wait' }); }
  });
  /* iframe のゲームの「見せ合い」部屋（きいろ館の鬼ごっこ など・7F アミューズメント） */
  const PR = createPresence({ send: (ws, d) => sendJson(ws, d), who: whoOf });
  /* オンライン対戦中のチャット：どのゲームでも「同じ部屋の人」を見つけて届ける */
  const TK = createTalk({
    all: () => dojoPlayers.keys(), send: (ws, d) => sendJson(ws, d), who: whoOf, pid: ws => PF.pidOfWs(ws) || 'x' + createHash('sha1').update((whoOf(ws) || { key: '' }).key).digest('hex').slice(0, 10), bad: s => treeBad(s) || /^(お前|おまえ)?(もう)?(しね|シネ|ﾀﾋね|タヒね|しんで|シンデ|きえろ|消えろ)([よやぞカスー〜!！wｗ]*)$/.test(s.replace(/[\s　・.。、,]/g, '')), note: (ws, s) => PF.noteSay(ws, s),
    find: ws => {
      const e = EU.peers(ws), a = AS0.peers(ws), er = ER0.peers(ws), tr = TR0.peers(ws), w2 = WW0.peers(ws), bx = BX0.peers(ws), sk = SC0.peers(ws), pa = PA0.peers(ws), c = findRoomByWs(ws);
      return OG.peers(ws) || DU.peers(ws) || BR.peers(ws) || (e ? { id: 'eu' + e.id, game: 'europe', list: e.list } : null) || (a ? { id: 'as' + a.id, game: 'asia', list: a.list } : null) || (er ? { id: 'er' + er.id, game: 'euro2', list: er.list } : null) || (tr ? { id: 'tr' + tr.id, game: 'chuo', list: tr.list } : null) || (w2 ? { id: 'ww' + w2.id, game: 'ww2', list: w2.list } : null) || (bx ? { id: 'bx' + bx.id, game: 'boatrace', list: bx.list } : null) || (sk ? { id: 'sk' + sk.id, game: 'soccer', list: sk.list } : null) || (pa ? { id: 'pa' + pa.id, game: 'party', list: pa.list } : null) || PR.peers(ws)
        || (c && c.room.players.length > 1 ? { id: 'rm' + c.room.code + '-' + ((c.room as any).born ??= Date.now()), game: c.room.game, list: c.room.players.map(p => p.ws) } : null);
    }
  });
  /* ===== 運営の画面で使う：動いている部屋の一覧と、部屋を閉じる ===== */
  const T0 = Date.now();
  const closed = (L: WebSocket[], game: string) => L.forEach(w => sendJson(w, { type: 'adm_closed', game }));
  PF.setHooks({
    rooms: () => [
      ...Array.from(rooms.values()).map(r => ({ kind: 'dojo', code: r.code, game: r.game, names: r.players.map(p => { const q = dojoPlayers.get(p.ws); return (q ? q.n : '？') + (p.connected ? '' : '（切断中）'); }), started: r.players.length > 1, x: r.moves.length + ' 手', can: true })),
      ...OG.adm().map(r => ({ kind: 'og', can: true, ...r })), ...DU.adm().map(r => ({ kind: 'du', game: 'duel', can: true, ...r })), ...BR.adm().map(r => ({ kind: 'br', game: 'royale', can: true, ...r })),
      ...EU.adm().map(r => ({ kind: 'eu', game: 'europe', can: true, ...r })), ...AS0.adm().map(r => ({ kind: 'as', game: 'asia', can: true, ...r })), ...ER0.adm().map(r => ({ kind: 'er', game: 'euro2', can: true, ...r })), ...TR0.adm().map(r => ({ kind: 'tr', game: 'chuo', can: true, ...r })), ...WW0.adm().map(r => ({ kind: 'ww', game: 'ww2', can: true, ...r })), ...BX0.adm().map(r => ({ kind: 'bx', game: 'boatrace', can: true, ...r })), ...SC0.adm().map(r => ({ kind: 'sk', game: 'soccer', can: true, ...r })), ...PA0.adm().map(r => ({ kind: 'pa', game: 'party', can: true, ...r })), ...PR.adm().map(r => ({ kind: 'pr', can: true, ...r }))
    ],
    close: (k, c) => {
      if (k === 'pid') { for (const p of dojoPlayers.values()) if (PF.pidOfWs(p.ws) === c) { if (p.seat >= 0) vacateSeat(p); for (const m of [DU, BR, EU, AS0, ER0, TR0, WW0, BX0, PA0, PR, OG]) try { m.admOut(p.ws); } catch (e) { console.error('admOut', e); } } return true; }
      if (k === 'dojo') { const r = rooms.get(c); if (!r) return false; for (const p of r.players) if (p.connected) sendJson(p.ws, { type: 'opponent_left', final: true, code: r.code }); closed(r.players.map(p => p.ws), r.game); destroyRoom(r, '運営がこの部屋を閉じました'); return true; }
      if (k === 'og' || k === 'pr') { const L = k === 'og' ? OG.admClose(c) : PR.admClose(c); if (!L) return false; closed(L, k); return true; }
      return k === 'du' ? DU.admClose(c) : k === 'br' ? BR.admClose(c) : k === 'eu' ? EU.admClose(c) : k === 'as' ? AS0.admClose(c) : k === 'er' ? ER0.admClose(c) : k === 'tr' ? TR0.admClose(c) : k === 'ww' ? WW0.admClose(c) : k === 'bx' ? BX0.admClose(c) : k === 'sk' ? SC0.admClose(c) : k === 'pa' ? PA0.admClose(c) : false;
    },
    mates: (w0: WebSocket) => { const me = dojoPlayers.get(w0); return me ? Array.from(dojoPlayers.values()).filter(p => p.room === me.room && p.ws.readyState === WebSocket.OPEN).map(p => p.ws) : []; },
    sys: () => ({ up: Math.round((Date.now() - T0) / 1000), ws: wss.clients.size, mem: Math.round(process.memoryUsage().rss / 1048576) })
  });
  /* 止めているゲームには、新しく入れない（運営は試すために入れる） */
  const gate = (ws: WebSocket, d: any): boolean => {
    const t = String(d.type); let id = '';
    if (/^du_(queue|room_make|room_join)$/.test(t)) id = 'duel'; else if (/^br_(quick|make|join)$/.test(t)) id = 'royale'; else if (/^eu_(make|join)$/.test(t)) id = 'europe'; else if (/^as_(make|join)$/.test(t)) id = 'asia'; else if (/^er_(make|join)$/.test(t)) id = 'euro2'; else if (/^cl_(make|join)$/.test(t)) id = 'chuo'; else if (/^ww_(make|join)$/.test(t)) id = 'ww2'; else if (/^bx_(make|join)$/.test(t)) id = 'boatrace'; else if (/^sc_(make|join)$/.test(t)) id = 'soccer'; else if (/^pa_(make|join)$/.test(t)) id = 'party';
    else if (t === 'pr_join') id = String(d.g || '').split('-')[0]; else if (/^og_/.test(t) && d.game) id = String(d.game);
    if (!id || !PF.isOff(id) || PF.isAdminWs(ws)) return false; sendJson(ws, { type: 'adm_off', game: id }); return true;
  };
  const xmasBoards = ['', ''];         // 2 boards
  const boardGameMap = new Map<string, { room: 'online' | 'xmas'; boardIndex: number }>();

  function findRoomByWs(ws: WebSocket): { room: Room; playerIndex: number; player: Player; opponent?: Player } | null {
    for (const room of rooms.values()) {
      const idx = room.players.findIndex((p) => p.ws === ws);
      if (idx !== -1) {
        return {
          room,
          playerIndex: idx,
          player: room.players[idx],
          opponent: room.players[1 - idx],
        };
      }
    }
    return null;
  }

  function findRoomByToken(code: string, token: string): { room: Room; player: Player; opponent?: Player } | null {
    const room = rooms.get(code);
    if (!room) return null;
    const idx = room.players.findIndex((p) => p.token === token);
    if (idx !== -1) {
      return {
        room,
        player: room.players[idx],
        opponent: room.players[1 - idx],
      };
    }
    return null;
  }

  function sendJson(ws: WebSocket, data: any) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(data));
      } catch (err) {
        console.error('sendJson error:', err);
      }
    }
  }

  function cleanupBoardGame(code: string) {
    const bg = boardGameMap.get(code);
    if (bg) {
      const boards = bg.room === 'online' ? hallBoards : xmasBoards;
      if (boards[bg.boardIndex] === code) {
        boards[bg.boardIndex] = '';
      }
      boardGameMap.delete(code);
      broadcastDojoState(bg.room);
    }
  }

  function destroyRoom(room: Room, spectateReason: string = '対局が終了しました') {
    if (room.timeoutTimer) {
      clearTimeout(room.timeoutTimer);
      room.timeoutTimer = undefined;
    }
    for (const spec of room.spectators) {
      sendJson(spec, { type: 'spectate_end', code: room.code, reason: spectateReason });
    }
    room.spectators = [];

    const bg = boardGameMap.get(room.code);
    if (bg) {
      const s0 = bg.boardIndex * 2;
      const s1 = s0 + 1;
      for (const dp of dojoPlayers.values()) {
        if (dp.room === bg.room && (dp.seat === s0 || dp.seat === s1)) {
          dp.seat = -1;
        }
      }
    }
    for (const ply of room.players) {
      for (const dp of dojoPlayers.values()) {
        if ((dp.token && dp.token === ply.token) || dp.ws === ply.ws) {
          if (dp.seat >= 0) dp.seat = -1;
        }
      }
    }

    cleanupBoardGame(room.code);
    rooms.delete(room.code);
  }

  /* 新しい対局を始める前に、その人が入っている古い部屋・待ち行列をすべて片づける
     （古い部屋が残ると、手が前の相手に届いて「勝手に動く」「別の対局と重なる」原因になる） */
  function detachFromRooms(ws: WebSocket | null, token: string | undefined, exceptCode?: string) {
    for (const r of Array.from(rooms.values())) {
      if (r.code === exceptCode) continue;
      const me = r.players.find((pl) => (ws && pl.ws === ws) || (token && pl.token === token));
      if (!me) continue;
      for (const other of r.players) {
        if (other !== me && other.connected) sendJson(other.ws, { type: 'opponent_left', final: true, code: r.code });
      }
      destroyRoom(r, '対局者が別の対局を始めました');
    }
    for (const [g, w] of Array.from(quickQueue.entries())) {
      if ((ws && w.ws === ws) || (token && w.token === token)) quickQueue.delete(g);
    }
  }
  function newRoomCode() {
    let code = Math.floor(1000 + Math.random() * 9000).toString();
    while (rooms.has(code)) code = Math.floor(1000 + Math.random() * 9000).toString();
    return code;
  }
  /* 手・投了・チャットはどの部屋あての物かを code で確かめる（無ければ従来どおり） */
  function findRoomFor(ws: WebSocket, code: any) {
    if (typeof code === 'string' && code) {
      const room = rooms.get(code);
      if (!room) return null;
      const idx = room.players.findIndex((p) => p.ws === ws);
      if (idx === -1) return null;
      return { room, playerIndex: idx, player: room.players[idx], opponent: room.players[1 - idx] };
    }
    return findRoomByWs(ws);
  }

  function adoptGhost(ws: WebSocket, token: string, cid: string): DojoPlayer | null {
    if (!token) return null;
    for (const [oldWs, p] of dojoPlayers.entries()) {
      /* 切れた接続か、同じページのつなぎ直し（前の接続が死んでいるのにサーバーがまだ気づいていない）なら引きつぐ */
      if (p.token === token && oldWs !== ws && (oldWs.readyState !== WebSocket.OPEN || (cid && p.cid === cid))) {
        dojoPlayers.delete(oldWs); p.cid = cid || p.cid; if (oldWs.readyState === WebSocket.OPEN) { taken.add(oldWs); try { oldWs.terminate(); } catch (e) {} }
        p.ws = ws;
        p.lastActive = Date.now();
        dojoPlayers.set(ws, p);
        return p;
      }
    }
    return null;
  }

  const taken = new WeakSet<WebSocket>();
  function vacateSeat(p: DojoPlayer) {
    if (p.seat < 0) return;
    const b = p.seat >> 1;
    const boards = p.room === 'online' ? hallBoards : xmasBoards;
    const code = boards[b];
    if (code) {
      const rm = rooms.get(code);
      if (rm) {
        for (const ply of rm.players) {
          if (ply.ws !== p.ws && ply.connected) {
            sendJson(ply.ws, { type: 'opponent_left', final: true, code: rm.code });
          }
        }
        destroyRoom(rm, '対局者が席を立ちました');
      } else {
        cleanupBoardGame(code);
      }
    }
    p.seat = -1;
  }

  const lastSig = new Map<string, { s: string; t: number }>();
  function broadcastDojoState(roomName: DojoRoomId, tick = false) {
    const allRoomPlayers = Array.from(dojoPlayers.values()).filter((p) => p.room === roomName);
    const openRecipients = allRoomPlayers.filter((p) => p.ws.readyState === WebSocket.OPEN);
    if (openRecipients.length === 0) return;

    const boards = roomName === 'online' ? hallBoards : roomName === 'xmas' ? xmasBoards : [];
    const payload = {
      type: 'dojo_state',
      room: roomName,
      players: allRoomPlayers.map((p) => ({
        id: p.id,
        n: PF.isAdminWs(p.ws) ? '運営' : p.n,
        look: p.look,
        rk: p.rk,
        x: p.x,
        z: p.z,
        ry: p.ry,
        seat: p.seat,
        say: p.say,
        pid: PF.pidOfWs(p.ws) || '',
        vt: p.vt && Date.now() - p.vt.t < 90000 ? { mode: p.vt.mode, atLeft: p.vt.atLeft, got: p.vt.got } : null,
      })),
      boards,
    };

    const s = JSON.stringify(payload), now = Date.now(), L = lastSig.get(roomName);
    if (tick) { if (L && L.s === s && now - L.t < 900) return; }   // 何も変わっていなければ 0.9 秒に 1 回だけ
    lastSig.set(roomName, { s, t: now });
    for (const p of openRecipients) {
      if (tick && ((p.busy && now - (p.busyAt || 0) < 2000) || p.ws.bufferedAmount > 200000)) continue;
      p.busyAt = now; try { p.ws.send(s); } catch (e) {}
    }
  }

  function getCurrentRankings() {
    const onlineTokens = new Set<string>();
    const onlineLocations = new Map<string, string>();
    for (const dp of dojoPlayers.values()) {
      onlineTokens.add(K(dp.token));
      const roomName = DOJO_ROOM_NAMES[dp.room];
      onlineLocations.set(K(dp.token), dp.seat >= 0 ? `${roomName}（対局席）` : roomName);
    }
    return getRankingsList(onlineTokens, onlineLocations);
  }

  /* ランキングは大きいので、2 秒に 1 回だけまとめて送る。つまっている人・遊んでいる最中の人には次の回に */
  let rankT: any = null, rankAt = 0, rankS = '';
  function rankText() { if (!rankS || Date.now() - rankAt > 1500) { rankS = JSON.stringify({ type: 'ranking_data', list: getCurrentRankings() }); rankAt = Date.now(); } return rankS; }
  function sendRanking(ws: WebSocket) { try { if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 400000) ws.send(rankText()); } catch (e) {} }
  function broadcastRanking() {
    if (rankT) return;
    rankT = setTimeout(() => { rankT = null; rankS = ''; try { for (const [ws, p] of dojoPlayers) if (!p.busy) sendRanking(ws); } catch (e) { console.error('ranking', e); } }, 2000);
    rankT.unref?.();
  }
  /* 人の出入りは次の 0.1 秒の見回りでまとめて知らせる（いっせいに入ると、人数×人数の通知でつまるため） */
  const pokeDojo = (r: DojoRoomId) => { lastSig.delete(r); };
  const okLook = (l: any) => { try { return l && typeof l === 'object' && JSON.stringify(l).length < 6000 ? l : null; } catch (e) { return null; } };
  /* 運営のキャラ（adm）は、本当に運営の人だけ */
  const lookOf = (ws: WebSocket, l: any) => { const o = okLook(l); if (!o) return o; const c = { ...o }; if (!PF.isAdminWs(ws)) delete c.adm; return c; };

  // 10Hz 定期同期 (道場のプレイヤー位置・姿勢・状態)
  const dojoTickInterval = setInterval(() => {
    for (const r of new Set<DojoRoomId>([...DOJO_ROOMS, ...[...dojoPlayers.values()].map(p => p.room)])) try { broadcastDojoState(r, true); } catch (e) { console.error('dojo tick', e); }
  }, 100);
  /* 心拍：返事のない（電波が切れた・画面が閉じた）接続を 25 秒で片づける。放っておくと席がふさがったままになる */
  const beat = setInterval(() => { for (const c of wss.clients as Set<any>) { if (c.readyState !== WebSocket.OPEN) continue; if ((c.miss = (c.miss || 0) + 1) > 3) { try { c.terminate(); } catch (e) {} continue; } try { c.ping(); } catch (e) {} } }, 8000);

  wss.on('close', () => {
    clearInterval(dojoTickInterval); clearInterval(beat); clearTimeout(rankT); flushRankings();
    KB.stop();
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    ws.on('error', e => console.error('ws error', (e as any)?.message));   // 受け手がないとサーバー全体が止まる
    ws.on('pong', () => { (ws as any).miss = 0; });
    ws.on('message', (message: string) => {
      (ws as any).miss = 0;
      /* 送りすぎの歯止め：ふつうの対戦は多くても 1 秒 100 通ほど。1 秒 400 通をこえた分は捨てて、続くようなら切る */
      const lim = ws as any, sec = Date.now() / 1000 | 0; if (lim.ls !== sec) { lim.ls = sec; lim.ln = 0; } if (++lim.ln > 400) { if ((lim.lx = (lim.lx || 0) + 1) > 4000) { try { ws.terminate(); } catch (e) {} } return; }
      try {
        const d = JSON.parse(message.toString());

        if (d.type === 'ping') {
          sendJson(ws, { type: 'pong' });
          return;
        }
        if (d.type === 'dojo_busy') { const p = dojoPlayers.get(ws); if (p) { const was = p.busy; p.busy = !!d.on; if (was && !p.busy) sendRanking(ws); } return; }   // ゲーム中：道場の様子は 2 秒に 1 回でよい

        /* ================== 全ゲーム共通のオンライン対戦 ================== */
        /* 予約した名前（麻清）は運営だけ。利用停止の人は何もできない */
        if (d && typeof d.name === 'string' && !/^pf_(hello|update)$/.test(String(d.type)) && isReservedName(d.name) && !PF.isAdminWs(ws)) d.name = 'ゲスト';   /* pf_ はプロフィール側で見て、本人に知らせる */
        if (PF.isBannedWs(ws) && !/^pf_/.test(String(d.type))) return;
        if (PF.maint() && !PF.isAdminWs(ws) && !/^pf_/.test(String(d.type))) return;   // 館内整備中：運営だけが動ける
        if (gate(ws, d)) return;
        if (OG.handle(ws, d)) return;
        if (PF.handle(ws, d)) { if (d.type === 'pf_hello' && typeof d.token === 'string') { const pid = PF.pidOfToken(d.token); if (pid) mergePlayer(d.token, pid); } return; }

        /* ================== 3D道場マルチプレイヤー ================== */
        if (d.type === 'dojo_join') {
          let p = dojoPlayers.get(ws);
          if (!p && d.token) {
            p = adoptGhost(ws, d.token, String(d.cid || '').slice(0, 24)) || undefined;
          }

          if (p) {
            if (!isNoName(d.name)) p.n = String(d.name).slice(0, 10);
            if (okLook(d.look)) p.look = lookOf(ws, d.look);
            if (d.rk != null) p.rk = String(d.rk).slice(0, 32);
            p.lastActive = Date.now();
            registerOrUpdatePlayer(K(p.token), PF.isAdminWs(ws) ? '運営' : p.n, p.rk, p.look);
            sendJson(ws, { type: 'dojo_welcome', id: p.id }); resumeAll(ws);
            sendRanking(ws);
            p.busyAt = 0; pokeDojo(p.room);
            broadcastRanking();
            return;
          }

          const id = 'd_' + Math.random().toString(36).slice(2, 9);
          const newP: DojoPlayer = {
            id,
            ws,
            token: d.token || Math.random().toString(36), cid: String(d.cid || '').slice(0, 24), key: '',
            n: String(isNoName(d.name) ? 'ゲスト' : d.name).slice(0, 10),
            look: lookOf(ws, d.look),
            rk: String(d.rk || '').slice(0, 32),
            room: toDojoRoom(d.room),
            x: typeof d.x === 'number' ? d.x : 0,
            z: typeof d.z === 'number' ? d.z : 7.5,
            ry: typeof d.ry === 'number' ? d.ry : Math.PI,
            seat: -1,
            say: '',
            lastActive: Date.now(),
          };
          registerOrUpdatePlayer(K(newP.token), PF.isAdminWs(ws) ? '運営' : newP.n, newP.rk, newP.look);
          newP.key = [...dojoPlayers.values()].some(q => q.token === newP.token) ? newP.token + '/' + newP.cid : newP.token;
          dojoPlayers.set(ws, newP);
          sendJson(ws, { type: 'dojo_welcome', id }); resumeAll(ws);
          sendRanking(ws);
          pokeDojo(newP.room);
          broadcastRanking();
          return;
        }

        /* コイン・チェスの成績（ロビーのランキング用）。送りすぎは間引く */
        if (d.type === 'report_stats') {
          if (typeof d.token !== 'string' || !d.token || d.token.length > 80) return;
          const now = Date.now();
          const last = statsLastAt.get(d.token) || 0;
          if (now - last < 2000) return;
          statsLastAt.set(d.token, now);
          const chess = d.chess && typeof d.chess === 'object' ? d.chess : {};
          const og = d.og && typeof d.og === 'object' ? d.og : {};
          updatePlayerStats(K(d.token), PF.isAdminWs(ws) ? '運営' : typeof d.name === 'string' ? d.name : '', { coins: d.coins, chessPts: chess.pts, chessWins: chess.wins, chessRank: chess.rank, ogWins: og.wins, ogPlays: og.plays, lv: og.lv, icon: og.icon, pid: PF.pidOfWs(ws), sv: d.sv });
          if (now - lastStatsBroadcast > 3000) { lastStatsBroadcast = now; broadcastRanking(); }
          return;
        }

        if (d.type === 'get_ranking') {
          sendRanking(ws);
          return;
        }

        if (d.type === 'dojo_move') {
          const p = dojoPlayers.get(ws);
          if (p) {
            if (Number.isFinite(d.x)) p.x = d.x;
            if (Number.isFinite(d.z)) p.z = d.z;
            if (Number.isFinite(d.ry)) p.ry = d.ry;
            p.lastActive = Date.now();
          }
          return;
        }

        if (d.type === 'dojo_room') {
          const p = dojoPlayers.get(ws);
          if (p) {
            const oldRoom = p.room;
            if (p.seat >= 0) vacateSeat(p);
            p.room = toDojoRoom(d.room);
            if (typeof d.x === 'number') p.x = d.x;
            if (typeof d.z === 'number') p.z = d.z;
            if (typeof d.ry === 'number') p.ry = d.ry;
            broadcastDojoState(oldRoom);
            broadcastDojoState(p.room);
          }
          return;
        }

        if (d.type === 'dojo_sit') {
          const p = dojoPlayers.get(ws);
          if (!p) {
            sendJson(ws, { type: 'dojo_need_join' });
            return;
          }
          const seat = Number(d.seat);
          const maxSeats = p.room === 'online' ? 8 : p.room === 'xmas' ? 4 : 0;
          if (seat < 0 || seat >= maxSeats) return;

          // 席が既に占有されているか確認
          let occupied = false;
          for (const other of dojoPlayers.values()) {
            if (other.room === p.room && other.seat === seat && other !== p) {
              occupied = true;
              break;
            }
          }
          if (occupied) {
            sendJson(ws, { type: 'dojo_notice', message: 'その席には既に別の対局者が座っています' });
            return;
          }

          if (p.seat >= 0 && p.seat !== seat) {
            vacateSeat(p);
          }

          p.seat = seat;
          const b = seat >> 1;
          const boards = p.room === 'online' ? hallBoards : xmasBoards;

          // 対局相手（向かいの席）がいるか判定
          const oppSeat = (seat % 2 === 0) ? seat + 1 : seat - 1;
          let oppPlayer: DojoPlayer | null = null;
          for (const other of dojoPlayers.values()) {
            if (other.room === p.room && other.seat === oppSeat && other !== p) {
              oppPlayer = other;
              break;
            }
          }

          // 向かいに人がいて、まだ対局が始まっていなければ自動で対局開始！
          if (oppPlayer && !boards[b]) {
            detachFromRooms(p.ws, p.token);
            detachFromRooms(oppPlayer.ws, oppPlayer.token);
            const code = newRoomCode();
            boards[b] = code;

            const p0 = (seat % 2 === 0) ? p : oppPlayer; // 偶数席が先手
            const p1 = (seat % 2 === 0) ? oppPlayer : p; // 奇数席が後手

            const room: Room = {
              code,
              game: 'shogi',
              players: [
                { ws: p0.ws, token: p0.token, side: 0, connected: true },
                { ws: p1.ws, token: p1.token, side: 1, connected: true },
              ],
              moves: [],
              sides: [],
              names: [p0.n, p1.n],
              profiles: [{ n: p0.n, r: p0.rk }, { n: p1.n, r: p1.rk }],
              spectators: [],
            };
            rooms.set(code, room);
            boardGameMap.set(code, {
              room: p.room as 'online' | 'xmas',
              boardIndex: b,
            });

            // game_start を送る前に broadcastDojoState を呼ぶ
            broadcastDojoState(p.room);

            sendJson(p0.ws, {
              type: 'game_start',
              code,
              game: 'shogi',
              side: 0,
              opponentName: p1.n,
            });
            sendJson(p1.ws, {
              type: 'game_start',
              code,
              game: 'shogi',
              side: 1,
              opponentName: p0.n,
            });
          } else {
            broadcastDojoState(p.room);
          }
          return;
        }

        if (d.type === 'dojo_stand') {
          const p = dojoPlayers.get(ws);
          if (p && p.seat >= 0) {
            vacateSeat(p);
            broadcastDojoState(p.room);
          }
          return;
        }

        if (d.type === 'dojo_say') {
          const p = dojoPlayers.get(ws);
          if (p && PF.noteSay(ws, String(d.text || ''))) {
            p.say = String(d.text || '').slice(0, 30);
            if (p.sayTimer) clearTimeout(p.sayTimer);
            p.sayTimer = setTimeout(() => {
              p.say = '';
              broadcastDojoState(p.room);
            }, 5000);
            broadcastDojoState(p.room);
          }
          return;
        }

        /* VEGAS TIGER：打っている台の様子を同じ階の人へ（後ろから見る用）。中身は数と短い文字だけに絞る */
        if (d.type === 'dojo_vt') {
          const p = dojoPlayers.get(ws);
          if (!p) return;
          const now = Date.now();
          if (p.vtAt && now - p.vtAt < 250) return;
          p.vtAt = now;
          const g = d.g && typeof d.g === 'object' ? d.g : {};
          const num = (v: any, lo: number, hi: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : 0);
          const str = (v: any, n: number) => String(v ?? '').replace(/[^A-Za-z0-9_:+\-]/g, '').slice(0, n);
          const safe = {
            k: str(g.k, 12), bf: str(g.bf, 8), hg: num(g.hg, 0, 99999), mode: str(g.mode, 8), role: str(g.role, 10), navi: num(g.navi, -1, 5),
            ev: Array.isArray(g.ev) ? g.ev.slice(0, 8).map((e: any) => str(e, 24)) : [],
            lv: str(g.lv, 8), cut: str(g.cut, 8), step: num(g.step, 0, 5), stops: Array.isArray(g.stops) ? g.stops.slice(0, 3).map((v: any) => num(v, 0, 20)) : [],
            order: Array.isArray(g.order) ? g.order.slice(0, 3).map((v: any) => num(v, 0, 2)) : [],
            atLeft: num(g.atLeft, 0, 99999), got: num(g.got, -99999, 999999), czLeft: num(g.czLeft, 0, 99), bonusLeft: num(g.bonusLeft, 0, 99), tz: num(g.tz, 0, 99), since: num(g.since, 0, 99999)
          };
          p.vt = { t: now, mode: safe.mode, atLeft: safe.atLeft, got: safe.got };
          for (const q of dojoPlayers.values()) if (q !== p && q.room === p.room && q.ws.readyState === WebSocket.OPEN) sendJson(q.ws, { type: 'dojo_vt', id: p.id, n: PF.isAdminWs(p.ws) ? '運営' : p.n, g: safe });
          return;
        }
        /* ビル中へのお知らせ（大当たり）。文はサーバーで作る。30 秒に 1 回まで、書き込み停止中の人は出さない */
        if (d.type === 'dojo_ann') {
          const p = dojoPlayers.get(ws);
          if (!p || PF.isMutedWs(ws)) return;
          const now = Date.now();
          if (p.annAt && now - p.annAt < 30000) return;
          /* jackpot・god（VEGAS TIGER のプレミア）・super（LUCKY STAR の SUPER BIG）は枚数なし、rush・lsrush は 1000 枚以上 */
          const kind = ['jackpot', 'god', 'super', 'lsrush'].includes(d.kind) ? d.kind : 'rush';
          const v = Number(d.v), noV = kind === 'jackpot' || kind === 'god' || kind === 'super';
          if (!Number.isFinite(v) || v < (noV ? 0 : 1000) || v > 9999999) return;
          p.annAt = now;
          const floor = p.room === 'slots' ? '4F' : '';
          const msg = { type: 'dojo_ann', n: PF.isAdminWs(p.ws) ? '運営' : p.n, kind, v: Math.round(v), floor };
          for (const q of dojoPlayers.values()) if (q.ws.readyState === WebSocket.OPEN) sendJson(q.ws, msg);
          return;
        }

        if (d.type === 'gc_say') { TK.handle(ws, d); return; }
        if (typeof d.type === 'string' && d.type.startsWith('du_')) { DU.handle(ws, d); return; }
        if (typeof d.type === 'string' && d.type.startsWith('br_')) { BR.handle(ws, d); return; }
        if (typeof d.type === 'string' && d.type.startsWith('eu_')) { EU.handle(ws, d); return; }
        if (typeof d.type === 'string' && d.type.startsWith('as_')) { AS.handle(ws, d); return; }
        if (typeof d.type === 'string' && d.type.startsWith('er_')) { ER.handle(ws, d); return; }
        if (typeof d.type === 'string' && d.type.startsWith('cl_')) { TR0.handle(ws, { ...d, type: 'eu_' + d.type.slice(3) }); return; }
        if (typeof d.type === 'string' && d.type.startsWith('ww_')) { WW0.handle(ws, { ...d, type: 'eu_' + d.type.slice(3) }); return; }
        if (typeof d.type === 'string' && d.type.startsWith('pa_')) { PA0.handle(ws, { ...d, type: 'eu_' + d.type.slice(3) }); return; }
        if (typeof d.type === 'string' && d.type.startsWith('sc_')) { SC0.handle(ws, { ...d, type: 'eu_' + d.type.slice(3) }); return; }
        if (typeof d.type === 'string' && d.type.startsWith('bx_')) { BX0.handle(ws, { ...d, type: 'eu_' + d.type.slice(3) }); return; }
        if (typeof d.type === 'string' && d.type.startsWith('pr_')) { PR.handle(ws, d); return; }
        if (typeof d.type === 'string' && d.type.startsWith('bt_')) { const p = dojoPlayers.get(ws); BT.handle(ws, d, p ? { n: PF.isAdminWs(p.ws) ? '運営' : p.n } : null); return; }
        if (typeof d.type === 'string' && d.type.startsWith('kb_')) {
          const p = dojoPlayers.get(ws);
          KB.handle(ws, d, p ? { n: PF.isAdminWs(p.ws) ? '運営' : p.n } : null);
          return;
        }

        if (d.type === 'get_online_players') {
          const list = Array.from(dojoPlayers.values()).map((p) => {
            const isPlaying = Array.from(rooms.values()).some((r) => r.players.some((ply) => ply.ws === p.ws));
            let status = '道場を散策中';
            if (isPlaying) {
              status = '対局中';
            } else if (p.seat >= 0) {
              status = '対戦席で待機中';
            }
            const roomName = DOJO_ROOM_NAMES[p.room];
            return {
              id: p.id,
              name: p.n,
              rank: p.rk,
              room: roomName,
              seat: p.seat,
              status,
            };
          });
          sendJson(ws, {
            type: 'online_players',
            count: Math.max(list.length, wss.clients.size),
            players: list,
          });
          return;
        }

        /* ================== 通常ルーム作成・参加・マッチング ================== */
        if (d.type === 'create_room' || d.type === 'join_room') { for (const [g, w] of quickQueue.entries()) if (w.ws === ws) quickQueue.delete(g); }
        if (d.type === 'create_room') {
          // 同じ ws が作った古い待機部屋（players が1人）を先に削除
          for (const r of Array.from(rooms.values())) {
            if (r.players.length === 1 && r.players[0].ws === ws) {
              destroyRoom(r, '新しい部屋を作成したためキャンセルされました');
            }
          }

          const game = d.game || 'shogi';
          detachFromRooms(ws, d.token);
          let code = typeof d.code === 'string' && /^\d{4}$/.test(d.code) && !rooms.has(d.code) ? d.code : newRoomCode();

          const dojoP = dojoPlayers.get(ws);
          const creatorName = dojoP?.n || '先手';

          const room: Room = {
            code,
            game,
            players: [
              {
                ws,
                token: d.token || Math.random().toString(36),
                side: 0,
                connected: true,
              },
            ],
            moves: [],
            sides: [],
            names: [creatorName, '後手'],
            profiles: [dojoP ? { n: dojoP.n, r: dojoP.rk } : null, null],
            spectators: [],
          };
          rooms.set(code, room);
          sendJson(ws, { type: 'room_created', code, game });
          return;
        }

        if (d.type === 'join_room') {
          const code = (d.code || '').trim();
          const room = rooms.get(code);
          if (!room || room.players.length >= 2) {
            sendJson(ws, { type: 'error', message: '部屋が見つからないか、既に対戦中です' });
            return;
          }
          if (room.players.some((p) => p.ws === ws)) {
            sendJson(ws, { type: 'error', message: '自分が作成した部屋には参加できません' });
            return;
          }

          detachFromRooms(ws, d.token, code);
          const dojoP = dojoPlayers.get(ws);
          const joinerName = dojoP?.n || '後手';

          const player1: Player = {
            ws,
            token: d.token || Math.random().toString(36),
            side: 1,
            connected: true,
          };
          room.players.push(player1);
          room.names[1] = joinerName;
          if (dojoP) room.profiles[1] = { n: dojoP.n, r: dojoP.rk };

          const player0 = room.players[0];
          sendJson(player0.ws, {
            type: 'game_start',
            code,
            game: room.game,
            side: 0,
            opponentName: room.names[1] || '対戦相手',
          });
          sendJson(player1.ws, {
            type: 'game_start',
            code,
            game: room.game,
            side: 1,
            opponentName: room.names[0] || '対戦相手',
          });
          return;
        }

        if (d.type === 'quick_match') {
          const game: 'chess' | 'shogi' = d.game === 'chess' ? 'chess' : 'shogi';
          const dojoP = dojoPlayers.get(ws);
          /* 前に別のゲームで待っていたら、そちらの待ちはやめる（遊んでいない対局に呼ばれないように） */
          for (const [g, w] of quickQueue.entries()) if (w.ws === ws && g !== game) quickQueue.delete(g);
          const waiting = quickQueue.get(game);
          /* 待っている人がもう閉じていたら消す。同じ人（同じ端末の合言葉・同じ名前）どうしでは組まない */
          if (waiting && waiting.ws.readyState !== WebSocket.OPEN) quickQueue.delete(game);
          const self = waiting && (waiting.ws === ws || (d.token && waiting.token === d.token) || (dojoP && waiting.name && waiting.name === dojoP.n));

          if (waiting && !self && waiting.ws.readyState === WebSocket.OPEN) {
            quickQueue.delete(game);
            detachFromRooms(waiting.ws, waiting.token);
            detachFromRooms(ws, d.token);
            const code = newRoomCode();
            const wName = waiting.name || '先手';
            const cName = dojoP?.n || '後手';

            const room: Room = {
              code,
              game,
              players: [
                { ws: waiting.ws, token: waiting.token, side: 0, connected: true },
                { ws, token: d.token || Math.random().toString(36), side: 1, connected: true },
              ],
              moves: [],
              sides: [],
              names: [wName, cName],
              profiles: [
                waiting.name ? { n: waiting.name, r: waiting.rank || '' } : null,
                dojoP ? { n: dojoP.n, r: dojoP.rk || '' } : null,
              ],
              spectators: [],
            };
            rooms.set(code, room);

            sendJson(waiting.ws, {
              type: 'game_start',
              code,
              game,
              side: 0,
              opponentName: cName,
            });
            sendJson(ws, {
              type: 'game_start',
              code,
              game,
              side: 1,
              opponentName: wName,
            });
          } else {
            detachFromRooms(ws, d.token);
            quickQueue.set(game, {
              ws,
              token: d.token || Math.random().toString(36),
              name: dojoP?.n,
              rank: dojoP?.rk,
            });
            sendJson(ws, { type: 'waiting_for_match' });
          }
          return;
        }

        if (d.type === 'rejoin') {
          if (d.token) {
            adoptGhost(ws, d.token, String(d.cid || '').slice(0, 24));
          }
          const found = findRoomByToken(d.code, d.token);
          if (found) {
            found.player.ws = ws;
            found.player.connected = true;

            // 全員が復帰したら猶予タイマーをクリア
            if (found.room.players.every((p) => p.connected)) {
              if (found.room.timeoutTimer) {
                clearTimeout(found.room.timeoutTimer);
                found.room.timeoutTimer = undefined;
              }
            }

            // サーバー側で相手側の手だけを抽出し、クライアントが送る oppSeen 番目以降を opponent_move として再送
            const oppSide = 1 - found.player.side;
            const oppMoves: any[] = [];
            for (let i = 0; i < found.room.moves.length; i++) {
              if (found.room.sides[i] === oppSide) {
                oppMoves.push({ m: found.room.moves[i], ply: i + 1 });
              }
            }
            const oppSeen = typeof d.oppSeen === 'number' ? d.oppSeen : 0;
            for (let i = oppSeen; i < oppMoves.length; i++) {
              sendJson(ws, {
                type: 'opponent_move',
                m: oppMoves[i].m,
                ply: oppMoves[i].ply,
                game: found.room.game,
                code: found.room.code,
              });
            }

            sendJson(ws, { type: 'rejoined' });
            if (found.opponent?.ws && found.opponent.connected) {
              sendJson(found.opponent.ws, { type: 'opponent_back' });
            }
          } else {
            sendJson(ws, { type: 'rejoin_failed' });
          }
          return;
        }

        if (d.type === 'spectate_list') {
          const game = d.game || 'shogi';
          const activeRooms: any[] = [];
          for (const room of rooms.values()) {
            if (room.game === game && room.players.length === 2) {
              activeRooms.push({
                code: room.code,
                game: room.game,
                moves: room.moves.length,
                names: room.names,
                profiles: room.profiles,
              });
            }
          }
          sendJson(ws, { type: 'spectate_rooms', rooms: activeRooms });
          return;
        }

        if (d.type === 'spectate') {
          const code = (d.code || '').trim();
          const room = rooms.get(code);
          if (!room) {
            sendJson(ws, { type: 'error', message: '指定された対局が見つかりませんでした' });
            return;
          }

          if (!room.spectators.includes(ws)) {
            room.spectators.push(ws);
          }

          sendJson(ws, {
            type: 'spectate_start',
            code: room.code,
            game: room.game,
            moves: room.moves,
            names: room.names,
            profiles: room.profiles,
          });
          return;
        }

        if (d.type === 'spectate_leave') {
          for (const room of rooms.values()) {
            const idx = room.spectators.indexOf(ws);
            if (idx !== -1) {
              room.spectators.splice(idx, 1);
            }
          }
          return;
        }

        const context = findRoomFor(ws, d.code);
        if (!context) {
          // If leaving queue without an active room
          if (d.type === 'leave_room') {
            for (const [game, waiting] of quickQueue.entries()) {
              if (waiting.ws === ws) {
                quickQueue.delete(game);
              }
            }
          }
          return;
        }

        if (d.type === 'move') {
          if (context.room.players.length < 2) return;
          if (d.meta && typeof d.meta.ply === 'number' && d.meta.ply <= context.room.moves.length) {
            return;
          }
          /* 将棋は必ず交互：自分の番でない手（二重送信・古い画面からの手）は捨てる */
          if (context.room.game === 'shogi' && context.room.moves.length % 2 !== context.player.side) {
            sendJson(ws, { type: 'move_rejected', code: context.room.code, ply: context.room.moves.length });
            return;
          }
          context.room.moves.push(d.m);
          context.room.sides.push(context.player.side);
          if (context.opponent?.ws) {
            sendJson(context.opponent.ws, {
              type: 'opponent_move',
              m: d.m,
              meta: d.meta,
              game: context.room.game,
              code: context.room.code,
              ply: context.room.moves.length,
            });
          }
          for (const spec of context.room.spectators) {
            sendJson(spec, {
              type: 'spectate_move',
              code: context.room.code,
              m: d.m,
            });
          }
          return;
        }

        if (d.type === 'resign') {
          if (context.opponent) {
            recordMatchResult(K(context.opponent.token), K(context.player.token));
            broadcastRanking();
          }
          if (context.opponent?.ws) {
            sendJson(context.opponent.ws, { type: 'opponent_resign', code: context.room.code });
          }
          destroyRoom(context.room, '対局が終了しました（投了）');
          return;
        }

        if (d.type === 'chat') {
          if (typeof d.text === 'string' && d.text.startsWith('@@pf:')) {
            try {
              const pf = JSON.parse(d.text.slice(5));
              if (pf && pf.n) {
                context.room.profiles[context.playerIndex] = pf;
                context.room.names[context.playerIndex] = pf.n;
              }
            } catch (err) {
              // ignore parse errors
            }
          }

          if (context.opponent?.ws) {
            sendJson(context.opponent.ws, { type: 'chat', text: d.text, code: context.room.code });
          }
          return;
        }

        if (d.type === 'leave_room') {
          if (context.opponent?.ws) {
            sendJson(context.opponent.ws, { type: 'opponent_left', final: true, code: context.room.code });
          }
          destroyRoom(context.room, '対局が終了しました');
          return;
        }
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    });

    ws.on('close', () => {
      for (const f of [DU, BR, EU, AS, ER, TR0, WW0, BX0, PA0, PR, OG, PF]) try { f.onClose(ws); } catch (e) { console.error('onClose', e); }
      // 1. Remove from quickQueue
      for (const [game, waiting] of quickQueue.entries()) {
        if (waiting.ws === ws) {
          quickQueue.delete(game);
        }
      }

      // 2. Remove from spectators
      for (const room of rooms.values()) {
        const idx = room.spectators.indexOf(ws);
        if (idx !== -1) {
          room.spectators.splice(idx, 1);
        }
      }

      // 3. Check active room as player
      const context = findRoomByWs(ws);
      const isInActiveGame = !!(context && context.room.players.length === 2);

      // 4. Remove from dojo (unless in active match, in which case keep as ghost)
      const dojoP = dojoPlayers.get(ws);
      if (dojoP) {
        if (dojoP.sayTimer) clearTimeout(dojoP.sayTimer);
        if (!isInActiveGame) {
          if (dojoP.seat >= 0) {
            vacateSeat(dojoP);
          }
          const roomName = dojoP.room;
          dojoPlayers.delete(ws);
          pokeDojo(roomName);
          broadcastRanking();
        }
      }

      // 5. Handle room lifecycle
      if (context) {
        const { room, player, opponent } = context;
        if (room.players.length === 2) {
          player.connected = false;
          if (opponent?.ws && opponent.connected) {
            sendJson(opponent.ws, { type: 'opponent_disconnected', code: room.code });
          }
          if (room.timeoutTimer) clearTimeout(room.timeoutTimer);
          room.timeoutTimer = setTimeout(() => {
            room.timeoutTimer = undefined;
            if (opponent?.ws && opponent.connected) {
              sendJson(opponent.ws, { type: 'opponent_left', final: true, code: room.code });
            }
            destroyRoom(room, '対局相手の再接続制限時間を超過しました');
            broadcastRanking();
          }, 90000);
        } else {
          // 相手待ちだけの部屋（players が1人）は即削除
          destroyRoom(room, '部屋の作成者が切断しました');
        }
      }
    });
  });
}
