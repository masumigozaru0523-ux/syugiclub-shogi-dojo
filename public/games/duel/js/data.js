// Every weapon is data. Damage values assume 100 HP.
export const HP = 100;
export const W = {
  ar: { slot: 0, name: 'アサルトライフル', note: 'どの距離でも戦える万能銃', type: 'gun', auto: 1, dmg: 14, head: 1.6, rate: 10, mag: 30, reload: 1.7, spread: .5, move: 1.2, bloom: .22, max: 3, ads: .12, fov: 52, near: 22, far: 45, min: .65, kick: [.85, .28], snd: 'ar', stat: [55, 75, 80] },
  smg: { slot: 0, name: 'サブマシンガン', note: '近距離で最速。動きながら撃てる', type: 'gun', auto: 1, dmg: 10, head: 1.5, rate: 15, mag: 36, reload: 1.35, spread: 1.1, move: .5, bloom: .16, max: 3.6, ads: .6, fov: 60, near: 10, far: 26, min: .5, kick: [.5, .3], snd: 'smg', speed: 1.07, stat: [40, 100, 40] },
  shotgun: { slot: 0, name: 'ショットガン', note: 'くっつけば2発でたおせる', type: 'gun', auto: 0, dmg: 10, pellets: 8, head: 1.25, rate: 1.25, mag: 6, reload: 1.9, spread: 3.6, move: .3, bloom: 0, max: 4, ads: 2.7, fov: 62, near: 8, far: 22, min: .2, kick: [4.2, .6], snd: 'shotgun', stat: [95, 25, 20] },
  sniper: { slot: 0, name: 'スナイパー', note: '頭に当てれば一撃', type: 'gun', auto: 0, dmg: 80, head: 2.5, rate: .8, mag: 5, reload: 2.2, spread: 4.5, move: 4, bloom: 0, max: 8, ads: 0, fov: 20, scope: 1, near: 99, far: 100, min: 1, kick: [5, .5], snd: 'sniper', speed: .94, stat: [100, 15, 100] },
  rocket: { slot: 0, name: 'ロケットランチャー', note: '足元をねらえ。爆風で高く飛べる', type: 'rocket', auto: 0, dmg: 80, splash: 72, radius: 4.6, head: 1, rate: 1, mag: 3, reload: 2.4, spread: .2, move: .4, bloom: 0, max: 1, ads: .1, fov: 60, vel: 32, kick: [4, .4], snd: 'rocket', speed: .94, stat: [95, 20, 60] },
  pistol: { slot: 1, name: 'ハンドガン', note: '連射できる頼れる相棒', type: 'gun', auto: 0, dmg: 20, head: 1.7, rate: 6, mag: 14, reload: 1.1, spread: .45, move: .8, bloom: .5, max: 3, ads: .15, fov: 58, near: 16, far: 36, min: .6, kick: [1.3, .35], snd: 'pistol', speed: 1.05, stat: [50, 60, 55] },
  revolver: { slot: 1, name: 'リボルバー', note: '1発が重い。3発でたおせる', type: 'gun', auto: 0, dmg: 42, head: 2, rate: 2.2, mag: 6, reload: 1.8, spread: .25, move: 1.4, bloom: .9, max: 3, ads: .05, fov: 54, near: 22, far: 45, min: .65, kick: [3.4, .5], snd: 'revolver', speed: 1.03, stat: [75, 35, 75] },
  katana: { slot: 2, name: 'カタナ', note: '右クリックで一気にダッシュ斬り', type: 'melee', auto: 1, dmg: 40, rate: 2.4, range: 2.9, arc: 50, alt: 'dash', altcd: 3.5, knock: 3, snd: 'slash', speed: 1.18, stat: [70, 60, 10] },
  hammer: { slot: 2, name: 'ハンマー', note: '右クリックで大ジャンプ叩きつけ', type: 'melee', auto: 1, dmg: 70, rate: 1.05, range: 3, arc: 60, alt: 'slam', altcd: 5, knock: 11, snd: 'swing', speed: 1.1, stat: [90, 25, 10] },
  grenade: { slot: 3, name: 'グレネード', note: '投げて1.6秒後に爆発（2個）', type: 'throw', splash: 92, radius: 5.4, fuse: 1.6, count: 2, rate: 1.4, stat: [95, 20, 45] },
  medkit: { slot: 3, name: '回復キット', note: 'HPを60回復（1回）', type: 'heal', heal: 60, count: 1, rate: .7, stat: [0, 30, 0] },
  smoke: { slot: 3, name: 'スモーク', note: '煙で相手の視界をふさぐ（2個）', type: 'throw', fuse: .9, count: 2, rate: 1.4, stat: [0, 30, 45] },
};
for (const k in W) W[k].id = k;
export const SLOTS = ['メイン', 'サブ', '近接', 'ユーティリティ'];
export const bySlot = i => Object.values(W).filter(w => w.slot === i);
export const DEFAULT_LOADOUT = ['ar', 'pistol', 'katana', 'grenade'];

export const MAPS = {
  rooftop: { name: 'サンセット屋上', top: '#4a4fa8', mid: '#ff9d7a', low: '#6b4a86', glow: '#ffd08a', fog: ['#c98a9c', 60, 420] },
  harbor: { name: 'コンテナ港', top: '#2d8be6', mid: '#bfe6ff', low: '#5fb4dd', glow: '#fff4cf', fog: ['#b9dff5', 90, 560] },
  shrine: { name: '桜の神社', top: '#5b93ea', mid: '#ffe1ea', low: '#a8c98a', glow: '#fff0d8', fog: ['#e6dfee', 70, 460] },
  alley: { name: 'ネオン横丁', top: '#070a26', mid: '#3a1f5e', low: '#120a22', glow: '#ff6ac8', fog: ['#24183c', 45, 260] },
  yard: { name: '雪の貨物ヤード', top: '#8a9cb8', mid: '#dfe6ef', low: '#eef2f6', glow: '#ffffff', fog: ['#dfe6ef', 40, 260] },
  temple: { name: '砂漠の遺跡', top: '#3f8ae0', mid: '#f4dcae', low: '#d8b98a', glow: '#fff0c8', fog: ['#f0dcb4', 60, 420] },
};
export const DIFF = [
  { name: 'かんたん', react: .75, err: 5.2, settle: 1.1, turn: 4.5, head: .05, strafe: .35, dmg: .6, burst: [.25, .7] },
  { name: 'ふつう', react: .46, err: 3.1, settle: .8, turn: 7, head: .15, strafe: .65, dmg: .85, burst: [.4, .4] },
  { name: 'むずかしい', react: .3, err: 1.9, settle: .55, turn: 10, head: .3, strafe: .9, dmg: 1, burst: [.7, .22] },
  { name: '鬼', react: .2, err: 1.05, settle: .35, turn: 15, head: .5, strafe: 1, dmg: 1, burst: [1.2, .1] },
];
export const MODES = [
  { id: 'duel', name: '1 vs 1', note: '5ラウンド先取', team: 1 },
  { id: 'team', name: '2 vs 2', note: '味方AIと組む', team: 2 },
  { id: 'range', name: '射撃練習', note: '的がすぐ復活', team: 0 },
  { id: 'online', name: 'オンライン', note: '人と 1 vs 1', team: 1 },
];
export const SKINS = [
  { name: 'スタンダード', need: 0, Body: '#f2f4f8', Accent: '#ff7a1a', Glow: '#38e1ff' },
  { name: 'オーシャン', need: 1, Body: '#2176e8', Accent: '#ffffff', Glow: '#7dffea' },
  { name: 'サクラ', need: 3, Body: '#ff9ec4', Accent: '#ffffff', Glow: '#ffe17d' },
  { name: 'ライム', need: 6, Body: '#1f232d', Accent: '#b4ff2e', Glow: '#b4ff2e' },
  { name: 'ゴールド', need: 10, Body: '#f5b829', Accent: '#3a2410', Glow: '#fff2a8', metal: .9 },
];
export const BOT_NAMES = ['ハヤテ', 'ツバサ', 'コタロウ', 'ミナト', 'レイ', 'ヒビキ', 'アカネ', 'ジン'];
