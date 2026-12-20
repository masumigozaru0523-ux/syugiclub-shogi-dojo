// オクトパスランのBGM。音源ファイルは使わず、太鼓・三味線ふうの弦・笛・低音をその場で合成して鳴らす
const N = n => 440*2**((n-69)/12);
// 曲のもと。16分音符で1小節16個。数字は音階の何番目か、'.'は休み。音階は都節(レ ミ♭ ソ ラ シ♭)
const SCALE = [0,1,5,7,8], deg = (d,root) => root+SCALE[((d%5)+5)%5]+12*Math.floor(d/5);
const P = s => s.replace(/\s/g,'').split('').map(c => c==='.'?null:c>='a'?c.charCodeAt(0)-87:+c); // 0-9,a-f
const SONGS = {
  prep:{ bpm:112, root:50, don:['x.......x.......','x.......x...x.x.'], ka:['....o.......o...'], hat:0, bass:[0,0,3,4], bassP:'x.......x..x....', pluck:['0..2..3.....2...','5..4..3...2.....'], flute:null, vol:.7 },
  play:{ bpm:172, root:50, don:['x..x..x...x..x..','x..x..x.x.x.xxx.'], ka:['....o.......o..o','....o..o....o.oo'], hat:1, bass:[0,0,4,3,0,0,1,4], bassP:'x.xx.x.xx.x.x.xx', pluck:['5.5.67.5..4.3...','5.5.67.8..7.6...','a.a.98.7..6.8...','7.6.5.4.3.4.5...'], flute:['a.....9.8...7...','8...7...5.......','a.....b.c...b...','a...8...a.......'], vol:1 },
  night:{ bpm:138, root:47, don:['x.....x...x.....','x.....x...x..x..'], ka:['........o.......','........o.....o.'], hat:.5, bass:[0,1,0,4], bassP:'x...x.x...x.x...', pluck:['0..1..5...6.....','5..1..0.........','0..1..6...5.....','8..7..6..5..1...'], flute:['5.......6...5...','................','8.......7...6...','5...............'], vol:.95, dark:1 },
  king:{ bpm:186, root:45, don:['x.x.x.xxx.x.x.xx','x.xxx.x.xxx.xxxx'], ka:['....o..o....o.o.'], hat:1, bass:[0,0,1,1,0,0,4,3], bassP:'xxx.xxx.xxx.xx.x', pluck:['5555.6.5.5.4.5..','8888.7.6.6.5.6..','aaaa.b.a.a.8.7..','7.8.a.8.7.6.5.4.'], flute:['5...5...6...8...','a.......8...6...','c...b...a...8...','a...............'], vol:1 },
  rest:{ bpm:112, root:50, don:['x...............'], ka:['................'], hat:0, bass:[0,3], bassP:'x...............', pluck:['0.2.3.5.7.......','................'], flute:null, vol:.6 } };
export function createMusic(getAc) {
  let ac = null, bus = null, duck = null, noise = null, mode = '', next = 0, step = 0, vol = .75, hurry = false, src = null, srcGain = null, kind = 'own'; const strings = new Map(), user = { day:null, night:null };
  function ready() { const a = getAc(); if (!a) return false; if (a === ac) return true; ac = a; bus = ac.createGain(); bus.gain.value = vol*vol; const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; duck = ac.createGain(); duck.connect(c).connect(bus).connect(ac.destination);
    noise = ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const d = noise.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1; strings.clear(); return true; }
  const env = (t,g,len,to) => { const a = ac.createGain(); a.gain.setValueAtTime(g,t); a.gain.exponentialRampToValueAtTime(.0006,t+len); a.connect(to||duck); return a; };
  const osc = (type,f,t,len,to) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f,t); o.connect(to); o.start(t); o.stop(t+len+.03); return o; };
  const nz = (t,len,g,type,f,q=1) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(t,g,len)); s.start(t,Math.random()*.5,len+.05); };
  // 弦をはじく音(カープラス・ストロング)。高さごとに1回だけ作って使い回す
  function string(n) { if (strings.has(n)) return strings.get(n); const R = ac.sampleRate, L = Math.round(R/N(n)), b = ac.createBuffer(1,R*.9|0,R), d = b.getChannelData(0); let m = 0; for (let i=0;i<d.length;i++) { if (i<L) d[i] = (Math.random()*2-1)*(i<L*.5?1:.55); else d[i] = (d[i-L]*.62+d[i-L+1]*.38)*.9945; m = Math.max(m,Math.abs(d[i])); } for (let i=0;i<d.length;i++) d[i] = Math.tanh(d[i]/m*1.7)*.8*(1-i/d.length); strings.set(n,b); return b; }
  const pluck = (n,t,g) => { const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = string(n); a.gain.value = g; s.connect(a).connect(duck); s.start(t); nz(t,.02,g*.35,'bandpass',2600,2); };
  const don = (t,g) => { const o = osc('sine',150,t,.34,env(t,g,.34)); o.frequency.exponentialRampToValueAtTime(52,t+.13); nz(t,.05,g*.35,'lowpass',900); };
  const ka = (t,g) => { nz(t,.07,g,'bandpass',1900,1.4); osc('triangle',410,t,.05,env(t,g*.5,.05)); };
  const bass = (n,t,len,g) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(950,t); f.frequency.exponentialRampToValueAtTime(190,t+len); f.connect(env(t,g,len)); osc('sawtooth',N(n),t,len,f); osc('square',N(n)*.5,t,len,f); };
  const flute = (n,t,len,g) => { const a = ac.createGain(); a.gain.setValueAtTime(.0006,t); a.gain.linearRampToValueAtTime(g,t+.04); a.gain.setValueAtTime(g,t+len*.7); a.gain.linearRampToValueAtTime(.0006,t+len); a.connect(duck); const o = osc('triangle',N(n)*.97,t,len,a); o.frequency.linearRampToValueAtTime(N(n),t+.05); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.6; lg.gain.value = N(n)*.011; l.connect(lg).connect(o.frequency); l.start(t+.12); l.stop(t+len+.03); nz(t,len*.5,g*.10,'bandpass',N(n)*2,3); };
  function at(i,t,S,len) { const bar = i/16|0, q = i%16, pat = a => a[bar%a.length][q], half = bar%16 >= 8;
    if (pat(S.don)==='x') don(t,q?.62:.85); if (pat(S.ka)==='o') ka(t,.28); if (S.hat && (q%2===0||S.hat===1&&hurry)) nz(t,q%4===2?.07:.025,.07*S.hat,'highpass',7000);
    if (S.bassP[q]==='x') bass(deg(S.bass[bar%S.bass.length],S.root-12),t,len*1.7,.2);
    const p = P(S.pluck[bar%S.pluck.length])[q]; if (p!=null) { pluck(deg(p,S.root+12),t,.34); if (half&&!S.dark) pluck(deg(p+2,S.root+12),t+.012,.16); }
    if (S.flute&&half) { const f = P(S.flute[bar%S.flute.length]), v = f[q]; if (v!=null) { let k = 1; while (q+k<16&&f[q+k]==null&&k<8) k++; flute(deg(v,S.root+(S.dark?12:12)),t,len*k*.95,.15); } }
    if (S.dark&&q===0&&bar%4===0) { const g = ac.createGain(); g.gain.setValueAtTime(.0006,t); g.gain.linearRampToValueAtTime(.06,t+len*16); g.gain.linearRampToValueAtTime(.0006,t+len*60); g.connect(duck); for (const x of [0,1,7]) osc('sine',N(S.root+x+12),t,len*60,g); } }
  const stopFile = () => { if (!src) return; const s = src, g = srcGain; src = null; g.gain.setTargetAtTime(0,ac.currentTime,.15); s.stop(ac.currentTime+.8); };
  const fileFor = m => kind!=='file' || !['play','night','king'].includes(m) ? null : m==='night' ? user.night||user.day : user.day||user.night;
  const api = { set(m) { if (m === mode) return; mode = m; step = 0; next = 0; hurry = false; if (ac) stopFile(); }, get mode() { return mode; },
    tick(left=99) { if (!mode || kind==='off' || !ready()) return; const b = fileFor(mode); if (b) { if (!src) { src = ac.createBufferSource(); srcGain = ac.createGain(); srcGain.gain.value = .7; src.buffer = b; src.loop = true; src.connect(srcGain).connect(bus); src.start(); } return; }
      if (src) stopFile(); const S = SONGS[mode]; hurry = left<21; duck.gain.value = S.vol*.8; const len = 60/S.bpm/4/(hurry?1.1:1); if (next < ac.currentTime) next = ac.currentTime+.06; while (next < ac.currentTime+.3) { at(step++,next,S,len); next += len; } },
    stop() { mode = ''; if (ac) stopFile(); }, volume(v) { vol = v; if (bus) bus.gain.setTargetAtTime(v*v,ac.currentTime,.03); }, kind(k) { kind = k; if (ac) stopFile(); next = 0; },
    async file(slot,f) { const a = getAc() || new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,44100,44100); user[slot] = await a.decodeAudioData(await f.arrayBuffer()); if (ac) stopFile(); } };
  return api; }
