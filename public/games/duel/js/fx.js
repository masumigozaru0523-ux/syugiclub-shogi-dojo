import * as THREE from '../../octo/lib/three.module.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color();
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;

export class FX {
  constructor(scene) {
    this.scene = scene; this.P = []; this.trauma = 0;
    const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, C.set('#fff')); scene.add(m); return m; };
    this.cube = mk(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), 700);
    this.puff = mk(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ emissive: '#9aa0b0', emissiveIntensity: .55 }), 260); this.puffs = [];
    this.trace = mk(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 80); this.traces = [];
    const dc = document.createElement('canvas'); dc.width = dc.height = 64; const g = dc.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(10,10,14,.95)'); gr.addColorStop(.35, 'rgba(20,20,26,.75)'); gr.addColorStop(1, 'rgba(20,20,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.decal = mk(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 120); this.di = 0;
    // muzzle flash texture
    const fc = document.createElement('canvas'); fc.width = fc.height = 128; const f = fc.getContext('2d'); f.translate(64, 64);
    for (let i = 0; i < 9; i++) { f.rotate(Math.PI * 2 / 9); f.fillStyle = 'rgba(255,190,80,.55)'; f.beginPath(); f.moveTo(0, -60 + (i % 3) * 14); f.lineTo(9, 0); f.lineTo(-9, 0); f.fill(); }
    const fg = f.createRadialGradient(0, 0, 2, 0, 0, 40); fg.addColorStop(0, 'rgba(255,255,240,1)'); fg.addColorStop(.4, 'rgba(255,214,120,.9)'); fg.addColorStop(1, 'rgba(255,140,40,0)'); f.fillStyle = fg; f.fillRect(-64, -64, 128, 128);
    this.flashTex = new THREE.CanvasTexture(fc); this.flashTex.colorSpace = THREE.SRGBColorSpace;
    this.flashMat = new THREE.SpriteMaterial({ map: this.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    this.flashes = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(this.flashMat.clone()); s.visible = false; scene.add(s); return { s, t: 0 }; }); this.fi = 0;
    this.light = new THREE.PointLight('#ffc070', 0, 12, 1.6); scene.add(this.light); this.lt = 0;
    this.rings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); m.visible = false; scene.add(m); return { m, t: 9, d: 1, r: 1 }; }); this.ri = 0;
    this.debris = [];
  }
  clear() { this.P.length = 0; this.puffs.length = 0; this.traces.length = 0; this.decal.count = 0; this.di = 0; for (const d of this.debris) this.scene.remove(d.o); this.debris.length = 0; for (const r of this.rings) r.m.visible = false; }
  add(p, v, size, life, color, grav = 14, drag = 1) { if (this.P.length < 690) this.P.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, s: size, t: life, l: life, c: color, g: grav, d: drag, r: Math.random() * 6 }); }
  burst(p, n, speed, size, life, colors, up = 0, grav = 14) { for (let i = 0; i < n; i++) this.add(p, { x: rnd(speed), y: rnd(speed) + up, z: rnd(speed) }, size * (.5 + Math.random()), life * (.5 + Math.random() * .7), colors[i % colors.length], grav); }
  impact(p, n) {
    for (let i = 0; i < 7; i++) this.add(p, { x: n[0] * 4 + rnd(3), y: n[1] * 4 + rnd(3) + 1, z: n[2] * 4 + rnd(3) }, .035 + Math.random() * .04, .35, i % 3 ? '#ffd98a' : '#d7d9e2');
    Q.setFromUnitVectors(Z, V.set(n[0], n[1], n[2])); const s = .16 + Math.random() * .06;
    M.compose(new THREE.Vector3(p.x + n[0] * .012, p.y + n[1] * .012, p.z + n[2] * .012), Q, S.set(s, s, s)); this.decal.setMatrixAt(this.di, M); this.di = (this.di + 1) % 120; this.decal.count = Math.max(this.decal.count, this.di); this.decal.instanceMatrix.needsUpdate = true;
  }
  tracer(a, b, color = '#ffe2a0', w = .022) { if (this.traces.length < 78) this.traces.push({ a: a.clone(), b: b.clone(), t: .09, l: .09, c: color, w }); }
  flash(p, size = .6, world = true) {
    const f = this.flashes[this.fi = (this.fi + 1) % 6]; f.s.position.copy(p); f.s.scale.setScalar(size * (.8 + Math.random() * .5)); f.s.material.rotation = Math.random() * 6; f.s.visible = world; f.t = .045;
    this.light.position.copy(p); this.light.intensity = 14; this.light.color.set('#ffc070'); this.lt = .05;
  }
  boom(p, r) {
    const g = this.rings[this.ri = (this.ri + 1) % 5]; g.m.position.copy(p); g.t = 0; g.r = r; g.m.visible = true;
    this.burst(p, 46, 13, .16, .7, ['#ffd257', '#ff8a2b', '#ff5436', '#fff4cf'], 4);
    for (let i = 0; i < 14; i++) this.puffs.push({ x: p.x + rnd(.8), y: p.y + rnd(.6) + .4, z: p.z + rnd(.8), vx: rnd(3), vy: 1 + Math.random() * 2.5, vz: rnd(3), s: .3 + Math.random() * .45, t: 0, l: .55 + Math.random() * .5, c: ['#8a8c99', '#ffb066', '#ff7d3a', '#ffe0a0'][i % 4], grow: 1.4 });
    this.light.position.copy(p); this.light.intensity = 90; this.lt = .16;
  }
  smoke(p, r, dur) { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, e = Math.acos(rnd()), q = r * .72 * Math.cbrt(Math.random()); this.puffs.push({ x: p.x, y: p.y, z: p.z, tx: p.x + Math.sin(e) * Math.cos(a) * q, ty: Math.max(.5, p.y + Math.cos(e) * q * .7), tz: p.z + Math.sin(e) * Math.sin(a) * q, s: r * .34 * (.8 + Math.random() * .5), t: 0, l: dur + Math.random() * .8, c: ['#e9edf5', '#d5dbe8', '#c5ccdc'][i % 3], cloud: 1, w: Math.random() * 6 }); } }
  confetti(p, colors) { for (let i = 0; i < 40; i++) this.add(p, { x: rnd(5), y: 3 + Math.random() * 6, z: rnd(5) }, .07 + Math.random() * .06, 1.3, colors[i % colors.length], 12, 1.6); }
  shatter(rig, vel, world) {       // toy falls apart into its own Blender parts
    rig.root.updateMatrixWorld(true);
    for (const m of rig.parts) {
      if (!m.visible) continue;
      const o = new THREE.Group(); m.getWorldPosition(o.position);
      m.getWorldQuaternion(o.quaternion);
      for (const c of m.isMesh ? [m] : m.children.filter(c => c.isMesh)) { const k = new THREE.Mesh(c.geometry, c.material); k.castShadow = true; o.add(k); }
      this.scene.add(o); this.debris.push({ o, v: new THREE.Vector3(rnd(3) + vel.x * .5, 3 + Math.random() * 4, rnd(3) + vel.z * .5), w: new THREE.Vector3(rnd(9), rnd(9), rnd(9)), t: 3.5, world });
    }
  }
  shake(a) { this.trauma = Math.min(1, this.trauma + a); }
  update(dt, rdt) {
    this.trauma = Math.max(0, this.trauma - rdt * 1.7);
    let n = 0;
    for (let i = this.P.length - 1; i >= 0; i--) {
      const p = this.P[i]; p.t -= dt; if (p.t <= 0) { this.P[i] = this.P[this.P.length - 1]; this.P.pop(); continue; }
      p.vy -= p.g * dt; const k = Math.exp(-p.d * dt); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .03) { p.y = .03; p.vy *= -.35; p.vx *= .7; p.vz *= .7; }
    }
    for (const p of this.P) { const s = p.s * Math.min(1, p.t / p.l * 2.2); M.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(S.set(.5, .7, .5), p.r + p.t * 8), S.set(s, s, s)); this.cube.setMatrixAt(n, M); this.cube.setColorAt(n++, C.set(p.c)); }
    this.cube.count = n; this.cube.instanceMatrix.needsUpdate = true; this.cube.instanceColor.needsUpdate = true;
    n = 0; Q.identity();
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i]; p.t += dt; if (p.t > p.l) { this.puffs.splice(i, 1); continue; }
      let s = p.s;
      if (p.cloud) { const k = 1 - Math.exp(-p.t * 4); V.set(p.x + (p.tx - p.x) * k + Math.sin(p.t + p.w) * .15, p.y + (p.ty - p.y) * k, p.z + (p.tz - p.z) * k); s *= Math.min(1, k * 1.2) * Math.min(1, (p.l - p.t) * 1.4); }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .96; p.vz *= .96; V.set(p.x, p.y, p.z); const k = p.t / p.l; s *= (1 + k * p.grow) * (1 - k * k); }
      if (n < 260) { M.compose(V, Q, S.setScalar(Math.max(.001, s))); this.puff.setMatrixAt(n, M); this.puff.setColorAt(n++, C.set(p.c)); }
    }
    this.puff.count = n; this.puff.instanceMatrix.needsUpdate = true; this.puff.instanceColor.needsUpdate = true;
    n = 0;
    for (let i = this.traces.length - 1; i >= 0; i--) {
      const t = this.traces[i]; t.t -= dt; if (t.t <= 0) { this.traces.splice(i, 1); continue; }
      const k = t.t / t.l, L = t.a.distanceTo(t.b), head = Math.min(1, (1 - k) * 1.6), tail = Math.max(0, head - .55), d = V.copy(t.b).sub(t.a); const len = (head - tail) * L;
      Q.setFromUnitVectors(Z, d.clone().normalize()); M.compose(t.a.clone().addScaledVector(d, (head + tail) / 2), Q, S.set(t.w, t.w, Math.max(.01, len))); this.trace.setMatrixAt(n, M); this.trace.setColorAt(n++, C.set(t.c));
    }
    this.trace.count = n; this.trace.instanceMatrix.needsUpdate = true; this.trace.instanceColor.needsUpdate = true;
    for (const f of this.flashes) if (f.t > 0 && (f.t -= dt) <= 0) f.s.visible = false;
    if (this.lt > 0) { this.lt -= dt; if (this.lt <= 0) this.light.intensity = 0; }
    for (const g of this.rings) if (g.m.visible) { g.t += dt; const k = g.t / .32; if (k >= 1) { g.m.visible = false; continue; } g.m.scale.setScalar(g.r * (1 - (1 - k) ** 3)); g.m.material.opacity = (1 - k) * .75; g.m.material.color.set(k < .25 ? '#fff6d8' : '#ff9a3c'); }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.t -= dt; if (d.t <= 0) { this.scene.remove(d.o); this.debris.splice(i, 1); continue; }
      d.v.y -= 18 * dt; const p = d.o.position, ny = p.y + d.v.y * dt;
      if (d.world.hit(p.x + d.v.x * dt, p.y - .05, p.y + .05, p.z + d.v.z * dt, .05)) { d.v.x *= -.4; d.v.z *= -.4; } else { p.x += d.v.x * dt; p.z += d.v.z * dt; }
      if (d.world.hit(p.x, ny - .1, ny, p.z, .05)) { d.v.y *= -.35; d.v.x *= .7; d.v.z *= .7; d.w.multiplyScalar(.6); } else p.y = ny;
      d.o.rotation.x += d.w.x * dt; d.o.rotation.y += d.w.y * dt; d.o.rotation.z += d.w.z * dt; if (d.t < .4) d.o.scale.setScalar(d.t / .4);
    }
  }
}
