// 素材・モデル・人物・モーションの読み込みと描画部品
import * as THREE from 'three';
const b64=s=>{const b=atob(s),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);return a;};
const i16=s=>new Int16Array(b64(s).buffer);
export const A={};                       // 読み込んだデータ
export const KU={uA:{value:null},uWeld:{value:new THREE.Vector3(0,-99,0)},uWeldC:{value:new THREE.Color(0)},lmMix:{value:0},tRef:{value:null},uRes:{value:new THREE.Vector2(1,1)},uRefOn:{value:0},uEmit:{value:1}};

/* ── 読み込み（進み具合つき） ── */
const FILES=['nagi.json','row.json','crew.json','pilot.json','clips.json','plane.json','foe.json','ships.json','rooms.json','vm.json'];
const IMGS=[...Array(9).keys()].map(i=>`t${i}.jpg`).concat(['nagi_skin.jpg','row_skin.jpg','lm_ready0.jpg','lm_ready1.jpg','lm_cor0.jpg','lm_han0.jpg']);
export async function loadAll(onP){
  const total=FILES.length*3+IMGS.length;let done=0;const step=w=>{done+=w;onP(done/total);};
  const im={};
  await Promise.all([...FILES.map(async f=>{const r=await fetch('a/'+f);if(!r.ok)throw Error(f);A[f.slice(0,-5)]=await r.json();step(3);}),
    ...IMGS.map(f=>new Promise((ok,ng)=>{const i=new Image();i.onload=()=>{im[f]=i;step(1);ok();};i.onerror=()=>ng(Error(f));i.src=(/^t[01234678]\.jpg$/.test(f)?'../kyukoka/a/':'a/')+f;}))]);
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
    if(o.bend){Object.assign(s.uniforms,o.bend);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uB;uniform vec3 uBw,uBd;').replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\n{float bw=1.-smoothstep(-.005,.27,dot(position-uBw,uBd));transformed=mix((uB*vec4(transformed,1.)).xyz,transformed,bw);}');}s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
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
      varying vec4 vCol;varying vec4 vMR;varying vec3 vO,vON,vX,vY,vZ;vec3 gN;float gWet,gRg=0.;
      ${o.bake==='tex'?'varying vec2 vLM;uniform sampler2D lmA,lmB;uniform float lmMix;':''}${o.bake==='vtx'?'varying vec3 vB;':''}
      float lsc(float l){return l<.5?.8:l<1.5?7.:l<2.5?7.:l<3.5?6.:l<4.5?.5:l<5.5?.25:l<6.5?.333:l<7.5?.667:1.2;}
      vec3 tri(float l,vec3 n,out vec3 g){float k=lsc(l);vec3 p=vO*k,dx=dFdx(p),dy=dFdy(p);vec3 w=pow(abs(n)+1e-4,vec3(6.));w/=w.x+w.y+w.z+1e-9;vec3 c=vec3(0.);g=vec3(0.);
        if(w.x>.03){vec3 t=textureGrad(uA,vec3(p.zy,l),dx.zy,dy.zy).rgb;c+=t.r*w.x;g+=vec3(0.,t.b-.5,t.g-.5)*w.x;}
        if(w.y>.03){vec3 t=textureGrad(uA,vec3(p.xz,l),dx.xz,dy.xz).rgb;c+=t.r*w.y;g+=vec3(t.g-.5,0.,t.b-.5)*w.y;}
        if(w.z>.03){vec3 t=textureGrad(uA,vec3(p.xy,l),dx.xy,dy.xy).rgb;c+=t.r*w.z;g+=vec3(t.g-.5,t.b-.5,0.)*w.z;}return c;}`)
     .replace('#include <color_fragment>',`${clip?`if(${clip})discard;`:''}
      float L=floor(vMR.z*17.+.5);bool em=L>14.5;vec3 gg=vec3(0.);float al=.5;if(!em)al=tri(${o.skin?'2.':'L'},normalize(vON),gg).r;
      ${o.skin?'gg*=.42;al=.5+(al-.5)*.34;':'diffuseColor.rgb*=vCol.rgb;'}
      ${o.jet?`if(L>6.5&&L<7.5){vec3 an=abs(normalize(vON));float px=max(length(dFdx(vO)),length(dFdy(vO)));bool tp=an.y>.55;vec2 q=tp?vec2(abs(vO.x),vO.z):an.x>an.z?vO.yz:vO.xy;if(tp)q.y-=q.x*.62;vec2 cs=tp?vec2(.74,1.55):vec2(.62,1.42);float rw=floor(q.x/cs.x+.13);float sh=fract(sin(rw*12.7+3.)*437.5);vec2 gq=vec2(q.x/cs.x+.13,q.y/cs.y+sh),id=floor(gq),f=fract(gq);float hh=fract(sin(dot(id,vec2(41.3,289.1)))*4375.5);vec2 dd=min(f,1.-f)*cs;float h2=fract(sin(dot(id+floor(f*2.),vec2(17.3,59.1)))*7375.5);if(h2<.34)dd.y=9.;if(fract(h2*7.)<.22)dd.x=9.;if(hh>.82&&tp){float e=abs(fract(q.x*6.)-.5)*.10;dd.y=min(abs(f.y-.5)*cs.y+e,dd.y);}
        float ln=1.-smoothstep(.0030,.0030+px*1.0,min(dd.x,dd.y)),vis=1.-smoothstep(.010,.045,px);float r1=length(vec2(dd.x-.032,(fract(q.y/.062)-.5)*.062)),r2=length(vec2(dd.y-.032,(fract(q.x/.062)-.5)*.062));float rv=(1.-smoothstep(.0042,.0042+px,min(r1,r2)))*(1.-smoothstep(.005,.016,px));
        float hat=step(.90,hh)*(1.-smoothstep(.004,.004+px*1.2,abs(length((f-.5)*cs)-.085)))*vis;
        float st=texture(uA,vec3(q.x*2.6,q.y*.22,7.)).r,g2=texture(uA,vec3(q*.55,4.)).r;float so=smoothstep(.46,.78,st)*.5+smoothstep(.05,.0,dd.y)*.35*st;
        diffuseColor.rgb*=(1.+(hh-.5)*.10)*(1.-so*.42)*(.86+.28*g2);diffuseColor.rgb*=1.-max(ln*.52,hat*.42)*vis;diffuseColor.rgb*=1.-rv*.45;gRg=(hh-.5)*.22+so*.25;}`:''}
      ${o.ship?`if(L<.5){al=.5+(al-.5)*.28;gg*=.25;}{vec3 an=abs(normalize(vON));float px=max(length(dFdx(vO)),length(dFdy(vO)));if(L>3.5&&L<4.5&&an.y<.75){vec2 q=an.x>an.z?vO.zy:vO.xy;vec2 cs=vec2(7.2,2.35);float rw=floor(q.y/cs.y);vec2 gq=vec2(q.x/cs.x+fract(rw*.5)*1.,q.y/cs.y),f=fract(gq),dd=min(f,1.-f)*cs;float hh=fract(sin(dot(floor(gq),vec2(41.3,289.1)))*4375.5);float ln=1.-smoothstep(.03,.03+px*1.2,min(dd.x,dd.y)),vis=1.-smoothstep(.08,.5,px);
        float dent=texture(uA,vec3(q.x*.11,q.y*.17,4.)).r;float n1=texture(uA,vec3(q.x*.16,q.y*.012,4.)).r,n2=texture(uA,vec3(q.x*.62,q.y*.03,7.)).r;float str=smoothstep(.56,.80,n1*.6+n2*.4);float lum=dot(vCol.rgb,vec3(.33));
        diffuseColor.rgb*=(1.+(hh-.5)*.12)*(.86+.28*dent)*(1.-ln*.24*vis);diffuseColor.rgb=mix(diffuseColor.rgb,lum>.3?vec3(.30,.17,.09):vec3(.12,.065,.035),str*(lum>.3?.34:.42));diffuseColor.rgb*=1.-smoothstep(3.4,1.3,vO.y)*.45;gRg=str*.25;}
        else if(an.y>.75&&L<.5){vec2 q=vO.xz;float g2=texture(uA,vec3(q*.07,5.)).r;diffuseColor.rgb*=.72+.56*g2;}}`:''}
      ${o.skin||o.jet||o.ship||o.bake?'':`if(L>.5&&L<1.5){vec3 an=abs(normalize(vON));vec2 q=an.y>.6?vO.xz:an.x>an.z?vO.zy:vO.xy;float px=max(length(dFdx(vO)),length(dFdy(vO)));float wv=(1.-smoothstep(.0003,.0011,px));vec2 s_=sin((q.xy+q.yx*vec2(1.,-1.))*2300.);diffuseColor.rgb*=1.+wv*.20*s_.x*s_.y;gg.xy+=s_*wv*.05;}`}
      ${o.deck?`{vec2 q=vO.xz;float px=max(length(dFdx(vO)),length(dFdy(vO)));vec2 g=q/3.05,c=(fract(g)-.5)*3.05;float d=length(c),vv=1.-smoothstep(.03,.16,px);float cup=1.-smoothstep(.105,.105+px*1.4,d),rim=(1.-smoothstep(.012,.012+px*1.3,abs(d-.12)));float bar=1.-smoothstep(.012,.012+px,min(abs(c.x),abs(c.y)));diffuseColor.rgb*=1.-cup*.72*vv;diffuseColor.rgb+=cup*bar*vv*.10+rim*vv*.045;
        vec2 p=vec2(q.x/2.44,q.y/9.6+floor(q.x/2.44)*.37),f=fract(p),e=min(f,1.-f)*vec2(2.44,9.6);float ln=(1.-smoothstep(.010,.010+px*1.2,min(e.x,e.y)))*(1.-smoothstep(.04,.2,px));diffuseColor.rgb*=1.-ln*.40;float hh=fract(sin(dot(floor(p),vec2(41.3,289.1)))*4375.5);diffuseColor.rgb*=.93+.14*hh;
        float sk=texture(uA,vec3(q.x*.9,q.y*.018,4.)).r,s2=texture(uA,vec3(q.x*.33,q.y*.011,7.)).r;float lane=exp(-pow((abs(q.x-.1)-1.55)/.55,2.))+.8*exp(-pow(q.x/.32,2.));diffuseColor.rgb*=1.-lane*smoothstep(.42,.72,sk*.6+s2*.4)*.62;
        float oil=texture(uA,vec3(q*.045,6.)).r*texture(uA,vec3(q*.21,4.)).r;diffuseColor.rgb*=1.-smoothstep(.30,.46,oil)*.38;float rs=texture(uA,vec3(q*.13+.4,4.)).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.075,.04),smoothstep(.70,.86,rs)*.35);gRg=-lane*.10-cup*.2;}`:''}
      if(vMR.w>.5)diffuseColor.rgb*=uTint;diffuseColor.rgb*=uTintAll;
      float am=al*2.;if(L>3.5&&L<4.5&&al<.36){float r=smoothstep(.36,.22,al);diffuseColor.rgb=mix(diffuseColor.rgb*am,vec3(.10,.045,.02),r*.8);}else diffuseColor.rgb*=mix(1.,am,L>4.5&&L<5.5?1.25:1.);
      gWet=L>5.5&&L<6.5?smoothstep(.52,.40,al):0.;gN=gg;`)
     .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(vMR.x*(1.+(.5-al)*(L>6.5&&L<7.5?1.4:.8))-gWet*.30+gRg,.05,1.);`)
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.y;')
     .replace('#include <normal_fragment_maps>',`{float k=L<.5?.8:L<1.5?1.1:L<2.5?.9:L<3.5?1.6:L<5.5?1.5:L<6.5?1.:1.1;vec3 u=(vX*gN.x+vY*gN.y+vZ*gN.z)*k;u-=normal*dot(u,normal);normal=normalize(normal+u*faceDirection);}`)
     .replace('#include <emissivemap_fragment>','if(em){totalEmissiveRadiance+=vCol.rgb*7.*uEmit;diffuseColor.rgb=vec3(0.);}')
     .replace('#include <aomap_fragment>',`{float ao=vCol.a;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.35);}
      ${o.bake?`{vec3 b=${o.bake==='tex'?'3.*mix(pow(texture2D(lmA,vLM).rgb,vec3(2.)),pow(texture2D(lmB,vLM).rgb,vec3(2.)),lmMix)':'vB'};
        vec3 wv=(viewMatrix*vec4(uWeld,1.)).xyz+vViewPosition;float wd=dot(wv,wv);b+=uWeldC*max(dot(normal,normalize(wv)),0.)/(1.+wd);
        reflectedLight.directDiffuse=vec3(0.);reflectedLight.indirectDiffuse=b*material.diffuseColor;float lu=dot(b,vec3(.33));reflectedLight.indirectSpecular*=min(lu*2.2,1.);reflectedLight.directSpecular*=min(lu*2.5,1.);
        if(L>5.5&&L<6.5&&uRefOn>.5){vec2 su=gl_FragCoord.xy/uRes;vec3 vd=normalize(vViewPosition);float f=pow(1.-max(dot(vd,normal),0.),4.);vec3 rr=textureLod(tRef,su+gN.xz*.10,mix(3.2,.6,gWet)).rgb;reflectedLight.indirectSpecular+=rr*mix(.06,.75,f)*mix(.35,1.,gWet);}}`:''}`);
    s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<4e3))gl_FragColor=vec4(0.,0.,0.,1.);');};
  m.customProgramCacheKey=()=>'u'+[o.bake,!!o.deck,!!o.bend,!!o.jet,!!o.ship,!!o.skin,o.clip||'',!!o.map].join();return m;
}

/* ── 人物 ── */
let eyeT=null;function eyeTex(){if(eyeT)return eyeT;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#d9d3cc';x.fillRect(0,0,256,256);let g=x.createRadialGradient(128,128,60,128,128,128);g.addColorStop(0,'rgba(200,150,140,0)');g.addColorStop(1,'rgba(170,95,85,.75)');x.fillStyle=g;x.fillRect(0,0,256,256);
  g=x.createRadialGradient(128,128,14,128,128,56);g.addColorStop(0,'#050403');g.addColorStop(.30,'#080504');g.addColorStop(.36,'#4a2d18');g.addColorStop(.72,'#6a4426');g.addColorStop(.92,'#1c120c');g.addColorStop(1,'rgba(40,30,28,0)');x.fillStyle=g;x.beginPath();x.arc(128,128,56,0,7);x.fill();x.strokeStyle='rgba(190,140,90,.22)';for(let i=0;i<70;i++){const a=i/70*6.283;x.beginPath();x.moveTo(128+Math.cos(a)*20,128+Math.sin(a)*20);x.lineTo(128+Math.cos(a)*42,128+Math.sin(a)*42);x.stroke();}
  eyeT=new THREE.CanvasTexture(c);eyeT.colorSpace=THREE.SRGBColorSpace;return eyeT;}
let patM=null;function patTex(){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),st=(a,b,w,h,cl)=>{x.strokeStyle=cl;x.lineWidth=7;x.setLineDash([11,7]);x.strokeRect(a,b,w,h);x.setLineDash([]);};x.fillStyle='#e9e7df';x.fillRect(6,70,500,360);x.fillStyle='#b31f2b';x.beginPath();x.arc(256,250,106,0,7);x.fill();st(20,84,472,332,'#8f8c80');for(let i=0;i<360;i+=5){x.fillStyle='rgba(0,0,0,.05)';x.fillRect(6,70+i,500,2);}
 x.save();x.translate(768,256);x.fillStyle='#1c2a3c';x.beginPath();x.arc(0,0,246,0,7);x.fill();x.strokeStyle='#c9a03a';x.lineWidth=16;x.setLineDash([13,6]);x.beginPath();x.arc(0,0,234,0,7);x.stroke();x.setLineDash([]);x.lineWidth=5;x.beginPath();x.arc(0,0,176,0,7);x.stroke();x.fillStyle='#3f7fb0';x.beginPath();x.arc(0,0,172,0,7);x.fill();x.fillStyle='#e9e7df';x.beginPath();x.moveTo(-150,-14);x.quadraticCurveTo(-60,-96,0,10);x.quadraticCurveTo(66,-96,152,-46);x.quadraticCurveTo(66,-36,14,82);x.quadraticCurveTo(-46,-20,-150,-14);x.fill();x.strokeStyle='#e9e7df';x.lineWidth=9;for(let k=0;k<3;k++){x.beginPath();for(let i=-130;i<=130;i+=8)x.lineTo(i,100+k*22+Math.sin(i*.06+k)*7);x.stroke();}x.fillStyle='#e2bf5a';x.font='800 40px Arial';x.textAlign='center';for(let i=0;i<9;i++){x.save();x.rotate((i-4)*.23);x.fillText('AMAGI 807'[i],0,-192);x.restore();}x.restore();
 x.save();x.translate(256,768);x.fillStyle='#c9a03a';x.strokeStyle='#5a4312';x.lineWidth=6;for(const s of[-1,1]){for(let k=0;k<5;k++){x.beginPath();x.moveTo(s*44,-34+k*17);x.quadraticCurveTo(s*(150-k*6),-92+k*30,s*(236-k*34),-40+k*30);x.quadraticCurveTo(s*(140-k*8),-28+k*24,s*44,-12+k*17);x.fill();x.stroke();}}x.beginPath();x.arc(0,0,62,0,7);x.fill();x.stroke();x.fillStyle='#b31f2b';x.beginPath();x.arc(0,0,34,0,7);x.fill();x.strokeStyle='#f3dc93';x.lineWidth=5;x.stroke();x.restore();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const B_Y=[[1.6336,0.1507],[1.6156,0.1470]];const outfitM={},skinM={};let eyeMat,teethMat,lashMat;
const Q=(x=0,y=0,z=0,o='XYZ')=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o));
let clips=null;function clip(n){if(!clips){clips={};const c=A.clips.clips;for(const k in c)clips[k]={n:c[k].n,q:i16(c[k].q),p:i16(c[k].p),v:c[k].v};}return clips[n];}
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),qI=new THREE.Quaternion(),_m=new THREE.Matrix4();
const frm=(f,p)=>{f.normalize();p.addScaledVector(f,-p.dot(f)).normalize();return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(f,p,V3().crossVectors(f,p)));};
// 手の形：親指3・人差し指〜小指 各3（曲げ）、最後は指の開き
const HANDS={relax:[.10,.18,.16,.26,.34,.20,.36,.44,.26,.44,.52,.30,.52,.56,.32,.03],half:[.25,.35,.30,.60,.75,.45,.66,.82,.48,.72,.86,.50,.78,.86,.50,.02],fist:[.45,.70,.55,1.25,1.45,.90,1.30,1.48,.92,1.32,1.48,.92,1.34,1.44,.90,0],flat:[.02,.05,.03,.04,.06,.04,.04,.06,.04,.05,.07,.04,.07,.08,.05,.02],open:[-.05,.08,.06,.10,.20,.12,.16,.26,.15,.22,.32,.18,.26,.34,.20,.09],point:[.45,.60,.45,.04,.08,.05,1.15,1.35,.80,1.22,1.38,.85,1.25,1.35,.82,0],hip:[.0,.12,.10,.30,.42,.22,.36,.46,.24,.42,.50,.26,.46,.50,.28,.05],rest:[.06,.14,.12,.20,.26,.14,.24,.30,.16,.28,.34,.18,.32,.36,.20,.06],clasp:[.30,.35,.20,.62,.80,.42,.66,.82,.44,.70,.84,.46,.74,.82,.46,.0]};
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),v3=new THREE.Vector3();
export class Actor{
  constructor(kind,tint=0xffffff){const D=A[kind];this.kind=kind;this.root=new THREE.Group();this.names=D.names;this.b={};const hd=D.hd;this.hd=hd;
    const bones=D.names.map((n,i)=>{const b=new THREE.Bone();b.name=n;const p=D.par[i];b.position.set(...(p<0?hd[i]:hd[i].map((v,k)=>v-hd[p][k])));this.b[n]=b;return b;});D.names.forEach((n,i)=>{const p=D.par[i];(p<0?this.root:bones[p]).add(bones[i]);});this.bones=bones;this.D=D;this.n0=D.n0||D.names.length;this.ix={};D.names.forEach((n,i)=>this.ix[n]=i);this.fc={Left:null,Right:null};this.fing={};
    this.root.updateMatrixWorld(true);const sk=new THREE.Skeleton(bones);this.morph=[];this.eyes=[];
    const key=kind+tint;outfitM[key]||=uber({tint});
    eyeMat||=new THREE.MeshStandardMaterial({map:eyeTex(),roughness:.07,metalness:0,envMapIntensity:1.6});teethMat||=new THREE.MeshStandardMaterial({color:0x5e5548,roughness:.45,envMapIntensity:.4});lashMat||=new THREE.MeshStandardMaterial({color:0x1b120d,roughness:.9,side:THREE.DoubleSide,transparent:true,opacity:.55});
    for(const p of D.parts){const g=geom(p);
      if(p.mat==='eye'){if(!g.userData.c){g.translate(-p.pivot[0],-p.pivot[1],-p.pivot[2]);g.userData.c=1;}const h=D.names.indexOf('Head'),m=new THREE.Mesh(g,eyeMat);m.position.set(...p.pivot.map((v,k)=>v-hd[h][k]));this.b.Head.add(m);this.eyes.push(m);continue;}
      const mt=p.mat==='outfit'?outfitM[key]:p.mat==='skin'?(skinM[kind]||=uber({skin:true,map:A.skin[kind],env:.8})):p.mat==='lash'?lashMat:teethMat;
      const m=new THREE.SkinnedMesh(g,mt);m.bind(sk,new THREE.Matrix4());m.castShadow=p.mat==='outfit'||p.mat==='skin';m.receiveShadow=true;m.frustumCulled=false;this.root.add(m);if(g.userData.mk)this.morph.push(m);}
    if(kind==='nagi'||kind==='row')this.patches(kind);
    this.t=Math.random()*9;this.cur=null;this.prev=null;this.fade=1;this.face={blink:0,open:0,smile:0,brow:0,frown:0,wide:0,purse:0};this.look=null;this.ly=this.lp=0;this.talk=0;this.nb=2;this.pose=null;this.poseW=0;this.spd=1;this.play('idle');}
  patches(kind){const of=this.D.parts.findIndex(p=>p.mat==='outfit'),src=new THREE.Mesh(geom(this.D.parts[of]),new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),rc=new THREE.Raycaster(),hd=this.D.hd,ix=this.ix;
    const put=(bone,c,n,up,w,h,cell)=>{const N=8,ps=[],uv=[],id=[];n=V3(...n).normalize();const r=V3().crossVectors(V3(...up),n).normalize(),u=V3().crossVectors(n,r);let ok=0;for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const a=(i/N-.5)*w,b=(j/N-.5)*h,o=V3(...c).addScaledVector(r,a).addScaledVector(u,b).addScaledVector(n,.25);rc.set(o,n.clone().negate());rc.far=.4;const q=rc.intersectObject(src)[0];const p=q?q.point:V3(...c).addScaledVector(r,a).addScaledVector(u,b).addScaledVector(n,.05);if(q)ok++;p.addScaledVector(n,.0022);ps.push(p.x-hd[ix[bone]][0],p.y-hd[ix[bone]][1],p.z-hd[ix[bone]][2]);uv.push((cell%2+.02+i/N*.96)/2,(1-(cell>>1)+.02+j/N*.96)/2);if(i<N&&j<N){const k=j*(N+1)+i;id.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1);}}
      if(ok<40)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);g.computeVertexNormals();const m=new THREE.Mesh(g,patM||=new THREE.MeshStandardMaterial({map:patTex(),transparent:true,roughness:.9,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,envMapIntensity:.5}));m.receiveShadow=true;this.b[bone].add(m);};
    const mid=(S,k)=>hd[ix[S+'Arm']].map((v,i)=>v*(1-k)+hd[ix[S+'ForeArm']][i]*k);put('LeftArm',mid('Left',.42),[.72,.62,.18],[-.6,.75,0],.082,.058,0);put('RightArm',mid('Right',.42),[-.72,.62,.18],[.6,.75,0],.080,.080,1);
    const hy=kind==='nagi'?B_Y[0]:B_Y[1];put('Head',[0,hy[0],hy[1]],[0,.25,1],[0,1,0],.060,.040,2);}
  play(n,f=.35){if(this.cur&&this.cur.n===n)return this;this.prev=this.cur;this.cur={n,t:Math.random()*2,c:clip(n)};this.fade=this.prev?0:1;this.fr=1/f;return this;}
  // 指：一本ずつ、わずかに揺らぎながら目標の形へ
  fingers(dt){const fx=this.D.fx;if(!fx)return;const k=1-Math.exp(-dt*7),T=this.t;['Left','Right'].forEach((S,s)=>{const H=typeof this.fing[S]==='string'?HANDS[this.fing[S]]:this.fing[S],c=this.fc[S]||(this.fc[S]=H.slice()),p0=this.D.hand[S][1],sg=s?1:-1;
    for(let i=0;i<16;i++)c[i]+=(H[i]-c[i])*k;const o=s*15;
    for(let f=0;f<5;f++)for(let j=0;j<3;j++){const i=o+f*3+j,a=c[f*3+j]+(j<2?.045:.02)*Math.sin(T*(.55+f*.13)+f*1.7+s*2.1)+(j===0?.03*Math.sin(T*1.9+f*.9+s):0);qa.setFromAxisAngle(v3.set(...fx[i]),a);if(j===0&&f){qb.setFromAxisAngle(v3.set(...p0),c[15]*(f-2.5)*-sg);qb.multiply(qa);this.bones[this.n0+i].quaternion.copy(qb);}else this.bones[this.n0+i].quaternion.copy(qa);}});}
  // 腕：手首の置き場所から肩と肘を逆算（root 座標、t=手首 e=肘の向き f=指先の向き p=掌の向き）
  arm(S,t,e,f,p,w=1){if(w<.004)return;const b=this.b;{let q=new THREE.Quaternion(),o=V3(),i=this.ix[this.ab||'Spine1'];const zb=this.D.hd[i][2]*.6;const ch=[];while(i>=0){ch.unshift(i);i=this.D.par[i];}for(const i of ch){const B=this.bones[i];o.add(B.position.clone().applyQuaternion(q));q.multiply(B.quaternion);}const z=V3(0,0,1).applyQuaternion(q),y=Math.atan2(z.x,z.z),c=Math.cos(y),s=Math.sin(y),R=(v,k)=>[v[0]*c+v[2]*s+(k?o.x:0),v[1],-v[0]*s+v[2]*c+(k?o.z-zb:0)];t=R(t,1);e=R(e);f=R(f);p=R(p);}const hd=this.D.hd,ix=this.ix,h=n=>V3(...hd[ix[n]]);let q=new THREE.Quaternion(),o=V3();{const ch=[];let i=ix[S+'Shoulder'];while(i>=0){ch.unshift(i);i=this.D.par[i];}for(const i of ch){const B=this.bones[i];o.add(B.position.clone().applyQuaternion(q));q.multiply(B.quaternion);}}
    const A0=h(S+'Arm'),E0=h(S+'ForeArm'),H0=h(S+'Hand'),s=o.add(A0.clone().sub(h(S+'Shoulder')).applyQuaternion(q)),l1=E0.distanceTo(A0),l2=H0.distanceTo(E0),T=V3(...t),d=T.clone().sub(s);let L=Math.min(d.length(),(l1+l2)*.985);L=Math.max(L,Math.abs(l1-l2)+.03);d.normalize();const a=(l1*l1-l2*l2+L*L)/(2*L),hh=Math.sqrt(Math.max(0,l1*l1-a*a)),pr=V3(...e);pr.addScaledVector(d,-pr.dot(d)).normalize();
    const E=s.clone().addScaledVector(d,a).addScaledVector(pr,hh),W=s.clone().addScaledVector(d,L),rb=E0.clone().sub(A0.clone().add(H0).multiplyScalar(.5));
    const Ru=frm(E.clone().sub(s),pr.clone()).multiply(frm(E0.clone().sub(A0),rb.clone()).invert()),Rf=frm(W.sub(E),pr.clone()).multiply(frm(H0.clone().sub(E0),rb.clone()).invert());
    const hn=this.D.hand[S],Rh=frm(V3(...f),V3(...p)).multiply(frm(V3(...hn[0]),V3(...hn[1])).invert()),rel=Rf.clone().invert().multiply(Rh),ax=H0.clone().sub(E0).normalize(),dt=rel.x*ax.x+rel.y*ax.y+rel.z*ax.z,tw=new THREE.Quaternion(ax.x*dt,ax.y*dt,ax.z*dt,rel.w).normalize();if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);tw.slerp(qI,.45);Rf.multiply(tw);
    b[S+'Arm'].quaternion.slerp(q.invert().multiply(Ru),w);b[S+'ForeArm'].quaternion.slerp(Ru.clone().invert().multiply(Rf),w);b[S+'Hand'].quaternion.slerp(Rf.invert().multiply(Rh),w);}
  sample(s,w){const c=s.c,N=this.n0,f=((s.t*30)%c.n+c.n)%c.n,i=f|0,j=(i+1)%c.n,a=f-i,q=c.q;
    for(let b=0;b<N;b++){const o=(i*N+b)*4,r=(j*N+b)*4;qa.set(q[o],q[o+1],q[o+2],q[o+3]).normalize();qb.set(q[r],q[r+1],q[r+2],q[r+3]).normalize();qa.slerp(qb,a);const B=this.bones[b];if(w>=1)B.quaternion.copy(qa);else B.quaternion.slerp(qa,w);}
    const p=c.p;v3.set(0,1,2).set(...[0,1,2].map(k=>(p[i*3+k]*(1-a)+p[j*3+k]*a)/8000));const h=this.hd[0];v3.x+=h[0];v3.y+=h[1];v3.z+=h[2];if(w>=1)this.bones[0].position.copy(v3);else this.bones[0].position.lerp(v3,w);}
  update(dt,far){this.t+=dt;const s=this.cur;s.t+=dt*this.spd;if(this.prev){this.prev.t+=dt*this.spd;this.fade=Math.min(1,this.fade+dt*this.fr);this.sample(this.prev,1);this.sample(s,this.fade*this.fade*(3-2*this.fade));if(this.fade>=1)this.prev=null;}else this.sample(s,1);
    for(const S of['Left','Right'])this.b[S+'Hand'].quaternion.slerp(qI,.78);
    const an=this.cur.n;this.fing.Left=this.fing.Right=an==='work'||an==='bend'?'half':an==='squat'?'half':an==='akimbo'?'hip':'relax';
    if(this.pose)this.pose(this.b,this,Q);else if(an==='akimbo')poses.akimbo(this.b,this,Q);
    this.fingers(dt);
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
const ease=(a,k,to,r=.05)=>a[k]=(a[k]||0)+(to-(a[k]||0))*r;
export const poses={
  sit(b,a,Q){const t=a.t,s=a.sd||(a.sd=Math.random()*9),r=Math.sin(t*.9+s)*.012,v=Math.floor(s*3.7)%3;b.Hips.position.set(0,.585,.0);b.Hips.quaternion.copy(Q(-.10,0,0));b.LowerBack.quaternion.copy(Q(.02+r,0,0));b.Spine.quaternion.copy(Q(.04+r+(v===1?.08:0),0,0));b.Spine1.quaternion.copy(Q(.03,Math.sin(t*.4+s)*.03,0));b.Neck.quaternion.copy(Q(0,0,0));b.Neck1.quaternion.copy(Q(0,0,0));b.Head.quaternion.copy(Q(Math.sin(t*.5+s)*.03+.02,Math.sin(t*.31+s*2)*.09,0));
    for(const[S,g]of[['Left',1],['Right',-1]]){b[S+'UpLeg'].quaternion.copy(Q(-1.42,g*.10,0));b[S+'Leg'].quaternion.copy(Q(1.40,0,0));b[S+'Foot'].quaternion.copy(Q(.08,0,0));b[S+'ToeBase'].quaternion.identity();b[S+'Shoulder'].quaternion.identity();const u=Math.sin(t*.37+s+g)*.006;
      if(v===1){a.arm(S,[g*.062,.735+u+(g>0?.018:0),.33],[g,-.35,-.35],[-g*.62,-.12,.75],[-g*.45,-.75,-.25]);a.fing[S]='clasp';}
      else{a.arm(S,[g*(.150+(v===2&&g<0?.02:0)),.742+u,.27+(g>0?.02:0)],[g*.8,-.15,-.75],[-g*.22,-.12,1],[-g*.10,-1,-.05]);a.fing[S]='rest';}}},
  // 誘導：両腕を肩の高さに開き、前腕で手前へ招く
  signal(b,a,Q){const t=a.t,w=.5-.5*Math.cos(t*2.7),q=w*w*(3-2*w);for(const[S,g]of[['Left',1],['Right',-1]]){b[S+'Shoulder'].quaternion.slerp(Q(0,0,g*.10),.9);a.arm(S,[g*(.43-.08*q),1.50+.06*Math.sin(Math.PI*q),.20-.07*q],[g*.9,-.62,.15],[g*(.12-.34*q),1,.30-.55*q],[g*-.10,.28-.45*q,-1]);a.fing[S]='flat';}},
  gesture(b,a,Q){const t=a.t,w=ease(a,'gw',a.talk?1:0,.045);if(w<.01)return;const s=Math.sin(t*1.7)*.6+Math.sin(t*2.9+1)*.4,c=Math.sin(t*1.25+2),bt=Math.max(0,Math.sin(t*3.4));a.arm('Right',[-.185-.05*c,1.045+.045*s+.02*bt,.285+.035*c],[-.75,-.75,-.45],[.42+.12*s,.12+.14*s-.10*bt,1],[.72,.52+.18*c,-.1],w*.94);
    const l=ease(a,'gl',Math.sin(t*.43+(a.sd||0))>.1?1:0,.03)*w;a.arm('Left',[.175+.035*s,1.015+.035*c,.265+.03*s],[.75,-.8,-.4],[-.40-.10*c,.10+.10*c,1],[-.74,.46,-.1],l*.92);a.fing.Right=w>.35?'open':'relax';a.fing.Left=l>.35?'open':'relax';},
  point(b,a,Q){const w=ease(a,'pw',1,.05),t=a.t,u=Math.sin(t*1.3)*.012;a.arm('Right',[-.47,1.36+u,.20],[-.35,-.9,-.35],[-1,.10+u*2,.34],[.05,-1,-.1],w*.97);a.fing.Right='point';},
  akimbo(b,a,Q){a.ab='Hips';const w=a.fade,t=a.t,u=Math.sin(t*.8)*.004;for(const[S,g]of[['Left',1],['Right',-1]]){a.arm(S,[g*.212,1.012+u,-.012],[g*1,.05,-.62],[-g*.10,-.46,.88],[-g*1,-.10,-.10],w*.97);a.fing[S]='hip';}a.ab=null;},
};
