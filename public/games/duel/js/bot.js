// Bot = perceive (8 Hz facts) -> decide (hunt / fight / hide) -> path -> steer -> press the same buttons a player has.
import * as THREE from '../../octo/lib/three.module.js';
import { SLOTS } from './data.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);
const IDEAL = { lmg: 14, dmr: 20, deagle: 12, mpistol: 7, axe: 1.8, ar: 13, smg: 7, shotgun: 4.5, sniper: 22, rocket: 11, pistol: 10, revolver: 13, katana: 1.8, hammer: 1.9 };

export class Bot {
  constructor(a, sim, df) { this.a = a; this.sim = sim; this.df = df; a.bot = this; this.reset(); }
  reset() { this.mode = 'hunt'; this.tgt = null; this.see = false; this.seeT = 0; this.lost = 0; this.known = null; this.path = null; this.pi = 0; this.tPer = Math.random() * .12; this.tPath = 0; this.tStr = 0; this.str = 1; this.err = V(); this.eg = V(); this.tErr = 0; this.burst = 0; this.rest = 0; this.modeT = 0; this.stuck = 0; this.tSlot = 0; this.utilT = rnd(3, 8); this.headAim = false; this.aimY = this.a.yaw; this.aimP = 0; this.lastP = this.a.pos.clone(); this.patience = 0; this.side = Math.random() < .5 ? 1 : -1; }
  hear(b) { if (!this.see) { this.known = b.pos.clone(); this.tgt = this.tgt && !this.tgt.dead && this.see ? this.tgt : b; this.lost = Math.min(this.lost, 1); } }
  hurt(b) { if (b === this.a) return; this.known = b.pos.clone(); if (!this.see) { this.tgt = b; this.lookAt = b.pos.clone(); this.lookT = 1; } }
  perceive() {
    const a = this.a, w = this.sim.world, e = a.eye(), d = a.dir(V(), a.pitch, a.yaw); let best = null, bs = 1e9;
    for (const b of this.sim.foes(a)) {
      const c = b.chest(), L = c.distanceTo(e), dot = c.clone().sub(e).normalize().dot(d);
      if (L > 5 && dot < (b === this.tgt && this.see ? -.3 : .15)) continue;
      if (!w.clear(e, c) && !w.clear(e, b.head())) continue; const s = L - (b === this.tgt ? 4 : 0); if (s < bs) { bs = s; best = b; }
    }
    if (best) { if (!this.see || this.tgt !== best) { this.seeT = 0; this.headAim = Math.random() < this.df.head; this.newErr(1.5); } this.tgt = best; this.see = true; this.known = best.pos.clone(); this.lost = 0; } else this.see = false;
  }
  newErr(k = 1) { const r = Math.sqrt(Math.random()) * k, t = Math.random() * 6.28; this.eg.set(Math.cos(t) * r, Math.sin(t) * r * .7, 0); }
  go(p, flank) { const w = this.sim.world, a = this.a; const q = this.known; this.path = w.path(a.pos, p, flank && q ? n => Math.hypot(n.x - q.x, n.z - q.z) < 7 ? 1.4 : 0 : null); this.pi = 1; this.tPath = rnd(.5, .9); }
  hide() {                          // nearest node the enemy cannot see
    const a = this.a, t = this.known || this.tgt?.pos; if (!t) return; const e = V(t.x, t.y + 1.6, t.z); let b = null, bs = 1e9;
    for (let i = 0; i < 70; i++) { const n = this.sim.world.reach[Math.random() * this.sim.world.reach.length | 0], d = Math.hypot(n.x - a.pos.x, n.z - a.pos.z) + Math.abs(n.y - a.pos.y) * 2, te = Math.hypot(n.x - t.x, n.z - t.z); if (d > 16 || te < 4) continue; const s = d - te * .35; if (s < bs && !this.sim.world.clear(e, { x: n.x, y: n.y + 1.1, z: n.z })) { bs = s; b = n; } }
    if (b) this.go(b);
  }
  think(dt, frozen) {
    const a = this.a, i = a.in, df = this.df, sim = this.sim, w = sim.world; i.f = i.s = i.jump = i.slide = i.fire = i.alt = i.reload = 0; if (a.dead) return;
    if ((this.tPer -= dt) <= 0) { this.tPer = .12; this.perceive(); }
    if (frozen) return;
    if (this.see) this.seeT += dt; else this.lost += dt; this.modeT -= dt; this.tPath -= dt; this.utilT -= dt; this.lookT = (this.lookT || 0) - dt;
    if (this.tgt?.dead) { this.tgt = null; this.see = false; }
    if (!this.tgt) { const f = sim.foes(a); if (f.length) this.tgt = f.reduce((x, y) => x.pos.distanceTo(a.pos) < y.pos.distanceTo(a.pos) ? x : y); }
    // after losing someone, only a rough idea of where they are: never the live position
    if (this.tgt && (!this.known || this.lost > 5)) { const n = w.near(V(this.tgt.pos.x + rnd(-5, 5), this.tgt.pos.y, this.tgt.pos.z + rnd(-5, 5))); this.known = V(n.x, n.y, n.z); this.lost = rnd(0, 2.5); this.path = null; this.side = -this.side; }
    const t = this.tgt, L = t ? t.pos.distanceTo(a.pos) : 99, prim = a.inv[0], sec = a.inv[1], util = a.inv[3];
    // ---- decide
    const weak = a.hp < 38 && (util.d.id === 'medkit' && util.ammo > 0 || a.healLeft > 0), dry = a.reloadT > 0 || (a.slot < 2 && a.ammo <= 0);
    if (this.modeT <= 0) {
      let m = this.see ? 'fight' : 'hunt'; if ((weak || (dry && L > 5 && df.strafe > .5 && Math.random() < .7)) && this.known) { m = 'hide'; this.modeT = 1.3; this.hide(); } if (m !== this.mode && m === 'hunt') this.path = null; this.mode = m;
    }
    // ---- weapon choice
    if ((this.tSlot -= dt) <= 0 && a.slot !== 3) {
      this.tSlot = .35; let s = 0;
      if (prim.ammo <= 0 && this.see && L < 18 && sec.ammo > 0) s = 1; if (prim.d.id === 'sniper' && L < 7 && this.see && sec.ammo > 0) s = 1; if (prim.d.id === 'shotgun' && L > 17 && this.see && sec.ammo > 0) s = 1; if (a.slot === 1 && a.reloadT > 0 && L < 14) s = 1; if ((df.smart || 0) > .5 && this.see && a.slot === 0 && prim.ammo <= 0 && sec.ammo > 0 && L < 20) s = 1;   /* 弾が切れたら、リロードより持ち替えが速い */
      if (L < 3.2 && this.see && (prim.ammo <= 3 || prim.d.id === 'sniper' || prim.d.id === 'rocket') && df.strafe > .4) s = 2; if (!this.see && this.lost > 1.5 && L > 14 && prim.ammo === prim.d.mag && df.strafe > .8) s = 2; // run with the blade out
      if (s !== a.slot && !(a.slot < 2 && a.reloadT > 0 && s === 0)) i.slot = s;
    }
    if (a.slot < 2 && !this.see && a.ammo < a.w.mag * .55 && a.reloadT <= 0) i.reload = 1;
    // ---- utility
    if (util.ammo > 0 && this.utilT <= 0 && a.slot !== 3 && a.reloadT <= 0) {
      if (util.d.id === 'medkit' && a.hp < 45 && !this.see) { i.slot = 3; this.use = .4; this.utilT = 3; }
      else if (util.d.id === 'grenade' && this.known && L > 7 && L < 19 && !this.see && this.lost < 3) { i.slot = 3; this.use = .42; this.utilT = rnd(5, 11); }
      else if (util.d.id === 'smoke' && this.see && a.hp < 60) { i.slot = 3; this.use = .36; this.utilT = rnd(6, 12); } else this.utilT = .5;
    }
    let want = null;                // world-space move direction
    // ---- move
    if (this.mode === 'fight' && t) {
      const ideal = IDEAL[a.w.id] ?? 10, to = t.pos.clone().sub(a.pos).setY(0); const dist = to.length() || 1; to.divideScalar(dist); const sd = V(-to.z, 0, to.x);
      if ((this.tStr -= dt) <= 0) { this.str = Math.random() < .12 ? 0 : -Math.sign(this.str || 1) * (Math.random() < .8 ? 1 : -1); this.tStr = rnd(.3, 1.0); this.newErr(); if (Math.random() < .3 * df.strafe) i.jump = 1; else if (Math.random() < .22 * df.strafe && a.grounded) this.slideT = .5; }
      const push = clamp((dist - ideal) / 4, -1, 1); want = sd.multiplyScalar(this.str * df.strafe).addScaledVector(to, Math.abs(push) < .25 ? 0 : push * (dist > ideal ? 1 : .8));
      if (a.w.type === 'melee' || (dist > ideal + 5 && this.tPath <= 0)) { if (Math.abs(t.pos.y - a.pos.y) > .6 || a.w.type !== 'melee') { if (this.tPath <= 0) this.go(t.pos); const q = this.follow(); if (q) want = q.add(sd.multiplyScalar(.35)); } }
      // don't strafe into a wall or off the deck by accident
      if (want.lengthSq() > .01) { const n = want.clone().normalize(), px = a.pos.x + n.x * .9, pz = a.pos.z + n.z * .9; if (w.hit(px, a.pos.y + .6, a.pos.y + 1.5, pz, .3)) { this.str = -this.str; this.tStr = rnd(.3, .7); } else if (a.grounded && a.pos.y > 1.5 && !w.hit(px, a.pos.y - 1, a.pos.y, pz, .2)) { this.str = -this.str; want.multiplyScalar(-1); } }
    } else if (this.mode === 'hide') { want = this.follow(); if (!want) this.modeT = Math.min(this.modeT, .15); }
    else if (this.known) {
      if (!this.path || this.tPath <= -2.5) this.go(this.known, df.strafe > .6); want = this.follow();
      if (!want) { const n = w.some ? w.some(a.pos, 24) : w.reach[Math.random() * w.reach.length | 0]; if (n && this.lost > .8) { this.known = V(n.x, n.y, n.z).lerp(this.tgt?.pos || V(), .6); this.go(this.known); } }
      if (want && a.grounded && Math.random() < dt * .45 * df.strafe) this.slideT = .45;
    }
    if (this.slideT > 0) { this.slideT -= dt; i.slide = 1; }
    if (want && want.lengthSq() > .01) { want.setY(0); if (want.lengthSq() > 1) want.normalize(); const s = Math.sin(a.yaw), c = Math.cos(a.yaw); i.f = -(want.x * s + want.z * c); i.s = want.x * c - want.z * s; }
    // stuck guard
    if (want) { this.stuck += dt; if (this.stuck > .9) { if (this.lastP.distanceTo(a.pos) < .5) { i.jump = 1; this.path = null; this.str = -this.str; if (this.mode === 'hide') this.modeT = 0; } this.lastP.copy(a.pos); this.stuck = 0; } }
    // ---- aim
    let ty = a.yaw, tp = 0; const e = a.eye();
    if (this.see && t) {
      const k = clamp(1 - this.seeT / df.settle, 0, 1), sp = Math.hypot(t.vel.x, t.vel.z), er = df.err * (.55 + k * 1.1 + sp * .035 + (a.grounded ? 0 : .5)) * Math.PI / 180;
      const p = this.headAim && a.w.type === 'gun' ? t.head() : t.chest(); if (df.smart > .7 && a.w.type === 'gun') p.addScaledVector(t.vel, .04); if (a.w.type === 'rocket') { const ft = L / a.w.vel; p.copy(t.pos).addScaledVector(t.vel, t.grounded ? ft : 0).setY(t.pos.y + .25); }
      this.err.lerp(this.eg, 1 - Math.exp(-5 * dt)); if ((this.tErr -= dt) <= 0) { this.tErr = rnd(.25, .6); this.newErr(); }
      const d = p.sub(e), h = Math.hypot(d.x, d.z); ty = Math.atan2(-d.x, -d.z) + this.err.x * er; tp = Math.atan2(d.y, h) + this.err.y * er; this.er = er;
      if (a.slot === 3) tp += a.w.id === 'grenade' ? clamp(h * .012, 0, .3) : -.5;
    } else if (this.lookT > 0 && this.lookAt) { ty = Math.atan2(-(this.lookAt.x - e.x), -(this.lookAt.z - e.z)); }
    else if (a.slot === 3 && this.known) { const dx = this.known.x - e.x, dz = this.known.z - e.z; ty = Math.atan2(-dx, -dz); tp = clamp(Math.hypot(dx, dz) * .02, .1, .5); }
    else if (want) { const q = this.known && this.lost < 1.6 + 3 * (df.smart || 0) ? this.known.clone().sub(a.pos) : want; ty = Math.atan2(-q.x, -q.z); tp = df.smart ? clamp(Math.atan2((this.known ? this.known.y : a.pos.y) - a.pos.y, Math.hypot(q.x, q.z) || 1), -.4, .4) : 0; }   /* 強いボットは、相手がいた所を見ながら近づく（出会い頭に強い） */
    const g = 1 - Math.exp(-df.turn * dt), mx = df.turn * 1.1 * dt; a.yaw += clamp(wrap(ty - a.yaw) * g, -mx, mx); a.pitch += clamp((tp - a.pitch) * g, -mx, mx); a.pitch = clamp(a.pitch, -1.4, 1.4);
    // ---- fire
    if (a.slot === 3) { this.use -= dt; if (this.use < .1 && this.use > -.6) i.fire = 1; if (this.use < -1) i.slot = 0; return; }
    if (this.see && t && this.seeT > df.react) {
      const off = Math.hypot(wrap(ty - a.yaw) * Math.cos(tp), tp - a.pitch);
      if (a.w.type === 'melee') { if (L < a.w.range + .4) i.fire = 1; else if (L < 8 && L > 3.5 && a.altCd <= 0 && off < .15 && df.strafe > .5 && Math.random() < dt * 3) i.alt = 1; }
      else {
        i.alt = (a.w.scope || L > 12) && df.strafe > .3 ? 1 : 0; const fit = off < Math.atan2(a.w.pellets ? .7 : .42, L) + .015 && (!a.w.scope || a.ads > .9 || L < 5);
        if (a.w.auto) { if (this.burst > 0) { this.burst -= dt; if (off < .12) i.fire = 1; if (this.burst <= 0) this.rest = df.burst[1] * rnd(.6, 1.4) * clamp(L / 12, .3, 1.3); } else if ((this.rest -= dt) <= 0 && fit) this.burst = df.burst[0] * rnd(.7, 1.5); }
        else if ((this.rest -= dt) <= 0 && fit && !a.fireHeld) { i.fire = 1; this.rest = 1 / a.w.rate + rnd(.02, .28) / df.strafe + (a.w.scope ? .25 : 0); }
      }
    }
  }
  follow() {
    const a = this.a, p = this.path; if (!p || this.pi >= p.length) return null;
    for (let k = Math.min(p.length - 1, this.pi + 5); k > this.pi; k--) if (!p.slice(this.pi, k + 1).some(q => q.jump) && this.sim.world.walkable({ x: a.pos.x, y: p[k].y, z: a.pos.z }, p[k]) && Math.abs(a.pos.y - p[k].y) < .2) { this.pi = k; break; }
    const q = p[this.pi], dx = q.x - a.pos.x, dz = q.z - a.pos.z, d = Math.hypot(dx, dz); if (d < .4) { this.pi++; return this.pi < p.length ? V(dx, 0, dz).multiplyScalar(1 / (d || 1)) : null; }
    if (q.jump === 1 && q.y - a.pos.y > .5 && d < 1.3 && a.grounded) a.in.jump = 1;
    return V(dx / d, 0, dz / d);
  }
}
