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
      const list: RankedPlayer[] = JSON.parse(data);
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

function saveToDisk(map: Map<string, RankedPlayer>) {
  try {
    const list = Array.from(map.values());
    fs.writeFileSync(RANKING_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write ranking.json:', err);
  }
}

export function getRankingsMap(): Map<string, RankedPlayer> {
  if (!cachedRankings) {
    cachedRankings = loadFromDisk();
  }
  return cachedRankings;
}

export function registerOrUpdatePlayer(
  token: string,
  name: string,
  rank?: string,
  look?: any,
): RankedPlayer {
  const map = getRankingsMap();
  let player = map.get(token);
  const cleanName = (name || '無名棋士').trim().slice(0, 10);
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
    if (look) {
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
  return list;
}
