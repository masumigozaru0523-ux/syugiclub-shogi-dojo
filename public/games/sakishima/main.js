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
try{Object.assign(opt,JSON.parse(localStorage.getItem('sakishima')||'{}'));}catch{}
$('oinv').checked=opt.inv;$('ocalm').checked=opt.calm;$('ovol').value=opt.vol*100;
const saveOpt=()=>{opt.inv=$('oinv').checked;opt.calm=$('ocalm').checked;opt.vol=$('ovol').value/100;Snd.vol();try{localStorage.setItem('sakishima',JSON.stringify(opt));}catch{}};
for(const i of['oinv','ocalm','ovol'])$(i).addEventListener('input',saveOpt);

/* ───────── 描画の土台 ───────── */
const renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});
renderer.autoClear=false;renderer.info.autoReset=false;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const world=new THREE.Scene(), cock=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(62,1,1,42000), ccam=new THREE.PerspectiveCamera(62,1,.05,20), scam=new THREE.PerspectiveCamera(15,1,2,42000);
world.fog=new THREE.FogExp2(0x8899bb,.00016);

// 継ぎ目のないノイズ (rg=傾き, b=高さ, a=別の高さ)
function noiseTex(N=256,oc=6){
  const mk=(seed,oct)=>{const o=new Float32Array(N*N);let amp=1;
    for(let k=0,f=4;k<oct;k++,f*=2,amp*=.52){const g=new Float32Array(f*f);for(let i=0;i<f*f;i++){const s=sin((i+1)*(12.9898+k)+seed)*43758.5453;g[i]=s-floor(s);}
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*f,v=y/N*f,i=u|0,j=v|0,a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),i1=(i+1)%f,j1=(j+1)%f;
        o[y*N+x]+=amp*lerp(lerp(g[j*f+i],g[j*f+i1],s),lerp(g[j1*f+i],g[j1*f+i1],s),t);}}
    let lo=9,hi=-9;for(const v of o){lo=min(lo,v);hi=max(hi,v);}return o.map(v=>(v-lo)/(hi-lo));};
  const h=mk(1.3,oc),h2=mk(7.7,oc),d=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,gx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],gy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];
    d[i*4]=clamp(128+gx*900*N/256,0,255);d[i*4+1]=clamp(128+gy*900*N/256,0,255);d[i*4+2]=h[i]*255;d[i*4+3]=h2[i]*255;}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;t.raw={h,h2,N};return t;
}
const touch0=matchMedia('(pointer:coarse)').matches;const NT=noiseTex(),NK=noiseTex(512,7);
const SUN=V(-.42,.5,-.62).normalize();
const U={uT:{value:0},uN:{value:NT},uK:{value:NK},uSun:{value:SUN},uSunC:{value:C(0)},uZen:{value:C(0)},uHor:{value:C(0)},uLit:{value:C(0)},uShade:{value:C(0)},uSea:{value:C(0)},uFogD:{value:.00016},uStorm:{value:0},uDawn:{value:0},uNear:{value:0}};
const moods=[
 {zen:[.09,.2,.5],hor:[.5,.6,.82],sun:[3.4,2.9,2.3],lit:[1.08,1.05,1.06],shade:[.34,.42,.62],sea:[.018,.055,.1],fog:.000115,hemi:1.35},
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

const SKYF=`uniform float uT,uStorm,uDawn;uniform sampler2D uN,uK;uniform vec3 uSun,uSunC,uZen,uHor,uLit,uShade;varying vec3 vD;
float dn(vec2 p,float fine){vec2 w=vec2(uT*.0012,0.);vec2 q=p*.085+w;float a=texture2D(uK,q).b;vec2 e=(texture2D(uK,p*.21-w).rg-.5)*.05;
 return a*.56+texture2D(uK,p*.27+e-w*1.6).a*.26+(texture2D(uK,p*.83+e*3.+w).b*.12+texture2D(uK,p*2.7-w*3.).a*.06);}
float dc(vec2 p){vec2 w=vec2(uT*.0012,0.);return texture2D(uK,p*.085+w).b*.60+texture2D(uK,p*.27-w*1.6).a*.31+.045;}
void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(h,.55));float s=max(dot(d,uSun),0.);
 c+=uSunC*(pow(s,6.)*.06+pow(s,60.)*.20+pow(s,600.)*.6)*(1.-uStorm*.8);
 // 高い空の巻雲
 vec2 pc=d.xz/(h+.30);float ci=texture2D(uK,vec2(pc.x*.10+pc.y*.05,pc.y*.42-pc.x*.1)+uT*.0004).b*.6+texture2D(uK,vec2(pc.x*.35,pc.y*1.5)).a*.4;ci*=texture2D(uK,pc*.06+.3).a;c=mix(c,uLit*.95+uSunC*pow(s,20.)*.1,smoothstep(.24,.50,ci)*.42*smoothstep(.02,.3,d.y)*(1.-uStorm));
 vec2 p=d.xz/(h+.13);float n=dn(p,1.);
 float th=mix(.505,.36,uStorm)-uDawn*.10;float a=smoothstep(th,th+.13,n)*smoothstep(.0,.13,d.y);
 vec2 ls=uSun.xz*.16;float sh=0.;
#ifdef LITE
 for(int i=1;i<3;i++)sh+=2.*
#else
 for(int i=1;i<4;i++)sh+=1.33*
#endif
max(dc(p+ls*float(i)*(1.+float(i)*.35))-th,0.);
 float thick=max(n-th,0.);float l=exp(-sh*3.4)*(1.-smoothstep(.10,.40,thick)*.42);
 vec3 cl=mix(uShade*mix(1.,.62,uStorm),uLit*1.12,clamp(l*mix(1.25,1.5,uStorm)+(n-.45)*uStorm*.5,0.,1.));cl+=uSunC*pow(s,12.)*(1.-smoothstep(.02,.16,thick))*.55*(1.-uStorm*.8);
 c=mix(c,cl,a*mix(.96,.90,uStorm));c=mix(c,uHor,smoothstep(.10,.0,d.y)*.55);
 c+=uSunC*smoothstep(.99955,.99985,s)*14.*(1.-a)*(1.-uStorm);
 gl_FragColor=vec4(c,1.);}`;
const skyMat=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,defines:touch0?{LITE:1}:{},vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.9999999;}`,fragmentShader:SKYF});
const sky=new THREE.Mesh(new THREE.SphereGeometry(100,32,20),skyMat);sky.frustumCulled=false;sky.renderOrder=60;world.add(sky);

let SEAF;const seaMat=new THREE.ShaderMaterial({uniforms:U,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:8,
 vertexShader:`varying vec3 vW;varying vec4 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=vec4(0.,1.,0.,0.);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:SEAF=`uniform float uT,uFogD,uStorm;uniform sampler2D uN,uK;uniform vec3 uSun,uSunC,uZen,uHor,uLit,uShade,uSea;varying vec3 vW;varying vec4 vN;
void main(){vec3 v=cameraPosition-vW;float r=length(v);v/=r;vec2 p=vW.xz;
 float cs=1.-smoothstep(.50,.66,texture2D(uK,(p+uSun.xz*900.)/11000.+uT*.0006).b)*.42*(1.-uStorm*.7);vec2 p1=mat2(.8,.6,-.6,.8)*p,p2=mat2(.28,.96,-.96,.28)*p,p3=mat2(.96,-.28,.28,.96)*p;
 vec4 c=texture2D(uN,p3/1470.+vec2(uT*.0014,0.)),h=texture2D(uN,p1/6100.);
 vec2 wp=(c.rg-.5)*26.;
 vec4 a=texture2D(uN,(p1+wp)/83.+vec2(uT*.015,uT*.01)),b=texture2D(uN,(p2+wp*2.)/311.+vec2(-uT*.005,uT*.006)),e=texture2D(uN,p3/19.-vec2(uT*.045,uT*.03));
 float far=exp(-r/2600.),fa=exp(-r/750.);
 vec2 g=(a.rg-.5)*.55*fa+(b.rg-.5)*.55*exp(-r/2400.)+(c.rg-.5)*.7*(.4+h.b)+(e.rg-.5)*.4*exp(-r/220.);vec4 e2=texture2D(uK,p1/13.+vec2(uT*.07,-uT*.05));g+=(e2.rg-.5)*.34*exp(-r/90.);float wst=texture2D(uK,vec2(p2.x/2600.,p2.y/190.)).a;g*=mix(.72,1.18,smoothstep(.35,.65,wst));
 vec3 n=normalize(vec3(-g.x,1.,-g.y)+vec3(vN.x,0.,vN.z));
 float f=.02+.98*pow(1.-max(dot(n,v),0.),5.);f=min(f,.75);
 vec3 rd=reflect(-v,n);vec3 sk=mix(uHor,uZen,pow(max(rd.y,0.),.6));sk=mix(sk,mix(uShade,uLit,.55),.35);
 float big=c.b*.45+h.a*.55;
 vec3 col=uSea*(1.+mix(.5,a.b,fa)*.9)*(.6+big*.9);col=mix(col,sk,f);
 vec3 hv=normalize(v+uSun);float sp=pow(max(dot(n,hv),0.),mix(90.,420.,far));col*=mix(1.,cs,.62);col+=uSunC*sp*mix(1.2,2.8,far)*(1.-uStorm*.6)*cs;
 float fo=smoothstep(.8-uStorm*.08,.98,a.b*.5+b.b*.42+(c.a-.5)*.55+(h.b-.5)*.3)*exp(-r/1500.);fo=max(fo,smoothstep(.55,1.15,vN.w)*smoothstep(.35,.75,a.b*.6+e.b*.5));fo=max(fo*smoothstep(.25,.6,e2.b*.5+e.a*.5+.15),0.);col=mix(col,uLit*.8*mix(1.,cs,.6),fo*.62);
 float k=exp(-pow(r*uFogD,2.));col=mix(uHor,col,k);gl_FragColor=vec4(col,1.);}`});
const WAVE=`uniform float uNear;const vec4 WV[6]=vec4[6](vec4(.92,.39,38.,.62),vec4(.6,-.8,23.,.36),vec4(-.2,.98,14.,.22),vec4(.98,-.2,8.3,.13),vec4(.35,.94,5.1,.075),vec4(-.8,.6,3.2,.04));
vec3 wave(vec2 p,out vec3 n){vec3 d=vec3(0.);vec2 g=vec2(0.);float c=0.;for(int i=0;i<6;i++){vec4 w=WV[i];float k=6.2832/w.z,f=k*dot(w.xy,p)-sqrt(9.8*k)*uT*.8;float s=sin(f),q=cos(f);d.xz+=-w.xy*w.w*.8*s;d.y+=w.w*q;g+=-w.xy*k*w.w*s;}n=normalize(vec3(-g.x,1.,-g.y));return d;}`;
const sea=new THREE.Mesh(new THREE.CircleGeometry(36000,64).rotateX(-PI/2),seaMat);sea.frustumCulled=false;sea.renderOrder=40;world.add(sea);
const seaN=new THREE.Mesh(new THREE.PlaneGeometry(2,2,210,210).rotateX(-PI/2),new THREE.ShaderMaterial({uniforms:U,vertexShader:`uniform float uT;${WAVE}varying vec3 vW;varying vec4 vN;void main(){vec3 p=position;p.xz=sign(p.xz)*pow(abs(p.xz),vec2(1.75))*330.;vec4 w=modelMatrix*vec4(p,1.);vec3 n;float r=length(p.xz),k=smoothstep(330.,140.,r);vec3 d=wave(w.xz,n)*k;w.xyz+=d;w.y+=.05-smoothstep(200.,330.,r)*.6;vW=w.xyz;vN=vec4(n*k,d.y);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:SEAF}));seaN.frustumCulled=false;seaN.renderOrder=41;seaN.visible=false;world.add(seaN);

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
function boom(p,s=1,v0){const v=(v0||V()).clone();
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
    push(x,c.y,z,c.s,c.r,c.q,c.a*cloudA*(1-.6*max(mood,U.uDawn.value))*smooth(40,c.s*1.1+60,d)*smooth(CB*.5,CB*.36,d),-1,0,0,0);}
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
const DECAL=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  x.fillStyle='#e8e6e0';x.beginPath();x.arc(128,128,120,0,7);x.fill();x.fillStyle='#b3202c';x.beginPath();x.arc(128,128,108,0,7);x.fill();
  x.fillStyle='#23303a';x.beginPath();x.moveTo(276,120);x.quadraticCurveTo(340,60,384,132);x.quadraticCurveTo(430,60,494,96);x.quadraticCurveTo(430,100,392,176);x.quadraticCurveTo(350,110,276,120);x.fill();x.font='800 58px Arial,sans-serif';x.fillText('807',384,214);
  x.fillStyle='#2a353d';x.font='800 150px Arial,sans-serif';x.fillText('807',640,136);
  x.fillStyle='#d8a92a';x.strokeStyle='#d8a92a';const st=(cx,cy,R)=>{x.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,q=i%2?R*.4:R;x.lineTo(cx+cos(a)*q,cy+sin(a)*q);}x.closePath();};x.fillRect(772,104,248,48);st(896,128,112);x.fill();x.fillStyle='#b1231f';x.fillRect(780,112,232,32);st(896,128,92);x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.repeat.set(1,2);t.offset.set(0,-1);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;})();
const decM=new THREE.MeshStandardMaterial({map:DECAL,transparent:true,roughness:.5,metalness:.1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,envMapIntensity:.6}),decalDark=new THREE.MeshBasicMaterial({map:DECAL,color:0x4a4640,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const acMat=uber({env:.85,jet:1}),foeMat=uber({env:.85,jet:1}),glassM=new THREE.MeshStandardMaterial({color:0x6d5a35,roughness:.05,metalness:.55,transparent:true,opacity:.34,envMapIntensity:2.2,side:THREE.DoubleSide,depthWrite:false});
const burnM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float a=pow(max(u.y,0.),1.8);float d=.65+.35*sin((1.-u.y)*34.);gl_FragColor=vec4(mix(vec3(5.,1.7,.5),vec3(2.2,2.8,7.),pow(max(u.y,0.),5.))*a*d,1.);}'});
const burnG=new THREE.CylinderGeometry(.46,.10,4.2,18,1,true).rotateX(-PI/2).translate(0,0,2.1),glowD=new THREE.CircleGeometry(.48,20),glowDM=new THREE.MeshBasicMaterial({color:new THREE.Color(5,2.1,.7),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,side:THREE.DoubleSide});
function mkPlane(foe,shadow){const g=new THREE.Group(),D=foe?A.foe:A.plane,m=(k,mt)=>{const q=new THREE.Mesh(geom(D[k]),mt);q.castShadow=q.receiveShadow=!!shadow;g.add(q);return q;};const M_=foe?foeMat:acMat;m('body',M_);g.bomb=m('bomb',M_);const d=m('decal',decM);d.castShadow=false;d.renderOrder=2;g.pil=m('pilot',M_);const gl=m('glass',glassM);gl.castShadow=false;gl.renderOrder=3;if(!foe){g.gear=m('gear',acMat);if(!shadow)g.gear.visible=false;}
  const b=new THREE.Group();for(const x of foe?[-.72,.72]:[0]){const c=new THREE.Mesh(burnG,burnM),q=new THREE.Mesh(glowD,glowDM);c.position.set(x,.03,foe?8.4:6.95);q.position.set(x,.03,foe?7.7:6.3);if(!foe){c.scale.set(1.15,1.15,1.2);q.scale.setScalar(1.2);}c.renderOrder=4;b.add(c,q);}g.add(b);g.prop=new THREE.Object3D();g.burn=b;g.ps=1;b.visible=!shadow;
  g.spin=(dt,on)=>{g.ps+=((on?1:0)-g.ps)*(1-exp(-dt*1.2));b.visible=g.ps>.55;const s=.55+.45*g.ps+rnd(-.08,.08);b.children.forEach((c,i)=>{if(i%2===0)c.scale.z=s*(g.ab?1.5:.55);});};if(foe)g.scale.setScalar(1.25);return g;}

const plank=cv(512,512,(x,w)=>{x.fillStyle='#8a7d6c';x.fillRect(0,0,w,w);for(let i=0;i<32;i++){const l=rnd(-13,13);x.fillStyle=`rgb(${128+l},${116+l},${100+l})`;x.fillRect(0,i*16,w,15);const o=rnd(0,w);x.fillStyle='#0005';x.fillRect(o,i*16,2,16);x.fillRect(0,i*16+15,w,1.4);}
  for(let i=0;i<900;i++){x.fillStyle=`rgba(${random()<.5?'20,18,16':'190,180,160'},${rnd(.02,.09)})`;x.fillRect(rnd(0,w),rnd(0,w),rnd(10,120),1.5);}for(let i=0;i<9;i++){const g=x.createRadialGradient(0,0,0,0,0,rnd(20,70));g.addColorStop(0,'rgba(15,14,16,.22)');g.addColorStop(1,'rgba(15,14,16,0)');x.save();x.translate(rnd(0,w),rnd(0,w));x.fillStyle=g;x.fillRect(-80,-80,160,160);x.restore();}x.fillStyle='#4d4e50';x.fillRect(0,0,w,5);x.fillRect(0,256,w,4);});
plank.wrapS=plank.wrapT=THREE.RepeatWrapping;
const DECK=16;
function hull(L,w,h,col,red=0x4a2420){const st=[-.5,-.46,-.38,-.2,0,.3,.44,.5],ww=[.02,.2,.55,.92,1,.95,.75,.6];
  return grid(st.map((s,i)=>{const a=w*ww[i],b=w*min(1,ww[i]*1.18+.1);return[[-b,h,s*L-(i==0?L*.03:0)],[-a,h*.35,s*L],[-a*.85,-5,s*L],[a*.85,-5,s*L],[a,h*.35,s*L],[b,h,s*L-(i==0?L*.03:0)]];}),false,(x,y)=>y<0?red:col);}
const foamM=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform sampler2D uK;uniform float uT,uFogD;uniform vec3 uLit,uHor;varying vec2 vU;varying vec3 vW;void main(){float t=1.-vU.y,x=abs(vU.x-.5)*2.;float tt=(t-.03)/.94;float hw=.40*pow(clamp(tt*2.6,0.,1.),.62)*mix(1.,.86,smoothstep(.6,1.,tt));float bow=exp(-pow((tt-.10)*7.,2.));float dd=x-hw;float n=texture2D(uK,vec2(vU.x*1.4,vU.y*5.+uT*.05)).b*.6+texture2D(uK,vec2(vU.x*5.,vU.y*19.+uT*.12)).a*.4;
 float a=smoothstep(-.14,.0,dd)*exp(-max(dd,0.)*mix(13.,5.,bow))*smoothstep(-.02,.03,tt)*smoothstep(1.05,.95,tt);a*=smoothstep(.62-bow*.3,.80-bow*.2,n+a*.32);float k=exp(-pow(length(vW-cameraPosition)*uFogD,2.));gl_FragColor=vec4(mix(uHor,uLit*.95,k),clamp(a,0.,1.)*.92);}`});
function wakeMesh(L,w){const g=new THREE.PlaneGeometry(w*7,L*4.2,1,1).rotateX(-PI/2).translate(0,1,L*1.45);
  const m=new THREE.Mesh(g,wakeMat);m.renderOrder=1;const S=L*(L<160?.99:.995),f=new THREE.Mesh(new THREE.PlaneGeometry(w*5.,S*1.06).rotateX(-PI/2).translate(0,1.25,0),foamM);f.renderOrder=2;m.add(f);return m;}
const wakeMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D uN;uniform float uT,uFogD;uniform vec3 uLit,uHor;varying vec2 vU;varying vec3 vW;void main(){float t=1.-vU.y,x=abs(vU.x-.5)*2.;
 float n=texture2D(uN,vec2(vU.x*1.2,vU.y*3.+uT*.02)).b*.6+texture2D(uN,vec2(vU.x*4.,vU.y*11.+uT*.05)).a*.4;
 float arm=exp(-pow((x-t*.95)*9.,2.))*smoothstep(1.,.1,t),core=exp(-pow(x/(.13+t*.18),2.))*smoothstep(1.,.15,t)*smoothstep(.0,.08,t);
 float a=clamp((arm*.75+core)*smoothstep(.25,.75,n+.12*(1.-t)),0.,1.)*.8;float k=exp(-pow(length(vW-cameraPosition)*uFogD,2.));gl_FragColor=vec4(mix(uHor,uLit*.85,k),a);}`});
function gunTub(g,x,y,z,c,f){g.push(cyl(2.1,1.8,1.6,x,y,z,c),box(.9,1.1,1.2,x,y+1.1,z,0x2c3136));for(const s of[-.3,.3])g.push(cyl(.09,.12,4,x+s+f*1,y+2.1,z,0x202428,0,-f*.9,6));}
const shipM=[uber({env:.5,ship:1}),uber({env:.5,ship:1,tintAll:0xf4fbff})];
const deckMat=[uber({env:.4,deck:1}),uber({env:.4,deck:1})],dkGeo=(()=>{const g=new THREE.BoxGeometry(33,.3,249),n=g.attributes.position.count,c=new Uint8Array(n*4),m=new Uint8Array(n*4);for(let i=0;i<n;i++){c.set([70,72,74,255],i*4);m.set([225,0,75,0],i*4);}g.setAttribute('aCol',new THREE.BufferAttribute(c,4,true));g.setAttribute('aMR',new THREE.BufferAttribute(m,4,true));return g;})();
function mkCarrier(foe){const G=new THREE.Group(),L=256;const m=new THREE.Mesh(geom(A.ships.carrier),shipM[foe?1:0]);m.castShadow=m.receiveShadow=true;G.add(m);
  const d=new THREE.Mesh(dkGeo,deckMat[foe?1:0]);d.position.y=DECK;d.receiveShadow=true;G.add(d);
  const k=[],mk=(w,l,x,z,c,r=0)=>k.push(box(w,.012,l,x,DECK+.158,z,c,r));
  const el=(x,z)=>{mk(14,.09,x,z-7,0x22252a);mk(14,.09,x,z+7,0x22252a);mk(.09,14,x-7,z,0x22252a);mk(.09,14,x+7,z,0x22252a);mk(13.6,.18,x,z-6.7,0xb58f2c);mk(13.6,.18,x,z+6.7,0xb58f2c);};
  for(let i=0;i<22;i++)mk(.45,7,0,-116+i*11,0xc9c9c2);mk(.3,238,-9.5,0,0xc8a02c);mk(.3,238,15.9,0,0xc9c9c2);mk(.3,238,-15.9,0,0xc9c9c2);for(const z of[-96,-58,-20,18,92]){for(let a=0;a<28;a++)mk(.95,.22,-9.5+cos(a/28*6.283)*4.2,z+sin(a/28*6.283)*4.2,0xc9c9c2,-a/28*6.283+PI/2);}el(8.5,44);el(8.5,-60);
  for(const[t,x,z]of[['1',-9.5,-96],['8',-9.5,-58],['4',-9.5,-20]]){}
  const mm=new THREE.Mesh(mergeGeometries(k),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2}));mm.receiveShadow=true;G.add(mm,wakeMesh(L,16));return G;}
function mkEscort(foe,big){const G=new THREE.Group();const m=new THREE.Mesh(geom(A.ships[big?'cruiser':'destroyer']),shipM[foe?1:0]);G.add(m,wakeMesh(big?185:165,big?11:9));G.ud=big;return G;}
const homeEsc=[],home=new THREE.Group(), cvA=mkCarrier(0);home.add(cvA);
for(const[x,z,b]of[[-420,-500,0],[520,-260,1],[-760,300,1],[380,640,0],[900,-1300,0]]){const e=mkEscort(0,b);e.position.set(x,0,z);home.add(e);homeEsc.push(e);}
const fleet=new THREE.Group(), cvE=mkEscort(1,1);fleet.add(cvE);const esc=[];
for(const[x,z,b]of[[-330,-240,0],[360,-120,1],[-420,260,1],[300,380,0],[60,-560,0],[-900,-700,1],[980,500,1]]){const e=mkEscort(1,b);e.position.set(x,0,z);fleet.add(e);esc.push(e);}
world.add(home,fleet);fleet.visible=false;
const me=mkPlane(0,true);world.add(me);
const ME_Y=DECK+.15+1.95,ME_A=0,EYE=ME_Y+.82,P0Z=79.95;
const spots=[{x:-9.6,z:101.5,ry:.10},{x:9.8,z:102,ry:-.10},{x:10.2,z:68,ry:.06},{x:-1,z:114,ry:0}];for(const s of spots){s.m=mkPlane(0,true);s.m.position.set(s.x,ME_Y,s.z);s.m.rotation.set(ME_A,s.ry,0,'YXZ');s.m.ps=0;world.add(s.m);}
const launch=mkPlane(0,true);launch.visible=false;world.add(launch);let lz=0;

let G_tw;const ferry=new THREE.Group();ferry.add(new THREE.Mesh(geom(A.ships.ferry),shipM[0]),wakeMesh(150,11));world.add(ferry);ferry.visible=false;
const isle=new THREE.Group();world.add(isle);isle.visible=false;
const townM=new THREE.MeshStandardMaterial({roughness:.88,envMapIntensity:.4});townM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP,vNn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vP=position*sc;vNn=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP,vNn;').replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 an=abs(vNn);if(an.y<.5){diffuseColor.rgb=mix(vec3(.62,.60,.55),diffuseColor.rgb,.35);vec2 q=vec2(an.x>.5?vP.z:vP.x,vP.y);vec2 f=vec2(fract(q.x/2.9),fract(q.y/3.1));float w=step(.22,f.x)*step(f.x,.78)*step(.34,f.y)*step(f.y,.80);float px=length(fwidth(q));diffuseColor.rgb*=1.-w*.78*(1.-smoothstep(.6,2.2,px));diffuseColor.rgb*=.86+.14*smoothstep(0.,1.5,vP.y);}else{vec2 f=abs(fract(vP.xz/4.)-.5);diffuseColor.rgb*=.9+.1*step(.03,min(f.x,f.y));}}`);};
{const nz=(x,y)=>{const N=NT.raw.N,h=NT.raw.h,u=((x%N)+N)%N,v=((y%N)+N)%N,i=u|0,k=v|0,a=u-i,b=v-k,i1=(i+1)%N,k1=(k+1)%N;return lerp(lerp(h[k*N+i],h[k*N+i1],a),lerp(h[k1*N+i],h[k1*N+i1],a),b);};
 const im=new THREE.MeshStandardMaterial({roughness:.95,envMapIntensity:.3});im.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vON,vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vON=normal;vW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vO,vON,vW;uniform sampler2D uN,uK;uniform vec3 uSun;uniform float uT,uStorm;vec2 gI;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`).replace('#include <color_fragment>',`
   {vec2 P=vO.xz;float h=vO.y,sl=1.-normalize(vON).y,r=length(vW-cameraPosition);vec4 a=texture2D(uK,P/3900.);vec2 Pw=P+(texture2D(uK,mat2(.6,.8,-.8,.6)*P/1700.).ba-.5)*520.;vec4 b=texture2D(uK,mat2(.87,.5,-.5,.87)*Pw/1370.),c=texture2D(uK,mat2(.42,.91,-.91,.42)*(P+(b.ba-.5)*120.)/233.),d=texture2D(uK,mat2(.7,-.71,.71,.7)*(P+(c.ba-.5)*22.)/49.);
    float fc=exp(-r/9000.),fd=exp(-r/2400.);h+=(c.a-.5)*5.;
    float cn=mix(.5,c.b,fc)*.42+mix(.5,d.b,fd)*.58;vec3 fo=mix(vec3(.007,.022,.007),vec3(.050,.092,.022),smoothstep(.28,.72,cn));fo*=.62+.8*b.a;fo=mix(fo,fo*vec3(1.7,1.32,.7),smoothstep(.5,.7,a.a)*.5);
    vec2 g=mat2(.82,.57,-.57,.82)*P;float rw=floor(g.y/64.);vec2 q=vec2(g.x/112.+h1(vec2(rw,3.)),g.y/64.),id=floor(q),f=fract(q);float k=h1(id),k2=h1(id+7.);
    vec3 fl=k<.42?vec3(.075,.125,.030):k<.62?vec3(.115,.145,.045):k<.80?vec3(.20,.085,.040):vec3(.052,.095,.030);fl*=.75+.5*k2;fl*=1.+(sin((k2<.5?g.x:g.y)*1.9)*.22)*exp(-r/420.);fl*=.82+.36*c.b;
    float ff0=smoothstep(.034,.012,sl)*smoothstep(4.5,8.,h)*smoothstep(64.,44.,h)*smoothstep(.40,.47,a.b*.5+b.b*.5);vec2 ed=min(f,1.-f)*vec2(112.,64.);float e=min(ed.x,ed.y);fl=mix(fl,vec3(.018,.036,.012),(1.-smoothstep(1.2,3.6,e))*.8);
    vec2 R=abs(fract(g/vec2(448.,320.)+.5)-.5)*vec2(448.,320.);float rd=1.-smoothstep(2.6,4.6+r*.0012,min(R.x,R.y));fl=mix(fl,vec3(.20,.195,.18),rd*.85);
    float ff=smoothstep(.42,.62,ff0+(c.b-.5)*.35);
    vec3 col=mix(fo,fl,ff);vec3 rk=mix(vec3(.10,.092,.075),vec3(.21,.195,.165),d.a*.6+c.b*.4);col=mix(col,rk,smoothstep(.10,.20,sl+(c.b-.5)*.10)*smoothstep(3.,9.,h));
    vec3 sd=mix(vec3(.50,.43,.31),vec3(.62,.56,.43),d.b);sd*=mix(.55,1.,smoothstep(.6,2.4,vO.y));col=mix(sd,col,smoothstep(3.2,5.4,h));
    float cs=1.-smoothstep(.50,.66,texture2D(uK,(vW.xz+uSun.xz*900.)/11000.+uT*.0006).b)*.5*(1.-uStorm*.7);
    diffuseColor.rgb=col*cs*1.25;float tr=(1.-ff)*smoothstep(4.,7.,h);gI=((c.rg-.5)*.75*fc+(d.rg-.5)*1.5*fd)*tr;}`)
   .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(vON+vec3(-gI.x,0.,-gI.y)),0.)).xyz);');};
 const reefM=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv*2.-1.;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`uniform sampler2D uN;uniform float uT,uFogD,uStorm;uniform vec3 uHor,uLit;varying vec2 u;varying vec3 w;void main(){float n=texture2D(uN,w.xz/1900.).b,m=texture2D(uN,w.xz/420.).a;float r=length(u)+(n-.5)*.5;float ed=smoothstep(.99,.82,length(u));float a=smoothstep(.98,.72,r)*ed;vec3 c=mix(vec3(.02,.20,.27),vec3(.10,.42,.40),smoothstep(.85,.45,r+(m-.5)*.3));c*=mix(1.,.45,uStorm);float f=smoothstep(.035,.0,abs(r-.86+(m-.5)*.08))*smoothstep(.35,.7,texture2D(uN,w.xz/60.+uT*.01).b);c=mix(c,uLit*.8,f);float k=exp(-pow(length(w-cameraPosition)*uFogD,2.));gl_FragColor=vec4(mix(uHor,c,k),max(a*.86,f*.8*ed));}`});
 const mk=(X,Z,R,hh,sd,town)=>{const S=touch0?110:176,g=new THREE.PlaneGeometry(R*2,R*2,S,S).rotateX(-PI/2),p=g.attributes.position,c=new Float32Array(p.count*3),q=C(0),hs=[];
   const H=(x,z)=>{const r=Math.hypot(x*.8,z*1.15)/R+(nz(x/38+sd,z/38+sd)-.5)*.62;const e=smooth(.78,.60,r+smooth(.70,.97,max(abs(x),abs(z))/R)*.8);return e<=0?-14:e*9+smooth(.62,.2,r)*hh*(.15+nz(x/26+sd*3,z/26)*1.3)**1.7*(.62+.62*(1-abs(2*nz(x/7.5+sd*5,z/7.5)-1))**2)+smooth(.66,.5,r)*nz(x/3.1,z/3.1)*9*(hh>150?1.6:.6)-3;};
   for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);const n=nz(x/9+7,z/9),f=nz(x/22,z/22+9);if(h<4)q.setRGB(.62,.55,.40);else if(h<34&&f>.5)q.setRGB(.13+n*.08,.20+n*.10,.045);else q.setRGB(.030+n*.035,.085+n*.06,.022+n*.01);c.set([q.r,q.g,q.b],i*3);}
   g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();{const I=g.index.array,J=[];for(let i=0;i<I.length;i+=3)if(max(p.getY(I[i]),p.getY(I[i+1]),p.getY(I[i+2]))>0)J.push(I[i],I[i+1],I[i+2]);g.setIndex(J);}const m=new THREE.Mesh(g,im);m.position.set(X,0,Z);const rf=new THREE.Mesh(new THREE.PlaneGeometry(R*2.5,R*2.5).rotateX(-PI/2),reefM);rf.position.set(X,.8,Z);rf.renderOrder=0;isle.add(rf,m);
   if(town){const b=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),townM,900),o=new THREE.Object3D();let k=0;for(let t=0;t<16000&&k<900;t++){const x=rnd(-R,R)*.7,z=rnd(-R,R)*.7,h=H(x,z);if(h<5||h>26||nz(x/30+50,z/30)<.52)continue;o.position.set(x,h-1,z);o.rotation.y=floor(nz(x/60,z/60)*6)*.4;const big=random()<.08;o.scale.set(rnd(10,20)*(big?1.5:1),rnd(4,8)*(big?3:1),rnd(9,16)*(big?1.4:1));o.updateMatrix();b.setMatrixAt(k,o.matrix);b.setColorAt(k,random()<.26?q.setRGB(rnd(.34,.46),rnd(.10,.15),rnd(.05,.08)):q.setHSL(rnd(.07,.14),rnd(.03,.16),rnd(.55,.82)));k++;}b.count=k;b.position.copy(m.position);isle.add(b);
     {const n=touch0?700:2600,T=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,touch0?0:1),new THREE.MeshStandardMaterial({roughness:1,envMapIntensity:.25}),n);let j=0;for(let t=0;t<40000&&j<n;t++){const x=rnd(-R,R)*.75,z=rnd(-R,R)*.75,h=H(x,z);if(h<3.5||h>42||nz(x/19+9,z/19)<.50)continue;const s=rnd(2.6,5.6);o.position.set(x,h+s*.35,z);o.rotation.set(rnd(0,3),rnd(0,3),0);o.scale.set(s*rnd(.8,1.3),s*rnd(.8,1.2),s*rnd(.8,1.3));o.updateMatrix();T.setMatrixAt(j,o.matrix);T.setColorAt(j,q.setRGB(rnd(.016,.05),rnd(.045,.095),rnd(.012,.028)));j++;}T.count=j;T.position.copy(m.position);isle.add(T);}
     const rt=cv(256,2048,(x,w,h)=>{x.fillStyle='#4a6a34';x.fillRect(0,0,w,h);x.fillStyle='#5b5f61';x.fillRect(84,40,88,h-80);x.fillRect(196,300,26,1400);for(const y of[320,960,1660])x.fillRect(170,y,40,24);x.fillRect(206,800,50,330);for(let i=0;i<500;i++){x.fillStyle=`rgba(20,20,22,${rnd(.02,.10)})`;x.fillRect(rnd(104,146),rnd(80,h-90),rnd(1,4),rnd(20,160));}x.fillStyle='#e8e8e2';for(let y=150;y<h-150;y+=44)x.fillRect(126,y,4,26);x.fillRect(86,44,2,h-88);x.fillRect(168,44,2,h-88);for(const y of[58,h-108])for(let i=0;i<8;i++)x.fillRect(92+i*10,y,5,48);x.fillStyle='#d9b02c';x.fillRect(208,300,2,1400);x.fillStyle='#c9ccca';x.fillRect(232,840,20,90);x.fillRect(236,960,16,60);});
     const rw=new THREE.Mesh(new THREE.BoxGeometry(150,3,1700),[0,0,1,0,0,0].map(k=>new THREE.MeshStandardMaterial(k?{map:rt,roughness:.92}:{color:0x4a5a36,roughness:.95})));rw.position.set(X+R*.12,H(R*.12,-R*.18)+2.5,Z-R*.18);rw.rotation.y=.7;isle.add(rw);}};
 mk(-3600,-2600,2900,330,3,true);mk(3900,-5200,1700,90,40,false);mk(1500,-9000,2300,240,77,true);
 const n=160,sh=[],ix=[],cl=[];for(let i=0;i<=n;i++){const a=-PI*.5-1.15+i/n*1.5,R=30000,h=(900+2900*Math.pow(nz(i*.9,20),1.6)+420*nz(i*5,60))*smooth(0,.14,i/n)*smooth(1,.8,i/n);sh.push(cos(a)*R,-60,sin(a)*R,cos(a)*R,h,sin(a)*R);if(i<n){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(sh,3));g.setIndex(ix);const tw=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,transparent:true,vertexShader:'varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uHor,uZen,uShade;varying float h;void main(){vec3 c=mix(uHor,uZen*1.4+uShade*.25,.42);gl_FragColor=vec4(mix(uHor,c,smoothstep(150.,1500.,h)),.9);}'}));tw.frustumCulled=false;tw.renderOrder=-8;isle.add(tw);G_tw=tw;}
/* ───────── コックピット ───────── */
const ck={};{
  const metal=new THREE.MeshStandardMaterial({color:0x343a40,roughness:.42,metalness:.75}),dark=new THREE.MeshStandardMaterial({color:0x1b1e21,roughness:.58,metalness:.35}),pan=new THREE.MeshStandardMaterial({color:0x2c3034,roughness:.66,metalness:.25}),brass=new THREE.MeshStandardMaterial({color:0x9a9a95,roughness:.3,metalness:.95}),leather=new THREE.MeshStandardMaterial({color:0x6a3b1d,roughness:.72}),red=new THREE.MeshStandardMaterial({color:0xa32318,roughness:.45});
  detail(metal,9,.3);detail(pan,7,.0);detail(leather,14,.0);
  const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;cock.add(o);return o;};
  const tube=(p,r,m,seg=40)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>V(...a))),seg,r,10),m);
  const bow=[];for(let i=0;i<=24;i++){const a=PI*i/24;bow.push([-cos(a)*.56,-.26+sin(a)*.76,-.58-sin(a)*.10]);}tube(bow,.017,dark,70);
  for(const s of[-1,1]){tube([[s*.56,-.27,.3],[s*.565,-.265,-.3],[s*.53,-.25,-.85],[s*.42,-.24,-1.3]],.022,dark,24);add(new THREE.BoxGeometry(.2,.05,.95),pan,s*.44,-.40,-.22);add(new THREE.BoxGeometry(.03,.5,1.2),pan,s*.55,-.55,-.25);
    for(let i=0;i<4;i++)for(let k=0;k<3;k++)add(new THREE.BoxGeometry(.026,.008,.026),i===1&&k===1?red:dark,s*(.385+k*.036),-.371,-.12-i*.05);for(let k=0;k<3;k++)add(new THREE.CylinderGeometry(.011,.013,.02,14),brass,s*(.385+k*.036),-.366,-.02);}
  const sh=new THREE.Shape();sh.moveTo(-.58,-.85);sh.lineTo(-.58,-.34);sh.lineTo(-.46,-.27);sh.quadraticCurveTo(-.40,-.19,-.26,-.175);sh.quadraticCurveTo(0,-.155,.26,-.175);sh.quadraticCurveTo(.40,-.19,.46,-.27);sh.lineTo(.58,-.34);sh.lineTo(.58,-.85);
  add(new THREE.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:24}),pan,0,0,-.80);
  tube([[-.46,-.27,-.70],[-.38,-.205,-.67],[-.24,-.176,-.65],[0,-.158,-.64],[.24,-.176,-.65],[.38,-.205,-.67],[.46,-.27,-.70]],.024,leather,60);leather.color.set(0x1a1c1e);
  ck.dc=document.createElement('canvas');ck.dc.width=1536;ck.dc.height=630;ck.dt=new THREE.CanvasTexture(ck.dc);ck.dt.colorSpace=THREE.SRGBColorSpace;ck.dt.anisotropy=8;
  add(new THREE.BoxGeometry(.60,.265,.02),dark,0,-.335,-.742);const scr=new THREE.Mesh(new THREE.PlaneGeometry(.575,.236),new THREE.MeshBasicMaterial({map:ck.dt,color:new THREE.Color(1.15,1.15,1.15)}));scr.position.set(0,-.3405,-.7305);cock.add(scr);
  add(new THREE.BoxGeometry(.13,.10,.02),dark,0,-.53,-.735);for(let i=0;i<10;i++)add(new THREE.BoxGeometry(.018,.010,.006),pan,-.26+i*.058,-.474,-.73);
  ck.warn=add(new THREE.BoxGeometry(.055,.018,.006),new THREE.MeshStandardMaterial({color:0x551008,emissive:0xff3018,emissiveIntensity:.3}),.33,-.215,-.70);
  const own=new THREE.Mesh(geom(A.plane.body),uber({env:.8,clip:'vO.z>-5.75&&vO.z<-2.3&&abs(vO.x)<.60&&vO.y>-.35'}));own.position.set(0,-.82,4.05);own.receiveShadow=true;cock.add(own);const od=new THREE.Mesh(geom(A.plane.decal),decM);od.position.copy(own.position);od.renderOrder=2;cock.add(od);const om=new THREE.Mesh(geom(A.plane.bomb),acMat);om.position.copy(own.position);cock.add(om);
  const st=ck.stick=new THREE.Group();st.add(new THREE.Mesh(new THREE.CylinderGeometry(.012,.02,.10,12).translate(0,.05,0),dark));const bnd=(w,d)=>({uB:{value:new THREE.Matrix4()},uBw:{value:V(...w)},uBd:{value:V(...d).normalize()}}),hb=bnd([.042,-.012,.075],[.158,-.188,.225]);const hm=ck.hm=new THREE.Mesh(geom(A.vm.stick),uber({env:.6,bend:hb}));hm.userData.b=hb;hm.position.set(0,.17,0);hm.rotation.set(.12,.12,0);hm.updateMatrix();hm.castShadow=hm.receiveShadow=true;st.add(hm);st.position.set(.318,-.452,-.515);cock.add(st);
  const tb_=bnd([-.03,-.02,.085],[-.07,-.16,.245]);const th=ck.thr=new THREE.Mesh(geom(A.vm.throttle),uber({env:.6,bend:tb_}));th.userData.b=tb_;th.position.set(-.352,-.292,-.52);ck.h={x:0,y:0,vx:0,vy:0,t:.5,tr:0,th:0,t2:0,gr:0,fl:0};th.castShadow=th.receiveShadow=true;cock.add(th);
  { // 側面の操作盤・計器盤の部品
    const cl={};const M_=(c,o={})=>cl[c+(o.emissive||'')]||=new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.25,...o});
    const inst=(g,mt,L)=>{const q=new THREE.InstancedMesh(g,mt,L.length),o=new THREE.Object3D();L.forEach(([x,y,z,rx=0,ry=0,rz=0,s=1],i)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);o.updateMatrix();q.setMatrixAt(i,o.matrix);});q.castShadow=q.receiveShadow=true;q.frustumCulled=false;cock.add(q);return q;};
    const face=(w,h,f)=>{const t=cv(w,h,f);t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,roughness:.62,metalness:.15,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.10});};
    const T=(x,s,a,b,z=22,c='#dfe6e2',al='center')=>{x.font=`700 ${z}px "Zen Kaku Gothic New",Arial,sans-serif`;x.fillStyle=c;x.textAlign=al;x.fillText(s,a,b);};
    const screw=(x,a,b)=>{x.fillStyle='#4a5055';x.beginPath();x.arc(a,b,7,0,7);x.fill();x.strokeStyle='#15181a';x.lineWidth=2.5;x.beginPath();x.moveTo(a-4,b-4);x.lineTo(a+4,b+4);x.moveTo(a+4,b-4);x.lineTo(a-4,b+4);x.stroke();};
    const LB=[['灯火','編隊灯','衝突灯','翼端灯'],['無線一','無線二','暗号','識別'],['燃料','移送','投棄','給油'],['空調','酸素','与圧','除氷'],['電源','主','補助','接地'],['始動','左','右','停止']],LR=[['航法','慣性','衛星','整合'],['警戒','受信','妨害','囮'],['環境','温度','風量','除曇'],['試験','油圧','火災','灯'],['記録','映像','音声','消去'],['昇降','着艦','拘束','解除']];
    for(const s of[-1,1]){const L=s<0?LB:LR,mt=face(512,1536,(x,w,h)=>{x.fillStyle='#24282b';x.fillRect(0,0,w,h);L.forEach((g,i)=>{const y=14+i*254;x.fillStyle='#1b1e21';x.fillRect(14,y,w-28,240);x.strokeStyle='#3d444a';x.lineWidth=3;x.strokeRect(14,y,w-28,240);for(const a of[32,w-32])for(const b of[y+20,y+220])screw(x,a,b);T(x,g[0],w/2,y+34,26,'#f0f4f1');x.strokeStyle='#8d9893';x.lineWidth=2;x.beginPath();x.moveTo(70,y+26);x.lineTo(180,y+26);x.moveTo(332,y+26);x.lineTo(442,y+26);x.stroke();for(let k=0;k<3;k++){T(x,g[k+1],110+k*146,y+82,24);T(x,'入',110+k*146,y+112,17,'#9fb0a8');T(x,'切',110+k*146,y+206,17,'#9fb0a8');}});for(let i=0;i<500;i++){x.fillStyle=`rgba(${random()<.6?'190,200,205':'0,0,0'},${rnd(.02,.09)})`;x.fillRect(rnd(0,w),rnd(0,h),rnd(2,26),1.4);}});
      const pl=new THREE.Mesh(new THREE.PlaneGeometry(.2,.95).rotateX(-PI/2),mt);pl.position.set(s*.44,-.3745,-.22);pl.receiveShadow=true;cock.add(pl);
      const tg=[],kn=[],gd=[],bs=[];for(let i=0;i<6;i++)for(let k=0;k<3;k++){const x=s*.44+(k-1)*.057,z=-.695+.049+i*.1571+.047;if(z<-.60||z>.24)continue;const v=(i*3+k*5+(s>0?2:0))%7;if(v===0||v===4)kn.push([x,-.366,z,0,v*.9+i,0]);else if(v===5)gd.push([x,-.362,z,-.12]);else{tg.push([x,-.360,z,(i+k)%2?.42:-.42]);bs.push([x,-.372,z]);}}
      inst(new THREE.CylinderGeometry(.0105,.0125,.018,22),dark,kn);inst(new THREE.BoxGeometry(.003,.004,.012).translate(0,.011,-.005),M_(0xe9ece8),kn);inst(new THREE.CylinderGeometry(.0032,.0022,.024,10),brass,tg);inst(new THREE.SphereGeometry(.0042,10,8).translate(0,.012,0),brass,tg);inst(new THREE.CylinderGeometry(.0068,.0068,.006,6),metal,bs);inst(new THREE.BoxGeometry(.021,.016,.034),M_(0x9b1c14,{roughness:.4}),gd);
      // 側壁：配線・小物
      tube([[s*.525,-.33,.25],[s*.527,-.325,-.1],[s*.522,-.33,-.42],[s*.50,-.36,-.66]],.0065,dark,30);tube([[s*.531,-.345,.25],[s*.533,-.342,-.1],[s*.527,-.348,-.42],[s*.51,-.375,-.66]],.0045,M_(0x51565a),30);inst(new THREE.BoxGeometry(.012,.034,.012),metal,[0,1,2,3,4].map(i=>[s*.529,-.335,.18-i*.15]));}
    // 前面：画面の縁の押しボタン
    const bt=[],kn=[];for(let i=0;i<12;i++){const x=-.262+i*.0476;bt.push([x,-.2085,-.7285],[x,-.4625,-.7285]);}for(let i=0;i<5;i++)for(const s of[-1,1])bt.push([s*.2935,-.262-i*.036,-.7285]);inst(new THREE.BoxGeometry(.0155,.0095,.008),M_(0x33393d),bt);inst(new THREE.BoxGeometry(.009,.0014,.0086),M_(0xcfd8d3,{emissive:0x9fc9b4,emissiveIntensity:.5}),bt);
    // 円形の予備計器
    const dial=(X,Y,R,f)=>{const mt=face(256,256,(x,w)=>{x.fillStyle='#0a0c0d';x.fillRect(0,0,w,w);x.translate(128,128);f(x);});const d=new THREE.Mesh(new THREE.CircleGeometry(R,36),mt);d.position.set(X,Y,-.7435);cock.add(d);add(new THREE.TorusGeometry(R*1.06,R*.12,10,40),metal,X,Y,-.742);const gl=new THREE.Mesh(new THREE.CircleGeometry(R,30),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.07,roughness:.05,metalness:0,envMapIntensity:3}));gl.position.set(X,Y,-.7405);cock.add(gl);for(const a of[.785,2.356,3.927,5.498])add(new THREE.CylinderGeometry(.0028,.0028,.003,8),brass,X+cos(a)*R*1.32,Y+sin(a)*R*1.32,-.7435,PI/2);};
    const scl=(x,n,big,lab)=>{for(let i=0;i<=n;i++){const a=-2.36-PI/2+i/n*4.71;x.strokeStyle='#e8eeea';x.lineWidth=i%big?3:6;x.beginPath();x.moveTo(cos(a)*108,sin(a)*108);x.lineTo(cos(a)*(i%big?95:86),sin(a)*(i%big?95:86));x.stroke();if(i%big===0)T(x,lab(i/big),cos(a)*66,sin(a)*66+9,26);}},needle=(x,a,c='#f4f6f2')=>{x.save();x.rotate(a);x.fillStyle=c;x.beginPath();x.moveTo(-6,16);x.lineTo(-3,-88);x.lineTo(3,-88);x.lineTo(6,16);x.fill();x.fillStyle='#222';x.beginPath();x.arc(0,0,13,0,7);x.fill();x.restore();};
    dial(-.385,-.30,.034,x=>{scl(x,40,5,i=>i);T(x,'高度',0,46,20);needle(x,.7);});dial(-.385,-.392,.034,x=>{scl(x,30,5,i=>i*2);T(x,'速度',0,46,20);needle(x,-.5);});dial(-.462,-.392,.026,x=>{for(let i=0;i<60;i++){const a=i/60*2*PI;x.strokeStyle='#e8eeea';x.lineWidth=i%5?2:6;x.beginPath();x.moveTo(cos(a)*110,sin(a)*110);x.lineTo(cos(a)*(i%5?102:90),sin(a)*(i%5?102:90));x.stroke();}needle(x,2.75);needle(x,.6,'#ffb13d');});
    // 警告灯の盤と主武装スイッチ
    const wm=face(384,256,(x,w,h)=>{x.fillStyle='#15181a';x.fillRect(0,0,w,h);['発動機','油圧','燃料','電気','与圧','航法','脚','兵装','記録'].forEach((t,i)=>{const X=8+(i%3)*125,Y=8+(i/3|0)*82;x.fillStyle=i===1?'#3a3312':'#22282b';x.fillRect(X,Y,118,74);x.strokeStyle='#4a5257';x.lineWidth=3;x.strokeRect(X,Y,118,74);T(x,t,X+59,Y+47,30,i%4===0?'#7fae93':'#8b8f7a');});});const wp=new THREE.Mesh(new THREE.PlaneGeometry(.105,.07),wm);wp.position.set(.40,-.30,-.7430);cock.add(wp);add(new THREE.BoxGeometry(.113,.078,.008),dark,.40,-.30,-.748);
    const mp=face(384,256,(x,w,h)=>{x.fillStyle='#1b1e21';x.fillRect(0,0,w,h);x.strokeStyle='#d8a92a';x.lineWidth=16;x.setLineDash([24,18]);x.strokeRect(8,8,w-16,h-16);x.setLineDash([]);T(x,'主武装',w/2,64,40,'#f0f4f1');T(x,'安全',84,206,30);T(x,'発射',300,206,30,'#ff8a76');});const mq=new THREE.Mesh(new THREE.PlaneGeometry(.105,.07),mp);mq.position.set(.40,-.392,-.7430);cock.add(mq);add(new THREE.BoxGeometry(.113,.078,.008),dark,.40,-.392,-.748);add(new THREE.CylinderGeometry(.0055,.004,.036,12),brass,.40,-.395,-.727,1.2,0,0);add(new THREE.SphereGeometry(.0068,12,8),red,.40,-.389,-.710);
    // 遮光ひさしの縫い目、枠のボルト、後写鏡
    const cu=new THREE.CatmullRomCurve3([[-.46,-.27,-.70],[-.38,-.205,-.67],[-.24,-.176,-.65],[0,-.158,-.64],[.24,-.176,-.65],[.38,-.205,-.67],[.46,-.27,-.70]].map(a=>V(...a))),st2=[];for(let i=1;i<86;i++){const p=cu.getPointAt(i/86),t=cu.getTangentAt(i/86);st2.push([p.x,p.y+.0185,p.z+.0155,0,0,Math.atan2(t.y,t.x)]);}inst(new THREE.BoxGeometry(.0062,.0014,.0014),M_(0x6a6f70,{roughness:.9}),st2);
    const bl=[];for(let i=2;i<23;i++){const a=PI*i/24;bl.push([-cos(a)*.548,-.26+sin(a)*.748,-.566-sin(a)*.10,PI/2]);}inst(new THREE.CylinderGeometry(.0042,.0042,.005,6),metal,bl);
    const mir=new THREE.MeshStandardMaterial({color:0xdfe8ee,roughness:.03,metalness:1,envMapIntensity:2.2});for(const[x,y,rz]of[[-.27,.385,.36],[.27,.385,-.36],[0,.462,0]]){add(new THREE.BoxGeometry(.105,.036,.012),dark,x,y,-.655,.18,0,rz);const q=add(new THREE.PlaneGeometry(.095,.027),mir,x,y-.0012,-.6485,.18,0,rz);q.castShadow=false;}
    // 風防の細かな傷と写り込み（太陽の方向で光る）
    const sc=cv(1024,1024,(x,w)=>{x.fillStyle='#000';x.fillRect(0,0,w,w);for(let i=0;i<2600;i++){const a=rnd(0,6.3),l=rnd(3,30),X=rnd(0,w),Y=rnd(0,w);x.strokeStyle=`rgba(255,255,255,${rnd(.05,.4)})`;x.lineWidth=rnd(.4,1.1);x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+cos(a)*l*.5+rnd(-3,3),Y+sin(a)*l*.5,X+cos(a)*l,Y+sin(a)*l);x.stroke();}for(let i=0;i<500;i++){x.fillStyle=`rgba(255,255,255,${rnd(.05,.35)})`;x.beginPath();x.arc(rnd(0,w),rnd(0,w),rnd(.5,2),0,7);x.fill();}});sc.wrapS=sc.wrapT=THREE.RepeatWrapping;
    ck.gls=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,uniforms:{t:{value:sc},sd:{value:V(0,1,0)},sc:{value:C(0)},hr:U.uHor},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;uniform vec3 sd,sc,hr;varying vec3 d;void main(){vec3 n=normalize(d);float s=max(dot(n,sd),0.);vec2 u=vec2(atan(n.x,-n.z)*1.6,n.y*2.);float k=texture2D(t,u).r;float e=smoothstep(.55,1.,abs(n.x)*1.05);gl_FragColor=vec4(sc*(pow(s,18.)*k*.42+pow(s,5.)*k*.05+pow(s,40.)*.03)+hr*(e*.035+k*.012),1.);}'});
    const gm=new THREE.Mesh(new THREE.SphereGeometry(1.6,40,24),ck.gls);gm.renderOrder=-1;gm.frustumCulled=false;cock.add(gm);}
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
 if(rb>.001){for(int i=0;i<6;i++)c+=texture2D(t,.5+(u-.5)*(1.-rb*float(i)*.012*smoothstep(.25,.8,r))).rgb;c/=6.;}else{c=texture2D(t,u).rgb;vec2 px=1./res;vec3 bl=(min(texture2D(t,u+vec2(px.x,0.)).rgb,vec3(6.))+min(texture2D(t,u-vec2(px.x,0.)).rgb,vec3(6.))+min(texture2D(t,u+vec2(0.,px.y)).rgb,vec3(6.))+min(texture2D(t,u-vec2(0.,px.y)).rgb,vec3(6.)))*.25;vec3 df=clamp(min(c,vec3(6.))-bl,-.18*(c+.05),.18*(c+.05));c=max(c+df*.75,0.);}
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
 c=aces(c*.88*ex);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,mix(1.10,.97,storm));c=mix(c,c*c*(3.-2.*c),.20);c=mix(c,c*vec3(.95,1.02,1.03),storm);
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
    this.os=[[1,'triangle',.20],[1.503,'sine',.16],[.25,'sawtooth',.30],[4.02,'sine',.05]].map(([k,t,a])=>{const o=c.createOscillator(),g=c.createGain();o.type=t;g.gain.value=a;o.connect(g).connect(this.ef);o.start();o.k=k;return o;});
    this.mg=c.createGain();this.mg.gain.value=.16;this.mg.connect(this.m);this.nt=c.currentTime+.2;this.st=0;this.vol();},
  vol(){if(this.c)this.m.gain.setTargetAtTime(G.run&&!G.paused||G.mode==='title'?opt.vol:0,this.c.currentTime,.05);},
  step(metal){this.burst(metal?.13:.10,metal?.09:.07,metal?900:500,metal?220:140);if(metal)this.burst(.05,.16,2600,1500,'bandpass');},sea(v){this.seaV=v;},hall(v){this.hallV=v;},motor(v){this.motV=v;},
  tick(thr,spd,air,mus,run){const c=this.c;if(!c)return;if(!this.amb){const L=(ty,f,q)=>{const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const F=c.createBiquadFilter();F.type=ty;F.frequency.value=f;F.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(F).connect(g).connect(this.m);s.start();return{F,g};};this.amb=L('lowpass',420,.4);this.hal=L('lowpass',110,2.2);const o=c.createOscillator(),g=c.createGain(),F=c.createBiquadFilter();o.type='sawtooth';o.frequency.value=47;F.type='lowpass';F.frequency.value=230;g.gain.value=0;o.connect(F).connect(g).connect(this.m);o.start();this.mot={g};}
    const T0=c.currentTime,st=G.stage;this.amb.g.gain.setTargetAtTime(st==='film'||st==='deck'?.22+.05*sin(T0*.7):0,T0,.4);this.hal.g.gain.setTargetAtTime(st==='in'?.5:0,T0,.5);this.mot.g.gain.setTargetAtTime(this.motV&&st==='in'?.22:0,T0,.25);
    if(st==='in'&&G.run&&random()<.006)this.burst(rnd(.02,.07),rnd(.1,.4),rnd(900,3000),rnd(400,900),'bandpass');
    if(!run){for(const g of[this.eg.gain,this.rum.g.gain,this.wind.g.gain])g.setTargetAtTime(st==='deck'?.035:0,T0,.3);}else{thr=max(thr,0);}
    if(!run&&st!=='deck'){mus=mus||0;}const t=c.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.1);
    const f=210+thr*190+spd*.25;for(const o of this.os)s(o.frequency,f*o.k*(1+sin(t*7+o.k)*.004));if(run)s(this.eg.gain,air?.13+thr*.06:.03+thr*.12);s(this.ef.frequency,420+thr*1500);if(run){s(this.rum.g.gain,air?.55+thr*.35:.12+thr*.5);s(this.wind.g.gain,air?clamp((spd-60)/420,0,.5)*.55:.03);}s(this.wind.F.frequency,350+spd*6);
    if(mus>0)while(this.nt<t+.2){const step=this.st++%32,bar=floor(this.st/32)%4,root=[65.4,65.4,77.8,58.3][bar];const seq=[0,0,7,0,8,7,0,3];if(this.nt>t-.1){this.note(root*2**(seq[step%8]/12),this.nt,.13,.32*mus,'sawtooth',700);if(step%16==0)this.note(root/2,this.nt,1.9,.5*mus,'sawtooth',260);if(step%8==0)this.hit(this.nt,.9*mus);if(step%32==0)this.note(root*3,this.nt,3.4,.12*mus,'sawtooth',900);}this.nt+=.155;}else this.nt=t+.1;},
  note(f,t,d,a,ty,lp){const c=this.c,o=c.createOscillator(),g=c.createGain(),F=c.createBiquadFilter();o.type=ty;o.frequency.value=f;F.type='lowpass';F.frequency.value=lp;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+min(.25*d,.4));g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(F).connect(g).connect(this.mg);o.start(t);o.stop(t+d+.05);},
  hit(t,a){const c=this.c,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.25);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g).connect(this.mg);o.start(t);o.stop(t+.45);},
  burst(a,d,f0,f1,ty='lowpass'){const c=this.c;if(!c||a<.01)return;const t=c.currentTime,s=c.createBufferSource(),F=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;F.type=ty;F.frequency.setValueAtTime(f0,t);F.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(F).connect(g).connect(this.m);s.start(t,random());s.stop(t+d);},
  gun(){this.burst(.5,.09,2600,300);this.burst(.5,.07,240,80);},boom(a){this.burst(1.1*a,.5+a*1.6,1500*a+200,45);},beep(f=1200,d=.07,a=.10){const c=this.c;if(!c)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(a*.5,t);g.gain.setValueAtTime(a*.5,t+d);g.gain.linearRampToValueAtTime(0,t+d+.01);o.connect(g).connect(this.m);o.start(t);o.stop(t+d+.02);},whoosh(a=1){this.burst(.9*a,1.5,1600,160);this.burst(.5*a,.5,5200,900,'bandpass');},flare(){this.burst(.4,.25,2600,500);this.burst(.3,.6,900,200);},click(){this.burst(.25,.04,3500,900,'bandpass');},radio(){this.burst(.07,.12,2400,1700,'bandpass');},hurt(){this.burst(.7,.16,3800,500);}};

/* ───────── 状態 ───────── */
const P={pos:V(0,EYE,P0Z),yaw:0,pitch:0,roll:0,spd:0,thr:.2,q:new THREE.Quaternion(),f:V(0,0,-1),v:V(),hp:100,ammo:200,rel:0,cd:0,air:false,ctrl:false,safe:false,hitT:9,bomb:0,scope:false,auto:null};
const aim={x:0,y:0},keys={},inp={fire:false,boost:false,brake:false};
const CH0=4;const G={mode:'title',stage:'fly',run:false,paused:false,t:0,trauma:0,white:0,whiteT:0,hurt:0,fade:0,fadeT:1,scope:0,slow:1,cine:null,music:0,ch:0,flak:0,wind:0,dogs:0,mark:null,stats:null,nokori:0};
const foes=[],pals=[],dogs=[],fires=[];let bombO=null,script=null;
const tv=V(),tv2=V(),tv3=V(),te=new THREE.Euler(),hq=new THREE.Quaternion();
for(const o of[[-44,5,-70],[52,10,-105],[-95,16,-150],[100,2,-60]]){const m=mkPlane(0);m.visible=false;world.add(m);pals.push({m,o:V(...o),p:V(),ph:rnd(0,6),up:true});}
for(let i=0;i<12;i++){const m=mkPlane(i%2);m.visible=false;world.add(m);dogs.push({m,a:rnd(0,6.3),r:rnd(700,1700),h:rnd(-260,420),w:rnd(.05,.09)*(random()<.5?1:-1),ph:i>>1,k:i%2,p:V()});}
{const m=new THREE.Mesh(mergeGeometries([paint(new THREE.CapsuleGeometry(.3,1.6,6,12).rotateX(PI/2),0x3a4037),box(.9,.04,.5,0,0,1.1,0x3a4037),box(.04,.9,.5,0,0,1.1,0x3a4037)]),planeMat);m.visible=false;world.add(m);G.bm=m;}

const shake=a=>{G.trauma=clamp(G.trauma+a,0,1);};
let subs=[],subT=0;let spk=null;const say=(n,t,d,a)=>{subs.push([n,t,d||max(2.2,t.length*.13),a]);},subBusy=()=>subs.length>0||subT>0;
function subTick(dt){subT-=dt;if(subT<=.25&&spk){spk.talk=0;spk=null;}if(subT<=0){const s=subs.shift();$('sub').textContent='';if(s){spk=s[3]||null;if(spk)spk.talk=1;const a=document.createElement('span');a.textContent=s[0];$('sub').append(a,s[1]);subT=s[2];if(G.stage==='fly')Snd.radio();}else subT=0;}}
function obj(t,s){$('obj').style.opacity=t?1:0;if(t){$('obj').children[0].textContent=t;$('obj').children[1].textContent=s||'';}}
const touch=matchMedia('(pointer:coarse)').matches;if(touch){$('touch').hidden=false;document.body.classList.add('tch');$('keys').innerHTML=[['左側をなぞる','歩く・操縦'],['右側をなぞる','見回す'],['射撃 / ミサイル / フレア / 加減速','画面右のボタン'],['横向き','がおすすめ']].map(a=>`<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join('');}
let hintS='';function hint(k,t){const s=k?k+'|'+t:'';if(s===hintS)return;hintS=s;const h=$('hint');h.hidden=!k;h.textContent='';if(k){const b=document.createElement('kbd');b.textContent=k;h.append(b,t);}}
const K=(a,b)=>touch?b:a;

function hurt(d){if(P.safe||!P.ctrl||G.cine)return;P.hp-=d;P.hitT=0;G.hurt=min(1,G.hurt+.28);shake(.35);Snd.hurt();G.stats.dmg+=d;if(P.hp<70&&random()<.45)crack();if(P.hp<=0)die();}
function die(){P.ctrl=false;P.hp=0;G.dead=0;$('dead').firstElementChild.textContent='撃墜された';boom(P.pos.clone().addScaledVector(P.f,14),2,P.v);Snd.boom(1);shake(1);script=(function*(){let t=0;while(t<2.2){t+=yield;P.pitch=max(-1.2,P.pitch-.012);G.hurt=1;}G.fadeT=0;yield*wait(.8);G.run=false;show('dead');unlock();})();}

const ok=f=>f.mode!=='dying'&&f.mode!=='leave'&&f.mode!=='lured';
const palUp=p=>{p.solo=null;p.up=p.m.visible=p!==pals[1]&&!(p===pals[2]&&G.fx.hay==='down');};
/* ───────── 相手機・巡航ミサイル・無人機 ───────── */
const thingM={cruise:uber({env:.6}),sonic:uber({env:.6}),drone:uber({env:.6})};
function addFoe(p,delay=0,type='jet'){let m;if(type==='jet'||type==='ace')m=mkPlane(1);else{m=new THREE.Group();m.add(new THREE.Mesh(geom(A.plane[type==='sonic'?'cruise':type]),thingM[type]));m.scale.setScalar(type==='cruise'?1.7:type==='sonic'?2.4:2.2);const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:new THREE.Color(5,2.4,1),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.position.z=type==='drone'?1.7:3.3;g.scale.setScalar(type==='cruise'?1.5:type==='sonic'?5:.8);m.add(g);m.prop=new THREE.Object3D();}
  world.add(m);const f={m,type,p:p.clone(),d:tv.subVectors(type==='jet'||type==='ace'?P.pos:ferry.position,p).normalize().clone(),s:type==='sonic'?250:type==='cruise'?118:type==='drone'?72:180,hp:type==='ace'?16:type==='jet'?4:type==='cruise'?2:1,mode:type==='jet'||type==='ace'?'cross':'run',t:rnd(3,6)+delay,ph:rnd(0,6),ox:rnd(-1,1),oy:rnd(-.4,.6),dist:rnd(300,560),cd:0,mc:rnd(2,6)+delay,bank:0};foes.push(f);return f;}
function clearFoes(){for(const f of foes)world.remove(f.m);foes.length=0;for(const m of msl)world.remove(m.m);msl.length=0;flares.length=0;}
function foeTick(f,dt){f.t-=dt;f.ph+=dt;f.mc-=dt;
  if(f.mode==='dying'){f.d.y-=dt*.35;f.d.normalize();f.bank+=dt*5;f.p.addScaledVector(f.d,f.s*dt);if(random()<dt*36){puff(jit(f.p,1),{k:1,v:tv.copy(f.d).multiplyScalar(f.s*.4).clone(),l:rnd(1,1.9),s0:2.4,s1:11});}
    if(f.t<=0||f.p.y<6){f.p.y<30?splash(f.p.setY(1),1.4):boom(f.p,2,tv.copy(f.d).multiplyScalar(40).clone());Snd.boom(clamp(260/f.p.distanceTo(P.pos),.1,.7));f.gone=true;}
  }else if(f.mode==='lead'){ // 並んで飛ぶ相手
    const D=f.p.distanceTo(P.pos),bk=tv.subVectors(f.p,P.pos).dot(f.d);f.h+=sin(f.ph*.21)*.030*dt;f.s=lerp(f.s,D<400?150:bk>0?128:215,dt*.8);f.want=tv3.set(-sin(f.h),sin(f.ph*.37)*.035,-cos(f.h));f.d.lerp(f.want,min(1,dt)).normalize();f.bank=lerp(f.bank,-cos(f.ph*.21)*.1+(f.rock||0)*sin(f.ph*5),dt*4);f.p.addScaledVector(f.d,f.s*dt);f.m.spin(dt,1);
    if(D>2600){f.p.copy(P.pos).addScaledVector(P.f,900).add(V(120,0,0));f.h=P.yaw;f.d.copy(P.f).setY(0).normalize();}
  }else if(f.mode==='wing'){const l=f.lead;tv.crossVectors(l.d,UP).normalize();tv2.copy(l.p).addScaledVector(tv,-95*(l.side||1)).addScaledVector(l.d,-70);tv2.y+=18;f.p.lerp(tv2,min(1,dt*2));f.d.copy(l.d);f.bank=l.bank;f.s=l.s;f.m.spin(dt,1);
  }else if(f.mode==='leave'){f.t+=dt;f.want=tv3.copy(f.away);f.d.lerp(f.want,min(1,dt*.7)).normalize();f.bank=lerp(f.bank,f.t<3?1.1:0,dt*2);f.s=lerp(f.s,240,dt*.5);f.p.addScaledVector(f.d,f.s*dt);f.m.ab=true;f.m.spin(dt,1);if(f.lt===undefined)f.lt=G.t;if(G.t-f.lt>16)f.gone=true;
  }else if(f.mode==='hunt'){const q=f.prey,a=q.a-f.lag;f.d.set(-sin(a),0,cos(a));f.p.set(q.c.x+cos(a)*q.r,q.c.y+sin(a*2+f.lag)*30+12,q.c.z+sin(a)*q.r);f.bank=-1.;f.m.ab=true;f.m.spin(dt,1);if(random()<dt*7)shoot(f.p,tv.set(q.c.x+cos(q.a)*q.r,q.c.y,q.c.z+sin(q.a)*q.r).sub(f.p).normalize().multiplyScalar(620).add(V(rnd(-14,14),rnd(-14,14),rnd(-14,14))).clone(),null,1);
  }else if(f.mode==='lured'){f.d.lerp(tv.copy(f.away),min(1,dt*2.4)).normalize();f.p.addScaledVector(f.d,f.s*dt);f.bank+=dt*3;if(random()<dt*40)puff(f.p,{k:0,l:1.4,s0:1,s1:5,a:.6,c:[.7,.7,.72]});if(f.p.y<4){splash(f.p.setY(1),4);boom(f.p,2.6);Snd.boom(.7);shake(.2);f.gone=true;}
  }else if(f.mode==='run'){ // 避難船へ向かう
    const so=f.type==='sonic',c=f.type==='cruise'||so;f.want=tv3.copy(ferry.position).setY(c?16:22).sub(f.p);const D=f.want.length();f.want.normalize();if(!so){f.want.x+=sin(f.ph*(c?1.3:.7))*.16;f.want.z+=cos(f.ph*.9)*.10;}if(D>700)f.want.y+=clamp((so?70:c?32:120)-f.p.y,-60,60)*.004;f.want.normalize();f.d.lerp(f.want,min(1,dt*1.6)).normalize();f.bank=sin(f.ph*1.3)*.4;f.p.addScaledVector(f.d,f.s*dt);
    if(random()<dt*(c?16:6))puff(tv.copy(f.p).addScaledVector(f.d,-5),{k:0,l:c?1.6:.8,s0:.6,s1:c?3.4:1.6,a:.4,c:[.5,.5,.52]});
    if(D<62){boom(f.p,c?5:2.6);Snd.boom(.9);shake(.25);G.ferryHp-=so?18:c?18:9;f.gone=true;G.kill=(G.kill||0)+1;if(G.ferryHp>0)say('避難船',pick(['右舷に被弾！　まだ走れます！','甲板で火災！　乗客は船内に退避中！']),2.6);}
  }else{
    tv.subVectors(P.pos,f.p);const D=tv.length(),right=tv2.crossVectors(P.f,UP).normalize(),ace=f.type==='ace';
    if(f.mode==='cross'){const g=tv3.copy(P.pos).addScaledVector(P.f,f.dist).addScaledVector(right,f.ox*200+sin(f.ph*.9)*130).addScaledVector(UP,f.oy*110+cos(f.ph*.7)*70);
      const away=g.distanceTo(f.p);g.addScaledVector(P.f,240);f.want=g.sub(f.p).normalize().clone();f.s=lerp(f.s,clamp(P.spd*(tv.dot(P.f)>-f.dist?.9:1.12)+away*.05,120,330),dt*1.5);
      if(f.t<=0&&!G.peace){if(foes.filter(o=>o.mode==='attack').length<2+(G.ch-CH0>=4)){f.mode='attack';f.t=8;}else f.t=2;}}
    else{f.want=tv3.copy(tv).divideScalar(D).clone();f.s=lerp(f.s,190,dt);const al=f.d.dot(f.want);f.cd-=dt;
      if(al>.93&&D>500&&D<2600&&f.mc<=0&&P.ctrl&&!G.cine&&msl.filter(m=>m.foe).length<(ace?3:2)){f.mc=rnd(9,14)*(ace?.55:1);launchM(f.p,f.d,f.s,null,true);}
      if(al>.975&&D<1100&&D>160&&f.cd<=0){f.cd=.09;f.n=(f.n||0)+1;if(f.n%26<11){const v=tv3.copy(P.pos).addScaledVector(P.v,D/900).sub(f.p).normalize();v.x+=rnd(-.014,.014);v.y+=rnd(-.014,.014);v.z+=rnd(-.014,.014);shoot(f.p,v.multiplyScalar(900),true,2);puff(tv.copy(f.p).addScaledVector(f.d,9),{k:2,l:.05,s0:1.4,s1:1.8});}}
      if(D<220||f.t<=0){f.mode='cross';f.t=rnd(4,8)*(ace?.6:1);f.ox=rnd(-1,1);f.oy=rnd(-.3,.8);f.dist=rnd(280,560);}}
    // 迫るミサイルにフレアを撒く
    if((f.fl||0)<=0){if(msl.some(m=>!m.foe&&m.tgt===f&&m.p.distanceTo(f.p)<420)){f.fl=ace?4:11;for(let i=0;i<5;i++)dropFlare(f.p,tv.copy(f.d).multiplyScalar(f.s*.5));if(random()<(ace?.8:.28))for(const m of msl)if(!m.foe&&m.tgt===f)m.tgt=flares[flares.length-1];}}else f.fl-=dt;
    const ang=f.d.angleTo(f.want),r=min(1,(ace?1.7:1.3)*dt/max(ang,1e-4));const side=tv.crossVectors(f.d,f.want).y;f.d.lerp(f.want,r).normalize();if(f.p.y<130&&f.d.y<.1){f.d.y+=dt*2;f.d.normalize();}
    f.bank=lerp(f.bank,clamp(side*4,-1.45,1.45),dt*3);f.p.addScaledVector(f.d,f.s*dt);f.m.ab=f.mode==='attack';f.m.spin(dt,1);
    if(abs(side)>.35&&random()<dt*14)for(const s of[-1,1])puff(tv.copy(tv2.crossVectors(f.d,UP).normalize()).multiplyScalar(s*7.6).add(f.p),{k:0,l:.5,s0:.25,s1:.9,a:.32,c:[.9,.92,.95]});
    if(f.hp<(ace?7:3)&&random()<dt*22)puff(f.p,{k:0,l:1.6,s0:1.2,s1:5,a:.6,c:[.08,.08,.09]});
  }
  f.m.position.copy(f.p);f.m.lookAt(tv.copy(f.p).sub(f.d));f.m.rotateZ(-f.bank);}
function killFoe(f){if(f.type==='ace'&&!f.final){f.hp=1;f.beat=true;return;}const jet=f.type==='jet'||f.type==='ace';G.stats.kills++;G.kill=(G.kill||0)+1;G.pop=.8;Snd.boom(clamp(340/f.p.distanceTo(P.pos),.25,.95));shake(clamp(70/f.p.distanceTo(P.pos),.05,.4));
  if(!jet){boom(f.p,2.4,tv.copy(f.d).multiplyScalar(f.s*.5).clone());f.gone=true;return;}
  f.mode='dying';f.t=rnd(1.2,2.6);boom(f.p,1.8,tv.copy(f.d).multiplyScalar(f.s*.7).clone());if(random()<.7)chutes.push({p:f.p.clone(),v:tv.copy(f.d).multiplyScalar(28).clone().setY(9),t:0,m:mkChute()});
  if(random()<.4&&subs.length<1)say(...pick([['ハヤテ','一機撃墜！　落下傘を確認'],['三枝隊長','見事だ、カイト。次を見ろ'],['ハヤテ','命中！　離脱します！'],['三枝隊長','深追いするな。守る側だということを忘れるな']]));}
/* 落下傘 */
const chutes=[],chG=new THREE.SphereGeometry(3.4,18,8,0,7,0,1.25),chM=new THREE.MeshStandardMaterial({color:0xd9dcd6,roughness:.9,side:THREE.DoubleSide}),manG=new THREE.CapsuleGeometry(.4,1,4,8).translate(0,-6,0),manM=new THREE.MeshStandardMaterial({color:0x39402f});
function mkChute(){const g=new THREE.Group();g.add(new THREE.Mesh(chG,chM),new THREE.Mesh(manG,manM));const l=[];for(let i=0;i<8;i++){const a=i/8*6.283;l.push(cos(a)*3.2,1,sin(a)*3.2,0,-5.2,0);}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(l,3));g.add(new THREE.LineSegments(q,new THREE.LineBasicMaterial({color:0x999999})));world.add(g);return g;}
/* ───────── ミサイルとフレア ───────── */
const msl=[],flares=[],tships=[],mM=uber({env:.6});let lockT=null,lockV=0,beepT=0;
function launchM(p,d,s,tgt,foe,kind){const m=new THREE.Group(),b=new THREE.Mesh(geom(A.plane.aam),mM);b.scale.setScalar(kind==='asm'?1.7:foe?1.5:1.1);m.add(b);const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:new THREE.Color(9,5,2.2),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.position.z=2;g.scale.setScalar(2.6);m.add(g);world.add(m);const o={m,p:p.clone(),d:d.clone().normalize(),s:s+20,tgt,foe,kind,t:0,sm:0};msl.push(o);Snd.whoosh(foe?clamp(500/p.distanceTo(P.pos),.1,.7):1);return o;}
function dropFlare(p,v){const f={flare:true,p:p.clone(),v:v.clone().add(V(rnd(-26,26),rnd(-14,6),rnd(-26,26))),t:0};flares.push(f);return f;}
const LURE=1050;function useFlare(){if(!P.ctrl||!P.air||P.flr<=0||G.stage!=='fly'||G.cine)return;P.flr--;G.flH=.3;for(const f of foes)if(f.type==='sonic'&&f.mode==='run'&&f.p.distanceTo(P.pos)<LURE){f.mode='lured';f.away=tv.copy(P.pos).addScaledVector(P.v,-.5).sub(f.p).normalize().setY(-.42).normalize().clone();G.kill=(G.kill||0)+1;G.fx.lure++;G.pop=.8;shake(.3);Snd.boom(.35);say(...pick([['ハヤテ','食いついた！　逸れます！'],['あまぎ管制','目標、進路を外れた！'],['三枝隊長','いい度胸だ、カイト']]),1.8);}P.flT=0;Snd.flare();const dn=tv.set(0,-1,.4).applyQuaternion(P.q).multiplyScalar(26).addScaledVector(P.v,.55).clone();for(let i=0;i<8;i++)dropFlare(P.pos.clone().addScaledVector(P.f,-9),dn);for(const m of msl)if(m.foe&&!m.tgt&&m.p.distanceTo(P.pos)<1700&&random()<.88)m.tgt=flares[flares.length-1-floor(random()*6)];}
const tPos=t=>t.flare||t.p?t.p:t.o.getWorldPosition(V()).setY(9);
function lockTick(dt){if(!P.air||!P.ctrl||P.hold||G.cine){lockT=null;lockV=0;return;}const cand=[...foes.filter(f=>ok(f)&&f.type!=='sonic'),...tships.filter(s=>s.hp>0)];let best=null,bs=9;for(const c of cand){const q=tPos(c),d=tv.subVectors(q,P.pos),D=d.length();if(D>(c.o?7600:3600)||D<120)continue;const a=d.angleTo(P.f);if(a>.34)continue;let s=a+D*.00004-(c===lockT?.10:0);if(msl.some(m=>!m.foe&&m.tgt===c))s+=c.o?.05:.5;if(s<bs){bs=s;best=c;}}
  if(best!==lockT){lockT=best;lockV=0;}if(lockT){const w=lockV<1;lockV=min(1,lockV+dt/.75);beepT-=dt;if(beepT<0&&P.msl>0){beepT=lockV<1?.16:.42;Snd.beep(lockV<1?900:1500,lockV<1?.04:.09,.07);}if(w&&lockV>=1)Snd.beep(1500,.12,.1);}}
function fireM(){if(!P.air||!P.ctrl||P.hold||G.cine||G.stage!=='fly')return;if(P.msl<=0||!lockT||lockV<1){Snd.click();return;}P.msl--;P.mT=0;G.thT=.32;G.stats.msl++;const s=P.msl%2?1:-1,c=lockT;launchM(tv.set(s*3.4,-1.1,-2).applyQuaternion(P.q).add(P.pos).clone(),P.f,P.spd,c,false,c.o?'asm':'aam');shake(.18);if(!c.o)lockV=0;}
function mslTick(dt){let warn=0,near=null,nd=1e9;
  for(let i=msl.length-1;i>=0;i--){const m=msl[i];m.t+=dt;const own=!m.foe,asm=m.kind==='asm';m.s=lerp(m.s,own?(asm?380:560):330,dt*1.6);let tp=null;if(own){const t=m.tgt;if(t&&(t.flare?t.t<3:t.o?t.hp>0:t.mode!=='dying'&&!t.gone))tp=tPos(t).clone();}else tp=m.tgt?(m.tgt.t<3.2?m.tgt.p.clone():null):P.pos.clone();
    let dead=m.t>(own?(asm?22:9):8.5);if(tp){const D=tp.distanceTo(m.p);if(!m.tgt||!m.tgt.flare){const L=D/m.s;if(own&&m.tgt&&m.tgt.d)tp.addScaledVector(m.tgt.d,m.tgt.s*L*.8);else if(m.foe)tp.addScaledVector(P.v,L*.7);}
      const w=tv.subVectors(tp,m.p).normalize();if(asm&&D>900)w.y=clamp((34-m.p.y)*.01,-.35,.2),w.normalize();const a=m.d.angleTo(w),rt=own?3.4:1.55;if(m.t>.18)m.d.lerp(w,min(1,rt*dt/max(a,1e-4))).normalize();
      const hit=own?(m.tgt.o?40:16):m.tgt?12:13;if(D<hit+m.s*dt){dead=true;const e=m.p.clone();if(own&&m.tgt.o){shipHit(m.tgt,e);}else if(own&&m.tgt.flare){boom(e,1);}else if(own){boom(e,1.2);m.tgt.hp-=m.tgt.type==='ace'?5:4;G.stats.hits++;G.hm=.2;if(m.tgt.hp<=0)killFoe(m.tgt);}else{boom(e,1.6,P.v.clone().multiplyScalar(.6));Snd.boom(.8);if(!m.tgt)hurt(24);}}
      if(m.foe&&!m.tgt&&!dead){warn=1;if(D<nd){nd=D;near=m;}}}
    if(m.p.y<4){dead=true;splash(m.p.setY(1),1.4);}
    if(dead){if(!tp)boom(m.p,.8);world.remove(m.m);msl.splice(i,1);continue;}
    m.p.addScaledVector(m.d,m.s*dt);m.m.position.copy(m.p);m.m.lookAt(tv.copy(m.p).sub(m.d));m.sm-=dt;if(m.sm<0){m.sm=.026;puff(tv.copy(m.p).addScaledVector(m.d,-2.5),{k:0,l:rnd(1.5,2.3),s0:.7,s1:rnd(3,4.6),a:.62,c:[.80,.81,.84],d:1});}}
  for(let i=flares.length-1;i>=0;i--){const f=flares[i];f.t+=dt;f.v.multiplyScalar(exp(-dt*.7));f.v.y-=9*dt;f.p.addScaledVector(f.v,dt);if(random()<dt*34)puff(f.p,{k:0,l:1.3,s0:.4,s1:2.4,a:.4,c:[.8,.8,.82]});if(random()<dt*46)puff(f.p,{k:2,l:.10,s0:2.6,s1:3.6});if(f.t>3.4)flares.splice(i,1);}
  for(let i=chutes.length-1;i>=0;i--){const c=chutes[i];c.t+=dt;c.v.multiplyScalar(exp(-dt*.9));c.v.y=lerp(c.v.y,-6,dt*.8);c.p.addScaledVector(c.v,dt);c.m.position.copy(c.p);c.m.rotation.set(sin(c.t*1.3)*.13,0,cos(c.t)*.13);c.m.scale.setScalar(clamp(c.t*1.5,.05,1));if(c.t>40||c.p.y<4){world.remove(c.m);chutes.splice(i,1);}}
  G.warn=warn;G.wm=near;if(warn){G.wt=(G.wt||0)-dt;if(G.wt<0){G.wt=clamp(nd/2200,.09,.35);Snd.beep(2300,.05,.13);}}
  P.mT=(P.mT||0)+dt;if(P.msl<(G.four?1:8)&&P.mT>(G.four?7:3.2)){P.mT=0;P.msl++;}P.flT=(P.flT||0)+dt;if(P.flr<6&&P.flT>7){P.flT=0;P.flr++;}}
function shipHit(s,e){s.hp--;G.stats.hits++;G.hm=.3;boom(e.setY(14),5.5);Snd.boom(clamp(1600/e.distanceTo(P.pos),.3,1));shake(.3);s.fire=(s.fire||0)+1;if(s.hp<=0){G.kill=(G.kill||0)+1;G.pop=.9;for(let i=0;i<3;i++)boom(jit(s.o.getWorldPosition(V()).setY(16),30),6);}}

/* ───────── 場面 ───────── */
function*wait(s){while(s>0)s-=yield;}
function*until(f,lim=1e9){let t=0;while(!f()&&t<lim)t+=yield;}
function*whiteout(fn){G.whiteT=1;yield*wait(1.5);fn();yield*wait(.35);G.whiteT=0;}
function place(y,pit=0){P.pos.y=y;P.pitch=pit;P.roll=0;aim.x=aim.y=0;}
function placeFleet(dist){const f=V(-sin(P.yaw),0,-cos(P.yaw));fleet.position.copy(P.pos).addScaledVector(f,dist).setY(0);fleet.rotation.y=P.yaw+rnd(-.35,.35);fleet.visible=true;cvE.position.set(0,0,0);cvE.rotation.set(0,0,0);cvE.sunk=0;fires.length=0;home.visible=false;fleet.updateMatrixWorld(true);}
function spawnWave(n){const r=V().crossVectors(P.f,UP).normalize();for(let i=0;i<n;i++)addFoe(P.pos.clone().addScaledVector(P.f,2000+i*140).addScaledVector(r,(i-n/2)*300).add(V(0,rnd(-60,320),0)),i*.9);}
function*fight(total,at,title){let made=0;G.kill=0;while(G.kill<total){const live=foes.filter(ok).length;if(live<at-1&&made<total||made===0){const n=min(at-live,total-made);spawnWave(n);made+=n;}
    obj(title,`中国軍機を退けろ　残り ${total-G.kill}`);yield;}}
function basePlane(){P.air=true;P.ctrl=true;P.hp=max(P.hp,100);P.ammo=300;P.msl=8;P.flr=6;P.rel=0;P.scope=false;P.hold=false;for(const m of pals)if(m.up)m.p.copy(P.pos).add(tv.copy(m.o).applyAxisAngle(UP,P.yaw));}
function*shipCine(big){ // 命中を外から見る
  const s=fleet.position.clone(),a=P.yaw+.9;G.cine=t=>{const an=a+t*.09;cam.position.set(s.x+sin(an)*270,34+t*7,s.z+cos(an)*270);cam.lookAt(s.x,26+t*5,s.z);cam.fov=46;};G.cineT=0;P.safe=true;P.auto={pitch:.28};
  P.pos.y=max(P.pos.y,190);P.pitch=.1;P.spd=130;clearFoes();
  const pt=(z,x=0)=>cvE.localToWorld(V(x,DECK+2,z));
  G.slow=.5;Snd.boom(1);boom(pt(10),7);shake(.7);fires.push({z:10,x:0,s:7},{z:-40,x:4,s:4});yield*wait(.9);G.slow=1;
  for(const z of big?[-50,46,-84,70,0]:[-46,50,84]){boom(pt(z,rnd(-8,8)),rnd(5,big?10:7));Snd.boom(.9);shake(.5);fires.push({z,x:rnd(-8,8),s:rnd(4,7)});cvE.sunk+=.25;yield*wait(rnd(.45,.8));}
  yield*wait(1.6);G.cine=null;P.safe=false;P.auto=null;G.fade=0;}
/* ───────── 選択・目印・海の上の人 ───────── */
const props=[],RAD=1150;
function endPick(){G.opts=0;$('cho').hidden=true;}
$('cho').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b)G.pick=+b.dataset.i;});
function*choose(t,L,sec=11,def=0){G.pick=-1;G.opts=L.length;const c=$('cho');c.children[0].textContent=t;c.children[1].replaceChildren(...L.map((s,i)=>{const b=document.createElement('button');b.type='button';b.dataset.i=i;const k=document.createElement('kbd');k.textContent=i+1;b.append(k,s);return b;}));c.hidden=false;const s0=G.slow,saf=P.safe;G.slow=.3;P.safe=true;let q=sec;Snd.beep(900,.06,.08);
  while(G.pick<0&&q>0){q-=(yield)/.3;c.children[2].style.width=max(0,q/sec*100)+'%';}G.slow=s0;P.safe=saf;endPick();Snd.click();return G.pick<0?def:G.pick;}
const bear=p=>{const a=Math.atan2(-(p.x-P.pos.x),-(p.z-P.pos.z));return Math.round((((-a*180/PI+225)%360)+360)%360/5)*5%360;};
const raftM=new THREE.MeshStandardMaterial({color:0xff5a10,roughness:.6}),raftB=new THREE.MeshStandardMaterial({color:0x20262a,roughness:.8});
function mkRaft(){const g=new THREE.Group(),a=new THREE.Mesh(new THREE.TorusGeometry(2.6,.75,10,22).rotateX(PI/2).translate(0,.5,0),raftM),b=new THREE.Mesh(new THREE.CapsuleGeometry(.4,1,4,8).translate(.4,1.3,0),raftB),h=new THREE.Mesh(new THREE.SphereGeometry(.34,12,8).translate(.4,2.4,0),raftM);g.add(a,b,h);world.add(g);props.push(g);return g;}
const heloM=new THREE.MeshStandardMaterial({color:0xe9ebe8,roughness:.45,metalness:.1}),discM=new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false});
function mkHelo(){const g=new THREE.Group(),ad=(q,m)=>g.add(new THREE.Mesh(q,m));ad(new THREE.CapsuleGeometry(1.35,5.4,8,18).rotateX(PI/2),heloM);ad(new THREE.CylinderGeometry(.55,.28,8.4,12).rotateX(PI/2).translate(0,.55,6.8).rotateY(0),heloM);ad(new THREE.BoxGeometry(.18,2.6,1.5).translate(0,1.7,10.8),raftM);ad(new THREE.BoxGeometry(2.76,.55,4.6).translate(0,-.1,.2),raftM);ad(new THREE.SphereGeometry(1.28,18,12).scale(1,.9,1.1).translate(0,.22,-2.7),raftB);ad(new THREE.BoxGeometry(1.7,.9,3.2).translate(0,1.55,.3),heloM);ad(new THREE.CylinderGeometry(.14,.14,.9,8).translate(0,2.2,.3),raftB);
  const d=new THREE.Mesh(new THREE.CircleGeometry(8.2,40).rotateX(-PI/2).translate(0,2.7,.3),discM);g.add(d);const bl=new THREE.Group();bl.position.set(0,2.72,.3);for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(8.1,.05,.42).translate(4.1,0,0),raftB);b.rotation.y=i*PI/2;bl.add(b);}g.add(bl);g.bl=bl;const w=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,20,5).translate(1.6,-10,0),raftB);w.visible=false;g.add(w);g.wire=w;world.add(g);props.push(g);return g;}
// 遭難者を探し、救難ヘリが吊り上げるまで上空を守る
function*rescue(who,p,first){const g=mkRaft(),hl=mkHelo();g.position.copy(p);hl.visible=false;let t=0,seen=false,k=0,smk=0,called=0;const sm=dt=>{smk-=dt;g.position.y=sin(G.t*1.1)*.4;g.rotation.set(sin(G.t)*.06,G.t*.05,cos(G.t*.8)*.06);if(smk<0){smk=.10;puff(jit(tv.copy(p).setY(3).clone(),1),{k:0,v:V(rnd(2.5,4),rnd(11,15),rnd(-1,1)),l:rnd(8,10),s0:3,s1:rnd(26,36),a:.9,d:.10,c:[1.5,.36,.03]});}};
  const mk={p:()=>V(p.x,30,p.z),t:who};
  while(k<1){const dt=yield;t+=dt;sm(dt);const D=Math.hypot(P.pos.x-p.x,P.pos.z-p.z);
    if(!seen){if(t>called){called=t+13;say('救難ヘリ',`発信は、そちらから方位${String(bear(p)).padStart(3,'0')}、およそ${max(1,Math.round(D/1000))}キロ。橙色の煙を探してください`,4.4);}obj('遭難者を探せ',`方位 ${String(bear(p)).padStart(3,'0')}　橙色の煙`);if(first&&t>3&&t<14)hint('目盛り','画面上の方位の数字を合わせて飛ぶ');else hint(null);if(t>32&&!G.marks.includes(mk))G.marks.push(mk);
      if(D<950){seen=true;hint(null);Snd.beep(1400,.1,.1);if(!G.marks.includes(mk))G.marks.push(mk);say('カイト',`いた！　${who}を発見。手を振ってる！`,2.8);say('救難ヘリ','確認しました。そちらへ向かいます。上空の警戒を頼みます',3);hl.visible=true;hl.position.copy(p).add(V(-900,120,500));}}
    else{const inR=D<800&&P.pos.y<650;k+=inR?dt/15:0;obj('上空を守れ',inR?`${who}を吊り上げ中　${Math.round(k*100)}%`:'離れすぎている。救助地点へ戻れ');hint(k<.35?K('S','減速'):null,'速度を落とし、大きく旋回して見守る');
      const q=tv.copy(p).add(V(-1.6,lerp(24,60,smooth(.93,1,k)),0)),dx=q.x-hl.position.x,dz=q.z-hl.position.z,hd=Math.hypot(dx,dz);hl.position.lerp(q,min(1,dt*(hd>60?.36:.9)));if(hd>25)hl.rotation.y=Math.atan2(-dx,-dz);hl.rotation.x=-clamp(hd*.0008,0,.24);hl.wire.visible=hd<14&&k<.95;if(hd<40&&random()<dt*30){const a=rnd(0,6.3);puff(V(p.x+cos(a)*9,1,p.z+sin(a)*9),{k:3,v:V(cos(a)*13,3,sin(a)*13),l:1.1,s0:2,s1:8,a:.5,d:.6});}if(k>.8)g.children[1].visible=g.children[2].visible=false;}
    hl.bl.rotation.y+=dt*24;}
  hint(null);G.marks=G.marks.filter(x=>x!==mk);G.fx.saved++;Snd.beep(1200,.2,.1);say('救難ヘリ',`${who}を収容！　命に別状はありません！`,3);}
// 撃ち落とせないミサイルを引きつける
function*lures(L){let i=0,t=0;const mk=[];while(i<L.length||mk.some(o=>o.f.mode==='run'&&!o.f.gone)){const dt=yield;t+=dt;if(i<L.length&&t>L[i][1]){const an=Math.atan2(-(P.pos.x-ferry.position.x),-(P.pos.z-ferry.position.z))+L[i][0];const p=ferry.position.clone().add(V(-sin(an)*6800,70,-cos(an)*6800));const f=addFoe(p,0,'sonic');const g=ferry.position.clone().add(V(-sin(an)*1500,90,-cos(an)*1500));const o={p:()=>f.p.distanceTo(P.pos)<2600?f.p.clone():g.clone(),t:'ここで待ち受ける',f};mk.push(o);G.marks.push(o);say('あまぎ管制','高速の対艦ミサイル、接近！　迎撃は間に合わない！',2.8);i++;}
    let near=1e9;for(const o of mk){const D=o.f.p.distanceTo(P.pos);if(o.f.mode!=='run'||o.f.gone){G.marks=G.marks.filter(x=>x!==o);continue;}o.t=D<LURE?'今だ':D<2600?`${fmt(D)} m`:'ここで待ち受ける';near=min(near,D);}
    obj('囮になれ',near<LURE?'今だ、フレア！':'ミサイルの前へ出て、近づいたらフレアで引きつける');hint(near<LURE?K('Q','フレア'):near<1e8?'囮':null,near<LURE?'撒け！':'撃っても落とせない。船との間に割り込む');if(P.flr<2)P.flr=2;
    if(G.ferryHp<=0){G.ferryHp=0;lose('避難船を守れなかった');yield*wait(99);}}
  hint(null);G.marks=[];}
const chapters=[
 function*(){yield*I.film();},function*(){yield*I.brief();},function*(){yield*I.hang();},function*(){yield*I.deck();},
 function*(){ // 発艦前の点検と発艦
  I.leave();toFly();setPal('day');placeMe();P.air=false;P.ctrl=false;home.visible=true;fleet.visible=false;ferry.visible=false;isle.visible=true;isle.position.set(0,0,-3000);cloudA=1;I.ex=1;deckPlanes(false);G.launch=0;me.ps=0;ck.eng=0;
  for(const p of pals){p.up=true;p.m.visible=true;p.p.set(p.o.x*4,260+p.o.y*6,-1000+p.o.z*4);}G.fade=0;G.fadeT=1;yield*wait(.8);
  say('ハヤテ','カイト、聞こえますか。二番機、準備完了です');say('カイト','聞こえてる。落ち着いていこう');obj('発艦前点検','操縦桿を左右に動かす');hint(K('マウス / 矢印','左側をなぞる'),'左右いっぱいに');
  let a=0,b=0;yield*until(()=>{a=max(a,aim.x);b=min(b,aim.x);return a>.5&&b<-.5;});Snd.click();obj('発艦前点検','操縦桿を前後に動かす');hint(K('マウス / 矢印','左側をなぞる'),'上下いっぱいに');a=b=0;aim.y=0;yield*until(()=>{a=max(a,aim.y);b=min(b,aim.y);return a>.5&&b<-.5;});Snd.click();say('あまぎ管制','操縦系統、異常なし。エンジン始動を許可する');
  obj('始動','エンジンをかける');hint(K('左クリック / W','射撃'),'始動');inp.fire=false;yield*until(()=>inp.fire||keys.KeyW);hint(null);obj(null);inp.fire=false;keys.KeyW=false;Snd.motor(0);Snd.burst(.5,1.4,300,900);ck.eng=1;let t0=0;
  while(t0<3.4){const dt=yield;t0+=dt;P.thr=.35*smooth(.3,3,t0);shake(.03);}
  say('あまぎ管制','カイト、発艦を許可する。……全員で帰ってこい');obj('発艦','出力を全開にして飛び立て');
  while(P.pos.z>-124){const dt=yield;const on=inp.fire||keys.KeyW||inp.boost;hint(on||P.spd>45?null:K('左クリック / W','射撃'),'押し続けて加速');me.ab=on;
    P.thr=lerp(P.thr,on?1:.3,dt*2.4);P.spd=max(0,P.spd+(on?22*P.thr:-4)*dt);P.pos.z-=P.spd*dt;P.shk=P.spd/75;}
  hint(null);P.shk=0;P.air=true;P.ctrl=true;P.msl=8;P.flr=6;P.ammo=300;P.hold=true;P.spd=max(P.spd,85);P.auto={pitch:.24};inp.fire=false;yield*wait(2.4);P.auto=null;
  obj('編隊合流','三枝隊長に続いて上昇する');G.mark='pals';say('三枝隊長','全機、よく上がった。高度を取るぞ');hint(K('マウス / 矢印','左側をなぞる'),'操縦。機首が照準を追います');
  yield*wait(5);hint(K('Shift','加速'),'押すとアフターバーナー');yield*wait(4);hint(null);say('ハヤテ','島が見えます。……あんなに静かなのに');say('カイト','静かなままにしておくのが、今日の仕事だ');
  yield*until(()=>P.pos.y>900&&!subs.length&&subT<=0,26);G.mark=null;},
 function*(){ // 並走と警告
  G.music=.25;G.fx.turn=0;yield*whiteout(()=>{P.pos.x=P.pos.z=0;P.yaw=0;place(2300,.0);P.spd=150;home.visible=false;fleet.visible=false;ferry.visible=false;isle.visible=true;isle.position.set(0,0,-1500);cloudA=1;setPal('day');basePlane();for(const p of pals){p.solo=null;p.up=p.m.visible=true;}});
  P.hold=true;G.peace=true;G.kill=0;const a=addFoe(P.pos.clone().addScaledVector(P.f,1000).add(V(130,40,0)),0),b=addFoe(P.pos.clone().addScaledVector(P.f,930).add(V(230,58,0)),0);a.mode='lead';a.h=P.yaw;a.side=-1;a.d.copy(P.f);a.s=140;b.mode='wing';b.lead=a;
  say('あまぎ管制','南西から二機。応答なし。最後の避難船まで百キロを切っている');say('三枝隊長','カイト、横に並べ。操縦席から見える距離までだ。撃つな',3.6);
  const S=G.slot={f:a,near:false,lon:0,k:0};let t=0,h1=0;
  while(S.k<1){const dt=yield;t+=dt;const rt=tv.crossVectors(a.d,UP).normalize(),q=tv2.subVectors(a.p,P.pos);S.lon=q.dot(a.d);const lat=-q.dot(rt),dy=q.y,D=q.length();S.near=D<420&&P.f.dot(a.d)>.8;S.in=S.near&&abs(S.lon)<75&&abs(lat)>18&&abs(lat)<135&&abs(dy)<55;S.p=a.p.clone().addScaledVector(rt,lat<0?-60:60).setY(a.p.y);S.k=clamp(S.k+(S.in?dt/7:-dt/24),0,1);
    if(D<17){hurt(6);say('ハヤテ','近い！　離れて！',1.2);a.p.y+=6;}
    obj('横に並べ',S.in?'そのまま。相手の操縦士がこちらを見ている':D>450?'前方の二機に追いつく':S.lon<-60?'前に出すぎた。減速して待つ':'相手の真横につける');
    hint(D>450?K('W / Shift','加速'):S.lon<-60?K('S','減速'):S.in?null:K('マウス / 矢印','左側をなぞる'),D>450?'追いつく':S.lon<-60?'速度を落とす':'そっと寄せる');if(S.k>.4&&!h1){h1=1;say('カイト','……見えた。向こうも、こっちを見てる',2.6);}}
  hint(null);obj('警告','言葉を選ぶ');say('カイト','こちらは航空自衛隊。貴機は日本の領空に接近している。直ちに進路を変えよ',4.6);yield*until(()=>!subBusy(),9);
  const c=yield*choose('隊長機の操縦士に、何を伝える？',['下にいるのは、避難する住民の船だ','これ以上進めば、撃つ','黙って翼を振る']);G.slot=null;let N=6;
  if(c===0){say('カイト','下の船には八百二十人、島の住民だけが乗っている。子どももいる。その目で確かめてくれ',4.6);say('中国軍機','…………隊長機より各機。目標は、民間船だ。私は、降りる',4.2);a.mode='leave';G.fx.turn=2;N=4;}
  else if(c===1){say('カイト','これ以上進めば撃つ。繰り返す、これ以上進めば撃つ',3);say('中国軍機','脅しのつもりか。各機、散開',2.8);a.mode='cross';a.t=4;N=8;}
  else{P.wag=G.t;say('ハヤテ','……翼を、振り返しました',2.4);a.rock=.5;yield*wait(2.6);a.rock=0;say('中国軍機','隊長機、燃料に不安あり。帰投する。……そういうことにしておく',3.8);a.mode='leave';G.fx.turn=1;N=5;}
  a.away=tv.set(-.75,.12,.65).applyAxisAngle(UP,P.yaw).normalize().clone();if(a.mode!=='leave'){}
  yield*until(()=>!subBusy(),12);const p=pals[1];b.mode='cross';b.lead=null;b.t=3;b.ox=.4;launchM(b.p,tv.subVectors(p.p,b.p).normalize().clone(),200,null,true).t=6.9;yield*wait(.5);boom(p.p.clone().add(V(0,6,0)),1.8,P.v.clone());Snd.boom(.8);shake(.5);G.music=1;say('ハヤテ','二番機が撃ってきた！　三番機、被弾！',2.4);p.up=false;p.fall=2.6;chutes.push({p:p.p.clone(),v:V(0,20,0),t:0,m:mkChute()});say('三枝隊長','落下傘は見えた。必ず拾う。……全機、応戦を許可する！',3);
  P.hold=false;G.peace=false;G.dogs=1;for(const f of foes)f.t=rnd(1,3);obj('空戦','中国軍機を退けろ');hint(K('右クリック / E','ミサイル'),'前方の相手を捉え、四角が赤くなったらミサイル発射');
  const F=fight(N,3,'空戦');t=0;let r=F.next(),fh=0;while(!r.done){const dt=yield;t+=dt;if(t>8&&t<8.1)hint(K('S','減速'),'速度を落とすと小回りがきく。後ろに回り込め');if(t>15&&!fh)hint(null);if(G.warn&&!fh){fh=1;hint(K('Q','フレア'),'ミサイル警報！　フレアを撒く');}if(fh){fh+=dt;if(fh>6)hint(null);}r=F.next(dt);}
  hint(null);obj(null);say('三枝隊長',c===0?'言葉で二機減らしたな。撃つより、ずっと難しいことだ':'空域は開いた。だが、本命はこれからだ',3.2);yield*wait(3.6);G.dogs=0;clearFoes();},
 function*(){ // 避難船の護衛
  G.music=.8;G.fx.hay='';G.fx.lure=0;yield*whiteout(()=>{P.pos.x=P.pos.z=0;P.yaw=0;place(620,-.04);P.spd=150;home.visible=false;fleet.visible=false;isle.visible=true;isle.position.set(0,0,0);cloudA=.45;setPal('day');basePlane();for(const p of pals)palUp(p);ferry.visible=true;ferry.position.set(0,0,-1900);ferry.rotation.y=.5;});
  G.ferryHp=100;G.mark='ferry';G.kill=0;say('避難船','こちら避難船みさき丸。乗客八百二十名。全速で東へ向かっています');say('あまぎ管制','巡航ミサイル接近！　狙いは船だ！');say('ハヤテ','あの船に、祖母が乗ってるんです。……一発も通しません');
  const dead=function*(){if(G.ferryHp<=0){G.ferryHp=0;lose('避難船を守れなかった');yield*wait(99);}};
  const send=L=>L.forEach(([ty,an,d],i)=>addFoe(ferry.position.clone().add(V(-sin(an)*d,ty==='cruise'?60:160,-cos(an)*d)),i*.6,ty));
  const wave=function*(L,txt){let n=L.length,k0=G.kill;send(L.map(([a,b,c])=>[a,b+P.yaw,c]));while(G.kill-k0<n){yield;obj('避難船を守れ',`${txt}　残り ${n-(G.kill-k0)}`);yield*dead();}};
  yield*wait(2);yield*wave([['cruise',-.4,5200],['cruise',0,5500],['cruise',.4,5900]],'巡航ミサイルを落とせ');say('避難船','今のは……海の上で、花火みたいに……。ありがとう、続けてください');yield*wait(1.2);G.music=1;
  say('三枝隊長','次は速い。機関砲もミサイルも追いつかん。……熱源で、こっちへ引っ張るしかない',4);yield*wait(2.5);yield*lures([[.25,0],[-.35,17],[.5,25]]);
  yield*wait(2);
  // 船か、ハヤテか
  const hy=pals[2],H=hy.solo={a:0,r:360,c:P.pos.clone().add(tv.set(-sin(P.yaw+1.7),0,-cos(P.yaw+1.7)).multiplyScalar(2300)).setY(760)};hy.p.copy(H.c);const js=[.55,.85].map(l=>{const f=addFoe(H.c.clone(),0);f.mode='hunt';f.prey=H;f.lag=l;f.hp=3;return f;});
  const k1=G.kill,b0=Math.atan2(-(H.c.x-ferry.position.x),-(H.c.z-ferry.position.z))+PI;send([['cruise',b0-.15,4700],['cruise',b0+.2,5100]]);const cr=foes.slice(-2);const mh={p:()=>hy.p.clone(),t:'ハヤテ'};G.marks=[mh];say('ハヤテ','後ろに二機！　振り切れない！',2.2);say('あまぎ管制','反対側から巡航ミサイル二発、船へ向かう！　残りは君だけだ！',3);say('ハヤテ','カイトさん、船を！　船を守ってください！',2.6);
  let T=36,hd=0;const alive=()=>js.filter(f=>ok(f)&&!f.gone).length;while(alive()&&T>0||cr.some(f=>!f.gone)){T-=yield;yield*dead();const n=alive(),c2=cr.filter(f=>!f.gone).length;mh.t=n?`ハヤテ　あと${Math.max(0,Math.ceil(T))}秒`:'ハヤテ';obj('船か、ハヤテか',`${n&&T>0?`ハヤテを追う機 ${n}　`:''}${c2?`船へ向かうミサイル ${c2}`:''}`);
    if(!n&&!hd){hd=1;hy.solo=null;G.marks=[];say('ハヤテ','……助かった。ばあちゃんに怒られるところだった',3);}
    if(n&&T<=0&&!hd){hd=2;G.fx.hay='down';G.marks=[];boom(hy.p,2);Snd.boom(.6);hy.solo=null;hy.up=false;hy.fall=2.4;chutes.push({p:hy.p.clone(),v:V(0,16,0),t:0,m:mkChute()});for(const f of js)if(ok(f)){f.mode='leave';f.away=V(-.7,.1,.6).normalize();}say('ハヤテ','すみません……脱出します！',2.2);say('三枝隊長','落下傘を確認。……カイト、今は船だ。必ず迎えに行く',3.4);}}
  yield*wait(2.5);say('三枝隊長','最後の一波だ。落とすのと引きつけるの、両方やれ！',3);
  {const k0=G.kill;send([['cruise',P.yaw-.9,5600],['cruise',P.yaw-.7,6000],['drone',P.yaw+.7,3800],['drone',P.yaw+.8,3900],['drone',P.yaw+.95,4000]]);const L=lures([[.1,9]]);let r=L.next(),d1=false;while(G.kill-k0<6||!d1){const dt=yield;yield*dead();if(!d1){r=L.next(dt);if(r.done)d1=true;}if(!foes.some(f=>f.type==='sonic'&&f.mode==='run')){hint(null);obj('避難船を守れ',`最後の一波を止めろ　残り ${max(0,6-(G.kill-k0))}`);}}G.marks=[];hint(null);}
  obj(null);G.mark=null;say('避難船','全弾、逸れました！　船は無事です！');if(G.fx.hay!=='down')say('ハヤテ','よし……よし！');yield*wait(4.5);clearFoes();},
 function*(){ // 低空侵入
  G.music=.35;G.fx.seen=false;moodT=1;yield*whiteout(()=>{P.pos.x=P.pos.z=0;P.yaw=0;place(75,0);P.spd=160;mood=moodT=1;applyMood();envMap();home.visible=false;ferry.visible=false;isle.visible=false;cloudA=.5;basePlane();for(const p of pals)p.m.visible=p.up=false;placeFleet(12500);cvE.position.set(0,0,0);for(const e of esc)e.visible=true;});
  const pk=[[esc[5],-650,-4200],[esc[6],900,-6600],[esc[2],-800,-8700]].map(([e,x,z])=>{const w=V(x,0,z);e.position.copy(fleet.worldToLocal(w.clone()));return w;});fleet.updateMatrixWorld(true);
  tships.length=0;P.floor=26;P.hold=true;P.msl=4;G.four=true;G.kill=0;const D=G.det={v:0,pk,alt:130};G.mark='ship';
  say('あまぎ管制','巡航ミサイルの発射艦を捕捉。四隻。手前に哨戒艦が三隻、レーダーで見張っている');say('三枝隊長','海面を這っていけ。見つからなければ、撃ち合わずに済む。弾は四発、一隻に一発だ',4.6);say('三枝隊長','狙うのは発射装置だけだ。沈める必要はない',3);let t=0;
  const dist=()=>Math.hypot(P.pos.x-fleet.position.x,P.pos.z-fleet.position.z);
  while(dist()>5200&&D.v<1){const dt=yield;t+=dt;hint(t<9?'高度':t<18?'輪':null,t<9?`${D.alt} m より下を飛び続ける`:'橙色の輪は哨戒艦のレーダー。外を回り込む');let e=max(0,P.pos.y-D.alt)/170;for(const k of pk)e+=max(0,1-Math.hypot(P.pos.x-k.x,P.pos.z-k.z)/RAD)*(P.pos.y<55?.85:1.5);D.e=e;D.v=clamp(D.v+(e>0?e*.42:-.07)*dt,0,1);if(e>.05){D.b=(D.b||0)-dt;if(D.b<0){D.b=lerp(.6,.12,D.v);Snd.beep(700+D.v*900,.04,.09);}}
    obj('低空侵入',e>.05?(P.pos.y>D.alt?'高すぎる。海面へ降りろ':'レーダーの輪の中だ。離れろ'):`気づかれずに近づけ　あと ${((dist()-5200)/1000).toFixed(1)} km`);if(random()<dt*20&&P.pos.y<60)puff(P.pos.clone().addScaledVector(P.f,60).setY(1).add(V(rnd(-22,22),0,0)),{k:3,v:V(0,5,0),l:.7,s0:2,s1:7,a:.35,d:.5});}
  hint(null);const seen=D.v>=1;G.fx.seen=seen;G.det=null;G.music=1;P.hold=false;P.floor=0;tships.push({o:cvE,hp:1},{o:esc[0],hp:1},{o:esc[1],hp:1},{o:esc[3],hp:1});let sam=seen?2:9,hot=seen;
  if(seen){say('あまぎ管制','探知された！　全艦、こちらを向いた！');if(dist()>7200)say('三枝隊長','もう隠れるな。最短で突っ込め！');}else say('三枝隊長','気づかれていない。……上がれ、今だ！');G.flak=seen?.75:0;
  hint(K('右クリック / E','ミサイル'),'一隻ずつ捉えて一発。同じ艦に二発撃たない');t=0;const M=tships;
  while(M.some(s=>s.hp>0)){const dt=yield;t+=dt;if(t>9)hint(null);const n=M.filter(s=>s.hp>0).length;obj('対艦攻撃',`発射装置を止めろ　残り ${n} 隻`);if(!hot&&n<4){hot=true;G.flak=.45;}if(hot)sam-=dt;if(sam<0&&msl.filter(m=>m.foe).length<(seen?2:1)){sam=seen?rnd(5,7):rnd(8,11);const s=pick(M.filter(s=>s.hp>0));if(s){const o=s.o.getWorldPosition(V()).setY(20);if(o.distanceTo(P.pos)<6500)launchM(o,V(rnd(-.2,.2),1,rnd(-.2,.2)),90,null,true);}}
    for(const s of M)if(s.fire&&random()<dt*9){const p=s.o.localToWorld(V(rnd(-5,5),14,rnd(-30,-10)));puff(p,{k:1,v:V(rnd(2,8),rnd(12,24),0),l:rnd(1.2,2),s0:4,s1:13,d:.3});if(random()<.5)puff(p,{k:0,v:V(rnd(6,12),rnd(16,28),0),l:rnd(5,8),s0:8,s1:30,a:.7,d:.12,c:[.03,.03,.034]});}
    const fp=fleet.position;if(tv.subVectors(P.pos,fp).setY(0).dot(P.f)>4200){yield*whiteout(()=>{const y=P.yaw;P.pos.copy(fp).add(V(sin(y)*6000,0,cos(y)*6000));place(420,-.05);});}}
  hint(null);obj(null);G.mark=null;G.flak=0;G.four=false;for(const m of msl)world.remove(m.m);msl.length=0;G.cineT=0;P.safe=true;P.auto={pitch:.2};{const s=fleet.position.clone(),a=P.yaw+.9;G.cine=u=>{const an=a+u*.07;cam.position.set(s.x+sin(an)*300,46+u*5,s.z+cos(an)*300);cam.lookAt(s.x,22,s.z);cam.fov=46;};fires.push({z:-22,x:0,s:4});}
  say('あまぎ管制','四隻とも発射装置の停止を確認。……艦は、浮いている',3.4);say('三枝隊長','それでいい。乗っている連中を沈めに来たわけじゃない',3.4);yield*wait(7);G.cine=null;P.safe=false;P.auto=null;tships.length=0;fires.length=0;},
 function*(){ // 救難と一騎打ち
  G.music=.12;G.fx.saved=0;G.fx.foeSaved=G.fx.spare=false;const hd=G.fx.hay==='down';if(G.ferryHp===undefined)G.ferryHp=100;
  yield*whiteout(()=>{P.pos.x=P.pos.z=0;P.yaw=0;place(520,.0);P.spd=150;mood=moodT=.45;applyMood();envMap();home.visible=false;ferry.visible=false;fleet.visible=false;isle.visible=true;isle.position.set(0,0,-1500);cloudA=.8;basePlane();for(const p of pals)palUp(p);});P.hold=true;
  say('三枝隊長','約束の時間だ。海に落ちた仲間を迎えに行く',3);
  yield*rescue('三番機の操縦士',V(1900,0,-2300),true);yield*wait(1.5);if(hd){yield*rescue('ハヤテ',V(-1700,0,2100));say('ハヤテ','……来てくれると、思ってました。船は？',3);say('カイト','無事だ。帰ったら自分で会いに行け',2.6);yield*wait(5);}
  say('救難ヘリ','もう一つ、発信があります。……中国軍の操縦士です',3.2);say('あまぎ管制','カイト、船を追う機影が一つ。急いでほしい',3);yield*until(()=>!subBusy(),9);
  const c=yield*choose('どうする？',['相手の操縦士も救う（船への到着は遅れる）','船へ急ぐ']);
  if(c===0){say('カイト','海の上では、敵も味方もない。向かう',2.8);const q=P.pos.clone().addScaledVector(P.f,2600).setY(0).add(V(700,0,0));if(q.x<-1000&&q.z<900&&q.z>-7500)q.x=1500;yield*rescue('中国軍の操縦士',q);G.fx.foeSaved=true;G.ferryHp=max(12,G.ferryHp-14);say('避難船','機銃を受けました！　けが人はいません、まだ走れます！',3);}
  else{say('カイト','……すまない。ヘリに任せる',2.6);say('救難ヘリ','了解。日が沈むまで、探し続けます',2.8);yield*wait(3);}
  yield*until(()=>!subBusy(),8);
  G.music=1;P.hold=false;P.msl=8;yield*whiteout(()=>{place(1700,.02);P.spd=160;mood=moodT=.75;applyMood();envMap();cloudA=1;});
  const a=addFoe(P.pos.clone().addScaledVector(P.f,2400).add(V(0,260,0)),0,'ace');say('中国軍機',G.fx.foeSaved?'……海にいた部下を、拾ってくれたそうだな。だが、命令は変わらない':'上手いな、日本の。だが私にも、帰りを待つ者がいる',4);say('カイト','なら帰れ！　まだ間に合う！',2.4);hint(K('S','減速'),'小回りで背後を取る。相手はフレアも使う');let t=0;
  while(!a.beat&&t<95){const dt=yield;t+=dt;if(t>10)hint(null);obj('一騎打ち','最後の一機を止めろ');if(a.gone)break;}
  hint(null);obj(null);a.beat=true;P.hold=true;a.mode='cross';a.t=99;a.mc=99;G.peace=true;for(const m of msl)world.remove(m.m);msl.length=0;say('ハヤテ',hd?'（無線）相手、煙を吹いてます。もう撃てないはずです':'相手、煙を吹いてます。もう、撃てないはずです',3);yield*until(()=>!subBusy(),6);
  const d=yield*choose('相手は、もう戦えない',['見逃す。帰れと伝える','とどめを刺す']);P.hold=false;G.peace=false;
  if(d===0){G.fx.spare=true;G.fx.turn++;G.music=.2;a.mode='leave';a.away=tv.set(-.6,.1,.7).applyAxisAngle(UP,P.yaw).normalize().clone();say('カイト','もう終わりだ。帰れ。待っている人がいるんだろう',3.6);say('中国軍機','…………。船は、行ったのか',2.8);say('カイト','ああ。全員、無事だ',2.2);say('中国軍機','そうか。……ならば、いい。いつか、ただの空で会おう',3.8);}
  else{a.final=true;a.hp=0;boom(a.p,1.4);killFoe(a);if(!chutes.length)chutes.push({p:a.p.clone(),v:V(0,16,0),t:0,m:mkChute()});G.music=.2;say('中国軍機','……船は、行ったのか',2.8);say('カイト','ああ。全員、無事だ',2.4);say('中国軍機','そうか。……ならば、いい',2.8);say('カイト','あまぎ、落下傘の位置を送る。救難を頼む',3.);}
  yield*until(()=>!subBusy(),18);yield*wait(1);},
 function*(){ // 帰還と着艦
  const hd=G.fx.hay==='down';G.music=.3;P.ctrl=false;P.safe=true;P.hold=true;clearFoes();if(G.ferryHp===undefined)G.ferryHp=100;yield*whiteout(()=>{P.pos.x=P.pos.z=0;P.yaw=.4;place(210,.0);P.spd=120;fleet.visible=home.visible=false;setPal('dawn');isle.visible=true;isle.position.set(0,0,-2500);cloudA=.6;me.ps=1;ferry.visible=true;ferry.position.copy(P.pos).addScaledVector(P.f,620).add(V(90,0,0)).setY(0);ferry.rotation.y=P.yaw+.1;for(const p of pals){palUp(p);p.p.copy(P.pos).add(tv.copy(p.o).applyAxisAngle(UP,P.yaw));}});
  G.cineT=0;G.cine=t=>{if(t<7){cam.position.copy(ferry.position).add(tv.set(-70,24+t*2,60-t*4));cam.lookAt(tv.copy(P.pos));cam.fov=48;}else{const a=P.yaw-1.9+t*.11;cam.position.copy(P.pos).add(tv.set(sin(a)*24,3+t*.2,cos(a)*24));cam.lookAt(tv.copy(P.pos).addScaledVector(P.f,2));cam.fov=44;}};
  say('避難船','上の皆さん、見えますか。甲板で、みんな手を振っています',4.4);if(!hd)say('ハヤテ','……祖母ちゃん、見えてるかな',2.8);else say('カイト','ハヤテ、ばあちゃんは元気だ。手を振ってるぞ',3);say('あまぎ管制','全部隊へ。停戦の協議が始まった。繰り返す、停戦の協議が始まった',5);yield*until(()=>!subBusy(),18);
  // 着艦
  const TZ=40,TY=EYE;yield*whiteout(()=>{G.cine=null;ferry.visible=false;home.visible=true;isle.position.set(0,0,-3400);G.launch=0;launch.visible=false;for(const s of spots){s.start=false;s.m.visible=s===spots[2];}for(const p of pals)p.m.visible=false;P.air=false;P.ctrl=true;P.yaw=P.pitch=P.roll=0;ck.eng=1;aim.x=aim.y=0;inp.fire=false;P.pos.set(26,TY+165,TZ+1750);});
  const L=G.land={d:1750,x:26,y:9,vx:0,vy:0,ph:0,q:0,n:0,tol:40};say('あまぎ管制','あまぎより、カイト。着艦を許可する。横風に注意',3);let t=0;
  while(L.d>0){const dt=yield;t+=dt;hint(t<9?K('マウス / 矢印','左側をなぞる'):null,'十字を中央に合わせ続ける。風で流される');const v=L.d*.095+8,k=clamp(L.d/500,.25,1);L.vx=lerp(L.vx,aim.x*30*k,min(1,dt*2));L.vy=lerp(L.vy,aim.y*22*k,min(1,dt*2));L.x+=(L.vx+(sin(t*.55)*7+sin(t*1.37+1)*4)*k)*dt;L.y+=(L.vy+(sin(t*.8+2)*4-1)*k)*dt;L.d=max(0,L.d-v*dt);L.tol=5+L.d*.035;const e=Math.hypot(L.x,L.y)/L.tol;L.q+=clamp(1.35-e,0,1)*dt;L.n+=dt;
    L.x=clamp(L.x,-L.tol*2.4,L.tol*2.4);const h=14+L.d*.086;L.y=clamp(L.y,-min(h-9,L.tol*2.4),L.tol*2.4);P.spd=v;P.thr=lerp(P.thr,.45+v*.003,dt*2);P.pos.set(L.x,TY+h+L.y,TZ+L.d);P.roll=lerp(P.roll,-L.vx*.016,dt*3);P.pitch=lerp(P.pitch,.02-clamp(L.d/1750,0,1)*.07+L.vy*.004,dt*3);P.yaw=lerp(P.yaw,-L.vx*.002,dt*2);P.shk=.12;obj('着艦',e<1?`そのまま　あと ${fmt(L.d)} m`:'ずれている。中央へ戻せ');}
  L.hov=true;L.z=0;let vy=0;const y0=14+L.y;L.h=max(8,y0);t=0;say('誘導員','甲板上空、よし。円の中へ、ゆっくり降ろしてください',3.2);
  while(L.h>0){const dt=yield;t+=dt;hint(t<8?K('左クリック / Space','降下'):null,'押すあいだ降りる。離すとゆっくりになる');L.vx=lerp(L.vx,aim.x*6,min(1,dt*2));L.vy=lerp(L.vy,-aim.y*6,min(1,dt*2));L.x+=(L.vx+sin(t*.7)*1.5+sin(t*1.7)*.8)*dt;L.z+=(L.vy+sin(t*.6+2)*1.1)*dt;L.x=clamp(L.x,-13,13);L.z=clamp(L.z,-16,16);const e=Math.hypot(L.x,L.z);vy=lerp(vy,inp.fire?3.4:.25,min(1,dt*1.6));if(L.h<3&&e>5)vy=min(vy,0);L.h-=vy*dt;L.sink=vy;L.e=e;P.spd=0;P.pos.set(L.x,TY+max(0,L.h),TZ+L.z);P.roll=lerp(P.roll,-L.vx*.03,dt*3);P.pitch=lerp(P.pitch,L.vy*.02+.02,dt*3);P.yaw=lerp(P.yaw,0,dt);P.shk=.1;P.thr=.75;
    obj('着艦',L.h<3&&e>5?'円の外だ。中へ寄せろ':`高さ ${max(0,L.h).toFixed(1)} m　降下 ${vy.toFixed(1)} m/秒${L.h<4&&vy>2?'　速い、離して':''}`);if(random()<dt*14&&L.h<9)puff(V(P.pos.x+rnd(-3,3),DECK+.4,P.pos.z+5+rnd(-3,3)),{k:0,v:V(rnd(-14,14),1,rnd(-14,14)),l:1.2,s0:1.4,s1:6,a:.3,c:[.8,.8,.82]});}
  G.fx.land=clamp(L.q/L.n*70+clamp(1-L.e/6,0,1)*15+clamp(1-(vy-1)/2.4,0,1)*15,0,100);G.land=null;hint(null);obj(null);P.pos.y=TY;P.roll=P.pitch=0;P.shk=0;shake(vy>2?.6:.3);Snd.burst(.6,.4,300,90);P.ctrl=false;P.thr=.2;
  say('誘導員',G.fx.land>=85?'見事な着艦です！　おかえりなさい！':'接地！　おかえりなさい！',2.8);yield*wait(3);
  const o=V(P.pos.x,DECK,P.pos.z+4);G.cineT=0;ck.eng=0;P.thr=0;G.cine=t=>{const a=2.5+t*.05;cam.position.set(o.x+sin(a)*19,DECK+2.2+t*.25,o.z+cos(a)*19);cam.lookAt(o.x,DECK+2.6+t*.12,o.z);cam.fov=46;};
  say('三枝隊長',G.fx.saved>=(hd?3:2)?'撃ち落とした数より、連れて帰った数を覚えておけ':'よく守った。全員、よく帰ってきた',4);if(G.fx.spare)say('あまぎ管制','国際波に一言だけ、入っています。「無事に帰った」と',4.2);say('ハヤテ',hd?'（医務室から）次は、ちゃんと自分の翼で帰ります':'カイトさん。……全員で、帰りましたね',3.6);say('カイト','次にこの空を飛ぶときは、何も積まずに行こう',4);yield*until(()=>!subBusy(),26);yield*wait(2);G.fadeT=0;yield*wait(1.4);G.cine=null;finish();}
];
function lose(t){P.ctrl=false;$('dead').firstElementChild.textContent=t;G.fadeT=0;script=(function*(){yield*wait(1.2);G.run=false;show('dead');unlock();})();}
function toFly(){G.stage='fly';G.camF=null;G.film=false;$('ttl').classList.remove('on');}
function placeMe(){P.pos.set(0,EYE,P0Z);P.yaw=P.pitch=P.roll=0;P.spd=0;P.thr=0;P.q.identity();me.ps=0;}
function deckPlanes(film){for(const s of spots){s.m.visible=true;s.start=!film&&(s===spots[0]||s===spots[2]);if(film){s.m.ps=0;}}}
const glowT=cv(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.6)');g.addColorStop(.4,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);}),blobT=cv(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.35,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
const I=makeIntro({world,cam,G,P,U,say,subBusy,obj,hint,keys,inp,Snd,puff,V,DECK,opt,wait,until,K,me,setPal,sun,SUN,skyMat,decalDark,home,fleet,spots,homeEsc,ferry,isle,deckPlanes,P0Z,placeMe,EYE,camF,glowT,blobT,baseFov:()=>base0()});I.capture(renderer);
function startCh(i){G.ch=i;G.run=true;G.paused=false;G.mode='play';clearFoes();shots.length=0;subs=[];subT=0;fires.length=0;hint(null);bombO=null;G.bm.visible=false;P.safe=false;P.auto=null;P.shk=0;P.hp=100;P.scope=false;P.bomb=0;G.cine=null;G.mark=null;G.flak=0;G.dogs=0;G.burn=0;G.slow=1;G.hurt=0;G.whiteT=0;G.fade=0;G.fadeT=1;aim.x=aim.y=0;inp.fire=inp.boost=inp.brake=false;G.slot=G.land=G.det=null;G.marks=[];G.four=false;P.floor=0;endPick();for(const o of props)world.remove(o);props.length=0;P.ammo=300;P.rel=0;P.msl=8;P.flr=6;P.hold=false;G.peace=false;G.warn=0;tships.length=0;lockT=null;for(const c of chutes)world.remove(c.m);chutes.length=0;ferry.visible=false;clearCracks();
  I.reset();const f=i-CH0;if(f>=0){toFly();I.leave();}if(f>1)for(const p of pals)palUp(p);if(f>0){setPal('day');I.ex=1;ck.eng=1;P.air=true;P.pos.y=max(P.pos.y,600);P.pitch=0;P.spd=150;home.visible=false;}if(f===3||f===4){mood=moodT=f===3?1:.75;applyMood();envMap();}
  script=(function*(){for(let k=i;k<chapters.length;k++){G.ch=k;yield*chapters[k]();}})();show(null);$('ui').hidden=false;document.body.classList.add('playing');Snd.init();Snd.vol();}
function newGame(i=0){G.fx={turn:0,hay:'',lure:0,saved:0,foeSaved:false,spare:false,seen:false,land:0};G.stats={kills:0,shots:0,hits:0,msl:0,dmg:0,retry:0,time:0,ferry:100};startCh(i);}
function finish(){const s=G.stats,x=G.fx;s.ferry=G.ferryHp??100;const n=x.saved,sc=s.ferry*.45+n*8+min(3,x.turn)*5+(x.seen?0:7)+x.land*.14+(x.hay==='down'?0:6)+(x.spare?4:0)-s.retry*6;const w=sc>=92?'特等':sc>=76?'一等':sc>=56?'二等':'三等';$('rank').textContent=w;
  $('rows').replaceChildren(...[['避難船の状態',Math.round(s.ferry)+' %'],['引き返させた相手',x.turn+' 機'],['海から救った人',n+' 人'],['ハヤテ',x.hay==='down'?'海から救助':'一緒に帰還'],['低空侵入',x.seen?'探知された':'最後まで気づかれず'],['着艦',x.land>=85?'見事':x.land>=60?'良好':'なんとか'],['撃墜・迎撃',s.kills],['やり直し',s.retry+' 回'],['時間',floor(s.time/60)+' 分 '+floor(s.time%60)+' 秒']].map(a=>{const t=document.createElement('tr');for(const v of a){const d=document.createElement('td');d.textContent=v;t.append(d);}return t;}));G.run=false;show('res');unlock();}
function show(id){for(const i of['title','pause','dead','res'])$(i).hidden=i!==id;if(id){$('ui').hidden=true;document.body.classList.remove('playing');}Snd.vol();}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock();};
const lock=()=>{if(!touch)try{const p=$('hud').requestPointerLock();p?.catch?.(()=>{});}catch{}};$('skip').onclick=()=>{if(G.film){startCh(1);lock();}};
function pause(v){if(!G.run||G.mode!=='play'||G.paused===v)return;G.paused=v;show(v?'pause':null);if(v)unlock();else{$('ui').hidden=false;document.body.classList.add('playing');if(!G.film)lock();}}
$('start').onclick=()=>{saveOpt();newGame(0);};$('quick').onclick=()=>{saveOpt();newGame(CH0);lock();};$('again').onclick=()=>{newGame(CH0);lock();};$('retry').onclick=()=>{G.stats.retry++;startCh(G.ch);lock();};$('resume').onclick=()=>pause(false);$('pbtn').onclick=()=>pause(true);$('recp').onclick=()=>{if(G.ch>=CH0)G.stats.retry++;startCh(G.ch);lock();};
$('full').onclick=()=>{const d=document;if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen?.().catch(()=>{});};

/* ───────── 入力 ───────── */
let locked=false,lockAt=0;document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(locked&&!l&&G.run&&!G.paused)pause(true);locked=l;});
const hud=$('hud');
function trig(v){inp.fire=v;if(v&&G.stage!=='fly')I.pressed=true;}
function sight(){I.pressed=true;fireM();}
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
hold('tf',trig);hold('ts',v=>v&&sight());hold('tb',v=>inp.boost=v);hold('tc',v=>inp.brake=v);hold('tq',v=>v&&useFlare());
addEventListener('keydown',e=>{if(!G.run)return;if(/^(Arrow|Space)/.test(e.code)&&!G.paused)e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(e.code==='KeyP')pause(!G.paused);if(e.code==='Escape')pause(true);if(G.paused)return;if(/^(Digit|Numpad)[123]$/.test(e.code)&&G.opts){const i=+e.code.slice(-1)-1;if(i<G.opts)G.pick=i;}if(e.code==='Space')trig(true);if(e.code==='KeyE'){I.pressed=true;sight();}if(e.code==='KeyQ'||e.code==='KeyF')useFlare();if(e.code==='KeyR'&&P.ammo<300&&!P.rel){P.rel=1.8;Snd.click();}if(e.key==='Shift')inp.boost=true;});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space')inp.fire=false;if(e.key==='Shift')inp.boost=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;inp.fire=inp.boost=inp.brake=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});

/* ───────── 毎フレームの更新 ───────── */
let flakT=0,boomT=0;
function update(rdt){
  const dt=rdt*G.slow;G.t+=dt;U.uT.value=G.t;
  ageParts(dt);burnM.uniforms.k.value=1;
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
    if(P.ctrl&&!P.auto){const tn=clamp((150/max(80,P.spd))**.75,.72,1.5);yr=-cv3(aim.x)*.82*sc*tn;pr=cv3(aim.y)*.74*sc*tn;if(G.slot&&G.slot.near){const w=Math.atan2(-G.slot.f.d.x,-G.slot.f.d.z)-P.yaw;yr+=Math.atan2(sin(w),cos(w))*.9*(1-abs(aim.x));pr+=(Math.asin(clamp(G.slot.f.d.y,-1,1))-P.pitch)*.9*(1-abs(aim.y));}}
    if(P.auto){pr=clamp((P.auto.pitch-P.pitch)*1.6,-.6,.6);if(P.ctrl)yr=-aim.x*.4;}
    // 海面回避
    const loss=P.spd/1.05*(1-cos(min(0,P.pitch)));if(P.floor){const lk=P.pos.y+P.spd*sin(P.pitch)*.9-loss*.3;P.pull=lk<P.floor-8&&P.pitch<-.2;if(lk<P.floor+10)pr=max(pr,clamp((P.floor+10-lk)*.05-P.pitch*2.2,-.3,1.1));}else{const low=P.pos.y-55<loss*1.25&&P.pitch<.12;P.pull=low&&P.pitch<-.25;if(low)pr=max(pr,1.05);}
    if(P.pos.y>4200)pr=min(pr,-.25);
    P.pr=lerp(P.pr||0,pr,min(1,dt*5));P.yr=lerp(P.yr||0,yr,min(1,dt*5));
    P.pitch=clamp(P.pitch+P.pr*dt,-1.42,1.1);P.yaw+=P.yr*dt;P.roll=lerp(P.roll,clamp(P.yr*1.35,-1.1,1.1),min(1,dt*3.2));
    const go=inp.boost||keys.KeyW,brk=inp.brake||keys.KeyS;P.brk=brk&&P.ctrl&&!go;const bst=go&&P.ctrl?95:P.brk?-62:0;let tg=150+bst-sin(P.pitch)*60;if(G.slot&&G.slot.near&&!bst)tg=G.slot.f.s+clamp(G.slot.lon*.45,-22,22);P.spd+=(tg-P.spd)*dt*.7;P.thr=lerp(P.thr,bst?1:.65,dt*2);
  }
  P.q.setFromEuler(te.set(P.pitch,P.yaw,P.roll,'YXZ'));P.f.set(0,0,-1).applyQuaternion(P.q);P.v.copy(P.f).multiplyScalar(P.spd);if(P.air)P.pos.addScaledVector(P.v,dt);P.pos.y=max(P.pos.y,P.air?8:0);
  // 射撃
  P.cd-=dt;if(P.rel>0){P.rel-=dt;if(P.rel<=0){P.rel=0;P.ammo=300;Snd.click();}}
  G.gx=aim.x*.2*(P.scope?0:1);G.gy=aim.y*.15*(P.scope?0:1);P.firing=false;
  if(inp.fire&&P.ctrl&&P.air&&!P.hold&&!P.auto&&!P.rel){P.firing=true;if(P.cd<=0){P.cd=.042;P.ammo--;G.stats.shots++;const s=P.ammo%2?1:-1;
      const o=tv.set(-1.1,.1,-4).applyQuaternion(P.q).add(P.pos).clone(),d=V(0,0,-1).applyEuler(te.set(G.gy,-G.gx,0,'YXZ')).applyQuaternion(P.q);
      let best=.06;const base=d.clone();for(const f of foes){if(!ok(f)||f.type==='sonic')continue;const T=f.p.distanceTo(P.pos)/1300,l=tv2.copy(f.p).addScaledVector(f.d,f.s*T).addScaledVector(P.v,-T).sub(P.pos).normalize(),a=base.angleTo(l);if(a<best){best=a;d.copy(l);}}
      // 弾は自機の速度を引き継ぐ
      d.x+=rnd(-.0035,.0035);d.y+=rnd(-.0035,.0035);shoot(o,d.multiplyScalar(1300).add(P.v),false,1.5);puff(o,{k:2,v:P.v,l:.045,s0:rnd(.7,1.2),s1:1.5,d:0});flash.intensity=opt.calm?.6:2.4;shake(.045);Snd.gun();if(P.ammo<=0){P.rel=2;}}}
  flash.intensity*=exp(-rdt*28);
  // 弾
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.l-=dt;const L=s.v.length()*dt;let dead=s.l<=0||s.p.y<0;
    if(!dead){tv.copy(s.v).normalize();if(s.foe===false){for(const f of foes){if(!ok(f)||f.type==='sonic')continue;tv2.subVectors(f.p,s.p);const k=clamp(tv2.dot(tv),0,L);if(tv2.addScaledVector(tv,-k).lengthSq()<81){f.hp--;G.stats.hits++;G.hm=.12;puff(jit(f.p,1.5),{k:2,v:tv.copy(f.d).multiplyScalar(f.s).clone(),l:.12,s0:1.6,s1:3.2,d:0});if(f.hp<=0)killFoe(f);dead=true;break;}}}
      else if(s.foe){tv2.subVectors(P.pos,s.p);const k=clamp(tv2.dot(tv),0,L);if(tv2.addScaledVector(tv,-k).lengthSq()<16){hurt(4);dead=true;}}}
    if(dead)shots.splice(i,1);else s.p.addScaledVector(s.v,dt);}
  lockTick(dt);mslTick(dt);
  // 敵味方
  for(let i=foes.length-1;i>=0;i--){const f=foes[i];foeTick(f,dt);if(f.gone){world.remove(f.m);foes.splice(i,1);}}
  for(const p of pals){if(!p.m.visible)continue;p.ph+=dt;if(!p.up){p.fall-=dt;tv.copy(P.f).multiplyScalar(120).y-=70;p.p.addScaledVector(tv,dt);p.m.position.copy(p.p);p.m.rotateZ(dt*4);if(random()<dt*40)puff(p.p,{k:1,v:V(0,8,0),l:1.6,s0:2,s1:10});if(p.fall<0){boom(p.p,2);p.m.visible=false;}continue;}
    if(p.solo){const q=p.solo;q.a+=.36*dt;p.p.set(q.c.x+cos(q.a)*q.r,q.c.y+sin(q.a*2)*30,q.c.z+sin(q.a)*q.r);p.m.position.copy(p.p);p.m.rotation.set(0,PI-q.a,1.,'YXZ');p.m.ab=true;p.m.spin(dt,1);if(random()<dt*10)puff(p.p,{k:0,l:1.6,s0:1,s1:4,a:.5,c:[.2,.2,.2]});continue;}
    const tgt=tv.copy(p.o);if(G.ch<=CH0&&P.pos.y<500){tgt.multiplyScalar(3);tgt.y+=60;}if(P.scope||P.pitch<-.5){tgt.x*=2.4;}if(G.dogs){tgt.x*=2+sin(p.ph*.5);tgt.y+=sin(p.ph*.8)*30;tgt.z*=2;}
    tgt.x+=sin(p.ph*.6)*3;tgt.y+=sin(p.ph*.9)*2;tgt.applyEuler(te.set(P.pitch*.9,P.yaw,0,'YXZ')).add(P.pos);if(tgt.y<60)tgt.y=60;p.p.addScaledVector(P.f,P.spd*dt);const b=tv2.subVectors(tgt,p.p);const lx=b.dot(tv3.set(1,0,0).applyAxisAngle(UP,P.yaw));p.p.addScaledVector(b,min(1,dt*(P.air?.9:0)));if(!P.air)p.p.z-=0;
    p.m.position.copy(p.p);p.m.rotation.set(P.pitch*.9,P.yaw,clamp(-lx*.02,-.8,.8)+P.roll*.5+sin(p.ph*.7)*.05,'YXZ');p.m.ab=inp.boost;p.m.spin(dt,1);}
  for(const d of dogs){d.m.visible=!!G.dogs;if(!G.dogs)continue;d.a+=d.w*dt;const a=d.a+(d.k?.05*Math.sign(d.w):0),r=dogs[d.ph*2].r,h=dogs[d.ph*2].h,w=dogs[d.ph*2].w;d.a=d.k?dogs[d.ph*2].a:d.a;
    d.p.set(P.pos.x+cos(a)*r,max(150,P.pos.y+h+sin(a*3+d.ph)*90),P.pos.z+sin(a)*r);d.m.position.copy(d.p);d.m.rotation.set(0,-a+(w>0?PI:0),w>0?.7:-.7,'YXZ');
    if(!d.k&&random()<dt*5){const t=dogs[d.ph*2+1].p;shoot(d.p,tv.subVectors(t,d.p).normalize().multiplyScalar(500).clone(),null,.8);}}
  if(G.dogs){boomT-=dt;if(boomT<0){boomT=rnd(1.5,4);const a=P.yaw+PI+rnd(-.9,.9),r=rnd(700,1600);const p=V(P.pos.x+sin(a)*r,P.pos.y+rnd(-150,300),P.pos.z+cos(a)*r);boom(p,1.8);Snd.boom(.18);}}
  // 高射砲
  if(G.flak&&P.ctrl){flakT-=dt;if(flakT<=0){flakT=rnd(.1,.42)/G.flak;const near=random()<.1;const p=tv.copy(P.pos).addScaledVector(P.f,near?rnd(30,60):rnd(110,520)).add(V(rnd(-1,1)*(near?22:190),rnd(-1,1)*(near?18:120),rnd(-1,1)*(near?22:190))).clone();
      puff(p,{k:2,l:.1,s0:2,s1:7});for(let i=0;i<4;i++)puff(jit(p,3),{k:0,v:jit(V(),4),l:rnd(3,5.5),s0:3,s1:rnd(9,15),a:.8,c:[.03,.03,.035]});const D=p.distanceTo(P.pos);Snd.boom(clamp(50/D,.06,.5));if(D<75){shake(.3);if(D<42)hurt(5);}
      if(fleet.visible){const e=pick(tships.filter(s=>s.hp>0).map(s=>s.o));if(!e)return;const o=e.getWorldPosition(V());o.y=16;const T=o.distanceTo(P.pos)/520;const v=tv.copy(P.pos).addScaledVector(P.v,T).sub(o).normalize();for(let i=0;i<3;i++)shoot(o,v.clone().add(V(rnd(-.03,.03),rnd(-.03,.03),rnd(-.03,.03))).multiplyScalar(520),true,4);}}}
  // 火災
  for(const f of fires)if(random()<dt*16){const p=cvE.localToWorld(V(f.x+rnd(-4,4),DECK+1,f.z+rnd(-6,6)));puff(p,{k:1,v:V(rnd(2,8),rnd(12,24),rnd(-3,3)),l:rnd(1.2,2.2),s0:f.s*.9,s1:f.s*3,d:.3});if(random()<.5)puff(p,{k:0,v:V(rnd(6,12),rnd(16,30),0),l:rnd(6,9),s0:f.s*2,s1:f.s*8,a:.7,d:.12,c:[.025,.025,.028]});}
  if(cvE.sunk){cvE.rotation.z=lerp(cvE.rotation.z,cvE.sunk*.09,dt*.3);cvE.position.y=lerp(cvE.position.y,-cvE.sunk*5,dt*.12);}
  if(G.burn&&random()<rdt*34*G.burn){const o=tv.set(rnd(-.7,.5),-.95,-6.5).applyQuaternion(P.q).add(P.pos).clone();const v=P.v.clone().multiplyScalar(.965).addScaledVector(UP,2);puff(o,{k:1,v,l:rnd(.35,.7),s0:.35,s1:rnd(1,1.7),d:0,a:.8});}
  if(G.burn)flash.intensity=max(flash.intensity,(opt.calm?.25:.35+random()*.3)*G.burn);
  // 回復
  P.hitT+=dt;if(P.hitT>4&&P.ctrl)P.hp=min(100,P.hp+dt*11);
  const l=1-exp(-rdt*3);G.white=lerp(G.white,G.whiteT,1-exp(-rdt*4));G.fade=lerp(G.fade,G.fadeT,l);I.ex=lerp(I.ex,1,l);G.hurt=max(P.hp<35&&P.ctrl?.35:0,G.hurt-rdt*1.1);G.scope=0;G.trauma=max(0,G.trauma-rdt*1.3);G.hm=max(0,(G.hm||0)-rdt);G.pop=max(0,(G.pop||0)-rdt);if(G.cine)G.cineT+=dt;
}

/* ───────── 描画 ───────── */
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
function hudDraw(){hx.clearRect(0,0,W,H);document.body.classList.toggle('bars',(!!G.cine||!!G.film)&&G.mode==='play'&&G.run);$('gun').hidden=$('flt').hidden=P.scope||!!G.cine;$('obj').hidden=!!G.cine;const nf=G.stage!=='fly'||!P.air;if(nf)$('gun').hidden=$('flt').hidden=true;$('skip').hidden=!(G.film&&G.run);$('touch').hidden=!touch||G.stage==='film'||G.stage==='in'&&!I.W.on;if(touch){$('ts').hidden=$('tq').hidden=$('tc').hidden=G.stage!=='fly'||!P.air;if(G.land)$('tf').textContent='降下';else $('tf').textContent=G.stage==='fly'?'射撃':'調べる';$('tb').textContent=G.stage==='fly'?'加速':'走る';}if(!G.run||G.paused||G.cine||G.whiteT)return;
  const pr=v=>{tv.copy(v).project(cam);const b=tv3.subVectors(v,cam.position).dot(camF)<0;return[(tv.x*.5+.5)*W,(-tv.y*.5+.5)*H,b];};
  hx.lineCap='round';hx.textAlign='center';hx.shadowColor='#000a';hx.shadowBlur=4;
  if(P.air&&P.ctrl){hudSym();
    if(lockT&&!P.hold){const[a,b,k]=pr(tPos(lockT));if(!k){const s=lerp(46,17,lockV),ok=lockV>=1;hx.save();hx.translate(a,b);hx.rotate((1-lockV)*1.6);hx.strokeStyle=ok?'#ff4a38':'#9dffba';hx.lineWidth=ok?3:2;hx.strokeRect(-s,-s,s*2,s*2);hx.restore();if(ok){hx.font='700 15px "Zen Kaku Gothic New",sans-serif';hx.fillStyle='#ff4a38';hx.fillText(P.msl>0?'捕捉':'再装填中',a,b+s+18);}}}
    for(const s of tships)if(s.hp>0){const q=tPos(s).setY(46),[a,b,k]=pr(q);if(!k){hx.strokeStyle='#ff5a45';hx.lineWidth=2;hx.beginPath();hx.moveTo(a-10,b-16);hx.lineTo(a+10,b-16);hx.lineTo(a,b-4);hx.closePath();hx.stroke();}}
    if(G.warn&&G.wm){const[a,b,k]=pr(G.wm.p);let dx=a-W/2,dy=b-H/2;if(k){dx=-dx;dy=-dy;}const an=Math.atan2(dy,dx),R=min(W,H)*.25;hx.save();hx.translate(W/2+cos(an)*R,H/2+sin(an)*R);hx.rotate(an);hx.fillStyle='#ff3020';hx.globalAlpha=.6+.4*sin(G.t*22);hx.beginPath();hx.moveTo(20,0);hx.lineTo(-10,-15);hx.lineTo(-4,0);hx.lineTo(-10,15);hx.fill();hx.restore();hx.font='700 24px "Zen Kaku Gothic New",sans-serif';hx.fillStyle='#ff3020';hx.fillText('ミサイル接近',W/2,H*.24);}
    const d=V(0,0,-1).applyEuler(te.set(G.gy,-G.gx,0,'YXZ')).applyQuaternion(P.q).multiplyScalar(500).add(P.pos);const[x,y]=pr(d);hx.strokeStyle=G.hm?'#ffb13d':'#f3f1ea';hx.lineWidth=2;const r=13;hx.beginPath();hx.arc(x,y,r,0,7);hx.stroke();hx.fillStyle=hx.strokeStyle;hx.beginPath();hx.arc(x,y,1.8,0,7);hx.fill();
    if(G.hm||G.pop){hx.strokeStyle=G.pop?'#ff5a45':'#fff';hx.lineWidth=2.5;hx.beginPath();for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){hx.moveTo(x+a*8,y+b*8);hx.lineTo(x+a*(G.pop?20:15),y+b*(G.pop?20:15));}hx.stroke();}
    if(P.rel){hx.strokeStyle='#ffb13d';hx.lineWidth=3;hx.beginPath();hx.arc(x,y,21,-PI/2,-PI/2+(1-P.rel/2)*2*PI);hx.stroke();}
    for(const f of foes){if(!ok(f))continue;const D=f.p.distanceTo(P.pos),[a,b,bk]=pr(f.p);const off=bk||a<30||a>W-30||b<30||b>H-30;hx.strokeStyle=hx.fillStyle='#ff5a45';hx.lineWidth=2;
      const lab=f.type==='cruise'||f.type==='drone';if(off){if(D>5200)continue;let dx=a-W/2,dy=b-H/2;if(bk){dx=-dx;dy=-dy;}const an=Math.atan2(dy,dx),R=min(W,H)*.36,X=W/2+cos(an)*R,Y=H/2+sin(an)*R;hx.save();hx.translate(X,Y);hx.rotate(an);hx.globalAlpha=.85;hx.beginPath();hx.moveTo(11,0);hx.lineTo(-5,-8);hx.lineTo(-5,8);hx.fill();hx.restore();}
      else{hx.save();hx.translate(a,b-24);hx.rotate(PI/4);hx.strokeRect(-5,-5,10,10);if(f.mode==='attack')hx.fillRect(-5,-5,10,10);hx.restore();
        if(D<1300&&!lab){const T=D/1300;const q=tv2.copy(f.p).addScaledVector(f.d,f.s*T).addScaledVector(P.v,-T).clone();const[u,v,k]=pr(q);if(!k){hx.beginPath();hx.arc(u,v,6,0,7);hx.stroke();}}}}
  }
  if(G.mk&&G.stage!=='fly'){const[x,y,b]=pr(G.mk);if(!b){const q=2*sin(G.t*3);hx.fillStyle='#ffb13d';hx.beginPath();hx.moveTo(x-9,y-26+q);hx.lineTo(x+9,y-26+q);hx.lineTo(x+9,y-12+q);hx.lineTo(x,y-3+q);hx.lineTo(x-9,y-12+q);hx.fill();}}
  let m=null,c='#f3f1ea';if(G.mark==='ship')m=tv2.copy(fleet.position).setY(60).clone();else if(G.mark==='ferry'){m=tv2.copy(ferry.position).setY(46).clone();}else if(G.mark==='pals')m=pals[0].p.clone().setY(pals[0].p.y+12);
  if(m&&!P.scope){let[x,y,b]=pr(m);if(b){x=W-x;y=H*2;}x=clamp(x,46,W-46);y=clamp(y,90,H*.56);hx.fillStyle='#ffb13d';hx.beginPath();hx.moveTo(x-9,y-26);hx.lineTo(x+9,y-26);hx.lineTo(x+9,y-12);hx.lineTo(x,y-3);hx.lineTo(x-9,y-12);hx.fill();hx.font='700 14px "Zen Kaku Gothic New",sans-serif';hx.fillStyle=c;hx.fillText(G.mark==='ferry'?'避難船 '+Math.round(G.ferryHp)+'%':fmt(m.distanceTo(P.pos))+' m',x,y+15);}
  for(const o of G.marks||[]){let[x,y,b]=pr(o.p().add(V(0,8,0)));if(b){x=W-x;y=H*2;}x=clamp(x,60,W-60);y=clamp(y,96,H*.58);hx.fillStyle='#7ff0a8';hx.beginPath();hx.moveTo(x-9,y-26);hx.lineTo(x+9,y-26);hx.lineTo(x+9,y-12);hx.lineTo(x,y-3);hx.lineTo(x-9,y-12);hx.fill();hx.font='700 15px "Zen Kaku Gothic New",sans-serif';hx.fillStyle=o.t==='今だ'?'#ffb13d':'#f3f1ea';hx.fillText(o.t,x,y+15);}
  if(G.slot&&G.slot.p&&!G.opts){const S=G.slot,[x,y,b]=pr(S.p);if(!b&&!S.in){hx.strokeStyle='#ffb13d';hx.lineWidth=2.5;hx.setLineDash([8,7]);hx.beginPath();hx.arc(x,y,clamp(9000/S.p.distanceTo(P.pos),16,70),0,7);hx.stroke();hx.setLineDash([]);}const w=min(240,W*.3),X=W/2-w/2,Y=H*.215;hx.fillStyle='#0009';hx.fillRect(X,Y,w,7);hx.fillStyle=S.in?'#7ff0a8':'#ffb13d';hx.fillRect(X,Y,w*S.k,7);}
  if(G.det){const S=G.det;hx.lineWidth=2.5;for(const k of S.pk){const D=Math.hypot(k.x-P.pos.x,k.z-P.pos.z);if(D>6500)continue;hx.strokeStyle=D<RAD?'#ff5a45':'#ff9a3acc';hx.beginPath();let on=0;for(let i=0;i<=72;i++){const a=i/72*2*PI,[x,y,b]=pr(tv2.set(k.x+cos(a)*RAD,4,k.z+sin(a)*RAD).clone());if(b){on=0;continue;}on?hx.lineTo(x,y):hx.moveTo(x,y);on=1;}hx.stroke();const[x,y,b]=pr(V(k.x,60,k.z));if(!b&&D>300){hx.fillStyle='#ff9a3a';hx.font='700 14px "Zen Kaku Gothic New",sans-serif';hx.fillText('哨戒艦',x,y-8);}}
    const w=min(260,W*.32),X=W/2-w/2,Y=H*.215;hx.fillStyle='#000a';hx.fillRect(X,Y,w,9);hx.fillStyle=S.v>.65?'#ff4a38':S.e>.05?'#ffb13d':'#7ff0a8';hx.fillRect(X,Y,w*S.v,9);hx.font='700 14px "Zen Kaku Gothic New",sans-serif';hx.fillStyle='#f3f1ea';hx.fillText('探知',X-22,Y+10);if(P.pos.y>S.alt){hx.font='700 24px "Zen Kaku Gothic New",sans-serif';hx.fillStyle='#ff5a45';hx.fillText('高度を下げろ',W/2,H*.30);}}
  if(G.land){const S=G.land,cx=W/2,cy=H*.36,R=min(W,H)*.15;hx.lineWidth=2.5;if(!S.hov){const x=clamp(S.x/S.tol,-2.2,2.2)*R*.42,y=clamp(-S.y/S.tol,-2.2,2.2)*R*.42,g=Math.hypot(S.x,S.y)<S.tol;hx.strokeStyle='#f3f1ea';hx.beginPath();hx.arc(cx,cy,R*.42,0,7);hx.moveTo(cx-R,cy);hx.lineTo(cx-R*.6,cy);hx.moveTo(cx+R*.6,cy);hx.lineTo(cx+R,cy);hx.stroke();hx.strokeStyle=g?'#7ff0a8':'#ff5a45';hx.lineWidth=4;hx.beginPath();hx.moveTo(cx+x-R*.3,cy+y);hx.lineTo(cx+x+R*.3,cy+y);hx.moveTo(cx+x,cy+y-R*.3);hx.lineTo(cx+x,cy+y+R*.3);hx.stroke();}
    else{const s=R/14;hx.fillStyle='#0c131b99';hx.beginPath();hx.arc(cx,cy,R*1.05,0,7);hx.fill();hx.strokeStyle='#f3f1ea';hx.beginPath();hx.arc(cx,cy,5*s,0,7);hx.stroke();hx.beginPath();hx.arc(cx,cy,1.5*s,0,7);hx.stroke();const g=Math.hypot(S.x,S.z)<5;hx.fillStyle=g?'#7ff0a8':'#ff5a45';hx.save();hx.translate(cx+S.x*s,cy+S.z*s);hx.beginPath();hx.moveTo(0,-13);hx.lineTo(10,9);hx.lineTo(0,4);hx.lineTo(-10,9);hx.fill();hx.restore();hx.fillStyle='#0009';hx.fillRect(cx+R*1.2,cy-R,8,R*2);hx.fillStyle='#ffb13d';const q=clamp(S.h/16,0,1)*R*2;hx.fillRect(cx+R*1.2,cy+R-q,8,q);}}
  if(P.pull&&P.ctrl){hx.font='700 26px "Zen Kaku Gothic New",sans-serif';hx.fillStyle='#ff5a45';hx.fillText('引き起こせ',W/2,H*.3);}
  $('ammo').textContent=P.rel?'装填中':P.ammo;$('bomb').textContent=`ミサイル ${P.msl}　フレア ${P.flr}`;$('alt').textContent=fmt(P.air?P.pos.y:DECK);$('spd').textContent=fmt(P.spd*6.6);$('hp').firstElementChild.style.cssText=`width:${max(0,P.hp)}%;background:${P.hp<35?'#ff5a45':'#f3f1ea'}`;}
function hudSym(){hx.save();hx.strokeStyle=hx.fillStyle='rgba(120,255,165,.98)';hx.lineWidth=1.8;hx.shadowColor='rgba(0,35,12,.95)';hx.shadowBlur=2.5;hx.font='500 13px "Zen Kaku Gothic New",Arial,sans-serif';const k=H/(cam.fov*PI/180);
  hx.save();hx.beginPath();hx.rect(W/2-H*.34,H*.15,H*.68,H*.46);hx.clip();hx.translate(W/2-aim.x*-.0*W,H/2);hx.translate((-hq.y)*-0,0);hx.rotate(P.roll);const off=(P.pitch+hq.x)*k;for(let d=-60;d<=60;d+=10){const y=off-d*PI/180*k;if(abs(y)>H*.5)continue;const w=d===0?H*.30:H*.10,g=H*.075;hx.setLineDash(d<0?[7,6]:[]);hx.beginPath();hx.moveTo(-g-w,y);hx.lineTo(-g,y);hx.lineTo(-g,y+(d>0?7:d<0?-7:0));hx.moveTo(g+w,y);hx.lineTo(g,y);hx.lineTo(g,y+(d>0?7:d<0?-7:0));hx.stroke();if(d){hx.fillText(abs(d),-g-w-13,y+4);hx.fillText(abs(d),g+w+13,y+4);}}hx.restore();
  const hd=((-P.yaw*180/PI+225)%360+360)%360,y0=max(H*.128,94);for(let i=-3;i<=3;i++){const v=Math.round(hd/10+i)*10,x=W/2+(v-hd)*H*.0105;hx.beginPath();hx.moveTo(x,y0);hx.lineTo(x,y0+8);hx.stroke();hx.fillText(String(((v%360)+360)%360).padStart(3,'0'),x,y0-5);}hx.beginPath();hx.moveTo(W/2,y0+11);hx.lineTo(W/2-6,y0+20);hx.lineTo(W/2+6,y0+20);hx.closePath();hx.stroke();
  const bx=(x,t,l)=>{hx.strokeRect(x-36,H*.42-13,72,26);hx.font='700 16px Arial,sans-serif';hx.fillText(t,x,H*.42+6);hx.font='500 12px "Zen Kaku Gothic New",sans-serif';hx.fillText(l,x,H*.42-19);};bx(W/2-min(H*.46,W*.38),fmt(P.spd*6.6),'速度');bx(W/2+min(H*.46,W*.38),fmt(P.pos.y),'高度');hx.restore();}
// 操縦席の手：ばねで追う操縦桿、引き金・親指・握り直し
const hR=new THREE.Quaternion(),hMi=new THREE.Matrix4(),hMr=new THREE.Matrix4();
function handTick(dt,bz){const h=ck.h,n=max(1,Math.ceil(dt/.012)),d=dt/n,ax=P.ctrl?aim.x:0,ay=P.ctrl?aim.y:0;for(let i=0;i<n;i++){h.vx+=((ax-h.x)*190-h.vx*21)*d;h.vy+=((ay-h.y)*190-h.vy*21)*d;h.x+=h.vx*d;h.y+=h.vy*d;}
  const g=abs(P.pr||0)*.5+abs(P.yr||0)*.5,tm_=(sin(ht*47)+sin(ht*31.3+1))*.5*(bz*.006+g*.0035)+sin(ht*1.6)*.004;ck.stick.rotation.set(-h.y*.135+tm_,h.x*.05,-h.x*.155+sin(ht*39)*bz*.003+sin(ht*1.1)*.003);
  const hm=ck.hm;hMr.makeRotationFromEuler(ck.stick.rotation).invert();hMi.copy(hm.matrix).invert();hm.userData.b.uB.value.copy(hMi).multiply(hMr).multiply(hm.matrix);
  h.t+=(P.thr-h.t)*(1-exp(-dt*5));const z=-h.t*.085+.04;ck.thr.position.set(-.352,-.292+sin(ht*1.3)*.0008+sin(ht*43)*bz*.0008,-.52+z);ck.thr.rotation.x=-(h.t-.5)*.10;ck.thr.userData.b.uB.value.makeTranslation(0,0,-z);
  const go=(k,to,s)=>h[k]+=(to-h[k])*(1-exp(-dt*s));G.thT=max(0,(G.thT||0)-dt);G.flH=max(0,(G.flH||0)-dt);go('tr',P.firing||inp.fire&&P.ctrl&&!P.air?1:0,P.firing?34:14);go('th',G.thT>.12?1:0,24);go('t2',!P.hold&&lockT&&lockV>=1&&G.thT<=0?.55+.1*sin(ht*7):.0,7);go('gr',inp.boost||keys.KeyW||P.brk?1:.18+.14*sin(ht*.7),9);go('fl',G.flH>.1?1:0,26);
  const M=(q,o)=>q.geometry.userData.mk.forEach((n,i)=>q.morphTargetInfluences[i]=o[n]||0);const rl=clamp(1-abs(h.x)*2-abs(h.y)*2-g*2,0,1)*(.35+.3*sin(ht*.45))*(1-h.tr);M(hm,{trig:h.tr,thumb:h.th,thumb2:h.t2*(1-h.th),relax:max(0,rl)});M(ck.thr,{grip:h.gr*(1-h.fl*.6),thumb:h.fl,lift:max(0,sin(ht*.53+2)-.55)*1.3*(1-h.gr*.6)});}
let dn=0;function dispDraw(){if(dn++%4)return;const x=ck.dc.getContext('2d');x.setTransform(1.5,0,0,1.5,0,0);const w=1024,h=420,F=(z,b=700)=>x.font=`${b} ${z}px "Zen Kaku Gothic New",Arial,sans-serif`,TX=(t,a,b,z=15,c='#a9f0dc',al='left')=>{F(z);x.fillStyle=c;x.textAlign=al;x.fillText(t,a,b);},R=(a,b,c,d,s)=>{x.strokeStyle=s;x.strokeRect(a,b,c,d);};x.fillStyle='#03070a';x.fillRect(0,0,w,h);x.lineWidth=1.5;x.setLineDash([]);
  for(const[a,c]of[[6,404],[420,336],[766,252]]){R(a,6,c,408,'#24695f');}
  // ── 戦術図
  const cx=208,cy=286,sc=.050;x.save();x.beginPath();x.rect(8,28,400,364);x.clip();const g0=x.createRadialGradient(cx,cy,10,cx,cy,300);g0.addColorStop(0,'#0a2430');g0.addColorStop(1,'#04101a');x.fillStyle=g0;x.fillRect(8,28,400,364);const c=cos(P.yaw),s=sin(P.yaw),pt=p=>{const a=(p.x-P.pos.x)*sc,b=(p.z-P.pos.z)*sc;return[cx+a*c-b*s,cy+a*s+b*c];};
  if(isle.visible)for(const[X,Z,R0]of[[-3600,-2600,2900],[3900,-5200,1700],[1500,-9000,2300]]){const[a,b]=pt({x:X+isle.position.x,z:Z+isle.position.z});x.fillStyle='#17352a';x.strokeStyle='#4f8f6c';x.beginPath();for(let i=0;i<=26;i++){const t=i/26*6.283,q=R0*sc*.70*(1+.10*sin(t*3+X)+.07*sin(t*5+Z)),A=t-P.yaw*-1;x.lineTo(a+cos(A)*q/.9,b+sin(A)*q/1.1);}x.fill();x.stroke();}
  x.strokeStyle='#1b5a52';for(const q of[90,180,270]){x.beginPath();x.arc(cx,cy,q,0,7);x.stroke();}for(let d=0;d<360;d+=10){const a=d*PI/180+P.yaw-PI/2,o=d%30?174:168;x.strokeStyle='#3b9484';x.beginPath();x.moveTo(cx+cos(a)*180,cy+sin(a)*180);x.lineTo(cx+cos(a)*o,cy+sin(a)*o);x.stroke();if(d%90===0)TX(['北','東','南','西'][d/90],cx+cos(a)*156,cy+sin(a)*156+5,13,'#7be8cc','center');}
  x.strokeStyle='#2f8c7c';x.setLineDash([5,5]);x.beginPath();x.moveTo(cx-150,cy-290);x.lineTo(cx,cy);x.lineTo(cx+150,cy-290);x.stroke();x.setLineDash([]);const sw=(G.t*.9%2);x.strokeStyle='rgba(120,255,210,.35)';{const a=-PI/2-.48+(sw<1?sw:2-sw)*.96;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+cos(a)*300,cy+sin(a)*300);x.stroke();}
  for(const f of foes){if(!ok(f))continue;const[a,b]=pt(f.p);x.fillStyle=f===lockT?'#ffd23a':'#ff4433';x.beginPath();x.moveTo(a,b-7);x.lineTo(a+6,b+5);x.lineTo(a-6,b+5);x.fill();x.strokeStyle=x.fillStyle;const an=Math.atan2(f.d.x*s+f.d.z*c,f.d.x*c-f.d.z*s);x.beginPath();x.moveTo(a,b);x.lineTo(a+cos(an)*15,b+sin(an)*15);x.stroke();TX(Math.round(f.p.y/100),a+9,b+4,11,'#ff9a88');}
  for(const t of tships)if(t.hp>0){const[a,b]=pt(tPos(t));x.fillStyle='#ff4433';x.beginPath();x.moveTo(a-10,b);x.lineTo(a-5,b+5);x.lineTo(a+6,b+5);x.lineTo(a+10,b);x.fill();}for(const p of pals)if(p.m.visible&&p.up){const[a,b]=pt(p.p);x.strokeStyle='#5ab4ff';x.lineWidth=2;x.beginPath();x.arc(a,b,5,0,7);x.stroke();}x.lineWidth=1.5;if(ferry.visible){const[a,b]=pt(ferry.position);R(a-8,b-8,16,16,'#4cff9a');TX('みさき',a+12,b+5,12,'#8dffbe');}for(const m of msl){const[a,b]=pt(m.p);x.fillStyle=m.foe?'#ff7a2a':'#fff';x.fillRect(a-2,b-2,4,4);}
  if(G.det)for(const k of G.det.pk){const[a,b]=pt(k);x.strokeStyle='#ff9a3a';x.beginPath();x.arc(a,b,RAD*sc,0,7);x.stroke();}x.strokeStyle='#d8fff2';x.lineWidth=2;x.beginPath();x.moveTo(cx,cy-11);x.lineTo(cx,cy+9);x.moveTo(cx-10,cy);x.lineTo(cx+10,cy);x.moveTo(cx-5,cy+8);x.lineTo(cx+5,cy+8);x.stroke();x.restore();x.lineWidth=1.5;
  TX('戦術図',14,23,14);TX('半径 5.4 km',400,23,13,'#7be8cc','right');['中心','拡大','航路','敵味方','消去'].forEach((t,i)=>TX(t,48+i*80,407,12,'#6fc9b6','center'));
  // ── 姿勢
  x.save();x.beginPath();x.rect(422,28,332,364);x.clip();x.translate(588,206);x.save();x.rotate(P.roll);const y=P.pitch*330;let gr=x.createLinearGradient(0,-300+y,0,y);gr.addColorStop(0,'#0d3f70');gr.addColorStop(1,'#3c86b8');x.fillStyle=gr;x.fillRect(-400,-700+y,800,700);gr=x.createLinearGradient(0,y,0,y+300);gr.addColorStop(0,'#6a4e2c');gr.addColorStop(1,'#34281a');x.fillStyle=gr;x.fillRect(-400,y,800,700);x.strokeStyle='#f0f6f2';x.lineWidth=2.5;x.beginPath();x.moveTo(-400,y);x.lineTo(400,y);x.stroke();x.lineWidth=1.6;for(let d=-85;d<=85;d+=5){if(!d)continue;const q=y-d*PI/180*330,l=d%10?18:40;if(abs(q)>120)continue;x.beginPath();x.moveTo(-l,q);x.lineTo(l,q);x.stroke();if(d%10===0){TX(abs(d),-l-14,q+5,13,'#f0f6f2','center');TX(abs(d),l+14,q+5,13,'#f0f6f2','center');}}
  x.strokeStyle='#f0f6f2';x.fillStyle='#ffc23a';x.beginPath();x.moveTo(0,-132);x.lineTo(-7,-120);x.lineTo(7,-120);x.fill();x.restore();for(const a of[-60,-45,-30,-20,-10,0,10,20,30,45,60]){const q=a*PI/180-PI/2;x.strokeStyle='#f0f6f2';x.lineWidth=a%30?1.5:3;x.beginPath();x.moveTo(cos(q)*136,sin(q)*136);x.lineTo(cos(q)*(a%30?144:150),sin(q)*(a%30?144:150));x.stroke();}
  const tape=(X,v,st,al,u)=>{x.fillStyle='rgba(3,9,12,.72)';x.fillRect(X-31,-150,62,300);x.save();x.beginPath();x.rect(X-31,-150,62,300);x.clip();for(let i=-5;i<=5;i++){const q=(Math.round(v/st)+i)*st;if(q<0)continue;const Y=(v-q)/st*34;x.strokeStyle='#cfe6dd';x.lineWidth=1.4;x.beginPath();x.moveTo(al>0?X-31:X+31,Y);x.lineTo(al>0?X-23:X+23,Y);x.stroke();TX(q,X+al*4,Y+5,13,'#dff3ea','center');}x.restore();x.fillStyle='#03070a';x.fillRect(X-31,-14,62,28);R(X-31,-14,62,28,'#8cf5d8');TX(Math.round(v),X,6,17,'#fff','center');TX(u,X,170,12,'#7be8cc','center');};tape(-134,P.spd*6.6,50,-1,'km/h');tape(134,P.air?P.pos.y:DECK,P.pos.y>800?100:50,1,'m');
  x.strokeStyle='#ffc23a';x.lineWidth=4.5;x.beginPath();x.moveTo(-66,0);x.lineTo(-24,0);x.lineTo(-24,9);x.moveTo(66,0);x.lineTo(24,0);x.lineTo(24,9);x.stroke();x.fillStyle='#ffc23a';x.fillRect(-3,-3,6,6);x.restore();x.lineWidth=1.5;const hd=((-P.yaw*180/PI+225)%360+360)%360;TX('姿勢',428,23,14);TX(`方位 ${String(Math.round(hd)%360).padStart(3,'0')}`,588,23,15,'#e8fff6','center');TX(`G ${(1+abs(P.pr||0)*P.spd/60+abs(P.yr||0)*P.spd/90).toFixed(1)}`,748,23,14,'#7be8cc','right');['姿勢','方位','着艦','地図'].forEach((t,i)=>TX(t,466+i*82,407,12,'#6fc9b6','center'));
  // ── 兵装と機関
  TX('兵装・機関',774,23,14);x.save();x.translate(892,98);x.strokeStyle='#3f9c8b';x.lineWidth=1.6;x.beginPath();[[0,-62],[7,-40],[9,-18],[62,22],[62,33],[12,26],[11,44],[28,58],[28,64],[0,58]].forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));[[-28,64],[-28,58],[-11,44],[-12,26],[-62,33],[-62,22],[-9,-18],[-7,-40],[0,-62]].forEach(([a,b])=>x.lineTo(a,b));x.stroke();[[-58,10],[-42,2],[-27,-6],[-8,8],[8,8],[27,-6],[42,2],[58,10]].forEach(([a,b],i)=>{const on=i<P.msl;x.fillStyle=on?'#8cf5a8':'#12302a';x.strokeStyle=on?'#d6ffe2':'#2c5a50';x.lineWidth=1;x.beginPath();x.moveTo(a,b-11);x.lineTo(a+3,b-5);x.lineTo(a+3,b+12);x.lineTo(a-3,b+12);x.lineTo(a-3,b-5);x.closePath();x.fill();x.stroke();});x.restore();
  const row=(t,v,Y,k=1,cc='#e6fff4')=>{TX(t,776,Y,14,'#7be8cc');TX(v,892,Y,18,cc,'right');};row('機関砲',P.ammo,196);row('ミサイル',P.msl,218,1,P.msl?'#e6fff4':'#ff6a55');row('フレア',P.flr,240,1,P.flr>1?'#e6fff4':'#ffc23a');row('機体',Math.round(max(0,P.hp))+'%',262,1,P.hp<40?'#ff4433':'#e6fff4');const fu=max(900,6400-(G.stats?.time||0)*4.2);row('燃料',Math.round(fu/10)*10+' kg',284);
  const arc=(X,Y,v,t,u,hot)=>{x.lineWidth=5;x.strokeStyle='#17332c';x.beginPath();x.arc(X,Y,27,2.36,7.07);x.stroke();x.strokeStyle=v>hot?'#ff9a3a':'#8cf5a8';x.beginPath();x.arc(X,Y,27,2.36,2.36+4.71*clamp(v,0,1));x.stroke();x.lineWidth=1.5;TX(u,X,Y+6,14,'#fff','center');TX(t,X,Y+38,12,'#7be8cc','center');};const th=P.thr;arc(944,206,th*.95,'推力',Math.round(th*100),.9);arc(944,286,.42+th*.5,'排気温',Math.round(430+th*520),.88);TX('油圧　正常',776,318,13,'#8cf5a8');TX('電源　正常',776,336,13,'#8cf5a8');TX('妨害　待機',862,318,13,'#8cf5a8');TX('識別　作動',862,336,13,'#8cf5a8');
  x.fillStyle=G.warn?(sin(G.t*20)>0?'#ff3020':'#5a120c'):P.hold?'#3d3110':'#0f2a24';x.fillRect(774,352,236,30);TX(G.warn?'ミサイル接近':P.hold?'射撃不許可':'射撃可',892,373,17,G.warn?'#fff':P.hold?'#ffc23a':'#8cf5a8','center');['兵装','機関','燃料'].forEach((t,i)=>TX(t,810+i*82,407,12,'#6fc9b6','center'));ck.dt.needsUpdate=true;}
let ht=0;const base0=()=>{const asp=W/H;return asp<1.25?clamp(2*Math.atan(Math.tan(.62)/asp)*180/PI,62,96):62;};
function render(rdt){
  ht+=rdt;const s=G.trauma*G.trauma*(opt.calm?.25:1),bz=(P.air?.12+P.spd*.0005:.05+(P.shk||0)*.55)*(opt.calm?.3:1)+(P.firing?.35:0);
  const asp=W/H,base=asp<1.25?clamp(2*Math.atan(Math.tan(.62)/asp)*180/PI,62,96):62;
  cam.aspect=ccam.aspect=asp;let showC=false;
  if(G.mode==='title'){const w=asp>1;cam.position.set(-7.6+sin(ht*.06)*1.4,DECK+1.35,84-14.6);cam.lookAt(w?6.2:.2,DECK+(w?2.7:1.4),84);cam.fov=w?46:80;me.visible=true;}
  else if(G.stage!=='fly'){if(G.camF)G.camF();else cam.fov=base0()-2;if(G.stage==='film')cam.fov=asp<1?cam.fov*1.35:cam.fov;const s2=s*.05;cam.rotateX(sin(ht*37)*s2);cam.rotateY(sin(ht*31)*s2);me.visible=G.stage!=='in';}
  else if(G.cine){G.cine(G.cineT);me.visible=true;cam.position.x+=sin(ht*31)*s*3;cam.position.y+=sin(ht*37)*s*3;}
  else{showC=true;me.visible=false;cam.fov=base+(P.air?clamp((P.spd-150)*.09,-2,10):0);
    hq.setFromEuler(te.set(aim.y*.1*(1-G.scope)-.012+sin(ht*41)*s*.03+sin(ht*47)*bz*.0016,-aim.x*.17*(1-G.scope)+sin(ht*37)*s*.03,sin(ht*29)*s*.035+P.roll*.0,'YXZ'));
    cam.position.copy(P.pos);cam.quaternion.copy(P.q).multiply(hq);
    ccam.fov=cam.fov;ccam.quaternion.copy(hq);ccam.position.set(sin(ht*53)*bz*.0018+aim.x*.02+P.roll*.02,sin(ht*61)*bz*.0026-(P.pr||0)*.012,.02+s*.02*sin(ht*43));ccam.updateProjectionMatrix();}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.getWorldDirection(camF);
  me.pil.visible=G.stage==='fly'&&G.mode!=='title';me.quaternion.copy(P.q);me.gear.visible=!P.air;me.bomb.visible=!P.air;if(P.air)me.position.copy(P.pos);else me.position.set(P.pos.x,ME_Y,P.pos.z+4.05);me.ab=P.air?inp.boost||P.auto:me.ab;me.spin(rdt,P.air||ck.eng&&G.stage==='fly');
  const lowC=cam.position.y<135&&G.stage!=='in';seaN.visible=lowC;if(lowC)seaN.position.set(Math.round(cam.position.x/4)*4,0,Math.round(cam.position.z/4)*4);sea.position.y=0;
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
  fillSprites(cam.position,camF);
  renderer.setRenderTarget(rtM);renderer.setClearColor(0,1);renderer.clear();renderer.render(world,cam);
  if(showC){tq.copy(P.q).invert();csun.position.copy(SUN).applyQuaternion(tq).multiplyScalar(4);
    dispDraw();ck.warn.material.emissiveIntensity=G.warn||P.hp<50?(sin(ht*14)>0?6:.2):.2;handTick(rdt,bz);ck.gls.uniforms.sd.value.copy(SUN).applyQuaternion(tq);ck.gls.uniforms.sc.value.copy(U.uSunC.value).multiplyScalar(1-U.uStorm.value*.9);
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
$('start').disabled=$('quick').disabled=false;$('start').textContent='はじめから';$('load').hidden=true;setPal('dawn');setPal('day');isle.visible=true;isle.position.set(-1200,0,-2500);
window.game={I,props,chapters,get wd(){return world},keys,rtM,b1,b3,rtR,THREE,finM,KU,U,cam,ck,startCh_:startCh,G,P,aim,inp,foes,fleet,update,render,startCh,newGame,sight,useFlare,fireM,msl,tships,ferry,pals,get lock(){return[lockT,lockV];},stop:()=>renderer.setAnimationLoop(null),renderer,cam,setAim(x,y){aim.x=x;aim.y=y;}};
renderer.setAnimationLoop(loop);
