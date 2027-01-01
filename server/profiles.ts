/* =====================================================================
   実戦タワー：プロフィールとフレンド
   ・プレイヤーは端末ごとの ID（pid：フレンドコードを兼ねる）と秘密の key で名乗る
   ・プロフィールとフレンド一覧は server/profiles.json に保存。
     端末側にも同じ内容を持っていて、接続のたびに送り直すので、サーバーが入れ替わっても元に戻る
   ===================================================================== */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { backupRankings, restoreRankings } from './rankingStore';
import { WebSocket } from 'ws';

type Send = (ws: WebSocket, d: any) => void;
export interface Profile {
  pid: string; key: string; name: string; icon: string; bio: string; look: any;
  lv: number; xp: number; playSec: number; coins: number; rank: string;
  ogWins: number; ogPlays: number; games: Record<string, { p: number; w: number }>;
  friends: string[]; created: number; lastSeen: number;
  qcoin?: number; qname?: string;                                 // 運営が送ったコインで、まだ届けていない分（オフラインだった時）
  uid?: string;                                   // ユーザー名（@で始まる・あとから変えられない・サーバー全体で1人だけ）
  title?: string;                                 // 飾っている称号（実績で手に入る）
  ach?: string[];                                 // 達成した実績のID
  matches?: { game: string; at: number; win: boolean; txt: string; vs: string[]; bots: number }[];
}
/* 個別チャットの1通（文字・画像・ギフトコード） */
interface DM { id: number; from: string; t: number; text?: string; img?: string; gift?: { brand: string; amount: string; code: string; pin: string; note: string } }
const FILE = path.resolve(process.cwd(), 'server', 'profiles.json');
const MSG_FILE = path.resolve(process.cwd(), 'server', 'messages.json');
const IDEA_FILE = path.resolve(process.cwd(), 'server', 'ideas.json');
const TREE_FILE = path.resolve(process.cwd(), 'server', 'tree.json');
const REPORT_FILE = path.resolve(process.cwd(), 'server', 'reports.json');
/* 通報：押した瞬間の内容をサーバーで写して残す（あとで本人が消しても残る） */
interface Report { id: number; t: number; by: string; byName: string; kind: 'tree' | 'dm' | 'say' | 'profile'; who: string; whoName: string; whoUid?: string; ref?: number; text: string; img?: string; extra?: { t: number; text: string }[]; reason: string; status: 'open' | 'done'; action?: string; doneAt?: number }
const REASONS = ['ひどい言葉・悪口', 'しつこい・迷惑', '出会い目的・個人情報', '不適切な画像', 'なりすまし', 'その他'];
/* 1F ロビーのクリスマスツリーに飾るメッセージ（来年への意気込み・だれかへのメッセージ） */
interface TreeMsg { id: number; pid: string; name: string; icon: string; kind: 'goal' | 'to'; to: string; toPid?: string; text: string; color: number; t: number; likes: string[] }
const TREE_NG = ['死ね', '氏ね', '殺す', 'ころす', 'ころしてやる', 'fuck', 'shit', 'きもい', 'キモい', 'きしょい', 'うざい', 'ウザい', 'ブス', 'クズ', 'ちんこ', 'まんこ', 'セックス', 'sex'];
export const treeBad = (s: string) => { const z = s.toLowerCase().replace(/[\s　・.。、,_\-ー~〜*]/g, ''); return TREE_NG.some(w => z.includes(w.toLowerCase())) || /https?:|www\.|\.com|\.jp\b/i.test(s) || /\d[\d\- ]{8,}\d/.test(s); };
const jstDay = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const ADMIN_NAME = '運営', ADMIN_ICON = '🛡️';
/* 予約した名前：運営（パスワードでログインした人）しか名乗れない */
const RESERVED = ['麻清'];
export const isReservedName = (v: any) => { const z = String(v ?? '').normalize('NFKC').replace(/[\s\u200b-\u200f\u2060\ufeff・.。_\-ー]/g, ''); return RESERVED.some(r => z.includes(r)); };
/* 月の区切りは日本時間 */
const seasonKey = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 7);
function atomicWrite(file: string, data: string) { const tmp = file + '.tmp'; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(tmp, data, 'utf8'); fs.renameSync(tmp, file); }
const PID_RE = /^[A-Z2-9]{8}$/;
const UID_RE = /^[a-z0-9_]{3,15}$/;
const clip = (v: any, n: number) => String(v ?? '').replace(/[<>]/g, '').slice(0, n);
const num = (v: any, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const ICON_RE = /^[\p{Extended_Pictographic}‍️]{1,8}$/u;

type AdmRoom = { kind: string; code: string; game: string; names: string[]; started: boolean; at?: number; x?: string; can: boolean };
type Hooks = { rooms: () => AdmRoom[]; close: (kind: string, code: string) => boolean; sys: () => any; mates: (ws: WebSocket) => WebSocket[] };
/* 停止できるゲームの名前（サーバー側でも入口を閉じる） */
export const GAME_IDS = ['duel', 'royale', 'europe', 'asia', 'euro2', 'octo', 'kiiro', 'baseball', 'kyukoka', 'sakishima', 'chuo', 'ww2', 'soccer', 'party', 'kart', 'crane', 'pool', 'darts', 'othello', 'gomoku', 'mahjong', 'chess', 'slot', 'vegas', 'blackjack', 'poker', 'roulette', 'keiba', 'boat', 'boatrace', 'shogi'];
const BGM_ROOMS = ['lobby', 'amuse', 'hall', 'chess', 'games', 'casino', 'slots', 'sky', 'arena', 'metro', 'turf', 'boat'], BGM_IDS = ['off', 'lobby', 'xmas', 'newyear', 'amuse', 'shogi', 'chess', 'lounge', 'casino', 'sky', 'arena', 'metro', 'turf', 'war', 'br_wait', 'br_calm', 'br_fight', 'br_final'];
function cleanCfg(c: any) {
  const off: Record<string, 1> = {}, bgm: Record<string, string> = {}; const o = c && c.off; (Array.isArray(o) ? o : Object.keys(o || {})).forEach((k: string) => { if (GAME_IDS.includes(k)) off[k] = 1; });
  for (const [k, v] of Object.entries((c && c.bgm) || {})) if (BGM_ROOMS.includes(k) && BGM_IDS.includes(String(v))) bgm[k] = String(v);
  const p = c && c.pin; return { off, bgm, season: ['auto', 'ny', 'xmas', 'none'].includes(c && c.season) ? String(c.season) : 'auto', maint: String((c && c.maint) || '').slice(0, 120), pin: p && p.text && p.until > Date.now() ? { text: String(p.text).slice(0, 80), until: Number(p.until) } : null };
}
export function createProfiles(sendJson: Send) {
  const P = new Map<string, Profile>();
  const pending = new Map<string, Set<string>>();       // 申請を受けた人 → 申請した人
  const socks = new Map<string, Set<WebSocket>>();      // pid → 接続
  const wsPid = new Map<WebSocket, string>();
  const where = new Map<string, string>();              // pid → いまいる場所
  const tokenPid = new Map<string, string>();           // 通信用トークン → pid（番付をつなぐため）

  const admins = new Set<string>();                        // 運営のプロフィールID
  const seasons: Record<string, Record<string, { w: number; p: number }>> = {};   // 月 → pid → 勝ち・対戦数（人どうしの対戦だけ）
  const rewarded: Record<string, string[]> = {};            // 月 → 報酬を送った pid
  let note = '';
  const bans: Record<string, { t: number; by: string; until?: number }> = {};   // 運営が止めたプロフィールID
  let boost = { mult: 1, until: 0 };                              // コイン○倍イベント
  /* ===== 運営が決めるビルの設定（全員に配る） ===== */
  type Cfg = { off: Record<string, 1>; bgm: Record<string, string>; season: string; maint: string; pin: { text: string; until: number } | null };
  const cfg: Cfg = { off: {}, bgm: {}, season: 'auto', maint: '', pin: null };
  const logs: { t: number; by: string; a: string; x: string }[] = [];   // 運営がした操作の記録（新しい 300 件）
  const memos: Record<string, string> = {};                             // プレイヤーごとの運営メモ（運営だけが見る）
  const tries = new Map<string, { n: number; t: number }>();
  let hooks: Hooks = { rooms: () => [], close: () => false, sys: () => ({}), mates: () => [] };
  const uidOwner = new Map<string, string>();               // ユーザー名 → pid（同じ端末の別アカウントは同じ pid を使う）                                            // ランキングに出す「今月の報酬」
  try {
    if (fs.existsSync(FILE)) { const t = fs.readFileSync(FILE, 'utf8'); if (t.trim()) { const j = JSON.parse(t); const list: Profile[] = Array.isArray(j) ? j : j.profiles || []; list.forEach(p => { if (p && PID_RE.test(p.pid)) P.set(p.pid, p); }); if (!Array.isArray(j)) { (j.admins || []).forEach((a: string) => admins.add(a)); Object.assign(seasons, j.seasons || {}); Object.assign(rewarded, j.rewarded || {}); note = j.note || ''; Object.assign(bans, j.bans || {}); if (j.cfg) Object.assign(cfg, cleanCfg(j.cfg)); (j.logs || []).slice(-300).forEach((l: any) => logs.push(l)); Object.assign(memos, j.memos || {}); if (j.boost && j.boost.until > Date.now()) boost = { mult: Math.max(1, Math.min(10, Number(j.boost.mult) || 1)), until: Number(j.boost.until) }; } } }
  } catch (e) { console.error('profiles.json の読み込みに失敗:', e); }
  P.forEach(p => { if (p.uid && UID_RE.test(p.uid) && !uidOwner.has(p.uid)) uidOwner.set(p.uid, p.pid); });
  let saveT: NodeJS.Timeout | null = null;
  const save = () => { if (saveT) return; saveT = setTimeout(() => { saveT = null; try { atomicWrite(FILE, JSON.stringify({ profiles: [...P.values()], admins: [...admins], seasons, rewarded, note, bans, boost, cfg, logs, memos })); } catch (e) { console.error('profiles.json の保存に失敗:', e); } }, 3000); };
  /* 個別チャット：2人ごとの会話（新しい100通まで） */
  const convs = new Map<string, { msgs: DM[]; read: Record<string, number> }>();
  let dmSeq = Date.now();
  try { if (fs.existsSync(MSG_FILE)) { const t = fs.readFileSync(MSG_FILE, 'utf8'); if (t.trim()) Object.entries(JSON.parse(t)).forEach(([k, v]: any) => convs.set(k, v)); } } catch (e) { console.error('messages.json の読み込みに失敗:', e); }
  let msgT: NodeJS.Timeout | null = null;
  const saveMsgs = () => { if (msgT) return; msgT = setTimeout(() => { msgT = null; try { atomicWrite(MSG_FILE, JSON.stringify(Object.fromEntries(convs))); } catch (e) { console.error('messages.json の保存に失敗:', e); } }, 2000); };
  const ckey = (a: string, b: string) => (a < b ? a + '|' + b : b + '|' + a);
  const isAdmin = (pid: string) => admins.has(pid);
  /* 運営ログインの控え（60 日）：パスワードで作った署名。サーバーの記録が消えても、同じ端末ならログインしたままになる。パスワードを変えると使えなくなる */
  let atkPw = '', atkKey: Buffer | null = null;
  const atkSign = (pid: string, key: string, exp: number) => { const pw = process.env.YUGI_ADMIN_PASSWORD || ''; if (!pw) return ''; if (!atkKey || atkPw !== pw) { atkKey = crypto.scryptSync(pw, 'yugi-admin-token-v1', 32); atkPw = pw; } return crypto.createHmac('sha256', atkKey).update(pid + '|' + key + '|' + exp).digest('hex'); };
  const atkMake = (pid: string) => { const p = P.get(pid), exp = Date.now() + 60 * 864e5, s = p ? atkSign(pid, p.key, exp) : ''; return s ? exp + '.' + s : ''; };
  const atkOk = (pid: string, key: string, t: any) => { const m = /^(\d{13})\.([0-9a-f]{64})$/.exec(String(t || '')); if (!m || Number(m[1]) < Date.now()) return false; const s = atkSign(pid, key, Number(m[1])); return !!s && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(m[2])); };
  const seenName: Record<string, { name: string; icon: string; lv: number }> = {};   // 控えから戻した人の名前（本人がまだ来ていないとき用）
  const isBanned = (pid: string) => { const b = bans[pid]; if (!b || admins.has(pid)) return false; if (b.until && b.until < Date.now()) { delete bans[pid]; return false; } return true; };
  const banMsg = (pid: string) => ({ type: 'pf_banned', until: (bans[pid] && bans[pid].until) || 0 });
  const cfgPub = () => ({ type: 'adm_cfg', off: Object.keys(cfg.off), bgm: cfg.bgm, season: cfg.season, maint: cfg.maint, pin: cfg.pin && cfg.pin.until > Date.now() ? cfg.pin : null });
  const log = (by: string, a: string, x = '') => { const p = P.get(by); logs.push({ t: Date.now(), by: p ? p.name : '?', a, x: clip(x, 160) }); if (logs.length > 300) logs.splice(0, logs.length - 300); save(); };
  const boostNow = () => (boost.until > Date.now() ? boost : { mult: 1, until: 0 });
  const toAll = (d: any) => wsPid.forEach((_, w) => sendJson(w, d));
  /* 名前：予約した名前は運営だけ。ほかの人は前の名前のまま（はじめてなら「ゲスト」） */
  const nameCheck = (p: Profile, d: any, ws: WebSocket) => { if (d && d.name && isReservedName(d.name) && !isAdmin(p.pid)) { d = Object.assign({}, d); delete d.name; sendJson(ws, { type: 'pf_name_reserved' }); if (isReservedName(p.name)) p.name = 'ゲスト'; } return d; };
  /* ツリーのメッセージ：新しい400件まで。150日より古いものは片付ける */
  let tree: TreeMsg[] = [];
  try { if (fs.existsSync(TREE_FILE)) { const t = fs.readFileSync(TREE_FILE, 'utf8'); if (t.trim()) tree = JSON.parse(t); } } catch (e) { console.error('tree.json の読み込みに失敗:', e); }
  let treeT: NodeJS.Timeout | null = null, treeSeq = Date.now();
  const saveTree = () => { if (treeT) return; treeT = setTimeout(() => { treeT = null; try { const old = Date.now() - 150 * 864e5; tree = tree.filter(m => m.t > old).slice(-400); atomicWrite(TREE_FILE, JSON.stringify(tree)); } catch (e) { console.error('tree.json の保存に失敗:', e); } }, 1500); };
  const treePub = (m: TreeMsg, pid: string) => ({ id: m.id, name: m.name, icon: m.icon, kind: m.kind, to: m.to, text: m.text, color: m.color, t: m.t, likes: m.likes.length, liked: m.likes.includes(pid), mine: m.pid === pid, forMe: m.toPid === pid });
  const treeAll = (f: (pid: string) => any) => wsPid.forEach((pid, ws) => sendJson(ws, f(pid)));
  /* 「作ってほしいゲーム」の投稿箱（1F アミューズメント）：新しい 300 件まで */
  interface Idea { id: number; pid: string; name: string; icon: string; title: string; text: string; tag: string; t: number; likes: string[]; st: number; re?: string }
  let ideas: Idea[] = [], ideaT: NodeJS.Timeout | null = null, ideaSeq = Date.now();
  try { if (fs.existsSync(IDEA_FILE)) { const t = fs.readFileSync(IDEA_FILE, 'utf8'); if (t.trim()) ideas = JSON.parse(t); } } catch (e) { console.error('ideas.json の読み込みに失敗:', e); }
  const saveIdeas = () => { if (ideaT) return; ideaT = setTimeout(() => { ideaT = null; try { atomicWrite(IDEA_FILE, JSON.stringify(ideas)); } catch (e) { console.error('ideas.json の保存に失敗:', e); } }, 1500); (ideaT as any).unref?.(); };
  const ideaPub = (m: Idea, pid: string) => ({ id: m.id, pid: isAdmin(m.pid) ? '' : m.pid, name: m.name, icon: m.icon, title: m.title, text: m.text, tag: m.tag, t: m.t, likes: m.likes.length, liked: m.likes.includes(pid), mine: m.pid === pid, st: m.st, re: m.re || '' });
  const ideaTell = (m: Idea) => { saveIdeas(); wsPid.forEach((p, w) => sendJson(w, { type: 'id_one', m: ideaPub(m, p) })); };
  const IDEA_TAG = ['みんなで対戦', 'みんなで協力', 'アクション', '頭を使う', 'レース', 'カード・ボード', 'まったり', 'そのほか'];
  /* 通報と書き込み禁止 */
  let reports: Report[] = []; const mutes: Record<string, number> = {}; let rpSeq = Date.now();
  try { if (fs.existsSync(REPORT_FILE)) { const t = fs.readFileSync(REPORT_FILE, 'utf8'); if (t.trim()) { const j = JSON.parse(t); reports = j.reports || []; Object.assign(mutes, j.mutes || {}); } } } catch (e) { console.error('reports.json の読み込みに失敗:', e); }
  let rpT: NodeJS.Timeout | null = null;
  const saveRp = () => { if (rpT) return; rpT = setTimeout(() => { rpT = null; try { const old = Date.now() - 180 * 864e5; reports = reports.filter(r => r.status === 'open' || (r.doneAt || r.t) > old).slice(-1000); const now = Date.now(); Object.keys(mutes).forEach(k => { if (mutes[k] < now) delete mutes[k]; }); atomicWrite(REPORT_FILE, JSON.stringify({ reports, mutes })); } catch (e) { console.error('reports.json の保存に失敗:', e); } }, 1500); };
  const mutedUntil = (pid: string) => { const u = mutes[pid] || 0; return u > Date.now() ? u : 0; };
  const muteMsg = (u: number) => { const d = new Date(u + 9 * 3600e3); return '運営により ' + (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + d.getUTCHours() + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ' まで書き込みが止められています'; };
  /* 「あいさつ」の吹き出し：通報されたときのために、1人あたり直近12件をメモリに控える */
  const sayLog = new Map<string, { t: number; text: string }[]>();
  function noteSay(ws: WebSocket, text: string): boolean {
    const pid = wsPid.get(ws); if (!pid) return true;
    if (mutedUntil(pid)) { sendJson(ws, { type: 'pf_error', message: muteMsg(mutedUntil(pid)) }); return false; }
    const L = sayLog.get(pid) || []; L.push({ t: Date.now(), text: String(text).slice(0, 60) }); if (L.length > 12) L.splice(0, L.length - 12); sayLog.set(pid, L); return true;
  }
  const openCount = () => reports.filter(r => r.status === 'open').length;
  const tellAdmins = () => admins.forEach(a => toPid(a, { type: 'rp_count', open: openCount() }));

  const online = (pid: string) => !!(socks.get(pid) && socks.get(pid)!.size);
  const toPid = (pid: string, d: any) => socks.get(pid)?.forEach(ws => sendJson(ws, d));
  /* 他の人に見せてよい内容（key は出さない） */
  const pub = (p: Profile, full = false) => {
    /* 運営はプレイヤーからは「運営」として見える（名前や成績は出さない） */
    if (isAdmin(p.pid)) return { pid: p.pid, name: ADMIN_NAME, icon: ADMIN_ICON, lv: 0, admin: true, online: online(p.pid), where: online(p.pid) ? '運営中' : '', lastSeen: p.lastSeen, bio: full ? '実戦タワーの運営です。お問い合わせ・報酬のお届けはこのチャットで行います。' : undefined };
    const o: any = { pid: p.pid, uid: p.uid || '', name: p.name, icon: p.icon, lv: p.lv, online: online(p.pid), where: online(p.pid) ? (where.get(p.pid) || '') : '', lastSeen: p.lastSeen, title: p.title || '' };
    if (full) Object.assign(o, { ach: p.ach || [], bio: p.bio, look: p.look, xp: p.xp, playSec: p.playSec, coins: p.coins, rank: p.rank, ogWins: p.ogWins, ogPlays: p.ogPlays, games: p.games, created: p.created, friendCount: p.friends.length });
    return o;
  };
  const friendList = (p: Profile) => p.friends.map(f => P.get(f)).filter(Boolean).map(f => pub(f!));
  const pendList = (pid: string) => [...(pending.get(pid) || [])].map(f => P.get(f)).filter(Boolean).map(f => pub(f!));
  const pushFriends = (pid: string) => { const p = P.get(pid); if (p) toPid(pid, { type: 'fr_list', friends: friendList(p), pending: pendList(pid) }); };
  const notifyFriends = (pid: string) => { const p = P.get(pid); if (!p) return; const s = pub(p); p.friends.forEach(f => toPid(f, { type: 'fr_status', friend: s })); };

  function applyFields(p: Profile, d: any) {
    if (d.name) p.name = clip(d.name, 10) || p.name;
    if (typeof d.title === 'string') p.title = clip(d.title, 14);
    if (Array.isArray(d.ach)) p.ach = d.ach.slice(0, 80).map((x: any) => clip(x, 16)).filter(Boolean);
    if (typeof d.icon === 'string' && ICON_RE.test(d.icon)) p.icon = d.icon;
    if (typeof d.bio === 'string') p.bio = clip(d.bio, 40);
    if (d.look && typeof d.look === 'object' && JSON.stringify(d.look).length < 3000) { p.look = { ...d.look }; if (!isAdmin(p.pid)) delete p.look.adm; }
    const st = d.stats && typeof d.stats === 'object' ? d.stats : null;
    if (st) {
      p.lv = num(st.lv, 999) || p.lv; p.xp = num(st.xp, 1e9); p.playSec = num(st.playSec, 1e10); p.coins = num(st.coins, 1e9);
      p.rank = clip(st.rank, 16); p.ogWins = num(st.ogWins, 1e7); p.ogPlays = num(st.ogPlays, 1e7);
      if (st.games && typeof st.games === 'object') { const g: any = {}; for (const k of Object.keys(st.games).slice(0, 20)) { const v = st.games[k]; g[clip(k, 12)] = { p: num(v && v.p, 1e7), w: num(v && v.w, 1e7) }; } p.games = g; }
    }
  }

  /* ---- 月間ランキング ---- */
  function seasonList(key = seasonKey()) {
    const m = seasons[key] || {};
    return Object.entries(m).filter(([pid]) => (P.has(pid) || seenName[pid]) && !isAdmin(pid)).map(([pid, v]) => { const p = P.get(pid) || seenName[pid]; return { pid, name: p.name, icon: p.icon, lv: p.lv, w: v.w, p: v.p, rewarded: (rewarded[key] || []).includes(pid) }; })
      .sort((a, b) => b.w - a.w || (b.w / Math.max(1, b.p)) - (a.w / Math.max(1, a.p)) || a.p - b.p);
  }
  const prevKey = () => { const d = new Date(Date.now() + 9 * 3600e3); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); };
  const seasonData = (pid?: string) => { const key = seasonKey(), list = seasonList(key); const i = pid ? list.findIndex(x => x.pid === pid) : -1; return { type: 'season_data', season: key, list: list.slice(0, 30), me: i >= 0 ? { rank: i + 1, ...list[i] } : null, note, prev: { season: prevKey(), list: seasonList(prevKey()).slice(0, 3) } }; };
  let seasonBcT: NodeJS.Timeout | null = null;
  const broadcastSeason = () => { if (seasonBcT) return; seasonBcT = setTimeout(() => { seasonBcT = null; wsPid.forEach((pid, ws) => sendJson(ws, seasonData(pid))); }, 1500); };
  /* オンライン対戦の結果（サーバーが数えたもの）。人どうし（2人以上）の対戦だけが月間ランキングに入る */
  function recordMatch(m: { game: string; at: number; bots: number; players: { pid: string; name: string; bot: boolean; win: boolean; txt: string }[] }) {
    const hum = m.players.filter(p => !p.bot && p.pid && P.has(p.pid));
    const ranked = hum.length >= 2 && m.bots === 0;
    const key = seasonKey(m.at); if (ranked && !seasons[key]) seasons[key] = {};
    for (const h of hum) {
      const p = P.get(h.pid)!;
      p.matches = [{ game: m.game, at: m.at, win: h.win, txt: h.txt, vs: m.players.filter(x => x !== h).map(x => (x.bot ? '🤖' : '') + x.name), bots: m.bots }, ...(p.matches || [])].slice(0, 30);
      if (ranked && !isAdmin(h.pid)) { const s = seasons[key][h.pid] || (seasons[key][h.pid] = { w: 0, p: 0 }); s.p++; if (h.win) s.w++; }
    }
    save(); if (ranked) broadcastSeason();
  }
  /* ---- 個別チャット ---- */
  const canDM = (a: string, b: string) => { const pa = P.get(a); return !!pa && P.has(b) && a !== b && (isAdmin(a) || isAdmin(b) || pa.friends.includes(b)); };
  const unreadOf = (pid: string, other: string) => { const c = convs.get(ckey(pid, other)); if (!c) return 0; const r = c.read[pid] || 0; return c.msgs.filter(m => m.from !== pid && m.id > r).length; };
  function dmList(pid: string) {
    const me = P.get(pid)!; const others = new Set<string>(me.friends);
    convs.forEach((c, k) => { const [a, b] = k.split('|'); if (a === pid) others.add(b); else if (b === pid) others.add(a); });
    if (!isAdmin(pid)) admins.forEach(a => others.add(a));        // 運営とはいつでも話せる
    others.delete(pid);
    return [...others].map(o => P.get(o)).filter(Boolean).map(o => { const c = convs.get(ckey(pid, o!.pid)); const last = c && c.msgs[c.msgs.length - 1]; return { ...pub(o!), last: last ? { t: last.t, text: last.gift ? '🎁 ギフトコード' : last.img ? '📷 画像' : (last.text || '').slice(0, 40), mine: last.from === pid } : null, unread: unreadOf(pid, o!.pid) }; })
      .sort((a, b) => (b.admin ? 1 : 0) - (a.admin ? 1 : 0) || ((b.last ? b.last.t : 0) - (a.last ? a.last.t : 0)));
  }
  const unreadTotal = (pid: string) => dmList(pid).reduce((a, x) => a + x.unread, 0);

  function handle(ws: WebSocket, d: any): boolean {
    if (typeof d?.type !== 'string' || !/^(pf_|fr_|dm_|adm_|season_|tr_|rp_|id_|room_(save|mine|get|list)$)/.test(d.type)) return false;
    if (d.type === 'pf_hello') {
      const pid = String(d.pid || ''), key = String(d.key || '');
      if (!PID_RE.test(pid) || key.length < 16 || key.length > 64) { sendJson(ws, { type: 'pf_error', message: 'プロフィールIDが正しくありません' }); return true; }
      let p = P.get(pid);
      if (p && p.key !== key) { sendJson(ws, { type: 'pf_error', message: 'このプロフィールは別の端末で使われています' }); return true; }
      if (!p) { p = { pid, key, name: 'ゲスト', icon: '🐯', bio: '', look: null, lv: 1, xp: 0, playSec: 0, coins: 0, rank: '', ogWins: 0, ogPlays: 0, games: {}, friends: [], created: Date.now(), lastSeen: Date.now() }; P.set(pid, p); }
      if (d.atok && !isAdmin(pid) && atkOk(pid, key, d.atok)) { admins.add(pid); log(pid, '運営ログイン（控えから）'); }
      applyFields(p, nameCheck(p, d, ws));
      /* ユーザー名：まだ誰も使っていない（またはこの端末のもの）なら、この人のものにする */
      if (typeof d.uid === 'string') {
        const u = d.uid.toLowerCase();
        if (UID_RE.test(u)) { const own = uidOwner.get(u); if (!own || own === pid) { uidOwner.set(u, pid); p.uid = u; } else sendJson(ws, { type: 'pf_uid_taken', uid: u }); }
      }
      /* フレンド一覧は端末側が正（サーバーが入れ替わっても戻せるように）。相手側にも自分を入れておく */
      if (Array.isArray(d.friends)) {
        const list = [...new Set(d.friends.map(String).filter((f: string) => PID_RE.test(f) && f !== pid))].slice(0, 200) as string[];
        p.friends = list;
        list.forEach(f => { const q = P.get(f); if (q && !q.friends.includes(pid)) q.friends.push(pid); });
      }
      const old = wsPid.get(ws); if (old && old !== pid) socks.get(old)?.delete(ws);
      wsPid.set(ws, pid); if (!socks.has(pid)) socks.set(pid, new Set()); socks.get(pid)!.add(ws);
      if (typeof d.token === 'string' && d.token.length < 80) tokenPid.set(d.token, pid);
      if (typeof d.where === 'string') where.set(pid, clip(d.where, 30));
      p.lastSeen = Date.now(); save();
      sendJson(ws, { type: 'pf_me', profile: Object.assign(pub(p, true), isAdmin(pid) ? { admin: true, realName: p.name } : {}), friends: friendList(p), pending: pendList(pid), unread: unreadTotal(pid), muted: mutedUntil(pid), reports: isAdmin(pid) ? openCount() : undefined });
      if (isAdmin(pid)) { const t = atkMake(pid); if (t) sendJson(ws, { type: 'adm_tk', t }); }
      if (isBanned(pid)) { sendJson(ws, banMsg(pid)); return true; }
      sendJson(ws, seasonData(pid)); sendJson(ws, cfgPub()); if (p.qname) { sendJson(ws, { type: 'adm_name', name: p.qname }); p.name = p.qname; p.qname = undefined; }
      const b = boostNow(); if (b.mult > 1) sendJson(ws, { type: 'adm_boost', mult: b.mult, until: b.until });
      if (p.qcoin) { sendJson(ws, { type: 'adm_coin', n: p.qcoin }); p.qcoin = 0; save(); }
      notifyFriends(pid);
      return true;
    }
    const pid = wsPid.get(ws); const me = pid ? P.get(pid) : undefined;
    /* ユーザー名が空いているか（アカウント作成の画面から。名乗る前でも聞ける） */
    if (d.type === 'pf_uidcheck') {
      const u = String(d.uid || '').toLowerCase(), own = uidOwner.get(u), mine = typeof d.pid === 'string' ? d.pid : pid;
      sendJson(ws, { type: 'pf_uidcheck', uid: u, ok: UID_RE.test(u), free: UID_RE.test(u) && (!own || own === mine) }); return true;
    }
    if (!pid || !me) { sendJson(ws, { type: 'pf_need_hello' }); return true; }
    if (isBanned(pid)) { sendJson(ws, banMsg(pid)); return true; }
    switch (d.type) {
      case 'pf_update': { applyFields(me, nameCheck(me, d, ws)); if (typeof d.where === 'string') where.set(pid, clip(d.where, 30)); me.lastSeen = Date.now(); save(); notifyFriends(pid); return true; }
      case 'pf_where': { where.set(pid, clip(d.where, 30)); notifyFriends(pid); return true; }
      case 'pf_get': {
        const t = P.get(String(d.pid || ''));
        if (!t) { sendJson(ws, { type: 'pf_error', message: 'そのプレイヤーは見つかりませんでした' }); return true; }
        sendJson(ws, { type: 'pf_view', profile: pub(t, true), isFriend: me.friends.includes(t.pid), isMe: t.pid === pid, requested: !!pending.get(t.pid)?.has(pid) });
        return true;
      }
      case 'fr_req': {
        const raw = String(d.code || '').trim(), byUid = raw.replace(/^@/, '').toLowerCase();
        const code = raw.toUpperCase().replace(/[^A-Z2-9]/g, '');
        const t = (raw.startsWith('@') || !PID_RE.test(code)) && uidOwner.has(byUid) ? P.get(uidOwner.get(byUid)!) : P.get(code);
        if (!t) { sendJson(ws, { type: 'fr_error', message: 'そのユーザー名・フレンドコードは見つかりませんでした（相手が一度サーバーに接続している必要があります）' }); return true; }
        if (t.pid === pid) { sendJson(ws, { type: 'fr_error', message: '自分のコードです' }); return true; }
        if (me.friends.includes(t.pid)) { sendJson(ws, { type: 'fr_error', message: 'すでにフレンドです' }); return true; }
        /* 相手からも申請が来ていたら、そのままフレンドに */
        if (pending.get(pid)?.has(t.pid)) { pending.get(pid)!.delete(t.pid); me.friends.push(t.pid); if (!t.friends.includes(pid)) t.friends.push(pid); save(); pushFriends(pid); pushFriends(t.pid); toPid(t.pid, { type: 'fr_added', friend: pub(me) }); sendJson(ws, { type: 'fr_added', friend: pub(t) }); return true; }
        if (!pending.has(t.pid)) pending.set(t.pid, new Set());
        pending.get(t.pid)!.add(pid);
        toPid(t.pid, { type: 'fr_incoming', from: pub(me) }); pushFriends(t.pid);
        sendJson(ws, { type: 'fr_sent', to: pub(t) });
        return true;
      }
      case 'fr_accept': case 'fr_decline': {
        const from = String(d.pid || ''); const set = pending.get(pid);
        if (!set || !set.has(from)) return true; set.delete(from);
        const t = P.get(from);
        if (d.type === 'fr_accept' && t) { if (!me.friends.includes(from)) me.friends.push(from); if (!t.friends.includes(pid)) t.friends.push(pid); save(); toPid(from, { type: 'fr_added', friend: pub(me) }); pushFriends(from); }
        pushFriends(pid); return true;
      }
      case 'fr_remove': {
        const f = String(d.pid || ''); me.friends = me.friends.filter(x => x !== f);
        const t = P.get(f); if (t) { t.friends = t.friends.filter(x => x !== pid); pushFriends(f); }
        save(); pushFriends(pid); return true;
      }
      case 'fr_list': { pushFriends(pid); return true; }
      case 'season_get': { sendJson(ws, seasonData(pid)); return true; }
      /* 運営ログイン：サーバーの環境変数 YUGI_ADMIN_PASSWORD と同じパスワードで */
      case 'pf_admin': {
        const pw = process.env.YUGI_ADMIN_PASSWORD || '';
        if (!pw) { sendJson(ws, { type: 'pf_error', message: 'サーバーに YUGI_ADMIN_PASSWORD が設定されていません' }); return true; }
        /* 総当たり対策：5 回まちがえたら 10 分は受け付けない */ const now = Date.now(), f = tries.get(pid) || { n: 0, t: 0 }; if (now - f.t > 600e3) f.n = 0; if (f.n >= 5 || (ws as any).pwNg >= 5) { sendJson(ws, { type: 'pf_error', message: 'まちがいが続いたため、10 分ほど受け付けを止めています' }); return true; }
        if (String(d.password || '') !== pw) { f.n++; f.t = now; tries.set(pid, f); (ws as any).pwNg = ((ws as any).pwNg || 0) + 1; sendJson(ws, { type: 'pf_error', message: 'パスワードが違います' }); return true; }
        tries.delete(pid); (ws as any).pwNg = 0; admins.add(pid); log(pid, '運営ログイン'); sendJson(ws, { type: 'pf_admin_ok' }); notifyFriends(pid); return true;
      }
      /* 番付と月間ランキングの控え：運営の端末にわたす／戻す（多い方を残す） */
      case 'adm_bak': {
        if (!isAdmin(pid)) return true; const ks = Object.keys(seasons).sort().slice(-3), se: any = {}, rw: any = {}, nm: any = {};
        ks.forEach(k => { se[k] = seasons[k]; rw[k] = rewarded[k] || []; Object.keys(seasons[k]).forEach(q => { const p = P.get(q) || seenName[q]; if (p) nm[q] = [p.name, p.icon, p.lv]; }); });
        sendJson(ws, { type: 'adm_bak', d: { rank: backupRankings(), se, rw, nm } }); return true;
      }
      case 'adm_rback': {
        if (!isAdmin(pid) || !d.d || typeof d.d !== 'object') return true; const b = d.d; let k = restoreRankings(b.rank);
        for (const [m, L] of Object.entries(b.se || {}).slice(0, 3)) { if (!/^\d{4}-\d{2}$/.test(m) || !L || typeof L !== 'object') continue; const s = seasons[m] || (seasons[m] = {}); for (const [q, v] of Object.entries(L as any).slice(0, 500) as [string, any][]) { if (!PID_RE.test(q) || !v) continue; const p = num(v.p, 1e6), w = Math.min(p, num(v.w, 1e6)); if (!s[q] || s[q].p < p) { s[q] = { w, p }; k++; } } }
        for (const [m, L] of Object.entries(b.rw || {}).slice(0, 3)) if (/^\d{4}-\d{2}$/.test(m) && Array.isArray(L)) rewarded[m] = [...new Set([...(rewarded[m] || []), ...L.map(String).filter(q => PID_RE.test(q))])];
        for (const [q, v] of Object.entries(b.nm || {}).slice(0, 1500) as [string, any][]) if (PID_RE.test(q) && Array.isArray(v)) seenName[q] = { name: clip(v[0], 10) || 'ゲスト', icon: ICON_RE.test(String(v[1])) ? String(v[1]) : '🐯', lv: num(v[2], 999) };
        if (k) { log(pid, '番付を控えから戻した', k + ' 件'); save(); broadcastSeason(); sendJson(ws, { type: 'adm_done', message: `消えていた番付を ${k} 件、控えから戻しました` }); } return true;
      }
      case 'adm_logout': { admins.delete(pid); save(); sendJson(ws, { type: 'pf_admin_off' }); return true; }
      case 'adm_note': { if (!isAdmin(pid)) return true; note = clip(d.text, 80); save(); broadcastSeason(); return true; }
      case 'adm_rewarded': { if (!isAdmin(pid)) return true; const k = /^\d{4}-\d{2}$/.test(d.season) ? d.season : seasonKey(); const L = rewarded[k] || (rewarded[k] = []); if (!L.includes(d.pid)) L.push(String(d.pid)); save(); sendJson(ws, seasonData(pid)); return true; }
      /* ===== 運営のプレイヤー管理（コイン・書き込み禁止・利用停止・全体お知らせ・コイン○倍） ===== */
      case 'adm_find': {
        if (!isAdmin(pid)) return true;
        const q = clip(d.q, 20).trim().toLowerCase(), qc = q.toUpperCase().replace(/[^A-Z2-9]/g, '');
        const all = [...P.values()].filter(p => !q || p.name.toLowerCase().includes(q) || (qc.length >= 4 && p.pid.includes(qc)) || (p.uid && ('@' + p.uid).includes(q)));
        all.sort((a, b) => (online(b.pid) ? 1 : 0) - (online(a.pid) ? 1 : 0) || b.lastSeen - a.lastSeen);
        sendJson(ws, { type: 'adm_found', q, list: all.slice(0, 40).map(p => ({ pid: p.pid, name: p.name, uid: p.uid || '', icon: p.icon, lv: p.lv, coins: p.coins, online: online(p.pid), where: where.get(p.pid) || '', lastSeen: p.lastSeen, admin: isAdmin(p.pid), banned: isBanned(p.pid), banUntil: (bans[p.pid] && bans[p.pid].until) || 0, muted: mutedUntil(p.pid), memo: memos[p.pid] || '' })) });
        return true;
      }
      case 'adm_coin': {
        if (!isAdmin(pid)) return true;
        const t = P.get(String(d.pid || '')); const n = typeof d.n === 'number' && Number.isFinite(d.n) ? Math.max(-1e8, Math.min(1e8, Math.round(d.n))) : 0;
        if (!t || !n) return true;
        if (online(t.pid)) toPid(t.pid, { type: 'adm_coin', n }); else { t.qcoin = (t.qcoin || 0) + n; save(); } log(pid, 'コイン', `${t.name} ${n > 0 ? '+' : ''}${n}`);
        sendJson(ws, { type: 'adm_done', message: `${t.name} さんに ${n > 0 ? '+' : ''}${n.toLocaleString('ja-JP')} コイン${online(t.pid) ? '' : '（次に来た時に届きます）'}` }); return true;
      }
      case 'adm_slot': {
        if (!isAdmin(pid)) return true;
        const t = P.get(String(d.pid || '')), what = String(d.what || '');
        if (!t || !/^(ls:(REG|BIG|SUPER)|vt:(BONUS|FREEZE|GOD))$/.test(what)) return true;
        if (!online(t.pid)) { sendJson(ws, { type: 'adm_done', message: `${t.name} さんはオフラインです` }); return true; }
        toPid(t.pid, { type: 'adm_slot', what }); log(pid, 'スロット', `${t.name} ${what}`);
        const nm: Record<string, string> = { 'ls:REG': 'LUCKY STAR の REG', 'ls:BIG': 'LUCKY STAR の BIG', 'ls:SUPER': 'LUCKY STAR の SUPER BIG', 'vt:BONUS': 'VEGAS TIGER のボーナス', 'vt:FREEZE': 'VEGAS TIGER のフリーズ', 'vt:GOD': 'VEGAS TIGER の TIGER GOD' };
        sendJson(ws, { type: 'adm_done', message: `${t.name} さんの台に ${nm[what]} を仕込みました（次のレバーで当たります）` }); return true;
      }
      case 'adm_mute': {
        if (!isAdmin(pid)) return true;
        const t = String(d.pid || ''); if (!P.has(t) || isAdmin(t)) return true;
        const days = Math.max(0, Math.min(365, Number(d.days) || 0));
        if (days) mutes[t] = Date.now() + days * 864e5; else delete mutes[t];
        saveRp(); toPid(t, { type: 'rp_muted', until: days ? mutes[t] : 0 }); log(pid, days ? '書き込み禁止' : '書き込み禁止の解除', `${P.get(t)!.name}${days ? ' ' + days + '日' : ''}`);
        sendJson(ws, { type: 'adm_done', message: days ? `${P.get(t)!.name} さんを ${days} 日 書き込み禁止にしました` : '書き込み禁止を解除しました' }); return true;
      }
      case 'adm_ban': {
        if (!isAdmin(pid)) return true;
        const t = String(d.pid || ''); if (!P.has(t) || isAdmin(t)) return true;
        const min = Math.max(0, Math.min(525600, Math.round(Number(d.min) || 0))); if (d.on) { bans[t] = { t: Date.now(), by: pid, ...(min ? { until: Date.now() + min * 60e3 } : {}) }; toPid(t, banMsg(t)); hooks.close('pid', t); } else { delete bans[t]; toPid(t, { type: 'pf_unban' }); } log(pid, d.on ? '利用停止' : '利用停止の解除', P.get(t)!.name + (d.on && min ? ' ' + min + '分' : ''));
        save(); sendJson(ws, { type: 'adm_done', message: `${P.get(t)!.name} さんを${d.on ? (min ? min + ' 分のあいだ利用停止にしました' : '利用停止にしました') : '利用停止から戻しました'}` }); return true;
      }
      case 'adm_ann': {
        if (!isAdmin(pid)) return true;
        const text = clip(d.text, 120).trim(); if (!text) return true;
        toAll({ type: 'adm_ann', text, from: me.name }); log(pid, 'お知らせ', text); return true;
      }
      case 'adm_talk': {   // 運営がアバターごと話す：全員・同じ部屋・1 人
        if (!isAdmin(pid)) return true;
        const lines = (Array.isArray(d.lines) ? d.lines : []).slice(0, 6).map((x: any) => clip(x, 70).trim()).filter(Boolean); if (!lines.length) return true;
        const act = /^(wave|talk|point|bow)$/.test(String(d.act)) ? d.act : 'talk', bx = d.me && me.look && (me.look as any).bx && typeof (me.look as any).bx === 'object' ? (me.look as any).bx : null;
        const m = { type: 'adm_talk', lines, act, look: bx ? { bx } : null }; let k = 0, to = '全員';
        if (d.to === 'room') { to = '同じ部屋'; const L = hooks.mates(ws); if (!L.includes(ws)) L.push(ws); L.forEach(w => { sendJson(w, m); k++; }); }
        else if (d.to && d.to !== 'all') { const t = P.get(String(d.to)); if (!t || !online(t.pid)) { sendJson(ws, { type: 'adm_done', message: 'その人はいまオフラインです' }); return true; } to = t.name; toPid(t.pid, m); if (t.pid !== pid) sendJson(ws, m); k = 1; }
        else { toAll(m); k = wsPid.size; }
        log(pid, 'アバターで話した', to + '：' + lines.join(' / ').slice(0, 80)); sendJson(ws, { type: 'adm_done', message: `${to}に話しました（${k} 人）` }); return true;
      }
      case 'adm_boost': {
        if (!isAdmin(pid)) return true;
        const mult = Math.max(1, Math.min(10, Math.round(Number(d.mult) || 1))), min = Math.max(0, Math.min(1440, Number(d.min) || 0));
        boost = mult > 1 && min > 0 ? { mult, until: Date.now() + min * 60e3 } : { mult: 1, until: 0 };
        log(pid, 'コイン倍率', boost.mult > 1 ? `${boost.mult}倍 ${min}分` : '終了'); toAll({ type: 'adm_boost', mult: boost.mult, until: boost.until }); return true;
      }
      case 'adm_state': { if (!isAdmin(pid)) return true; const b = boostNow(); sendJson(ws, { type: 'adm_state', mult: b.mult, until: b.until, bans: Object.keys(bans).length }); return true; }
      /* ===== 館内のようす・部屋・ゲームの停止・BGM・演出・全員へのコイン・記録 ===== */
      case 'adm_dash': {
        if (!isAdmin(pid)) return true; const now = Date.now(), all = [...P.values()], on = all.filter(p => online(p.pid));
        sendJson(ws, { type: 'adm_dash', on: on.length, total: all.length, day: all.filter(p => now - p.lastSeen < 864e5).length, week: all.filter(p => now - p.lastSeen < 7 * 864e5).length, fresh: all.filter(p => now - p.created < 864e5).length, coins: all.reduce((a, p) => a + (p.coins || 0), 0),
          who: on.slice(0, 80).map(p => ({ pid: p.pid, name: p.name, icon: p.icon, where: where.get(p.pid) || '', admin: isAdmin(p.pid) })), rooms: hooks.rooms().slice(0, 80), sys: hooks.sys(), cfg: cfgPub(), logs: logs.slice(-60).reverse(), admins: [...admins].map(a => ({ pid: a, name: P.get(a)?.name || '?', me: a === pid, online: online(a) })), bans: Object.keys(bans).filter(isBanned).map(k => ({ pid: k, name: P.get(k)?.name || '?', until: bans[k].until || 0 })) });
        return true;
      }
      case 'adm_close': { if (!isAdmin(pid)) return true; const k = String(d.kind || ''), c = clip(d.code, 40); if (k !== 'pid' && hooks.close(k, c)) { log(pid, '部屋を閉じた', k + ' ' + c); sendJson(ws, { type: 'adm_done', message: '部屋を閉じました' }); } else sendJson(ws, { type: 'adm_done', message: 'その部屋はもうありません' }); return true; }
      case 'adm_kick': {   // いまのゲームから出して、ロビーへ戻ってもらう（利用停止ではない）
        if (!isAdmin(pid)) return true; const t = P.get(String(d.pid || '')); if (!t || isAdmin(t.pid)) return true;
        hooks.close('pid', t.pid); toPid(t.pid, { type: 'adm_kick', text: clip(d.text, 80) }); log(pid, '退出させた', t.name); sendJson(ws, { type: 'adm_done', message: `${t.name} さんをロビーへ戻しました` }); return true;
      }
      case 'adm_rename': {
        if (!isAdmin(pid)) return true; const t = P.get(String(d.pid || '')); if (!t || isAdmin(t.pid)) return true; const nm = clip(d.name, 10).trim() || 'ゲスト'; if (isReservedName(nm)) return true; const was = t.name;
        t.name = nm; if (d.bio) t.bio = ''; if (online(t.pid)) toPid(t.pid, { type: 'adm_name', name: nm, bio: d.bio ? 1 : 0 }); else t.qname = nm; save(); log(pid, '名前を変更', `${was} → ${nm}`); sendJson(ws, { type: 'adm_done', message: `「${was}」を「${nm}」に変えました` }); return true;
      }
      case 'adm_memo': { if (!isAdmin(pid)) return true; const t = String(d.pid || ''); if (!P.has(t)) return true; const x = clip(d.text, 200).trim(); if (x) memos[t] = x; else delete memos[t]; save(); sendJson(ws, { type: 'adm_done', message: 'メモを保存しました' }); return true; }
      case 'adm_coinall': {
        if (!isAdmin(pid)) return true; const n = Math.round(Number(d.n) || 0); if (!(n > 0 && n <= 1e6)) return true; const why = clip(d.why, 40), who = d.all ? [...P.values()] : [...P.values()].filter(p => online(p.pid)); let k = 0;
        for (const p of who) { if (isBanned(p.pid)) continue; k++; if (online(p.pid)) toPid(p.pid, { type: 'adm_coin', n, why }); else p.qcoin = (p.qcoin || 0) + n; }
        log(pid, '全員にコイン', `${n} × ${k}人 ${why}`); sendJson(ws, { type: 'adm_done', message: `${k} 人に ${n.toLocaleString('ja-JP')} コインずつ配りました${d.all ? '（いない人には次に来た時に届きます）' : ''}` }); return true;
      }
      case 'adm_fx': { if (!isAdmin(pid)) return true; const k = String(d.kind || ''); if (!/^(hanabi|confetti|snow|sakura|coin)$/.test(k)) return true; toAll({ type: 'adm_fx', kind: k, text: clip(d.text, 40) }); log(pid, '演出', k); return true; }
      case 'adm_cfg': {
        if (!isAdmin(pid)) return true; const c = cleanCfg({ ...cfg, ...(d.cfg || {}) }); if (d.pinMin != null) { const t = clip(d.pinText, 80).trim(), m = Math.max(0, Math.min(10080, Number(d.pinMin) || 0)); c.pin = t && m ? { text: t, until: Date.now() + m * 60e3 } : null; }
        const ch = (Object.keys(c) as (keyof Cfg)[]).filter(k => JSON.stringify(c[k]) !== JSON.stringify(cfg[k])); Object.assign(cfg, c); toAll(cfgPub());
        const nm: Record<string, string> = { off: 'ゲームの停止', bgm: 'BGM', season: '季節', maint: 'メンテナンス', pin: '帯のお知らせ' }; if (ch.length) log(pid, '設定', ch.map(k => nm[k] + '：' + (k === 'off' ? Object.keys(cfg.off).join('・') || 'なし' : k === 'pin' ? cfg.pin?.text || '消した' : k === 'bgm' ? Object.entries(cfg.bgm).map(e => e.join('=')).join(' ') || '標準' : String(cfg[k]) || 'なし')).join(' / ')); return true;
      }
      case 'adm_demote': { if (!isAdmin(pid)) return true; const t = String(d.pid || ''); if (t === pid || !admins.delete(t)) return true; toPid(t, { type: 'pf_admin_off' }); log(pid, '運営から外した', P.get(t)?.name || t); notifyFriends(t); return true; }
      case 'adm_matches': { if (!isAdmin(pid)) return true; const t = P.get(String(d.pid || '')); sendJson(ws, { type: 'adm_matches', pid: d.pid, name: t ? t.name : '', matches: t ? t.matches || [] : [] }); return true; }
      /* 自分の部屋：保存・見に行く（open 0:自分だけ 1:友だち 2:だれでも） */
      case 'room_save': {
        const s = String(d.d || ''); if (s.length > 16000) return true; let o: any; try { o = JSON.parse(s); } catch (e) { return true; }
        const it = (Array.isArray(o.it) ? o.it : []).filter((a: any) => Array.isArray(a) && /^[a-z0-9]{2,10}$/.test(a[0])).slice(0, 150).map((a: any) => { const q: any[] = [a[0], ...[1, 2, 3, 4, 5].map(i => Number.isFinite(+a[i]) ? Math.round(+a[i] * 1000) / 1000 : i === 5 ? 1 : 0), /^#[0-9a-f]{6}$/i.test(a[6]) ? a[6] : '#ffffff']; if (a[7]) { const w = clip(a[7], 24); q.push(treeBad(w) ? '' : w); } return q; });
        const c: any = { v: 1, it }; for (const k of ['sz', 'wall', 'fl', 'ce', 'lp', 'out', 'open']) c[k] = num(o[k], 100); for (const k of ['wc', 'fc', 'lt']) c[k] = /^#[0-9a-f]{6}$/i.test(o[k]) ? o[k] : '#ffffff'; c.bgm = /^[a-z]{0,10}$/.test(o.bgm) ? o.bgm : '';
        (me as any).room = JSON.stringify(c); (me as any).roomOpen = num(d.open, 2); save(); return true;
      }
      case 'room_mine': { sendJson(ws, { type: 'room_mine', d: (me as any).room || '' }); return true; }
      case 'room_get': {
        const p = P.get(String(d.pid)) as any; if (!p || !p.room) { sendJson(ws, { type: 'room_err', message: 'その部屋は見つかりませんでした' }); return true; }
        if (p.pid !== pid && !isAdmin(pid) && !(p.roomOpen === 2 || (p.roomOpen === 1 && p.friends.includes(pid)))) { sendJson(ws, { type: 'room_err', message: 'この部屋は公開されていません' }); return true; }
        sendJson(ws, { type: 'room_data', pid: p.pid, name: isAdmin(p.pid) ? ADMIN_NAME : p.name, d: p.room }); return true;
      }
      case 'room_list': {
        const L = [...P.values()].filter((p: any) => p.pid !== pid && p.room && (p.roomOpen === 2 || (p.roomOpen === 1 && p.friends.includes(pid)))).map((p: any) => ({ pid: p.pid, name: isAdmin(p.pid) ? ADMIN_NAME : p.name, icon: isAdmin(p.pid) ? ADMIN_ICON : p.icon, fr: p.friends.includes(pid) ? 1 : 0, on: online(p.pid) ? 1 : 0, n: (p.room.match(/\["/g) || []).length, t: p.lastSeen }));
        L.sort((a, b) => b.fr - a.fr || b.on - a.on || b.t - a.t); sendJson(ws, { type: 'room_list', list: L.slice(0, 40) }); return true;
      }
      case 'id_list': { sendJson(ws, { type: 'id_list', list: ideas.map(m => ideaPub(m, pid)) }); return true; }
      case 'id_post': {
        const er = (message: string) => { sendJson(ws, { type: 'id_err', message }); return true; };
        const title = clip(d.title, 24).replace(/\s+/g, ' ').trim(), text = clip(d.text, 200).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), tag = IDEA_TAG.includes(d.tag) ? String(d.tag) : 'そのほか', now = Date.now();
        if (mutedUntil(pid)) return er(muteMsg(mutedUntil(pid)));
        if (title.length < 2) return er('ゲームの名前か、ひとことを2文字以上で書いてください');
        if (treeBad(title) || treeBad(text)) return er('その言葉は投稿できません（悪口・URL・電話番号など）。書き直してください');
        const mine = ideas.filter(m => m.pid === pid && jstDay(m.t) === jstDay()); if (mine.length >= 3 && !isAdmin(pid)) return er('投稿は1日3つまでです。また明日書いてください');
        if (ideas.some(m => m.pid === pid && m.title === title && m.text === text)) return er('同じ内容をもう投稿しています');
        const m: Idea = { id: ++ideaSeq, pid, name: isAdmin(pid) ? '運営' : me.name, icon: me.icon, title, text, tag, t: now, likes: [], st: 0 }; ideas.push(m); noteSay(ws, title + (text ? '：' + text : ''));
        if (ideas.length > 300) { const i = ideas.findIndex(x => x.st === 3 || x.st === 4); const [x] = ideas.splice(i >= 0 ? i : 0, 1); wsPid.forEach((_, w) => sendJson(w, { type: 'id_gone', id: x.id })); }
        ideaTell(m); sendJson(ws, { type: 'id_ok', id: m.id }); admins.forEach(a => { if (a !== pid) toPid(a, { type: 'id_new', name: m.name, title }); }); return true;
      }
      case 'id_like': { const m = ideas.find(x => x.id === Number(d.id)); if (!m || m.pid === pid) return true; const i = m.likes.indexOf(pid); if (i >= 0) m.likes.splice(i, 1); else m.likes.push(pid); ideaTell(m); return true; }
      case 'id_del': { const i = ideas.findIndex(x => x.id === Number(d.id)); if (i < 0 || (ideas[i].pid !== pid && !isAdmin(pid))) return true; const [m] = ideas.splice(i, 1); if (m.pid !== pid) log(pid, 'アイデアを消した', m.title); saveIdeas(); wsPid.forEach((_, w) => sendJson(w, { type: 'id_gone', id: m.id })); return true; }
      case 'id_set': { if (!isAdmin(pid)) return true; const m = ideas.find(x => x.id === Number(d.id)); if (!m) return true; if (d.st != null) m.st = num(d.st, 4); if (d.re != null) m.re = clip(d.re, 80).trim(); ideaTell(m); return true; }
      /* デプロイし直すとサーバーの記録は消えるので、運営の端末の控えから戻せるようにする */
      case 'id_restore': {
        if (!isAdmin(pid) || !Array.isArray(d.list)) return true; let k = 0;
        for (const x of d.list.slice(0, 300)) { const id = Number(x && x.id), title = clip(x && x.title, 24).trim(); if (!(id > 1e12 && id < Date.now() + 864e5) || title.length < 2 || ideas.some(m => m.id === id)) continue; ideas.push({ id, pid: /^[A-Z2-9]{8}$/.test(String(x.pid)) ? String(x.pid) : '', name: clip(x.name, 10) || 'ゲスト', icon: clip(x.icon, 4), title, text: clip(x.text, 200), tag: IDEA_TAG.includes(x.tag) ? x.tag : 'そのほか', t: Math.min(Date.now(), Number(x.t) || Date.now()), likes: Array.from({ length: Math.min(500, Math.max(0, Number(x.likes) | 0)) }, (_, i) => 'old' + i), st: num(x.st, 4), re: clip(x.re, 80) }); k++; }
        ideas = ideas.sort((a, b) => a.id - b.id).slice(-300); saveIdeas(); log(pid, 'アイデアを戻した', k + ' 件'); wsPid.forEach((p, w) => sendJson(w, { type: 'id_list', list: ideas.map(m => ideaPub(m, p)) })); sendJson(ws, { type: 'adm_done', message: `${k} 件のアイデアを戻しました` }); return true;
      }
      case 'tr_list': { const old = Date.now() - 150 * 864e5; sendJson(ws, { type: 'tr_list', list: tree.filter(m => m.t > old).slice(-300).map(m => treePub(m, pid)) }); return true; }
      case 'tr_post': {
        const text = clip(d.text, 60).replace(/\s+/g, ' ').trim(), kind = d.kind === 'to' ? 'to' : 'goal', to = kind === 'to' ? clip(d.to, 16).trim() : '';
        const color = num(d.color, 5), now = Date.now(), adm = isAdmin(pid);
        if (mutedUntil(pid)) { sendJson(ws, { type: 'tr_error', message: muteMsg(mutedUntil(pid)) }); return true; }
        if (text.length < 2) { sendJson(ws, { type: 'tr_error', message: 'メッセージを2文字以上書いてください' }); return true; }
        if (kind === 'to' && !to) { sendJson(ws, { type: 'tr_error', message: 'だれへのメッセージか書いてください' }); return true; }
        if (treeBad(text) || treeBad(to)) { sendJson(ws, { type: 'tr_error', message: 'その言葉はツリーに飾れません。やさしい言葉で書き直してね' }); return true; }
        const mine = tree.filter(m => m.pid === pid);
        if (!adm && mine.length && now - mine[mine.length - 1].t < 20e3) { sendJson(ws, { type: 'tr_error', message: '少し時間をおいてから書いてください' }); return true; }
        if (!adm && mine.filter(m => jstDay(m.t) === jstDay(now)).length >= 5) { sendJson(ws, { type: 'tr_error', message: 'ツリーに飾れるのは1日5枚までです' }); return true; }
        /* 宛先が @ユーザー名 か フレンドの名前なら、その人に知らせる */
        let tgt: string | undefined;
        if (to) { const u = to.replace(/^[@＠]/, '').toLowerCase(); tgt = uidOwner.get(u); if (!tgt) { const f = me.friends.map(x => P.get(x)).find(x => x && x.name === to); if (f) tgt = f.pid; } if (tgt === pid) tgt = undefined; }
        const m: TreeMsg = { id: ++treeSeq, pid, name: adm ? ADMIN_NAME : clip(me.name, 10) || 'ゲスト', icon: adm ? ADMIN_ICON : me.icon, kind, to, toPid: tgt, text, color, t: now, likes: [] };
        tree.push(m); saveTree();
        treeAll(p2 => ({ type: 'tr_new', msg: treePub(m, p2) }));
        if (tgt) toPid(tgt, { type: 'tr_to', from: m.name, text: m.text });
        return true;
      }
      case 'tr_like': {
        const m = tree.find(x => x.id === Number(d.id)); if (!m) return true;
        const i = m.likes.indexOf(pid); if (i >= 0) m.likes.splice(i, 1); else m.likes.push(pid); saveTree();
        treeAll(p2 => ({ type: 'tr_like', id: m.id, likes: m.likes.length, liked: m.likes.includes(p2) })); return true;
      }
      case 'tr_del': {
        const i = tree.findIndex(x => x.id === Number(d.id)); if (i < 0) return true;
        if (tree[i].pid !== pid && !isAdmin(pid)) return true;
        tree.splice(i, 1); saveTree(); treeAll(() => ({ type: 'tr_gone', id: Number(d.id) })); return true;
      }
      case 'rp_send': {
        const kind = (['tree', 'dm', 'say', 'profile'] as const).find(k => k === d.kind); if (!kind) return true;
        const reason = REASONS.includes(d.reason) ? String(d.reason) : 'その他', note = clip(d.note, 120);
        const today = reports.filter(r => r.by === pid && jstDay(r.t) === jstDay());
        if (today.length >= 15) { sendJson(ws, { type: 'rp_done', ok: false, message: '今日はもう通報できません。運営へのメッセージで知らせてください' }); return true; }
        let who = String(d.pid || ''), text = '', img: string | undefined, ref: number | undefined, extra: { t: number; text: string }[] | undefined;
        if (kind === 'tree') { const m = tree.find(x => x.id === Number(d.ref)); if (!m) { sendJson(ws, { type: 'rp_done', ok: false, message: 'そのメッセージはもう外されています' }); return true; } who = m.pid; ref = m.id; text = (m.kind === 'to' ? '[' + m.to + ' へ] ' : '[来年への意気込み] ') + m.text; }
        else if (kind === 'dm') {
          const c = convs.get(ckey(pid, who)); const mine = c ? c.msgs.filter(m => m.from === who) : [];
          if (!mine.length) { sendJson(ws, { type: 'rp_done', ok: false, message: '通報できるメッセージが見つかりませんでした' }); return true; }
          const m = mine.find(x => x.id === Number(d.ref)) || mine[mine.length - 1]; ref = m.id; text = m.text || (m.img ? '（画像）' : ''); img = m.img;
          extra = mine.slice(-10).map(x => ({ t: x.t, text: x.text || (x.img ? '（画像）' : '') }));
        } else { const t = P.get(who); if (!t) return true; text = '名前：' + t.name + (t.uid ? '（@' + t.uid + '）' : '') + '\nひとこと：' + (t.bio || ''); extra = (sayLog.get(who) || []).slice(); }
        if (!who || who === pid) return true;
        if (reports.some(r => r.status === 'open' && r.by === pid && r.kind === kind && r.who === who && r.ref === ref)) { sendJson(ws, { type: 'rp_done', ok: true, message: 'すでに通報を受け付けています' }); return true; }
        const t = P.get(who);
        reports.push({ id: ++rpSeq, t: Date.now(), by: pid, byName: me.name, kind, who, whoName: t ? t.name : '?', whoUid: t && t.uid, ref, text: clip(text, 600), img, extra, reason: reason + (note ? '：' + note : ''), status: 'open' });
        saveRp(); tellAdmins();
        sendJson(ws, { type: 'rp_done', ok: true, message: '通報を受け付けました。運営が内容を確かめます' }); return true;
      }
      case 'rp_list': { if (!isAdmin(pid)) return true; sendJson(ws, { type: 'rp_list', list: reports.slice().sort((a, b) => (a.status === b.status ? b.t - a.t : a.status === 'open' ? -1 : 1)).slice(0, 120).map(r => Object.assign({}, r, { muted: mutedUntil(r.who), count: reports.filter(x => x.who === r.who).length })), mutes: Object.keys(mutes).filter(k => mutedUntil(k)).map(k => ({ pid: k, name: P.get(k)?.name || '?', until: mutes[k] })) }); return true; }
      case 'rp_act': {
        if (!isAdmin(pid)) return true;
        const r = reports.find(x => x.id === Number(d.id)); const act = String(d.act || '');
        if (act === 'unmute') { delete mutes[String(d.pid || '')]; saveRp(); toPid(String(d.pid || ''), { type: 'rp_muted', until: 0 }); }
        else if (r) {
          if (act === 'remove' || act === 'mute') {
            if (r.kind === 'tree') { const i = tree.findIndex(x => x.id === r.ref); if (i >= 0) { tree.splice(i, 1); saveTree(); treeAll(() => ({ type: 'tr_gone', id: r.ref })); } }
            if (r.kind === 'dm') { const c = convs.get(ckey(r.by, r.who)); if (c) { c.msgs = c.msgs.filter(m => m.id !== r.ref); saveMsgs(); } }
          }
          if (act === 'mute') { const days = Math.max(1, Math.min(365, Number(d.days) || 1)); mutes[r.who] = Math.max(mutedUntil(r.who), Date.now()) + days * 864e5; toPid(r.who, { type: 'rp_muted', until: mutes[r.who] }); }
          r.status = 'done'; r.action = act === 'mute' ? '書き込み禁止 ' + (Number(d.days) || 1) + '日' + (r.kind === 'tree' || r.kind === 'dm' ? '・メッセージを外した' : '') : act === 'remove' ? 'メッセージを外した' : '問題なし'; r.doneAt = Date.now();
          /* 同じ人・同じ内容への他の通報もまとめて片付ける */
          reports.forEach(x => { if (x !== r && x.status === 'open' && x.who === r.who && x.kind === r.kind && x.ref === r.ref) { x.status = 'done'; x.action = r.action; x.doneAt = r.doneAt; } });
          saveRp();
        }
        tellAdmins(); sendJson(ws, { type: 'rp_acted' }); return true;
      }
      case 'dm_list': { sendJson(ws, { type: 'dm_list', list: dmList(pid) }); return true; }
      case 'dm_get': {
        const o = String(d.pid || ''); if (!P.has(o)) return true;
        const c = convs.get(ckey(pid, o)); const msgs = c ? c.msgs : [];
        if (c && msgs.length) { c.read[pid] = msgs[msgs.length - 1].id; saveMsgs(); }
        sendJson(ws, { type: 'dm_thread', with: pub(P.get(o)!), msgs, canSend: canDM(pid, o) });
        return true;
      }
      case 'dm_send': {
        const o = String(d.to || '');
        if (!canDM(pid, o)) { sendJson(ws, { type: 'pf_error', message: 'フレンドか運営にだけメッセージを送れます' }); return true; }
        if (mutedUntil(pid) && !isAdmin(o)) { sendJson(ws, { type: 'pf_error', message: muteMsg(mutedUntil(pid)) + '（運営へのメッセージは送れます）' }); return true; }
        const m: DM = { id: ++dmSeq, from: pid, t: Date.now() };
        if (typeof d.text === 'string' && d.text.trim()) m.text = d.text.slice(0, 500);
        if (typeof d.img === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(d.img) && d.img.length < 450000) m.img = d.img;
        if (d.gift && typeof d.gift === 'object') {
          if (!isAdmin(pid)) { sendJson(ws, { type: 'pf_error', message: 'ギフトコードは運営だけが送れます' }); return true; }
          const g = d.gift; m.gift = { brand: clip(g.brand, 30), amount: clip(g.amount, 20), code: clip(g.code, 80), pin: clip(g.pin, 40), note: clip(g.note, 120) };
          if (!m.gift.code) return true;
        }
        if (!m.text && !m.img && !m.gift) return true;
        const k = ckey(pid, o); const c = convs.get(k) || { msgs: [], read: {} }; convs.set(k, c);
        c.msgs.push(m); if (c.msgs.length > 100) c.msgs.splice(0, c.msgs.length - 100);
        c.read[pid] = m.id; saveMsgs();
        sendJson(ws, { type: 'dm_new', with: o, msg: m });
        socks.get(pid)?.forEach(w => { if (w !== ws) sendJson(w, { type: 'dm_new', with: o, msg: m }); });
        toPid(o, { type: 'dm_new', with: pid, from: pub(me), msg: m, unread: unreadTotal(o) });
        return true;
      }
      case 'dm_read': { const o = String(d.pid || ''); const c = convs.get(ckey(pid, o)); if (c && c.msgs.length) { c.read[pid] = c.msgs[c.msgs.length - 1].id; saveMsgs(); } return true; }
      case 'fr_invite': {
        const f = String(d.pid || ''); if (!me.friends.includes(f)) return true;
        if (!online(f)) { sendJson(ws, { type: 'fr_error', message: 'その人はいまオフラインです' }); return true; }
        toPid(f, { type: 'fr_invite', from: pub(me), game: clip(d.game, 12), code: clip(d.code, 6) });
        sendJson(ws, { type: 'fr_invited', to: f });
        return true;
      }
    }
    return true;
  }
  function onClose(ws: WebSocket) {
    const pid = wsPid.get(ws); if (!pid) return; wsPid.delete(ws);
    const s = socks.get(pid); if (s) { s.delete(ws); if (!s.size) { socks.delete(pid); const p = P.get(pid); if (p) { p.lastSeen = Date.now(); save(); } notifyFriends(pid); } }
  }
  /* 対戦の部屋に入るとき：見た目・アイコン・レベルを添える */
  const metaOf = (ws: WebSocket) => { const pid = wsPid.get(ws); const p = pid ? P.get(pid) : undefined; return p ? { pid: p.pid, icon: isAdmin(p.pid) ? ADMIN_ICON : p.icon, lv: isAdmin(p.pid) ? 0 : p.lv, look: p.look, admin: isAdmin(p.pid) || undefined } : null; };
  return { setHooks: (h: Hooks) => { hooks = h; }, isOff: (id: string) => !!cfg.off[id], maint: () => !!cfg.maint, handle, onClose, metaOf, recordMatch, noteSay, isMutedWs: (ws: WebSocket) => { const p = wsPid.get(ws); return !!p && !!mutedUntil(p); }, isAdminWs: (ws: WebSocket) => { const p = wsPid.get(ws); return !!p && isAdmin(p); }, isBannedWs: (ws: WebSocket) => { const p = wsPid.get(ws); return !!p && isBanned(p); }, pidOfToken: (t: string) => tokenPid.get(t), pidOfWs: (ws: WebSocket) => wsPid.get(ws) };
}
