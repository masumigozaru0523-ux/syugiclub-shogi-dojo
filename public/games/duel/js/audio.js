// All sound is synthesised: no samples. Buses: master <- sfx, music (slider value squared).
let ac, master, sfx, music, noise, listener = { x: 0, z: 0, yaw: 0 }, vol = { sfx: .8, music: .45 };
export function initAudio() {
  if (ac) { ac.resume?.(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .15;
  master = ac.createGain(); master.gain.value = .75; master.connect(lim).connect(ac.destination);
  sfx = ac.createGain(); sfx.connect(master); music = ac.createGain(); music.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVol(vol.sfx, vol.music); startMusic();
}
export function setVol(s, m) { vol = { sfx: s, music: m }; if (!ac) return; sfx.gain.value = s * s; music.gain.value = m * m * .55; }
export function setListener(x, z, yaw) { listener = { x, z, yaw }; }
function out(pos, g = 1) {
  const G = ac.createGain(); let v = g, pan = 0;
  if (pos) {
    const dx = pos.x - listener.x, dz = pos.z - listener.z, d = Math.hypot(dx, dz);
    v *= 1 / (1 + d * d * .006); if (d > .5) pan = (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / d * .8;
  }
  G.gain.value = v;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); G.connect(p).connect(sfx); } else G.connect(sfx);
  return G;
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
  ar: (o, t) => { N(o, t, .16, 5200, 500, .8); T(o, t, .11, 190, 48, .8); N(o, t, .03, 7000, 4000, .5, 'highpass'); N(o, t + .03, .28, 1300, 200, .14); },
  smg: (o, t) => { N(o, t, .1, 4200, 700, .55); T(o, t, .07, 240, 70, .5); N(o, t, .02, 8000, 5000, .3, 'highpass'); },
  shotgun: (o, t) => { N(o, t, .34, 3600, 180, 1.2); T(o, t, .24, 140, 34, 1.2); N(o, t + .05, .5, 900, 120, .35); S.rack(o, t + .34); },
  sniper: (o, t) => { N(o, t, .3, 8000, 260, 1.2); T(o, t, .28, 170, 32, 1.2); N(o, t + .08, 1.0, 1500, 120, .32); S.rack(o, t + .5); },
  rocket: (o, t) => { N(o, t, .55, 900, 2600, .7, 'bandpass', .6); T(o, t, .35, 120, 40, .9); },
  pistol: (o, t) => { N(o, t, .13, 4800, 600, .7); T(o, t, .1, 230, 60, .65); },
  revolver: (o, t) => { N(o, t, .26, 5200, 260, 1); T(o, t, .2, 170, 40, 1); N(o, t + .04, .5, 1100, 150, .2); },
  rack: (o, t) => { N(o, t, .05, 2600, 1400, .3, 'bandpass', 3); N(o, t + .11, .06, 1800, 900, .36, 'bandpass', 3); },
  slash: (o, t) => { N(o, t, .2, 1200, 5200, .5, 'bandpass', 1.6); T(o, t, .12, 1900, 2600, .04, 'triangle'); },
  swing: (o, t) => { N(o, t, .3, 300, 1300, .7, 'bandpass', 1.3); },
  thud: (o, t) => { T(o, t, .2, 130, 38, 1); N(o, t, .12, 1200, 200, .6); },
  boom: (o, t) => { T(o, t, .6, 110, 24, 1.6); N(o, t, .9, 2600, 70, 1.5); N(o, t, .08, 6000, 2000, .6, 'highpass'); },
  hit: (o, t) => { T(o, t, .06, 1250, 900, .32, 'square'); N(o, t, .03, 5000, 3000, .2, 'highpass'); },
  head: (o, t) => { T(o, t, .14, 2100, 1900, .34, 'triangle'); T(o, t + .03, .16, 3150, 2900, .24, 'triangle'); },
  kill: (o, t) => { [660, 880, 1320].forEach((f, i) => T(o, t + i * .055, .22, f, f, .24, 'triangle')); },
  hurt: (o, t) => { T(o, t, .13, 210, 90, .6, 'sawtooth'); N(o, t, .09, 900, 300, .5); },
  step: (o, t) => { N(o, t, .07, 700 + Math.random() * 300, 180, .16); },
  jump: (o, t) => { N(o, t, .12, 500, 1300, .16, 'bandpass', 1); },
  land: (o, t) => { N(o, t, .12, 600, 120, .34); T(o, t, .08, 110, 50, .25); },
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
const last = {};
export function play(n, pos, g = 1) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
  if (t - (last[n] || 0) < .018) return; last[n] = t; S[n]?.(out(pos, g), t);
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
