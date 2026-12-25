// 音：銃・足音などはその場で合成。一部は Kenney の効果音(CC0)。曲は assets/bgm の mp3。master <- sfx, music（つまみの 2 乗）
let deck = null, synth = false, want = null;
let ac, master, sfx, music, noise, listener = { x: 0, z: 0, yaw: 0 }, vol = { sfx: .8, music: .45 };
export function initAudio() {
  if (ac) { ac.resume?.(); deck?.unlock(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .15;
  master = ac.createGain(); master.gain.value = .75; master.connect(lim).connect(ac.destination);
  sfx = ac.createGain(); sfx.connect(master); music = ac.createGain(); music.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVol(vol.sfx, vol.music); loadSamples(); if (window.YGDeck) { deck = window.YGDeck({ ctx: () => ac, out: () => music, bad: () => { if (!synth) { synth = true; startMusic(); } } }); deck.unlock(); const w = want; want = undefined; w && setMusic(w[0], w[1]); } else { synth = true; startMusic(); }
}
export function setVol(s, m) { vol = { sfx: s, music: m }; if (!ac) return; sfx.gain.value = s * s; music.gain.value = m * m * .55; }
export function setListener(x, z, yaw) { listener = { x, z, yaw }; }
/* 距離で音を小さく・こもらせる。kind：'gun'（遠くまで聞こえる）・'step'（足音：近くでよく聞こえ、遠いと消える）・その他 */
const GUNS = new Set(['ar', 'smg', 'shotgun', 'sniper', 'rocket', 'pistol', 'revolver', 'lmg', 'dmr', 'deagle', 'mpistol', 'boom']);
const STEPS = new Set(['gulp', 'cloth', 'zip', 'draw', 'splash', 'step', 'land', 'jump', 'slide', 'magout', 'magin', 'empty']);
function out(pos, g = 1, kind = '') {
  const G = ac.createGain(); let v = g, pan = 0, cut = 0, d = 0;
  if (pos) {
    const dx = pos.x - listener.x, dz = pos.z - listener.z; d = Math.hypot(dx, dz);
    if (kind === 'gun') { v *= Math.max(.16, 1 / (1 + (d / 15) ** 2)); cut = d > 8 ? Math.max(1400, 16000 / (1 + (d - 8) * .09)) : 0; }
    else if (kind === 'step') { v *= d > 34 ? 0 : 1 / (1 + (d / 7) ** 2) * (1 - d / 34); cut = d > 6 ? Math.max(2200, 9000 - d * 200) : 0; }
    else v *= 1 / (1 + d * d * .006);
    if (d > .5) pan = (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / d * .9;
  }
  G.gain.value = v; let tail = G;
  if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .5; G.connect(f); tail = f; }
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); tail.connect(p).connect(sfx); } else tail.connect(sfx);
  G.dist = d; return G;
}
function N(o, t, dur, f0, f1, g, type = 'lowpass', q = .8) {
  const s = ac.createBufferSource(); s.buffer = noise; s.playbackRate.value = .85 + Math.random() * .3;
  const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const e = ac.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(f).connect(e).connect(o); s.start(t, Math.random() * .6, dur + .02);
}
function T(o, t, dur, f0, f1, g, type = 'sine') {
  const s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const e = ac.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(e).connect(o); s.start(t); s.stop(t + dur + .02);
}
const S = {
  /* 銃の音：「パン」（高い音）＋「ドン」（低い胴の音）＋「バリッ」（スマホでも聞こえる中くらいの音）＋ 残響 */
  lmg: (o, t) => { N(o, t, .2, 4200, 380, .9); T(o, t, .14, 150, 40, .95); N(o, t, .05, 2600, 1200, .45, 'bandpass', 1.2); N(o, t + .04, .32, 1100, 160, .18); },
  dmr: (o, t) => { N(o, t, .03, 9000, 5000, .6, 'highpass'); N(o, t, .22, 6200, 300, 1.05); T(o, t, .2, 160, 36, 1.05); N(o, t, .06, 2400, 1100, .5, 'bandpass', 1.3); N(o, t + .06, .7, 1400, 140, .26); },
  deagle: (o, t) => { N(o, t, .03, 8000, 4000, .55, 'highpass'); N(o, t, .3, 4400, 200, 1.15); T(o, t, .26, 130, 30, 1.2); N(o, t, .07, 2000, 900, .5, 'bandpass', 1.2); N(o, t + .05, .6, 1000, 130, .26); },
  mpistol: (o, t) => { N(o, t, .08, 5200, 900, .5); T(o, t, .05, 300, 90, .4); N(o, t, .03, 3000, 1600, .35, 'bandpass', 1.4); N(o, t, .015, 9000, 6000, .25, 'highpass'); },
  ar: (o, t) => { N(o, t, .16, 5200, 500, .8); T(o, t, .11, 190, 48, .8); N(o, t, .04, 2800, 1300, .4, 'bandpass', 1.2); N(o, t, .03, 7000, 4000, .5, 'highpass'); N(o, t + .03, .28, 1300, 200, .14); },
  smg: (o, t) => { N(o, t, .1, 4200, 700, .55); T(o, t, .07, 240, 70, .5); N(o, t, .03, 3200, 1500, .32, 'bandpass', 1.3); N(o, t, .02, 8000, 5000, .3, 'highpass'); },
  shotgun: (o, t) => { N(o, t, .34, 3600, 180, 1.2); T(o, t, .24, 140, 34, 1.2); N(o, t + .05, .5, 900, 120, .35); S.rack(o, t + .34); },
  sniper: (o, t) => { N(o, t, .3, 8000, 260, 1.2); T(o, t, .28, 170, 32, 1.2); N(o, t + .08, 1.0, 1500, 120, .32); S.rack(o, t + .5); },
  rocket: (o, t) => { N(o, t, .55, 900, 2600, .7, 'bandpass', .6); T(o, t, .35, 120, 40, .9); },
  pistol: (o, t) => { N(o, t, .13, 4800, 600, .7); T(o, t, .1, 230, 60, .65); N(o, t, .04, 2600, 1200, .4, 'bandpass', 1.2); N(o, t + .03, .25, 1200, 180, .12); },
  revolver: (o, t) => { N(o, t, .26, 5200, 260, 1); T(o, t, .2, 170, 40, 1); N(o, t + .04, .5, 1100, 150, .2); },
  rack: (o, t) => { N(o, t, .05, 2600, 1400, .3, 'bandpass', 3); N(o, t + .11, .06, 1800, 900, .36, 'bandpass', 3); },
  slash: (o, t) => { N(o, t, .2, 1200, 5200, .5, 'bandpass', 1.6); T(o, t, .12, 1900, 2600, .04, 'triangle'); },
  chop: (o, t) => { N(o, t, .28, 240, 1100, .8, 'bandpass', 1.2); N(o, t + .02, .2, 600, 2400, .25, 'bandpass', 2); },
  swing: (o, t) => { N(o, t, .3, 300, 1300, .7, 'bandpass', 1.3); },
  thud: (o, t) => { T(o, t, .2, 130, 38, 1); N(o, t, .12, 1200, 200, .6); },
  boom: (o, t) => { T(o, t, .6, 110, 24, 1.6); N(o, t, .9, 2600, 70, 1.5); N(o, t, .08, 6000, 2000, .6, 'highpass'); },
  hit: (o, t) => { T(o, t, .06, 1250, 900, .32, 'square'); N(o, t, .03, 5000, 3000, .2, 'highpass'); },
  head: (o, t) => { T(o, t, .14, 2100, 1900, .34, 'triangle'); T(o, t + .03, .16, 3150, 2900, .24, 'triangle'); },
  kill: (o, t) => { [660, 880, 1320].forEach((f, i) => T(o, t + i * .055, .22, f, f, .24, 'triangle')); },
  hurt: (o, t) => { T(o, t, .13, 210, 90, .6, 'sawtooth'); N(o, t, .09, 900, 300, .5); },
  /* 足音：かかとの「コツ」（中高音：スマホでも聞こえる）＋ 低い「トン」＋ こすれる音 */
  step: (o, t) => { const k = .85 + Math.random() * .3; N(o, t, .045, 2400 * k, 1300, .34, 'bandpass', 1.6); N(o, t, .09, 650 * k, 160, .4); T(o, t, .06, 120 * k, 60, .22); N(o, t + .03, .08, 3600, 2000, .08, 'bandpass', .8); },
  jump: (o, t) => { N(o, t, .12, 500, 1300, .2, 'bandpass', 1); N(o, t, .04, 2000, 1200, .2, 'bandpass', 1.4); },
  land: (o, t) => { N(o, t, .12, 600, 120, .45); T(o, t, .08, 110, 50, .3); N(o, t, .05, 2200, 1200, .3, 'bandpass', 1.4); },
  slide: (o, t) => { N(o, t, .5, 2200, 500, .26, 'bandpass', .7); },
  magout: (o, t) => { N(o, t, .06, 1800, 900, .34, 'bandpass', 2.5); }, magin: (o, t) => { N(o, t, .05, 1200, 600, .4, 'bandpass', 2); S.rack(o, t + .14); },
  empty: (o, t) => N(o, t, .03, 3200, 2600, .3, 'bandpass', 4),
  swap: (o, t) => N(o, t, .1, 900, 2200, .16, 'bandpass', 1.4),
  pin: (o, t) => { T(o, t, .05, 2600, 2400, .12, 'triangle'); N(o, t + .08, .16, 500, 1400, .24, 'bandpass', 1); },
  bounce: (o, t) => { T(o, t, .06, 900, 600, .2, 'triangle'); },
  smoke: (o, t) => N(o, t, 1.3, 3800, 900, .4, 'highpass'),
  heal: (o, t) => { [523, 659, 784, 1046].forEach((f, i) => T(o, t + i * .08, .28, f, f, .16)); },
  ui: (o, t) => T(o, t, .05, 880, 1100, .12, 'triangle'), big: (o, t) => { T(o, t, .16, 440, 880, .2, 'triangle'); N(o, t, .12, 1000, 4000, .14, 'bandpass', 1); },
  beep: (o, t) => T(o, t, .13, 620, 620, .22, 'square'), go: (o, t) => { T(o, t, .4, 1240, 1240, .22, 'square'); },
  win: (o, t) => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => T(o, t + i * .1, .32, f, f, .22, 'triangle')); },
  lose: (o, t) => { [440, 392, 330, 262].forEach((f, i) => T(o, t + i * .16, .36, f, f * .98, .2, 'triangle')); },
};
/* ===== Kenney の効果音（CC0）。読み込めなかった時は、合成の音で鳴らす ===== */
const SMP = {}, SM = { ui: ['click', .5], swap: ['weapon', .42], pin: ['pick', .7], crack: ['glass', .8], chest: ['latch', .7], crate: ['crate', .7], legend: ['ok', .6] };
function loadSamples() { for (const f of new Set(Object.values(SM).map(q => q[0]))) fetch('../../assets/sfx/' + f + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n))).then(b => { SMP[f] = b; }).catch(() => { }); }
function smp(o, t, n) { const q = SM[n], b = q && SMP[q[0]]; if (!b) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = q[1]; s.connect(g).connect(o); s.start(t); return true; }
/* ===== バトロワ専用の音 ===== */
Object.assign(S, {
  chest: (o, t) => { smp(o, t, 'chest'); N(o, t, .32, 420, 1100, .26, 'bandpass', 5); T(o, t + .02, .3, 190, 300, .12, 'sawtooth'); [784, 988, 1175, 1568, 1976].forEach((f, i) => { T(o, t + .22 + i * .06, .5, f, f, .13, 'triangle'); T(o, t + .22 + i * .06, .35, f * 2, f * 2, .04); }); },
  supply: (o, t) => { smp(o, t, 'crate'); [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => T(o, t + .12 + i * .07, .6, f, f, .16, 'triangle')); N(o, t + .5, .7, 5000, 9000, .06, 'bandpass', 2); },
  plane: (o, t) => { for (const [f, g] of [[92, .3], [138, .18], [185, .1]]) { const a = ac.createOscillator(), e = ac.createGain(), l = ac.createBiquadFilter(); a.type = 'sawtooth'; a.frequency.setValueAtTime(f * 1.12, t); a.frequency.linearRampToValueAtTime(f * .84, t + 3); l.type = 'lowpass'; l.frequency.value = 700; e.gain.setValueAtTime(.001, t); e.gain.linearRampToValueAtTime(g, t + 1.3); e.gain.linearRampToValueAtTime(.001, t + 3); a.connect(l).connect(e).connect(o); a.start(t); a.stop(t + 3.05); } [880, 1174].forEach((f, i) => T(o, t + .2 + i * .22, .4, f, f, .14, 'triangle')); },
  gulp: (o, t) => { N(o, t, .05, 3000, 1500, .3, 'bandpass', 3); for (let i = 0; i < 4; i++) { const u = t + .22 + i * .27; T(o, u, .11, 210 + i * 18, 460 + i * 30, .3); N(o, u, .08, 700, 1500, .12, 'bandpass', 4); } },
  cloth: (o, t) => { for (let i = 0; i < 5; i++) N(o, t + i * .24, .17, 1700 + (i % 2) * 900, 2800, .2, 'bandpass', 1.1); },
  zip: (o, t) => { smp(o, t, 'chest'); N(o, t + .1, .32, 1500, 6000, .22, 'bandpass', 4); for (let i = 0; i < 4; i++) N(o, t + .6 + i * .5, .16, 1500, 2500, .16, 'bandpass', 1.2); },
  shield: (o, t) => { [392, 587, 784, 1175].forEach((f, i) => { T(o, t + i * .07, .5, f, f * 1.01, .15); T(o, t + i * .07, .4, f * 1.005, f, .1, 'triangle'); }); N(o, t, .5, 1200, 7000, .1, 'bandpass', 2); },
  zoom: (o, t) => { T(o, t, .4, 220, 1320, .2, 'sawtooth'); N(o, t, .45, 700, 6000, .24, 'bandpass', 1.4); },
  crack: (o, t) => { if (!smp(o, t, 'crack')) for (let i = 0; i < 6; i++) T(o, t + i * .022, .16, 2600 + Math.random() * 3000, 1800, .1, 'triangle'); N(o, t, .22, 8000, 2600, .4, 'highpass'); T(o, t, .2, 880, 330, .16, 'triangle'); },
  draw: (o, t) => { for (let i = 0; i < 7; i++) N(o, t + i * .075 + Math.random() * .02, .035, 900 + i * 130, 700, .14 + i * .012, 'bandpass', 6); T(o, t, .6, 95, 150, .06, 'sawtooth'); },
  bow: (o, t) => { T(o, t, .34, 178, 122, .5, 'triangle'); T(o, t, .16, 356, 250, .22, 'triangle'); N(o, t, .05, 2600, 900, .4, 'bandpass', 1.5); N(o, t + .02, .3, 3200, 900, .16, 'bandpass', 2); },
  stick: (o, t) => { N(o, t, .05, 2200, 700, .5, 'bandpass', 2); T(o, t, .1, 330, 170, .35, 'triangle'); T(o, t + .03, .22, 118, 112, .14, 'square'); },
  pulse: (o, t) => { T(o, t, .5, 60, 300, .8); T(o, t, .34, 900, 120, .28, 'triangle'); N(o, t, .5, 300, 3800, .5, 'bandpass', .8); T(o, t + .08, .5, 1400, 500, .07); },
  brolly: (o, t) => { N(o, t, .1, 500, 2400, .55, 'bandpass', .9); T(o, t + .03, .16, 150, 70, .5); N(o, t + .1, .5, 1400, 500, .18, 'bandpass', .8); T(o, t + .12, .4, 1318, 1318, .06, 'triangle'); },
  spring: (o, t) => { T(o, t, .34, 160, 720, .4, 'triangle'); T(o, t + .05, .3, 240, 1080, .16); N(o, t, .22, 500, 3000, .24, 'bandpass', 1); },
  ring: (o, t) => { for (let i = 0; i < 2; i++) { T(o, t + i * .62, .5, 370, 740, .22, 'sawtooth'); T(o, t + i * .62, .5, 372, 744, .16, 'square'); } T(o, t, 1.3, 70, 46, .5); },
  zap: (o, t) => { for (let i = 0; i < 4; i++) N(o, t + i * .035, .04, 5200 - i * 800, 1800, .34, 'bandpass', 3); T(o, t, .16, 120, 70, .4, 'sawtooth'); },
  streak: (o, t) => { [659, 880, 1109, 1318].forEach((f, i) => { T(o, t + i * .065, .42, f, f, .2, 'triangle'); T(o, t + i * .065, .3, f * 1.5, f * 1.5, .07, 'sawtooth'); }); T(o, t, .3, 110, 55, .6); },
  legend: (o, t) => { smp(o, t, 'legend'); [1046, 1318, 1568, 2093].forEach((f, i) => T(o, t + i * .05, .5, f, f, .07)); },
  splash: (o, t) => { N(o, t, .3, 1800, 500, .5, 'bandpass', .7); N(o, t + .05, .45, 4800, 1500, .16, 'highpass'); },
  down: (o, t) => { T(o, t, .7, 330, 82, .4, 'sawtooth'); N(o, t, .3, 900, 160, .5); T(o, t + .1, .5, 70, 40, .7); },
  few: (o, t) => { T(o, t, .9, 98, 62, 1); N(o, t, .3, 900, 200, .3); [440, 660].forEach((f, i) => T(o, t + .08 + i * .14, .5, f, f, .16, 'triangle')); },
});
/* 鳴りっぱなしの音（風・バスのエンジン・リングの外のビリビリ）：大きさと高さだけを変える */
const AMB = {};
export function amb(k, v, p = 1) {
  if (!ac || ac.state !== 'running') return; let a = AMB[k];
  if (!a) { if (v < .01) return; const g = ac.createGain(); g.gain.value = 0; g.connect(sfx); const f = ac.createBiquadFilter(); f.connect(g); a = AMB[k] = { g, f, s: [], z: 0 };
    if (k === 'engine') { f.type = 'lowpass'; f.frequency.value = 420; for (const [q, w] of [[54, .5], [81.5, .3], [108.7, .22]]) { const s = ac.createOscillator(), e = ac.createGain(); s.type = 'sawtooth'; s.frequency.value = q; e.gain.value = w; s.connect(e).connect(f); s.start(); a.s.push(s); } const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; n.playbackRate.value = .3; const e = ac.createGain(); e.gain.value = .5; n.connect(e).connect(f); n.start(); }
    else { const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; n.playbackRate.value = k === 'wind' ? .7 : 1; f.type = 'bandpass'; f.Q.value = k === 'wind' ? .7 : 3; f.frequency.value = k === 'wind' ? 700 : 2600; n.connect(f); n.start(); } }
  if (Math.abs(a.z - v) < .004 && a.p === p) return; a.z = v; a.p = p; a.g.gain.setTargetAtTime(v, ac.currentTime, .18); if (k === 'wind') a.f.frequency.setTargetAtTime(420 + 900 * p, ac.currentTime, .25); if (k === 'engine') a.s.forEach((s, i) => s.frequency.setTargetAtTime([54, 81.5, 108.7][i] * p, ac.currentTime, .3));
}
export function ambOff() { for (const k in AMB) amb(k, 0); }
/* ===== 曲 ===== key: menu / wait / duel / calm / fight / final / win / lose / none */
const SONG = { menu: ['arena', .8], wait: ['br_wait', .9], duel: ['br_fight', .7], range: ['arena', .5], calm: ['br_calm', .55], fight: ['br_fight', .75], final: ['br_final', .85], win: ['br_win', 1.15, 1], lose: ['br_lose', 1.05, 1] };
export function setMusic(k, fade) { try { if (localStorage.getItem('yugi-bgm-on') === '0') k = 'none'; } catch { } if (!deck) { want = [k, fade]; return; } const q = SONG[k]; if (!q) { deck.play(null, { fade: fade ?? 1 }); return; } deck.play('../../assets/bgm/' + q[0] + '.mp3', { vol: q[1], once: !!q[2], keep: k === 'calm' || k === 'fight', fade: fade ?? (q[2] ? .25 : 1.4) }); }
const last = {};
export function play(n, pos, g = 1) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
  const kind = GUNS.has(n) ? 'gun' : STEPS.has(n) ? 'step' : '';
  const key = pos && kind ? n + (pos.x * 7 + pos.z | 0) : n;                 /* ちがう人の音は同時に鳴らせる */
  if (t - (last[key] || 0) < .018) return; last[key] = t;
  const o = out(pos, g, kind); if (!((n === 'ui' || n === 'swap' || n === 'pin') && smp(o, t, n))) S[n]?.(o, t);
  /* 遠くの銃声：少しおくれて返ってくる響き（どこで撃っているかわかるように） */
  if (kind === 'gun' && pos && o.dist > 12) { const e = out(pos, g * Math.min(.5, o.dist / 60), 'gun'); N(e, t + .09 + o.dist * .002, .55, 900, 140, .3); }
}
// --- music: layered 8-bar loop; drums and lead join when a fight is on
let intensity = 0, step = 0, next = 0;
export const setIntensity = v => { intensity = v; };
const BASS = [45, 45, 41, 43], CH = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]], LEAD = [76, 0, 72, 74, 0, 72, 69, 0, 76, 0, 79, 76, 74, 0, 72, 0];
const hz = m => 440 * 2 ** ((m - 69) / 12);
function startMusic() {
  next = ac.currentTime + .1;
  setInterval(() => {
    if (ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const b = (step >> 4) % 4, s = step % 16, t = next;
      if (s % 4 === 2 || s % 8 === 0) T(music, t, .2, hz(BASS[b]), hz(BASS[b]), .42, 'triangle');
      if (s % 4 === 2) for (const n of CH[b]) T(music, t, .22, hz(n), hz(n), .07, 'sawtooth');
      if (intensity) {
        if (s % 4 === 0) T(music, t, .16, 150, 40, .8); if (s % 8 === 4) N(music, t, .14, 3000, 900, .35, 'bandpass', .7); if (s % 2 === 0) N(music, t, .035, 9000, 8000, .12, 'highpass');
      } else if (s % 8 === 0) T(music, t, .14, 120, 45, .45);
      const l = LEAD[(s + (b % 2) * 3) % 16]; if (l && (intensity || b > 1)) T(music, t, .17, hz(l), hz(l), .085, 'square');
      step++; next += 60 / (intensity ? 132 : 108) / 4;
    }
  }, 90);
}

/* どこをさわっても音の準備をする（自動再生が止められている iPad・iPhone のため） */
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => initAudio(), { capture: true });
