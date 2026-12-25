// First-person weapon view: own scene and camera so the gun never clips into walls.
import * as THREE from '../../octo/lib/three.module.js';
import { paint } from './rig.js';
import { setString } from './items.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
const HIP = { rocket: [.22, -.24, -.46], pistol: [.19, -.135, -.55], revolver: [.19, -.14, -.56], katana: [.27, -.3, -.56], hammer: [.28, -.42, -.6], grenade: [.22, -.2, -.48], smoke: [.22, -.2, -.48], medkit: [.12, -.24, -.55], smg: [.17, -.19, -.5], deagle: [.19, -.14, -.57], mpistol: [.18, -.13, -.53], stim: [.15, -.2, -.45], axe: [.28, -.36, -.6], mini: [.16, -.145, -.44], pot: [.17, -.15, -.47], bandage: [.17, -.18, -.44], bigmed: [.12, -.26, -.58], drink: [.17, -.17, -.42], impulse: [.2, -.18, -.46], bow: [.13, -.1, -.62] };
const HIPYAW = { pistol: .16, revolver: .15, deagle: .15, mpistol: .17 };   /* 拳銃は少し内向きにして、横の形が見えるように */
const ADSZ = { pistol: -.36, revolver: -.36, ar: -.25, smg: -.27, rocket: -.3, deagle: -.38, mpistol: -.36, lmg: -.25, dmr: -.3, shotgun: -.34, bow: -.5 };   /* のぞいた時の目との近さ（光学サイトは近づけて、レンズを大きく見せる） */
export class View {
  constructor(src, armSrc, env, skin, color, sun) {
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(56, 1, .01, 10); this.scene.add(this.cam); this.root = new THREE.Group(); this.cam.add(this.root);
    const l = new THREE.DirectionalLight(sun, 2.6); l.position.set(-1, 2, 1.2); this.cam.add(l, l.target); l.target.position.set(0, 0, -1);
    this.guns = {}; this.src = src; this.env = env; this.skin = skin; this.cur = null; this.arms = [0, 1].map(i => { const a = paint(armSrc.clone(true), { Main: color }, env); if (i) a.scale.x = -1;   /* 左手は鏡写し（mirror） */ this.cam.add(a); return a; });
    this.kick = 0; this.kr = 0; this.sway = V(); this.bob = 0; this.sw = 0; this.swS = 1; this.alt = 0; this.eq = 0; this.land = 0; this.insp = 0;
    this.flash = null; this.ft = 0;
  }
  dispose() { this.scene.clear(); }
  set(id) {
    if (this.cur === id) return; if (this.cur) this.guns[this.cur].visible = false; this.cur = id; this.eq = 1; this.insp = 0;
    if (!this.guns[id]) { const g = this.guns[id] = paint(this.src[id].clone(true), this.skin, this.env); this.root.add(g); g.traverse(o => { if (/_(mag|bolt)$/.test(o.name)) o.userData.p = o.position.clone(); }); }
    this.g = this.guns[id]; this.g.visible = true; const f = n => this.g.getObjectByName(id + '_' + n); this.mag = f('mag'); this.bolt = f('bolt'); this.so = f('fore').position; this.si = f('sight').position; this.mu = f('muzzle');
  }
  muzzle(cam, a) { this.set(a.w.id); this.cam.updateMatrixWorld(true); const p = this.mu.getWorldPosition(V()); return cam.localToWorld(p); }
  update(a, dt, mx, my) {
    this.set(a.w.id); const w = a.w, id = w.id, k = ease(a.ads), mel = w.type === 'melee', sp = Math.hypot(a.vel.x, a.vel.z);
    this.eq = Math.max(0, this.eq - dt * 4.2); this.kick *= Math.exp(-13 * dt); this.sw = Math.max(0, this.sw - dt * (id === 'hammer' || id === 'axe' ? 2.4 : 3.4)); this.land *= Math.exp(-9 * dt); this.insp = Math.max(0, this.insp - dt);
    this.sway.lerp(V(clamp(-mx * .0016, -.05, .05), clamp(my * .0016, -.05, .05), 0), 1 - Math.exp(-10 * dt)); const move = a.grounded && !a.sliding ? clamp(sp / 7, 0, 1) : 0; this.bob += dt * (3 + sp * 1.35);
    const hip = HIP[id] || [.17, -.185, -.5], q = 1 - k * .88, r = this.root; this.sl = (this.sl || 0) + ((a.sliding ? 1 : 0) - (this.sl || 0)) * (1 - Math.exp(-12 * dt));
    r.position.set(hip[0] + (-this.si.x - hip[0]) * k, hip[1] + (-this.si.y - hip[1]) * k, hip[2] + ((ADSZ[id] ?? -.44) - hip[2]) * k);
    r.position.x += (Math.sin(this.bob) * .012 * move + this.sway.x) * q; r.position.y += (-Math.abs(Math.cos(this.bob)) * .012 * move + Math.sin(this.bob * .3) * .002 + this.sway.y - this.land * .06 + clamp(a.vel.y * -.003, -.03, .03)) * q - this.eq * .34;
    const ks = w.kick ? clamp(w.kick[0] / 2.4, .4, 1.7) : 1; r.position.z += this.kick * .075 * ks * (1 - k * .35);
    r.rotation.set(this.kick * .13 * ks * (1 - k * .75) + this.sway.y * 1.4 * q - this.eq * .9, this.sway.x * 2.2 * q, (this.sl * .38 + Math.sin(this.bob) * .018 * move - this.sway.x * 2) * q);
    r.rotation.y += (HIPYAW[id] || 0) * (1 - k); r.rotation.z -= (HIPYAW[id] || 0) * .35 * (1 - k);
    if (id === 'katana') r.rotation.x -= .62, r.rotation.z += .3; if (id === 'hammer' || id === 'axe') r.rotation.x -= .5, r.rotation.z += .22;
    if (this.sw > 0 && !w.kick) { const t = 1 - this.sw, u = t < .16 ? -ease(t / .16) * .35 : -.35 + 1.5 * ease(Math.min(1, (t - .16) / .3)), bk = t > .5 ? 1 - ease((t - .5) / .5) : 1, s = this.swS;
      if (mel) { const u2 = u * bk; if (id === 'hammer' || id === 'axe') { r.rotation.x -= u2 * 1.5; r.position.y += u2 * .05; r.position.x -= u2 * .16; r.position.z -= u2 * .12; } else { r.rotation.z += s * u2 * 1.75; r.rotation.x -= Math.abs(u2) * .75; r.rotation.y += s * u2 * .7; r.position.x -= s * u2 * .3 - (s > 0 ? 0 : -.1); r.position.z -= Math.abs(u2) * .13; } }
      else { r.position.z -= Math.sin(t * Math.PI) * .22; r.position.y += Math.sin(t * Math.PI) * .09; } }
    if (this.insp > 0) { const t = Math.sin((1 - this.insp / 1.6) * Math.PI); r.rotation.y += t * 1.1; r.rotation.z -= t * .6; r.position.x -= t * .06; r.position.z -= t * .05; }
    /* 使う道具：口もとへ持ち上げて飲む・巻く・開ける */
    if (w.type === 'use') { const b = a.busy, T = b && b.T ? clamp((b.T - b.t) / .35, 0, 1) * clamp(b.t / .25, 0, 1) : 0, u = ease(T), dr = id !== 'bandage' && id !== 'bigmed', tt = b ? b.T - b.t : 0; r.rotation.y += .35 * (1 - u); r.rotation.z -= .12 * (1 - u); if (dr) { r.position.x -= u * hip[0] * .85; r.position.y += u * .085; r.position.z += u * .13; r.rotation.x += u * (1.35 + Math.sin(tt * 7) * .07); } else if (id === 'bandage') { r.position.x -= u * .13; r.position.y += u * .03 + Math.sin(tt * 9) * .02 * u; r.position.z += Math.cos(tt * 9) * .03 * u; r.rotation.z += Math.sin(tt * 9) * .5 * u; r.rotation.x += Math.cos(tt * 9) * .4 * u; } else { r.position.y += u * .05; r.rotation.x += u * (.35 + Math.sin(tt * 12) * .03); r.rotation.z += Math.sin(tt * 5) * .05 * u; } }
    if (id === 'bow') { const d = a.draw || 0; this.dr = (this.dr || 0) + (d - (this.dr || 0)) * (1 - Math.exp(-(d > 0 ? 30 : 60) * dt)); setString(this.g, this.dr); r.rotation.z -= .55 * (1 - k * .75) * (1 - d * .25); r.rotation.y += .12 * (1 - k); r.position.z += d * .05; r.position.y -= k * .055; r.position.x += Math.sin(performance.now() * .021) * .0012 * d; }
    let off = V(); const m = this.mag;
    if (id === 'bow') { m.visible = a.since > .3; } else if (m) { m.position.copy(m.userData.p); m.visible = true; if (id === 'revolver') m.rotation.z = (a.ammo || 0) * Math.PI / 3; if (id === 'rocket') m.visible = a.ammo > 0 || a.reloadT > 0; }
    if (a.reloadT > 0) { const t = 1 - a.reloadT / (a.reloadMax || w.reload), e = Math.sin(Math.min(1, t * 1.15) * Math.PI); r.rotation.z += e * .45; r.rotation.x += e * .28; r.position.y -= e * .05; const o = clamp(t < .5 ? (t - .1) / .25 : (.8 - t) / .22, 0, 1); off.set(0, -o * .24, o * .05); if (m && id !== 'rocket') m.position.add(off); else if (m) { m.position.z -= o * .5; off.set(0, -o * .1, -o * .1); } }
    if (this.bolt) { const b = this.bolt; b.position.copy(b.userData.p); const c = id === 'shotgun' || id === 'sniper' ? clamp(Math.sin(clamp((a.since - .22) / .42, 0, 1) * Math.PI), 0, 1) * (a.shots ? 1 : 0) : clamp(1 - a.since / .09, 0, 1) * (a.shots ? 1 : 0); b.position.z += c * (id === 'shotgun' ? .11 : .05); if (id === 'shotgun') off.z += c * .11; }
    const hide = (w.scope || w.glass) && k > .8; r.visible = !hide; r.updateMatrixWorld(true); const inv = this.cam.matrixWorld.clone().invert();
    const place = (arm, p, e) => { arm.visible = !hide; const h = p.applyMatrix4(r.matrix); const d = h.clone().sub(e).normalize(); arm.position.copy(h).addScaledVector(d, -.395); arm.quaternion.setFromUnitVectors(V(0, 0, -1), d); };
    if (id === 'bow') { place(this.arms[0], V(.012, .045, m.position.z + .02), V(.55, -.45, .35)); place(this.arms[1], V(0, -.02, .03), V(-.42, -.55, -.05)); } else place(this.arms[0], V(0, mel ? -.02 : w.type === 'use' ? -.03 : -.06, .02), V(.4, -.6, .0));
    const two = !['katana', 'grenade', 'smoke', 'stim', 'mini', 'pot', 'drink', 'impulse', 'bow'].includes(id); if (id === 'bow') { } else if (two) place(this.arms[1], this.so.clone().add(off), V(-.3, -.62, -.12)); else { this.arms[1].visible = !hide; this.arms[1].position.set(-.36, -.52 + this.sway.y, -.3); this.arms[1].quaternion.setFromEuler(new THREE.Euler(.35, -.35, 0)); }
    if (this.flash) { this.ft -= dt; this.flash.visible = this.ft > 0 && !hide; if (this.flash.visible) this.flash.position.copy(this.mu.getWorldPosition(V()).applyMatrix4(inv)); }
  }
  shot(w) { this.kick = Math.min(1.5, this.kick + 1); this.ft = .04; if (this.flash) { this.flash.scale.setScalar((w.kick[0] > 3 ? .42 : .24) * (.8 + Math.random() * .4)); this.flash.material.rotation = Math.random() * 6; } }
}
