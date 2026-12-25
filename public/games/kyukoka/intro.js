// 導入部：夜明けの艦隊 → 待機室 → 格納庫 → 昇降機 → 甲板 → 搭乗
import * as THREE from 'three';
import {A,KU,geom,uber,Actor,poses} from './kit.js';
export function makeIntro(X){
const {world,cam,G,P,U,say,obj,hint,keys,inp,Snd,puff,V,DECK,opt,wait,until,K,me,crewSpots,setPal,sun,envFor,touch,SUN}=X;
const {sin,cos,PI,min,max,abs,random}=Math,clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+random()*(b-a),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const C=h=>new THREE.Color(h);
/* ── 艦内の組み立て ── */
const inn=new THREE.Scene(),root=new THREE.Group();inn.add(root);inn.fog=new THREE.FogExp2(0x0d0c0a,.0085);inn.background=C(0x050505);
const R=A.rooms,Z={};
for(const k of['ready','cor','han']){const g=new THREE.Group(),z=R[k],s=geom(z.s);s.setAttribute('aLM',s.attributes.uv);const a=new THREE.Mesh(s,uber({bake:'tex',lm:A.lm[k],env:.9})),b=new THREE.Mesh(geom(z.v),uber({bake:'vtx',env:.9}));g.add(a,b);if(z.e)g.add(new THREE.Mesh(geom(z.e),uber({})));root.add(g);Z[k]=g;}
const lift=new THREE.Group(),liftM=new THREE.Mesh(geom(R.lift),uber({env:.6}));lift.add(liftM);lift.position.set(6,0,-93);liftM.receiveShadow=true;root.add(lift);
const sk=new THREE.Mesh(new THREE.SphereGeometry(60,24,16),X.skyMat);sk.position.set(6,0,-93);sk.frustumCulled=false;sk.renderOrder=-10;root.add(sk);
for(const[x,z,ry]of R.pln){const d=new THREE.Mesh(geom(A.plane.decal),X.decalDark);d.position.set(x,1.86,z);d.rotation.y=ry;Z.han.add(d);}
// 灯り：人物用。焼き込み済みの部屋には鏡面だけ効く
const hemi=new THREE.HemisphereLight(0xffffff,0x554433,.4),day=new THREE.DirectionalLight(0xfff0dc,0),pl=[0,1,2].map(()=>{const l=new THREE.PointLight(0xffd2a0,0,16,1.7);inn.add(l);return l;});inn.add(hemi,day,day.target);
const lamps=[...R.ready.lamps.map(p=>[...p,'r']),...R.cor.lamps.map(p=>[...p,'c']),...R.han.lamps.map(p=>[...p,'h'])];
// 光の筋
const beamM=(c,a,noise)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:C(c)},a:{value:a},uN:U.uN,t:U.uT},vertexShader:'varying vec2 u;varying vec3 w,n;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:'uniform vec3 c;uniform float a,t;uniform sampler2D uN;varying vec2 u;varying vec3 w,n;void main(){float f=abs(dot(normalize(cameraPosition-w),n));float s=texture2D(uN,w.xy*.11+vec2(t*.008,0.)).b*.6+texture2D(uN,w.zy*.17-vec2(0.,t*.01)).a*.4;gl_FragColor=vec4(c*a*pow(f,1.6)*pow(max(u.y,0.),1.4)*smoothstep(1.,.93,u.y)*(.35+s*1.3),1.);}'});
const lampBeam=beamM(0xffd9a8,.0),hanBeam=beamM(0xffc890,.09),dayBeam=beamM(0xcfe2ff,.16),projBeam=beamM(0xfff0c8,.10);
{const g=new THREE.CylinderGeometry(.2,1.05,1.9,28,1,true);for(const p of R.ready.lamps){const m=new THREE.Mesh(g,lampBeam);m.position.set(p[0],p[1]-.95,p[2]);m.renderOrder=5;Z.ready.add(m);}
 const h=new THREE.CylinderGeometry(.28,2.3,4.6,28,1,true);R.han.lamps.forEach((p,i)=>{if(i%2)return;const m=new THREE.Mesh(h,hanBeam);m.position.set(p[0],p[1]-2.3,p[2]);m.renderOrder=5;Z.han.add(m);});
 const s=new THREE.CylinderGeometry(8.6,9.4,9,4,1,true).rotateY(PI/4);const d=new THREE.Mesh(s,dayBeam);d.position.set(5,3.4,-91.2);d.rotation.set(.32,0,.10);d.renderOrder=5;Z.han.add(d);
 const w=new THREE.CylinderGeometry(3.2,4.6,9,4,1,true).rotateY(PI/4).rotateZ(1.25);const q=new THREE.Mesh(w,dayBeam);q.scale.set(1,.7,1.5);q.position.set(-3.6,1.6,-51.5);q.renderOrder=5;Z.han.add(q);
 const pr=new THREE.CylinderGeometry(.03,1.25,4.7,4,1,true).rotateY(PI/4).scale(1.05,1,.72).rotateX(-PI/2);const j=new THREE.Mesh(pr,projBeam);j.position.set(.35,1.25,-9.45);j.rotation.x=-.045;j.renderOrder=5;Z.ready.add(j);Z.beam=j;}
// 映写幕
const sc=document.createElement('canvas');sc.width=1024;sc.height=720;const st=new THREE.CanvasTexture(sc);st.colorSpace=THREE.SRGBColorSpace;
function slide(n){const x=sc.getContext('2d');x.fillStyle='#e9e0c4';x.fillRect(0,0,1024,720);x.strokeStyle='#8d8466';x.lineWidth=1;for(let i=0;i<=16;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,720);x.moveTo(0,i*45);x.lineTo(1024,i*45);x.stroke();}
  x.fillStyle='#3a3526';x.strokeStyle='#3a3526';x.lineWidth=4;x.font='700 34px "Zen Kaku Gothic New",sans-serif';
  const car=(X,Y,s,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(X-90*s,Y-16*s);x.lineTo(X+74*s,Y-16*s);x.lineTo(X+100*s,Y);x.lineTo(X+74*s,Y+16*s);x.lineTo(X-90*s,Y+16*s);x.fill();x.fillRect(X-10*s,Y-27*s,34*s,14*s);};
  if(n===0){x.fillText('作戦海域',40,60);car(190,560,.8,'#2f5a86');x.fillStyle='#3a3526';x.fillText('ハルシオン',110,630);car(760,190,.8,'#9a2f22');car(850,300,.8,'#9a2f22');x.fillStyle='#9a2f22';x.fillText('鉄環艦隊',690,130);x.setLineDash([18,12]);x.beginPath();x.moveTo(270,520);x.quadraticCurveTo(470,250,700,230);x.stroke();x.setLineDash([]);x.beginPath();x.moveTo(700,230);x.lineTo(668,216);x.lineTo(672,250);x.fill();x.fillStyle='#3a3526';x.fillText('一八〇浬',420,420);
    x.lineWidth=2;for(const[a,b,r]of[[420,110,60],[560,600,90]]){for(let k=0;k<3;k++){x.beginPath();for(let i=0;i<=40;i++){const q=i/40*6.283,R_=r*(1-k*.2)*(1+.15*sin(q*3)+.1*cos(q*5));x.lineTo(a+cos(q)*R_*1.5,b+sin(q)*R_);}x.stroke();}}}
  if(n===1){x.fillText('急降下爆撃　進入角六〇度',40,60);x.beginPath();x.moveTo(60,600);x.lineTo(964,600);x.stroke();car(700,586,1.1,'#9a2f22');x.beginPath();x.moveTo(140,150);x.lineTo(390,150);x.quadraticCurveTo(440,150,468,200);x.lineTo(610,440);x.quadraticCurveTo(650,500,740,500);x.lineTo(900,500);x.stroke();x.setLineDash([8,10]);x.beginPath();x.moveTo(610,440);x.lineTo(694,570);x.stroke();x.setLineDash([]);x.fillStyle='#3a3526';x.fillText('二二〇〇',200,130);x.fillText('投下　五〇〇',400,470);x.fillText('引き起こせ',760,480);}
  if(n===2){x.fillText('空母グリムホルン級',40,60);x.fillStyle='#6d6852';x.beginPath();x.moveTo(110,300);x.lineTo(800,300);x.quadraticCurveTo(900,320,930,370);x.quadraticCurveTo(900,420,800,440);x.lineTo(110,440);x.closePath();x.fill();x.fillStyle='#4a4636';x.fillRect(440,446,150,50);x.strokeStyle='#e9e0c4';x.setLineDash([26,16]);x.beginPath();x.moveTo(130,370);x.lineTo(900,370);x.stroke();x.setLineDash([]);x.strokeStyle='#b3321f';x.lineWidth=7;x.beginPath();x.arc(500,370,74,0,7);x.moveTo(500,270);x.lineTo(500,470);x.moveTo(400,370);x.lineTo(600,370);x.stroke();x.fillStyle='#b3321f';x.fillText('ここを狙え',430,250);}
  const g=x.createRadialGradient(512,360,150,512,360,640);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(40,25,0,.55)');x.fillStyle=g;x.fillRect(0,0,1024,720);st.needsUpdate=true;}
slide(0);const scrM=new THREE.MeshBasicMaterial({map:st,color:0xffffff,fog:false}),scr=new THREE.Mesh(new THREE.PlaneGeometry(2.24,1.56),scrM);scr.position.set(.35,1.46,-11.78);Z.ready.add(scr);
// 溶接の火花
const SN=140,sp=new Float32Array(SN*6),sv=[...Array(SN)].map(()=>({l:0,p:V(0,-9,0),v:V()})),sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const spk=new THREE.LineSegments(sg,new THREE.LineBasicMaterial({color:new THREE.Color(9,5,2),fog:false}));spk.frustumCulled=false;Z.han.add(spk);
const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:X.glowT,color:new THREE.Color(5,7,11),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.position.set(15.3,1.02,-32.4);Z.han.add(glow);
let wOn=0,wT=0;
function weld(dt){wT-=dt;if(wT<0){wOn=!wOn;wT=wOn?rnd(1.2,3.5):rnd(.5,2);}const f=wOn?.6+random()*.6:0;glow.scale.setScalar(.2+f*1.3);glow.material.opacity=f;KU.uWeld.value.copy(glow.position).y+=.3;const c=opt.calm?.4:1;KU.uWeldC.value.setRGB(5*f*c,7*f*c,11*f*c);
  for(let i=0;i<SN;i++){const s=sv[i];s.l-=dt;if(s.l<0&&wOn&&random()<dt*9){s.l=rnd(.3,.9);s.p.copy(glow.position);s.v.set(rnd(-2.4,2.4),rnd(.5,3.6),rnd(-2.2,2.6));}if(s.l>0){s.v.y-=9*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<.02){s.p.y=.02;s.v.y*=-.35;s.v.x*=.6;}}const o=i*6,k=s.l>0?.018:0;sp[o]=s.p.x;sp[o+1]=s.l>0?s.p.y:-9;sp[o+2]=s.p.z;sp[o+3]=s.p.x-s.v.x*k;sp[o+4]=(s.l>0?s.p.y:-9)-s.v.y*k;sp[o+5]=s.p.z-s.v.z*k;}sg.attributes.position.needsUpdate=true;}
/* ── 人物 ── */
const nagi=new Actor('nagi'),row=new Actor('row');inn.add(nagi.root,row.root);
const blobT=X.blobT,mkBlob=()=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,opacity:.6,color:0,polygonOffset:true,polygonOffsetFactor:-2}));b.position.y=.012;b.renderOrder=2;return b;};
nagi.blob=mkBlob();nagi.root.add(nagi.blob);row.blob=mkBlob();row.root.add(row.blob);
const extras=[];function ex(kind,x,z,ry,an,o={}){const a=new Actor(kind,o.tint??0xffffff);a.play(an);a.root.position.set(x,o.y||0,z);a.root.rotation.y=ry;a.sd=rnd(0,9);if(o.pose)a.pose=o.pose;a.spd=rnd(.85,1.1);a.zone=o.zone;if(o.y===undefined){a.blob=mkBlob();a.root.add(a.blob);}(o.scene||inn).add(a.root);extras.push(a);return a;}
const pilots=[ex('pilot',2.08,-5.36,PI,'idle',{pose:poses.sit,zone:'r'}),ex('pilot',-2.22,-6.71,PI,'idle',{pose:poses.sit,zone:'r'}),ex('pilot',-1.49,-5.36,PI,'idle',{pose:poses.sit,zone:'r'}),ex('pilot',2.81,-6.71,PI,'idle',{pose:poses.sit,zone:'r'}),ex('pilot',-2.95,-4.01,PI,'idle',{pose:poses.sit,zone:'r'})];
const SH={y:0xb08a2e,g:0x4a6440,r:0x8a3a2e,b:0x41607c,w:0xb9b4a4,p:0x685578};
const mech=[ex('crew',1.55,-41.9,PI-.4,'work',{tint:SH.g,y:1.63,zone:'h'}),ex('crew',12.1,-49.5,PI+.3,'bend',{tint:SH.w,y:1.53,zone:'h'}),ex('crew',15.4,-31.35,PI,'bend',{tint:SH.b,zone:'h'}),ex('crew',-4.9,-36.4,-PI/2,'work',{tint:SH.g,zone:'h'}),ex('crew',9.3,-58.4,1.1,'squat',{tint:SH.g,zone:'h'}),ex('crew',16.4,-60.2,PI/2,'work',{tint:SH.r,zone:'h'}),ex('crew',2.6,-71.6,-2.0,'akimbo',{tint:SH.y,zone:'h'}),ex('crew',8.4,-80.4,.7,'squat',{tint:SH.r,zone:'h'}),ex('crew',14.6,-88.,-1.7,'look',{tint:SH.b,zone:'h'}),ex('crew',5.0,-17.0,0,'walk',{tint:SH.b,zone:'c'})];
// 通路ですれ違う水兵と、弾薬車を押す整備員
const walker=mech[9];walker.root.position.set(4.6,0,-21);walker.root.rotation.y=0;walker.vis=false;
const guide=ex('crew',2.6,-90.4,1.2,'idle',{tint:SH.y,zone:'h'});
/* ── 甲板の人員 ── */
const deckM=[];for(const[x,z,ry,an,t,po,y]of[[-4.9,71.5,-.12+0,'idle',SH.y,'signal'],[-2.5,82.2,1.9,'squat',SH.p],[3.2,85.2,-1.7,'work',SH.g],[-8.3,92.,.4,'akimbo',SH.r],[15.2,30.5,-2.2,'look',SH.b],[14.6,28.9,-1.4,'idle',SH.w],[15.7,12.,-1.6,'akimbo',SH.y],[15.4,-6.2,-2.4,'look',SH.g],[-12.6,60.,1.2,'idle',SH.b],[-13.4,58.4,.6,'akimbo',SH.g],[12.4,61.,2.6,'squat',SH.p],[-7.6,40.5,.2,'walk',SH.r],[13.6,84.6,-1.1,'idle',SH.w],[-6.4,103.6,.1,'work',SH.g],[6.3,103.8,-.2,'squat',SH.g],[-14.4,20.,1.4,'look',SH.w],[14.9,-22.,-2.,'idle',SH.r],[-14.6,-10.,1.6,'akimbo',SH.y]]){const a=ex('crew',x,z,ry,an,{tint:t,y:DECK+.15,scene:world,zone:'d'});a.blob=null;if(po){a.pose=poses[po];}deckM.push(a);}
const runner=deckM[11];
/* ── 手 ── */
const vmS=new THREE.Scene(),vh=new THREE.HemisphereLight(0xffffff,0x443322,1),vd=new THREE.DirectionalLight(0xffffff,1);vd.position.set(-.3,1,.4);const hold=new THREE.Mesh(geom(A.vm.hold),uber({env:.6}));vmS.add(vh,vd,hold);let holdW=0,holdT=0;
/* ── 歩行 ── */
const W={p:V(1.35,0,-2.55),yaw:0,pitch:0,h:1.22,hT:1.22,v:V(),on:false,look:false,bob:0,step:0,base:0,use:null,mx:0,my:0};
const cols=R.col,dcol=[];const box=(a,b,c,d)=>dcol.push([a,b,c,d]);
box(17.2,-60,40,60);box(-40,-140,-16.2,140);box(16.2,-140,40,140);box(-40,-140,40,-118);box(-40,118,40,140);
function planeCol(x,z,ry){const c=cos(ry),s=sin(ry);for(const[a,b,r]of[[0,-4.6,1.4],[0,-3,1.],[0,-1,1.],[0,1,.9],[0,3,.7],[0,4.5,.6]]){const X_=x+c*a+s*b,Z_=z-s*a+c*b;box(X_-r,Z_-r,X_+r,Z_+r);}}
function collide(p,L,r=.27){for(const b of L){if(p.x>b[0]-r&&p.x<b[2]+r&&p.z>b[1]-r&&p.z<b[3]+r){const l=p.x-(b[0]-r),q=b[2]+r-p.x,t=p.z-(b[1]-r),u=b[3]+r-p.z,m=min(l,q,t,u);if(m===l)p.x=b[0]-r;else if(m===q)p.x=b[2]+r;else if(m===t)p.z=b[1]-r;else p.z=b[3]+r;}}}
function bounds(p){if(G.stage!=='in')return;const r=.3;
  if(p.z>-7.75&&p.x<4.1||p.x<4){p.z>-12.2&&p.z>-24?0:0;}
  if(p.z>-24.05){ // 待機室か通路
    if(p.x<4.02+0.0&&!(p.x>3.7&&p.z<-8.6&&p.z>-9.3)){p.x=clamp(p.x,-4+r,(p.z<-8.72&&p.z>-9.18)?4.3:4-r);p.z=clamp(p.z,-12+r,-r);}
    else if(p.x<4.45&&p.z<-8.6&&p.z>-9.3){p.z=clamp(p.z,-9.18,-8.72);}
    else{p.x=clamp(p.x,4.45,5.65);p.z=min(p.z,-7.9);}}
  else{p.x=clamp(p.x,-6.4,18.4);p.z=clamp(p.z,-103.4,p.x>4.7&&p.x<5.5?0:-24.4);}
  if(W.base>.05){p.x=clamp(p.x,-.6,12.6);p.z=clamp(p.z,-99.6,-86.4);}}
function walk(dt){
  if(W.look){const s=1;W.yaw-=W.mx*s;W.pitch=clamp(W.pitch-W.my*s*(opt.inv?-1:1),-1.35,1.35);}W.mx=W.my=0;
  let fx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+(W.jx||0),fz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+(W.jy||0);const l=Math.hypot(fx,fz);if(l>1){fx/=l;fz/=l;}
  const sp=W.on?(inp.boost?3.9:2.25):0,s=sin(W.yaw),c=cos(W.yaw);const tx=(fx*c-fz*s)*sp,tz=(-fx*s-fz*c)*sp,k=1-Math.exp(-dt*9);W.v.x+=(tx-W.v.x)*k;W.v.z+=(tz-W.v.z)*k;
  if(W.on){W.p.x+=W.v.x*dt;W.p.z+=W.v.z*dt;collide(W.p,G.stage==='in'?cols:dcol);bounds(W.p);
    for(const a of[nagi,...(G.stage==='in'?[row]:[])]){const dx=W.p.x-a.root.position.x,dz=W.p.z-a.root.position.z,d=Math.hypot(dx,dz);if(d<.55&&d>.01){W.p.x+=dx/d*(.55-d);W.p.z+=dz/d*(.55-d);}}}
  const v=Math.hypot(W.v.x,W.v.z);W.bob+=v*dt*2.05;if(v>.5&&Math.floor(W.bob/PI)!==W.step){W.step=Math.floor(W.bob/PI);Snd.step?.(G.stage==='in');}
  W.h+=(W.hT-W.h)*(1-Math.exp(-dt*3.2));const b=opt.calm?.3:1,q=min(1,v/2);
  cam.position.set(W.p.x+cos(W.yaw)*sin(W.bob)*.018*q*b,(G.stage==='in'?W.base:DECK+.15)+W.h+abs(cos(W.bob))*.032*q*b+sin(G.t*1.3)*.004,W.p.z-sin(W.yaw)*sin(W.bob)*.018*q*b);cam.quaternion.setFromEuler(new THREE.Euler(W.pitch+sin(G.t*.9)*.003,W.yaw+sin(G.t*.6)*.004,sin(W.bob)*.0025*q*b,'YXZ'));}
/* ── 案内する人の歩き ── */
const aP=V();
function go(a,path,o={}){a.path=path.map(p=>V(p[0],a.root.position.y,p[1]));a.wait_=o.wait;a.sp=o.sp||1.55;a.done=false;a.onEnd=o.end;}
function pathTick(a,dt){if(!a.path)return;const t=a.path[0];if(!t){a.path=null;a.done=true;a.play('idle');a.onEnd?.();return;}
  const p=a.root.position,dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);const pdT=Math.hypot(t.x-W.p.x,t.z-W.p.z),L_=a.path[a.path.length-1],ahead=Math.hypot(L_.x-W.p.x,L_.z-W.p.z)<Math.hypot(L_.x-p.x,L_.z-p.z);const far=a.wait_&&aP.copy(W.p).sub(p).setY(0).length()>a.wait_&&!ahead;
  if(far&&!a.hold){a.hold=true;a.play('idle');}if(a.hold&&(ahead||aP.copy(W.p).sub(p).setY(0).length()<a.wait_*.62))a.hold=false;
  if(a.hold){const y=Math.atan2(W.p.x-p.x,W.p.z-p.z);turn(a,y,dt,2.2);a.look=()=>cam.position;return;}
  const pd=aP.copy(W.p).sub(p).setY(0).length(),sp=a.sp*(a.wait_&&ahead&&pd>1.6?1.75:a.wait_&&pd<2.2?1.18:1);turn(a,Math.atan2(dx,dz),dt,4.5);a.play('walk');a.spd=sp/A.clips.clips.walk.v;const f=max(0,cos(a.root.rotation.y-Math.atan2(dx,dz)));const m=min(d,sp*dt*f);p.x+=dx/d*m;p.z+=dz/d*m;if(a.lookW!==false&&!a.talk)a.look=null;if(d<.22)a.path.shift();}
const turn=(a,y,dt,s)=>{let d=y-a.root.rotation.y;d=Math.atan2(sin(d),cos(d));a.root.rotation.y+=clamp(d,-s*dt,s*dt);};
const talk=(a,n,t,d)=>say(n,t,d,a);          // a が話す
/* ── 毎フレーム ── */
const envs={};let exT=1.,lampOn=0;
function tickIn(dt){U.uT.value=G.t;const zoneN=W.p.x<4.05&&W.p.z>-12.1?'ready':W.p.z>-24?'cor':'han';W.zone=zoneN;
  Z.ready.visible=W.p.z>-13;Z.cor.visible=W.p.z>-40;Z.han.visible=W.p.z<-9.6||zoneN!=='ready'&&W.p.z<-9;sk.visible=lift.visible=Z.han.visible;
  if(Z.han.visible)weld(dt);else KU.uWeldC.value.setScalar(0);
  KU.lmMix.value=lampOn;lampBeam.uniforms.a.value=.10*lampOn;projBeam.uniforms.a.value=.13*(1-lampOn)*(.93+random()*.07);Z.beam.visible=lampOn<.9;scrM.color.setScalar(lampOn>.5?.32:.62*(.96+random()*.04));KU.uEmit.value=zoneN==='ready'?(lampOn>.02?lampOn:.0):1;
  walk(dt);
  // 近い灯りを三つ
  const f=aP.copy(cam.position).addScaledVector(X.camF,2.2),L=lamps.map(l=>[l,(l[0]-f.x)**2+(l[2]-f.z)**2+((l[3]==='r')!==(f.x<4&&f.z>-12.2)?400:0)]).sort((a,b)=>a[1]-b[1]);
  const kk=1-Math.exp(-dt*6);for(let i=0;i<3;i++){const l=L[i][0],dst=L[i][1],h=l[3]==='h',I=(h?22:l[3]==='c'?4.5:3.9*lampOn)*ss(144,20,dst);pl[i].position.set(l[0],l[1]-.05,l[2]);pl[i].intensity+=(I-pl[i].intensity)*(pl[i].id_===l?kk:1);pl[i].id_=l;pl[i].color.set(h?0xffc07a:l[3]==='c'?0xe8fff2:0xffdfba);}
  const dl=ss(-70,-88,f.z);day.intensity=dl*3.4;day.position.set(6-SUN.x*20,20,-93).set(f.x+SUN.x*30,30,f.z+SUN.z*30);day.target.position.copy(f);
  if(zoneN==='ready'){hemi.intensity=lerp(.13,.55,lampOn);hemi.color.set(lampOn>.5?0xffe6c8:0xd8d2b8);hemi.groundColor.set(0x3a3026);if(lampOn<.5){pl[0].position.set(.35,1.5,-10.6);pl[0].color.set(0xffefc4);pl[0].intensity=9;pl[1].intensity=pl[2].intensity=0;}exT=lerp(3.4,2.15,lampOn);}
  else if(zoneN==='cor'){hemi.intensity=.42;hemi.color.set(0xe6f4ee);exT=1.9;}
  else{hemi.intensity=lerp(.34,1.25,dl);hemi.color.set(0xffe2c0).lerp(C(0xcfe0ff),dl);exT=lerp(2.3,1.15,dl)-W.base*.06;}
  const e=envs[zoneN];if(e&&inn.environment!==e)inn.environment=e;inn.environmentIntensity=zoneN==='han'?.9:.8;
  if(walker.vis){walker.root.position.z+=dt*1.5;walker.play('walk');}walker.root.visible=walker.vis;}
function tick(dt){const din=G.stage==='in';if(din)tickIn(dt);else if(G.stage==='deck'){U.uT.value=G.t;walk(dt);exT=1;}
  if(din||G.stage==='deck'){for(const a of[nagi,row])pathTick(a,dt);}
  const vis=a=>a.zone==='d'?!din&&X.home.visible&&(G.stage!=='fly'||P.pos.z>-200&&P.pos.y<120):din&&(a.zone==='r'?Z.ready.visible:a.zone==='c'?a.vis!==false:Z.han.visible);
  for(const a of extras){const v=vis(a);a.root.visible=v;if(v){const d=a.root.position.distanceTo(cam.position);a.acc=(a.acc||0)+dt;if(d<14||a.acc>(d<40?.045:.09)){a.update(a.acc,true);a.acc=0;}}}
  if(din||G.stage==='deck'){nagi.update(dt);if(din&&Z.ready.visible){row.root.visible=true;row.update(dt);}else row.root.visible=false;}
  // 手
  holdW+=(holdT-holdW)*(1-Math.exp(-dt*4));const v=Math.hypot(W.v.x,W.v.z);hold.position.set(.15+sin(W.bob)*.006,-.262-(1-holdW)*.42+(W.don||0)*.34+abs(cos(W.bob))*.009+sin(G.t*1.3)*.003,-.47+(W.don||0)*.16);hold.rotation.set(-.10+W.pitch*.10+(W.don||0)*.9,-.16,-.05+sin(W.bob)*.008);
  if(din){vh.intensity=hemi.intensity*1.5+pl[0].intensity*.045;vh.color.copy(hemi.color);vd.intensity=pl[0].intensity*.085+day.intensity*.45;vd.color.copy(pl[0].color);vmS.environment=inn.environment;vmS.environmentIntensity=.5;}else{vh.intensity=1.5;vh.color.set(0xbfd0ff);vd.intensity=2.6;vd.color.set(0xfff0dc);vd.position.copy(SUN).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-W.yaw,0)));vmS.environment=world.environment;vmS.environmentIntensity=.4;}
  I.ex=I.ex+(exT-I.ex)*(1-Math.exp(-dt*(exT<I.ex?2.6:1.1)));I.vm=holdW>.03&&G.stage!=='fly'&&G.stage!=='film';}
function capture(r){const pm=new THREE.PMREMGenerator(r),keep=[lampOn,KU.lmMix.value];spk.visible=glow.visible=false;lampBeam.visible=hanBeam.visible=dayBeam.visible=projBeam.visible=false;nagi.root.visible=row.root.visible=false;for(const a of extras)a.root.visible=false;for(const k in Z)if(Z[k].isGroup)Z[k].visible=true;KU.lmMix.value=1;KU.uEmit.value=.6;sk.visible=lift.visible=true;
  for(const[k,p]of[['ready',V(.4,1.4,-5)],['cor',V(5.1,1.4,-15)],['han',V(5,2.2,-62)]]){const ct=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cc=new THREE.CubeCamera(.05,200,ct);cc.position.copy(p);cc.updateMatrixWorld();cc.update(r,inn);const t=pm.fromCubemap(ct.texture);ct.dispose();envs[k]=t.texture;}pm.dispose();lampBeam.visible=hanBeam.visible=dayBeam.visible=projBeam.visible=true;spk.visible=glow.visible=nagi.root.visible=true;[lampOn,KU.lmMix.value]=keep;}
function use(txt,p,r=1.5){W.use=null;const d=aP.copy(p).sub(W.p).setY(0).length();if(d<r){hint(K('E','調べる'),txt);W.use=true;}else{hint(null);}const u=W.use&&I.pressed;I.pressed=false;return u;}
function card(a,b){const e=document.getElementById('card');e.children[0].textContent=a;e.children[1].textContent=b;e.hidden=false;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}
function toIn(){G.stage='in';nagi.root.parent!==inn&&inn.add(nagi.root);nagi.blob.visible=true;P.air=false;P.ctrl=false;me.visible=false;W.base=0;lift.position.y=0;}
/* ── 場面 ── */
const film=function*(){G.stage='film';G.film=true;P.air=false;P.ctrl=false;holdT=0;setPal('dawn');X.home.visible=true;X.fleet.visible=false;obj(null);Snd.sea?.(1);I.ex=1.15;exT=1.15;me.visible=true;X.deckPlanes(true);
  const shot=function*(d,f){let t=0;while(t<d){const dt=yield;t+=dt;G.camF=()=>f(min(t/d,1),t);}};
  G.fade=0;G.fadeT=1;yield*wait(.1);
  say('ナギ','あの朝のことは、今でもよく話す。話すたびに、少しずつ大げさになるけどね',5.5);
  const title=document.getElementById('ttl');X.homeEsc[0].position.set(-150,0,70);
  yield*shot(9,(u,t)=>{title.classList.toggle('on',t>1.4&&t<7.4);cam.position.set(-205+u*16,4.4+sin(G.t*.7)*.5,-250+u*26);cam.lookAt(-60,24,-40);cam.fov=46;});title.classList.remove('on');
  yield*shot(6.5,u=>{cam.position.set(-34+u*8,5.2+sin(G.t*.8)*.4,-196+u*8);cam.lookAt(3,15+u*2,-112);cam.fov=52;});
  say('ナギ','でも、これだけは本当だ。カイは一度も、振り返らなかった',5);
  yield*shot(6.5,u=>{cam.position.set(-13.5+u*4.5,DECK+1.1+u*1.,61+u*3);cam.lookAt(4,DECK+3.4,94);cam.fov=44;});
  const o=X.spots[0];yield*shot(6.5,(u,t)=>{o.start=t>1.2;cam.position.set(o.x-3.4+u*.7,DECK+1.35,o.z-10.2+u*1.2);cam.lookAt(o.x+.2,DECK+2.7,o.z-3);cam.fov=40;if(t>1.2&&t<2.6&&random()<.5)for(const s of[-1,1])puff(V(o.x+s*.8,DECK+1.6,o.z-2.8),{k:0,v:V(s*1.5,.6,5),l:rnd(1.4,2.6),s0:.25,s1:rnd(1.,2.2),a:.5,c:[.30,.31,.34]});});
  G.fadeT=0;yield*wait(.9);G.film=false;G.camF=null;};
const seatNagi=()=>{nagi.pose=poses.sit;nagi.root.position.set(-1.49,0,-6.71);nagi.root.rotation.y=PI;nagi.look=null;nagi.path=null;};
const brief=function*(){toIn();setPal('day');lampOn=0;slide(0);W.p.set(1.30,0,-4.05);W.yaw=.13;W.pitch=-.02;W.h=W.hT=1.40;W.on=false;W.look=true;W.v.set(0,0,0);holdT=0;holdW=0;obj(null);I.ex=3.2;
  row.root.position.set(-1.05,0,-10.2);row.root.rotation.y=.12;row.pose=poses.gesture;row.play('idle');row.look=()=>cam.position;row.face.frown=.45;seatNagi();for(const p of pilots){p.pose=poses.sit;p.root.position.y=0;p.vis=true;}walker.vis=false;walker.root.position.set(4.75,0,-22);
  G.fade=0;G.fadeT=1;yield*wait(1.6);talk(row,'ロウ隊長','全員いるな。夜明けとともに発艦する。目標は、鉄環艦隊の空母二隻だ',5.6);hint(K('マウス','右側をなぞる'),'見回す');yield*until(()=>!X.subBusy());
  slide(1);Snd.click();talk(row,'ロウ隊長','雲の上から真っ逆さまに降りる。こわいと思ったら、まだ高すぎる証拠だ',5.4);yield*wait(2);hint(null);yield*until(()=>!X.subBusy());
  slide(2);Snd.click();talk(row,'ロウ隊長','甲板の真ん中に落とせ。機会は一度きりだ。外せば、やつらの機が空に上がる',5.6);yield*until(()=>!X.subBusy());
  row.face.frown=.1;talk(row,'ロウ隊長','……二隻沈めて、全員で帰る。以上だ。解散',4);yield*until(()=>!X.subBusy());
  // 点灯
  G.fadeT=.0;yield*wait(.55);nagi.pose=null;nagi.root.position.set(-.5,0,-6.5);nagi.root.rotation.y=.2;nagi.play('idle',.01);nagi.look=()=>cam.position;pilots[2].pose=pilots[0].pose=null;pilots[2].play('akimbo',.01);pilots[2].root.position.set(-.9,0,-8.6);pilots[2].root.rotation.y=2.6;pilots[0].play('idle',.01);pilots[0].root.position.set(1.0,0,-8.);pilots[0].root.rotation.y=-1.9;row.talk=0;
  Snd.click();lampOn=.6;G.fade=.7;G.fadeT=1;yield*wait(.09);lampOn=.1;yield*wait(.12);lampOn=1;go(nagi,[[-.15,-5.3]],{sp:1.3});yield*until(()=>!nagi.path,6);nagi.look=()=>cam.position;nagi.pose=poses.gesture;
  {let t=0;while(t<.9){const dt=yield;t+=dt;const ty=Math.atan2(-(nagi.root.position.x-W.p.x),-(nagi.root.position.z-W.p.z));W.yaw+=(ty-W.yaw)*min(1,dt*3.4);turn(nagi,Math.atan2(W.p.x-nagi.root.position.x,W.p.z-nagi.root.position.z),dt,3);}}
  nagi.face.brow=.35;talk(nagi,'ナギ','聞いたか、二隻だってさ。一隻だって大仕事なのに',3.8);yield*until(()=>!X.subBusy());
  nagi.face.brow=0;nagi.face.smile=.75;talk(nagi,'ナギ','……そんな顔するなよ、カイ。後ろの席には僕がいる。背中は任せろ',4.6);yield*wait(1.4);card('夜明けの甲板','空母ハルシオン　待機室　午前五時四十分');yield*until(()=>!X.subBusy());
  talk(nagi,'ナギ','行こう。七番機が待ってる',2.6);nagi.pose=null;W.hT=1.70;yield*wait(.5);W.on=true;cols.seat=0;W.p.set(.72,0,-3.95);holdT=1;obj('格納庫へ','ナギについていく');
  go(nagi,[[-.35,-6.0],[-.45,-7.6],[.4,-8.85],[3.5,-8.95],[5.05,-9.1],[5.1,-12.6],[5.1,-18.2],[5.1,-23.2],[5.1,-26.8]],{wait:5.2});nagi.face.smile=.2;
  const mv=K('W A S D','左側をなぞる');hint(mv,'歩く');const p0=W.p.clone();yield*until(()=>p0.distanceTo(W.p)>2.2);hint(K('Shift','加速'),'走る');yield*wait(3);hint(null);
  yield*until(()=>W.p.z<-7.6||W.p.x>4.1,60);if(W.p.x<4.1){row.root.rotation.y=.8;talk(row,'ロウ隊長','七番。……無茶はするな。だが、外すな',3.6);}
  yield*until(()=>W.p.x>4.1,90);walker.vis=true;yield*until(()=>W.p.z<-13);talk(nagi,'ナギ','敵の居場所、本当に分かってるのかな',3);say('カイ','偵察機が見つけたばかりだ。急げば間に合う',3.4);
  yield*until(()=>W.p.z<-24.3);};
const hang=function*(){if(G.stage!=='in'||W.p.z>-20){toIn();setPal('day');lampOn=1;W.p.set(5.1,0,-25);W.yaw=0;W.pitch=0;W.h=W.hT=1.7;W.look=W.on=true;holdT=1;nagi.pose=null;nagi.root.position.set(5.1,0,-28);G.fade=0;G.fadeT=1;walker.vis=false;}
  I.pressed=false;walker.vis=false;for(const m of mech)m.vis=undefined;walker.vis=false;Snd.hall?.(1);obj('格納庫へ','ナギと昇降機へ向かう');nagi.look=null;nagi.face.smile=.2;
  go(nagi,[[5.1,-34],[5.4,-46],[5.2,-60],[5.3,-74],[5.4,-84],[6.2,-91.6]],{wait:6.2,sp:1.6});
  yield*until(()=>W.p.z<-33);talk(nagi,'ナギ','なあカイ。この戦争が終わったら、何をする？',3.4);say('カイ','寝る。三日くらい',2.4);talk(nagi,'ナギ','はは、いいな。僕は故郷で凧を揚げる。エンジンのついてないやつをさ',4.4);
  yield*until(()=>W.p.z<-56);mech[6].look=()=>cam.position;say('整備長','七番！　エンジンは昨日全部ばらして組み直しました。傷つけないでくださいよ',4.8);say('カイ','約束はできないな',2.2);
  yield*until(()=>!nagi.path&&W.p.z<-87.2&&W.p.z>-99.4&&W.p.x>-.4&&W.p.x<12.4);nagi.look=()=>cam.position;yield*wait(.4);
  while(!use('昇降機を上げる',guide.root.position,2.2)){guide.look=()=>cam.position;obj('昇降機','誘導員に合図する');G.mk=V(guide.root.position.x,2.15,guide.root.position.z);yield;}G.mk=null;hint(null);obj(null);guide.pose=poses.signal;
  say('誘導員','昇降機、上げ！',1.8);talk(nagi,'ナギ','さあ、外だ。まぶしいぞ',2.4);Snd.motor?.(1);G.lift=1;let t=0;
  while(lift.position.y<6.05){const dt=yield;t+=dt;const y=6.3*ss(0,9.5,t)*1.0;lift.position.y=y;W.base=y;nagi.root.position.y=y;guide.root.position.y=y;shakeS(.06);if(y>5.0)G.whiteT=ss(5.,6.1,y);if(t>14)break;}
  Snd.motor?.(0);Snd.hall?.(0);};
const shakeS=a=>{G.trauma=max(G.trauma,a);};
const deck=function*(){const from=G.stage==='in';G.stage='deck';X.home.visible=true;X.fleet.visible=false;setPal('day');P.air=false;P.ctrl=false;me.visible=true;X.placeMe();X.deckPlanes(false);world.add(nagi.root);nagi.blob.visible=false;nagi.pose=null;nagi.path=null;
  if(from){W.p.x+=2.5;W.p.z+=137;nagi.root.position.set(nagi.root.position.x+2.5,DECK+.15,nagi.root.position.z+137);}else{W.p.set(8.5,0,45);W.yaw=PI;W.pitch=0;nagi.root.position.set(7,DECK+.15,48);G.fade=0;}
  W.base=0;W.h=W.hT=1.7;W.look=W.on=true;holdT=1;holdW=1;W.don=0;I.pressed=false;I.ex=2.6;G.white=1;G.whiteT=0;G.fadeT=1;Snd.sea?.(1);
  dcol.length=5;for(const s of X.spots)planeCol(s.x,s.z,s.ry);planeCol(0,84,0);
  G.launch=0;obj('七番機へ','ナギについていく');nagi.look=null;nagi.face.smile=.4;
  go(nagi,[[4.2,51.5],[-4.4,58],[-8.4,68],[-8.0,80.5],[-3.7,85.6]],{wait:7,sp:1.7});yield*wait(1.);talk(nagi,'ナギ','ああ、いい風だ。飛ぶにはもったいないくらいの朝だな',3.8);G.launch=1;
  yield*until(()=>!nagi.path||W.p.distanceTo(aP.set(-4,0,82))<9);yield*until(()=>!nagi.path,25);nagi.look=()=>cam.position;nagi.pose=poses.gesture;talk(nagi,'ナギ','見ろよ、磨いたばかりだ。きれいなもんだろ、七番',3.6);
  const sp=V(-1.95,0,85.3);yield*until(()=>!X.subBusy(),6);talk(nagi,'ナギ','さあ乗って。翼の黒いところ以外は踏むなよ',3.);
  while(!use('操縦席に乗り込む',sp,2.4)){obj('搭乗','左の翼から操縦席に乗り込む');G.mk=V(-1.3,DECK+2.35,84.6);yield;}G.mk=null;hint(null);obj(null);W.on=W.look=false;nagi.pose=null;go(nagi,[[-2.6,87.6]],{});
  // よじ登る
  const a=cam.position.clone(),y0=W.yaw,p0=W.pitch,e=V(0,X.EYE,84),pts=[a,V(-1.95,DECK+1.9,85.2),V(-1.55,DECK+3.05,84.9),V(-.75,DECK+3.45,84.4),e];const cv=new THREE.CatmullRomCurve3(pts);let t=0;let yw=Math.atan2(sin(y0),cos(y0));
  G.camF=()=>{const u=ss(0,1,t/3.4);cv.getPoint(u,cam.position);cam.position.y+=sin(u*PI*4)*.03;const f=ss(.15,.75,u),k=ss(.62,1,u);cam.quaternion.setFromEuler(new THREE.Euler(lerp(p0,-.32,f)*(1-k),lerp(yw,-1.15,f)*(1-k),sin(u*PI*3)*.03,'YXZ'));cam.fov=X.baseFov();};
  Snd.step?.(false);while(t<3.4){t+=yield;holdT=t<1?.0:0;if(t>.9&&!a.s1){a.s1=1;Snd.step?.(true);}if(t>1.9&&!a.s2){a.s2=1;Snd.step?.(true);}}
  G.fadeT=0;yield*wait(.7);G.camF=null;nagi.path=null;nagi.root.position.set(0,-50,0);};
const I={inn,vmS,root,tick,capture,W,film,brief,hang,deck,ex:1,vm:false,pressed:false,extras,nagi,row,Z,deckM,lift,runner,cols,go,
  reset(){nagi.path=null;row.talk=nagi.talk=0;W.on=W.look=false;holdT=0;W.don=0;Snd.motor?.(0);Snd.hall?.(0);document.getElementById('ttl').classList.remove('on');document.getElementById('card').hidden=true;G.mk=null;G.film=false;G.camF=null;X.homeEsc[0].position.set(-420,0,-500);},
  leave(){world.remove(nagi.root);nagi.path=null;holdT=0;holdW=0;}};
return I;}
