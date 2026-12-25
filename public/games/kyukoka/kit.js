// 素材・モデル・人物・モーションの読み込みと描画部品
import * as THREE from 'three';
const b64=s=>{const b=atob(s),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);return a;};
const i16=s=>new Int16Array(b64(s).buffer);
export const A={};                       // 読み込んだデータ
export const KU={uA:{value:null},uWeld:{value:new THREE.Vector3(0,-99,0)},uWeldC:{value:new THREE.Color(0)},lmMix:{value:0},tRef:{value:null},uRes:{value:new THREE.Vector2(1,1)},uRefOn:{value:0},uEmit:{value:1}};

/* ── 読み込み（進み具合つき） ── */
const FILES=['nagi.json','row.json','crew.json','pilot.json','clips.json','plane.json','ships.json','rooms.json','vm.json'];
const IMGS=[...Array(9).keys()].map(i=>`t${i}.jpg`).concat(['nagi_skin.jpg','row_skin.jpg','lm_ready0.jpg','lm_ready1.jpg','lm_cor0.jpg','lm_han0.jpg']);
export async function loadAll(onP){
  const total=FILES.length*3+IMGS.length;let done=0;const step=w=>{done+=w;onP(done/total);};
  const im={};
  await Promise.all([...FILES.map(async f=>{const r=await fetch('a/'+f);if(!r.ok)throw Error(f);A[f.slice(0,-5)]=await r.json();step(3);}),
    ...IMGS.map(f=>new Promise((ok,ng)=>{const i=new Image();i.onload=()=>{im[f]=i;step(1);ok();};i.onerror=()=>ng(Error(f));i.src='a/'+f;}))]);
  const S=matchMedia('(pointer:coarse)').matches?512:1024,n=9,d=new Uint8Array(S*S*4*n),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});
  for(let k=0;k<n;k++){x.drawImage(im[`t${k}.jpg`],0,0,S,S);d.set(x.getImageData(0,0,S,S).data,k*S*S*4);await new Promise(r=>setTimeout(r));}
  const t=new THREE.DataArrayTexture(d,S,S,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;KU.uA.value=t;
  const tex=(f,srgb)=>{const q=new THREE.Texture(im[f]);q.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;q.anisotropy=8;q.generateMipmaps=srgb;q.minFilter=srgb?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;q.needsUpdate=true;return q;};
  A.skin={nagi:tex('nagi_skin.jpg',true),row:tex('row_skin.jpg',true)};A.lm={ready:[tex('lm_ready0.jpg'),tex('lm_ready1.jpg')],cor:[tex('lm_cor0.jpg')],han:[tex('lm_han0.jpg')]};
}

/* ── 形状の復元 ── */
export function geom(p){
  if(p.g)return p.g;const g=new THREE.BufferGeometry(),q=i16(p.pos),s=p.s||1/16000,f=new Float32Array(q.length);for(let i=0;i<f.length;i++)f[i]=q[i]*s;
  g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b64(p.nrm).buffer),4,true));
  if(p.col)g.setAttribute('aCol',new THREE.BufferAttribute(b64(p.col),4,true));if(p.mr)g.setAttribute('aMR',new THREE.BufferAttribute(b64(p.mr),4,true));
  if(p.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(b64(p.uv).buffer),2,true));
  if(p.si){g.setAttribute('skinIndex',new THREE.BufferAttribute(b64(p.si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(b64(p.sw),4,true));}
  if(p.bk){g.setAttribute('aB0',new THREE.BufferAttribute(b64(p.bk[0]),4,true));g.setAttribute('aB1',new THREE.BufferAttribute(b64(p.bk[p.bk.length-1]),4,true));}
  const ib=b64(p.idx);g.setIndex(new THREE.BufferAttribute(p.wide?new Uint32Array(ib.buffer):new Uint16Array(ib.buffer),1));
  const mk=p.morph&&Object.keys(p.morph);if(mk&&mk.length){g.morphTargetsRelative=true;g.morphAttributes.position=mk.map(k=>{const d=new Int8Array(b64(p.morph[k].d).buffer),n=d.length/4,o=new Float32Array(n*3),s=p.morph[k].s;for(let i=0;i<n;i++){o[i*3]=d[i*4]*s;o[i*3+1]=d[i*4+1]*s;o[i*3+2]=d[i*4+2]*s;}const a=new THREE.BufferAttribute(o,3);a.name=k;return a;});g.userData.mk=mk;}
  for(const k of['pos','nrm','col','mr','idx','si','sw','uv'])delete p[k];return p.g=g;
}

/* ── 万能マテリアル ──
   頂点色＋素材層（鋼板・甲板・布・革…）を三平面で貼る。bake: 'tex' | 'vtx' は焼き込み照明 */
export function uber(o={}){
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:o.env??1,side:o.side??THREE.FrontSide,transparent:!!o.transparent,opacity:o.opacity??1,map:o.map||null,fog:o.fog!==false});
  const T={value:new THREE.Color(o.tint??0xffffff)},T2={value:new THREE.Color(o.tintAll??0xffffff)},lA={value:o.lm?.[0]||null},lB={value:o.lm?.[1]||o.lm?.[0]||null},clip=o.clip;m.userData.tint=T;m.userData.tintAll=T2;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,KU,{uTint:T,uTintAll:T2,lmA:lA,lmB:lB});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${o.skin?'':'attribute vec4 aCol,aMR;'}varying vec4 vCol;varying vec4 vMR;varying vec3 vO,vON,vX,vY,vZ;
      ${o.bake==='tex'?'attribute vec2 aLM;varying vec2 vLM;':''}${o.bake==='vtx'?'attribute vec4 aB0,aB1;varying vec3 vB;uniform float lmMix;':''}`)
     .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
      ${o.skin?'vCol=vec4(1.);vMR=vec4(.52,0.,0.,0.);':'vCol=vec4(aCol.rgb*aCol.rgb,aCol.a);vMR=aMR;'}vO=position;vON=normal;mat3 M3=normalMatrix;
      #ifdef USE_SKINNING
       M3=normalMatrix*mat3(skinMatrix);
      #endif
      vX=M3[0];vY=M3[1];vZ=M3[2];${o.bake==='tex'?'vLM=aLM;':''}${o.bake==='vtx'?'vec3 q0=aB0.rgb,q1=aB1.rgb;vB=3.*mix(q0*q0,q1*q1,lmMix);':''}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      precision highp sampler2DArray;uniform sampler2DArray uA;uniform vec3 uTint,uTintAll,uWeld,uWeldC;uniform float uEmit,uRefOn;uniform sampler2D tRef;uniform vec2 uRes;
      varying vec4 vCol;varying vec4 vMR;varying vec3 vO,vON,vX,vY,vZ;vec3 gN;float gWet;
      ${o.bake==='tex'?'varying vec2 vLM;uniform sampler2D lmA,lmB;uniform float lmMix;':''}${o.bake==='vtx'?'varying vec3 vB;':''}
      float lsc(float l){return l<.5?.8:l<1.5?7.:l<2.5?7.:l<3.5?6.:l<4.5?.5:l<5.5?.25:l<6.5?.333:l<7.5?.667:1.2;}
      vec3 tri(float l,vec3 n,out vec3 g){float k=lsc(l);vec3 p=vO*k,dx=dFdx(p),dy=dFdy(p);vec3 w=pow(abs(n)+1e-4,vec3(6.));w/=w.x+w.y+w.z+1e-9;vec3 c=vec3(0.);g=vec3(0.);
        if(w.x>.03){vec3 t=textureGrad(uA,vec3(p.zy,l),dx.zy,dy.zy).rgb;c+=t.r*w.x;g+=vec3(0.,t.b-.5,t.g-.5)*w.x;}
        if(w.y>.03){vec3 t=textureGrad(uA,vec3(p.xz,l),dx.xz,dy.xz).rgb;c+=t.r*w.y;g+=vec3(t.g-.5,0.,t.b-.5)*w.y;}
        if(w.z>.03){vec3 t=textureGrad(uA,vec3(p.xy,l),dx.xy,dy.xy).rgb;c+=t.r*w.z;g+=vec3(t.g-.5,t.b-.5,0.)*w.z;}return c;}`)
     .replace('#include <color_fragment>',`${clip?`if(${clip})discard;`:''}
      float L=floor(vMR.z*17.+.5);bool em=L>14.5;vec3 gg=vec3(0.);float al=.5;if(!em)al=tri(L,normalize(vON),gg).r;
      ${o.skin?'gg*=.35;al=.5+(al-.5)*.3;':'diffuseColor.rgb*=vCol.rgb;'}
      if(vMR.w>.5)diffuseColor.rgb*=uTint;diffuseColor.rgb*=uTintAll;
      float am=al*2.;if(L>3.5&&L<4.5&&al<.36){float r=smoothstep(.36,.22,al);diffuseColor.rgb=mix(diffuseColor.rgb*am,vec3(.10,.045,.02),r*.8);}else diffuseColor.rgb*=mix(1.,am,L>4.5&&L<5.5?1.25:1.);
      gWet=L>5.5&&L<6.5?smoothstep(.52,.40,al):0.;gN=gg;`)
     .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(vMR.x*(1.+(.5-al)*(L>6.5&&L<7.5?1.4:.8))-gWet*.30,.05,1.);`)
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.y;')
     .replace('#include <normal_fragment_maps>',`{float k=L<.5?.8:L<1.5?1.1:L<2.5?.9:L<3.5?1.6:L<5.5?1.5:L<6.5?1.:1.1;vec3 u=(vX*gN.x+vY*gN.y+vZ*gN.z)*k;u-=normal*dot(u,normal);normal=normalize(normal+u*faceDirection);}`)
     .replace('#include <emissivemap_fragment>','if(em){totalEmissiveRadiance+=vCol.rgb*7.*uEmit;diffuseColor.rgb=vec3(0.);}')
     .replace('#include <aomap_fragment>',`{float ao=vCol.a;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.35);}
      ${o.bake?`{vec3 b=${o.bake==='tex'?'3.*mix(pow(texture2D(lmA,vLM).rgb,vec3(2.)),pow(texture2D(lmB,vLM).rgb,vec3(2.)),lmMix)':'vB'};
        vec3 wv=(viewMatrix*vec4(uWeld,1.)).xyz+vViewPosition;float wd=dot(wv,wv);b+=uWeldC*max(dot(normal,normalize(wv)),0.)/(1.+wd);
        reflectedLight.directDiffuse=vec3(0.);reflectedLight.indirectDiffuse=b*material.diffuseColor;float lu=dot(b,vec3(.33));reflectedLight.indirectSpecular*=min(lu*2.2,1.);reflectedLight.directSpecular*=min(lu*2.5,1.);
        if(L>5.5&&L<6.5&&uRefOn>.5){vec2 su=gl_FragCoord.xy/uRes;vec3 vd=normalize(vViewPosition);float f=pow(1.-max(dot(vd,normal),0.),4.);vec3 rr=textureLod(tRef,su+gN.xz*.10,mix(3.2,.6,gWet)).rgb;reflectedLight.indirectSpecular+=rr*mix(.06,.75,f)*mix(.35,1.,gWet);}}`:''}`);
    s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<4e3))gl_FragColor=vec4(0.,0.,0.,1.);');};
  m.customProgramCacheKey=()=>'u'+[o.bake,!!o.skin,o.clip||'',!!o.map].join();return m;
}

/* ── 人物 ── */
let eyeT=null;function eyeTex(){if(eyeT)return eyeT;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#d9d3cc';x.fillRect(0,0,256,256);let g=x.createRadialGradient(128,128,60,128,128,128);g.addColorStop(0,'rgba(200,150,140,0)');g.addColorStop(1,'rgba(170,95,85,.75)');x.fillStyle=g;x.fillRect(0,0,256,256);
  g=x.createRadialGradient(128,128,14,128,128,56);g.addColorStop(0,'#050403');g.addColorStop(.30,'#080504');g.addColorStop(.36,'#4a2d18');g.addColorStop(.72,'#6a4426');g.addColorStop(.92,'#1c120c');g.addColorStop(1,'rgba(40,30,28,0)');x.fillStyle=g;x.beginPath();x.arc(128,128,56,0,7);x.fill();x.strokeStyle='rgba(190,140,90,.22)';for(let i=0;i<70;i++){const a=i/70*6.283;x.beginPath();x.moveTo(128+Math.cos(a)*20,128+Math.sin(a)*20);x.lineTo(128+Math.cos(a)*42,128+Math.sin(a)*42);x.stroke();}
  eyeT=new THREE.CanvasTexture(c);eyeT.colorSpace=THREE.SRGBColorSpace;return eyeT;}
const outfitM={},skinM={};let eyeMat,teethMat,lashMat;
const Q=(x=0,y=0,z=0,o='XYZ')=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o));
let clips=null;function clip(n){if(!clips){clips={};const c=A.clips.clips;for(const k in c)clips[k]={n:c[k].n,q:i16(c[k].q),p:i16(c[k].p),v:c[k].v};}return clips[n];}
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),v3=new THREE.Vector3();
export class Actor{
  constructor(kind,tint=0xffffff){const D=A[kind];this.kind=kind;this.root=new THREE.Group();this.names=D.names;this.b={};const hd=D.hd;this.hd=hd;
    const bones=D.names.map((n,i)=>{const b=new THREE.Bone();b.name=n;const p=D.par[i];b.position.set(...(p<0?hd[i]:hd[i].map((v,k)=>v-hd[p][k])));this.b[n]=b;return b;});D.names.forEach((n,i)=>{const p=D.par[i];(p<0?this.root:bones[p]).add(bones[i]);});this.bones=bones;
    this.root.updateMatrixWorld(true);const sk=new THREE.Skeleton(bones);this.morph=[];this.eyes=[];
    const key=kind+tint;outfitM[key]||=uber({tint});
    eyeMat||=new THREE.MeshStandardMaterial({map:eyeTex(),roughness:.07,metalness:0,envMapIntensity:1.6});teethMat||=new THREE.MeshStandardMaterial({color:0x5e5548,roughness:.45,envMapIntensity:.4});lashMat||=new THREE.MeshStandardMaterial({color:0x1b120d,roughness:.9,side:THREE.DoubleSide,transparent:true,opacity:.55});
    for(const p of D.parts){const g=geom(p);
      if(p.mat==='eye'){if(!g.userData.c){g.translate(-p.pivot[0],-p.pivot[1],-p.pivot[2]);g.userData.c=1;}const h=D.names.indexOf('Head'),m=new THREE.Mesh(g,eyeMat);m.position.set(...p.pivot.map((v,k)=>v-hd[h][k]));this.b.Head.add(m);this.eyes.push(m);continue;}
      const mt=p.mat==='outfit'?outfitM[key]:p.mat==='skin'?(skinM[kind]||=uber({skin:true,map:A.skin[kind],env:.8})):p.mat==='lash'?lashMat:teethMat;
      const m=new THREE.SkinnedMesh(g,mt);m.bind(sk,new THREE.Matrix4());m.castShadow=p.mat==='outfit'||p.mat==='skin';m.receiveShadow=true;m.frustumCulled=false;this.root.add(m);if(g.userData.mk)this.morph.push(m);}
    this.t=Math.random()*9;this.cur=null;this.prev=null;this.fade=1;this.face={blink:0,open:0,smile:0,brow:0,frown:0,wide:0,purse:0};this.look=null;this.ly=this.lp=0;this.talk=0;this.nb=2;this.pose=null;this.poseW=0;this.spd=1;this.play('idle');}
  play(n,f=.35){if(this.cur&&this.cur.n===n)return this;this.prev=this.cur;this.cur={n,t:Math.random()*2,c:clip(n)};this.fade=this.prev?0:1;this.fr=1/f;return this;}
  sample(s,w){const c=s.c,N=this.bones.length,f=((s.t*30)%c.n+c.n)%c.n,i=f|0,j=(i+1)%c.n,a=f-i,q=c.q;
    for(let b=0;b<N;b++){const o=(i*N+b)*4,r=(j*N+b)*4;qa.set(q[o],q[o+1],q[o+2],q[o+3]).normalize();qb.set(q[r],q[r+1],q[r+2],q[r+3]).normalize();qa.slerp(qb,a);const B=this.bones[b];if(w>=1)B.quaternion.copy(qa);else B.quaternion.slerp(qa,w);}
    const p=c.p;v3.set(0,1,2).set(...[0,1,2].map(k=>(p[i*3+k]*(1-a)+p[j*3+k]*a)/8000));const h=this.hd[0];v3.x+=h[0];v3.y+=h[1];v3.z+=h[2];if(w>=1)this.bones[0].position.copy(v3);else this.bones[0].position.lerp(v3,w);}
  update(dt,far){this.t+=dt;const s=this.cur;s.t+=dt*this.spd;if(this.prev){this.prev.t+=dt*this.spd;this.fade=Math.min(1,this.fade+dt*this.fr);this.sample(this.prev,1);this.sample(s,this.fade*this.fade*(3-2*this.fade));if(this.fade>=1)this.prev=null;}else this.sample(s,1);
    if(this.pose)this.pose(this.b,this,Q);
    // 視線
    let ty=0,tp=0;if(this.look){this.root.updateMatrixWorld(true);const H=this.b.Head.getWorldPosition(v3).clone();const d=(this.look.isVector3?this.look:this.look()).clone().sub(H);const inv=this.b.Spine1.getWorldQuaternion(qa).invert();d.applyQuaternion(inv);ty=Math.atan2(d.x,d.z);tp=-Math.atan2(d.y,Math.hypot(d.x,d.z));if(Math.abs(ty)>1.9){ty=0;tp=0;}ty=Math.max(-1.15,Math.min(1.15,ty));tp=Math.max(-.6,Math.min(.6,tp));}
    const k=1-Math.exp(-dt*5);this.ly+=(ty-this.ly)*k;this.lp+=(tp-this.lp)*k;
    if(Math.abs(this.ly)+Math.abs(this.lp)>.002){qa.copy(Q(this.lp*.4,this.ly*.4,0,'YXZ'));this.b.Neck.quaternion.multiply(qa);if(this.look){this.root.updateMatrixWorld(true);const S=this.b.Spine1.getWorldQuaternion(new THREE.Quaternion()).multiply(Q(this.lp,this.ly,0,'YXZ'));this.b.Head.quaternion.slerp(this.b.Neck1.getWorldQuaternion(qa).invert().multiply(S),.92);}else this.b.Head.quaternion.multiply(Q(this.lp*.5,this.ly*.5,0,'YXZ'));}
    if(far||!this.morph.length)return;
    // 表情
    const F=this.face;this.nb-=dt;if(this.nb<0){this.nb=1.6+Math.random()*4;this.bl=.16;}this.bl=Math.max(0,(this.bl||0)-dt);const bl=this.bl>0?Math.sin(this.bl/.16*Math.PI):0;
    this.ta=(this.ta||0)+((this.talk?1:0)-(this.ta||0))*k;const T=this.t,o=this.ta*Math.max(0,.34+.34*Math.sin(T*13.1)+.24*Math.sin(T*21.7+1)+.2*Math.sin(T*7.3));if(this.ta>.05){this.b.Head.quaternion.multiply(Q(Math.sin(T*3.1)*.045*this.ta,Math.sin(T*1.9)*.05*this.ta,Math.sin(T*2.3)*.03*this.ta));}
    const V={blink:Math.min(1,Math.max(bl,F.blink)),open:o*.62+F.open,smile:F.smile,brow:F.brow+this.ta*.25*Math.max(0,Math.sin(T*2.2)),frown:F.frown,wide:F.wide+this.ta*.3*Math.max(0,Math.sin(T*9.)),purse:F.purse+this.ta*.4*Math.max(0,Math.sin(T*11.3+2))};
    for(const m of this.morph)m.geometry.userData.mk.forEach((n,i)=>m.morphTargetInfluences[i]=V[n]||0);
    const sx=Math.sin(T*.7)*.05+Math.sin(T*2.9)*.015;for(const e of this.eyes)e.rotation.set(0,sx,0);}
}
export const poses={
  sit(b,a,Q){const t=a.t,s=a.sd||(a.sd=Math.random()*9),r=Math.sin(t*.9+s)*.012;b.Hips.position.set(0,.585,.0);b.Hips.quaternion.copy(Q(-.10,0,0));b.LowerBack.quaternion.copy(Q(.02+r,0,0));b.Spine.quaternion.copy(Q(.04+r,0,0));b.Spine1.quaternion.copy(Q(.03,Math.sin(t*.4+s)*.03,0));b.Neck.quaternion.copy(Q(0,0,0));b.Neck1.quaternion.copy(Q(0,0,0));b.Head.quaternion.copy(Q(Math.sin(t*.5+s)*.03+.02,Math.sin(t*.31+s*2)*.09,0));
    for(const[S,g]of[['Left',1],['Right',-1]]){b[S+'UpLeg'].quaternion.copy(Q(-1.42,g*.10,0));b[S+'Leg'].quaternion.copy(Q(1.40,0,0));b[S+'Foot'].quaternion.copy(Q(.08,0,0));b[S+'ToeBase'].quaternion.identity();b[S+'Shoulder'].quaternion.identity();b[S+'Arm'].quaternion.copy(Q(-.38,0,-g*.62,'ZXY'));b[S+'ForeArm'].quaternion.copy(Q(-.78,-g*.45,0));b[S+'Hand'].quaternion.copy(Q(.1,0,-g*.1));}},
  signal(b,a,Q){const t=a.t,w=.5+.5*Math.sin(t*3.2);b.LeftArm.quaternion.copy(Q(0,0,1.25+w*.35));b.LeftForeArm.quaternion.copy(Q(-.2-w*.9,0,.35));b.RightArm.quaternion.copy(Q(0,0,-1.25-w*.35));b.RightForeArm.quaternion.copy(Q(-.2-w*.9,0,-.35));},
  gesture(b,a,Q){const t=a.t,w=a.gw=(a.gw||0)+((a.talk?1:.0)-(a.gw||0))*.04;if(w<.01)return;const s=Math.sin(t*2.1),c=Math.sin(t*3.3+1);b.RightArm.quaternion.slerp(Q(-.55-.12*s,.1,.45+.06*c,'ZXY'),w*.8);b.RightForeArm.quaternion.slerp(Q(-1.05-.35*c,.5+.2*s,.1),w*.85);b.RightHand.quaternion.slerp(Q(.1+.25*s,0,.2*c),w*.8);},
  point(b,a,Q){const w=a.pw=Math.min(1,(a.pw||0)+.04);b.RightArm.quaternion.slerp(Q(-1.25,-.35,.35,'ZXY'),w*.95);b.RightForeArm.quaternion.slerp(Q(-.12,0,0),w*.95);b.RightHandFinger1?.quaternion.slerp(Q(0,0,.1),w);},
};
