import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {A,KU,loadAll,geom,uber,Actor} from './kit.js';
import {makeIntro} from './intro.js';
await loadAll(p=>{const b=document.getElementById('load');b.firstElementChild.style.width=(p*100).toFixed(1)+'%';});

/* ───────── 小道具 ───────── */
const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), C=h=>new THREE.Color(h);
const {sin,cos,PI,min,max,abs,random,sqrt,exp,floor}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+random()*(b-a), pick=a=>a[floor(random()*a.length)];
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const UP=V(0,1,0);
const opt={inv:false,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,vol:.7};
try{Object.assign(opt,JSON.parse(localStorage.getItem('kyukoka')||'{}'));}catch{}
$('oinv').checked=opt.inv;$('ocalm').checked=opt.calm;$('ovol').value=opt.vol*100;
const saveOpt=()=>{opt.inv=$('oinv').checked;opt.calm=$('ocalm').checked;opt.vol=$('ovol').value/100;Snd.vol();try{localStorage.setItem('kyukoka',JSON.stringify(opt));}catch{}};
for(const i of['oinv','ocalm','ovol'])$(i).addEventListener('input',saveOpt);

/* ───────── 描画の土台 ───────── */
const renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});
renderer.autoClear=false;renderer.info.autoReset=false;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const world=new THREE.Scene(), cock=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(62,1,1,42000), ccam=new THREE.PerspectiveCamera(62,1,.05,20), scam=new THREE.PerspectiveCamera(15,1,2,42000);
world.fog=new THREE.FogExp2(0x8899bb,.00016);

// 継ぎ目のないノイズ (rg=傾き, b=高さ, a=別の高さ)
function noiseTex(N=256){
  const mk=(seed,oct)=>{const o=new Float32Array(N*N);let amp=1;
    for(let k=0,f=4;k<oct;k++,f*=2,amp*=.52){const g=new Float32Array(f*f);for(let i=0;i<f*f;i++){const s=sin((i+1)*(12.9898+k)+seed)*43758.5453;g[i]=s-floor(s);}
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*f,v=y/N*f,i=u|0,j=v|0,a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),i1=(i+1)%f,j1=(j+1)%f;
        o[y*N+x]+=amp*lerp(lerp(g[j*f+i],g[j*f+i1],s),lerp(g[j1*f+i],g[j1*f+i1],s),t);}}
    let lo=9,hi=-9;for(const v of o){lo=min(lo,v);hi=max(hi,v);}return o.map(v=>(v-lo)/(hi-lo));};
  const h=mk(1.3,6),h2=mk(7.7,6),d=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,gx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],gy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];
    d[i*4]=clamp(128+gx*900,0,255);d[i*4+1]=clamp(128+gy*900,0,255);d[i*4+2]=h[i]*255;d[i*4+3]=h2[i]*255;}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;t.raw={h,h2,N};return t;
}
const NT=noiseTex();
const SUN=V(-.42,.5,-.62).normalize();
const U={uT:{value:0},uN:{value:NT},uSun:{value:SUN},uSunC:{value:C(0)},uZen:{value:C(0)},uHor:{value:C(0)},uLit:{value:C(0)},uShade:{value:C(0)},uSea:{value:C(0)},uFogD:{value:.00016},uStorm:{value:0},uDawn:{value:0},uNear:{value:0}};
const moods=[
 {zen:[.09,.2,.5],hor:[.5,.6,.82],sun:[3.4,2.9,2.3],lit:[1.08,1.05,1.06],shade:[.34,.42,.62],sea:[.018,.055,.1],fog:.00015,hemi:1.5},
 {zen:[.05,.1,.13],hor:[.2,.29,.32],sun:[1.1,1.15,1.05],lit:[.42,.5,.52],shade:[.07,.105,.125],sea:[.008,.035,.042],fog:.00023,hemi:.75}];
const hemi=new THREE.HemisphereLight(0xd6dcea,0x5a5c60,1.45), sun=new THREE.DirectionalLight(0xffffff,3);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-150,right:150,top:90,bottom:-90,near:10,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.15;
world.add(hemi,sun,sun.target);
const csun=new THREE.DirectionalLight(0xffffff,3), chemi=new THREE.HemisphereLight(0xbfd0ff,0x2a2a30,1), flash=new THREE.PointLight(0xffa040,0,3,1.6);
csun.castShadow=true;csun.shadow.mapSize.set(1024,1024);Object.assign(csun.shadow.camera,{left:-1.3,right:1.3,top:1.3,bottom:-1.3,near:.1,far:8});csun.shadow.bias=-.002;csun.shadow.normalBias=.01;
flash.position.set(0,-.05,-1.5);cock.add(csun,csun.target,chemi,flash);
let mood=0,moodT=0,pal=null;
const dawn={zen:[.035,.06,.13],hor:[.30,.235,.24],sun:[2.6,1.35,.62],lit:[.62,.46,.42],shade:[.075,.085,.13],sea:[.008,.02,.034],fog:.00034,hemi:.85};
const SUN_DAY=SUN.clone(),SUN_DAWN=V(.62,.115,.55).normalize();
function setPal(n){const d=n==='dawn';pal=d?dawn:null;SUN.copy(d?SUN_DAWN:SUN_DAY);if(!d){mood=moodT=0;}applyMood();if(envs[n])world.environment=cock.environment=envs[n];else envMap(n);}
const envs={};
function applyMood(){const a=pal||moods[0],b=pal||moods[1],m=(k,o)=>o.setRGB(lerp(a[k][0],b[k][0],mood),lerp(a[k][1],b[k][1],mood),lerp(a[k][2],b[k][2],mood));
  m('zen',U.uZen.value);m('hor',U.uHor.value);m('sun',U.uSunC.value);m('lit',U.uLit.value);m('shade',U.uShade.value);m('sea',U.uSea.value);
  U.uDawn.value=pal?1:0;U.uFogD.value=lerp(a.fog,b.fog,mood);U.uStorm.value=mood;hemi.intensity=lerp(a.hemi,b.hemi,mood);chemi.intensity=hemi.intensity*.55;
  world.fog.color.copy(U.uHor.value);world.fog.density=U.uFogD.value;sun.color.copy(U.uSunC.value);sun.intensity=1.25;csun.color.copy(U.uSunC.value);csun.intensity=1.2;}

const SKYF=`uniform float uT,uStorm,uDawn;uniform sampler2D uN;uniform vec3 uSun,uSunC,uZen,uHor,uLit,uShade;varying vec3 vD;
void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(h,.55));float s=max(dot(d,uSun),0.);
 c+=uSunC*(pow(s,6.)*.07+pow(s,60.)*.22)*(1.-uStorm*.7);
 vec2 p=d.xz/(h+.16);vec2 w=vec2(uT*.0012,0.);
 float n=texture2D(uN,p*.11+w).b*.62+texture2D(uN,p*.34-w*2.).a*.28+texture2D(uN,p*1.1+w).b*.1;
 float n2=texture2D(uN,(p+uSun.xz*.35)*.11+w).b*.62+texture2D(uN,(p+uSun.xz*.35)*.34-w*2.).a*.38;
 float th=mix(.47,.24,uStorm)-uDawn*.12;float a=smoothstep(th,th+.3,n)*smoothstep(.0,.16,d.y);
 float l=clamp(.62+(n-n2)*2.6,0.,1.);
 c=mix(c,mix(uShade,uLit,l)+uSunC*pow(s,10.)*.12,a*.92);
 c+=uSunC*smoothstep(.9994,.9998,s)*9.*(1.-a)*(1.-uStorm);
 gl_FragColor=vec4(c,1.);}`;
const skyMat=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,depthTest:false,vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,fragmentShader:SKYF});
const sky=new THREE.Mesh(new THREE.SphereGeometry(100,32,20),skyMat);sky.frustumCulled=false;sky.renderOrder=-10;world.add(sky);

let SEAF;const seaMat=new THREE.ShaderMaterial({uniforms:U,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:8,
 vertexShader:`varying vec3 vW;varying vec4 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=vec4(0.,1.,0.,0.);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:SEAF=`uniform float uT,uFogD,uStorm;uniform sampler2D uN;uniform vec3 uSun,uSunC,uZen,uHor,uLit,uShade,uSea;varying vec3 vW;varying vec4 vN;
void main(){vec3 v=cameraPosition-vW;float r=length(v);v/=r;vec2 p=vW.xz;
 vec2 p1=mat2(.8,.6,-.6,.8)*p,p2=mat2(.28,.96,-.96,.28)*p,p3=mat2(.96,-.28,.28,.96)*p;
 vec4 c=texture2D(uN,p3/1470.+vec2(uT*.0014,0.)),h=texture2D(uN,p1/6100.);
 vec2 wp=(c.rg-.5)*26.;
 vec4 a=texture2D(uN,(p1+wp)/83.+vec2(uT*.015,uT*.01)),b=texture2D(uN,(p2+wp*2.)/311.+vec2(-uT*.005,uT*.006)),e=texture2D(uN,p3/19.-vec2(uT*.045,uT*.03));
 float far=exp(-r/2600.),fa=exp(-r/750.);
 vec2 g=(a.rg-.5)*.55*fa+(b.rg-.5)*.55*exp(-r/2400.)+(c.rg-.5)*.7*(.4+h.b)+(e.rg-.5)*.4*exp(-r/220.);
 vec3 n=normalize(vec3(-g.x,1.,-g.y)+vec3(vN.x,0.,vN.z));
 float f=.02+.98*pow(1.-max(dot(n,v),0.),5.);f=min(f,.75);
 vec3 rd=reflect(-v,n);vec3 sk=mix(uHor,uZen,pow(max(rd.y,0.),.6));sk=mix(sk,mix(uShade,uLit,.55),.35);
 float big=c.b*.45+h.a*.55;
 vec3 col=uSea*(1.+mix(.5,a.b,fa)*.9)*(.6+big*.9);col=mix(col,sk,f);
 vec3 hv=normalize(v+uSun);float sp=pow(max(dot(n,hv),0.),mix(90.,420.,far));col+=uSunC*sp*mix(1.2,2.6,far)*(1.-uStorm*.6);
 float fo=smoothstep(.8-uStorm*.08,.98,a.b*.5+b.b*.42+(c.a-.5)*.55+(h.b-.5)*.3)*exp(-r/1500.);fo=max(fo,smoothstep(.55,1.15,vN.w)*smoothstep(.35,.75,a.b*.6+e.b*.5));col=mix(col,uLit*.75,fo*.55);
 float k=exp(-pow(r*uFogD,2.));col=mix(uHor,col,k);gl_FragColor=vec4(col,1.);}`});
const WAVE=`uniform float uNear;const vec4 WV[6]=vec4[6](vec4(.92,.39,38.,.62),vec4(.6,-.8,23.,.36),vec4(-.2,.98,14.,.22),vec4(.98,-.2,8.3,.13),vec4(.35,.94,5.1,.075),vec4(-.8,.6,3.2,.04));
vec3 wave(vec2 p,out vec3 n){vec3 d=vec3(0.);vec2 g=vec2(0.);float c=0.;for(int i=0;i<6;i++){vec4 w=WV[i];float k=6.2832/w.z,f=k*dot(w.xy,p)-sqrt(9.8*k)*uT*.8;float s=sin(f),q=cos(f);d.xz+=-w.xy*w.w*.8*s;d.y+=w.w*q;g+=-w.xy*k*w.w*s;}n=normalize(vec3(-g.x,1.,-g.y));return d;}`;
const sea=new THREE.Mesh(new THREE.CircleGeometry(36000,64).rotateX(-PI/2),seaMat);sea.frustumCulled=false;sea.renderOrder=-5;world.add(sea);
const seaN=new THREE.Mesh(new THREE.PlaneGeometry(2,2,210,210).rotateX(-PI/2),new THREE.ShaderMaterial({uniforms:U,vertexShader:`uniform float uT;${WAVE}varying vec3 vW;varying vec4 vN;void main(){vec3 p=position;p.xz=sign(p.xz)*pow(abs(p.xz),vec2(1.75))*330.;vec4 w=modelMatrix*vec4(p,1.);vec3 n;float r=length(p.xz),k=smoothstep(330.,140.,r);vec3 d=wave(w.xz,n)*k;w.xyz+=d;w.y+=.05-smoothstep(200.,330.,r)*.6;vW=w.xyz;vN=vec4(n*k,d.y);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:SEAF}));seaN.frustumCulled=false;seaN.renderOrder=-4;seaN.visible=false;world.add(seaN);

/* ───────── 雲・煙・炎 (一つの並べ替え済みスプライト群) ───────── */
function puffAtlas(){const S=128,c=document.createElement('canvas');c.width=c.height=S*2;const x=c.getContext('2d'),im=x.createImageData(S*2,S*2),{h,h2,N}=NT.raw;
  for(let q=0;q<4;q++)for(let j=0;j<S;j++)for(let i=0;i<S;i++){const u=(i+.5)/S*2-1,v=(j+.5)/S*2-1,ox=q*61,oy=q*97;
    const s=(X,Y)=>h[((Y+oy)%N)*N+(X+ox)%N],w=h2[((j+oy)%N)*N+(i+ox)%N];
    const r=sqrt(u*u+v*v)+(s(i,j)-.5)*.62+(w-.5)*.3;const a=smooth(1.,.12,0)*0+clamp((.86-r)/.72,0,1);const e=clamp((1-sqrt(u*u+v*v))/.16,0,1);
    const k=((q>>1)*S+j)*S*2+(q&1)*S+i;im.data[k*4]=im.data[k*4+1]=im.data[k*4+2]=clamp(s(i,j)*.7+w*.3,0,1)*255;im.data[k*4+3]=a*a*(3-2*a)*e*255;}
  x.putImageData(im,0,0);const t=new THREE.DataTexture(new Uint8Array(im.data.buffer),S*2,S*2);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
const MAXS=1900, sg=new THREE.InstancedBufferGeometry();
sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));sg.setIndex([0,1,2,0,2,3]);
const aP=new THREE.InstancedBufferAttribute(new Float32Array(MAXS*3),3),aD=new THREE.InstancedBufferAttribute(new Float32Array(MAXS*4),4),aC=new THREE.InstancedBufferAttribute(new Float32Array(MAXS*4),4);
for(const[k,a]of[['aP',aP],['aD',aD],['aC',aC]]){a.setUsage(THREE.DynamicDrawUsage);sg.setAttribute(k,a);}
const spr=new THREE.Mesh(sg,new THREE.ShaderMaterial({uniforms:{...U,uP:{value:puffAtlas()}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,
 vertexShader:`attribute vec3 aP;attribute vec4 aD,aC;varying vec2 vU;varying float vY,vA,vR;varying vec4 vC;varying vec3 vV;
void main(){vec4 m=viewMatrix*vec4(aP,1.);float c=cos(aD.y),s=sin(aD.y);vec2 q=mat2(c,s,-s,c)*position.xy;vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
 vY=dot(q,up.xy);m.xy+=q*aD.x;vR=length(m.xyz);vV=aP-cameraPosition;
 vU=(position.xy*.49+.5+vec2(mod(aD.z,2.),floor(aD.z/2.)))*.5;vA=aD.w;vC=aC;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform sampler2D uP;uniform vec3 uHor,uLit,uShade,uSunC,uSun;uniform float uFogD;varying vec2 vU;varying float vY,vA,vR;varying vec4 vC;varying vec3 vV;
void main(){vec4 t=texture2D(uP,vU);float a=t.a*vA;if(a<.004)discard;float L=smoothstep(-.75,.75,vY+(t.r-.5)*1.7);vec3 c;float add=vC.a;
 float k=exp(-pow(vR*uFogD,2.));
 if(vC.r<0.){c=mix(uShade,uLit,L);float s=max(dot(normalize(vV),uSun),0.);c+=uSunC*pow(s,8.)*(1.-t.a*.7)*.22;c=mix(uHor,c,mix(1.,k,.8));}
 else{c=vC.rgb*mix(mix(.4,1.15,L),1.,add);c=mix(uHor*(1.-add),c,k);}
 gl_FragColor=vec4(c*a,a*(1.-add));}`}));
spr.frustumCulled=false;spr.renderOrder=10;world.add(spr);
const clouds=[];let cloudA=1;const CB=8200;
for(let k=0;k<44;k++){const cx=rnd(0,CB),cz=rnd(0,CB),cy=rnd(760,1500),w=rnd(260,620),hi=rnd(70,240),n=floor(rnd(9,17));
  for(let i=0;i<n;i++){const a=rnd(0,6.3),r=sqrt(random());clouds.push({x:cx+cos(a)*r*w,y:cy+(1-r)*hi*rnd(.1,1.2),z:cz+sin(a)*r*w,s:rnd(120,300)*(1.15-r*.4),r:rnd(0,6.3),q:floor(rnd(0,4)),a:rnd(.45,.85)});}}
const parts=[];
function puff(p,o={}){if(parts.length>1000)parts.shift();const v=o.v||V();parts.push({x:p.x,y:p.y,z:p.z,vx:v.x,vy:v.y,vz:v.z,t:0,l:o.l||1,s0:o.s0??2,s1:o.s1??8,k:o.k||0,a:o.a??1,g:o.g||0,d:o.d??.8,r:rnd(0,6.3),w:rnd(-.5,.5),q:floor(rnd(0,4)),c:o.c||[.1,.1,.1]});}
const jit=(v,r)=>V(v.x+rnd(-r,r),v.y+rnd(-r,r),v.z+rnd(-r,r));
// k: 0=煙(色そのまま) 1=炎→煙 2=閃光 3=水しぶき
function boom(p,s=1,v0){const v=v0||V();
  puff(p,{k:2,l:.16,s0:s*5,s1:s*16,a:1});
  for(let i=0;i<8+s*3;i++)puff(jit(p,s*2.4),{k:1,v:jit(v,s*9),l:rnd(.5,1.1)*sqrt(s)*.8+.3,s0:s*2,s1:s*rnd(6,10),d:2.2});
  for(let i=0;i<5+s*2;i++)puff(jit(p,s*3),{k:0,v:jit(v,s*5).add(V(0,s*2,0)),l:rnd(1.8,3.4)*sqrt(s)*.8+.5,s0:s*3,s1:s*rnd(10,16),a:.75,d:1.4,c:[.05,.05,.055]});
  for(let i=0;i<10;i++)puff(p,{k:2,v:jit(v,s*26+14),l:rnd(.5,1.2),s0:s*.35+.2,s1:.05,g:22,d:.4});}
function splash(p,s=1){for(let i=0;i<22;i++)puff(jit(p,s*2),{k:3,v:V(rnd(-5,5)*s,rnd(14,52)*s,rnd(-5,5)*s),l:rnd(1.6,3),s0:s*2.5,s1:s*rnd(9,15),g:22,a:.85,d:.4});}
const order=[];const camF=V();
function ageParts(dt){let j=0;for(const p of parts){p.t+=dt;if(p.t>=p.l)continue;const dr=exp(-p.d*dt);p.vx*=dr;p.vz*=dr;p.vy=p.vy*dr-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.w*dt;parts[j++]=p;}parts.length=j;}
function fillSprites(cp,cf){let n=0;const O=order;
  const push=(x,y,z,s,r,q,a,cr,cg,cb,ad)=>{if(a<.01||n>=MAXS)return;const dx=x-cp.x,dy=y-cp.y,dz=z-cp.z,d=dx*cf.x+dy*cf.y+dz*cf.z;if(d<-s)return;let o=O[n];if(!o)o=O[n]={};o.d=d;o.x=x;o.y=y;o.z=z;o.s=s;o.r=r;o.q=q;o.a=a;o.cr=cr;o.cg=cg;o.cb=cb;o.ad=ad;n++;};
  const X=cp.x-CB/2,Z=cp.z-CB/2;
  if(cloudA>.01)for(const c of clouds){const x=X+(((c.x-X)%CB)+CB)%CB,z=Z+(((c.z-Z)%CB)+CB)%CB,d=Math.hypot(x-cp.x,c.y-cp.y,z-cp.z);
    push(x,c.y,z,c.s,c.r,c.q,c.a*cloudA*smooth(40,c.s*1.1+60,d)*smooth(CB*.5,CB*.36,d),-1,0,0,0);}
  for(const p of parts){const u=p.t/p.l;
    const s=lerp(p.s0,p.s1,p.k==2?u:sqrt(u));let a=p.a,r=p.c[0],g=p.c[1],b=p.c[2],ad=0;
    if(p.k==1){const h=smooth(.55,0,u);r=lerp(.045,7,h*h);g=lerp(.04,3.1,h**2.35);b=lerp(.04,.7,h*h*h*h);ad=h*.75;a*=smooth(1,.45,u);}
    else if(p.k==2){r=11;g=6.5;b=2.6;ad=1;a*=1-u;}
    else if(p.k==3){r=.75;g=.82;b=.86;a*=smooth(1,.3,u);const m=lerp(1,.45,mood);r*=m;g*=m;b*=m;}
    else a*=smooth(1,.35,u)*smooth(0,.06,u);
    push(p.x,p.y,p.z,s,p.r,p.q,a,r,g,b,ad);}
  O.length=max(n,0);O.sort((a,b)=>b.d-a.d);
  for(let i=0;i<n;i++){const o=O[i];aP.array[i*3]=o.x;aP.array[i*3+1]=o.y;aP.array[i*3+2]=o.z;aD.array[i*4]=o.s;aD.array[i*4+1]=o.r;aD.array[i*4+2]=o.q;aD.array[i*4+3]=o.a;aC.array[i*4]=o.cr;aC.array[i*4+1]=o.cg;aC.array[i*4+2]=o.cb;aC.array[i*4+3]=o.ad;}
  aP.needsUpdate=aD.needsUpdate=aC.needsUpdate=true;sg.instanceCount=n;}

/* ───────── モデル ───────── */
function paint(g,f){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),t=C(0);
  for(let i=0;i<p.count;i++){if(typeof f==='function')t.set(f(p.getX(i),p.getY(i),p.getZ(i),n.getY(i)));else t.set(f);c.set([t.r,t.g,t.b],i*3);}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;}
const box=(w,h,d,x,y,z,c,ry=0,rx=0)=>paint(new THREE.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).translate(x,y,z),c);
const cyl=(r1,r2,h,x,y,z,c,rx=0,rz=0,s=12)=>paint(new THREE.CylinderGeometry(r1,r2,h,s).rotateX(rx).rotateZ(rz).translate(x,y,z),c);
function grid(rows,close,c){const m=rows[0].length,p=[],ix=[];for(const r of rows)for(const v of r)p.push(...v);
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<(close?m:m-1);j++){const a=i*m+j,b=i*m+(j+1)%m,d=a+m,e=b+m;ix.push(a,d,b,b,d,e);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return paint(g,c);}
const loft=(S,c,seg=18,pw=1)=>grid(S.map(([z,rx,ry,cy=0])=>Array.from({length:seg},(_,i)=>{const a=-i/seg*2*PI,X=cos(a),Y=sin(a);return[Math.sign(X)*abs(X)**pw*rx,cy+Math.sign(Y)*abs(Y)**pw*ry,z];})),true,c);
const AF=[[0,0],[.06,.055],[.25,.085],[.5,.07],[.8,.03],[1,0],[.8,-.018],[.5,-.03],[.25,-.035],[.06,-.03]];
function wing(z,cr,ct,span,y,dih,sweep,th,c,vert){const out=[];for(const sd of vert?[1]:[1,-1]){const rows=[];
  for(const u of[0,.25,.5,.75,.9,.97,1]){const tip=u>.75?sqrt(max(0,1-((u-.75)/.25)**2*.96)):1,ch=lerp(cr,ct,u)*tip,z0=z+sweep*u+(lerp(cr,ct,u)-ch)*.4;
    rows.push(AF.map(([a,b])=>vert?[b*ch*th*1.2,y+span*u,z0+a*ch]:[sd*span*u,y+dih*u+b*ch*th*2.2,z0+a*ch]));}
  if(sd>0&&!vert)rows.reverse();out.push(grid(rows,true,c));}return out;}
function detail(m,s,k){m.onBeforeCompile=sh=>{sh.uniforms.uN={value:NT};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vON=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vON;uniform sampler2D uN;').replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 q=vO*${s.toFixed(3)};vec3 w=abs(fract(q)-.5);vec3 f=fwidth(q)*1.3+.006;vec3 l=smoothstep(.5-f-.004,vec3(.5),w)*(1.-smoothstep(.1,.4,f));vec3 an=abs(vON);
  float ln=max(max(l.z*(1.-an.z),l.x*(1.-an.x)),l.y*(1.-an.y));vec2 uv=an.y>.6?q.xz:(an.x>.6?q.zy:q.xy);
  float n=texture2D(uN,uv*.21).b*.6+texture2D(uN,uv*.9).a*.4;diffuseColor.rgb*=(1.-ln*${k.toFixed(2)})*(.72+n*.56);}`);};m.customProgramCacheKey=()=>'d'+s+k;return m;}
const planeMat=detail(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.25,side:THREE.DoubleSide,envMapIntensity:.7}),1.1,.55);
const shipMat=detail(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.1,side:THREE.DoubleSide,envMapIntensity:.4}),.16,.35);
const glass=new THREE.MeshStandardMaterial({color:0x1a2a38,roughness:.08,metalness:.6,envMapIntensity:1.6});
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
const markA=cv(128,128,x=>{x.fillStyle='#e9e4d6';x.beginPath();x.arc(64,64,60,0,7);x.fill();x.fillStyle='#d9772b';x.beginPath();x.arc(64,64,49,0,7);x.fill();x.fillStyle='#e9e4d6';x.beginPath();x.moveTo(20,50);x.quadraticCurveTo(50,48,64,74);x.quadraticCurveTo(78,48,108,50);x.quadraticCurveTo(84,64,64,100);x.quadraticCurveTo(44,64,20,50);x.fill();});
const markB=cv(128,128,x=>{x.fillStyle='#17181a';x.fillRect(4,4,120,120);x.strokeStyle='#d9b32e';x.lineWidth=15;x.beginPath();x.arc(64,64,38,0,7);x.stroke();x.fillStyle='#d9b32e';x.fillRect(57,10,14,108);});
const propMat=new THREE.MeshBasicMaterial({map:cv(128,128,x=>{x.translate(64,64);for(let i=0;i<60;i++){x.rotate(.105);x.fillStyle=`rgba(30,32,36,${.05+.13*(i%20<8)})`;x.beginPath();x.moveTo(0,0);x.arc(0,0,60,0,.13);x.fill();}x.strokeStyle='rgba(230,190,70,.35)';x.lineWidth=3;x.beginPath();x.arc(0,0,58,0,7);x.stroke();}),transparent:true,depthWrite:false,side:THREE.DoubleSide});
function planeGeo(foe){const T=foe?0x6b6a4c:0x26486a,B=foe?0xa9a68e:0x9fb0ba,W=foe?0x8d2f22:0xd8d2c0,sk=(x,y,z,n)=>n<-.25?B:T;const g=[];
  if(!foe){g.push(loft([[-4.75,.5,.5],[-4.62,.68,.68],[-4.3,.77,.77],[-3.5,.79,.79],[-3.45,.73,.73],[-2,.72,.8],[0,.68,.82],[1.6,.56,.72,.03],[3.2,.36,.5,.12],[4.6,.16,.3,.2],[5.2,.03,.1,.24]],(x,y,z,n)=>z<-4.6?0x14171a:z<-3.6?(n<-.2?B:T):z>2.4&&z<2.9?W:sk(x,y,z,n)));
    g.push(...wing(-1.7,2.9,1.35,6.3,-.35,.62,.55,1,(x,y,z,n)=>abs(x)>5.7?W:sk(x,y,z,n)),...wing(3.7,1.45,.75,2.3,.2,0,.35,.8,sk),...wing(3.5,1.7,.75,1.75,.25,0,.65,.5,(x,y,z)=>y>1.55?W:T,true));
    g.push(cyl(.2,.17,3.3,0,-1.0,-1.4,0x3a4037,PI/2),cyl(.17,.02,.7,0,-1.0,-3.4,0x3a4037,-PI/2));
    for(const s of[-1,1])g.push(cyl(.035,.035,.9,s*.22,.7,-3.0,0x1a1c1f,PI/2));}
  else{g.push(loft([[-4.5,.4,.4],[-4.4,.6,.6],[-4,.66,.66],[-3.1,.64,.68],[-1,.55,.7],[1,.46,.62],[3,.27,.42,.06],[4.7,.05,.14,.14]],(x,y,z,n)=>z<-4.38?0x141414:z<-3.3?0x25272a:z>2&&z<2.5?W:sk(x,y,z,n)));
    g.push(...wing(-1.9,2.5,1.0,5.7,-.3,.5,.6,1,(x,y,z,n)=>abs(x)>4.2&&abs(x)<4.8?W:sk(x,y,z,n)),...wing(3.5,1.2,.6,2,.15,0,.3,.8,sk),...wing(3.3,1.5,.6,1.5,.2,0,.8,.5,T,true));}
  return mergeGeometries(g);}
const PG=[planeGeo(0),planeGeo(1)];const GEAR=mergeGeometries([-1,1].flatMap(s=>[cyl(.05,.05,1.5,s*1.5,-1.05,-1.5,0x777777),cyl(.36,.36,.2,s*1.5,-1.75,-1.5,0x15161a,0,PI/2,18)]));
const CG=[loft([[-1.6,.02,.02,.7],[-1.1,.4,.42,.75],[0,.44,.52,.8],[1.3,.4,.46,.78],[2.2,.1,.1,.6]],0xffffff,14),loft([[-1.3,.02,.02,.55],[-.8,.32,.4,.6],[0,.34,.46,.62],[1.1,.05,.1,.5]],0xffffff,14)];
const frame=mergeGeometries([-1.1,-.55,0,.6,1.25].map(z=>paint(new THREE.TorusGeometry(.49,.025,5,14,PI).scale(.93,1.08,1).translate(0,.77,z),0x20303f)));
const MG=[0,1].map(f=>{const g=[];for(const s of[-1,1]){const q=new THREE.PlaneGeometry(f?1.25:1.7,f?1.25:1.7).rotateX(-PI/2).rotateZ(s*(f?.088:.098)).translate(s*(f?3:3.9),f?.17:.27,f?-.7:-.35);g.push(q);const u=q.clone().translate(0,-.42,0);const ix=u.index.array;for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.push(u);}return mergeGeometries(g);});
const MM=[markA,markB].map(map=>new THREE.MeshStandardMaterial({map,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-3}));
const DECAL=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.save();x.scale(2,2);x.drawImage(markA.image,0,0);x.restore();x.textAlign='center';x.textBaseline='middle';x.fillStyle='#e9e4d6';x.font='800 210px "Zen Kaku Gothic New",Arial,sans-serif';x.fillText('7',384,136);x.fillText('7',640,136);x.font='800 120px Arial,sans-serif';x.fillText('H-7',896,132);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.repeat.set(1,2);t.offset.set(0,-1);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;})();
const decM=new THREE.MeshStandardMaterial({map:DECAL,transparent:true,roughness:.5,metalness:.1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,envMapIntensity:.6}),decalDark=new THREE.MeshBasicMaterial({map:DECAL,color:0x4a4640,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const acMat=uber({env:.9}),glassM=new THREE.MeshStandardMaterial({color:0x9fb6bd,roughness:.05,metalness:.2,transparent:true,opacity:.16,envMapIntensity:2.2,side:THREE.DoubleSide,depthWrite:false});
function mkPlane(foe,shadow){const g=new THREE.Group();
  if(!foe){const D=A.plane,m=(k,mt)=>{const q=new THREE.Mesh(geom(D[k]),mt);q.castShadow=q.receiveShadow=!!shadow;g.add(q);return q;};m('body',acMat);g.gear=m('gear',acMat);g.bomb=m('bomb',acMat);g.bomb.position.set(0,-1.12,-1.35);const d=m('decal',decM);d.castShadow=false;d.renderOrder=2;const gl=m('glass',glassM);gl.castShadow=false;gl.renderOrder=3;
    g.blade=m('prop',acMat);g.blade.position.z=-4.72;const p=new THREE.Mesh(new THREE.CircleGeometry(1.75,40),propMat);p.position.z=-4.86;p.renderOrder=4;g.add(p);g.prop=p;g.ps=1;
    g.spin=(dt,on)=>{g.ps+=((on?1:0)-g.ps)*(1-exp(-dt*1.1));const w=g.ps*g.ps*34;g.blade.rotation.z-=w*dt;p.rotation.z-=w*dt*.23;p.visible=g.ps>.5;g.blade.visible=g.ps<.8;};if(!shadow){g.gear.visible=false;g.blade.visible=false;}return g;}
  const a=new THREE.Mesh(PG[1],planeMat);g.scale.setScalar(1.4);a.castShadow=a.receiveShadow=!!shadow;g.add(a,new THREE.Mesh(CG[1],glass),new THREE.Mesh(MG[1],MM[1]));const p=new THREE.Mesh(new THREE.CircleGeometry(1.5,28),propMat);p.position.z=-4.55;g.add(p);g.prop=p;return g;}

const plank=cv(512,512,(x,w)=>{x.fillStyle='#8a7d6c';x.fillRect(0,0,w,w);for(let i=0;i<32;i++){const l=rnd(-13,13);x.fillStyle=`rgb(${128+l},${116+l},${100+l})`;x.fillRect(0,i*16,w,15);const o=rnd(0,w);x.fillStyle='#0005';x.fillRect(o,i*16,2,16);x.fillRect(0,i*16+15,w,1.4);}
  for(let i=0;i<900;i++){x.fillStyle=`rgba(${random()<.5?'20,18,16':'190,180,160'},${rnd(.02,.09)})`;x.fillRect(rnd(0,w),rnd(0,w),rnd(10,120),1.5);}for(let i=0;i<9;i++){const g=x.createRadialGradient(0,0,0,0,0,rnd(20,70));g.addColorStop(0,'rgba(15,14,16,.22)');g.addColorStop(1,'rgba(15,14,16,0)');x.save();x.translate(rnd(0,w),rnd(0,w));x.fillStyle=g;x.fillRect(-80,-80,160,160);x.restore();}x.fillStyle='#4d4e50';x.fillRect(0,0,w,5);x.fillRect(0,256,w,4);});
plank.wrapS=plank.wrapT=THREE.RepeatWrapping;
const DECK=16;
function hull(L,w,h,col,red=0x4a2420){const st=[-.5,-.46,-.38,-.2,0,.3,.44,.5],ww=[.02,.2,.55,.92,1,.95,.75,.6];
  return grid(st.map((s,i)=>{const a=w*ww[i],b=w*min(1,ww[i]*1.18+.1);return[[-b,h,s*L-(i==0?L*.03:0)],[-a,h*.35,s*L],[-a*.85,-5,s*L],[a*.85,-5,s*L],[a,h*.35,s*L],[b,h,s*L-(i==0?L*.03:0)]];}),false,(x,y)=>y<0?red:col);}
function wakeMesh(L,w){const g=new THREE.PlaneGeometry(w*7,L*4.2,1,1).rotateX(-PI/2).translate(0,1,L*1.45);
  const m=new THREE.Mesh(g,wakeMat);m.renderOrder=1;return m;}
const wakeMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D uN;uniform float uT,uFogD;uniform vec3 uLit,uHor;varying vec2 vU;varying vec3 vW;void main(){float t=1.-vU.y,x=abs(vU.x-.5)*2.;
 float n=texture2D(uN,vec2(vU.x*1.2,vU.y*3.+uT*.02)).b*.6+texture2D(uN,vec2(vU.x*4.,vU.y*11.+uT*.05)).a*.4;
 float arm=exp(-pow((x-t*.95)*9.,2.))*smoothstep(1.,.1,t),core=exp(-pow(x/(.13+t*.18),2.))*smoothstep(1.,.15,t)*smoothstep(.0,.08,t);
 float a=clamp((arm*.75+core)*smoothstep(.25,.75,n+.12*(1.-t)),0.,1.)*.8;float k=exp(-pow(length(vW-cameraPosition)*uFogD,2.));gl_FragColor=vec4(mix(uHor,uLit*.85,k),a);}`});
function gunTub(g,x,y,z,c,f){g.push(cyl(2.1,1.8,1.6,x,y,z,c),box(.9,1.1,1.2,x,y+1.1,z,0x2c3136));for(const s of[-.3,.3])g.push(cyl(.09,.12,4,x+s+f*1,y+2.1,z,0x202428,0,-f*.9,6));}
const shipM=[uber({env:.5}),uber({env:.5,tintAll:0xffe9c4,side:THREE.DoubleSide})];
const deckMat=[uber({env:.45,tintAll:0xffffff}),uber({env:.4,tintAll:0xffe2ae})],dkGeo=(()=>{const g=new THREE.BoxGeometry(33,.3,249),n=g.attributes.position.count,c=new Uint8Array(n*4),m=new Uint8Array(n*4);for(let i=0;i<n;i++){c.set([126,114,98,255],i*4);m.set([225,0,75,0],i*4);}g.setAttribute('aCol',new THREE.BufferAttribute(c,4,true));g.setAttribute('aMR',new THREE.BufferAttribute(m,4,true));return g;})();
function mkCarrier(foe){const G=new THREE.Group(),L=256;const m=new THREE.Mesh(geom(A.ships.carrier),shipM[foe?1:0]);m.castShadow=m.receiveShadow=true;if(foe)m.scale.x=-1;G.add(m);
  const d=new THREE.Mesh(dkGeo,deckMat[foe?1:0]);d.position.y=DECK;d.receiveShadow=true;G.add(d);
  const k=[],mk=(w,l,x,z,c,r=0)=>k.push(box(w,.012,l,x,DECK+.158,z,c,r));
  const el=(x,z)=>{mk(14,.09,x,z-7,0x22252a);mk(14,.09,x,z+7,0x22252a);mk(.09,14,x-7,z,0x22252a);mk(.09,14,x+7,z,0x22252a);mk(13.6,.18,x,z-6.7,0xb58f2c);mk(13.6,.18,x,z+6.7,0xb58f2c);};
  if(!foe){for(let i=0;i<20;i++)mk(.3,6,0,-116+i*12.2,0xcfcabb);mk(.25,236,-12.6,0,0xb58f2c);mk(.25,236,15.9,0,0xb58f2c);el(8.5,44);el(0,-70);for(let i=0;i<8;i++)mk(26,.05,0,64+i*6,0x202225);for(let i=0;i<9;i++)mk(30,.10,0,-108+i*26,0x4c4d4e);}
  else{for(let i=0;i<5;i++)for(const s of[-1,1])mk(2.2,20,s*6.6,-84+i*15,0x9c3327,s*.75);for(const x of[-10,0,10])mk(.6,200,x,8,0xe2dcc8);el(0,62);el(0,-20);for(let i=0;i<7;i++){const p=mkPlane(1);p.scale.setScalar(1);p.position.set(i%2?6:-6,DECK+1.9,40+i*9);p.rotation.y=.5;p.prop.visible=false;G.add(p);}}
  const mm=new THREE.Mesh(mergeGeometries(k),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2}));mm.receiveShadow=true;G.add(mm,wakeMesh(L,16));return G;}
function mkEscort(foe,big){const G=new THREE.Group();const m=new THREE.Mesh(geom(A.ships[big?'cruiser':'destroyer']),shipM[foe?1:0]);G.add(m,wakeMesh(big?170:116,big?9:6));return G;}
const homeEsc=[],home=new THREE.Group(), cvA=mkCarrier(0);home.add(cvA);
for(const[x,z,b]of[[-420,-500,0],[520,-260,1],[-760,300,1],[380,640,0],[900,-1300,0]]){const e=mkEscort(0,b);e.position.set(x,0,z);home.add(e);homeEsc.push(e);}
const fleet=new THREE.Group(), cvE=mkCarrier(1);fleet.add(cvE);const esc=[];
for(const[x,z,b]of[[-330,-240,0],[360,-120,1],[-420,260,1],[300,380,0],[60,-560,0],[-900,-700,1],[980,500,1]]){const e=mkEscort(1,b);e.position.set(x,0,z);fleet.add(e);esc.push(e);}
world.add(home,fleet);fleet.visible=false;
const me=mkPlane(0,true);world.add(me);
const ME_Y=DECK+.15+1.51,ME_A=.205,EYE=ME_Y+1.12;
const spots=[{x:-9.6,z:101.5,ry:.10},{x:9.8,z:102,ry:-.10},{x:10.2,z:68,ry:.06},{x:-1,z:114,ry:0}];for(const s of spots){s.m=mkPlane(0,true);s.m.position.set(s.x,ME_Y,s.z);s.m.rotation.set(ME_A,s.ry,0,'YXZ');s.m.ps=0;world.add(s.m);}
const launch=mkPlane(0,true);launch.visible=false;world.add(launch);let lz=0;

/* ───────── コックピット ───────── */
const ck={};{
  const metal=new THREE.MeshStandardMaterial({color:0x343a40,roughness:.42,metalness:.75}),dark=new THREE.MeshStandardMaterial({color:0x17191c,roughness:.62,metalness:.35}),pan=new THREE.MeshStandardMaterial({color:0x202327,roughness:.7,metalness:.3}),brass=new THREE.MeshStandardMaterial({color:0x9a9a95,roughness:.3,metalness:.95}),leather=new THREE.MeshStandardMaterial({color:0x6a3b1d,roughness:.72}),red=new THREE.MeshStandardMaterial({color:0xa32318,roughness:.45});
  detail(metal,9,.3);detail(pan,7,.0);detail(leather,14,.0);
  const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;cock.add(o);return o;};
  const tube=(p,r,m,seg=40)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>V(...a))),seg,r,10),m);
  // 風防の枠
  const arch=(z,k,t)=>[[-.56*k,-.42,z+.12],[-.47*k,-.16,z+.03],[-.385*k,.05,z],[-.27*k,.25*t,z-.0],[-.14*k,.365*t,z],[0,.405*t,z],[.14*k,.365*t,z],[.27*k,.25*t,z],[.385*k,.05,z],[.47*k,-.16,z+.03],[.56*k,-.42,z+.12]];
  tube(arch(-.86,1,1),.0135,metal,70);tube(arch(-.835,.985,.99),.006,dark,70);
  tube(arch(-.46,1.12,1.08),.017,metal,70);
  for(const s of[-1,1]){tube([[s*.415,-.02,-.86],[s*.16,-.3,-1.2]],.012,metal,4);tube([[s*.392,.035,-.85],[s*.437,.035,-.46]],.009,metal,4);
    add(new THREE.BoxGeometry(.075,.05,1.2),metal,s*.55,-.33,-.3,0,s*-.04,0);tube([[s*.52,-.295,-.85],[s*.53,-.29,-.4],[s*.54,-.29,.2]],.014,dark,10);
    add(new THREE.BoxGeometry(.03,.5,1.2),pan,s*.6,-.6,-.3);
    for(let i=0;i<9;i++)add(new THREE.SphereGeometry(.0055,6,5),brass,s*.545,-.302,-.8+i*.075);}
  // 計器盤
  const sh=new THREE.Shape();sh.moveTo(-.5,-.85);sh.lineTo(-.5,-.31);sh.quadraticCurveTo(-.44,-.22,-.26,-.195);sh.quadraticCurveTo(0,-.165,.26,-.195);sh.quadraticCurveTo(.44,-.22,.5,-.31);sh.lineTo(.5,-.85);
  add(new THREE.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:24}),pan,0,0,-.79);
  tube([[-.5,-.31,-.72],[-.42,-.225,-.71],[-.26,-.193,-.7],[0,-.176,-.695],[.26,-.193,-.7],[.42,-.225,-.71],[.5,-.31,-.72]],.019,dark,60);
  // 計器
  const gf=(lab,ticks,arc)=>cv(256,256,(x)=>{x.fillStyle='#0b0c0d';x.fillRect(0,0,256,256);x.translate(128,128);x.strokeStyle=x.fillStyle='#e8e3cf';x.font='bold 24px sans-serif';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<=ticks*5;i++){const a=-2.36+i/(ticks*5)*4.71,m=i%5==0;x.lineWidth=m?6:2.5;x.beginPath();x.moveTo(sin(a)*112,-cos(a)*112);x.lineTo(sin(a)*(m?90:100),-cos(a)*(m?90:100));x.stroke();if(m)x.fillText(i/5,sin(a)*70,-cos(a)*70);}if(arc){x.strokeStyle='#c8321f';x.lineWidth=9;x.beginPath();x.arc(0,0,114,-.1,.78);x.stroke();}x.font='bold 19px sans-serif';x.fillText(lab,0,40);});
  const needle=mergeGeometries([new THREE.BoxGeometry(.0045,.034,.002).translate(0,.013,0),new THREE.CylinderGeometry(.005,.005,.003,10).rotateX(PI/2)]);const nm=new THREE.MeshBasicMaterial({color:0xf5efdc});
  ck.n={};const Z=-.733;
  const gauge=(k,x,y,r,tex)=>{const f=add(new THREE.CircleGeometry(r,32),new THREE.MeshStandardMaterial({map:tex,roughness:.35,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.1}),x,y,Z);add(new THREE.TorusGeometry(r+.003,.0055,8,36),k==='rpm'?red:brass,x,y,Z);const n=new THREE.Mesh(needle,nm);n.position.set(x,y,Z+.004);n.scale.setScalar(r/.05);cock.add(n);ck.n[k]=n;return f;};
  gauge('spd',-.155,-.283,.05,gf('SPEED',7));gauge('alt',0,-.278,.052,gf('ALT',8));gauge('rpm',.155,-.283,.05,gf('RPM',6,1));gauge('oil',-.175,-.412,.038,gf('OIL',4,1));gauge('fuel',.185,-.412,.038,gf('FUEL',4));
  // 姿勢儀
  add(new THREE.BoxGeometry(.13,.1,.012),dark,0,-.412,Z);
  ck.hor=new THREE.Mesh(new THREE.CircleGeometry(.041,32),new THREE.MeshStandardMaterial({roughness:.4,map:cv(128,256,x=>{x.fillStyle='#5b9bd0';x.fillRect(0,0,128,128);x.fillStyle='#4c3524';x.fillRect(0,128,128,128);x.fillStyle='#fff';x.fillRect(0,126,128,4);for(let i=1;i<6;i++){x.fillRect(48,128-i*18,32,2);x.fillRect(48,128+i*18,32,2);}})}));ck.hor.material.map.repeat.y=.4;ck.hor.material.map.offset.y=.3;ck.hor.position.set(0,-.412,Z+.0085);cock.add(ck.hor);
  add(new THREE.TorusGeometry(.042,.005,8,36),brass,0,-.412,Z+.008);add(new THREE.BoxGeometry(.03,.0025,.002),new THREE.MeshBasicMaterial({color:0xffb13d}),0,-.412,Z+.012);
  // スイッチ類
  for(let i=0;i<8;i++){add(new THREE.CylinderGeometry(.003,.004,.022,6),brass,-.075+i*.0215,-.338,Z+.012,1.1+(i%3)*.35);}
  for(const[x,y]of[[-.24,-.345],[.245,-.345],[-.25,-.24],[.25,-.24],[.09,-.47],[-.09,-.47]]){add(new THREE.CylinderGeometry(.011,.013,.016,14),dark,x,y,Z+.006,PI/2);}
  for(const[x,y,c]of[[-.09,-.215,0xffb13d],[.09,-.215,0xff4a30]]){const l=add(new THREE.SphereGeometry(.007,10,8),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.4}),x,y,Z+.004);if(x>0)ck.warn=l;}
  for(const s of[-1,1]){add(new THREE.BoxGeometry(.1,.13,.09),dark,s*.38,-.33,-.71,0,s*-.4);for(let i=0;i<3;i++){add(new THREE.CylinderGeometry(.005,.005,.09,8),brass,s*(.35+i*.03),-.30,-.65,.9);add(new THREE.SphereGeometry(.012,12,8),i==1?red:dark,s*(.35+i*.03),-.27,-.612);}
    tube([[s*.32,-.4,-.72],[s*.36,-.45,-.66],[s*.46,-.42,-.6],[s*.54,-.5,-.5]],.007,dark,16);}
  // 望遠照準器
  add(new THREE.CylinderGeometry(.021,.021,.34,24),dark,0,-.118,-.8,PI/2);add(new THREE.CylinderGeometry(.03,.025,.05,24),dark,0,-.118,-.625,PI/2);add(new THREE.TorusGeometry(.027,.005,8,28),brass,0,-.118,-.6);
  add(new THREE.CircleGeometry(.024,24),new THREE.MeshStandardMaterial({color:0x223344,roughness:.04,metalness:.9,envMapIntensity:2}),0,-.118,-.5995);add(new THREE.BoxGeometry(.045,.05,.05),metal,0,-.155,-.74);add(new THREE.TorusGeometry(.029,.004,8,24),metal,0,-.118,-.74);
  // 機体（座席まわりは切り抜く）
  const own=new THREE.Mesh(geom(A.plane.body),uber({env:.8,clip:'vO.z>-1.75&&vO.z<2.4&&abs(vO.x)<.62&&vO.y>-.45'}));own.position.set(0,-1.03,.34);own.receiveShadow=true;cock.add(own);const od=new THREE.Mesh(geom(A.plane.decal),decM);od.position.copy(own.position);od.renderOrder=2;cock.add(od);
  const pd=new THREE.Mesh(new THREE.CircleGeometry(1.75,40),propMat.clone());pd.material.opacity=.4;pd.position.set(0,-1.03,-4.5);cock.add(pd);ck.prop=pd;
  ck.blade=new THREE.Mesh(geom(A.plane.prop),acMat);ck.blade.position.set(0,-1.03,-4.38);cock.add(ck.blade);
  // 操縦桿と手
  const st=ck.stick=new THREE.Group();st.add(new THREE.Mesh(new THREE.CylinderGeometry(.012,.015,.42,12).translate(0,.21,0),dark));const hm=new THREE.Mesh(geom(A.vm.stick),uber({env:.6}));hm.position.set(0,.5,0);hm.rotation.set(.12,0,0);hm.castShadow=hm.receiveShadow=true;st.add(hm);st.position.set(.0,-.765,-.47);cock.add(st);
  const th=ck.thr=new THREE.Mesh(geom(A.vm.throttle),uber({env:.6}));th.position.set(-.36,-.36,-.38);th.castShadow=th.receiveShadow=true;cock.add(th);
  // 弾痕
  ck.cc=document.createElement('canvas');ck.cc.width=1024;ck.cc.height=768;ck.ct=new THREE.CanvasTexture(ck.cc);
  const cr=new THREE.Mesh(new THREE.PlaneGeometry(.78,.56),new THREE.MeshBasicMaterial({map:ck.ct,transparent:true,depthWrite:false}));cr.position.set(0,.1,-.9);cock.add(cr);
}
function crack(){const x=ck.cc.getContext('2d');const a=rnd(-1.2,1.2),r=rnd(.35,.8);const X=512+sin(a)*r*480,Y=420-cos(a)*r*330;x.save();x.translate(X,Y);
  for(let i=0;i<13;i++){let A=i/13*6.28+rnd(-.2,.2),px=0,py=0;x.strokeStyle=`rgba(235,245,255,${rnd(.35,.8)})`;x.lineWidth=rnd(.8,2.4);x.beginPath();x.moveTo(0,0);for(let k=0;k<rnd(3,7);k++){A+=rnd(-.3,.3);px+=cos(A)*rnd(10,26);py+=sin(A)*rnd(10,26);x.lineTo(px,py);}x.stroke();}
  x.fillStyle='rgba(240,248,255,.75)';x.beginPath();x.arc(0,0,9,0,7);x.fill();x.fillStyle='rgba(20,25,30,.95)';x.beginPath();x.arc(0,0,5,0,7);x.fill();x.restore();ck.ct.needsUpdate=true;}
const clearCracks=()=>{ck.cc.getContext('2d').clearRect(0,0,1024,768);ck.ct.needsUpdate=true;};
function envMap(n){const pm=new THREE.PMREMGenerator(renderer),s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(50,24,16),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:SKYF})));
  const t=pm.fromScene(s,0,.1,100);if(n)envs[n]=t.texture;world.environment=cock.environment=t.texture;world.environmentIntensity=.46;cock.environmentIntensity=.42;pm.dispose();}

/* ───────── 曳光弾 ───────── */
const TR=260,trG=new THREE.BoxGeometry(1,1,1),trM=new THREE.InstancedMesh(trG,new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),TR);trM.frustumCulled=false;trM.renderOrder=11;trM.setColorAt(0,C(0));world.add(trM);
const shots=[];const tm=new THREE.Matrix4(),tq=new THREE.Quaternion(),ts=V(),tp=V(),tc=C(0);const FZ=V(0,0,1);
function shoot(p,v,foe,l=1.6){if(shots.length>=TR)shots.shift();shots.push({p:p.clone(),v:v.clone(),foe,l,n:shots.n=(shots.n||0)+1});}

/* ───────── 仕上げの合成 ───────── */
const RT=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,...o});
let rtM=RT(8,8,{samples:4}),rtS=RT(8,8,{samples:4}),b1=RT(8,8,{depthBuffer:false}),b2=RT(8,8,{depthBuffer:false}),b3=RT(8,8,{depthBuffer:false}),b4=RT(8,8,{depthBuffer:false});
const rtR=RT(8,8,{samples:0});rtR.texture.generateMipmaps=true;rtR.texture.minFilter=THREE.LinearMipmapLinearFilter;KU.tRef.value=rtR.texture;
const fsG=new THREE.BufferGeometry();fsG.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const fsS=new THREE.Scene(),fsC=new THREE.Camera(),fsM=new THREE.Mesh(fsG);fsM.frustumCulled=false;fsS.add(fsM);
const vs=`varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const blurM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()},th:{value:0},ex:{value:1}},vertexShader:vs,fragmentShader:`uniform sampler2D t;uniform vec2 d;uniform float th,ex;varying vec2 u;vec3 s(vec2 p){vec3 c=texture2D(t,p).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=min(c,vec3(14.));if(th>0.){c*=ex;float m=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,m);}return c;}
void main(){vec3 c=s(u)*.2;for(int i=1;i<6;i++){float f=float(i),w=.2*exp(-f*f*.09);c+=(s(u+d*f*1.4)+s(u-d*f*1.4))*w;}gl_FragColor=vec4(c/1.27,1.);}`});
const finM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{ex:{value:1},t:{value:null},a:{value:null},b:{value:null},s:{value:null},sc:{value:0},ok:{value:0},asp:{value:1},wh:{value:0},hurt:{value:0},fade:{value:1},rb:{value:0},time:{value:0},storm:U.uStorm,hor:U.uHor,res:{value:new THREE.Vector2()}},vertexShader:vs,fragmentShader:`uniform sampler2D t,a,b,s;uniform float ex,sc,ok,asp,wh,hurt,fade,rb,time,storm;uniform vec3 hor;uniform vec2 res;varying vec2 u;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float ln(float d,float w){return smoothstep(w,0.,abs(d));}
void main(){vec2 q=(u-.5)*vec2(asp,1.);float r=length(q);vec3 c=vec3(0.);
 if(rb>.001){for(int i=0;i<6;i++)c+=texture2D(t,.5+(u-.5)*(1.-rb*float(i)*.012*smoothstep(.25,.8,r))).rgb;c/=6.;}else c=texture2D(t,u).rgb;
 vec3 A=texture2D(a,u).rgb,B=texture2D(b,u).rgb;
 if(sc>.01){float R=.43;vec3 bl=mix(c,c*.35,sc);vec3 o=bl;
  if(r<R){vec2 z=q/R*.5+.5;vec3 k=texture2D(s,z).rgb;float e=r/R;k*=smoothstep(1.,.84,e);
   vec3 ic=mix(vec3(.01),vec3(2.4,1.3,.2),ok);float px=1.3/res.y;float m=0.;float ax=abs(q.x),ay=abs(q.y);
   m=max(m,ln(q.x,px)*step(.05,ay));m=max(m,ln(q.y,px)*step(.05,ax));m=max(m,ln(r-.11,px*1.4));m=max(m,ln(r-.016,px));
   m=max(m,ln(mod(q.y+.0125,.025)-.0125,px)*step(ax,.012+.012*step(abs(mod(q.y+.0625,.125)-.0625),.004))*step(.12,ay));
   m=max(m,ln(mod(q.x+.0125,.025)-.0125,px)*step(ay,.012)*step(.12,ax));
   k=mix(k,ic,m*.85);o=k;}
  else if(r<R+.055){float e=(r-R)/.055;float n=sin(e*3.14159);vec2 dd=normalize(q);float l=.5+.5*dot(dd,normalize(vec2(-.5,.8)));o=vec3(.05,.055,.06)*(.4+n*l*3.2)+vec3(.25)*pow(n*l,8.);}
  else o*=smoothstep(R+.03,R+.16,r)*.8+.2;
  c=mix(c,o,sc);A*=mix(1.,.5,sc);B*=mix(1.,.5,sc);}
 c+=(A*.32+B*.34)/ex;
 c=mix(c,(hor*1.35+vec3(.12))/ex,wh);
 float vg=smoothstep(1.15,.25,length((u-.5)*vec2(1.15,1.)));c*=mix(.5,1.,vg);
 c=mix(c,vec3(dot(c,vec3(.4,.4,.2)))*vec3(1.7,.32,.2),clamp(hurt*(.25+.9*smoothstep(.2,.75,r)),0.,.95));
 c=aces(c*.88*ex);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,mix(1.06,.95,storm));c=mix(c,c*vec3(.95,1.02,1.03),storm);
 c=pow(c,vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.022;
 gl_FragColor=vec4(c*fade,1.);}`});
let W=1,H=1,scale=1;const hc=$('hud'),hx=hc.getContext('2d');
function resize(){W=innerWidth;H=innerHeight;const pr=min(devicePixelRatio||1,1.5)*scale;renderer.setPixelRatio(pr);renderer.setSize(W,H,false);const w=max(2,floor(W*pr)),h=max(2,floor(H*pr));rtM.setSize(w,h);rtR.setSize(w>>1,h>>1);KU.uRes.value.set(w,h);const s=floor(h*.86);rtS.setSize(s,s);
  b1.setSize(w>>2,h>>2);b2.setSize(w>>2,h>>2);b3.setSize(w>>4||1,h>>4||1);b4.setSize(w>>4||1,h>>4||1);finM.uniforms.res.value.set(w,h);finM.uniforms.asp.value=W/H;
  const hp=min(devicePixelRatio||1,2);hc.width=W*hp;hc.height=H*hp;hx.setTransform(hp,0,0,hp,0,0);}
addEventListener('resize',resize);
function pass(m,t){fsM.material=m;renderer.setRenderTarget(t);renderer.render(fsS,fsC);}
function blur(src,dst,tmp,th){const w=dst.width,h=dst.height,u=blurM.uniforms;u.t.value=src.texture;u.d.value.set(1/w,0);u.th.value=th;pass(blurM,tmp);u.t.value=tmp.texture;u.d.value.set(0,1/h);u.th.value=0;pass(blurM,dst);}

/* ───────── 音 ───────── */
const Snd={c:null,init(){if(this.c){this.c.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A();c.resume();
    this.m=c.createGain();const cp=c.createDynamicsCompressor();this.m.connect(cp).connect(c.destination);
    const n=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=random()*2-1;b=b*.9+w*.1;d[i]=w*.5+b*1.6;}
    const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const F=c.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(F).connect(g).connect(this.m);s.start();return{F,g};};
    this.wind=loop('bandpass',500,.6);this.rum=loop('lowpass',160,.7);
    this.eg=c.createGain();this.eg.gain.value=0;this.ef=c.createBiquadFilter();this.ef.type='lowpass';this.ef.frequency.value=420;this.ef.connect(this.eg).connect(this.m);
    this.os=[[1,'sawtooth',.5],[1.503,'sawtooth',.28],[.5,'square',.35],[2.01,'triangle',.25]].map(([k,t,a])=>{const o=c.createOscillator(),g=c.createGain();o.type=t;g.gain.value=a;o.connect(g).connect(this.ef);o.start();o.k=k;return o;});
    this.mg=c.createGain();this.mg.gain.value=.16;this.mg.connect(this.m);this.nt=c.currentTime+.2;this.st=0;this.vol();},
  vol(){if(this.c)this.m.gain.setTargetAtTime(G.run&&!G.paused||G.mode==='title'?opt.vol:0,this.c.currentTime,.05);},
  step(metal){this.burst(metal?.13:.10,metal?.09:.07,metal?900:500,metal?220:140);if(metal)this.burst(.05,.16,2600,1500,'bandpass');},sea(v){this.seaV=v;},hall(v){this.hallV=v;},motor(v){this.motV=v;},
  tick(thr,spd,air,mus,run){const c=this.c;if(!c)return;if(!this.amb){const L=(ty,f,q)=>{const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const F=c.createBiquadFilter();F.type=ty;F.frequency.value=f;F.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(F).connect(g).connect(this.m);s.start();return{F,g};};this.amb=L('lowpass',420,.4);this.hal=L('lowpass',110,2.2);const o=c.createOscillator(),g=c.createGain(),F=c.createBiquadFilter();o.type='sawtooth';o.frequency.value=47;F.type='lowpass';F.frequency.value=230;g.gain.value=0;o.connect(F).connect(g).connect(this.m);o.start();this.mot={g};}
    const T0=c.currentTime,st=G.stage;this.amb.g.gain.setTargetAtTime(st==='film'||st==='deck'?.22+.05*sin(T0*.7):0,T0,.4);this.hal.g.gain.setTargetAtTime(st==='in'?.5:0,T0,.5);this.mot.g.gain.setTargetAtTime(this.motV&&st==='in'?.22:0,T0,.25);
    if(st==='in'&&G.run&&random()<.006)this.burst(rnd(.02,.07),rnd(.1,.4),rnd(900,3000),rnd(400,900),'bandpass');
    if(!run){for(const g of[this.eg.gain,this.rum.g.gain,this.wind.g.gain])g.setTargetAtTime(st==='deck'?.035:0,T0,.3);}else{thr=max(thr,0);}
    if(!run&&st!=='deck'){mus=mus||0;}const t=c.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.1);
    const f=38+thr*30+spd*.09;for(const o of this.os)s(o.frequency,f*o.k*(1+sin(t*7+o.k)*.004));if(run)s(this.eg.gain,air?.13+thr*.06:.03+thr*.12);s(this.ef.frequency,300+thr*420);if(run){s(this.rum.g.gain,air?.35:.1+thr*.2);s(this.wind.g.gain,air?clamp((spd-60)/420,0,.5)*.55:.03);}s(this.wind.F.frequency,350+spd*6);
    if(mus>0)while(this.nt<t+.2){const step=this.st++%32,bar=floor(this.st/32)%4,root=[73.4,73.4,58.3,65.4][bar];const seq=[0,0,7,0,8,7,0,3];if(this.nt>t-.1){this.note(root*2**(seq[step%8]/12),this.nt,.13,.32*mus,'sawtooth',700);if(step%16==0)this.note(root/2,this.nt,1.9,.5*mus,'sawtooth',260);if(step%8==0)this.hit(this.nt,.9*mus);if(step%32==0)this.note(root*3,this.nt,3.4,.12*mus,'sawtooth',900);}this.nt+=.155;}else this.nt=t+.1;},
  note(f,t,d,a,ty,lp){const c=this.c,o=c.createOscillator(),g=c.createGain(),F=c.createBiquadFilter();o.type=ty;o.frequency.value=f;F.type='lowpass';F.frequency.value=lp;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+min(.25*d,.4));g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(F).connect(g).connect(this.mg);o.start(t);o.stop(t+d+.05);},
  hit(t,a){const c=this.c,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.25);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g).connect(this.mg);o.start(t);o.stop(t+.45);},
  burst(a,d,f0,f1,ty='lowpass'){const c=this.c;if(!c||a<.01)return;const t=c.currentTime,s=c.createBufferSource(),F=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;F.type=ty;F.frequency.setValueAtTime(f0,t);F.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(F).connect(g).connect(this.m);s.start(t,random());s.stop(t+d);},
  gun(){this.burst(.5,.09,2600,300);this.burst(.5,.07,240,80);},boom(a){this.burst(1.1*a,.5+a*1.6,1500*a+200,45);},click(){this.burst(.25,.04,3500,900,'bandpass');},radio(){this.burst(.07,.12,2400,1700,'bandpass');},hurt(){this.burst(.7,.16,3800,500);}};

/* ───────── 状態 ───────── */
const P={pos:V(0,EYE,84),yaw:0,pitch:0,roll:0,spd:0,thr:.2,q:new THREE.Quaternion(),f:V(0,0,-1),v:V(),hp:100,ammo:200,rel:0,cd:0,air:false,ctrl:false,safe:false,hitT:9,bomb:0,scope:false,auto:null};
const aim={x:0,y:0},keys={},inp={fire:false,boost:false};
const CH0=4;const G={mode:'title',stage:'fly',run:false,paused:false,t:0,trauma:0,white:0,whiteT:0,hurt:0,fade:0,fadeT:1,scope:0,slow:1,cine:null,music:0,ch:0,flak:0,wind:0,dogs:0,mark:null,stats:null,nokori:0};
const foes=[],pals=[],dogs=[],fires=[];let bombO=null,script=null;
const tv=V(),tv2=V(),tv3=V(),te=new THREE.Euler(),hq=new THREE.Quaternion();
for(const o of[[-34,4,-62],[38,9,-88],[-72,14,-120],[80,2,-46]]){const m=mkPlane(0);m.visible=false;world.add(m);pals.push({m,o:V(...o),p:V(),ph:rnd(0,6),up:true});}
for(let i=0;i<12;i++){const m=mkPlane(i%2);m.visible=false;world.add(m);dogs.push({m,a:rnd(0,6.3),r:rnd(700,1700),h:rnd(-260,420),w:rnd(.05,.09)*(random()<.5?1:-1),ph:i>>1,k:i%2,p:V()});}
{const m=new THREE.Mesh(mergeGeometries([paint(new THREE.CapsuleGeometry(.3,1.6,6,12).rotateX(PI/2),0x3a4037),box(.9,.04,.5,0,0,1.1,0x3a4037),box(.04,.9,.5,0,0,1.1,0x3a4037)]),planeMat);m.visible=false;world.add(m);G.bm=m;}

const shake=a=>{G.trauma=clamp(G.trauma+a,0,1);};
let subs=[],subT=0;let spk=null;const say=(n,t,d,a)=>{subs.push([n,t,d||max(2.2,t.length*.13),a]);},subBusy=()=>subs.length>0||subT>0;
function subTick(dt){subT-=dt;if(subT<=.25&&spk){spk.talk=0;spk=null;}if(subT<=0){const s=subs.shift();$('sub').textContent='';if(s){spk=s[3]||null;if(spk)spk.talk=1;const a=document.createElement('span');a.textContent=s[0];$('sub').append(a,s[1]);subT=s[2];if(G.stage==='fly')Snd.radio();}else subT=0;}}
function obj(t,s){$('obj').style.opacity=t?1:0;if(t){$('obj').children[0].textContent=t;$('obj').children[1].textContent=s||'';}}
const touch=matchMedia('(pointer:coarse)').matches;if(touch){$('touch').hidden=false;document.body.classList.add('tch');$('keys').innerHTML=[['画面をなぞる','操縦と照準'],['射撃','撃つ・発艦の加速・爆弾投下'],['照準','爆撃照準器'],['横向き','がおすすめ']].map(a=>`<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join('');}
let hintS='';function hint(k,t){const s=k?k+'|'+t:'';if(s===hintS)return;hintS=s;const h=$('hint');h.hidden=!k;h.textContent='';if(k){const b=document.createElement('kbd');b.textContent=k;h.append(b,t);}}
const K=(a,b)=>touch?b:a;

function hurt(d){if(P.safe||!P.ctrl||G.cine)return;P.hp-=d;P.hitT=0;G.hurt=min(1,G.hurt+.28);shake(.35);Snd.hurt();G.stats.dmg+=d;if(P.hp<70&&random()<.45)crack();if(P.hp<=0)die();}
function die(){P.ctrl=false;P.hp=0;G.dead=0;boom(P.pos.clone().addScaledVector(P.f,14),2,P.v);Snd.boom(1);shake(1);script=(function*(){let t=0;while(t<2.2){t+=yield;P.pitch=max(-1.2,P.pitch-.012);G.hurt=1;}G.fadeT=0;yield*wait(.8);G.run=false;show('dead');unlock();})();}

/* ───────── 敵戦闘機 ───────── */
function addFoe(p,delay=0){const m=mkPlane(1);world.add(m);foes.push({m,p:p.clone(),d:tv.subVectors(P.pos,p).normalize().clone(),s:120,hp:4,mode:'cross',t:rnd(2,5)+delay,ph:rnd(0,6),ox:rnd(-1,1),oy:rnd(-.4,.6),dist:rnd(190,340),cd:0,bank:0});}
function clearFoes(){for(const f of foes)world.remove(f.m);foes.length=0;}
function foeTick(f,dt){f.t-=dt;f.ph+=dt;
  if(f.mode==='dying'){f.d.y-=dt*.35;f.d.normalize();f.bank+=dt*5;f.p.addScaledVector(f.d,f.s*dt);if(random()<dt*40){puff(jit(f.p,1),{k:1,v:tv.copy(f.d).multiplyScalar(f.s*.4).clone(),l:rnd(1,1.8),s0:2,s1:9});}
    if(f.t<=0||f.p.y<6){f.p.y<30?splash(f.p.setY(1),1.2):boom(f.p,1.7,tv.copy(f.d).multiplyScalar(40).clone());Snd.boom(clamp(260/f.p.distanceTo(P.pos),.1,.7));f.gone=true;}
  }else{
    tv.subVectors(P.pos,f.p);const D=tv.length(),right=tv2.crossVectors(P.f,UP).normalize();
    if(f.mode==='cross'){const g=tv3.copy(P.pos).addScaledVector(P.f,f.dist).addScaledVector(right,f.ox*120+sin(f.ph*.9)*80).addScaledVector(UP,f.oy*70+cos(f.ph*.7)*40);
      const away=g.distanceTo(f.p);g.addScaledVector(P.f,160);f.want=g.sub(f.p).normalize().clone();f.s=lerp(f.s,clamp(P.spd*(tv.dot(P.f)>-f.dist?.9:1.12)+away*.04,85,210),dt*1.5);
      if(f.t<=0){if(foes.filter(o=>o.mode==='attack').length<2+(G.ch-CH0>=3)){f.mode='attack';f.t=7;}else f.t=2;}}
    else{f.want=tv3.copy(tv).divideScalar(D).clone();f.s=lerp(f.s,125,dt);const al=f.d.dot(f.want);f.cd-=dt;
      if(al>.975&&D<1000&&D>120&&f.cd<=0){f.cd=.1;f.n=(f.n||0)+1;if(f.n%22<11){const v=tv3.copy(P.pos).addScaledVector(P.v,D/620).sub(f.p).normalize();v.x+=rnd(-.013,.013);v.y+=rnd(-.013,.013);v.z+=rnd(-.013,.013);shoot(f.p,v.multiplyScalar(620),true,2);puff(tv.copy(f.p).addScaledVector(f.d,5),{k:2,l:.05,s0:1.4,s1:1.8});}}
      if(D<140||f.t<=0){f.mode='cross';f.t=rnd(4,8);f.ox=rnd(-1,1);f.oy=rnd(-.3,.8);f.dist=rnd(180,350);}}
    const ang=f.d.angleTo(f.want),r=min(1,1.25*dt/max(ang,1e-4));const side=tv.crossVectors(f.d,f.want).y;f.d.lerp(f.want,r).normalize();if(f.p.y<110&&f.d.y<.1){f.d.y+=dt*2;f.d.normalize();}
    f.bank=lerp(f.bank,clamp(side*4,-1.35,1.35),dt*3);f.p.addScaledVector(f.d,f.s*dt);
    if(f.hp<3&&random()<dt*22)puff(f.p,{k:0,l:1.6,s0:1.2,s1:5,a:.6,c:[.08,.08,.09]});
  }
  f.m.position.copy(f.p);f.m.lookAt(tv.copy(f.p).sub(f.d));f.m.rotateZ(-f.bank);f.m.prop.rotation.z+=dt*30;}
function killFoe(f){f.mode='dying';f.t=rnd(1.2,2.6);boom(f.p,1.1,tv.copy(f.d).multiplyScalar(f.s*.7).clone());Snd.boom(clamp(300/f.p.distanceTo(P.pos),.2,.9));shake(clamp(60/f.p.distanceTo(P.pos),.04,.4));G.stats.kills++;G.kill=(G.kill||0)+1;G.pop=.8;
  if(random()<.4&&subs.length<1)say(...pick([['ナギ','いいぞ、火を噴いた！'],['ロウ隊長','見事だ、ツバメ七番'],['ナギ','一機落ちていく！'],['ロウ隊長','その調子だ、手を緩めるな']]));}

/* ───────── 場面 ───────── */
function*wait(s){while(s>0)s-=yield;}
function*until(f,lim=1e9){let t=0;while(!f()&&t<lim)t+=yield;}
function*whiteout(fn){G.whiteT=1;yield*wait(1.5);fn();yield*wait(.35);G.whiteT=0;}
function place(y,pit=0){P.pos.y=y;P.pitch=pit;P.roll=0;aim.x=aim.y=0;}
function placeFleet(dist){const f=V(-sin(P.yaw),0,-cos(P.yaw));fleet.position.copy(P.pos).addScaledVector(f,dist).setY(0);fleet.rotation.y=P.yaw+rnd(-.35,.35);fleet.visible=true;cvE.position.set(0,0,0);cvE.rotation.set(0,0,0);cvE.sunk=0;fires.length=0;home.visible=false;fleet.updateMatrixWorld(true);}
function spawnWave(n){const r=V().crossVectors(P.f,UP).normalize();for(let i=0;i<n;i++)addFoe(P.pos.clone().addScaledVector(P.f,1000+i*90).addScaledVector(r,(i-n/2)*170).add(V(0,rnd(40,260),0)),i*.7);}
function*fight(total,at,title){let made=0;G.kill=0;while(G.kill<total){const live=foes.filter(f=>f.mode!=='dying').length;if(live<at-1&&made<total||made===0){const n=min(at-live,total-made);spawnWave(n);made+=n;}
    obj(title,`敵戦闘機を撃墜せよ　残り ${total-G.kill}`);yield;}}
function basePlane(){P.air=true;P.ctrl=true;P.hp=max(P.hp,100);P.ammo=200;P.rel=0;P.scope=false;for(const m of pals)if(m.up)m.p.copy(P.pos).add(tv.copy(m.o).applyAxisAngle(UP,P.yaw));}
function*bombRun(name,fk){
  let tries=0;
  while(true){fleet.visible&&0;yield*whiteout(()=>{P.pos.y=0;placeFleet(1750);place(2250,-.12);P.spd=105;cloudA=.4;envMap();P.bomb=1;P.hp=max(P.hp,75);});
    G.flak=fk;G.mark='ship';obj('急降下爆撃',`敵空母「${name}」を沈めよ`);let hintT=0,done=null;
    if(!tries)say('ロウ隊長','見えた、敵空母だ。機首を下げろ、真上から落とす');else say('ナギ','もう一度だ。中央に甲板を合わせて！');
    G.bombRes=null;let low=0;
    while(true){const dt=yield;hintT+=dt;
      if(G.bombRes==='hit'){done=true;break;}
      const dz=P.bomb>0;
      if(dz&&!P.scope)hint(K('右クリック / E','照準'),'照準器をのぞき、敵空母へ急降下');
      else if(dz&&P.scope)hint(P.inR?K('左クリック / Space','射撃'):null,'今だ、投下！');else hint(null);
      if(P.pos.y<330||(!dz&&G.bombRes==='miss')){low+=dt;if(low>.1&&P.scope)P.scope=false;if(low>2.6&&!bombO){break;}}
      if(P.pos.y>500&&dz&&tv.subVectors(P.pos,fleet.position).setY(0).dot(P.f)>1500)break;}
    hint(null);P.scope=false;
    if(done)break;tries++;G.flak=0;say('ナギ',G.bombRes==='miss'?'外れた！　雲の上に戻って、もう一度狙おう':'投下できず。上昇してやり直そう');yield*wait(1.2);}
  G.mark=null;G.flak=0;obj(null);}
function*shipCine(big){ // 命中を外から見る
  const s=fleet.position.clone(),a=P.yaw+.9;G.cine=t=>{const an=a+t*.09;cam.position.set(s.x+sin(an)*330,54+t*7,s.z+cos(an)*330);cam.lookAt(s.x,42+t*5,s.z);cam.fov=46;};G.cineT=0;P.safe=true;P.auto={pitch:.28};
  P.pos.y=max(P.pos.y,190);P.pitch=.1;P.spd=130;clearFoes();
  const pt=(z,x=0)=>cvE.localToWorld(V(x,DECK+2,z));
  G.slow=.5;Snd.boom(1);boom(pt(10),7);shake(.7);fires.push({z:10,x:0,s:7},{z:-40,x:4,s:4});yield*wait(.9);G.slow=1;
  for(const z of big?[-50,46,-84,70,0]:[-46,50,84]){boom(pt(z,rnd(-8,8)),rnd(5,big?10:7));Snd.boom(.9);shake(.5);fires.push({z,x:rnd(-8,8),s:rnd(4,7)});cvE.sunk+=.25;yield*wait(rnd(.45,.8));}
  yield*wait(1.6);G.cine=null;P.safe=false;P.auto=null;G.fade=0;}
const chapters=[
 function*(){yield*I.film();},function*(){yield*I.brief();},function*(){yield*I.hang();},function*(){yield*I.deck();},
 function*(){ // 発艦前の点検と発艦
  I.leave();toFly();setPal('day');P.pos.set(0,EYE,84);P.yaw=P.pitch=P.roll=0;P.spd=0;P.thr=0;P.air=false;P.ctrl=false;home.visible=true;fleet.visible=false;moodT=mood=0;applyMood();cloudA=1;I.ex=1;deckPlanes(false);G.launch=0;me.ps=0;ck.eng=0;
  for(const p of pals){p.up=true;p.m.visible=true;p.p.set(p.o.x*4,190+p.o.y*6,-700+p.o.z*4);}G.fade=0;G.fadeT=1;yield*wait(.8);
  say('ナギ','後席、乗ったぞ。無線の確認だ。聞こえるか、カイ');say('カイ','よく聞こえる');obj('発艦前点検','操縦桿を左右に動かす');hint(K('マウス / 矢印','左側をなぞる'),'左右いっぱいに');
  let a=0,b=0;yield*until(()=>{a=max(a,aim.x);b=min(b,aim.x);return a>.5&&b<-.5;});Snd.click();say('ナギ','補助翼、左右よし');obj('発艦前点検','操縦桿を前後に動かす');hint(K('マウス / 矢印','左側をなぞる'),'上下いっぱいに');a=b=0;aim.y=0;yield*until(()=>{a=max(a,aim.y);b=min(b,aim.y);return a>.5&&b<-.5;});Snd.click();say('ナギ','昇降舵もよし。……エンジン、いこう');
  obj('始動','エンジンをかける');hint(K('左クリック / W','射撃'),'始動');inp.fire=false;yield*until(()=>inp.fire||keys.KeyW);hint(null);obj(null);inp.fire=false;keys.KeyW=false;Snd.motor(0);Snd.burst(.5,.5,300,90);ck.eng=1;let t0=0;
  while(t0<3.2){const dt=yield;t0+=dt;P.thr=.3*smooth(.3,2.6,t0);shake(t0<1.6?.05:0);if(t0<2.4&&random()<.55)for(const s of[-1,1])puff(V(s*.85,DECK+1.5,81.2),{k:0,v:V(s*2,.8,5+rnd(0,3)),l:rnd(1,2.2),s0:.3,s1:rnd(1.2,2.8),a:.55,c:[.32,.33,.36]});}
  say('管制','ツバメ七番、こちらハルシオン管制。発艦を許可する');say('ナギ','いつでもどうぞ');obj('発艦','スロットルを全開にして飛び立て');
  let held=0;while(P.pos.z>-124){const dt=yield;const on=inp.fire||keys.KeyW||inp.boost;hint(on||P.spd>45?null:K('左クリック / W','射撃'),'押し続けて加速');
    P.thr=lerp(P.thr,on?1:.3,dt*1.6);P.spd=max(0,P.spd+(on?13.5*P.thr:-4)*dt);P.pos.z-=P.spd*dt;P.shk=P.spd/75;}
  hint(null);P.shk=0;P.air=true;P.ctrl=true;P.spd=max(P.spd,62);P.auto={pitch:.2};inp.fire=false;yield*wait(2.6);P.auto=null;
  obj('編隊合流','ロウ隊長に続いて雲の上へ');G.mark='pals';say('ロウ隊長','全機、よく上がった。雲の上で隊形を組む');hint(K('マウス / 矢印','左側をなぞる'),'操縦。機首が照準を追います');
  yield*wait(6);hint(null);say('ナギ','静かな海だ。こんな朝に戦争とはね');say('ロウ隊長','敵の空母は二隻。どちらも今日、沈めて帰る');
  yield*until(()=>P.pos.y>640&&!subs.length&&subT<=0,30);G.mark=null;},
 function*(){ // 空戦
  G.music=.7;yield*whiteout(()=>{P.pos.x=P.pos.z=0;place(1950,.03);P.spd=105;home.visible=false;fleet.visible=false;cloudA=1;setPal('day');basePlane();for(const p of pals)p.up=p.m.visible=true;});
  G.dogs=1;G.music=1;say('ロウ隊長','上だ！　太陽の中から敵機！');say('ナギ','囲まれてる、右も左も！');obj('空戦','敵戦闘機を撃墜せよ');
  hint(K('左クリック / Space','射撃'),'撃つ。小さな輪を狙うと当たります');const F=fight(9,4,'空戦');let t=0,r=F.next();while(!r.done){const dt=yield;t+=dt;if(t>7)hint(null);
    if(t>14&&pals[3].up){const p=pals[3];p.up=false;p.fall=3;boom(p.p,1.4,P.v.clone());Snd.boom(.6);say('ツバメ九番','メーデー、メーデー！　翼をやられた！');}r=F.next(dt);}
  hint(null);obj(null);say('ロウ隊長','道は開いた。爆撃隊、続け！');yield*wait(3);G.dogs=0;clearFoes();},
 function*(){basePlane();G.music=1;moodT=.35;for(const p of pals)p.m.visible=p.up;yield*bombRun('グリムホルン',1);yield*shipCine(false);say('ロウ隊長','命中！　一隻目、炎上中だ！');yield*wait(1);},
 function*(){ // 被弾して低空
  basePlane();G.music=1;moodT=1;if(!fleet.visible){P.pos.y=0;placeFleet(-600);place(420,.1);for(let z=-80;z<90;z+=40)fires.push({z,x:0,s:6});cvE.sunk=1;}
  P.spd=110;say('ナギ','後ろに二機、来る……ぐっ！');yield*wait(2.4);P.hp=62;P.hitT=0;crack();crack();G.hurt=1;shake(1);Snd.boom(.8);G.burn=1;say('ナギ','エンジンに被弾！　燃えてる！');say('ロウ隊長','爆弾を積み直している機がまだいる。上がれるか、七番');say('ナギ','飛べるさ。前の連中をどけてくれれば');
  G.flak=.5;G.dogs=1;yield*fight(8,4,'炎の中を抜ける');obj(null);G.flak=0;say('ロウ隊長','二隻目が煙幕に入る。残った爆弾はお前だけだ');yield*wait(4);G.dogs=0;clearFoes();},
 function*(){basePlane();G.burn=.6;G.music=1;moodT=1;yield*bombRun('ヴォルカノス',1.9);yield*shipCine(true);},
 function*(){ // 帰還
  G.music=.35;G.burn=.25;P.ctrl=false;P.safe=true;G.flak=0;clearFoes();yield*whiteout(()=>{place(900,.02);P.spd=100;fleet.visible=false;fires.length=0;cloudA=.8;moodT=mood=.45;applyMood();envMap();me.ps=1;for(const p of pals){p.m.visible=p.up;p.p.copy(P.pos).add(tv.copy(p.o).applyAxisAngle(UP,P.yaw));}});
  G.cineT=0;G.cine=t=>{const a=P.yaw-1.9+t*.13;cam.position.copy(P.pos).add(tv.set(sin(a)*17,2.5+t*.28,cos(a)*17));cam.lookAt(tv.copy(P.pos).addScaledVector(P.f,2));cam.fov=44;};
  say('ロウ隊長','二隻とも沈んだ。全機、帰るぞ');say('ナギ','エンジン、あと少しだけもってくれよ');say('管制','ツバメ七番、甲板は空けてある。おかえり');yield*wait(12);G.fadeT=0;yield*wait(1.2);finish();}
];
function toFly(){G.stage='fly';G.camF=null;G.film=false;$('ttl').classList.remove('on');}
function placeMe(){P.pos.set(0,EYE,84);P.yaw=P.pitch=P.roll=0;P.spd=0;P.thr=0;P.q.identity();me.ps=0;}
function deckPlanes(film){for(const s of spots){s.m.visible=true;s.start=!film&&(s===spots[0]||s===spots[2]);if(film){s.m.ps=0;}}}
const glowT=cv(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.6)');g.addColorStop(.4,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);}),blobT=cv(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.35,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
const I=makeIntro({world,cam,G,P,U,say,subBusy,obj,hint,keys,inp,Snd,puff,V,DECK,opt,wait,until,K,me,setPal,sun,SUN,skyMat,decalDark,home,fleet,spots,homeEsc,deckPlanes,placeMe,EYE,camF,glowT,blobT,baseFov:()=>base0()});I.capture(renderer);
function startCh(i){G.ch=i;G.run=true;G.paused=false;G.mode='play';clearFoes();shots.length=0;subs=[];subT=0;fires.length=0;hint(null);bombO=null;G.bm.visible=false;P.safe=false;P.auto=null;P.shk=0;P.hp=100;P.scope=false;P.bomb=0;G.cine=null;G.mark=null;G.flak=0;G.dogs=0;G.burn=0;G.slow=1;G.hurt=0;G.whiteT=0;G.fade=0;G.fadeT=1;aim.x=aim.y=0;inp.fire=inp.boost=false;P.ammo=200;P.rel=0;clearCracks();
  I.reset();const f=i-CH0;if(f>=0){toFly();I.leave();}if(f>1)for(const p of pals)p.up=p!==pals[3];if(f>0){setPal('day');I.ex=1;ck.eng=1;P.air=true;P.pos.y=max(P.pos.y,600);P.pitch=0;P.spd=100;home.visible=false;}if(f>=3){mood=moodT=1;applyMood();envMap();}else if(f===2){mood=moodT=.2;applyMood();}
  script=(function*(){for(let k=i;k<chapters.length;k++){G.ch=k;yield*chapters[k]();}})();show(null);$('ui').hidden=false;document.body.classList.add('playing');Snd.init();Snd.vol();}
function newGame(i=0){G.stats={kills:0,shots:0,hits:0,bombs:0,dmg:0,retry:0,time:0};startCh(i);}
function finish(){const s=G.stats,ac=s.shots?s.hits/s.shots:0;let sc=100-max(0,s.bombs-2)*8-s.retry*12-s.dmg*.06-max(0,s.time-540)*.03+ac*25;const r=sc>=98?'特等':sc>=82?'一等':sc>=62?'二等':'三等';$('rank').textContent=r;
  $('rows').replaceChildren(...[['撃墜',s.kills+' 機'],['命中率',Math.round(ac*100)+' %'],['投下した爆弾',s.bombs+' 発'],['やり直し',s.retry+' 回'],['時間',floor(s.time/60)+' 分 '+floor(s.time%60)+' 秒']].map(a=>{const t=document.createElement('tr');for(const v of a){const d=document.createElement('td');d.textContent=v;t.append(d);}return t;}));G.run=false;show('res');unlock();}
function show(id){for(const i of['title','pause','dead','res'])$(i).hidden=i!==id;if(id){$('ui').hidden=true;document.body.classList.remove('playing');}Snd.vol();}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock();};
const lock=()=>{if(!touch)try{const p=$('hud').requestPointerLock();p?.catch?.(()=>{});}catch{}};$('skip').onclick=()=>{if(G.film){startCh(1);lock();}};
function pause(v){if(!G.run||G.mode!=='play'||G.paused===v)return;G.paused=v;show(v?'pause':null);if(v)unlock();else{$('ui').hidden=false;document.body.classList.add('playing');if(!G.film)lock();}}
$('start').onclick=()=>{saveOpt();newGame(0);};$('quick').onclick=()=>{saveOpt();newGame(CH0);lock();};$('again').onclick=()=>{newGame(CH0);lock();};$('retry').onclick=()=>{G.stats.retry++;startCh(G.ch);lock();};$('resume').onclick=()=>pause(false);$('pbtn').onclick=()=>pause(true);$('recp').onclick=()=>{if(G.ch>=CH0)G.stats.retry++;startCh(G.ch);lock();};
$('full').onclick=()=>{const d=document;if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen?.().catch(()=>{});};

/* ───────── 入力 ───────── */
let locked=false,lockAt=0;document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(locked&&!l&&G.run&&!G.paused)pause(true);locked=l;});
const hud=$('hud');
function trig(v){inp.fire=v;if(v)I.pressed=true;if(v&&P.scope&&P.ctrl)drop();}
function sight(){if(G.mark==='ship'&&P.bomb>0&&P.ctrl){P.scope=!P.scope;Snd.click();}}
hud.addEventListener('pointermove',e=>{const wk=G.stage==='in'||G.stage==='deck';if(wk){if(e.pointerType==='touch'){if(e.pointerId===tid){const s=52;I.W.jx=clamp((e.clientX-tx)/s,-1,1);I.W.jy=clamp(-(e.clientY-ty)/s,-1,1);}else if(e.pointerId===lid){I.W.mx+=(e.clientX-lx)*.0052;I.W.my+=(e.clientY-ly)*.0052;lx=e.clientX;ly=e.clientY;}}else{const k=locked?.0021:.0032,q=v=>Math.abs(v)>160?0:v;I.W.mx+=q(e.movementX)*k;I.W.my+=q(e.movementY)*k;}return;}
  if(e.pointerType==='touch'){if(e.pointerId===tid){const s=min(W,H)*.2;aim.x=clamp((e.clientX-tx)/s,-1,1);aim.y=clamp(-(e.clientY-ty)/s,-1,1)*(opt.inv?-1:1);}return;}
  G.keyMode=false;if(locked){aim.x=clamp(aim.x+e.movementX*.0026,-1,1);aim.y=clamp(aim.y-e.movementY*.0032*(opt.inv?-1:1),-1,1);}else{aim.x=clamp((e.clientX/W-.5)*2.4,-1,1);aim.y=clamp(-(e.clientY/H-.5)*2.4,-1,1)*(opt.inv?-1:1);}});
hud.addEventListener('pointerleave',()=>{if(!locked&&!touch){aim.x=aim.y=0;}});
let tid=null,tx=0,ty=0,lid=null,lx=0,ly=0;
hud.addEventListener('pointerdown',e=>{const wk=G.stage==='in'||G.stage==='deck';if(wk){if(e.pointerType==='touch'){if(e.clientX<W*.42&&tid===null){tid=e.pointerId;tx=e.clientX;ty=e.clientY;}else if(lid===null){lid=e.pointerId;lx=e.clientX;ly=e.clientY;}}else{if(!locked)lock();I.pressed=true;}return;}
  if(e.pointerType==='touch'){if(tid===null){tid=e.pointerId;tx=e.clientX;ty=e.clientY;}return;}if(e.button===0)trig(true);if(e.button===2)sight();});
addEventListener('pointerup',e=>{if(e.pointerId===lid)lid=null;if(e.pointerId===tid){tid=null;aim.x=aim.y=0;I.W.jx=I.W.jy=0;}if(e.pointerType!=='touch'&&e.button===0)inp.fire=false;});addEventListener('pointercancel',e=>{if(e.pointerId===lid)lid=null;if(e.pointerId===tid){tid=null;aim.x=aim.y=0;I.W.jx=I.W.jy=0;}inp.fire=inp.boost=false;});
addEventListener('contextmenu',e=>e.preventDefault());
const hold=(id,f)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);f(true);});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>f(false));};
hold('tf',trig);hold('ts',v=>v&&sight());hold('tb',v=>inp.boost=v);
addEventListener('keydown',e=>{if(!G.run)return;if(/^(Arrow|Space)/.test(e.code)&&!G.paused)e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(e.code==='KeyP')pause(!G.paused);if(e.code==='Escape')pause(true);if(G.paused)return;if(e.code==='Space')trig(true);if(e.code==='KeyE'){I.pressed=true;sight();}if(e.code==='KeyR'&&P.ammo<200&&!P.rel){P.rel=1.8;Snd.click();}if(e.key==='Shift')inp.boost=true;});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space')inp.fire=false;if(e.key==='Shift')inp.boost=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;inp.fire=inp.boost=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});

/* ───────── 爆弾 ───────── */
const g0=9.8,impact=V();
function predict(){const vy=P.v.y,h=P.pos.y-DECK,t=(vy+sqrt(vy*vy+2*g0*max(h,0)))/g0;impact.set(P.pos.x+P.v.x*t,DECK,P.pos.z+P.v.z*t);return t;}
function onDeck(p,m=0){const l=cvE.worldToLocal(tv.copy(p));return abs(l.x)<18+m&&abs(l.z)<126+m;}
function drop(){if(P.bomb<1||bombO)return;P.bomb=0;G.stats.bombs++;const t=predict();const e=max(0,P.pos.y-350)*.045;bombO={p:P.pos.clone().add(V(0,-3,0)),v:P.v.clone()};bombO.v.x+=rnd(-1,1)*e/t;bombO.v.z+=rnd(-1,1)*e/t;G.bm.visible=true;Snd.click();shake(.2);inp.fire=false;say('ナギ','投下！　引き起こして！');}

/* ───────── 毎フレームの更新 ───────── */
let flakT=0,boomT=0;
function update(rdt){
  const dt=rdt*G.slow;G.t+=dt;U.uT.value=G.t;
  ageParts(dt);
  if(script){const r=script.next(dt);if(r.done)script=null;}
  subTick(rdt);if(G.stats&&P.ctrl&&G.stage==='fly')G.stats.time+=rdt;
  if(abs(mood-moodT)>.001){mood+=clamp(moodT-mood,-dt*.12,dt*.12);applyMood();}
  // 甲板の機体
  if(home.visible){for(const s of spots)s.m.spin(dt,s.start);if(G.launch){if(G.launch===1){lz=16;launch.sp=0;launch.visible=true;launch.ps=1;launch.y=0;G.launch=2;}launch.sp+=11*dt;lz-=launch.sp*dt;if(lz<-118)launch.y+=(4+launch.y*.35)*dt;launch.position.set(-1.5,ME_Y+launch.y,lz);launch.rotation.set(launch.y>0?.12:lerp(ME_A,.02,smooth(8,34,launch.sp)),0,0);launch.spin(dt,1);if(lz<-1400)G.launch=0;}else launch.visible=false;}else launch.visible=false;
  if(G.stage!=='fly'){I.tick(dt);if(G.stage==='film'){U.uT.value=G.t;}const l=1-exp(-rdt*3);G.white=lerp(G.white,G.whiteT,1-exp(-rdt*4));G.fade=lerp(G.fade,G.fadeT,1-exp(-rdt*4));G.hurt=0;G.scope=0;G.trauma=max(0,G.trauma-rdt*1.3);return;}
  if(home.visible&&P.pos.z>-300)I.tick(dt);else for(const a of I.deckM)a.root.visible=false;
  // 操縦
  const kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*(opt.inv?-1:1);
  if(kx||ky){aim.x=clamp(aim.x+kx*dt*2.4,-1,1);aim.y=clamp(aim.y+ky*dt*2.4,-1,1);}else if(locked||G.keyMode){const d=exp(-dt*(P.scope?1.4:.75));aim.x*=d;aim.y*=d;}
  if(kx||ky)G.keyMode=true;
  if(P.air){const sc=P.scope?.38:1;let yr=0,pr=0;const cv3=v=>v*(.45+.55*abs(v));
    if(P.ctrl&&!P.auto){yr=-cv3(aim.x)*.82*sc;pr=cv3(aim.y)*.74*sc;}
    if(P.auto){pr=clamp((P.auto.pitch-P.pitch)*1.6,-.6,.6);if(P.ctrl)yr=-aim.x*.4;}
    // 照準器の軽い補助
    if(P.scope){predict();P.disp=max(0,P.pos.y-350)*.045;const l=cvE.worldToLocal(tv.copy(impact));P.inR=onDeck(impact,-4)&&P.pos.y<1150&&P.pitch<-.5;
      const c=fleet.position,d1=tv2.subVectors(c,P.pos),d2=tv3.subVectors(impact,P.pos),a=d1.angleTo(d2);if(a<.35){const y1=Math.atan2(-d1.x,-d1.z),y2=Math.atan2(-d2.x,-d2.z);let dy=y1-y2;dy=Math.atan2(sin(dy),cos(dy));const p1=Math.asin(d1.y/d1.length()),p2=Math.asin(d2.y/d2.length());const m=touch?.9:.55;yr+=clamp(dy*m,-.3,.3);pr+=clamp((p1-p2)*m,-.3,.3);}}else P.inR=false;
    // 海面回避
    const loss=P.spd/1.05*(1-cos(min(0,P.pitch))),low=P.pos.y-45<loss*1.25&&P.pitch<.12;P.pull=low&&P.pitch<-.25;if(low)pr=max(pr,1.05);
    if(P.pos.y>3300)pr=min(pr,-.25);
    P.pr=lerp(P.pr||0,pr,min(1,dt*5));P.yr=lerp(P.yr||0,yr,min(1,dt*5));
    P.pitch=clamp(P.pitch+P.pr*dt,-1.42,1.1);P.yaw+=P.yr*dt;P.roll=lerp(P.roll,clamp(P.yr*1.35,-1.1,1.1),min(1,dt*3.2));
    const bst=inp.boost&&P.ctrl?42:0,tg=98+bst-sin(P.pitch)*(P.scope?22:52);P.spd+=(tg-P.spd)*dt*.7;P.thr=lerp(P.thr,bst?1:.65,dt*2);
  }
  P.q.setFromEuler(te.set(P.pitch,P.yaw,P.roll,'YXZ'));P.f.set(0,0,-1).applyQuaternion(P.q);P.v.copy(P.f).multiplyScalar(P.spd);if(P.air)P.pos.addScaledVector(P.v,dt);P.pos.y=max(P.pos.y,P.air?8:0);
  // 射撃
  P.cd-=dt;if(P.rel>0){P.rel-=dt;if(P.rel<=0){P.rel=0;P.ammo=200;Snd.click();}}
  G.gx=aim.x*.2*(P.scope?0:1);G.gy=aim.y*.15*(P.scope?0:1);P.firing=false;
  if(inp.fire&&P.ctrl&&P.air&&!P.scope&&!P.auto&&!P.rel){P.firing=true;if(P.cd<=0){P.cd=.055;P.ammo--;G.stats.shots++;const s=P.ammo%2?1:-1;
      const o=tv.set(s*.6,-1.1,-9).applyQuaternion(P.q).add(P.pos).clone(),d=V(0,0,-1).applyEuler(te.set(G.gy,-G.gx,0,'YXZ')).applyQuaternion(P.q);
      let best=.06;const base=d.clone();for(const f of foes){if(f.mode==='dying')continue;const T=f.p.distanceTo(P.pos)/820,l=tv2.copy(f.p).addScaledVector(f.d,f.s*T).addScaledVector(P.v,-T).sub(P.pos).normalize(),a=base.angleTo(l);if(a<best){best=a;d.copy(l);}}
      // 弾は自機の速度を引き継ぐ
      d.x+=rnd(-.0035,.0035);d.y+=rnd(-.0035,.0035);shoot(o,d.multiplyScalar(820).add(P.v),false,1.5);puff(o,{k:2,v:P.v,l:.045,s0:rnd(.7,1.2),s1:1.5,d:0});flash.intensity=opt.calm?.6:2.4;shake(.045);Snd.gun();if(P.ammo<=0){P.rel=2;}}}
  flash.intensity*=exp(-rdt*28);
  // 弾
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.l-=dt;const L=s.v.length()*dt;let dead=s.l<=0||s.p.y<0;
    if(!dead){tv.copy(s.v).normalize();if(!s.foe){for(const f of foes){if(f.mode==='dying')continue;tv2.subVectors(f.p,s.p);const k=clamp(tv2.dot(tv),0,L);if(tv2.addScaledVector(tv,-k).lengthSq()<81){f.hp--;G.stats.hits++;G.hm=.12;puff(jit(f.p,1.5),{k:2,v:tv.copy(f.d).multiplyScalar(f.s).clone(),l:.12,s0:1.6,s1:3.2,d:0});if(f.hp<=0)killFoe(f);dead=true;break;}}}
      else{tv2.subVectors(P.pos,s.p);const k=clamp(tv2.dot(tv),0,L);if(tv2.addScaledVector(tv,-k).lengthSq()<16){hurt(4);dead=true;}}}
    if(dead)shots.splice(i,1);else s.p.addScaledVector(s.v,dt);}
  // 敵味方
  for(let i=foes.length-1;i>=0;i--){const f=foes[i];foeTick(f,dt);if(f.gone){world.remove(f.m);foes.splice(i,1);}}
  for(const p of pals){if(!p.m.visible)continue;p.ph+=dt;if(!p.up){p.fall-=dt;tv.copy(P.f).multiplyScalar(80).y-=60;p.p.addScaledVector(tv,dt);p.m.position.copy(p.p);p.m.rotateZ(dt*4);if(random()<dt*40)puff(p.p,{k:1,v:V(0,8,0),l:1.6,s0:2,s1:10});if(p.fall<0){boom(p.p,2);p.m.visible=false;}continue;}
    const tgt=tv.copy(p.o);if(G.ch<=CH0&&P.pos.y<500){tgt.multiplyScalar(3);tgt.y+=60;}if(P.scope||P.pitch<-.5){tgt.x*=2.4;}if(G.dogs){tgt.x*=2+sin(p.ph*.5);tgt.y+=sin(p.ph*.8)*30;tgt.z*=2;}
    tgt.x+=sin(p.ph*.6)*3;tgt.y+=sin(p.ph*.9)*2;tgt.applyEuler(te.set(P.pitch*.9,P.yaw,0,'YXZ')).add(P.pos);if(tgt.y<60)tgt.y=60;p.p.addScaledVector(P.f,P.spd*dt);const b=tv2.subVectors(tgt,p.p);const lx=b.dot(tv3.set(1,0,0).applyAxisAngle(UP,P.yaw));p.p.addScaledVector(b,min(1,dt*(P.air?.9:0)));if(!P.air)p.p.z-=0;
    p.m.position.copy(p.p);p.m.rotation.set(P.pitch*.9,P.yaw,clamp(-lx*.02,-.8,.8)+P.roll*.5+sin(p.ph*.7)*.05,'YXZ');p.m.prop.rotation.z+=dt*30;}
  for(const d of dogs){d.m.visible=!!G.dogs;if(!G.dogs)continue;d.a+=d.w*dt;const a=d.a+(d.k?.05*Math.sign(d.w):0),r=dogs[d.ph*2].r,h=dogs[d.ph*2].h,w=dogs[d.ph*2].w;d.a=d.k?dogs[d.ph*2].a:d.a;
    d.p.set(P.pos.x+cos(a)*r,max(150,P.pos.y+h+sin(a*3+d.ph)*90),P.pos.z+sin(a)*r);d.m.position.copy(d.p);d.m.rotation.set(0,-a+(w>0?PI:0),w>0?.7:-.7,'YXZ');
    if(!d.k&&random()<dt*5){const t=dogs[d.ph*2+1].p;shoot(d.p,tv.subVectors(t,d.p).normalize().multiplyScalar(500).clone(),null,.8);}}
  if(G.dogs){boomT-=dt;if(boomT<0){boomT=rnd(1.5,4);const a=P.yaw+PI+rnd(-.9,.9),r=rnd(700,1600);const p=V(P.pos.x+sin(a)*r,P.pos.y+rnd(-150,300),P.pos.z+cos(a)*r);boom(p,1.8);Snd.boom(.18);}}
  // 高射砲
  if(G.flak&&P.ctrl){flakT-=dt;if(flakT<=0){flakT=rnd(.1,.42)/G.flak;const near=random()<.1;const p=tv.copy(P.pos).addScaledVector(P.f,near?rnd(30,60):rnd(110,520)).add(V(rnd(-1,1)*(near?22:190),rnd(-1,1)*(near?18:120),rnd(-1,1)*(near?22:190))).clone();
      puff(p,{k:2,l:.1,s0:2,s1:7});for(let i=0;i<4;i++)puff(jit(p,3),{k:0,v:jit(V(),4),l:rnd(3,5.5),s0:3,s1:rnd(9,15),a:.8,c:[.03,.03,.035]});const D=p.distanceTo(P.pos);Snd.boom(clamp(50/D,.06,.5));if(D<75){shake(.3);if(D<42)hurt(5);}
      if(fleet.visible){const e=pick(esc);const o=e.getWorldPosition(V());o.y=12;const T=o.distanceTo(P.pos)/520;const v=tv.copy(P.pos).addScaledVector(P.v,T).sub(o).normalize();for(let i=0;i<3;i++)shoot(o,v.clone().add(V(rnd(-.03,.03),rnd(-.03,.03),rnd(-.03,.03))).multiplyScalar(520),true,4);}}}
  // 爆弾
  if(bombO){bombO.v.y-=g0*dt;bombO.p.addScaledVector(bombO.v,dt);G.bm.position.copy(bombO.p);G.bm.lookAt(tv.copy(bombO.p).sub(bombO.v));if(bombO.p.y<=DECK){const p=bombO.p.clone();bombO=null;G.bm.visible=false;if(onDeck(p,3))G.bombRes='hit';else{G.bombRes='miss';splash(p.setY(1),2.2);Snd.boom(.5);}}}
  // 火災
  for(const f of fires)if(random()<dt*16){const p=cvE.localToWorld(V(f.x+rnd(-4,4),DECK+1,f.z+rnd(-6,6)));puff(p,{k:1,v:V(rnd(2,8),rnd(12,24),rnd(-3,3)),l:rnd(1.2,2.2),s0:f.s*.9,s1:f.s*3,d:.3});if(random()<.5)puff(p,{k:0,v:V(rnd(6,12),rnd(16,30),0),l:rnd(6,9),s0:f.s*2,s1:f.s*8,a:.7,d:.12,c:[.025,.025,.028]});}
  if(cvE.sunk){cvE.rotation.z=lerp(cvE.rotation.z,cvE.sunk*.09,dt*.3);cvE.position.y=lerp(cvE.position.y,-cvE.sunk*5,dt*.12);}
  if(G.burn&&random()<rdt*34*G.burn){const o=tv.set(rnd(-.7,.5),-.95,-6.5).applyQuaternion(P.q).add(P.pos).clone();const v=P.v.clone().multiplyScalar(.965).addScaledVector(UP,2);puff(o,{k:1,v,l:rnd(.35,.7),s0:.35,s1:rnd(1,1.7),d:0,a:.8});}
  if(G.burn)flash.intensity=max(flash.intensity,(opt.calm?.25:.35+random()*.3)*G.burn);
  // 回復
  P.hitT+=dt;if(P.hitT>4&&P.ctrl)P.hp=min(100,P.hp+dt*11);
  const l=1-exp(-rdt*3);G.white=lerp(G.white,G.whiteT,1-exp(-rdt*4));G.fade=lerp(G.fade,G.fadeT,l);I.ex=lerp(I.ex,1,l);G.hurt=max(P.hp<35&&P.ctrl?.35:0,G.hurt-rdt*1.1);G.scope=lerp(G.scope,P.scope?1:0,1-exp(-rdt*10));G.trauma=max(0,G.trauma-rdt*1.3);G.hm=max(0,(G.hm||0)-rdt);G.pop=max(0,(G.pop||0)-rdt);if(G.cine)G.cineT+=dt;
}

/* ───────── 描画 ───────── */
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
function hudDraw(){hx.clearRect(0,0,W,H);document.body.classList.toggle('bars',(!!G.cine||!!G.film)&&G.mode==='play'&&G.run);$('gun').hidden=$('flt').hidden=P.scope||!!G.cine;$('obj').hidden=!!G.cine;const nf=G.stage!=='fly'||!P.air;if(nf)$('gun').hidden=$('flt').hidden=true;$('skip').hidden=!(G.film&&G.run);$('touch').hidden=!touch||G.stage==='film'||G.stage==='in'&&!I.W.on;if(touch){$('ts').hidden=G.stage!=='fly';$('tf').textContent=G.stage==='fly'?'射撃':'調べる';$('tb').textContent=G.stage==='fly'?'加速':'走る';}if(!G.run||G.paused||G.cine||G.whiteT)return;
  const pr=v=>{tv.copy(v).project(cam);const b=tv3.subVectors(v,cam.position).dot(camF)<0;return[(tv.x*.5+.5)*W,(-tv.y*.5+.5)*H,b];};
  hx.lineCap='round';hx.textAlign='center';hx.shadowColor='#000a';hx.shadowBlur=4;
  if(P.air&&P.ctrl&&!P.scope){
    const d=V(0,0,-1).applyEuler(te.set(G.gy,-G.gx,0,'YXZ')).applyQuaternion(P.q).multiplyScalar(500).add(P.pos);const[x,y]=pr(d);hx.strokeStyle=G.hm?'#ffb13d':'#f3f1ea';hx.lineWidth=2;const r=13;hx.beginPath();hx.arc(x,y,r,0,7);hx.stroke();hx.fillStyle=hx.strokeStyle;hx.beginPath();hx.arc(x,y,1.8,0,7);hx.fill();
    if(G.hm||G.pop){hx.strokeStyle=G.pop?'#ff5a45':'#fff';hx.lineWidth=2.5;hx.beginPath();for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){hx.moveTo(x+a*8,y+b*8);hx.lineTo(x+a*(G.pop?20:15),y+b*(G.pop?20:15));}hx.stroke();}
    if(P.rel){hx.strokeStyle='#ffb13d';hx.lineWidth=3;hx.beginPath();hx.arc(x,y,21,-PI/2,-PI/2+(1-P.rel/2)*2*PI);hx.stroke();}
    for(const f of foes){if(f.mode==='dying')continue;const D=f.p.distanceTo(P.pos),[a,b,bk]=pr(f.p);const off=bk||a<30||a>W-30||b<30||b>H-30;hx.strokeStyle=hx.fillStyle='#ff5a45';hx.lineWidth=2;
      if(off){let dx=a-W/2,dy=b-H/2;if(bk){dx=-dx;dy=-dy;}const an=Math.atan2(dy,dx),R=min(W,H)*.36,X=W/2+cos(an)*R,Y=H/2+sin(an)*R;hx.save();hx.translate(X,Y);hx.rotate(an);hx.globalAlpha=.85;hx.beginPath();hx.moveTo(11,0);hx.lineTo(-5,-8);hx.lineTo(-5,8);hx.fill();hx.restore();}
      else{hx.save();hx.translate(a,b-24);hx.rotate(PI/4);hx.strokeRect(-5,-5,10,10);if(f.mode==='attack')hx.fillRect(-5,-5,10,10);hx.restore();
        if(D<1100){const T=D/820;const q=tv2.copy(f.p).addScaledVector(f.d,f.s*T).addScaledVector(P.v,-T).clone();const[u,v,k]=pr(q);if(!k){hx.beginPath();hx.arc(u,v,6,0,7);hx.stroke();}}}}
  }
  if(G.mk&&G.stage!=='fly'){const[x,y,b]=pr(G.mk);if(!b){const q=2*sin(G.t*3);hx.fillStyle='#ffb13d';hx.beginPath();hx.moveTo(x-9,y-26+q);hx.lineTo(x+9,y-26+q);hx.lineTo(x+9,y-12+q);hx.lineTo(x,y-3+q);hx.lineTo(x-9,y-12+q);hx.fill();}}
  let m=null,c='#f3f1ea';if(G.mark==='ship')m=tv2.copy(fleet.position).setY(60).clone();else if(G.mark==='pals')m=pals[0].p.clone().setY(pals[0].p.y+12);
  if(m&&!P.scope){let[x,y,b]=pr(m);if(b){x=W-x;y=H*2;}x=clamp(x,46,W-46);y=clamp(y,90,H*.56);hx.fillStyle='#ffb13d';hx.beginPath();hx.moveTo(x-9,y-26);hx.lineTo(x+9,y-26);hx.lineTo(x+9,y-12);hx.lineTo(x,y-3);hx.lineTo(x-9,y-12);hx.fill();hx.font='700 14px "Zen Kaku Gothic New",sans-serif';hx.fillStyle=c;hx.fillText(fmt(m.distanceTo(P.pos))+' m',x,y+15);}
  if(G.scope>.6&&P.scope){hx.font='700 17px "Zen Kaku Gothic New",sans-serif';hx.fillStyle=P.inR?'#ffb13d':'#f3f1ea';hx.fillText('高度 '+fmt(P.pos.y)+' m',W/2+H*.17,H*.5+H*.3);
    const t=P.pos.distanceTo(impact)*1,r=P.disp/t/Math.tan(scam.fov*PI/360)*H*.43;hx.setLineDash([5,7]);hx.lineWidth=2;hx.strokeStyle=P.inR?'#ffb13d':'#fff';hx.beginPath();hx.arc(W/2,H/2,clamp(r,8,H*.4),0,7);hx.stroke();hx.setLineDash([]);}
  if(P.pull&&P.ctrl){hx.font='700 26px "Zen Kaku Gothic New",sans-serif';hx.fillStyle='#ff5a45';hx.fillText('引き起こせ',W/2,H*.3);}
  $('ammo').textContent=P.rel?'装填中':P.ammo;$('bomb').textContent='爆弾 '+P.bomb;$('alt').textContent=fmt(P.air?P.pos.y:DECK);$('spd').textContent=fmt(P.spd*3.6);$('hp').firstElementChild.style.cssText=`width:${max(0,P.hp)}%;background:${P.hp<35?'#ff5a45':'#f3f1ea'}`;}
let ht=0;const base0=()=>{const asp=W/H;return asp<1.25?clamp(2*Math.atan(Math.tan(.62)/asp)*180/PI,62,96):62;};
function render(rdt){
  ht+=rdt;const s=G.trauma*G.trauma*(opt.calm?.25:1),bz=(P.air?.12+P.spd*.0005:.05+(P.shk||0)*.55)*(opt.calm?.3:1)+(P.firing?.35:0);
  const asp=W/H,base=asp<1.25?clamp(2*Math.atan(Math.tan(.62)/asp)*180/PI,62,96):62;
  cam.aspect=ccam.aspect=asp;let showC=false;
  if(G.mode==='title'){const w=asp>1;cam.position.set(-7.2+sin(ht*.06)*1.4,DECK+1.5,84-10.6);cam.lookAt(w?5.8:.4,DECK+(w?3.0:1.2),84);cam.fov=w?44:74;me.visible=true;}
  else if(G.stage!=='fly'){if(G.camF)G.camF();else cam.fov=base0()-2;if(G.stage==='film')cam.fov=asp<1?cam.fov*1.35:cam.fov;const s2=s*.05;cam.rotateX(sin(ht*37)*s2);cam.rotateY(sin(ht*31)*s2);me.visible=G.stage!=='in';}
  else if(G.cine){G.cine(G.cineT);me.visible=true;cam.position.x+=sin(ht*31)*s*3;cam.position.y+=sin(ht*37)*s*3;}
  else{showC=true;me.visible=false;cam.fov=base+(P.air?clamp((P.spd-100)*.09,-2,8):0);
    hq.setFromEuler(te.set(aim.y*.1*(1-G.scope)-.012+sin(ht*41)*s*.03+sin(ht*47)*bz*.0016,-aim.x*.17*(1-G.scope)+sin(ht*37)*s*.03,sin(ht*29)*s*.035+P.roll*.0,'YXZ'));
    cam.position.copy(P.pos);cam.quaternion.copy(P.q).multiply(hq);
    ccam.fov=cam.fov;ccam.quaternion.copy(hq);ccam.position.set(sin(ht*53)*bz*.0018+aim.x*.02+P.roll*.02,sin(ht*61)*bz*.0026-(P.pr||0)*.012,.02+s*.02*sin(ht*43));ccam.updateProjectionMatrix();}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.getWorldDirection(camF);
  me.quaternion.copy(P.q);me.gear.visible=!P.air;me.bomb.visible=!P.air;if(P.air)me.position.copy(P.pos);else{me.position.set(P.pos.x,ME_Y,P.pos.z);me.rotateX(ME_A);}me.spin(rdt,P.air||ck.eng&&G.stage==='fly');
  const lowC=cam.position.y<75&&(G.stage==='film'||G.stage==='deck'||G.mode==='title'||home.visible);seaN.visible=lowC;if(lowC)seaN.position.set(Math.round(cam.position.x/4)*4,0,Math.round(cam.position.z/4)*4);sea.position.y=0;
  const ground=G.stage==='deck'||!P.air||G.mode==='title';cam.near=ground?.12:1;cam.updateProjectionMatrix();sky.position.set(0,0,0);sea.position.set(cam.position.x,lowC?-.55:0,cam.position.z);
  // 曳光弾
  const n=min(shots.length,TR);for(let i=0;i<n;i++){const t=shots[i],D=t.p.distanceTo(cam.position);const L=t.foe===false?34:26;tq.setFromUnitVectors(FZ,tv.copy(t.v).normalize());const w=clamp(D*.0016,.09,1.1);tm.compose(t.p,tq,ts.set(w,w,L));trM.setMatrixAt(i,tm);tc.setRGB(...(t.foe===false?(t.n%2?[7,3.6,1]:[1.6,.9,.3]):[7,1.5,.7]));trM.setColorAt(i,tc);}
  trM.count=n;trM.instanceMatrix.needsUpdate=true;if(trM.instanceColor)trM.instanceColor.needsUpdate=true;
  {const o=sun.shadow.camera,near=ground&&G.stage!=='film',r_=near?34:150;if(o.right!==r_){o.left=-r_;o.right=r_;o.top=near?26:90;o.bottom=near?-26:-90;o.updateProjectionMatrix();sun.shadow.bias=near?-.0004:-.0006;sun.shadow.normalBias=near?.03:.15;}const f=near?tv.copy(cam.position).addScaledVector(camF,14).setY(DECK):tv.set(0,DECK,0);sun.target.position.copy(f);sun.position.copy(SUN).multiplyScalar(320).add(f);sun.target.updateMatrixWorld();}
  sun.shadow.autoUpdate=home.visible&&(G.mode==='title'||P.pos.z>-300)&&G.stage!=='in';
  renderer.info.reset();
  if(G.stage==='in'&&G.mode==='play'){cam.near=.05;cam.updateProjectionMatrix();
    KU.uRefOn.value=0;if(scale>.62){KU.uRefOn.value=0;KU.tRef.value=b4.texture;I.root.scale.y=-1;for(const a of[I.nagi,I.row,...I.extras])if(a.root.parent===I.inn){a.root.scale.y=-1;a.y0=a.root.position.y;a.root.position.y=-a.y0;}renderer.setRenderTarget(rtR);renderer.setClearColor(0,1);renderer.clear();renderer.render(I.inn,cam);I.root.scale.y=1;for(const a of[I.nagi,I.row,...I.extras])if(a.root.parent===I.inn){a.root.scale.y=1;a.root.position.y=a.y0;}KU.uRefOn.value=1;KU.tRef.value=rtR.texture;}
    renderer.setRenderTarget(rtM);renderer.setClearColor(0,1);renderer.clear();renderer.render(I.inn,cam);
    if(I.vm)vmDraw();post(false,rdt);return;}
  if(G.scope>.02&&P.air){predict();scam.position.copy(P.pos);scam.up.set(0,1,0).applyQuaternion(P.q);scam.lookAt(impact);scam.fov=clamp(lerp(9,17,smooth(1900,350,P.pos.y)),9,17);scam.updateProjectionMatrix();scam.updateMatrixWorld();scam.getWorldDirection(tv2);fillSprites(scam.position,tv2);renderer.setRenderTarget(rtS);renderer.clear();renderer.render(world,scam);}
  fillSprites(cam.position,camF);
  renderer.setRenderTarget(rtM);renderer.setClearColor(0,1);renderer.clear();renderer.render(world,cam);
  if(showC){tq.copy(P.q).invert();csun.position.copy(SUN).applyQuaternion(tq).multiplyScalar(4);
    const N=ck.n,A=u=>-(-2.36+clamp(u,0,1)*4.71);N.spd.rotation.z=A(P.spd*3.6/700);N.alt.rotation.z=A(P.pos.y/4000);N.rpm.rotation.z=A(.3+P.thr*.6+sin(ht*23)*.006);N.oil.rotation.z=A(G.burn?.92+sin(ht*31)*.04:.5);N.fuel.rotation.z=A(.8-(G.ch-CH0)*.12);
    ck.hor.rotation.z=-P.roll;ck.hor.material.map.offset.y=.3+P.pitch*.2;ck.warn.material.emissiveIntensity=G.burn||P.hp<50?(sin(ht*9)>0?4:.2):.2;ck.stick.rotation.set(-aim.y*.20+sin(ht*50)*bz*.01,0,-aim.x*.24);ck.thr.position.z=-.36-P.thr*.09;ck.thr.visible=!P.air||P.thr>.9;ck.pw=(ck.pw??1)+((ck.eng||P.air?1:0)-(ck.pw??1))*(1-exp(-rdt*1.1));const w=ck.pw*ck.pw*31;ck.prop.rotation.z-=rdt*w*.25;ck.blade.rotation.z-=rdt*w;ck.prop.visible=ck.pw>.5;ck.blade.visible=ck.pw<.75;
    if(G.scope<.75){renderer.clearDepth();renderer.render(cock,ccam);}}
  if(I.vm&&G.stage==='deck')vmDraw();post(showC,rdt);}
function vmDraw(){ccam.fov=62;ccam.position.set(0,0,0);ccam.quaternion.identity();ccam.updateProjectionMatrix();renderer.clearDepth();renderer.render(I.vmS,ccam);}
function post(showC,rdt){blurM.uniforms.ex.value=I.ex;finM.uniforms.ex.value=I.ex;
  blur(rtM,b1,b2,1.35);blur(b1,b3,b4,0);
  const u=finM.uniforms;u.t.value=rtM.texture;u.a.value=b1.texture;u.b.value=b3.texture;u.s.value=rtS.texture;u.sc.value=G.cine?0:G.scope;u.ok.value=P.inR?1:0;u.wh.value=G.white*.97;u.hurt.value=G.cine?0:G.hurt*(opt.calm?.5:1);u.fade.value=G.fade;u.rb.value=showC&&!opt.calm?0:0;u.time.value=ht%10;
  pass(finM,null);hudDraw();}

/* ───────── 起動 ───────── */
applyMood();resize();sun.shadow.needsUpdate=true;
let last=0,slow=0,fr=0;
function loop(now){const d=clamp((now-last)/1000,0,.05);const raw=now-last;last=now;
  if(G.run&&!G.paused)update(d);else if(G.mode==='title'){G.t+=d;U.uT.value=G.t;G.fade=min(1,G.fade+d);I.tick(d);}
  render(d);Snd.tick(P.thr,P.spd,P.air,G.run&&!G.paused?G.music:0,G.stage==='fly'&&G.run&&(P.air||!!ck.eng));
  if(raw<400){slow+=raw;if(++fr>=50){const a=slow/fr;if(a>25&&scale>.5){scale=max(.5,scale*.84);resize();}else if(a<12&&scale<1&&!G.up){G.up=1;scale=min(1,scale*1.1);resize();}fr=slow=0;}}}
$('start').disabled=$('quick').disabled=false;$('start').textContent='はじめから';$('load').hidden=true;setPal('dawn');setPal('day');
window.game={I,keys,rtM,b1,b3,rtR,THREE,finM,KU,U,cam,ck,startCh_:startCh,G,P,aim,inp,foes,fleet,update,render,startCh,newGame,drop,sight,stop:()=>renderer.setAnimationLoop(null),renderer,cam,impact,predict,setAim(x,y){aim.x=x;aim.y=y;}};
renderer.setAnimationLoop(loop);
