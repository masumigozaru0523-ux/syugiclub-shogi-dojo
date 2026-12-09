import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import {
  registerOrUpdatePlayer,
  recordMatchResult,
  getRankingsList,
} from './rankingStore';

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
  n: string;
  look: any;
  rk: string;
  room: 'hall' | 'study' | 'xmas';
  x: number;
  z: number;
  ry: number;
  seat: number; // -1 for not seated, or 0..7
  say: string;
  sayTimer?: NodeJS.Timeout;
  lastActive: number;
}

export function setupGameWebSocket(wss: WebSocketServer) {
  const rooms = new Map<string, Room>();
  const quickQueue = new Map<string, { ws: WebSocket; token: string; name?: string; rank?: string }>();

  // 3D道場マルチプレイヤー状態
  const dojoPlayers = new Map<WebSocket, DojoPlayer>();
  const hallBoards = ['', '', '', '']; // 4 boards
  const xmasBoards = ['', ''];         // 2 boards
  const boardGameMap = new Map<string, { room: 'hall' | 'xmas'; boardIndex: number }>();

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
      const boards = bg.room === 'hall' ? hallBoards : xmasBoards;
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

  function adoptGhost(ws: WebSocket, token: string): DojoPlayer | null {
    if (!token) return null;
    for (const [oldWs, p] of dojoPlayers.entries()) {
      if (p.token === token && oldWs.readyState !== WebSocket.OPEN) {
        dojoPlayers.delete(oldWs);
        p.ws = ws;
        p.lastActive = Date.now();
        dojoPlayers.set(ws, p);
        return p;
      }
    }
    return null;
  }

  function vacateSeat(p: DojoPlayer) {
    if (p.seat < 0) return;
    const b = p.seat >> 1;
    const boards = p.room === 'hall' ? hallBoards : xmasBoards;
    const code = boards[b];
    if (code) {
      const rm = rooms.get(code);
      if (rm) {
        for (const ply of rm.players) {
          if (ply.ws !== p.ws && ply.connected) {
            sendJson(ply.ws, { type: 'opponent_left', final: true });
          }
        }
        destroyRoom(rm, '対局者が席を立ちました');
      } else {
        cleanupBoardGame(code);
      }
    }
    p.seat = -1;
  }

  function broadcastDojoState(roomName: 'hall' | 'study' | 'xmas') {
    const allRoomPlayers = Array.from(dojoPlayers.values()).filter((p) => p.room === roomName);
    const openRecipients = allRoomPlayers.filter((p) => p.ws.readyState === WebSocket.OPEN);
    if (openRecipients.length === 0) return;

    const boards = roomName === 'hall' ? hallBoards : roomName === 'xmas' ? xmasBoards : [];
    const payload = {
      type: 'dojo_state',
      room: roomName,
      players: allRoomPlayers.map((p) => ({
        id: p.id,
        n: p.n,
        look: p.look,
        rk: p.rk,
        x: p.x,
        z: p.z,
        ry: p.ry,
        seat: p.seat,
        say: p.say,
      })),
      boards,
    };

    for (const p of openRecipients) {
      sendJson(p.ws, payload);
    }
  }

  function getCurrentRankings() {
    const onlineTokens = new Set<string>();
    const onlineLocations = new Map<string, string>();
    for (const dp of dojoPlayers.values()) {
      onlineTokens.add(dp.token);
      const roomName = dp.room === 'hall' ? '大広間' : dp.room === 'study' ? '稽古の間' : 'クリスマスの間';
      onlineLocations.set(dp.token, dp.seat >= 0 ? `${roomName}（対局席）` : roomName);
    }
    return getRankingsList(onlineTokens, onlineLocations);
  }

  function broadcastRanking() {
    const list = getCurrentRankings();
    const payload = { type: 'ranking_data', list };
    for (const ws of dojoPlayers.keys()) {
      sendJson(ws, payload);
    }
  }

  // 10Hz 定期同期 (道場のプレイヤー位置・姿勢・状態)
  const dojoTickInterval = setInterval(() => {
    ['hall', 'study', 'xmas'].forEach((r) => {
      broadcastDojoState(r as 'hall' | 'study' | 'xmas');
    });
  }, 100);

  wss.on('close', () => {
    clearInterval(dojoTickInterval);
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    ws.on('message', (message: string) => {
      try {
        const d = JSON.parse(message.toString());

        if (d.type === 'ping') {
          sendJson(ws, { type: 'pong' });
          return;
        }

        /* ================== 3D道場マルチプレイヤー ================== */
        if (d.type === 'dojo_join') {
          let p = dojoPlayers.get(ws);
          if (!p && d.token) {
            p = adoptGhost(ws, d.token) || undefined;
          }

          if (p) {
            if (d.name) p.n = String(d.name).slice(0, 10);
            if (d.look) p.look = d.look;
            if (d.rk != null) p.rk = String(d.rk);
            p.lastActive = Date.now();
            registerOrUpdatePlayer(p.token, p.n, p.rk, p.look);
            sendJson(ws, { type: 'dojo_welcome', id: p.id });
            sendJson(ws, { type: 'ranking_data', list: getCurrentRankings() });
            broadcastDojoState(p.room);
            broadcastRanking();
            return;
          }

          const id = 'd_' + Math.random().toString(36).slice(2, 9);
          const newP: DojoPlayer = {
            id,
            ws,
            token: d.token || Math.random().toString(36),
            n: (d.name || '名無し').slice(0, 10),
            look: d.look || null,
            rk: d.rk || '',
            room: (d.room === 'study' || d.room === 'xmas') ? d.room : 'hall',
            x: typeof d.x === 'number' ? d.x : 0,
            z: typeof d.z === 'number' ? d.z : 7.5,
            ry: typeof d.ry === 'number' ? d.ry : Math.PI,
            seat: -1,
            say: '',
            lastActive: Date.now(),
          };
          registerOrUpdatePlayer(newP.token, newP.n, newP.rk, newP.look);
          dojoPlayers.set(ws, newP);
          sendJson(ws, { type: 'dojo_welcome', id });
          sendJson(ws, { type: 'ranking_data', list: getCurrentRankings() });
          broadcastDojoState(newP.room);
          broadcastRanking();
          return;
        }

        if (d.type === 'get_ranking') {
          sendJson(ws, { type: 'ranking_data', list: getCurrentRankings() });
          return;
        }

        if (d.type === 'report_result') {
          if (d.winnerToken) {
            recordMatchResult(d.winnerToken, d.loserToken);
            broadcastRanking();
          }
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
            p.room = (d.room === 'study' || d.room === 'xmas') ? d.room : 'hall';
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
          const maxSeats = p.room === 'hall' ? 8 : p.room === 'xmas' ? 4 : 0;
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
          const boards = p.room === 'hall' ? hallBoards : xmasBoards;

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
            let code = Math.floor(1000 + Math.random() * 9000).toString();
            while (rooms.has(code)) {
              code = Math.floor(1000 + Math.random() * 9000).toString();
            }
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
              room: p.room as 'hall' | 'xmas',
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
          if (p) {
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

        if (d.type === 'get_online_players') {
          const list = Array.from(dojoPlayers.values()).map((p) => {
            const isPlaying = Array.from(rooms.values()).some((r) => r.players.some((ply) => ply.ws === p.ws));
            let status = '道場を散策中';
            if (isPlaying) {
              status = '対局中';
            } else if (p.seat >= 0) {
              status = '対戦席で待機中';
            }
            const roomName = p.room === 'hall' ? '大広間' : p.room === 'study' ? '稽古の間' : 'クリスマスの間';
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
        if (d.type === 'create_room') {
          // 同じ ws が作った古い待機部屋（players が1人）を先に削除
          for (const r of Array.from(rooms.values())) {
            if (r.players.length === 1 && r.players[0].ws === ws) {
              destroyRoom(r, '新しい部屋を作成したためキャンセルされました');
            }
          }

          const game = d.game || 'shogi';
          let code = d.code || Math.floor(1000 + Math.random() * 9000).toString();
          while (rooms.has(code)) {
            code = Math.floor(1000 + Math.random() * 9000).toString();
          }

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
          const game = d.game || 'shogi';
          const dojoP = dojoPlayers.get(ws);
          const waiting = quickQueue.get(game);

          if (waiting && waiting.ws !== ws && waiting.ws.readyState === WebSocket.OPEN) {
            quickQueue.delete(game);
            const code = Math.floor(1000 + Math.random() * 9000).toString();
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
            adoptGhost(ws, d.token);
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
                oppMoves.push(found.room.moves[i]);
              }
            }
            const oppSeen = typeof d.oppSeen === 'number' ? d.oppSeen : 0;
            for (let i = oppSeen; i < oppMoves.length; i++) {
              sendJson(ws, {
                type: 'opponent_move',
                m: oppMoves[i],
                game: found.room.game,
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

        const context = findRoomByWs(ws);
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
          if (d.meta && typeof d.meta.ply === 'number' && d.meta.ply <= context.room.moves.length) {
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
            recordMatchResult(context.opponent.token, context.player.token);
            broadcastRanking();
          }
          if (context.opponent?.ws) {
            sendJson(context.opponent.ws, { type: 'opponent_resign' });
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
            sendJson(context.opponent.ws, { type: 'chat', text: d.text });
          }
          return;
        }

        if (d.type === 'leave_room') {
          if (context.opponent?.ws) {
            sendJson(context.opponent.ws, { type: 'opponent_left', final: true });
          }
          destroyRoom(context.room, '対局が終了しました');
          return;
        }
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    });

    ws.on('close', () => {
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
          broadcastDojoState(roomName);
          broadcastRanking();
        }
      }

      // 5. Handle room lifecycle
      if (context) {
        const { room, player, opponent } = context;
        if (room.players.length === 2) {
          player.connected = false;
          if (opponent?.ws && opponent.connected) {
            sendJson(opponent.ws, { type: 'opponent_disconnected' });
          }
          if (room.timeoutTimer) clearTimeout(room.timeoutTimer);
          room.timeoutTimer = setTimeout(() => {
            room.timeoutTimer = undefined;
            if (opponent?.ws && opponent.connected) {
              sendJson(opponent.ws, { type: 'opponent_left', final: true });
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
