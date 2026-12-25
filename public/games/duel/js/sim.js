// Shared simulation: the player and the bots run through exactly the same movement and weapon code.
import * as THREE from '../lib/three.module.js';
import { W, HP } from './data.js';
import { play } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), D = Math.PI / 180;
export const R = .34, GRAV = 21, JUMP = 7.6, SPEED = 6.9;
/* 弾倉の銃：弾を残してリロードすると、薬室に 1 発残る（＋1） */
const CHAMBER = new Set(['ar', 'smg', 'sniper', 'pistol', 'lmg', 'dmr', 'deagle', 'mpistol']);
export const newInput = () => ({ f: 0, s: 0, jump: 0, slide: 0, fire: 0, alt: 0, reload: 0, slot: -1 });

export class Actor {
  constructor(o) { Object.assign(this, o); this.pos = V(); this.vel = V(); this.in = newInput(); this.prev = newInput(); this.kills = 0; this.shots = 0; this.hits = 0; this.dealt = 0; this.load = o.load.slice(); this.spawn(V(), 0); }
  spawn(p, yaw) {
    this.pos.copy(p); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.hp = HP; this.dead = false; this.grounded = true; this.sliding = false; this.slideT = 0; this.slideCd = 0; this.h = 1.78; this.stepOff = 0;
    this.inv = this.load.map(id => ({ d: W[id], ammo: W[id].mag ?? W[id].count ?? 0 })); this.slot = 0; this.next = 0; this.reloadT = 0; this.swapT = 0; this.bloom = 0; this.recP = 0; this.recY = 0; this.shotI = 0; this.since = 9; this.ads = 0; this.altCd = 0; this.dashT = 0; this.slam = false; this.flash = 0; this.healT = 0; this.healLeft = 0; this.swingT = 0; this.swingSide = 1; this.coy = 0; this.stepT = 0; this.lastHitBy = null; this.inv0 = 1.0; this.in = newInput(); this.prev = newInput(); this.dashHit = null;
  }
  get w() { return this.inv[this.slot].d; }
  get ammo() { return this.inv[this.slot].ammo; }
  eye(o = V()) { return o.copy(this.pos).setY(this.pos.y + this.h - .17); }
  dir(o = V(), p = this.pitch + this.recP, y = this.yaw + this.recY) { return o.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); }
  head() { return this.sliding || this.down ? V(this.pos.x + Math.sin(this.yaw) * .1, this.pos.y + 1.02, this.pos.z + Math.cos(this.yaw) * .1) : V(this.pos.x, this.pos.y + 1.6, this.pos.z); }
  chest() { return V(this.pos.x, this.pos.y + (this.sliding || this.down ? .6 : 1.12), this.pos.z); }
}

export class Sim {
  constructor(world, fx, ev) { this.world = world; this.fx = fx; this.ev = ev; this.actors = []; this.proj = []; this.time = 0; }
  foes(a) { return this.actors.filter(b => b !== a && !b.dead && b.team !== a.team && b.sky !== 1); }
  step(dt, frozen) {
    this.time += dt;
    for (const a of this.actors) if (!a.dead && !a.remote && !a.sky && !a.lod) { this.move(a, dt, frozen); this.arms(a, dt, frozen); }   // 相手（オンライン）は通信で動く
    this.projectiles(dt);
    for (let i = this.world.smokes.length - 1; i >= 0; i--) { const s = this.world.smokes[i]; s.t += dt; s.r = Math.min(s.max, s.t * 8) * (s.t > s.life ? 0 : 1); if (s.t > s.life) this.world.smokes.splice(i, 1); }
  }
  move(a, dt, frozen) {
    const i = a.in, w = this.world, v = a.vel, hs = Math.hypot(v.x, v.z); if (a.down) i.jump = i.slide = 0;
    let f = frozen ? 0 : i.f, s = frozen ? 0 : i.s; const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; }
    const sy = Math.sin(a.yaw), cy = Math.cos(a.yaw), wx = -sy * f + cy * s, wz = -cy * f - sy * s;
    const max = SPEED * (a.w.speed || 1) * (a.ads > .5 && a.w.type !== 'melee' ? .62 : 1) * (a.speedK || 1);
    a.slideCd -= dt; a.coy = a.grounded ? .1 : a.coy - dt;
    if (i.slide && !a.prev.slide) a.wantSlide = .25; a.wantSlide = Math.max(0, (a.wantSlide || 0) - dt);
    if (!frozen && a.wantSlide && a.grounded && !a.sliding && a.slideCd <= 0 && hs > 3) {
      a.sliding = true; a.slideT = 0; a.wantSlide = 0; const k = Math.max(11.8, hs + 1) / hs; v.x *= k; v.z *= k; play('slide', a.isPlayer ? null : a.pos, .8);
    }
    if (a.sliding) {
      a.slideT += dt; if (a.grounded) { const k = Math.exp(-1.35 * dt); v.x *= k; v.z *= k; } v.x += wx * 5 * dt; v.z += wz * 5 * dt;
      if ((a.slideT > .85 || hs < 4 || (!i.slide && a.slideT > .3)) && !w.hit(a.pos.x, a.pos.y + 1, a.pos.y + 1.78, a.pos.z, R - .02)) { a.sliding = false; a.slideCd = .35; }
    } else if (a.dashT <= 0) {
      if (a.grounded) { const k = 1 - Math.exp(-13 * dt); v.x += (wx * max - v.x) * k; v.z += (wz * max - v.z) * k; }
      else if (m > 0) { // air control: steer without losing slide-jump or rocket speed
        const cur = v.x * wx + v.z * wz, add = Math.min(Math.max(0, max - cur), 34 * dt); v.x += wx * add; v.z += wz * add;
      }
    }
    if (a.dashT > 0) a.dashT -= dt;
    if (i.jump && !a.prev.jump) a.buf = .12; a.buf = Math.max(0, (a.buf || 0) - dt);
    if (!frozen && a.buf > 0 && a.coy > 0) { v.y = JUMP; a.buf = 0; a.coy = 0; a.grounded = false; if (a.sliding) { a.sliding = false; a.slideCd = .35; } play('jump', a.isPlayer ? null : a.pos); }
    a.h += ((a.down ? .95 : a.sliding ? 1.12 : 1.78) - a.h) * (1 - Math.exp(-16 * dt));
    v.y -= GRAV * dt; const top = a.sliding ? 1.05 : 1.78;
    /* 横の当たり判定は、すべっている時も立った高さ（1.78）で見る。
       低い高さで見ると、階段の裏や低い屋根の下にすべり込んで体がめり込み、立ち上がれなくなる */
    const topW = 1.78;
    for (const ax of ['x', 'z']) {
      const d = v[ax] * dt; if (!d) continue; const n = { x: a.pos.x, z: a.pos.z }; n[ax] += d;
      const b = w.hit(n.x, a.pos.y + .02, a.pos.y + topW, n.z, R);
      if (!b) { a.pos[ax] = n[ax]; continue; }
      // climb: a wide body can overlap two steps at once, so keep raising until it is clear
      let y = b[4], c = b, ok = b[6] && (a.grounded || v.y < 2);
      for (let k = 0; ok && k < 4; k++) { if (y - a.pos.y > .56) { ok = false; break; } c = w.hit(n.x, y + .015, y + topW, n.z, R); if (!c) break; if (c[4] <= y || !c[6]) ok = false; y = c[4]; }
      if (ok && !c) { a.stepOff -= y - a.pos.y; a.pos.y = y + .001; a.pos[ax] = n[ax]; if (v.y < 0) v.y = 0; a.grounded = true; if (a.sliding && !w.hit(a.pos.x, a.pos.y + 1, a.pos.y + 1.78, a.pos.z, R - .02)) { a.sliding = false; a.slideCd = .35; } }   /* 段を上ったら、すべりは終わり（足が次の段にめり込むので） */
      else v[ax] = 0;
    }
    const was = a.grounded, vy = v.y, ny = a.pos.y + v.y * dt, b = v.y <= 0 ? w.floorAt(a.pos.x, ny, ny + top, a.pos.z, R - .01, a.pos.y + .6) : w.ceilAt(a.pos.x, ny, ny + top, a.pos.z, R - .01);
    if (b) {
      if (v.y <= 0) { a.pos.y = b[4] + .0005; a.grounded = true; if (!was && vy < -5) { play('land', a.isPlayer ? null : a.pos, .7); this.ev.land?.(a, vy); } if (a.slam) { this.slam(a); this.ev.slam?.(a); } } else a.pos.y = b[1] - top - .001;
      v.y = 0;
    } else {
      a.pos.y = ny; a.grounded = false;
      if (was && v.y <= 0) { const g = w.floorAt(a.pos.x, a.pos.y - .42, a.pos.y, a.pos.z, R - .01, a.pos.y + .01); if (g) { a.stepOff += a.pos.y - g[4]; a.pos.y = g[4] + .0005; a.grounded = true; v.y = 0; if (a.sliding && was && !w.hit(a.pos.x, a.pos.y + 1, a.pos.y + 1.78, a.pos.z, R - .02)) { a.sliding = false; a.slideCd = .35; } } } // stick to stairs going down（下りの段でも すべりは終わり）
    }
    this.unstick(a, top);
    a.stepOff *= Math.exp(-15 * dt); if (a.pos.y < -20) a.pos.set(0, 5, 0);
    if (a.grounded && !a.sliding && hs > 2) { a.stepT += hs * dt; if (a.stepT > 2.5) { a.stepT = 0; play('step', a.isPlayer ? null : a.pos, a.isPlayer ? .6 : 1.6); } }
  }
  /* めり込み直し：体が壁や段の中に入っていたら、①少し持ち上げる（段の上へ）②いちばん浅い向きへ押し出す ③だめなら最後に安全だった位置へもどす */
  unstick(a, top) {
    const w = this.world, p = a.pos, r = R - .03, h = Math.max(1, top - .06);
    const inside = (x, y, z) => w.hit(x, y + .05, y + h, z, r);
    const b = inside(p.x, p.y, p.z);
    if (!b) { (a.safe || (a.safe = p.clone())).copy(p); return; }
    let lift = -1; for (let k = 0; k < 4; k++) { const c = inside(p.x, p.y + (lift < 0 ? 0 : lift), p.z); if (!c) break; const L = c[4] - p.y; if (!c[6] || L > .6 || L <= lift) { lift = -1; break; } lift = L + .001; }
    if (lift > 0 && !inside(p.x, p.y + lift, p.z)) { p.y += lift; a.vel.y = Math.max(0, a.vel.y); a.grounded = true; return; }
    const opts = [[b[0] - r - .02 - p.x, 0], [b[3] + r + .02 - p.x, 0], [0, b[2] - r - .02 - p.z], [0, b[5] + r + .02 - p.z]].sort((m, n) => Math.abs(m[0] + m[1]) - Math.abs(n[0] + n[1]));
    for (const [dx, dz] of opts) if (Math.abs(dx + dz) < .5 && !inside(p.x + dx, p.y, p.z + dz)) { p.x += dx; p.z += dz; return; }
    if (a.safe && !inside(a.safe.x, a.safe.y, a.safe.z)) { p.copy(a.safe); a.vel.set(0, Math.min(0, a.vel.y), 0); }
  }
  spread(a) { // degrees
    const w = a.w, sp = Math.min(1, Math.hypot(a.vel.x, a.vel.z) / 7), air = a.grounded ? 0 : 1;
    const hip = w.spread + w.move * sp + air * w.move * 1.2, ads = w.ads + (w.move * .25) * sp + air * w.move * .8;
    return hip + (ads - hip) * a.ads + a.bloom * (1 - .45 * a.ads);
  }
  arms(a, dt, frozen) {
    const i = a.in, p = a.prev, it = a.inv[a.slot], w = it.d; a.since += dt; a.altCd -= dt; a.flash -= dt; a.inv0 -= dt;
    a.ads = clamp(a.ads + ((i.alt && w.type !== 'melee' && w.type !== 'throw' && w.type !== 'heal' && w.type !== 'use' && a.reloadT <= 0 && a.swapT <= 0) ? dt / .13 : -dt / .12), 0, 1);
    a.bloom = Math.max(0, a.bloom - dt * (a.since > .12 ? 9 : 1.2)); const rk = Math.exp(-dt * (a.since > .09 ? 11 : 3.2)); a.recP *= rk; a.recY *= rk; if (a.since > .4) a.shotI = 0;
    if (a.healLeft > 0) { const h = Math.min(a.healLeft, 48 * dt); a.healLeft -= h; a.hp = Math.min(HP, a.hp + h); }
    if (i.slot >= 0 && i.slot !== a.slot) { const n = a.inv[i.slot]; if (!(n.d.slot === 3 && n.ammo <= 0) && n.d.type !== 'none') { if (!a.hot || a.w.type !== 'none') a.lastSlot = a.slot; a.slot = i.slot; a.swapT = .26; a.draw = 0; if (a.busy && a.hot) a.busy = null; a.reloadT = 0; a.ads = 0; a.bloom = 0; a.fireHeld = true; if (a.isPlayer) play('swap'); this.ev.swap?.(a); } i.slot = -1; Object.assign(a.prev, i); return; }
    i.slot = -1;
    if (a.swapT > 0) a.swapT -= dt;
    /* リロードが終わった：弾が残っていたら（タクティカルリロード）薬室の 1 発が足される */
    if (a.reloadT > 0 && (a.reloadT -= dt) <= 0) { const full = w.mag + (a.tac && CHAMBER.has(w.id) ? 1 : 0); if (a.res) { const q = Math.min(full - it.ammo, a.res[w.am] || 0); a.res[w.am] -= q; it.ammo += q; } else it.ammo = full; a.reloadT = 0; a.tac = false; }
    if (a.swingT > 0 && (a.swingT -= dt) <= 0 && w.type === 'melee') this.strike(a, w.dmg, w.range, w.arc, w.knock);
    if (a.dashHit) { for (const b of this.foes(a)) if (!a.dashHit.has(b) && b.pos.distanceTo(a.pos) < 2.1) { a.dashHit.add(b); this.damage(b, 50 * (a.meleeK || 1), a, 'body', b.chest(), V(a.vel.x, 2, a.vel.z).multiplyScalar(.4)); } if (a.dashT <= 0) a.dashHit = null; }
    const ready = !frozen && a.swapT <= 0 && !a.busy && !a.down;
    if (!i.fire) a.fireHeld = false;
    if (w.type === 'gun' || w.type === 'rocket') {
      const want = i.fire && (w.auto || !a.fireHeld);
      if (ready && a.reloadT <= 0 && (!a.res || a.res[w.am] > 0) && ((i.reload && !p.reload && it.ammo < w.mag) || (it.ammo <= 0 && a.since > .18))) { a.tac = it.ammo > 0; a.reloadMax = a.reloadT = w.reload * (a.tac ? .82 : 1); play('magout', a.isPlayer ? null : a.pos, .7); setTimeout(() => a.reloadT > 0 && play('magin', a.isPlayer ? null : a.pos, .7), a.reloadMax * 620); this.ev.reload?.(a); }
      if (ready && want && a.reloadT <= 0) {
        // shots are scheduled on a clock, so the fire rate does not depend on the frame rate
        if (a.next < this.time - 1 / w.rate) a.next = this.time;
        while (a.next <= this.time && it.ammo > 0) { this.shoot(a, w); it.ammo--; a.next += 1 / w.rate; if (!w.auto) { a.fireHeld = true; a.next = this.time + 1 / w.rate; break; } }
      }
    } else if (w.type === 'melee') {
      if (ready && i.fire && a.next <= this.time) { a.next = this.time + 1 / w.rate; a.swingT = w.id === 'hammer' ? .2 : w.id === 'axe' ? .15 : .09; a.swingSide = -a.swingSide; a.rig && (a.rig.swing = 1); play(w.snd, a.isPlayer ? null : a.pos); this.ev.swing?.(a); a.since = 0; }
      if (ready && i.alt && !p.alt && a.altCd <= 0) {
        a.altCd = w.altcd; a.rig && (a.rig.swing = 1); this.ev.swing?.(a, 1);
        if (w.alt === 'dash') { const d = a.dir(V(), clamp(a.pitch, -.2, .45)); a.vel.set(d.x * 21, Math.max(d.y * 13, 1.5), d.z * 21); a.dashT = .2; a.dashHit = new Set(); a.grounded = false; play('slash', a.isPlayer ? null : a.pos, 1.4); }
        else { a.vel.y = 11; const d = a.dir(V(), 0); a.vel.x += d.x * 4; a.vel.z += d.z * 4; a.grounded = false; a.slam = true; a.coy = 0; play('swing', a.isPlayer ? null : a.pos, 1.3); }
      }
    } else if (w.type === 'bow') {   /* 弓：押している間引きしぼり、はなすと飛ぶ */
      if (ready && i.fire && !a.fireHeld && a.next <= this.time) { if (!a.draw) play('magout', a.isPlayer ? null : a.pos, .5); a.draw = Math.min(1, (a.draw || 0) + dt / .72); }
      else if (a.draw > 0) { if (ready && a.draw > .12) this.loose(a, w, a.draw); a.draw = 0; }
    } else if (w.type === 'use') { if (ready && i.fire && !a.fireHeld && it.ammo > 0) { a.fireHeld = true; this.ev.use?.(a, w); }
    } else if (ready && i.fire && !a.fireHeld && it.ammo > 0 && a.next <= this.time) {
      a.fireHeld = true; a.next = this.time + 1 / w.rate; it.ammo--; a.since = 0; this.ev.swing?.(a); a.rig && (a.rig.recoil = 1);
      if (w.type === 'heal') { a.healLeft = w.heal; play('heal', a.isPlayer ? null : a.pos); this.fx.burst(a.chest(), 16, 2, .08, .8, ['#37e07f', '#c4ffd9'], 2.5, 2); a.swapBack = .55; }
      else { const d = a.dir(V(), a.pitch + .13), o = a.eye(); this.throwIt(a, w, o, d.multiplyScalar(19).add(V(a.vel.x * .35, Math.max(0, a.vel.y) * .3, a.vel.z * .35))); play('pin', a.isPlayer ? null : a.pos); a.swapBack = .35; }
    }
    if (a.swapBack > 0 && (a.swapBack -= dt) <= 0) { if (a.hot) this.ev.spent?.(a); else if (a.slot === 3) i.slot = a.lastSlot ?? 0; a.swapBack = 0; Object.assign(p, i); return; }
    Object.assign(p, i);
  }
  muzzle(a) { if (a.isPlayer && this.ev.muzzle) return this.ev.muzzle(a); return a.rig ? a.rig.socket('muzzle', V()) : a.eye(); }
  shoot(a, w) {
    const o = a.eye(), m = this.muzzle(a); a.shots++; a.since = 0; this._ends = null;
    if (w.type === 'rocket') {
      const d = a.dir(), hit = this.world.ray(o, d, 120), aim = o.clone().addScaledVector(d, hit ? Math.max(hit.t, 2) : 80), s = o.clone().addScaledVector(d, .5); if (a.isPlayer) s.addScaledVector(V(Math.cos(a.yaw), 0, -Math.sin(a.yaw)), .18).setY(s.y - .1); if (this.world.ray(o, d, .6)) s.copy(o);
      this.proj.push({ k: 'rocket', a, w, p: s, v: aim.sub(s).normalize().multiplyScalar(w.vel), t: 0, life: 5 }); this.ev.spawnShell?.(this.proj.at(-1));
    } else {
      const sp = this.spread(a) * D, n = w.pellets || 1, acc = new Map(), ends = [];
      for (let k = 0; k < n; k++) {
        const r = sp * Math.sqrt(Math.random()), th = Math.random() * 6.2832, d = a.dir(V(), a.pitch + a.recP + r * Math.sin(th), a.yaw + a.recY + r * Math.cos(th));
        const h = this.trace(a, o, d), end = o.clone().addScaledVector(d, h ? h.t : 90);
        if (k < 4) { this.fx.tracer(m, end, a.team ? '#ffb59a' : '#ffe9b0', w.id === 'sniper' ? .05 : .02); ends.push(end); }
        if (h?.b) { const fall = h.t <= w.near ? 1 : h.t >= w.far ? w.min : 1 + (w.min - 1) * (h.t - w.near) / (w.far - w.near), dm = w.dmg * fall * (h.z === 'head' ? w.head : 1), q = acc.get(h.b) || { d: 0, z: 'body', p: end }; q.d += dm; if (h.z === 'head') q.z = 'head'; acc.set(h.b, q); }
        else if (h) { this.fx.impact(end, h.n); }
      }
      for (const [b, q] of acc) this.damage(b, q.d, a, q.z, q.p, a.dir().multiplyScalar(w.id === 'shotgun' ? 4 : .6)); if (acc.size) a.hits++; this._ends = ends;
    }
    this.fx.flash(m, w.id === 'sniper' || w.id === 'shotgun' || w.id === 'rocket' ? .9 : .5, !a.isPlayer); play(w.snd, a.isPlayer ? null : a.pos, a.isPlayer ? .8 : 1.1); if (a.rig) a.rig.recoil = 1;
    const c = a.ads > .5 ? .72 : 1, pat = Math.sin(a.shotI * .55) * .8 + (a.shotI > 5 ? .35 * Math.sign(Math.sin(a.shotI * .21)) : 0); a.shotI++;
    a.recP += w.kick[0] * D * c * (a.isPlayer ? 1 : .5); a.recY += w.kick[1] * D * c * pat * (a.isPlayer ? 1 : .5); a.bloom = Math.min(w.max, a.bloom + w.bloom); this.ev.shot?.(a, w, this._ends);
    for (const b of this.actors) if (b.bot && b.team !== a.team && b.pos.distanceTo(a.pos) < (a.res ? 48 : 32)) b.bot.hear(a);
  }
  trace(a, o, d) {                 // nearest of world / head sphere / body capsule
    const h = this.world.ray(o, d, 160); let t = h ? h.t : 160, r = h ? { t, n: h.n } : null;
    for (const b of this.actors) {
      if (b === a || b.dead || b.team === a.team || b.sky === 1) continue;
      const hd = b.head(), ox = o.x - hd.x, oy = o.y - hd.y, oz = o.z - hd.z, B = ox * d.x + oy * d.y + oz * d.z, C = ox * ox + oy * oy + oz * oz - .0729, q = B * B - C;
      if (q > 0) { const k = -B - Math.sqrt(q); if (k > 0 && k < t + .12) { if (k < t) { t = k; r = { t: k, b, z: 'head' }; continue; } } }
      const dx = o.x - b.pos.x, dz = o.z - b.pos.z, A = d.x * d.x + d.z * d.z, BB = dx * d.x + dz * d.z, rad = .36, CC = dx * dx + dz * dz - rad * rad, dd = BB * BB - A * CC, y1 = b.pos.y + (b.sliding || b.down ? .85 : 1.42);
      if (dd <= 0 || A < 1e-6) continue; let k = (-BB - Math.sqrt(dd)) / A, y = o.y + d.y * k;
      if (y > y1 && d.y < 0) { k = (y1 - o.y) / d.y; const px = dx + d.x * k, pz = dz + d.z * k; if (px * px + pz * pz > rad * rad) continue; } else if (y > y1 || y < b.pos.y) continue;
      if (k > 0 && k < t) { t = k; r = { t: k, b, z: 'body' }; }
    }
    return r;
  }
  strike(a, dmg, range, arc, knock) {
    const o = a.eye(), d = a.dir(); let any = false;
    for (const b of this.foes(a)) { const c = b.chest().sub(o), L = c.length(); if (L < range && (c.normalize().dot(d) > Math.cos(arc * D) || L < 1.1) && !this.world.ray(o, c, L - .3)) { any = true; this.damage(b, dmg * (a.meleeK || 1), a, 'body', b.chest(), d.clone().multiplyScalar(knock).setY(3)); } }
    if (!any) { const h = this.world.ray(o, d, range * .75); if (h) { this.fx.impact(o.addScaledVector(d, h.t), h.n); play('thud', a.isPlayer ? null : a.pos, .5); if (a.isPlayer) this.fx.shake(.15); } } else play('thud', a.isPlayer ? null : a.pos, .9);
  }
  slam(a) { a.slam = false; this.fx.boom(a.pos.clone().setY(a.pos.y + .2), 3.6); play('boom', a.isPlayer ? null : a.pos, .6); this.fx.shake(a.isPlayer ? .5 : .2); for (const b of this.foes(a)) { const L = b.pos.distanceTo(a.pos); if (L < 4.2) this.damage(b, 55 * (a.meleeK || 1), a, 'body', b.chest(), b.pos.clone().sub(a.pos).normalize().multiplyScalar(6).setY(7)); } }
  loose(a, w, k) { const d = a.dir(), o = a.eye().addScaledVector(d, .35), v = d.clone().multiplyScalar(w.vel * (.34 + .66 * k)); this.proj.push({ k: 'arrow', a, w, dmg: w.dmg * (.28 + .72 * k), p: o, v, t: 0, life: 4 }); a.next = this.time + .38; a.since = 0; a.shots++; if (a.rig) a.rig.recoil = .6; play('swing', a.isPlayer ? null : a.pos, 1); play('bounce', a.isPlayer ? null : a.pos, .5); this.ev.spawnShell?.(this.proj.at(-1)); this.ev.loose?.(a, w); }
  /* インパルス：ダメージなしで、まわりの人を（投げた人も）はじき飛ばす。自分の画面が動かしている体だけ動かす */
  pulse(q) { const c = q.p.clone(); c.y -= .3; this.ev.pulse?.(c); play('boom', q.p, .6); play('big', q.p, .5); for (const b of this.actors) { if (b.dead || b.sky) continue; const t = b.chest(), L = t.distanceTo(c); if (b.isPlayer) this.fx.shake(clamp(1 - L / 16, 0, .6)); if (b.remote || L > 6.5) continue; const k = 1 - .45 * L / 6.5, d = t.clone().sub(c).setY(0); if (d.lengthSq() < .02) d.set(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)).multiplyScalar(.3); d.normalize(); b.vel.set(b.vel.x * .3 + d.x * 14 * k, 14.5 * k, b.vel.z * .3 + d.z * 14 * k); b.pos.y += .05; b.grounded = false; b.coy = 0; b.sliding = false; b.air2 = 1; } }
  throwIt(a, w, p, v) { this.proj.push({ k: w.id, a, w, p, v, t: 0, life: w.fuse }); this.ev.spawnShell?.(this.proj.at(-1)); }
  projectiles(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const q = this.proj[i]; q.t += dt; let end = q.t > q.life; const L = q.v.length() * dt;
      if (q.k === 'rocket') {
        const d = q.v.clone().normalize(), h = this.trace(q.a, q.p, d); if (h && h.t <= L + .1) { q.p.addScaledVector(d, Math.max(0, h.t - .12)); q.direct = h.b; end = true; } else q.p.addScaledVector(q.v, dt);
        if (Math.random() < .8) this.fx.puffs.push({ x: q.p.x, y: q.p.y, z: q.p.z, vx: 0, vy: .3, vz: 0, s: .13, t: 0, l: .5, c: '#e6e6ee', grow: 1.6 });
      } else if (q.k === 'arrow') {
        q.v.y -= 11 * dt; const l2 = q.v.length() * dt, d = q.v.clone().normalize(), h = this.trace(q.a, q.p, d); if (h && h.t <= l2 + .05) { q.p.addScaledVector(d, Math.max(0, h.t)); this.proj.splice(i, 1); if (h.b) { this.ev.endShell?.(q); if (!q.ghost) this.damage(h.b, q.dmg * (h.z === 'head' ? q.w.head : 1), q.a, h.z, q.p.clone(), d.clone().multiplyScalar(2)); } else { this.ev.endShell?.(q, 1); this.fx.impact(q.p, h.n); play('thud', q.p, .5); } continue; } q.p.addScaledVector(q.v, dt); if (end) { this.proj.splice(i, 1); this.ev.endShell?.(q); continue; }
      } else {
        q.v.y -= 17 * dt; let left = dt;
        for (let k = 0; k < 2; k++) { const sp = q.v.length(); if (sp < .05) break; const d = q.v.clone().divideScalar(sp), h = this.world.ray(q.p, d, sp * left + .09); if (!h) { q.p.addScaledVector(q.v, left); break; } q.p.addScaledVector(d, Math.max(0, h.t - .09)); if (q.k === 'impulse') { end = true; break; } const n = V(...h.n), vn = q.v.dot(n); q.v.addScaledVector(n, -1.42 * vn).multiplyScalar(.72); if (Math.abs(vn) > 2) play('bounce', q.p, .5); left *= .3; }
        const X = this.world.half; q.p.x = clamp(q.p.x, -X[0] + .2, X[0] - .2); q.p.z = clamp(q.p.z, -X[1] + .2, X[1] - .2);
      }
      if (end) {
        this.proj.splice(i, 1); this.ev.endShell?.(q);
        if (q.k === 'smoke') { this.world.smokes.push({ x: q.p.x, y: q.p.y + .8, z: q.p.z, r: .1, max: 3.9, t: 0, life: 7 }); this.fx.smoke(q.p.clone().setY(q.p.y + .9), 3.9, 6.6); play('smoke', q.p); }
        else if (q.k === 'impulse') this.pulse(q); else this.explode(q);
      }
    }
  }
  explode(q) {
    this.fx.boom(q.p, q.w.radius * .62); play('boom', q.p, 1.4); const c = q.p.clone().setY(q.p.y + .1);
    if (q.ghost) { for (const b of this.actors) if (b.isPlayer) this.fx.shake(clamp(1 - b.chest().distanceTo(c) / 14, 0, .8)); return; }   // 相手の弾の見た目だけ（ダメージは相手の画面が決める）
    for (const b of this.actors) {
      if (b.dead || (b.team === q.a.team && b !== q.a)) continue; const t = b.chest(), d = t.clone().sub(c), L = Math.max(0, d.length() - .35);
      if (b.isPlayer) this.fx.shake(clamp(1 - L / 14, 0, .8)); if (b !== q.direct && L > q.w.radius) continue;
      if (b !== q.direct && this.world.ray(c, d.clone().normalize(), d.length() - .1) && this.world.ray(c, b.head().sub(c).normalize(), b.head().distanceTo(c) - .1)) continue;
      const k = 1 - .75 * L / q.w.radius; let dm = b === q.direct ? q.w.dmg : q.w.splash * k; if (b === q.a) dm *= .35;
      const f = d.normalize().multiplyScalar(10.5 * k); f.y = Math.max(f.y, 0) + 4.5 * k; if (b === q.a && q.k === 'rocket') f.multiplyScalar(1.25); this.damage(b, dm, q.a, 'body', t, f);
    }
  }
  damage(b, d, a, zone, p, push) {
    if (b.dead || b.inv0 > 0 || this.over) return;
    if (b.remote) { d = Math.max(1, Math.round(d)); if (a !== b) a.dealt += d; this.fx.burst(p, zone === 'head' ? 12 : 6, 4, .06, .45, zone === 'head' ? ['#ffe14d', '#fff'] : ['#ff6b5e', '#fff'], 1.5); this.ev.hit(a, b, d, zone, p); this.ev.netDmg?.(b, d, a, zone, p, push); return; } if (a.bot && b !== a) d *= a.bot.df.dmg * (b.bot ? a.bot.df.vb ?? 1 : 1); d = Math.max(1, Math.round(d)); if (b.dummy && b === a) return;
    if (push && !b.dummy) { b.vel.add(push); if (push.y > 2) { b.grounded = false; b.coy = 0; } }
    const d0 = d; if (b.sh > 0) { const s = Math.min(b.sh, d); b.sh -= s; d -= s; if (b.sh <= 0) this.ev.crack?.(b, a); }
    d = Math.min(d, Math.ceil(b.hp)); b.hp -= d; if (b.res) d = d0; b.flash = .09; if (b.healLeft > 0 && b !== a) b.healLeft *= .5; if (a !== b) { a.dealt += d; b.lastHitBy = a; }
    this.fx.burst(p, zone === 'head' ? 12 : 6, 4, .06, .45, zone === 'head' ? ['#ffe14d', '#fff'] : ['#ff6b5e', '#fff'], 1.5); b.bot?.hurt(a); this.ev.hit(a, b, d, zone, p);
    if (b.hp <= 0 && this.ev.fatal?.(b, a, zone)) return;
    if (b.hp <= 0) { b.hp = 0; b.dead = true; if (a !== b) a.kills++; this.ev.kill(a, b, zone); }
  }
}
