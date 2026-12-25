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
  /* ---- ショップで買う武器（price：タワーのコイン） ---- */
  lmg: { slot: 0, price: 3000, name: 'ライトマシンガン', note: '60発で撃ち続ける。重くて足がおそい', type: 'gun', auto: 1, dmg: 13, head: 1.5, rate: 11, mag: 60, reload: 3.0, spread: .7, move: 1.5, bloom: .18, max: 3.4, ads: .18, fov: 52, near: 20, far: 42, min: .6, kick: [.9, .34], snd: 'lmg', speed: .9, stat: [55, 85, 75] },
  dmr: { slot: 0, price: 4000, name: 'マークスマン', note: '1発ずつ重い。2発で頭、3発でたおせる', type: 'gun', auto: 0, dmg: 38, head: 2.1, rate: 3.2, mag: 10, reload: 2.0, spread: 1.6, move: 2.2, bloom: .55, max: 4, ads: .02, fov: 30, glass: 1, near: 40, far: 80, min: .85, kick: [2.6, .45], snd: 'dmr', speed: .97, stat: [80, 40, 90] },
  deagle: { slot: 1, price: 2500, name: 'ハンドキャノン', note: '拳銃なのに1発が大きい（7発）', type: 'gun', auto: 0, dmg: 52, head: 2.1, rate: 1.7, mag: 7, reload: 1.7, spread: .35, move: 1.6, bloom: 1.1, max: 3.4, ads: .05, fov: 54, near: 18, far: 40, min: .6, kick: [4.2, .6], snd: 'deagle', speed: 1.02, stat: [85, 30, 65] },
  mpistol: { slot: 1, price: 2000, name: 'マシンピストル', note: '押しっぱなしで連射できる拳銃', type: 'gun', auto: 1, dmg: 9, head: 1.5, rate: 16, mag: 24, reload: 1.25, spread: 1.0, move: .5, bloom: .2, max: 3.6, ads: .5, fov: 60, near: 9, far: 22, min: .45, kick: [.55, .32], snd: 'mpistol', speed: 1.06, stat: [35, 100, 35] },
  axe: { slot: 2, price: 1800, name: 'オノ', note: '重い一撃。右クリックで飛びこみ斬り', type: 'melee', auto: 1, dmg: 58, rate: 1.4, range: 2.7, arc: 55, alt: 'dash', altcd: 4.2, knock: 6, snd: 'chop', speed: 1.12, stat: [85, 40, 10] },
  stim: { slot: 3, price: 1500, name: 'スティム', note: 'HPを40回復（2本）', type: 'heal', heal: 40, count: 2, rate: .9, stat: [0, 45, 0] },
};
/* バトロワ：銃を持っていない枠。買う物でも選ぶ物でもない */
Object.defineProperty(W, 'none', { value: { id: 'none', slot: 9, name: '素手', note: '', type: 'none', rate: 1, stat: [0, 0, 0] }, enumerable: false });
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
  subway: { name: '地下鉄ホーム', top: '#1a1e26', mid: '#2a3038', low: '#14181e', glow: '#dfe8ff', fog: ['#1a1e24', 40, 200] },
  forest: { name: '森のキャンプ場', top: '#3f8ae0', mid: '#cfe8f4', low: '#8ab07a', glow: '#fff4d8', fog: ['#cfe2e8', 50, 320] },
  moon: { name: '月面基地', top: '#000004', mid: '#0a0c18', low: '#14161e', glow: '#ffffff', fog: ['#0a0b12', 80, 500] },
  mall: { name: 'ショッピングモール', top: '#cfe0f4', mid: '#eef2f6', low: '#d8d4cc', glow: '#ffffff', fog: ['#e8ecf0', 60, 300] },
  onsen: { name: '湯けむり温泉街', top: '#3a3f7a', mid: '#e89a86', low: '#5a4a6a', glow: '#ffc890', fog: ['#b08494', 45, 300] },
  factory: { name: '廃工場', wide: true, top: '#4a6a9a', mid: '#f2b07a', low: '#7a6a60', glow: '#ffe2b8', fog: ['#d8b496', 70, 320] },
  town: { name: '住宅街', wide: true, top: '#5a9ae8', mid: '#d8ecfa', low: '#9ab88a', glow: '#fff8e8', fog: ['#d8e8f2', 70, 340] },
  yunagi: { name: 'ゆうなぎモール', wide: true, top: '#3a7ac8', mid: '#bcdcec', low: '#8a8478', glow: '#fff4e2', fog: ['#c8dce6', 90, 420] },
  yuuen: { name: '夜の遊園地', wide: true, top: '#0c0f38', mid: '#3a2f74', low: '#1a1640', glow: '#b8c8ff', fog: ['#2a2658', 60, 420] },
};
/* ボットの強さ（ゆるい順）。react：見つけてから撃つまで（秒）、err：ねらいのずれ（度）、settle：ねらいが落ち着くまで、turn：振り向く速さ、
   head：頭をねらう割合、strafe：左右に動く・跳ぶ・すべる多さ、dmg：与えるダメージの倍率、burst：連射する長さと休み、smart：先読み（隠れた所をねらって待つ・弾を残して持ち替え） */
export const DIFF = [
  { name: 'かんたん', react: .6, err: 4.2, settle: .95, turn: 5.5, head: .08, strafe: .45, dmg: .7, burst: [.3, .6], smart: 0 },
  { name: 'ふつう', react: .34, err: 2.4, settle: .6, turn: 9, head: .22, strafe: .8, dmg: .95, burst: [.55, .3], smart: .4 },
  { name: 'むずかしい', react: .2, err: 1.35, settle: .38, turn: 14, head: .42, strafe: 1, dmg: 1, burst: [.95, .15], smart: .8 },
  { name: '鬼', react: .12, err: .72, settle: .22, turn: 22, head: .62, strafe: 1.15, dmg: 1.1, burst: [1.5, .06], smart: 1 },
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
