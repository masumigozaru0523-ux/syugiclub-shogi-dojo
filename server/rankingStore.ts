import fs from 'fs';
import path from 'path';

export interface RankedPlayer {
  token: string;
  name: string;
  rank: string;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  maxStreak: number;
  title: string;
  lastActive: number;
  look?: any;
  isOnline?: boolean;
  location?: string;
  /* 実戦タワー：コイン（遊び専用）とチェスの成績 */
  coins?: number;
  chessPts?: number;
  chessWins?: number;
  chessRank?: string;
  /* オンライン対戦・プロフィール */
  ogWins?: number;
  ogPlays?: number;
  lv?: number;
  icon?: string;
  pid?: string;
}

const RANKING_FILE = path.resolve(process.cwd(), 'server', 'ranking.json');

let cachedRankings: Map<string, RankedPlayer> | null = null;

function isBotOrTestToken(token: string): boolean {
  return token.startsWith('npc_') || token === 'tok_test99';
}

function loadFromDisk(): Map<string, RankedPlayer> {
  const map = new Map<string, RankedPlayer>();
  let purged = false;
  try {
    if (fs.existsSync(RANKING_FILE)) {
      const data = fs.readFileSync(RANKING_FILE, 'utf8');
      const list: RankedPlayer[] = data.trim() ? JSON.parse(data) : [];
      if (Array.isArray(list)) {
        list.forEach((p) => {
          if (p && p.token) {
            if (isBotOrTestToken(p.token)) {
              purged = true;
            } else {
              map.set(p.token, p);
            }
          }
        });
      }
    }
  } catch (err) {
    console.warn('Failed to read ranking.json:', err);
  }

  if (purged) {
    saveToDisk(map);
  }

  return map;
}

/* 書き込みは 3 秒に 1 回にまとめる（人が入るたびに全員ぶんを書くと、人数が増えたとき止まる） */
let saveTimer: NodeJS.Timeout | null = null;
function saveToDisk(map: Map<string, RankedPlayer>) {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; writeNow(map); }, 3000);
}
function writeNow(map: Map<string, RankedPlayer>) {
  try {
    trim(map);
    /* 書きかけのファイルを読まないように、一時ファイルに書いてから置きかえる */
    const tmp = RANKING_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(Array.from(map.values())), 'utf8');
    fs.renameSync(tmp, RANKING_FILE);
  } catch (err) {
    console.error('Failed to write ranking.json:', err);
  }
}
export function flushRankings() { if (saveTimer && cachedRankings) { clearTimeout(saveTimer); saveTimer = null; writeNow(cachedRankings); } }
/* 名前が残りすぎないように：2000 人をこえたら、記録のない人から古い順に消す */
const MAX_PLAYERS = 2000;
function trim(map: Map<string, RankedPlayer>) {
  if (map.size <= MAX_PLAYERS) return;
  const made = (p: RankedPlayer) => (p.wins || p.losses || p.chessWins || p.ogPlays ? 1 : 0);
  [...map.values()].sort((a, b) => made(a) - made(b) || a.lastActive - b.lastActive).slice(0, map.size - MAX_PLAYERS)
    .forEach((p) => { if (Date.now() - p.lastActive > 600000) map.delete(p.token); });
}

export function getRankingsMap(): Map<string, RankedPlayer> {
  if (!cachedRankings) {
    cachedRankings = loadFromDisk();
  }
  return cachedRankings;
}

export const isNoName = (n: unknown) => /^(|名無し|ななし|ゲスト\s*\d*(\(\d+\))?|無名棋士|棋士)$/.test(String(n ?? '').trim());
/* つながった直後の仮の記録を、プレイヤー番号の記録へまとめる（同じ人が 2 つにならないように） */
export function mergePlayer(from: string, to: string) {
  const map = getRankingsMap(), a = map.get(from), b = map.get(to);
  if (!from || !to || from === to || !a) return;
  map.delete(from);
  if (!b) map.set(to, { ...a, token: to, pid: to });
  else {
    if (a.lastActive > b.lastActive) { if (a.coins !== undefined) b.coins = a.coins; if (!isNoName(a.name)) b.name = a.name; }
    for (const k of ['wins', 'losses', 'maxStreak', 'chessPts', 'chessWins', 'ogWins', 'ogPlays', 'lv'] as const) if ((a[k] || 0) > (b[k] || 0)) (b as any)[k] = a[k];
    b.rating = Math.max(b.rating, a.rating); b.lastActive = Math.max(a.lastActive, b.lastActive);
  }
  saveToDisk(map);
}

export function registerOrUpdatePlayer(
  token: string,
  name: string,
  rank?: string,
  look?: any,
): RankedPlayer {
  const map = getRankingsMap();
  let player = map.get(token);
  /* 名前が空・名無しのときは、前にわかっていた名前を消さない */
  const bad = isNoName(name);
  const cleanName = bad ? (player && player.name) || 'ゲスト' : name.trim().slice(0, 10);
  const cleanRank = rank || '初段';

  if (!player) {
    // Initial rating roughly based on rank
    let baseRating = 1500;
    if (cleanRank.includes('九段') || cleanRank.includes('名人')) baseRating = 2300;
    else if (cleanRank.includes('八段')) baseRating = 2150;
    else if (cleanRank.includes('七段')) baseRating = 2050;
    else if (cleanRank.includes('六段')) baseRating = 1950;
    else if (cleanRank.includes('五段')) baseRating = 1850;
    else if (cleanRank.includes('四段')) baseRating = 1750;
    else if (cleanRank.includes('三段')) baseRating = 1680;
    else if (cleanRank.includes('二段')) baseRating = 1600;
    else if (cleanRank.includes('初段')) baseRating = 1500;
    else if (cleanRank.includes('級')) baseRating = 1400;

    player = {
      token,
      name: cleanName,
      rank: cleanRank,
      rating: baseRating,
      wins: 0,
      losses: 0,
      streak: 0,
      maxStreak: 0,
      title: '道場門下生',
      lastActive: Date.now(),
      look: look || null,
    };
    map.set(token, player);
    saveToDisk(map);
  } else {
    let changed = false;
    if (cleanName && player.name !== cleanName) {
      player.name = cleanName;
      changed = true;
    }
    if (cleanRank && player.rank !== cleanRank) {
      player.rank = cleanRank;
      changed = true;
    }
    if (look && JSON.stringify(look) !== JSON.stringify(player.look)) {
      player.look = look;
      changed = true;
    }
    player.lastActive = Date.now();
    if (changed) {
      saveToDisk(map);
    }
  }

  return player;
}

export function recordMatchResult(
  winnerToken: string,
  loserToken?: string,
): { winner: RankedPlayer; loser?: RankedPlayer } {
  const map = getRankingsMap();
  const winner = map.get(winnerToken) || registerOrUpdatePlayer(winnerToken, '勝者');
  const loser = loserToken ? map.get(loserToken) || registerOrUpdatePlayer(loserToken, '敗者') : undefined;

  // Rating change calculation
  const K = 24;
  const ratingW = winner.rating;
  const ratingL = loser ? loser.rating : ratingW;
  const expectedW = 1 / (1 + Math.pow(10, (ratingL - ratingW) / 400));
  const expectedL = 1 - expectedW;

  const gain = Math.max(12, Math.min(32, Math.round(K * (1 - expectedW))));
  const loss = Math.max(10, Math.min(28, Math.round(K * expectedL)));

  winner.rating += gain;
  winner.wins += 1;
  winner.streak += 1;
  if (winner.streak > winner.maxStreak) {
    winner.maxStreak = winner.streak;
  }
  winner.lastActive = Date.now();

  // Dynamic titles based on accomplishments
  if (winner.rating >= 2400) winner.title = '永世名人';
  else if (winner.rating >= 2300) winner.title = '名誉師範';
  else if (winner.streak >= 10) winner.title = '十連勝の覇者';
  else if (winner.streak >= 5) winner.title = '勢い街道';
  else if (winner.wins >= 50) winner.title = '百戦錬磨';
  else if (winner.wins >= 20) winner.title = '道場師範代';
  else if (winner.wins >= 10) winner.title = '気鋭の棋士';

  if (loser) {
    loser.rating = Math.max(1000, loser.rating - loss);
    loser.losses += 1;
    loser.streak = 0;
    loser.lastActive = Date.now();
  }

  saveToDisk(map);
  return { winner, loser };
}

const TOP = 100;
export function getRankingsList(
  onlineTokens: Set<string> = new Set(),
  onlineLocations: Map<string, string> = new Map(),
): RankedPlayer[] {
  const map = getRankingsMap();
  const list = Array.from(map.values()).map((p) => ({
    ...p,
    isOnline: onlineTokens.has(p.token),
    location: onlineLocations.get(p.token) || '',
  }));

  // Sort primarily by rating descending, then wins descending
  list.sort((a, b) => b.rating - a.rating || b.wins - a.wins);
  if (list.length <= TOP) return list;
  /* 全員ぶんは送らない：それぞれの番付の上位と、いま館内にいる人だけ（pos は全体での順位） */
  const pick = new Set(list.slice(0, TOP));
  for (const k of ['streak', 'coins', 'chessPts', 'ogWins', 'lv', 'wins'] as const) [...list].sort((a, b) => (b[k] || 0) - (a[k] || 0)).slice(0, 40).forEach((p) => p[k] && pick.add(p));
  list.forEach((p, i) => { (p as any).pos = i + 1; if (p.isOnline) pick.add(p); });
  return list.filter((p) => pick.has(p));
}

function restoreRecord(p: RankedPlayer, v: any) {
  const n = (x: unknown, lo: number, hi: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.floor(x))) : lo);
  const w = n(v.w, 0, 100000), l = n(v.l, 0, 100000); if (w + l <= p.wins + p.losses) return;
  /* 1 勝で増えるのは最大 32 なので、勝ち数に合わない点数にはしない */
  p.wins = w; p.losses = l; p.rating = Math.min(n(v.r, 1000, 4000), 2300 + w * 32); p.streak = Math.min(w, n(v.s, 0, 100000)); p.maxStreak = Math.min(w, n(v.m, 0, 100000));
}
/* 運営の端末に置く控え（新しい 300 人）と、そこからの復元 */
export function backupRankings() {
  return [...getRankingsMap().values()].filter((p) => p.pid && !isNoName(p.name)).sort((a, b) => b.lastActive - a.lastActive).slice(0, 300)
    .map((p) => ({ pid: p.pid, n: p.name, rk: p.rank, r: p.rating, w: p.wins, l: p.losses, s: p.streak, m: p.maxStreak, c: p.coins, cp: p.chessPts, cw: p.chessWins, cr: p.chessRank, ow: p.ogWins, op: p.ogPlays, lv: p.lv, i: p.icon, t: p.lastActive }));
}
export function restoreRankings(list: any): number {
  if (!Array.isArray(list)) return 0; let k = 0; const map = getRankingsMap();
  for (const v of list.slice(0, 300)) {
    const pid = String((v && v.pid) || ''), name = String((v && v.n) || '').replace(/[<>]/g, '').slice(0, 10); if (!/^[A-Z2-9]{8}$/.test(pid) || isNoName(name)) continue;
    let p = map.get(pid);
    if (!p) { p = registerOrUpdatePlayer(pid, name, String(v.rk || '').slice(0, 16)); updatePlayerStats(pid, name, { coins: v.c, chessPts: v.cp, chessWins: v.cw, chessRank: v.cr, ogWins: v.ow, ogPlays: v.op, lv: v.lv, icon: v.i, pid }); p.lastActive = Math.min(Date.now(), Number(v.t) || 0); k++; }
    restoreRecord(p, v);
  }
  if (k) saveToDisk(map); return k;
}

/* コイン・チェスの成績を記録する（書き込みはまとめて間引く） */
let statsSaveTimer: NodeJS.Timeout | null = null;
export function updatePlayerStats(
  token: string,
  name: string,
  stats: { coins?: unknown; chessPts?: unknown; chessWins?: unknown; chessRank?: unknown; ogWins?: unknown; ogPlays?: unknown; lv?: unknown; icon?: unknown; pid?: unknown; sv?: unknown },
): RankedPlayer {
  const map = getRankingsMap();
  const player = map.get(token) || registerOrUpdatePlayer(token, name);
  const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : undefined);
  const c = num(stats.coins, 99_999_999);
  const p = num(stats.chessPts, 999_999);
  const w = num(stats.chessWins, 999_999);
  if (c !== undefined) player.coins = c;
  if (p !== undefined) player.chessPts = p;
  if (w !== undefined) player.chessWins = w;
  if (typeof stats.chessRank === 'string') player.chessRank = stats.chessRank.slice(0, 16);
  const ow = num(stats.ogWins, 9_999_999), op = num(stats.ogPlays, 9_999_999), lv = num(stats.lv, 999);
  if (ow !== undefined) player.ogWins = ow;
  if (op !== undefined) player.ogPlays = op;
  if (lv !== undefined) player.lv = lv;
  if (typeof stats.icon === 'string' && stats.icon.length <= 8) player.icon = stats.icon;
  if (typeof stats.pid === 'string' && /^[A-Z2-9]{8}$/.test(stats.pid)) player.pid = stats.pid;
  /* サーバーの記録が消えたあと：本人の端末の控えから、将棋の成績を戻す（こちらの方が多いときは使わない） */
  const sv: any = stats.sv && typeof stats.sv === 'object' ? stats.sv : null;
  if (sv) restoreRecord(player, sv);
  if (!isNoName(name)) player.name = String(name).trim().slice(0, 10) || player.name;
  player.lastActive = Date.now();
  if (!statsSaveTimer) {
    statsSaveTimer = setTimeout(() => { statsSaveTimer = null; saveToDisk(map); }, 2000);
  }
  return player;
}
