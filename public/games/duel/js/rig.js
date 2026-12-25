import * as THREE from '../lib/three.module.js';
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
const HOLD = { none: [.1, -.04, -.3], lmg: [.1, -.04, -.3], dmr: [.1, -.04, -.3], deagle: [.08, .05, -.4], mpistol: [.08, .05, -.4], axe: [.2, -.14, -.33], stim: [.1, -.06, -.36], ar: [.1, -.04, -.3], smg: [.1, -.04, -.3], shotgun: [.1, -.04, -.27], sniper: [.1, -.04, -.3], rocket: [.2, .08, -.26], pistol: [.08, .05, -.4], revolver: [.08, .05, -.4], katana: [.2, -.1, -.34], hammer: [.2, -.16, -.32], grenade: [.22, .02, -.3], medkit: [.1, -.1, -.36], smoke: [.22, .02, -.3] };

export class Rig {
  constructor(src, guns, env, color, hat, skin) {
    this.root = new THREE.Group(); const f = paint(src.clone(true), { Main: color }, env); this.root.add(f); this.n = {}; this.parts = [];
    f.traverse(o => { this.n[o.name] = o; if (/_m$|^hat_/.test(o.name)) this.parts.push(o); if (/^hat_/.test(o.name)) o.visible = o.name === 'hat_' + hat; });
    this.gun = new THREE.Group(); this.n.torso.add(this.gun); this.gun.position.set(0, .36, 0);
    this.guns = {}; this.src = guns; this.env = env; this.skin = skin; this.ph = 0; this.lean = 0; this.slideK = 0; this.swing = 0; this.recoil = 0; this.air = 0; this.cur = null;
    this.flashMats = []; f.traverse(o => { if (o.isMesh && !this.flashMats.includes(o.material)) this.flashMats.push(o.material); });
  }
  setGun(id) {
    if (this.cur === id) return; if (this.cur) this.guns[this.cur].visible = false; this.cur = id;
    if (!this.guns[id]) { const g = this.guns[id] = paint(this.src[id].clone(true), this.skin, this.env); this.gun.add(g); g.position.set(...HOLD[id]); if (id === 'katana' || id === 'hammer' || id === 'axe') g.rotation.set(-.6, 0, -.15); }
    this.guns[id].visible = true;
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
    G.updateMatrix(); this.gun.updateMatrix();
    const r = V(G.position.x, G.position.y - .06, G.position.z + .02).applyMatrix4(this.gun.matrix); this.ik('R', r, t3.clone().set(.6, -1, .5));
    const f = G.getObjectByName(this.cur + '_fore'), l = f.position.clone().applyMatrix4(G.matrix).applyMatrix4(this.gun.matrix);
    if (a.reloadT > 0) l.add(V(0, -.12 + Math.sin(a.reloadT * 9) * .06, .12)); if (a.w.type === 'throw' || this.cur === 'katana') l.set(-.34, .12, -.2);
    this.ik('L', l, t3.clone().set(-.6, -1, .4));
    const fl = a.flash > 0 ? .6 : 0; if (fl !== this.fl) { this.fl = fl; for (const m of this.flashMats) if (m.name !== 'Eye') { m.emissive.set(fl ? '#ff5b5b' : '#000'); m.emissiveIntensity = 1; } }
  }
}
