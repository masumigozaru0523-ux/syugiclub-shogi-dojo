import * as THREE from '../../octo/lib/three.module.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), DOWN = V(0, -1, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const t1 = V(), t2 = V(), t3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

export function paint(root, colors, env, k = 1) {    // give a clone its own materials
  const map = new Map();
  root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    let m = map.get(o.material); if (!m) { m = o.material.clone(); m.envMap = env; m.envMapIntensity = k; const c = colors[o.material.name.split('.')[0]]; if (c) { m.color.set(c); if (m.emissive.getHex()) m.emissive.set(c); } if (o.material.name === 'Body' && colors.metal) { m.metalness = colors.metal; m.roughness = .25; } map.set(o.material, m); }
    o.material = m;
  });
  return root;
}
const HOLD = { none: [.1, -.04, -.3], lmg: [.1, -.04, -.3], dmr: [.1, -.04, -.3], deagle: [.08, .05, -.4], mpistol: [.08, .05, -.4], axe: [.2, -.14, -.33], stim: [.1, -.06, -.36], ar: [.1, -.04, -.3], smg: [.1, -.04, -.3], shotgun: [.1, -.04, -.27], sniper: [.1, -.04, -.3], rocket: [.2, .08, -.26], pistol: [.08, .05, -.4], revolver: [.08, .05, -.4], katana: [.2, -.1, -.34], hammer: [.2, -.16, -.32], grenade: [.22, .02, -.3], medkit: [.1, -.1, -.36], smoke: [.22, .02, -.3], mini: [.18, .0, -.32], pot: [.18, .0, -.32], bandage: [.16, .0, -.32], bigmed: [.1, -.1, -.36], drink: [.18, .0, -.32], impulse: [.22, .02, -.3], bow: [.06, .12, -.46] };

/* 遠くの人：骨ごと・材質ごとに分かれた部品を、骨ごとに 1〜2 個へまとめた軽い姿（色は頂点の色）。形は全員で使い回す */
const lit = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.42,.46,.52)+vec3(.22)*normalize(vNormal).y);'); }; m.customProgramCacheKey = () => 'far'; return m; };
const LG = {}, LM = lit(new THREE.MeshLambertMaterial({ vertexColors: true }));
/* 近い頂点どうしをまとめて、形を粗くする（cell：まとめる大きさ m） */
function coarse(t, cell) {
  const n = t.p.length / 3, id = new Int32Array(n), K = new Map(), A = []; for (let i = 0; i < n; i++) { const k = Math.round(t.p[i * 3] / cell) + '_' + Math.round(t.p[i * 3 + 1] / cell) + '_' + Math.round(t.p[i * 3 + 2] / cell); let e = K.get(k); if (e === undefined) { e = A.length; K.set(k, e); A.push([0, 0, 0, 0]); } const q = A[e]; q[0] += t.p[i * 3]; q[1] += t.p[i * 3 + 1]; q[2] += t.p[i * 3 + 2]; q[3]++; id[i] = e; }
  const o = { p: [], n: [], c: [] }, seen = new Set(); for (let i = 0; i < n; i += 3) { const a = id[i], b = id[i + 1], c = id[i + 2]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); for (let j = 0; j < 3; j++) { const q = A[id[i + j]]; o.p.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); for (let m = 0; m < 3; m++) { o.n.push(t.n[(i + j) * 3 + m]); o.c.push(t.c[(i + j) * 3 + m]); } } } return o;
}
function joined(root, stop, split, cell) {   // root の中のメッシュを、いちばん近い stop の節ごとにまとめる → [[節の名前, 本体の形, チーム色の形]]
  root.updateMatrixWorld(true); const by = new Map(), c = new THREE.Color(), vis = o => { for (let q = o; q && q !== root.parent; q = q.parent) if (!q.visible) return false; return true; };
  root.traverse(o => { if (!o.isMesh || !o.geometry.attributes.normal || !vis(o)) return; let b = o; while (b !== root && !stop(b)) b = b.parent; const m = o.material, main = split && m.name.split('.')[0] === 'Main', e = by.get(b) || by.set(b, [{ p: [], n: [], c: [] }, { p: [], n: [], c: [] }]).get(b), t = e[main ? 1 : 0], g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), M = new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(o.matrixWorld), P = g.attributes.position, N = g.attributes.normal, v = V(), nm = new THREE.Matrix3().getNormalMatrix(M); c.copy(m.color); if (m.emissive && m.emissiveIntensity > .1) c.lerp(m.emissive, m.emissive.getHex() ? .5 : 0); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); t.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); t.n.push(v.x, v.y, v.z); t.c.push(c.r, c.g, c.b); } });
  const geo = t0 => { if (!t0.p.length) return null; const t = coarse(t0, cell); if (!t.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3)); return g; }; return [...by].map(([b, e]) => [b.name, geo(e[0]), geo(e[1])]);
}
export class Rig {
  constructor(src, guns, env, color, hat, skin) {
    this.hat = hat; this.color = color; this.root = new THREE.Group(); const f = paint(src.clone(true), { Main: color }, env); this.root.add(f); this.n = {}; this.parts = [];
    f.traverse(o => { this.n[o.name] = o; if (/_m$|^hat_/.test(o.name)) this.parts.push(o); if (/^hat_/.test(o.name)) o.visible = o.name === 'hat_' + hat; });
    this.gun = new THREE.Group(); this.n.torso.add(this.gun); this.gun.position.set(0, .36, 0);
    this.guns = {}; this.src = guns; this.env = env; this.skin = skin; this.ph = 0; this.lean = 0; this.slideK = 0; this.swing = 0; this.recoil = 0; this.air = 0; this.cur = null;
    this.flashMats = []; f.traverse(o => { if (o.isMesh && !this.flashMats.includes(o.material)) this.flashMats.push(o.material); });
  }
  /* 遠い時は軽い姿に切りかえる */
  far(on) {
    if (!!this.isFar === on) return; this.isFar = on;
    if (on && !this.lo) { const B = new Set(['hips', 'torso', 'head', 'armR', 'armL', 'foreR', 'foreL', 'legR', 'legL', 'shinR', 'shinL']), f = this.root.children[0], gv = this.gun.visible; this.gun.visible = false; const L = LG['h' + this.hat] ||= joined(f, o => B.has(o.name), true, .032); this.gun.visible = gv; this.hi = []; f.traverse(o => { if (o.isMesh) { let q = o, g = false; while (q && q !== f) { if (q === this.gun) g = true; q = q.parent; } if (!g) this.hi.push(o); } }); const mm = this.loM = lit(new THREE.MeshLambertMaterial({ color: this.color })); this.lo = []; for (const [n, a, b] of L) for (const [g, m] of [[a, LM], [b, mm]]) if (g) { const h = new THREE.Mesh(g, m); h.castShadow = true; (this.n[n] || f).add(h); this.lo.push(h); } }
    for (const o of this.hi) o.layers.set(on ? 9 : 0); for (const o of this.lo) o.visible = on; if (this.cur) { const id = this.cur; this.guns[id].visible = !on; } this.farGun();
  }
  farGun() { if (this.fg) this.fg.visible = false; if (!this.isFar || !this.cur || this.cur === 'none') return; const id = this.cur, G = this.guns[id]; G.visible = false; let h = (this.fgs ||= {})[id]; if (!h) { const gs = LG['g' + id] ||= (() => { const c = paint(this.src[id].clone(true), this.skin, this.env); c.position.set(0, 0, 0); return joined(c, () => false, false, .022)[0][1]; })(); h = this.fgs[id] = new THREE.Mesh(gs, LM); this.gun.add(h); } h.visible = true; this.fg = h; }
  setGun(id) {
    if (this.cur === id) return; if (this.cur) this.guns[this.cur].visible = false; this.cur = id;
    if (!this.guns[id]) { const g = this.guns[id] = paint(this.src[id].clone(true), this.skin, this.env); this.gun.add(g); g.position.set(...HOLD[id]); if (id === 'katana' || id === 'hammer' || id === 'axe') g.rotation.set(-.6, 0, -.15); }
    this.guns[id].visible = true; if (this.isFar) this.farGun();
  }
  socket(name, out) { const s = this.guns[this.cur]?.getObjectByName(this.cur + '_' + name); return s ? s.getWorldPosition(out) : this.gun.getWorldPosition(out); }
  ik(side, target, bend) {         // two-bone arm in torso space
    const up = this.n['arm' + side], lo = this.n['fore' + side], s = up.position, a = .23, b = .22;
    const d = t1.copy(target).sub(s), L = clamp(d.length(), .06, a + b - .004); d.normalize();
    const c = (a * a + L * L - b * b) / (2 * a * L), sn = Math.sqrt(Math.max(0, 1 - c * c));
    const pole = t2.copy(bend).addScaledVector(d, -bend.dot(d)).normalize();
    const ud = t3.copy(d).multiplyScalar(c).addScaledVector(pole, sn); up.quaternion.setFromUnitVectors(DOWN, ud);
    const el = ud.multiplyScalar(a), hd = d.multiplyScalar(L).sub(el).normalize(); q1.setFromUnitVectors(DOWN, hd); lo.quaternion.copy(q2.copy(up.quaternion).invert()).multiply(q1);
  }
  update(a, dt) {
    const n = this.n, k = 1 - Math.exp(-14 * dt), sp = Math.hypot(a.vel.x, a.vel.z);
    this.root.position.copy(a.pos); this.root.rotation.y = a.yaw; this.setGun(a.w.id);
    const fx = -(Math.sin(a.yaw) * a.vel.x + Math.cos(a.yaw) * a.vel.z), sx = Math.cos(a.yaw) * a.vel.x - Math.sin(a.yaw) * a.vel.z;
    this.slideK += ((a.sliding || a.down ? 1 : 0) - this.slideK) * k; this.air += ((a.grounded ? 0 : 1) - this.air) * k;
    const run = clamp(sp / 7, 0, 1.2) * (1 - this.slideK) * (1 - this.air * .7); this.ph += dt * (5 + sp * 1.25) * (run > .05 ? 1 : 0);
    const s = Math.sin(this.ph), dir = fx < -1 ? -1 : 1, K = this.slideK, A = this.air;
    n.hips.position.y = .86 + Math.abs(Math.cos(this.ph)) * .05 * run - K * .44;
    n.hips.rotation.y = clamp(-sx / 9, -.6, .6) * (1 - K); n.torso.rotation.y = -n.hips.rotation.y; n.hips.rotation.x = K * .45;
    const pit = a.pitch; n.torso.rotation.x = -run * .1 * dir + pit * .35 - K * .5 ; n.head.rotation.x = pit * .5 + K * .25 + run * .06;
    n.legR.rotation.x = s * .95 * run * dir + K * 1.35 + A * .7; n.legL.rotation.x = -s * .95 * run * dir + K * .75 - A * .25;
    n.shinR.rotation.x = -(Math.max(0, -Math.cos(this.ph)) * 1.3 * run + K * .25 + A * 1.1); n.shinL.rotation.x = -(Math.max(0, Math.cos(this.ph)) * 1.3 * run + K * 1.2 + A * .6);
    this.recoil *= Math.exp(-12 * dt); this.swing = Math.max(0, this.swing - dt * 3.2);
    this.gun.rotation.set(pit * .65 + K * .05 + this.recoil * .12 - (a.reloadT > 0 ? .5 : 0), 0, 0);
    const G = this.guns[this.cur], mel = a.w.type === 'melee';
    const w = Math.sin(this.swing * Math.PI); if (mel) { this.gun.rotation.x -= w * 1.3; this.gun.rotation.y = w * .9 * (a.swingSide || 1); } else G.position.z = HOLD[this.cur][2] + this.recoil * .07;
    G.updateMatrix(); this.gun.updateMatrix(); if (this.isFar && this.fg) { this.fg.position.copy(G.position); this.fg.quaternion.copy(G.quaternion); }
    const r = V(G.position.x, G.position.y - .06, G.position.z + .02).applyMatrix4(this.gun.matrix); this.ik('R', r, t3.clone().set(.6, -1, .5));
    const f = G.getObjectByName(this.cur + '_fore'), l = f.position.clone().applyMatrix4(G.matrix).applyMatrix4(this.gun.matrix);
    if (a.reloadT > 0) l.add(V(0, -.12 + Math.sin(a.reloadT * 9) * .06, .12)); if (a.w.type === 'throw' || a.w.type === 'use' || this.cur === 'katana') l.set(-.34, .12, -.2);
    this.ik('L', l, t3.clone().set(-.6, -1, .4));
    const fl = a.flash > 0 ? .6 : 0; if (fl !== this.fl) { this.fl = fl; if (this.loM) this.loM.emissive.set(fl ? '#ff5b5b' : '#000'); for (const m of this.flashMats) if (m.name !== 'Eye') { m.emissive.set(fl ? '#ff5b5b' : '#000'); m.emissiveIntensity = 1; } }
  }
}
