import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import { W, HP, SLOTS, bySlot, DEFAULT_LOADOUT, MAPS, DIFF, MODES, SKINS, BOT_NAMES } from './data.js';
import { World } from './world.js';
import { FX } from './fx.js';
import { Rig, paint } from './rig.js';
import { Sim, Actor } from './sim.js';
import { Bot } from './bot.js';
import { View } from './view.js';
import { initAudio, play, setVol, setListener, setIntensity, setMusic, ambOff } from './audio.js';
import { NET } from './net.js';
import { Royale } from './royale.js';
import { buildBR, BR_DEF } from './brmap.js';
import { BigWorld } from './brworld.js';
import { buildScene } from './brscene.js';
import { addModels, RAR } from './items.js';
import { Scope } from './scope.js';
const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
const TO = 5, ROUND = 90, TEAMC = ['#2f7bff', '#ff4f3e', '#35c2ff', '#ff8a2b'];

// ---------- saved per browser
const SAVE = 'yugi-duel-v1';   /* 実戦タワーの保存の名前にそろえた（前の 'gachi-duel-v1' も読み込む） */
const PHONE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const cfg = { load: DEFAULT_LOADOUT.slice(), mode: 0, map: 'rooftop', diff: 1, skin: 0, wins: 0, sens: 1, fov: 95, sfx: .8, mus: .45, q: 1, shake: 1 };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(SAVE) || localStorage.getItem('gachi-duel-v1') || '{}')); } catch { }
cfg.load = cfg.load.map((id, i) => W[id]?.slot === i ? id : DEFAULT_LOADOUT[i]); if (!MAPS[cfg.map]) cfg.map = 'rooftop';
if (PHONE && !cfg.qSet) cfg.q = 0;   /* スマホは、自分で画質を変えるまでは「低」 */
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(cfg)); } catch { } };

// ---------- 実戦タワー（B1F 地下アリーナ）とのつなぎ：名前を受け取り、試合の結果を知らせてコインをもらう
const TOWER = window.parent !== window, QS = new URLSearchParams(location.search), MYNAME = (QS.get('n') || '').replace(/[<>&"]/g, '').slice(0, 12) || 'あなた';
export const REWARD = (win, mode, diff, a) => mode === 3 ? (win ? 120 : 20 + 5 * a) : mode === 2 ? 0 : win ? Math.round([40, 80, 150, 300][diff] * (mode === 1 ? .8 : 1)) : 10 + 5 * a;
addEventListener('message', e => { if (e.source !== window.parent || !e.data || e.data.type !== 'duel_paid') return; const el = document.querySelector('#coin'); if (el) { el.textContent = `🪙 +${e.data.add} 枚（いま ${e.data.coins.toLocaleString()} 枚）`; el.classList.remove('hide'); } });
// ---------- renderer
/* スマホ（指で操作する端末）は軽い設定：アンチエイリアスなし・影は小さく・画質は「低」から */
const canvas = $('#c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: !PHONE, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false; renderer.info.autoReset = false;
const camera = new THREE.PerspectiveCamera(70, 1, .05, 1200); let pr = 1;
function quality() { pr = [.7, 1, Math.min(devicePixelRatio, 2)][cfg.q]; renderer.setPixelRatio(pr); if (env) env.sun.castShadow = cfg.q > 0; resize(); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (view) { view.cam.aspect = w / h; view.cam.updateProjectionMatrix(); } }
addEventListener('resize', resize);

// ---------- assets
const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tl = new THREE.TextureLoader(); let done = 0; const total = 11;
const tick = () => $('#load')?.style.setProperty('--p', Math.min(100, ++done / total * 100) + '%');
const tex = async (u, srgb = true) => { const t = await tl.loadAsync('assets/' + u); if (srgb) t.colorSpace = THREE.SRGBColorSpace; tick(); return t; };
// Models ship as standard embedded glTF (JSON). Packing them into GLB in memory avoids fetching a data: URI, which the page's security policy may block.
const pack = j => {
  const raw = atob(j.buffers[0].uri.split(',')[1]), bl = raw.length + 3 & ~3; delete j.buffers[0].uri; let t = new TextEncoder().encode(JSON.stringify(j)); const tl = t.length + 3 & ~3, out = new ArrayBuffer(28 + tl + bl), d = new DataView(out), u = new Uint8Array(out);
  [0x46546c67, 2, out.byteLength, tl, 0x4e4f534a].forEach((v, i) => d.setUint32(i * 4, v, true)); u.fill(32, 20, 20 + tl); u.set(t, 20); d.setUint32(20 + tl, bl, true); d.setUint32(24 + tl, 0x004e4942, true); for (let i = 0, o = 28 + tl; i < raw.length; i++) u[o + i] = raw.charCodeAt(i); return out;
};
/* 軽量化：モデルは バイナリの .glb で配る（base64 の JSON より 25% 小さく、文字列の展開もいらない）。.glb が無ければ前の形式を読む */
const glb = async n => { let r = await fetch(`assets/${n}.glb`), buf; if (r.ok) buf = await r.arrayBuffer(); else { r = await fetch(`assets/${n}.gltf.json`); if (!r.ok) throw Error(n + ' ' + r.status); buf = pack(await r.json()); } const g = await gl.parseAsync(buf, ''); tick(); return g.scene; };
let R = null; const rbuf = [];   // オンラインの相手と、届いた位置の記録
const TILES = ['panel', 'plaster', 'plank', 'stone', 'grass', 'window', 'brick', 'conc', 'metalp', 'tiles', 'asph', 'rock', 'dirt', 'hex'];
let guns = {}, fighter, arm, tiles = {}, env = null, view = null, sim, fx, me, rigs = [], state = 'load', match = null, menuRig;
const cache = {}, scene = new THREE.Scene();

const SKY = { uniforms: { t: { value: new THREE.Color() }, m: { value: new THREE.Color() }, l: { value: new THREE.Color() }, g: { value: new THREE.Color() }, s: { value: V() } }, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 t,m,l,g,s;varying vec3 d;void main(){vec3 n=normalize(d);float h=n.y;vec3 c=h>0.?mix(m,t,pow(smoothstep(0.,.75,h),.6)):mix(m,l,smoothstep(0.,-.35,h));float k=max(dot(n,normalize(s)),0.);c+=g*(pow(k,8.)*.28+pow(k,60.)*.5+smoothstep(.9985,.9992,k)*2.);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' };
/* 作り直したステージ（d.kit）：模様は全ステージ共通の assets/dt_*.webp、色は頂点の色、空と電灯の光は頂点に焼いた _gi を使う */
const LOWQ = PHONE || !!window.YG_LOW, KM = {"plain2":["plain",0.55,0.05,1,"nr"],"stucco":["plain",0.95,0,0,"nr"],"tilesB":["panel",0.16,0.05,0,"n"],"clear2":[null,0.1,0,0,""],"leafc":[null,0.8,0,1,""],"wet":["asph",0.32,0.1,0,"nr"],"panel":["panel",0.8,0,0,"n"],"stone":["stone",0.92,0,0,"n"],"plaster":["plaster",0.9,0,0,"nr"],"wood":["wood",0.8,0,0,"nr"],"plain":["plain",0.55,0.05,0,"nr"],"gloss":[null,0.22,0.05,0,""],"metal":["steel",0.42,0.55,0,"nr"],"chrome":["steel",0.25,0.9,0,"nr"],"brick":["brick",0.9,0,0,"n"],"conc":["conc",0.9,0,0,"nr"],"checker":["metalp",0.5,0.45,0,"nr"],"tiles":["tiles",0.28,0,0,"n"],"asph":["asph",0.95,0,0,"nr"],"rock":["rock",0.95,0,0,"nr"],"dirt":["dirt",1,0,0,"nr"],"hex":["hex",0.45,0.1,0,"n"],"grass":["grass",1,0,0,"nr"],"sand":["sandy",1,0,0,"nr"],"block":["block",0.9,0,0,"nr"],"rust":["rust",0.8,0.25,0,"nr"],"cloth":["cloth",0.95,0,1,"n"],"snow":["sandy",0.85,0,0,"nr"],"matte":[null,0.85,0,0,""],"glass":[null,0.06,0.35,1,""],"clear":[null,0.05,0,1,""],"neon":[null,1,0,0,""],"leaf":["leaf",0.85,0,1,""],"leafP":["leafP",0.85,0,1,""],"blade":["blade",0.95,0,1,""],"hazard":["hazard",0.7,0,0,""],"water":[null,0.05,0.25,0,""],"far":[null,1,0,0,""],"farwin":["window",1,0,0,""],"grate":["grate",0.5,0.5,1,""]}, kitTex = {}, kitMat = {};
const kt = (n, srgb) => kitTex[n] ||= tl.loadAsync(`assets/dt_${n}.webp`).then(t => { t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LOWQ ? 2 : 8; return t; });
async function kitMaterial(name, lvl, et) {
  const far = name.startsWith('far_'), k = name.replace('far_', ''), [t, r, me, ds, has] = KM[k] || [null, .8, 0, 0, '']; const o = { name, vertexColors: true, side: ds ? THREE.DoubleSide : THREE.FrontSide };
  if (t) o.map = t === 'window' ? tiles.window : await kt(t + '_c', true); if (/leaf|blade|grate/.test(k)) o.alphaTest = .42; if (k === 'clear') { o.transparent = true; o.opacity = .26; o.depthWrite = false; }
  const basic = far || k === 'neon', low = LOWQ && !/glass|water|chrome/.test(k); let m;
  if (basic) m = new THREE.MeshBasicMaterial(o); else if (low) m = new THREE.MeshLambertMaterial(o);
  else { m = new THREE.MeshStandardMaterial({ ...o, roughness: r, metalness: me, envMap: et, envMapIntensity: 1 }); if (has.includes('n')) { m.normalMap = await kt(t + '_n'); m.normalScale.set(.8, .8); } if (has.includes('r')) { m.roughnessMap = await kt(t + '_r'); m.roughness = Math.min(1, r * 1.25); } }
  if (name === 'far_neon') m.fog = false;
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*vColor.rgb*2.2;');
    if (basic) return;
    s.vertexShader = s.vertexShader.replace('#include <common>', 'attribute vec4 _gi;varying vec3 vGI;\n#include <common>').replace('#include <begin_vertex>', 'vGI=_gi.rgb;\n#include <begin_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', 'varying vec3 vGI;\n#include <common>').replace('#include <lights_fragment_maps>', `vec3 gi_=vGI*vGI*4.;irradiance+=gi_*PI;${low ? '' : `\n#include <lights_fragment_maps>\niblIrradiance=vec3(0.);radiance*=min(1.3,dot(gi_,vec3(.3333))/${lvl.toFixed(3)});`}`);
  };
  m.customProgramCacheKey = () => 'kit' + basic + low + lvl; return m;
}
async function loadMap(id) {
  if (!cache[id]) {
    const d = await (await fetch(`assets/${id}.json`)).json(), [g, lm] = d.custom ? [await glb(d.custom + (d.kit && LOWQ ? '_lite' : '')), null] : await Promise.all([glb(`map_${id}`), tex(`${id}_light.webp`)]); if (lm) { lm.flipY = false; lm.channel = 1; lm.anisotropy = 4; }
    const th = MAPS[id], root = new THREE.Group(), sky = new THREE.ShaderMaterial({ ...SKY, uniforms: THREE.UniformsUtils.clone(SKY.uniforms) }); const u = sky.uniforms; u.t.value.set(th.top); u.m.value.set(th.mid); u.l.value.set(th.low); u.g.value.set(th.glow); u.s.value.set(...d.sun.dir);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), sky); dome.renderOrder = -1; root.add(dome, g);
    const ms = new Map(), TX = { floor: 'panel', stone: 'stone', wall: 'plaster', wood: 'plank', metal: 'plaster', grass: 'grass', roof: 'plank', teamA: 'plaster', teamB: 'plaster', trim: 'plaster', bg_tower: 'window', bg_tower2: 'window', brick: 'brick', conc: 'conc', metalp: 'metalp', tiles: 'tiles', asph: 'asph', rock: 'rock', dirt: 'dirt', hex: 'hex' };
    const txOf = n => TX[n] || TX[n.replace(/\d+$/, '')];   /* brick2 なども brick の模様（色だけちがう） */
    if (d.kit) g.traverse(o => { if (o.isMesh) { const n = o.material.name, far = /^far_/.test(n); o.castShadow = !far && !/neon|clear|water|blade|tiles_f/.test(n); o.receiveShadow = !far && n !== 'neon'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.updateMatrix(); } });
    /* 持ちこみのモデル（ゆうなぎモール など）：モデルの材質をそのまま使う。ガラスは半透明、葉は切り抜き、光る物は影を落とさない */
    else if (d.custom) g.traverse(o => {
      if (!o.isMesh) return; const m = o.material, n = m.name || '', far = /^far_/.test(o.name);
      if (!ms.has(m)) { ms.set(m, 1); if (o.geometry.attributes.color) m.vertexColors = true; if (n === 'glass') { m.transparent = true; m.opacity = .28; m.depthWrite = false; } if (n === 'decal') { m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; } if (/leaf|blade/.test(n)) { m.alphaTest = .5; m.transparent = false; } for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 4; }
      o.castShadow = !far && !/glass|neon|glow|lamp|decal|sign|leaf|blade|wire|^ad$/.test(n); o.receiveShadow = !far && n !== 'glass'; o.matrixAutoUpdate = false; o.updateMatrix();
    });
    else g.traverse(o => {
      if (!o.isMesh) return; const bg = /^bg/.test(o.name) || /^bg/.test(o.material.name) || o.parent?.name === 'bg', n = o.material.name; let m = ms.get(n);
      if (!m) {
        const glow = /^neon/.test(n), map = txOf(n) && !(bg && id !== 'rooftop' && id !== 'alley' && txOf(n) === 'window') && !(bg && (id === 'yard' || id === 'temple')) ? tiles[txOf(n)] : null;
        m = glow ? new THREE.MeshBasicMaterial({ color: o.material.color.clone().multiplyScalar(1.25) }) : new THREE.MeshLambertMaterial({ color: o.material.color, map });
        if (bg) { m.emissive = o.material.color.clone(); m.emissiveIntensity = n === 'bg_cloud' ? .62 : id === 'rooftop' ? .4 : .42; if (map) m.emissiveMap = map; } else if (!glow) { m.lightMap = lm; m.lightMapIntensity = d.light * Math.PI; }
        m.name = n; ms.set(n, m);
      }
      o.material = m; o.castShadow = !bg; o.receiveShadow = !bg; o.matrixAutoUpdate = false; o.updateMatrix();
    });
    const sun = new THREE.DirectionalLight(d.sun.color, d.sun.power); const sd = V(...d.sun.dir).normalize(); sun.position.copy(sd).multiplyScalar(60); sun.castShadow = true; sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048); const c = sun.shadow.camera, hx = d.half[0] + 6, hz = d.half[1] + 9; c.left = -hx; c.right = hx; c.top = hz; c.bottom = -hz; c.near = 10; c.far = 140; sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; root.add(sun);
    const es = sky.clone(); es.uniforms.m.value.lerp(new THREE.Color('#e8ecff'), .45); es.uniforms.t.value.lerp(new THREE.Color('#e8ecff'), .25); const ps = new THREE.Scene(), pd = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), es); ps.add(pd); const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: g.getObjectByName('arena') ? '#8f8a90' : '#999' })); floor.position.y = -6; ps.add(floor);
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const pm = new THREE.PMREMGenerator(renderer), et = pm.fromScene(ps, .03).texture; renderer.toneMapping = tm;
    if (d.kit) { const kms = {}, l = []; g.traverse(o => { if (o.isMesh) l.push(o); }); for (const o of l) { const n = o.material.name; o.material = kms[n] ||= await kitMaterial(n, d.kit * 1.1, et); if (n === 'clear') o.renderOrder = 2; } }
    else if (d.custom) { root.add(new THREE.HemisphereLight('#f4f6ff', '#7a7064', d.hemi || 1.4)); g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material.envMap = et; o.material.envMapIntensity = .7; } }); }
    cache[id] = { id, root, sun, env: et, world: new World(d), d, fog: new THREE.Fog(...th.fog) };
  }
  if (env) scene.remove(env.root); env = cache[id]; scene.add(env.root); scene.fog = env.fog; env.sun.castShadow = cfg.q > 0; return env;
}

/* ===== バトロワの広いステージ：プログラムで組み立てる（brmap / brscene / brworld） ===== */
const BR_TH = {
  haruka: { name: 'ハルカ島', top: '#2f86e0', mid: '#bfe4fa', low: '#8ac4e6', glow: '#fff2cc', fog: '#b4daf2' }, akane: { name: 'アカネ島', top: '#4a7ad0', mid: '#ffd8b0', low: '#d8a884', glow: '#ffdca0', fog: '#eec8a4' },
  yukine: { name: 'シラユキ島', top: '#4a90d8', mid: '#dcecfa', low: '#b8d0e4', glow: '#fff4dc', fog: '#d4e4f2' }, nagisa: { name: 'ナギサ諸島', top: '#1f8ae8', mid: '#c4f0fa', low: '#78d0e0', glow: '#fff8dc', fog: '#bce8f4' },
  yoimachi: { name: 'ヨイマチ島', top: '#12143f', mid: '#a85c8e', low: '#6a4a80', glow: '#ff9a6a', fog: '#87558a' } };
const brIn = {}, loadBR = id => brIn[id] ||= loadBR_(id).finally(() => { delete brIn[id]; });   /* 同時に 2 回組み立てない */
async function loadBR_(id) {
  if (!cache[id]) {
    for (const k in cache) if (cache[k].br && k !== id) { const c = cache[k]; c.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); if (env === c) { scene.remove(c.root); env = null; } delete cache[k]; }
    const m = buildBR(id, LOWQ), D = m.D, th = BR_TH[id], root = new THREE.Group(), world = new BigWorld(m), far = LOWQ ? 175 : 270;
    const sky = new THREE.ShaderMaterial({ ...SKY, uniforms: THREE.UniformsUtils.clone(SKY.uniforms) }), u = sky.uniforms; u.t.value.set(th.top); u.m.value.set(th.mid); u.l.value.set(th.low); u.g.value.set(th.glow); u.s.value.set(...D.sun.dir); const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), sky); dome.renderOrder = -1; root.add(dome);
    const sun = new THREE.DirectionalLight(D.sun.color, D.sun.power), sd = V(...D.sun.dir).normalize(); sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -44; c.right = c.top = 44; c.near = 5; c.far = 170; sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; root.add(sun, sun.target);
    const es = sky.clone(); es.uniforms.m.value.lerp(new THREE.Color('#e8ecff'), .3); const ps = new THREE.Scene(); ps.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), es)); const fl = new THREE.Mesh(new THREE.CircleGeometry(40, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: D.warm ? '#a87858' : '#7a9a70' })); fl.position.y = -6; ps.add(fl); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const pm = new THREE.PMREMGenerator(renderer), et = pm.fromScene(ps, .03).texture; renderer.toneMapping = tm;
    const scn = await buildScene(m, { low: LOWQ, kitMaterial, kt, et, world, far }); root.add(scn.root);
    cache[id] = { id, br: 1, root, sun, env: et, world, m, scn, sd, dome, d: { half: m.half, sun: D.sun, spawnA: m.spawnA }, fog: new THREE.Fog(th.fog, far * .34, far * 1.02) };
  }
  if (env) scene.remove(env.root); env = cache[id]; scene.add(env.root); scene.fog = env.fog; env.sun.castShadow = cfg.q > 0; env.scn.shadowR = cfg.q > 0 ? 42 : 0; return env;
}
/* 広いステージ：影は見ている所のまわりだけ。空はカメラについてくる */
function brView() { const c = camera.position, e = env; if (cfg.q > 0) { const f = camera.getWorldDirection(V()).setY(0).normalize().multiplyScalar(18), x = Math.round((c.x + f.x) / 2) * 2, z = Math.round((c.z + f.z) / 2) * 2, y = e.world.ground(x, z); e.sun.target.position.set(x, y, z); e.sun.position.set(x, y, z).addScaledVector(e.sd, 90); e.sun.target.updateMatrixWorld(); } else e.sun.position.copy(e.sd).multiplyScalar(90); e.dome.position.copy(c); e.scn.update(camera, T); }
// ---------- menu
const opt = (cls, html, on, f) => { const b = document.createElement('button'); b.className = cls + (on ? ' on' : ''); b.innerHTML = html; b.onclick = () => { initAudio(); play('ui'); f(); }; return b; };
let tab = 0;
function loadout(box) {
  const el = $(box); el.innerHTML = ''; const t = document.createElement('div'); t.className = 'tabs'; SLOTS.forEach((n, i) => t.append(opt('tab', `<img alt="" src="assets/icon_${cfg.load[i]}.webp">${n === 'ユーティリティ' ? '道具' : n}`, i === tab, () => { tab = i; loadouts(); })));
  const g = document.createElement('div'); g.className = 'guns'; for (const w of bySlot(tab)) { const lock = !owns(w.id); g.append(opt('gun' + (lock ? ' lock' : ''), `<img alt="" src="assets/icon_${w.id}.webp"><span><b>${w.name}</b><small>${w.note}</small></span>${lock ? `<em class="price">🪙 ${w.price.toLocaleString()}</em>` : w.price ? '<em class="price own">購入ずみ</em>' : ''}`, cfg.load[tab] === w.id, () => { if (lock) return buy(w); cfg.load[tab] = w.id; save(); loadouts(); })); }
  const s = document.createElement('div'); s.className = 'stats'; s.innerHTML = ['威力', '連射', '射程'].map((n, i) => `<div>${n}<i style="--v:${W[cfg.load[tab]].stat[i]}%"></i></div>`).join(''); el.append(t, g, s);
}
function loadouts() { loadout('#lo1'); loadout('#lo2'); if (menuRig) menuRig.show = cfg.load[tab]; }
/* ===== ショップ：price のある武器はタワーのコインで買う（買った物はタワーが覚えておく）。タワーの外で開いた時は全部使える ===== */
const SHOP = { owned: new Set(), coins: null };
const owns = id => !W[id].price || !TOWER || SHOP.owned.has(id);
function buy(w) {
  if (SHOP.coins != null && SHOP.coins < w.price) { msgBox(`コインが足りません（${w.name}：🪙 ${w.price.toLocaleString()}、持っているのは ${SHOP.coins.toLocaleString()}）`); return; }
  if (!confirm(`${w.name} を 🪙 ${w.price.toLocaleString()} コインで買いますか？`)) return;
  try { window.parent.postMessage({ type: 'duel_buy', id: w.id }, location.origin); } catch { }
}
function msgBox(t) { $('#mm').classList.remove('hide'); $('#mm h3').textContent = 'ショップ'; $('#mmp').textContent = t; }
addEventListener('message', e => {
  if (e.source !== window.parent || !e.data) return; const d = e.data;
  if (d.type === 'duel_owned') { SHOP.owned = new Set((d.list || []).filter(id => W[id])); SHOP.coins = typeof d.coins === 'number' ? d.coins : SHOP.coins; cfg.load = cfg.load.map((id, i) => owns(id) ? id : DEFAULT_LOADOUT[i]); if (d.bought && W[d.bought]) { const w = W[d.bought]; cfg.load[w.slot] = w.id; play('big'); msgBox(`${w.name} を買いました！ 装備しました（のこり 🪙 ${SHOP.coins.toLocaleString()}）`); } if (d.err) msgBox(d.err); save(); if (state === 'menu') loadouts(); }
});
if (TOWER) try { window.parent.postMessage({ type: 'duel_owned_req' }, location.origin); } catch { }
function menu() {
  const fill = (id, list) => { const e = $(id); e.innerHTML = ''; e.append(...list); };
  fill('#modes', MODES.map((m, i) => [m, i]).filter(([m]) => m.id !== 'online' || NET.can).map(([m, i]) => opt('opt', `${m.name}<small>${m.note}</small>`, cfg.mode === i, () => { cfg.mode = i; save(); menu(); })));
  fill('#maps', Object.entries(MAPS).map(([k, m]) => { const b = opt('opt map', `${m.wide ? '<i class="wide">2対2向け</i>' : ''}<span>${m.name}</span>`, cfg.map === k, async () => { if (cfg.map === k) return; cfg.map = k; save(); menu(); await loadMap(k); if (state === 'menu') stage(); }); b.style.backgroundImage = `url(assets/thumb_${k}.webp)`; return b; }));
  fill('#diffs', DIFF.map((d, i) => opt('opt', d.name, cfg.diff === i, () => { cfg.diff = i; save(); menu(); }))); $('#dbox').classList.toggle('hide', MODES[cfg.mode].id === 'range' || MODES[cfg.mode].id === 'online'); $('#rbox').classList.toggle('hide', MODES[cfg.mode].id !== 'online'); $('#go').textContent = MODES[cfg.mode].id === 'range' ? '練習する' : MODES[cfg.mode].id === 'online' ? 'ランダムで相手をさがす' : 'たたかう';
  fill('#skins', SKINS.map((s, i) => { const lock = cfg.wins < s.need, b = opt('skin' + (lock ? ' lock' : ''), '', cfg.skin === i, () => { if (lock) return; cfg.skin = i; save(); menu(); stage(); }); b.style.cssText = `--a:${s.Body};--b:${s.Accent};--c:${s.Glow}`; b.dataset.n = s.need + '勝'; b.title = b.ariaLabel = s.name + (lock ? `（${s.need}勝で解放）` : ''); return b; }));
  $('#wins').textContent = `通算 ${cfg.wins}勝`; loadouts();
}
const STAGE = { onsen: [-11, 0, -1.6, -1.5], yuuen: [-24, 0, 0, -1.57], rooftop: [-14.5, 0, 8.6, -2.35], harbor: [-10.7, 0, 7.7, 1.94], shrine: [-9.4, 0, 1.4, -1.75], alley: [-8.6, 0, 1.2, -1.6], yard: [-12, 0, -2.6, 1.36], temple: [-13.6, 0, -5.1, 1.22], subway: [-13.5, 0, -8.2, 1.75], forest: [-12.5, 0, -6.2, 1.15], moon: [-11.5, 0, 3.2, 1.75], mall: [-11, 0, -3.4, 1.5], factory: [-22.5, 0, -1.2, 1.45], town: [-23, 0, -.6, 1.5], yunagi: [-36, 0, -1.5, 1.5] };
function stage() { // live hero shot behind the menu
  clearActors(); fx.clear(); const [x, y, z, yaw] = STAGE[env.id]; const r = new Rig(fighter, guns, env.env, TEAMC[0], 0, SKINS[cfg.skin]); scene.add(r.root);
  menuRig = { r, show: cfg.load[tab], a: { pos: V(x, y, z), vel: V(), yaw: yaw + Math.PI, pitch: 0, grounded: true, reloadT: 0, flash: 0, w: W[cfg.load[tab]] }, yaw, t: 0 }; rigs = [r];
}
function clearActors() { for (const r of rigs) scene.remove(r.root); rigs = []; menuRig = null; for (const s of shells.values()) scene.remove(s); shells.clear(); }
function show(s) { state = s; $('#menu').classList.toggle('hide', s !== 'menu'); $('#hud').classList.toggle('hide', !['play', 'pause', 'end'].includes(s)); $('#brw').classList.toggle('hide', s !== 'brw'); $('#pause').classList.toggle('hide', s !== 'pause'); $('#end').classList.toggle('hide', s !== 'end'); document.body.classList.toggle('play', s === 'play'); setIntensity(s === 'play' ? 1 : 0); if (s === 'menu') { ambOff(); setMusic('menu'); } else if (s === 'brw') setMusic('wait'); }
function toMenu() { if (match?.br || state === 'brw') { brLeave(); loadMap(cfg.map).then(() => { quality(); toMenu2(); }); return; } toMenu2(); }
function toMenu2() { document.exitPointerLock?.(); if (NET.on) NET.leave(); R = null; match = null; me = null; if (view) view = null; show('menu'); menu(); stage(); }

// ---------- match
const shells = new Map(), ev = {
  muzzle: () => view ? view.muzzle(camera, me) : me.eye(),
  crack: (b, a) => match?.br?.crack(b, a), fatal: (b, a, z) => match?.br ? match.br.fatal(b, a, z) : false,
  shot: (a, w, ends) => { if (match?.br) match.br.shot(a, w, ends); if (a === me && NET.on) NET.send({ k: 'sh', w: w.id, e: (ends || []).map(v => [v.x, v.y, v.z]) }); if (a === me) { view.shot(w); if (w.kick[0] > 3) fx.shake(.22); hudAmmo(); } }, swap: a => { if (a === me) hudAmmo(); }, reload: a => { if (a === me) hudAmmo(); },
  slam: a => { if (a === me && NET.on) NET.send({ k: 'sl' }); },
  netDmg: (b, d, a, zone, p, push) => { if (match?.br) { match.br.netDmg(b, d, a, zone, p, push); return; } if (b === R && NET.on) NET.send({ k: 'dmg', d, z: zone, p: [p.x, p.y, p.z], u: push ? [push.x, push.y, push.z] : [0, 0, 0], self: a === b ? 1 : 0 }); },
  swing: (a, alt) => { if (match?.br) match.br.swing(a); if (a === me && NET.on) NET.send({ k: 'sw', a: alt ? 1 : 0 }); if (a === me) { view.sw = 1; view.swS = a.swingSide; } }, land: (a, v) => { if (a === me) { view.land = Math.min(1, -v / 12); } },
  spawnShell: q => { if (match?.br) match.br.shell(q); if (q.a === me && !q.ghost && NET.on) NET.send({ k: 'pr', n: q.k, p: [q.p.x, q.p.y, q.p.z], v: [q.v.x, q.v.y, q.v.z] }); const id = q.k === 'rocket' ? 'shell' : q.k, m = paint(guns[id].clone(true), SKINS[0], env.env); if (q.k === 'impulse') m.scale.setScalar(1.5); m.position.copy(q.p); if (q.k === 'rocket' || q.k === 'arrow') m.lookAt(q.p.clone().sub(q.v)); scene.add(m); shells.set(q, m); }, endShell: (q, stuck) => { const m = shells.get(q); shells.delete(q); if (stuck && m) { m.position.copy(q.p).addScaledVector(q.v.clone().normalize(), -.28); setTimeout(() => scene.remove(m), 6000); } else scene.remove(m); },
  use: (a, w) => match?.br?.use(a, w), spent: a => match?.br?.spent(a), loose: a => { if (a === me) { view.kick = .5; fx.shake(.06); } }, pulse: p => { fx.burst(p, 40, 15, .13, .55, ['#5af0ff', '#c8fbff', '#ffffff', '#38a8ff'], 3); const r = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#6af4ff', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); r.position.copy(p); scene.add(r); const t0 = performance.now(), f = () => { const t = (performance.now() - t0) / 380; if (t >= 1) { scene.remove(r); r.geometry.dispose(); r.material.dispose(); return; } r.scale.setScalar(.4 + 6.2 * (1 - (1 - t) ** 3)); r.material.opacity = .5 * (1 - t); requestAnimationFrame(f); }; f(); },
  hit: (a, b, d, zone, p) => {
    if (a === me && b !== me) { hitmark(zone === 'head', b.hp <= 0); num(p, d, zone === 'head'); play(zone === 'head' ? 'head' : 'hit'); }
    if (b === me) { hurtT = 1; play('hurt'); fx.shake(clamp(d / 70, .12, .5)); if (a !== me) dirMark(a); hudHp(); }
  },
  kill: (a, b, zone) => {
    if (match.br) return match.br.onKill(a, b, zone);
    b.rig.root.visible = false; fx.shatter(b.rig, b.vel, env.world); fx.confetti(b.chest(), ['#ffd42a', '#ffffff', TEAMC[b.team]]); play('thud', b === me ? null : b.pos, 1.2); feed(a, b, zone);
    if (a === me && b !== me) { play('kill'); fx.shake(.3); const s = $('#kb'); s.textContent = zone === 'head' ? `ヘッドショット！ ${b.name}をたおした` : `${b.name}をたおした`; s.style.opacity = 1; clearTimeout(kbT); kbT = setTimeout(() => s.style.opacity = 0, 1500); }
    if (b === me) { deathCam = { p: me.eye().clone(), k: a === me ? null : a, t: 0 }; if (NET.on) NET.send({ k: 'die', z: zone, sf: a === me ? 1 : 0 }); }
    if (match.range) { match.hits++; setTimeout(() => match?.range && b !== me && respawnDummy(b), 900); if (b === me) setTimeout(() => match?.range && spawnAll(), 1500); return; }
    const alive = t => sim.actors.some(x => x.team === t && !x.dead); if (match.phase === 'live') { const A = alive(0), B = alive(1); if (!A || !B) endRound(A ? 0 : B ? 1 : -1); }
  },
};
let kbT, deathCam = null, hurtT = 0, slow = 0;
function respawnDummy(b) { const r = env.world.reach; let n; for (let i = 0; i < 40; i++) { n = pick(r); if (Math.hypot(n.x - me.pos.x, n.z - me.pos.z) > 7) break; } b.spawn(V(n.x, n.y, n.z), Math.random() * 6); b.inv0 = 0; b.rig.root.visible = true; b.home = V(n.x, n.y, n.z); b.ph = Math.random() * 6; }
async function start() {
  const M = MODES[cfg.mode], online = M.id === 'online'; if (online && !NET.on) return findMatch();
  initAudio(); play('big'); setMusic(MODES[cfg.mode]?.id === 'range' ? 'range' : 'duel'); lock(); show('play'); const mapId = online ? NET.map : cfg.map; if (env?.id !== mapId) await loadMap(mapId); clearActors(); fx.clear(); env.world.smokes.length = 0; fx.debris.length = 0;
  sim = new Sim(env.world, fx, ev); const names = BOT_NAMES.slice().sort(() => Math.random() - .5), df = DIFF[cfg.diff];
  me = new Actor({ name: MYNAME, team: 0, isPlayer: true, load: cfg.load }); sim.actors.push(me); match = { range: M.id === 'range', online, score: [0, 0], round: 0, phase: 'intro', t: 0, team: M.team, time: 0, hits: 0 }; R = null; rbuf.length = 0;
  const add = (team, i) => { const a = new Actor({ name: names.pop(), team, load: botLoad() }); if (match.range) { a.dummy = true; a.name = '練習用ロボ'; } else new Bot(a, sim, team ? df : DIFF[Math.max(1, cfg.diff)]); sim.actors.push(a); };
  if (online) { R = new Actor({ name: NET.opp, team: 1, load: NET.oppLoad || DEFAULT_LOADOUT }); R.remote = true; sim.actors.push(R); }
  else if (match.range) for (let i = 0; i < 5; i++) add(1, i); else { for (let i = 1; i < M.team; i++) add(0, i); for (let i = 0; i < M.team; i++) add(1, i); }
  let ia = 0, ib = 0; for (const a of sim.actors) { const col = a.team ? TEAMC[ib++ ? 3 : 1] : TEAMC[ia++ ? 2 : 0]; a.rig = new Rig(fighter, guns, env.env, col, a.isPlayer ? 0 : 1 + (sim.actors.indexOf(a) % 3), a.isPlayer ? SKINS[cfg.skin] : SKINS[0]); scene.add(a.rig.root); rigs.push(a.rig); }
  view = new View(guns, arm, env.env, SKINS[cfg.skin], TEAMC[0], env.d.sun.color); const fs = new THREE.Sprite(fx.flashMat.clone()); fs.material.toneMapped = false; view.flash = fs; view.cam.add(fs); resize();
  $('#nb').textContent = online ? NET.opp : match.range ? '射撃練習' : M.team > 1 ? '相手チーム' : sim.actors.find(a => a.team).name; $('#na').textContent = M.team > 1 ? '味方チーム' : MYNAME; $('#feed').innerHTML = ''; $('#kb').style.opacity = 0; buildSlots();
  $('#hint').innerHTML = '<b>WASD</b>移動<b>Space</b>ジャンプ<b>Shift</b>スライディング<b>右クリック</b>のぞく・必殺技<b>R</b>リロード<b>1-4</b>武器'; $('#hint').classList.toggle('hide', cfg.wins > 2 && !match.range); if (online) { match.phase = 'wait'; match.hiT = 0; spawnAll(); hudScore(); msg('まもなく開始', NET.opp + ' と対戦', '#fff', 2500); } else nextRound();
}
function botLoad() { const hi = cfg.diff >= 2, pr = cfg.diff ? ['ar', 'ar', 'smg', 'shotgun', 'sniper', 'rocket'].concat(hi ? ['lmg', 'dmr', 'ar'] : []) : ['ar', 'smg', 'shotgun']; return [pick(pr), pick(hi ? ['pistol', 'revolver', 'deagle', 'mpistol'] : ['pistol', 'revolver']), pick(hi ? ['katana', 'hammer', 'axe'] : ['katana', 'hammer']), pick(hi ? ['grenade', 'medkit', 'smoke', 'stim'] : ['grenade', 'medkit', 'smoke'])]; }
function spawnAll() {
  const c = { 0: 0, 1: 0 }, flip = !match.range && match.round % 2 === 0;
  for (const a of sim.actors) { a.load = a.isPlayer ? cfg.load.slice() : match.round > 1 && Math.random() < .5 ? botLoad() : a.load; if (a.dummy) { respawnDummy(a); continue; } if (a === R) rbuf.length = 0; const side = (a.team ^ flip ^ (match.online && NET.guest ? 1 : 0)) ? 'spawnB' : 'spawnA', p = env.d[side][c[a.team]++]; a.spawn(V(...p), p[0] < 0 ? -Math.PI / 2 : Math.PI / 2); a.bot?.reset(); a.rig.root.visible = !a.isPlayer; }
  sim.proj.length = 0; for (const s of shells.values()) scene.remove(s); shells.clear(); env.world.smokes.length = 0; fx.clear(); deathCam = null; view.cur && (view.guns[view.cur].visible = false); view.cur = null; buildSlots(); hudHp(); hudAmmo();
}
function nextRound(force) { if (match.online && NET.guest && !force) return; match.round++; if (match.online && NET.host) NET.send({ k: 'rd', r: match.round, s: match.score.slice() }); match.phase = 'intro'; match.t = match.range ? .01 : 3; match.cd = 4; match.time = ROUND; sim.over = false; spawnAll(); hudScore(); if (!match.range) msg(`ラウンド ${match.round}`, match.score[0] === TO - 1 && match.score[1] === TO - 1 ? '最終決戦' : match.score[0] === TO - 1 ? 'マッチポイント' : `${TO}ラウンド先取`); }
function endRound(w, force) {
  if (match.online && NET.guest && !force) return;
  if (match.phase !== 'live' && !force) return; match.phase = 'over'; match.t = 2.7; sim.over = true; slow = .9; if (w >= 0) match.score[w]++; hudScore(); msg(w === 0 ? 'ラウンド獲得！' : w === 1 ? 'やられた…' : 'ひきわけ', `${match.score[0]} - ${match.score[1]}`, w === 0 ? '#ffd42a' : w === 1 ? '#ff8d80' : '#fff'); setTimeout(() => play(w === 0 ? 'win' : 'lose'), 350);
  if (match.score[0] >= TO || match.score[1] >= TO) match.final = true;
  if (match.online && NET.host) NET.send({ k: 're', w: w === 0 ? 'h' : w === 1 ? 'g' : 'd', s: match.score.slice(), f: match.final ? 1 : 0 });
}
function finish() {
  const win = match.score[0] > match.score[1]; document.exitPointerLock?.(); const before = cfg.wins; if (win) { cfg.wins++; save(); } const un = SKINS.find(s => s.need > before && s.need <= cfg.wins), nx = SKINS.find(s => s.need > cfg.wins);
  const md = match.online ? 3 : cfg.mode, rw = REWARD(win, md, cfg.diff, match.score[0]); if (match.online) { const id = NET.id; NET.on = false; setTimeout(() => { if (NET.id === id && !NET.on) NET.post('leave'); }, 8000); }   // 相手が結果を受け取ってから抜ける $('#coin').classList.add('hide');
  if (TOWER && !match.range) { try { window.parent.postMessage({ type: 'duel_end', win, mode: md, diff: cfg.diff, a: match.score[0], b: match.score[1], map: cfg.map }, location.origin); } catch { } }
  else if (!match.range) { $('#coin').textContent = `🪙 実戦タワーで遊ぶと +${rw} 枚`; $('#coin').classList.remove('hide'); }
  show('end'); $('#msg').className = ''; $('#end').classList.toggle('lose', !win); $('#end h3').textContent = win ? '勝利！' : '敗北…'; $('#endp').textContent = `${match.score[0]} - ${match.score[1]}　` + (un ? `新しい武器スキン「${un.name}」を手に入れた！` : win && nx ? `あと${nx.need - cfg.wins}勝でスキン「${nx.name}」` : win ? 'ナイスファイト！' : '武器や立ち回りを変えてもう一度挑戦しよう'); $('#res').innerHTML = [[me.kills, 'たおした数'], [(me.shots ? Math.round(me.hits / me.shots * 100) : 0) + '%', '命中率'], [me.dealt, '与ダメージ']].map(r => `<div><b>${r[0]}</b>${r[1]}</div>`).join(''); play(win ? 'win' : 'lose');
}


// ---------- オンライン対戦（人どうしの 1 vs 1）
// 自分の動きは自分の画面で計算して 20 回/秒 送る。相手は届いた位置を 0.1 秒おくれでなめらかにつなぐ。
// 当たり判定は撃った側の画面で決めて、ダメージを相手に送る。ラウンドの勝ち負けと開始はホストが決める。
let sendT = 0;
function netTick(dt) {
  if (!R) return;
  sendT -= dt;
  if (sendT <= 0 && me) { sendT = .05; NET.send({ k: 'st', p: [me.pos.x, me.pos.y, me.pos.z], v: [me.vel.x, me.vel.y, me.vel.z], y: me.yaw, pt: me.pitch, sl: me.sliding ? 1 : 0, g: me.grounded ? 1 : 0, w: me.slot, hp: me.hp, ad: me.ads, rl: me.reloadT > 0 ? 1 : 0, dd: me.dead ? 1 : 0 }); }
  if (match.phase === 'wait' && (match.hiT -= dt) <= 0) { match.hiT = 1; NET.send({ k: 'hi', ld: cfg.load.slice(), sk: cfg.skin }); }
  R.inv0 -= dt; R.flash -= dt;
  const t = performance.now() - 110;
  while (rbuf.length > 2 && rbuf[1].t <= t) rbuf.shift();
  if (!rbuf.length) return;
  const a = rbuf[0], b = rbuf[1] || a, k = b === a ? 0 : clamp((t - a.t) / Math.max(1, b.t - a.t), 0, 1.3), L = (x, y) => x + (y - x) * k;
  R.pos.set(L(a.p[0], b.p[0]), L(a.p[1], b.p[1]), L(a.p[2], b.p[2])); R.vel.set(...b.v);
  let dy = b.y - a.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); R.yaw = a.y + dy * k; R.pitch = L(a.pt, b.pt);
  R.sliding = !!b.sl; R.grounded = !!b.g; R.h = R.sliding ? 1.12 : 1.78; R.ads = b.ad || 0; R.reloadT = b.rl ? 1 : 0;
  if (b.w >= 0 && b.w < 4 && R.inv[b.w]) R.slot = b.w;
  if (!R.dead) R.hp = clamp(b.hp, 0, HP);
}
NET.listen('rel', d => {
  if (!match || !match.online || !sim) return;
  const P = a => V(+a[0] || 0, +a[1] || 0, +a[2] || 0);
  switch (d.k) {
    case 'st': if (R && Array.isArray(d.p) && Array.isArray(d.v)) { rbuf.push({ t: performance.now(), ...d }); if (rbuf.length > 30) rbuf.shift(); } break;
    case 'hi': if (R && Array.isArray(d.ld)) { const ld = d.ld.map((id, i) => W[id]?.slot === i ? id : DEFAULT_LOADOUT[i]); NET.oppLoad = ld; R.load = ld; const p = R.pos.clone(), y = R.yaw, hp = R.hp, dead = R.dead; R.spawn(p, y); R.hp = hp; R.dead = dead; R.inv0 = 0; if (NET.host && match.phase === 'wait') { NET.send({ k: 'hi', ld: cfg.load.slice(), sk: cfg.skin }); nextRound(); } } break;
    case 'sh': if (R && !R.dead) { const w = W[d.w] || R.w, m = R.rig ? R.rig.socket('muzzle', V()) : R.eye(); (d.e || []).slice(0, 4).forEach(e => fx.tracer(m, P(e), '#ffb59a', w.id === 'sniper' ? .05 : .02)); fx.flash(m, w.id === 'sniper' || w.id === 'shotgun' ? .9 : .5, true); play(w.snd || 'pistol', R.pos, 1.1); if (R.rig) R.rig.recoil = 1; R.since = 0; } break;
    case 'pr': if (R) { const k = String(d.n), w = W[k === 'rocket' ? 'rocket' : k]; if (!w) break; const q = { k, a: R, w, p: P(d.p), v: P(d.v), t: 0, life: k === 'rocket' ? 5 : w.fuse, ghost: true }; sim.proj.push(q); ev.spawnShell(q); } break;
    case 'sw': if (R && R.rig) { R.rig.swing = 1; play(d.a ? 'slash' : (R.w.snd || 'swing'), R.pos); } break;
    case 'sl': if (R) { fx.boom(R.pos.clone().setY(R.pos.y + .2), 3.6); play('boom', R.pos, .6); fx.shake(.2); } break;
    case 'dmg': if (R && !me.dead && match.phase === 'live') { const dm = clamp(+d.d || 0, 0, 250); sim.damage(me, dm, R, d.z === 'head' ? 'head' : 'body', P(d.p || [me.pos.x, me.pos.y + 1, me.pos.z]), P(d.u || [0, 0, 0]).clampLength(0, 16)); } break;
    case 'die': if (R && !R.dead) { R.hp = 0; R.dead = true; if (!d.sf) me.kills++; ev.kill(d.sf ? R : me, R, d.z === 'head' ? 'head' : 'body'); } break;
    case 're': if (NET.guest) { const w = d.w === 'g' ? 0 : d.w === 'h' ? 1 : -1, sc = Array.isArray(d.s) ? [d.s[1] | 0, d.s[0] | 0] : match.score; match.score = [sc[0] - (w === 0 ? 1 : 0), sc[1] - (w === 1 ? 1 : 0)]; match.phase = 'live'; endRound(w, true); match.final = !!d.f; } break;
    case 'rd': if (NET.guest) { if (Array.isArray(d.s)) match.score = [d.s[1] | 0, d.s[0] | 0]; match.round = Math.max(0, (d.r | 0) - 1); match.final = false; if (state === 'end') break; nextRound(true); } break;
  }
});
NET.listen('left', why => {
  if (!match || !match.online || match.final || state === 'end' || state === 'menu') { $('#mm').classList.add('hide'); return; }
  document.exitPointerLock?.(); show('end'); $('#msg').className = ''; $('#end').classList.remove('lose'); $('#end h3').textContent = '相手が抜けました'; $('#endp').textContent = `${match.score[0]} - ${match.score[1]}　この試合は記録されません`; $('#res').innerHTML = ''; $('#coin').classList.add('hide');
});
/* 相手さがし */
function findMatch() {
  if (!NET.can) { msg('オンライン対戦は実戦タワーの中で遊べます'); return; }
  initAudio(); $('#mm').classList.remove('hide'); $('#mm h3').textContent = '相手をさがしています'; $('#mmp').textContent = 'ビルにいる人に知らせています…'; NET.queue(cfg.map);
  clearTimeout(findMatch.t); findMatch.t = setTimeout(() => { if (!$('#mm').classList.contains('hide') && !NET.waitList.length) $('#mmp').textContent = '通信がつながっていないかもしれません。タワーの画面にもどって、もう一度ためしてください。'; }, 9000);
}
NET.listen('queue', list => { const n = list.length; $('#mmp').innerHTML = n <= 1 ? 'あなたが待っています。だれかが「オンライン」を選ぶと始まります。<br>（ビル中にお知らせしました）' : `待っている人：${list.map(w => w.n).join('、')}`; });
NET.listen('match', m => { $('#mm').classList.add('hide'); play('big'); cfg.mode = MODES.findIndex(x => x.id === 'online'); start(); });
/* 部屋：作ると 4 けたの番号が来る。相手がその番号で入ると始まる */
function makeRoom(pub) {
  if (!NET.can) { msg('オンライン対戦は実戦タワーの中で遊べます'); return; }
  initAudio(); $('#mm').classList.remove('hide'); $('#mm h3').textContent = '部屋を作っています…'; $('#mmp').textContent = ''; NET.makeRoom(cfg.map, pub);
}
function joinRoom(code) {
  if (!NET.can) { msg('オンライン対戦は実戦タワーの中で遊べます'); return; }
  code = String(code || '').replace(/\D/g, '').slice(0, 4); if (code.length !== 4) { msg('部屋番号は 4 けたの数字です'); return; }
  initAudio(); $('#mm').classList.remove('hide'); $('#mm h3').textContent = '部屋 ' + code + ' に入っています…'; $('#mmp').textContent = ''; NET.joinRoom(code);
}
NET.listen('room', m => { $('#mm h3').innerHTML = `部屋番号 <b style="font-size:1.6em;letter-spacing:.12em;color:#ffd42a">${m.code}</b>`; $('#mmp').innerHTML = `この番号を相手に教えてね。相手が「番号で入る」に入れると始まります。<br>マップ：${MAPS[m.map]?.name || ''}　${m.pub ? '（ロビーの一覧にも出ています）' : '（番号を知っている人だけ）'}`; });
NET.listen('roomerr', m => { $('#mm').classList.remove('hide'); $('#mm h3').textContent = '部屋に入れませんでした'; $('#mmp').textContent = (m.why === 'self' ? '自分の部屋には入れません' : m.why === 'full' ? '部屋がいっぱいです。少し待ってね' : `部屋 ${m.code || ''} が見つかりません（もう始まったか、閉じられました）`); });
$('#rmake').onclick = () => makeRoom(true);
$('#rjoin').onclick = () => { const c = prompt('部屋番号（4 けた）を入れてください'); if (c) joinRoom(c); };

// ---------- HUD
function msg(t, s = '', c = '#fff', ms = 1500) { const m = $('#msg'); m.textContent = t; if (s) { const e = document.createElement('small'); e.textContent = s; m.append(e); } m.style.color = c; m.className = ''; void m.offsetWidth; m.className = 'on pop'; clearTimeout(msg.t); msg.t = setTimeout(() => m.classList.remove('on'), ms); }
function hudScore() { $('#sa').textContent = match.range ? match.hits : match.score[0]; $('#sb').textContent = match.range ? '' : match.score[1]; }
function hudHp() { const h = Math.ceil(me.hp); $('#hp b').textContent = h; const i = $('#hp i'); i.style.setProperty('--h', h + '%'); i.style.setProperty('--hc', h > 55 ? '#45e07a' : h > 28 ? '#ffc02a' : '#ff4f3e'); }
const slotKey = i => i < 5 ? i + 1 : 'Q';
function buildSlotsBR() { const s = $('#slots'); s.innerHTML = ''; me.inv.forEach((n, i) => { const d = document.createElement('div'), e = n.d.type === 'none', r = n.d.slot !== 3 && n.d.type !== 'melee' && !e ? RAR[n.d.rar | 0][1] : e ? '' : n.d.type === 'melee' ? '#8a94a4' : '#5a6a80'; d.className = 'sl' + (i === 5 ? ' me' : '') + (e ? ' em' : ''); if (r) d.style.setProperty('--r', r); d.innerHTML = `<s></s><em>${slotKey(i)}</em>${e ? '<img alt="" style="visibility:hidden" src="assets/icon_pistol.webp">' : `<img alt="" src="assets/icon_${n.d.id}.webp">`}<u></u>`; d.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); me.in.slot = i; }); s.append(d); }); hudAmmo(); }
function buildSlots() { if (match?.br) return buildSlotsBR(); const s = $('#slots'); s.innerHTML = ''; me.inv.forEach((n, i) => { const d = document.createElement('div'); d.className = 'sl'; d.innerHTML = `<s></s><em>${i + 1}</em>${n.d.id === 'none' ? '<img alt="" style="visibility:hidden" src="assets/icon_pistol.webp">' : `<img alt="" src="assets/icon_${n.d.id}.webp">`}<u></u>`; d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); me.in.slot = i; }); s.append(d); }); hudAmmo(); }
/* ===== バトロワ：待合室 → 試合 → 結果 ===== */
const BRQ = { how: 'bot', map: 'haruka', sq: 1, lv: 1, code: '', room: null };
function brLeave() { if (match?.br) { match.br.dispose(); match = null; } if (BRQ.room) { NET.br({ type: 'br_leave' }); BRQ.room = null; } clearInterval(BRQ.tm); document.querySelectorAll('.tag').forEach(e => e.remove()); }
let brLoad = '';
async function brOpen() {
  brLeave(); clearActors(); fx.clear(); view = null; me = null; const ids = Object.keys(BR_DEF), map = BR_DEF[BRQ.map] ? BRQ.map : ids[Math.random() * ids.length | 0], solo = BRQ.how === 'bot' || !NET.can; show('brw'); $('#brw h3').textContent = solo ? '島を組み立てています…' : 'つないでいます…'; $('#brw_p').innerHTML = ''; $('#brw_go').classList.add('hide'); await new Promise(r => setTimeout(r, 60));
  if (solo) { await loadBR(map); quality(); return brStart({ map, sq: BRQ.sq, seed: 1 + Math.random() * 2e9 | 0, hum: [{ i: 0, n: MYNAME }], me: 0, host: 0, net: null }); }
  NET.br(BRQ.how === 'quick' ? { type: 'br_quick', map: BR_DEF[BRQ.map] ? BRQ.map : '', sq: BRQ.sq } : BRQ.how === 'make' ? { type: 'br_make', map, sq: BRQ.sq } : { type: 'br_join', code: BRQ.code });
}
NET.listen('br_room', async m => {
  const old = BRQ.room; BRQ.room = m; BRQ.t0 = performance.now(); if (state !== 'brw') return;
  if (env?.id !== m.map && brLoad !== m.map) { brLoad = m.map; setTimeout(() => loadBR(m.map).then(() => { quality(); brLoad = ''; }), 80); }
  $('#brw h3').innerHTML = m.pub ? `参加する人を待っています　<b style="color:#ffd42a">${m.mem.length}</b> / 30 人` : `部屋番号 <b style="font-size:1.5em;letter-spacing:.12em;color:#ffd42a">${m.code}</b>`; $('#brw_p').innerHTML = `<p>${BR_TH[m.map].name}　・　${m.sq === 3 ? '3 人チーム' : 'ソロ'}　・　30 人に足りない分はボットが入ります</p><div class="bl">${m.mem.map(x => `<span class="${x.on ? '' : 'z'}">${x.i === m.host ? '👑 ' : ''}${x.n.replace(/[<>&]/g, '')}${x.i === m.me ? '（あなた）' : ''}</span>`).join('')}</div><p id="brw_t"></p>`; const h = m.host === m.me; $('#brw_go').classList.toggle('hide', !h); $('#brw_go').textContent = m.mem.length > 1 ? `${m.mem.length} 人で始める` : 'ボットとすぐ始める';
  clearInterval(BRQ.tm); const tk = () => { const e = $('#brw_t'); if (!e || !BRQ.room) return; e.textContent = m.left >= 0 ? `あと ${Math.max(0, Math.ceil((m.left - (performance.now() - BRQ.t0)) / 1000))} 秒で始まります` : h ? 'みんながそろったら「始める」を押してください（30 人まで）' : 'ホストが始めるのを待っています'; }; tk(); BRQ.tm = setInterval(tk, 500); if (old && m.mem.length > old.mem.length) play('beep');
});
NET.listen('br_err', m => { if (match?.br) return; show('brw'); $('#brw h3').textContent = '参加できませんでした'; $('#brw_p').innerHTML = `<p>${String(m.why || '').replace(/[<>&]/g, '')}</p>`; $('#brw_go').classList.add('hide'); });
NET.listen('br_start', m => { clearInterval(BRQ.tm); brStart({ map: m.map, sq: m.sq, seed: m.seed, hum: m.mem, me: m.me, host: m.host, net: (d, to, s) => NET.br({ type: 'br_m', d, to: to ?? undefined, s: s || undefined }) }); });
const brHost = i => { const B = match?.br; if (!B || i === B.host) return; B.setHost(i); if (!B.isHost) B.say({ k: 'ask' }, i); };
NET.listen('br_m', m => { if (m.h != null) brHost(m.h); if (Array.isArray(m.L)) for (const [f, d] of m.L) match?.br?.recv(f, d); else match?.br?.recv(m.f, m.d); }); NET.listen('br_host', m => { const B = match?.br; if (B && !B.isHost && m.i === B.host) B.say({ k: 'ask' }, m.i); else brHost(m.i); }); NET.listen('br_left', m => { match?.br?.left(m.i); }); NET.listen('br_back', () => { });
async function brStart(o) {
  initAudio(); play('big'); if (env?.id !== o.map) await loadBR(o.map); quality(); lock(); show('play'); clearActors(); fx.clear(); env.world.smokes.length = 0; $('#feed').innerHTML = ''; $('#kb').style.opacity = 0; $('#hint').classList.add('hide'); $('#spec').classList.remove('hide'); R = null; rbuf.length = 0; sim = new Sim(env.world, fx, ev); deathCam = null;
  match = { range: false, online: false, brNet: !!o.net, score: [0, 0], round: 1, phase: 'live', t: 0, team: o.sq, time: 99, hits: 0 }; view = new View(guns, arm, env.env, SKINS[cfg.skin], TEAMC[0], env.d.sun.color); const fs = new THREE.Sprite(fx.flashMat.clone()); fs.material.toneMapped = false; view.flash = fs; view.cam.add(fs);
  const X = { sim, env, scene, camera, fx, cfg, get view() { return view; }, low: LOWQ, touch: () => touch, msg, hp: () => me && hudHp(), slots: () => me && buildSlots(), hurt: v => { hurtT = Math.max(hurtT, v); }, kb: t => { const s = $('#kb'); s.textContent = t; s.style.opacity = 1; clearTimeout(kbT); kbT = setTimeout(() => s.style.opacity = 0, 1800); }, feed: (a, b, z) => feed(a, b, z), evKill: (a, b, z) => ev.kill(a, b, z), evShell: q => ev.spawnShell(q), deathCam: k => { deathCam = { p: me.eye().clone(), k: k === me ? null : k, t: 0 }; }, paintGun: id => paint(guns[id].clone(true), SKINS[0], env.env), end: brEnd };
  const B = match.br = new Royale(X, { ...o, lv: BRQ.lv, total: 30 }); me = B.me; let i = 0; for (const a of sim.actors) { a.rig = new Rig(fighter, guns, env.env, a.team === 0 ? TEAMC[a === me ? 0 : 2] : ['#ff4f3e', '#ff9a2b', '#e84a9a', '#a85aff', '#e8c02a', '#5ac85a', '#c8783a', '#4ac0b0'][a.team % 8], a.isPlayer ? 0 : i++ % 4, SKINS[a.skin % SKINS.length]); a.rig.root.visible = false; scene.add(a.rig.root); rigs.push(a.rig); }
  me.yaw = Math.atan2(-B.ship.dx, -B.ship.dz); me.pitch = -.25; resize(); buildSlots(); hudHp(); if (o.net && !B.isHost) setTimeout(() => B.say({ k: 'ask' }, B.host), 1200); msg(BR_TH[o.map].name, o.sq === 3 ? '3 人チームで生きのこれ' : '最後の 1 人になろう', '#fff', 2200);
}
function brEnd(r) {
  document.exitPointerLock?.(); show('end'); $('#msg').className = ''; $('#end').classList.toggle('lose', !r.win); $('#end h3').textContent = r.win ? '優勝！' : `${r.place} 位`; $('#endp').innerHTML = `<span id="br_wait">${r.win ? '最後まで生きのこりました！' : `${r.teams} ${match.team > 1 ? 'チーム' : '人'}中`}</span>`; $('#res').innerHTML = `<div>撃破<b>${r.kills}</b></div><div>あたえたダメージ<b>${r.dmg}</b></div><div>生きのこった時間<b>${r.t / 60 | 0}:${String(r.t % 60 | 0).padStart(2, '0')}</b></div>`; $('#coin').classList.add('hide'); $('#spec').classList.toggle('hide', r.win || match.br.over);
  if (TOWER) try { window.parent.postMessage({ type: 'br_end', place: r.place, teams: r.teams, kills: r.kills, sq: match.team, net: match.brNet ? 1 : 0, lv: BRQ.lv, t: Math.round(r.t) }, location.origin); } catch { }
}
$('#spec').onclick = () => { show('play'); }; $('#brw_go').onclick = () => NET.br({ type: 'br_go' }); $('#brw_x').onclick = () => { brLeave(); if (TOWER) try { window.parent.postMessage({ type: 'br_close' }, location.origin); } catch { } else toMenu(); };
function hudAmmo() { const w = me.w; if (match?.br) { const g = w.type === 'gun' || w.type === 'rocket'; $('#am p').innerHTML = w.type === 'none' ? '' : (w.rar != null ? `<i style="color:${RAR[w.rar][1]}">${RAR[w.rar][0]}</i>　` : '') + w.name; $('#am b').textContent = g ? (me.reloadT > 0 ? '…' : me.ammo) : w.slot === 3 ? me.ammo : ''; $('#am span').textContent = g ? ' / ' + w.mag : w.slot === 3 ? ' こ' : ''; document.querySelectorAll('.sl').forEach((e, i) => { const n = me.inv[i]; if (!n) return; e.classList.toggle('on', i === me.slot); e.lastChild.textContent = n.d.type === 'gun' || n.d.type === 'rocket' ? n.ammo : n.d.slot === 3 ? '×' + n.ammo : ''; }); return; } $('#am p').textContent = w.name; $('#am b').textContent = w.mag ? (me.reloadT > 0 ? '…' : me.ammo) : w.count ? me.ammo : ''; $('#am span').textContent = w.mag ? ' / ' + (me.res ? me.res[w.am] : w.mag) : ''; document.querySelectorAll('.sl').forEach((e, i) => { e.classList.toggle('on', i === me.slot); e.classList.toggle('out', i === 3 && me.inv[3].ammo <= 0); e.lastChild.textContent = i === 3 ? me.inv[3].ammo : ''; }); }
const nums = []; function num(p, d, h) { const last = nums.find(n => performance.now() - n.b < 120 && n.p.distanceTo(p) < 1.2); if (last) { last.v += d; last.e.textContent = last.v; if (h) last.e.className = 'num h'; last.b = performance.now(); return; } const e = document.createElement('div'); e.className = 'num' + (h ? ' h' : ''); e.textContent = d; $('#nums').append(e); nums.push({ e, p: p.clone(), t: 0, v: d, b: performance.now(), x: (Math.random() - .5) * 50 }); }
let scopeUI = null, hmT = 0; function hitmark(h, k) { hmT = k ? .32 : .16; $('#hm').style.setProperty('--hm', k ? '#ff4f3e' : h ? '#ffd42a' : '#fff'); }
[...$('#hm').children].forEach((e, i) => e.style.transform = `rotate(${45 + i * 90}deg) translateX(15px)`);
const dirs = []; function dirMark(a) { let d = dirs.find(q => q.a === a); if (!d) { const e = document.createElement('i'); $('#dir').append(e); d = { a, e }; dirs.push(d); } d.t = 1; d.p = a.pos.clone(); }
function feed(a, b, z) { const e = document.createElement('div'), c = x => x.team ? 'cb' : 'ca'; e.innerHTML = `<span class="${c(a)}">${a === b ? '' : a.name}</span><img alt="" src="assets/icon_${a.w.id === 'none' ? 'katana' : a.w.id}.webp">${z === 'head' ? '<span class="hs">頭</span>' : ''}<span class="${c(b)}">${b.name}</span>`; $('#feed').append(e); setTimeout(() => e.remove(), 4500); while ($('#feed').children.length > 4) $('#feed').firstChild.remove(); }
const proj = p => { const q = p.clone().project(camera); return q.z > 1 ? null : [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; };
function hud(dt) {
  const t = Math.max(0, match.time), c = $('#clock'), s = match.range ? '練習' : `${t / 60 | 0}:${String(Math.ceil(t % 60) % 60).padStart(2, '0')}`; if (c.textContent !== s) { c.textContent = s; c.style.color = t < 11 && !match.range ? '#ff6b5e' : ''; if (t < 10 && t > 0 && match.phase === 'live' && !match.range) play('ui'); }
  const w = me.w, sc = (w.scope || w.glass) && me.ads > .8 && !me.dead && !me.sky; $('#scope').classList.toggle('hide', !sc); if (sc) { const S = scopeUI ||= new Scope($('#scope')); if ((S.dn = (S.dn || 0) - dt) <= 0) { S.dn = .1; const h = sim.trace(me, camera.position, me.dir(V(), me.pitch, me.yaw)); S.d = h ? h.t : 0; } S.draw(dt, { id: w.id, fov: w.fov * vfov(cfg.fov) * 180 / Math.PI / 63, vx, vy, sp: Math.min(1, Math.hypot(me.vel.x, me.vel.z) / 7), dist: S.d, zoom: Math.tan(vfov(cfg.fov) / 2) / Math.tan(camera.fov * Math.PI / 360), ammo: me.ammo, mag: w.mag, fired: S.sh != null && S.sh !== me.shots }); S.sh = me.shots; } const X = $('#x'); X.style.opacity = sc || me.dead || ((w.id === 'ar' || w.id === 'smg' || w.id === 'lmg') && me.ads > .85) ? 0 : 1; X.classList.toggle('ads', me.ads > .5 && !!w.mag);
  const gap = w.mag ? 4 + Math.tan(sim.spread(me) * Math.PI / 180) / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2 : 5, k = X.children; k[0].style.left = -gap - 9 + 'px'; k[1].style.left = gap + 'px'; k[2].style.top = -gap - 9 + 'px'; k[3].style.top = gap + 'px';
  hmT -= dt; const H = $('#hm'); H.style.opacity = hmT > 0 ? 1 : 0; H.style.transform = `scale(${1 + Math.max(0, hmT) * 2})`; hurtT = Math.max(0, hurtT - dt * 2.2); $('#vig').style.opacity = Math.max(hurtT * .5, me.hp < 30 && !me.dead ? .32 : 0);
  if (me.healLeft > 0) hudHp(); if (me.reloadT > 0 || me._r) { me._r = me.reloadT > 0; hudAmmo(); } if (me._a !== me.ammo) { me._a = me.ammo; hudAmmo(); }
  /* リロード：照準のまわりに進み具合の輪。弾が少ない時・弾切れの時は知らせる */
  { const R = $('#rl'), gun = w.mag > 0, rel = me.reloadT > 0 && !me.dead, low = gun && !rel && !me.dead && me.ammo <= Math.ceil(w.mag * .25);
    R.style.opacity = rel ? 1 : 0; if (rel) { const k = 1 - me.reloadT / (me.reloadMax || w.reload); R.firstElementChild.lastElementChild.style.strokeDashoffset = (1 - k) * 113; R.lastElementChild.textContent = me.tac ? 'リロード＋1' : 'リロード'; }
    const L = $('#lowammo'), msg = !low ? '' : me.ammo <= 0 ? '弾切れ！' : (touch ? '残りわずか：装填でリロード' : '残りわずか：R でリロード'); if (L.textContent !== msg) L.textContent = msg; L.classList.toggle('out', low && me.ammo <= 0);
    const rb = document.querySelector('.tb.rl'); if (rb) rb.classList.toggle('warn', low); }
  const cdi = match.br ? 5 : 2, cdv = me.inv[cdi].d.altcd, se = $('#slots').children[cdi]; if (se) se.firstChild.style.transform = `scaleY(${clamp(me.altCd / cdv, 0, 1)})`;
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.t += dt; if (n.t > .8) { n.e.remove(); nums.splice(i, 1); continue; } const p = proj(n.p); n.e.style.opacity = !p ? 0 : n.t > .5 ? (.8 - n.t) / .3 : 1; if (p) n.e.style.transform = `translate(${p[0] + 18 + n.x * Math.min(1, n.t * 3)}px,${p[1] - 20 - 60 * Math.min(1, n.t * 2)}px) scale(${1 + Math.max(0, .12 - n.t) * 5})`; }
  for (const d of dirs) { d.t -= dt; d.e.style.opacity = clamp(d.t, 0, 1); if (d.t > 0) { const a = Math.atan2(-(d.p.x - me.pos.x), -(d.p.z - me.pos.z)) - me.yaw; d.e.style.transform = `rotate(${-a}rad)`; } }
  for (const a of sim.actors) if (a.team === 0 && a !== me) { if (!a.tag) { a.tag = document.createElement('div'); a.tag.className = 'tag'; $('#nums').append(a.tag); a.tag.textContent = a.name; } const p = a.dead ? null : proj(a.pos.clone().setY(a.pos.y + 2.25)); if (a.sky === 1) { a.tag.style.display = 'none'; continue; } a.tag.style.display = p ? '' : 'none'; if (p) a.tag.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-50%)`; }
}

// ---------- input
const key = {}; let mx = 0, my = 0, vx = 0, vy = 0, mb = 0, free = false, locked = false, edge = [0, 0], quickBack = 0, touch = false;
async function lock() { if (touch) return; try { await (canvas.requestPointerLock({ unadjustedMovement: true }) || 0); } catch { try { await canvas.requestPointerLock(); } catch { setTimeout(() => { if (!document.pointerLockElement && state === 'play') freeLook(); }, 200); } } }
function freeLook() { free = true; canvas.style.cursor = 'crosshair'; }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (locked) { free = false; } else if (state === 'play' && !free && !touch) pause(); });
document.addEventListener('pointerlockerror', () => { if (state === 'play') freeLook(); });
function pause() { if (state !== 'play') return; $('#lo2t').textContent = match.range ? '武器をかえる' : '武器をかえる（次のラウンドから）'; show('pause'); mb = 0; for (const k in key) key[k] = 0; document.exitPointerLock?.(); }
function resume() { show('play'); if (match.range && cfg.load.some((l, i) => l !== me.load[i])) { const p = me.pos.clone(), y = me.yaw; me.load = cfg.load.slice(); me.spawn(p, y); me._a = null; buildSlots(); hudHp(); } lock(); }
addEventListener('mousemove', e => { if (state !== 'play' || touch) return; if (locked || free) { mx += clamp(e.movementX, -250, 250); my += clamp(e.movementY, -250, 250); } if (free) { const x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1; edge = [Math.abs(x) > .85 ? x : 0, Math.abs(y) > .85 ? y : 0]; } });
canvas.addEventListener('mousedown', e => { if (state !== 'play' || touch) return; if (!locked && !free) { lock(); return; } mb |= e.button === 0 ? 1 : e.button === 2 ? 2 : 0; }); addEventListener('mouseup', e => { mb &= ~(e.button === 0 ? 1 : e.button === 2 ? 2 : 0); }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (state === 'play' && me) nextSlot(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('keydown', e => {
  if (state === 'play') { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyF', 'KeyS', 'KeyD', 'KeyR'].includes(e.code) && !e.metaKey) e.preventDefault(); if (e.repeat) return; key[e.code] = 1; if ((match?.br ? /^Digit[1-5]$/ : /^Digit[1-4]$/).test(e.code)) me.in.slot = +e.code[5] - 1; if (match?.br) { const B = match.br; if (e.code === 'KeyE') B.eDown = B.ePress = 1; if (e.code === 'KeyH') B.quick(); if (e.code === 'KeyM') B.toggleMap(); if (e.code === 'KeyG') B.toss(); if (e.code === 'KeyQ') me.in.slot = me.slot === 5 ? (me.inv[me.lastSlot]?.d.type !== 'none' ? me.lastSlot : 0) : 5; } if (!match?.br && e.code === 'KeyQ') me.in.slot = me.slot === 2 ? 0 : 2; if (!match?.br && e.code === 'KeyG' && me.inv[3].ammo > 0 && me.slot !== 3) { me.in.slot = 3; quickBack = .34; } if (e.code === 'KeyF') view.insp = 1.6; if (e.code === 'Escape' || e.code === 'KeyP') pause(); }
  else if (e.code === 'Escape') { const o = [...document.querySelectorAll('#sett,#keys')].find(p => !p.classList.contains('hide')); if (o) o.classList.add('hide'); else if (state === 'pause') resume(); }
});
addEventListener('keyup', e => { key[e.code] = 0; if (e.code === 'KeyE' && match?.br) match.br.eDown = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; mb = 0; }); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
// touch controls
const TB = { fire: ['うつ', 'right:28px;bottom:120px;width:88px;height:88px'], ads: ['のぞく', 'right:128px;bottom:150px'], jump: ['ジャンプ', 'right:30px;bottom:40px;width:72px;height:72px'], slide: ['すべる', 'right:116px;bottom:54px'], reload: ['装填', 'right:196px;bottom:84px;width:54px;height:54px'], swap: ['武器⇄', 'right:196px;bottom:150px;width:54px;height:54px;font-size:12px'], pause: ['停止', 'left:14px;top:12px;width:50px;height:50px'], use: ['拾う', 'right:262px;bottom:92px;width:62px;height:62px;background:#ffd42a;color:#12141c'], heal: ['回復', 'right:262px;bottom:164px;width:54px;height:54px;background:#2fa86acc'], nade: ['捨てる', 'right:328px;bottom:100px;width:46px;height:46px;font-size:11px'] }, tst = { f: 0, s: 0 };
for (const k in TB) { const b = document.createElement('div'); b.className = 'tb' + (k === 'reload' ? ' rl' : '') + (/^(use|heal|nade)$/.test(k) ? ' brb ' + k : ''); b.textContent = TB[k][0]; b.style.cssText = TB[k][1]; $('#touch').append(b); let lx, ly; b.addEventListener('pointerdown', e => { e.stopPropagation(); b.setPointerCapture(e.pointerId); if (k === 'pause') return pause(); if (/^(use|heal|nade)$/.test(k)) { const B = match?.br; b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 140); if (!B) return; if (k === 'use') B.eDown = B.ePress = 1; else if (k === 'heal') B.quick(); else B.toss(); return; } if (k === 'swap') { nextSlot(1); b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); return; } if (k === 'ads' && me.w.type !== 'melee') tst.ads = !tst.ads; else tst[k] = 1; b.classList.toggle('down', !!tst[k]); lx = e.clientX; ly = e.clientY; }); b.addEventListener('pointermove', e => { if (k === 'fire' && tst.fire) { mx += (e.clientX - lx) * 2.2; my += (e.clientY - ly) * 2.2; lx = e.clientX; ly = e.clientY; } }); const up = () => { if (k === 'use' && match?.br) match.br.eDown = 0; if (k !== 'ads' || me?.w.type === 'melee') { tst[k] = 0; b.classList.remove('down'); } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
/* 武器を順番に切り替える（弾のない投げ物はとばす） */
function nextSlot(d) { if (state !== 'play' || !me) return; let n = me.slot; if (match?.br) { for (let k = 0; k < 6; k++) { n = (n + d + 6) % 6; if (me.inv[n].d.type !== 'none') break; } me.in.slot = n; return; } for (let k = 0; k < 4; k++) { n = (n + d + 4) % 4; if (!(n === 3 && me.inv[3].ammo <= 0)) break; } me.in.slot = n; }
/* スマホ：画面全体を覆う操作用の層が、武器の枠（#slots）へのタップを横取りしていた → 指の下に武器の枠があれば、そちらを押したことにする */
{ const T = $('#touch'), S = $('#stick'), pts = new Map(); T.addEventListener('pointerdown', e => { const sl = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList && el.classList.contains('sl')); if (sl && state === 'play' && me) { const i = [...sl.parentNode.children].indexOf(sl); if (i >= 0 && (match?.br || !(i === 3 && me.inv[3].ammo <= 0))) me.in.slot = i; return; } T.setPointerCapture(e.pointerId); const l = e.clientX < innerWidth * .42; if (l) { S.style.left = clamp(e.clientX - 62, 0, 999) + 'px'; S.style.bottom = clamp(innerHeight - e.clientY - 62, 0, 999) + 'px'; } pts.set(e.pointerId, { l, x: e.clientX, y: e.clientY }); });
  T.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; if (p.l) { const dx = clamp((e.clientX - p.x) / 48, -1, 1), dy = clamp((e.clientY - p.y) / 48, -1, 1); tst.s = dx; tst.f = -dy; S.firstChild.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; } else { mx += (e.clientX - p.x) * 2.2; my += (e.clientY - p.y) * 2.2; p.x = e.clientX; p.y = e.clientY; } });
  const up = e => { const p = pts.get(e.pointerId); if (p?.l) { tst.f = tst.s = 0; S.firstChild.style.transform = ''; } pts.delete(e.pointerId); }; T.addEventListener('pointerup', up); T.addEventListener('pointercancel', up); }
addEventListener('touchstart', () => { if (!touch) { touch = true; document.body.classList.add('touch'); } }, { passive: true });

function input(dt) {
  const i = me.in, hip = Math.tan(vfov(cfg.fov) / 2), sc = Math.tan(camera.fov * Math.PI / 360) / hip; let s = .0021 * cfg.sens * Math.min(1, sc);
  if (free && !locked) { mx += edge[0] * 900 * dt; my += edge[1] * 500 * dt; }
  if (touch) { const e = me.eye(), d = me.dir(V(), me.pitch, me.yaw); for (const b of sim.foes(me)) { const c = b.chest().sub(e), L = c.length(), h = Math.hypot(c.x, c.z); if (c.clone().divideScalar(L).dot(d) < Math.cos(.02 + 1.1 / L) || !env.world.clear(e, b.chest())) continue; s *= .62; if (tst.fire || Math.abs(mx) > 1) { me.yaw += Math.atan2(Math.sin(Math.atan2(-c.x, -c.z) - me.yaw), Math.cos(Math.atan2(-c.x, -c.z) - me.yaw)) * Math.min(1, dt * 4.5); me.pitch += (Math.atan2(c.y, h) - me.pitch) * Math.min(1, dt * 4.5); } break; } }
  me.yaw -= mx * s; me.pitch = clamp(me.pitch - my * s, -1.55, 1.55); vx = mx; vy = my; mx = my = 0;
  const k = (...a) => a.some(c => key[c]) ? 1 : 0; i.f = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + tst.f, -1, 1); i.s = clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + tst.s, -1, 1); i.jump = k('Space') || tst.jump ? 1 : 0; i.slide = k('ShiftLeft', 'ShiftRight', 'KeyC') || tst.slide ? 1 : 0; i.fire = mb & 1 || tst.fire ? 1 : 0; i.alt = mb & 2 || tst.ads ? 1 : 0; i.reload = k('KeyR') || tst.reload ? 1 : 0;
  if (quickBack > 0 && me.slot === 3 && !match?.br) { quickBack -= dt; if (quickBack < .06) i.fire = 1; }
}
const vfov = h => 2 * Math.atan(Math.tan(h * Math.PI / 360) * 9 / 16);

// ---------- frame
let last = 0, T = 0, ft = 16, ftN = 0;
export function frame(rdt) {
  T += rdt; renderer.info.reset(); let dt = rdt;
  if (state === 'menu' && menuRig) {
    const m = menuRig; m.t += rdt; m.a.w = W[m.show]; m.r.update(m.a, rdt); m.r.root.rotation.y = m.yaw + Math.sin(m.t * .5) * .35 + .3; const nar = innerWidth < 1081, c = V(Math.sin(m.yaw), 0, Math.cos(m.yaw)), D = nar ? 7.6 : 3.5; camera.fov = 42; camera.updateProjectionMatrix(); camera.position.copy(m.a.pos).addScaledVector(c, -D).add(V(0, (nar ? .9 : 1.35) + Math.sin(m.t * .4) * .04, 0)); camera.lookAt(m.a.pos.x, m.a.pos.y + (nar ? -.85 : 1), m.a.pos.z); fx.update(rdt, rdt); draw(); return;
  }
  if (state === 'brw' && env?.br) { const a = T * .05; camera.position.set(Math.cos(a) * 118, 62 + Math.sin(T * .13) * 8, Math.sin(a) * 118); camera.fov = 52; camera.updateProjectionMatrix(); camera.lookAt(0, 6, 0); draw(); return; }
  if (!match || !sim) return;
  if ((state === 'pause' && !match.online && !match.brNet) || (state === 'end' && !match.br)) { draw(); return; }
  if (slow > 0) { slow -= rdt; dt = rdt * .28; }
  const frozen = match.phase === 'intro' || match.phase === 'wait'; match.t -= rdt;
  if (match.phase === 'intro') { const c = Math.ceil(match.t); if (!match.range && c < match.cd && c > 0) { match.cd = c; play('beep'); } if (match.t <= 0) { match.phase = 'live'; if (!match.range) { play('go'); msg('ファイト！', '', '#ffd42a', 700); } } }
  else if (match.phase === 'live' && !match.range && !match.br) { match.time -= rdt; if (match.time <= 0) { const h = t => sim.actors.filter(a => a.team === t && !a.dead).reduce((s, a) => s + a.hp, 0); endRound(h(0) === h(1) ? -1 : h(0) > h(1) ? 0 : 1); } }
  else if (match.phase === 'over' && match.t <= 0) { if (match.final) return finish(); if (!(match.online && NET.guest)) nextRound(); }
  if (!me.dead && state === 'play') input(rdt); else { mx = my = 0; if (state !== 'play') { const i = me.in; i.f = i.s = i.fire = i.alt = i.jump = i.slide = 0; } }
  if (match.br) match.br.tick(dt, rdt); else for (const a of sim.actors) { if (a.bot) a.bot.think(dt, frozen); if (a.dummy && !a.dead) { a.ph += dt; a.in.s = Math.sin(a.ph * 1.1) > 0 ? .5 : -.5; a.hp = a.dead ? 0 : a.hp; const d = me.pos; a.yaw = Math.atan2(-(d.x - a.pos.x), -(d.z - a.pos.z)); if (a.pos.distanceTo(a.home) > 2.2) { const q = a.home.clone().sub(a.pos), s = Math.sin(a.yaw), c = Math.cos(a.yaw); a.in.s = clamp(q.x * c - q.z * s, -.5, .5); a.in.f = clamp(-(q.x * s + q.z * c), -.5, .5); } else a.in.f = 0; } }
  const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) sim.step(dt / n, frozen);
  if (match.online) netTick(rdt);
  if (match.br) match.br.rigs(dt); else for (const a of sim.actors) if (!a.dead && a !== me) a.rig.update(a, dt);
  for (const [q, m] of shells) { m.position.copy(q.p); if (q.k === 'arrow') m.lookAt(q.p.clone().sub(q.v)); else if (q.k !== 'rocket') { m.rotation.x += dt * 9; m.rotation.z += dt * 5; } }
  // camera
  const z = me.w.type === 'gun' || me.w.type === 'rocket' ? me.ads : 0, sp = Math.hypot(me.vel.x, me.vel.z), bf = vfov(cfg.fov) * 180 / Math.PI, tf = bf + ((me.w.fov ? me.w.fov * bf / 63 : bf) - bf) * z * z * (3 - 2 * z) + clamp(sp - 7.5, 0, 8) * .9 * (1 - z); camera.fov += (tf - camera.fov) * (1 - Math.exp(-18 * rdt)); camera.updateProjectionMatrix();
  const sh = fx.trauma ** 2 * cfg.shake;
  if (match.br && match.br.camera(rdt)) { } else if (me.dead && deathCam) { deathCam.t += rdt; const ally = sim.actors.find(a => a.team === 0 && a !== me && !a.dead), k = ally && deathCam.t > 1.6 ? ally : null, c = k ? k.pos.clone().setY(k.pos.y + 1.5) : deathCam.p, y = k ? k.yaw : me.yaw + deathCam.t * .25, dir = V(Math.sin(y), .35, Math.cos(y)).normalize(), h = env.world.ray(c, dir, 4), want = c.clone().addScaledVector(dir, h ? Math.max(.4, h.t - .3) : 3.8); camera.position.lerp(want, 1 - Math.exp(-6 * rdt)); camera.lookAt(k ? c : deathCam.k && !deathCam.k.dead ? deathCam.k.chest() : c); }
  else { me.eye(camera.position); camera.position.y += me.stepOff; camera.rotation.set(me.pitch + me.recP + sh * .05 * Math.sin(T * 51), me.yaw + me.recY + sh * .05 * Math.sin(T * 69), (me.sliding ? -.045 : 0) + sh * .06 * Math.sin(T * 33), 'YXZ'); }
  setListener(camera.position.x, camera.position.z, camera.rotation.y);
  for (const a of sim.actors) if (a.remote && !a.dead) {           /* 通信の相手の足音（位置の動きから） */
    const lp = a._lp || (a._lp = a.pos.clone()), hs = Math.hypot(a.pos.x - lp.x, a.pos.z - lp.z) / Math.max(dt, 1e-3), dy = Math.abs(a.pos.y - lp.y); lp.copy(a.pos);
    if (hs > 2 && hs < 14 && dy < .08) { a.stepT = (a.stepT || 0) + hs * dt; if (a.stepT > 2.5) { a.stepT = 0; play('step', a.pos, 1.6); } }
  } fx.update(dt, rdt); if (!me.dead && !me.sky) view.update(me, dt, vx, vy); hud(rdt); draw();
}
let hpS = -1;
function draw() { if (env?.br) brView(); if (match?.br && me && hpS !== Math.ceil(me.hp)) { hpS = Math.ceil(me.hp); hudHp(); } renderer.clear(); renderer.render(scene, camera); if (view && me && !me.dead && !me.sky && !me.down && state !== 'menu' && state !== 'brw') { renderer.clearDepth(); renderer.render(view.scene, view.cam); } }
function loop(t) { const r = Math.min(.1, (t - last) / 1000 || .016); last = t; if (!window.__manual) { frame(r); ft += (r * 1000 - ft) * .03; if (state === 'play' && ++ftN > 240) { ftN = 0; if (ft > 26 && pr > .6) { pr = Math.max(.6, pr * .82); renderer.setPixelRatio(pr); resize(); } } } }

// ---------- settings
const SET = [['sens', '感度', .2, 3, .05], ['fov', '視野角', 75, 120, 1], ['sfx', '効果音', 0, 1, .05], ['mus', '音楽', 0, 1, .05], ['shake', '画面ゆれ', 0, 1, .1], ['q', '画質', 0, 2, 1]];
function settings() { $('#sets').innerHTML = SET.map(([k, n, a, b, s]) => `<label class="set">${n}<input id="s_${k}" type="range" min="${a}" max="${b}" step="${s}" value="${cfg[k]}"><span></span></label>`).join(''); for (const [k] of SET) { const e = $('#s_' + k), f = () => { cfg[k] = +e.value; e.nextSibling.textContent = k === 'q' ? ['軽い', '標準', '高い'][cfg.q] : k === 'sens' ? cfg[k].toFixed(2) : k === 'fov' ? cfg[k] + '°' : Math.round(cfg[k] * 100); }; f(); e.oninput = () => { f(); if (k === 'q') cfg.qSet = 1; save(); if (k === 'q') quality(); setVol(cfg.sfx, cfg.mus); }; } }
const open = id => () => { initAudio(); play('ui'); $(id).classList.remove('hide'); }; $('#bset').onclick = $('#pset').onclick = open('#sett'); $('#bkeys').onclick = $('#pkeys').onclick = open('#keys'); document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.pan').classList.add('hide'));
$('#go').onclick = start; $('#again').onclick = () => match?.br ? brOpen() : start(); $('#mmx').onclick = () => { NET.cancel(); clearTimeout(findMatch.t); $('#mm').classList.add('hide'); }; $('#resume').onclick = resume; $('#quit').onclick = $('#tomenu').onclick = toMenu;

// ---------- boot
try {
  renderer.setPixelRatio(1); const [wp, wp2, fg, fa, ...tx] = await Promise.all([glb(LOWQ ? 'weapons_lite' : 'weapons'), null, glb(LOWQ ? 'fighter_lite' : 'fighter'), glb('fparm'), ...TILES.map(n => tex(`tile_${n}.webp`))]);
  TILES.forEach((n, i) => { const t = tx[i]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; tiles[n] = t; });
  for (const o of [...wp.children]) guns[o.name] = o; if (wp2) for (const o of [...wp2.children]) guns[o.name] = o; addModels(guns); { const n = guns.none = new THREE.Object3D(); n.name = 'none'; for (const k of ['fore', 'sight', 'muzzle']) { const e = new THREE.Object3D(); e.name = 'none_' + k; e.position.set(0, -.03, k === 'muzzle' ? -.3 : -.12); n.add(e); } } fighter = fg.getObjectByName('fighter') || fg; arm = fa.getObjectByName('fparm') || fa; fx = new FX(scene); setVol(cfg.sfx, cfg.mus);
  /* ロビー（B1F）から来た時：?auto= で、すぐに始める（bot / team / range / random / make / join） */
  const AUTO = QS.get('auto'), qm = QS.get('map');
  if (qm && MAPS[qm]) cfg.map = qm; else if (qm === 'random') cfg.map = Object.keys(MAPS)[Math.random() * Object.keys(MAPS).length | 0];
  if (QS.get('lv') != null) cfg.diff = Math.max(0, Math.min(3, +QS.get('lv') | 0));
  const mi = id => MODES.findIndex(x => x.id === id);
  if (AUTO === 'bot') cfg.mode = mi('duel'); else if (AUTO === 'team') cfg.mode = mi('team'); else if (AUTO === 'range') cfg.mode = mi('range'); else if (AUTO === 'random' || AUTO === 'make' || AUTO === 'join') cfg.mode = mi('online');
  if (AUTO === 'br') { Object.assign(BRQ, { how: QS.get('how') || 'bot', map: qm || 'random', sq: QS.get('sq') === '3' ? 3 : 1, lv: clamp(+(QS.get('lv') ?? 1) | 0, 0, 3), code: QS.get('code') || '' }); settings(); setTimeout(() => { $('#load').remove(); brOpen(); }, 50); }
  else { await loadMap(cfg.map); settings(); quality(); show('menu'); menu(); stage(); $('#load').remove(); }
  if (AUTO === 'bot' || AUTO === 'team' || AUTO === 'range') setTimeout(start, 300);
  else if (AUTO === 'random') setTimeout(findMatch, 300);
  else if (AUTO === 'make') setTimeout(() => makeRoom(QS.get('pub') !== '0'), 300);
  else if (AUTO === 'join') setTimeout(() => joinRoom(QS.get('code')), 300);
  window.__g = { W, paint, SKINS, get guns() { return guns; }, get me() { return me; }, get sim() { return sim; }, get match() { return match; }, get state() { return state; }, get env() { return env; }, get view() { return view; }, frame, cfg, start, renderer, key, camera, pause, set mb(v) { mb = v; }, loadMap, loadBR, toMenu, scene, get br() { return match?.br; }, BRQ, brOpen, set state_(v) { state = v; }, brdraw() { const d = me.dead; me.dead = true; draw(); me.dead = d; } };
  renderer.setAnimationLoop(loop);
} catch (e) { console.error(e); $('#load span').textContent = '読み込みに失敗しました。ページを開き直してください。（' + e.message + '）'; }
