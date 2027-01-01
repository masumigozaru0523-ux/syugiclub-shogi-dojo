/* 兵器モデルの質感：迷彩・汚れ・すり減り・細かい凹凸を、画像を使わずに計算で付ける（どこまで近づいてもボケない、メモリも使わない） */
(function () {
'use strict';
const T = THREE, MIL = window.MIL = {};
const NOISE = `
float mh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float mn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float mf(vec3 p){return mn(p)*.5+mn(p*2.03+7.)*.25+mn(p*4.1+3.)*.125+mn(p*8.3)*.0625;}`;
/* 迷彩：地の色・2 色目・3 色目・斑の大きさ */
MIL.CAMO = { nato: ['#454c32', '#45301f', '#1a1c18', 1.0], wood: ['#5a5636', '#3b3f26', '#33261a', 9.5], desert: ['#a8946c', '#8a7350', '#6e5c40', .6], olive: ['#5a5d40', '#565a3e', '#4c5038', .5], winter: ['#c9cdc9', '#8f9690', '#5d645e', .6], greyair: ['#767c83', '#6c7279', '#757b82', .25], blueair: ['#8fa3b4', '#5f7488', '#a9b8c3', .42], navy: ['#8a9299', '#848c93', '#8d959c', .05], white: ['#d9dcdb', '#d3d6d5', '#d9dcdb', .2] };
const KIND = { paint: { r: .66, k: 1 }, track: { c: '#37322c', r: .72, m: .55 }, rubber: { c: '#191918', r: .88 }, steel: { c: '#77746c', r: .42, m: .9 }, dark: { c: '#20231f', r: .62, m: .3 }, black: { c: '#060707', r: .8 }, gun: { c: '#17191a', r: .40, m: .75 }, glass: { c: '#0c1a20', r: .06, m: .2, g: 1 }, lens: { c: '#cfd8da', r: .08, m: .6, g: 1 }, red: { c: '#8a120c', r: .25, g: 1 }, amber: { c: '#b8620a', r: .25, g: 1 }, soot: { c: '#0b0a09', r: .95 }, wood: { c: '#6d5334', r: .75 }, cloth: { c: '#5b5a3f', r: .95, f: 1 }, tan: { c: '#5d5138', r: .9, f: 1 }, strap: { c: '#4a4530', r: .92, f: 1 }, skin: { c: '#8a5c44', r: .55, s: 1 }, boot: { c: '#463523', r: .8 }, uniform: { r: .93, k: 1, f: 1 }, canopy: { c: '#2a2414', r: .04, m: .75, g: 1 }, nozzle: { c: '#4a443e', r: .42, m: .85 }, burnt: { c: '#2a2420', r: .55, m: .7 }, whitep: { c: '#d8dad8', r: .5 }, radome: { c: '#c9ccca', r: .55 }, deck: { c: '#3b3e40', r: .93, d: 1 }, hullred: { c: '#6e2a22', r: .75 }, line: { c: '#d8d8d0', r: .8 }, yellow: { c: '#c79a1e', r: .7 }, brass: { c: '#a8823c', r: .35, m: .9 }, concrete: { c: '#8b8a82', r: .9 }, asphalt: { c: '#3e4042', r: .93 }, grass: { c: '#4f5a30', r: .97 }, rock: { c: '#6a645a', r: .95 }, dirt: { c: '#6f5c40', r: .97 }, wall: { c: '#a29f92', r: .9 }, metal: { c: '#767c7e', r: .5, m: .5 }, roofg: { c: '#4c5a46', r: .7 }, tree: { c: '#2c3f1e', r: .95 }, navy: { c: '#7d868d', r: .6 }, glow: { c: '#ffb45a', r: .5, e: 1 } };
MIL.KIND = KIND; const cache = {};
MIL.mat = (name, camo, opt) => {
  opt = opt || {}; const key = name + '|' + camo + '|' + (opt.air ? 1 : 0) + (opt.low ? 1 : 0) + (opt.inst ? 1 : 0) + (opt.man ? 1 : 0); if (cache[key]) return cache[key]; const d = KIND[name] || KIND.dark, cm = MIL.CAMO[camo] || MIL.CAMO.nato;
  const mt = new T.MeshStandardMaterial({ color: d.k ? '#ffffff' : d.c, roughness: d.r, metalness: d.m || 0, envMapIntensity: d.g ? 1.5 : 1 }); if (d.e) { mt.emissive = new T.Color(d.c); mt.emissiveIntensity = 1.5; }
  const C = cm.slice(0, 3).map(c => new T.Color(c).convertSRGBToLinear()); if (!d.k) mt.color.convertSRGBToLinear();
  mt.defines = Object.assign(mt.defines || {}, { MILK: d.k ? 1 : 0, MILG: d.g ? 1 : 0, MILF: d.f ? 1 : 0, MILA: opt.air ? 1 : 0, MILH: opt.man ? 1 : 0, MILL: opt.low ? 1 : 0 });
  mt.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uA: { value: C[0] }, uB: { value: C[1] }, uC: { value: C[2] }, uS: { value: cm[3] } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 acol;varying vec3 vO;varying vec3 vON;varying vec2 vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vON=normal;vAo=acol.rg;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vON;varying vec2 vAo;uniform vec3 uA,uB,uC;uniform float uS;float gD;float gAO;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gAO=clamp(vAo.r,0.,1.);gD=0.;
        #if MILK==1
          vec3 q=vO*uS;vec3 w=vec3(mn(q*1.7),mn(q*1.7+9.),mn(q*1.7+21.))*.9;float a1=mn(q*1.15+w+3.),a2=mn(q*1.3+w*1.2+40.);float fw=.006+fwidth(a1)*.7;
          vec3 cc=mix(uA,uB,smoothstep(.53-fw,.53+fw,a1));cc=mix(cc,uC,smoothstep(.60-fw,.60+fw,a2));diffuseColor.rgb=cc;
        #endif
        #if MILG==0
          float n1=mf(vO*3.1),n2=mn(vO*19.);
          diffuseColor.rgb*=.86+.28*n1;
          #if MILF==1
            diffuseColor.rgb*=.90+.2*n2;
          #else
          #if MILH==1
            diffuseColor.rgb*=.9+.15*n2;
          #elif MILA==0
            float up=clamp(vON.y,0.,1.);gD=clamp((1.-gAO)*1.15-.18+n1*.35,0.,1.)*.55+up*n1*.22+smoothstep(1.3,.1,vO.y)*(.20+n1*.5);gD=clamp(gD,0.,.86);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.118,.078)*(.75+.5*n2),gD*.72);
            float wear=smoothstep(.45,.95,vAo.g+n2*.35-.28)*step(.0,vAo.g-.05);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.8+.05,wear*.6);
          #else
            vec2 pg=vec2(vO.x,abs(vON.y)>.55?vO.z:vO.y*1.0);float pr=floor(pg.y/.62);vec2 pc=vec2(pg.x/1.15+mh(vec3(pr,3.,7.)),pg.y/.62);vec2 pf=abs(fract(pc)-.5);vec2 pw=fwidth(pc);float ln=max(smoothstep(.5-.008-pw.x,.5-.004,pf.x),smoothstep(.5-.012-pw.y,.5-.006,pf.y));ln*=clamp(.16/max(pw.x,pw.y)-.6,0.,1.);float pt=mh(vec3(floor(pc),5.));ln*=step(.06,uS);pt=mix(.5,pt,step(.06,uS));diffuseColor.rgb*=.95+.09*pt;diffuseColor.rgb*=1.-ln*.42;
            float st=mn(vec3(vO.x*9.,vO.y*9.,vO.z*.9));diffuseColor.rgb*=.93+.13*st;gD=(1.-gAO)*.35;diffuseColor.rgb*=1.-gD*.5;
          #endif
          #endif
        #endif
        diffuseColor.rgb*=mix(.42,1.,gAO);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        #if MILG==0
          roughnessFactor=clamp(roughnessFactor+(mn(vO*7.)-.5)*.22+gD*.25,.08,1.);
        #endif`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-gD*.8;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #if MILG==0&&MILL==0
        { float e=mn(vO*(MILF==1?210.:60.))*(MILF==1?.0009:.0007)+mn(vO*14.)*(MILF==1?.0022:.0011);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 ra=cross(sy,normal),rb=cross(normal,sx);float dt=dot(sx,ra);vec3 gr=sign(dt)*(dFdx(e)*ra+dFdy(e)*rb);float fade=clamp(1.-length(vViewPosition)/40.,0.,1.);normal=normalize(mix(normal,normalize(abs(dt)*normal-gr),fade)); }
        #endif`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=mix(.35,1.,gAO);reflectedLight.indirectSpecular*=mix(.15,1.,gAO);');
  };
  mt.customProgramCacheKey = () => 'mil' + [d.k, d.g, d.f, opt.air, opt.low, opt.man].map(v => v ? 1 : 0).join(''); return cache[key] = mt;
};
/* 読み込んだ GLB に質感を付ける */
MIL.dress = (root, camo, opt) => { root.traverse(o => { if (!o.isMesh) return; const g = o.geometry, c = g.attributes.color; if (c) { g.setAttribute('acol', c); g.deleteAttribute('color'); } else if (!g.attributes.acol) g.setAttribute('acol', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4)); o.userData.k = o.userData.k || o.material.name; o.material = MIL.mat(o.userData.k.replace(/\.\d+$/, ''), camo, opt); o.castShadow = o.receiveShadow = true; }); return root; };
/* まとめ描き用：全部の材質を頂点に焼いて、1 種類 1 回で描けるようにする。迷彩は国ごとに差し替え（iC） */
MIL.CAMS = ['wood', 'nato', 'olive', 'desert', 'winter', 'greyair', 'blueair', 'navy'];
MIL.flat = (root, skip, opt2) => { root.updateMatrixWorld(true); const P = [], Nn = [], A = [], K = [], Q = [], I = []; let n = 0; const nm = new T.Matrix3(), v = new T.Vector3(), c = new T.Color(); root.traverse(o => { if (!o.isMesh) return; const k = o.material.name.replace(/\.\d+$/, ''), d = KIND[k] || KIND.dark, g = o.geometry, p = g.attributes.position, no = g.attributes.normal, a = g.attributes.color || g.attributes.acol, ix = g.index; nm.getNormalMatrix(o.matrixWorld); c.set(d.k ? '#fff' : d.c).convertSRGBToLinear(); const s = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); s.push(!!(skip && skip(k, v))); P.push(v.x, v.y, v.z); v.fromBufferAttribute(no, i).applyMatrix3(nm).normalize(); Nn.push(v.x, v.y, v.z); A.push(a ? a.getX(i) : 1, a ? a.getY(i) : 0); K.push(c.r, c.g, c.b, d.k ? 1 : 0); Q.push(d.r, d.m || 0) } const M = ix ? ix.count : p.count; for (let i = 0; i < M; i += 3) { const t = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2]; if (!(s[t[0]] && s[t[1]] && s[t[2]])) I.push(n + t[0], n + t[1], n + t[2]) } n += p.count }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('ao2', new T.Float32BufferAttribute(A, 2)); g.setAttribute('kc', new T.Float32BufferAttribute(K, 4)); g.setAttribute('kr', new T.Float32BufferAttribute(Q, 2)); if (opt2) { /* つながった部品ごとに番号と中心を付ける（こわれるとき、部品の形のまま倒れるように） */ const U = new Int32Array(n), key = new Map(), f = x => { while (U[x] !== x) x = U[x] = U[U[x]]; return x }; for (let i = 0; i < n; i++) { const k = (P[i * 3] * 50 | 0) + '_' + (P[i * 3 + 1] * 50 | 0) + '_' + (P[i * 3 + 2] * 50 | 0), j = key.get(k); if (j == null) { key.set(k, i); U[i] = i } else U[i] = j } for (let i = 0; i < I.length; i += 3) { const a = f(I[i]); U[f(I[i + 1])] = a; U[f(I[i + 2])] = a } const B = new Map(); for (let i = 0; i < n; i++) { const r = f(i); let b = B.get(r); if (!b) B.set(r, b = [0, 0, 0, 1e9]); b[0] += P[i * 3]; b[1] += P[i * 3 + 2]; b[2]++; b[3] = Math.min(b[3], P[i * 3 + 1]) } const cp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const b = B.get(f(i)); cp[i * 3] = b[0] / b[2]; cp[i * 3 + 1] = b[1] / b[2]; cp[i * 3 + 2] = b[3] } g.setAttribute('cp', new T.BufferAttribute(cp, 3)) } g.setIndex(I); return g };
MIL.uber = opt => { opt = opt || {}; const u = [], lin = c => { const k = new T.Color(c).convertSRGBToLinear(); return new T.Vector3(k.r, k.g, k.b) }; for (const n of MIL.CAMS) for (let i = 0; i < 3; i++) u.push(lin(MIL.CAMO[n][i])); const mt = new T.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: opt.env || 1 }); mt.onBeforeCompile = s => { s.uniforms.uK = { value: u }; s.uniforms.uS = { value: opt.camo || 1 };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ao2;attribute vec4 kc;attribute vec2 kr;attribute float iC;attribute float iD;\n#if DMG==1\nattribute vec3 cp;\n#endif\nuniform vec3 uK[24];varying float vD;varying vec3 vO;varying vec2 vAo;varying vec4 vK;varying vec2 vR;varying vec3 vA;varying vec3 vB;varying vec3 vCc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vAo=ao2;vK=kc;vR=kr;int ci=int(iC+.5)*3;vA=uK[ci];vB=uK[ci+1];vCc=uK[ci+2];vD=iD;\n#if DMG==1\nif(iD>.02&&position.y>.6){vec2 dq=floor(cp.xy/9.)+.5;float dh=fract(sin(dot(dq,vec2(12.98,78.23)))*43758.5),dr=fract(sin(dot(cp.xy,vec2(39.3,11.1)))*43758.5);float dk=smoothstep(dh*.85,dh*.85+.2,iD);float ky=mix(1.,.14+.22*dh+.16*dr,dk);vec3 dp=position;dp.y*=ky;float ta=(dr-.5)*1.3*dk*step(3.5,cp.z+2.),tb=(fract(dr*7.)-.5)*1.1*dk*step(3.5,cp.z+2.);vec2 rl=dp.xz-cp.xy;float by=cp.z*ky;float yy=dp.y-by;dp.y=max(.25,by+yy*cos(ta)+rl.x*sin(ta)*.8+rl.y*sin(tb)*.6);dp.x+=yy*sin(ta);dp.z+=yy*sin(tb);dp.y+=sin(position.x*1.7+position.z*2.3+dr*9.)*.5*dk*step(1.,position.y)*step(6.,length(rl));transformed=dp;}\n#endif\n');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec2 vAo;varying vec4 vK;varying vec2 vR;varying vec3 vA;varying vec3 vB;varying vec3 vCc;uniform float uS;varying float vD;' + NOISE).replace('#include <color_fragment>', `vec3 q=vO*uS;vec3 cc=vK.rgb;if(vK.a>.5){float a1=mn(q*1.15+mn(q*1.7)+3.),a2=mn(q*1.3+mn(q*1.7+9.)+40.);cc=mix(vA,vB,smoothstep(.50,.56,a1));cc=mix(cc,vCc,smoothstep(.57,.63,a2));}cc*=.88+.24*mn(vO*uS*4.);cc*=mix(.4,1.,clamp(vAo.r,0.,1.))*${(opt.bright || 1).toFixed(2)};cc+=cc*clamp(vAo.g,0.,1.)*.35;\n#if DMG==1\nif(vD>.02){float so=mn(vec3(vO.x,vO.y*.5,vO.z)*.11+4.)*.7+mn(vO*.5)*.3;cc*=mix(1.,.16+.2*mn(vO*1.7),smoothstep(.72-vD*.75,.86-vD*.7,so)*min(1.,vD*1.6));}\n#endif\ndiffuseColor.rgb=cc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vR.y;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.35,1.,vAo.r);reflectedLight.indirectSpecular*=mix(.15,1.,vAo.r);') }; mt.defines = Object.assign(mt.defines || {}, { DMG: opt.dmg ? 1 : 0 }); mt.customProgramCacheKey = () => 'uber' + (opt.bright || 1) + (opt.dmg ? 'd' : ''); return mt };
MIL.load = url => new Promise((ok, no) => new T.GLTFLoader().load(url, g => ok(g.scene), undefined, no));
/* 空の映りこみ */
MIL.env = (R, o) => { o = o || {}; const s = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(o.top || '#5d86b8') }, b: { value: new T.Color(o.hor || '#cfd9df') }, c: { value: new T.Color(o.gnd || '#4d4a3c') }, d: { value: new T.Vector3(...(o.sun || [.5, .6, .4])).normalize() }, p: { value: o.pow || 9 } }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;uniform vec3 a,b,c,d;uniform float p;' + NOISE + 'void main(){vec3 n=normalize(v);float h=n.y;vec3 k=h>0.?mix(b,a,pow(h,.55)):mix(b*.55,c,pow(-h,.35));if(h>0.){float cl=smoothstep(.5,.72,mf(n*3.2/(h+.25)));k=mix(k,vec3(.95),cl*.5*smoothstep(0.,.2,h));}float s=max(dot(n,d),0.);k+=vec3(1.,.93,.8)*(pow(s,500.)*p*6.+pow(s,24.)*.35);gl_FragColor=vec4(k,1.);\n#include <encodings_fragment>\n}' }); s.add(new T.Mesh(new T.SphereGeometry(50, 48, 32), m)); const P = new T.PMREMGenerator(R), t = P.fromScene(s, 0, .1, 100).texture; P.dispose(); return t; };
})();
