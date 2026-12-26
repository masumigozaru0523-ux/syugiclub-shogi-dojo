const fs=require('fs'),tj=require('topojson-client'),ts=require('topojson-simplify'),{Delaunay}=require('d3-delaunay'),pc=require('polygon-clipping'),D=require('./data.js');
const K=.95,CUT=-169.5,mil=f=>-1.25*Math.log(Math.tan(Math.PI/4+.4*f*Math.PI/180))*180/Math.PI*K;
const XY=(lo,la)=>[((lo<CUT?lo+360:lo)-10.5)*K,mil(la)+12];
const r2=v=>Math.round(v*100)/100;
let T=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));T=ts.presimplify(T);T=ts.simplify(T,.045);
const feats=tj.feature(T,T.objects.countries).features.filter(f=>f.geometry&&f.properties.name!=='Antarctica');
const area=r=>{let a=0;for(let i=0;i<r.length-1;i++)a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(a/2)};
const inR=(x,y,r)=>{let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])o=!o;return o};
const inPoly=(x,y,p)=>inR(x,y,p[0])&&!p.slice(1).some(h=>inR(x,y,h));
const MO={ジブラルタル:'セビリア',マルタ:'',キュラソー:'',アゾレス諸島:'',那覇:''},CO={Luxembourg:'ブリュッセル'};const P=D.P;P.forEach(p=>{p.p=XY(p.lo,p.la);p.g=[]});
const CT=feats.map(f=>{const g=f.geometry,ps=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(pl=>{const un=pl.map(r=>{let pv=null;return r.map(([lo,la])=>{if(pv!=null){while(lo-pv>180)lo-=360;while(lo-pv<-180)lo+=360}pv=lo;return[lo,la]})});const mean=un[0].reduce((s,q)=>s+q[0],0)/un[0].length,sh=mean<CUT?360:mean>190.5?-360:0;return un.map(r=>r.map(([lo,la])=>[(lo+sh-10.5)*K,mil(Math.max(-85,Math.min(84,la)))+12]))});return{n:f.properties.name,ps}});
// 都市がどの国の形に入るか
const seedsOf=CT.map(()=>[]);
P.forEach((p,i)=>{if(p.m)return;let b=-1;CT.forEach((c,k)=>{if(b<0&&c.ps.some(pl=>inPoly(p.p[0],p.p[1],pl)))b=k});if(b<0){let bd=1e9;CT.forEach((c,k)=>c.ps.forEach(pl=>pl[0].forEach(q=>{const d=Math.hypot(q[0]-p.p[0],q[1]-p.p[1]);if(d<bd){bd=d;b=k}})));console.log('outside',p.n,bd.toFixed(2),CT[b].n)}seedsOf[b].push(i)});
const big=[-400,-300,400,300];
CT.forEach((c,k)=>{let ps=c.ps.filter(pl=>{const a=area(pl[0]);return a>.35||seedsOf[k].some(i=>inPoly(P[i].p[0],P[i].p[1],pl))});if(!ps.length)return;let S=seedsOf[k];
 if(!S.length){let cx=0,cy=0;const r=ps.sort((a,b)=>area(b[0])-area(a[0]))[0][0];r.forEach(q=>{cx+=q[0];cy+=q[1]});cx/=r.length;cy/=r.length;let b=-1,bd=1e9;P.forEach((p,i)=>{if(p.m)return;const d=Math.hypot(p.p[0]-cx,p.p[1]-cy);if(d<bd){bd=d;b=i}});if(CO[c.n])b=P.findIndex(q=>q.n===CO[c.n]);if(bd<30){console.log('merge',c.n,'→',P[b].n,bd.toFixed(1));ps.forEach(pl=>P[b].g.push(pl))}return}
 if(S.length===1){ps.forEach(pl=>P[S[0]].g.push(pl));return}
 const v=Delaunay.from(S.map(i=>P[i].p)).voronoi(big);S.forEach((i,z)=>{const cell=v.cellPolygon(z);for(const pl of ps){let out;try{out=pc.intersection([cell],pl)}catch(e){console.log('clip err',c.n);continue}for(const q of out)if(area(q[0])>.12||inPoly(P[i].p[0],P[i].p[1],q))P[i].g.push(q)}})});
// 形を整える
const clean=r=>{const o=[];for(const q of r){const a=[r2(q[0]),r2(q[1])];const l=o[o.length-1];if(!l||l[0]!==a[0]||l[1]!==a[1])o.push(a)}if(o.length>1&&o[0][0]===o[o.length-1][0]&&o[0][1]===o[o.length-1][1])o.pop();return o};
P.forEach(p=>{if(p.m){const r=.52,o=[];for(let i=0;i<9;i++){const a=i/9*6.283;o.push([r2(p.p[0]+Math.cos(a)*r*(.9+.1*(i%2))),r2(p.p[1]+Math.sin(a)*r)])}p.G=[[o]];return}p.G=p.g.map(pl=>pl.map((r,i)=>[r,i]).filter(([r,i])=>i===0||area(r)>.25).map(([r])=>clean(r)).filter((r,i)=>r.length>2)).filter(pl=>pl.length&&pl[0].length>2)});
P.forEach(p=>{if(!p.G.length)console.log('NO SHAPE',p.n);if(!p.m&&!p.G.some(pl=>inPoly(...p.p,pl))){let b=null,bd=1e9;p.G.forEach(pl=>{const r=pl[0],cx=r.reduce((s,q)=>s+q[0],0)/r.length,cy=r.reduce((s,q)=>s+q[1],0)/r.length,d=Math.hypot(cx-p.p[0],cy-p.p[1]);if(d<bd&&inPoly(cx,cy,pl)){bd=d;b=[cx,cy]}});console.log('move',p.n,bd.toFixed(2));if(b)p.p=b}p.p=p.p.map(r2);p.a=r2(p.G.reduce((s,pl)=>s+area([...pl[0],pl[0][0]]),0));let a=1e9,b=1e9,c=-1e9,d=-1e9;p.G.forEach(pl=>pl[0].forEach(q=>{a=Math.min(a,q[0]);c=Math.max(c,q[0]);b=Math.min(b,q[1]);d=Math.max(d,q[1])}));p.bb=[a,b,c,d]});
const at=(x,y,skip)=>{for(let i=0;i<P.length;i++){if(P[i].m||i===skip)continue;const b=P[i].bb;if(x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]&&P[i].G.some(pl=>inPoly(x,y,pl)))return i}return -1};
// 辺ごとのとなり
P.forEach((p,i)=>{const L={};p.E=p.G.map(pl=>pl.map((r,b)=>r.map((q,k)=>{if(p.m)return -2;const n=r[(k+1)%r.length],mx=(q[0]+n[0])/2,my=(q[1]+n[1])/2,dx=n[0]-q[0],dy=n[1]-q[1],l=Math.hypot(dx,dy)||1;let res=-1;for(const e of[.05,.12])for(const s of[1,-1]){const x=mx-dy/l*e*s,y=my+dx/l*e*s;if(res<0){const j=at(x,y,i);if(j>=0&&!P[i].G.some(g=>inPoly(x,y,g)))res=j}}if(res>=0)L[res]=(L[res]||0)+l;return res})));p.L=L});
P.forEach((p,i)=>{p.l=Object.keys(p.L).filter(j=>p.L[j]>.25).map(Number)});P.forEach((p,i)=>p.l.forEach(j=>{if(!P[j].l.includes(i))P[j].l.push(i)}));
P.forEach((p,i)=>{if(!p.m)return;p.l=p.l||[];let b=-1,bd=1.3;P.forEach((q,j)=>{if(q.m)return;q.G.forEach(pl=>pl[0].forEach(v=>{const d=Math.hypot(v[0]-p.p[0],v[1]-p.p[1]);if(d<bd){bd=d;b=j}}))});if(at(...p.p)>=0)b=at(...p.p);if(MO[p.n]!==undefined)b=MO[p.n]?P.findIndex(q=>q.n===MO[p.n]):-1;if(b>=0){p.l.push(b);P[b].l.push(i);console.log('micro',p.n,'-',P[b].n)}});
// 海の格子
const G=.6,X0=-172,Y0=-99,GW=Math.round(344/G),GH=Math.round(176/G),W=new Uint8Array(GW*GH);const cx=i=>X0+(i+.5)*G,cy=j=>Y0+(j+.5)*G;
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)W[j*GW+i]=at(cx(i),cy(j))<0?1:0;
const carve=pts=>{for(let k=0;k<pts.length-1;k++){const a=XY(...pts[k]),b=XY(...pts[k+1]);for(let t=0;t<=60;t++){const x=a[0]+(b[0]-a[0])*t/60,y=a[1]+(b[1]-a[1])*t/60;W[Math.floor((y-Y0)/G)*GW+Math.floor((x-X0)/G)]=1}}};
carve([[32.3,31.8],[32.5,30],[33.4,27.8],[37,23]]);carve([[-79.9,10],[-79.5,8.2]]);carve([[25.6,39.6],[26.6,40.3],[28.6,40.8],[29.3,41.8]]);carve([[-7,36],[-5,36],[-3,36]]);carve([[9,58],[11,57],[12.7,56],[11,55],[13,54.8],[18,56]]);carve([[43.3,12.4],[42,15],[39,20],[36,25]]);carve([[56.5,26.4],[55,25.9],[51,28],[49.4,29.5]]);carve([[95,6],[99,4],[101,2.6],[103,1],[105,1.4],[107,3]]);carve([[35.6,45],[36.8,45.3],[38,46.6]]);carve([[131,42],[134,40]]);carve([[129.5,34.4],[130,35]]);carve([[140.8,41.4],[139.6,41.6]]);carve([[41,66.4],[38,65.4],[41,64.8]]);
const LM=[...'x'].slice(1);const comp=new Int32Array(GW*GH).fill(-1);let nc=0,sizes=[];for(let s=0;s<W.length;s++)if(W[s]&&comp[s]<0){const q=[s];comp[s]=nc;for(let h=0;h<q.length;h++){const c=q[h],x=c%GW,y=c/GW|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=(x+a+GW)%GW,Y=y+b;if(Y<0||Y>=GH)continue;const k=Y*GW+X;if(W[k]&&comp[k]<0){comp[k]=nc;q.push(k)}}}sizes.push(q.length);nc++}const OC=sizes.indexOf(Math.max(...sizes));console.log('ocean',sizes.filter(s=>s>30));
P.forEach((p,i)=>{let b=null,bd=p.m?3:4.6;for(let j=0;j<GH;j++)for(let x=0;x<GW;x++){const k=j*GW+x;if(comp[k]!==OC)continue;const d=Math.hypot(cx(x)-p.p[0],cy(j)-p.p[1]);if(d<bd){bd=d;b=k}}
 if(b!=null&&!p.m){// 自分の海岸に近いこと
  const x=cx(b%GW),y=cy(b/GW|0);let m=1e9;p.G.forEach(pl=>pl[0].forEach((q,k)=>{const n=pl[0][(k+1)%pl[0].length];for(let t=0;t<4;t++)m=Math.min(m,Math.hypot(q[0]+(n[0]-q[0])*t/4-x,q[1]+(n[1]-q[1])*t/4-y))}));if(m>1.1)b=null}
 p.pk=b;p.port=b==null?null:[r2(cx(b%GW)),r2(cy(b/GW|0))]});
const need=new Set(D.SEA.flat());const idx=n=>{const i=P.findIndex(p=>p.n===n);if(i<0)throw n;return i};
for(const n of need){const p=P[idx(n)];if(p.pk==null){let b=null,bd=9;for(let k=0;k<comp.length;k++)if(comp[k]===OC){const x=cx(k%GW),y=cy(k/GW|0);let m=1e9;p.G.forEach(pl=>pl[0].forEach(q=>m=Math.min(m,Math.hypot(q[0]-x,q[1]-y))));if(m>1)continue;const d=Math.hypot(x-p.p[0],y-p.p[1]);if(d<bd){bd=d;b=k}}p.pk=b;p.port=b==null?null:[r2(cx(b%GW)),r2(cy(b/GW|0))];console.log('far port',n,b==null?'NONE':bd.toFixed(1))}}
// 航路
const N8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
const shore=new Uint8Array(W.length);for(let k=0;k<W.length;k++)if(comp[k]===OC){const x=k%GW,y=k/GW|0;for(const[a,b]of N8){const Y=y+b;if(Y<0||Y>=GH)continue;if(!W[Y*GW+(x+a+GW)%GW])shore[k]=1}}
function flood(s,max){const d=new Float32Array(W.length).fill(1e9),f=new Int32Array(W.length).fill(-1),B=[];d[s]=0;const push=(k,v)=>{const b=v*2|0;(B[b]=B[b]||[]).push(k)};push(s,0);for(let b=0;b<B.length&&b/2<max;b++){const L=B[b];if(!L)continue;for(let h=0;h<L.length;h++){const c=L[h];if((d[c]*2|0)<b)continue;const x=c%GW,y=c/GW|0;for(const[a,e,w]of N8){const X=(x+a+GW)%GW,Y=y+e;if(Y<0||Y>=GH)continue;const k=Y*GW+X;if(comp[k]!==OC)continue;const v=d[c]+w*G*(shore[k]?1.35:1);if(v<d[k]-1e-4){d[k]=v;f[k]=c;push(k,v)}}}}return{d,f}}
const F=P.map(p=>p.pk==null?null:flood(p.pk,190));
const line=(i,j)=>{const f=F[i].f;let k=P[j].pk;const o=[k];while(k!==P[i].pk&&k>=0){k=f[k];o.push(k)}o.reverse();const q=[];o.forEach((k,z)=>{const pv=o[z-1],nx=o[z+1];if(pv==null||nx==null){q.push(k);return}const d1=((k%GW)-(pv%GW)),d2=((nx%GW)-(k%GW)),e1=(k/GW|0)-(pv/GW|0),e2=(nx/GW|0)-(k/GW|0);if(d1!==d2||e1!==e2||Math.abs(d2)>2||Math.abs(d1)>2)q.push(k)});let r=q.map(k=>[r2(cx(k%GW)),r2(cy(k/GW|0))]);
 // 見通せる所はまっすぐに
 const see=(a,b)=>{if(Math.abs(a[0]-b[0])>150)return false;const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.3);for(let t=1;t<n;t++){const x=a[0]+(b[0]-a[0])*t/n,y=a[1]+(b[1]-a[1])*t/n;if(comp[Math.floor((y-Y0)/G)*GW+Math.floor((x-X0)/G)]!==OC)return false}return true};const o2=[r[0]];let z=0;while(z<r.length-1){let e=r.length-1;while(e>z+1&&!see(r[z],r[e]))e--;o2.push(r[e]);z=e}if(o2.length<2)o2.push([r2(o2[0][0]+.35),r2(o2[0][1]+.2)]);return o2.flat()};
const SH=P.map(()=>({})),link=(i,j)=>{if(i===j||SH[i][j]||!F[i]||!F[j])return;const d=F[i].d[P[j].pk];if(d>1e8)return;SH[i][j]=1;SH[j][i]=1};
P.forEach((p,i)=>{if(!F[i])return;const L=P.map((q,j)=>j).filter(j=>j!==i&&F[j]&&F[i].d[P[j].pk]<60).sort((a,b)=>F[i].d[P[a].pk]-F[i].d[P[b].pk]);L.slice(0,3).forEach(j=>link(i,j));L.slice(3,9).forEach(j=>{const dir=F[i].d[P[j].pk];if(!Object.keys(SH[i]).some(k=>F[k].d[P[j].pk]<dir*.8))link(i,j)})});D.SEA.forEach(([a,b])=>link(idx(a),idx(b)));
{const seen=new Set([idx('ロンドン')]),q=[...seen];for(const i of q)for(const j in SH[i])if(!seen.has(+j)){seen.add(+j);q.push(+j)}P.forEach((p,i)=>{if(F[i]&&!seen.has(i))console.log('unlinked port',p.n)})}
P.forEach((p,i)=>{p.sh=Object.keys(SH[i]).map(Number).map(j=>[j,r2(F[i].d[P[j].pk]),line(i,j)])});
// 部隊が渡る海の道
const SL=P.map(()=>({}));const add=(i,j)=>{if(SL[i][j])return;SL[i][j]=SL[j][i]=1};
D.SEA.forEach(([a,b])=>{const i=idx(a),j=idx(b);if(P[i].l.includes(j)){return}if(!F[i]||!F[j]){console.log('no port',a,b);return}add(i,j)});
P.forEach((p,i)=>{if(!F[i])return;P.forEach((q,j)=>{if(j<=i||!F[j]||p.l.includes(j))return;const d=F[i].d[q.pk];if(d<6.2&&Object.keys(SL[i]).length<4&&Object.keys(SL[j]).length<4)add(i,j)})});
P.forEach((p,i)=>{p.s=Object.keys(SL[i]).map(Number).map(j=>{const d=F[i].d[P[j].pk];return[j,...line(i,j).length?[...P[i].port,...P[j].port]:[0,0,0,0],r2(d+1),line(i,j)]})});
// 全部つながっているか
{const seen=new Set([0]),q=[0];for(const i of q)for(const j of[...P[i].l,...P[i].s.map(s=>s[0])])if(!seen.has(j)){seen.add(j);q.push(j)}console.log('reach',seen.size,'/',P.length,P.filter((p,i)=>!seen.has(i)).map(p=>p.n).join(' '))}
const pop={};P.forEach(p=>pop[p.c]=(pop[p.c]||0)+p.pop);const countries={};for(const c in D.C){const[n,col,rich,rg]=D.C[c];if(!pop[c])console.log('no city',c);if(!P.some(p=>p.c===c&&p.cap))console.log('no cap',c);countries[c]={n,pop:r2(pop[c]),rich,col,rg}}
const provs=P.map(p=>({n:p.n,c:p.c,...(p.o?{o:p.o}:{}),cap:p.cap,w:+(p.pop/pop[p.c]).toFixed(4),p:p.p,m:p.m,cl:p.cl,rs:p.rs,la:p.la,lo:p.lo,g:p.G.map(pl=>pl.map(r=>r.flat())),e:p.E,a:p.a,l:p.l,s:p.s,port:p.port,sh:p.sh}));
const sm=pts=>{const o=[];for(let i=0;i<pts.length-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(pts.length-1,i+2)];for(let t=0;t<5;t++){const u=t/5,f=k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u);const w=Math.sin((i*5+t)*2.1)*.12;o.push([f(0)+w,f(1)+w*.6])}}o.push(pts[pts.length-1]);return o};
const rv=Object.entries(D.RV).map(([n,l])=>[n,sm(l.map(q=>XY(...q))).flat().map(r2)]);
const mt=[];D.MT.forEach(l=>{const q=l.map(([a,b,h])=>[...XY(a,b),h]);if(q.length===1)mt.push(q[0].map(r2));for(let i=0;i<q.length-1;i++){const n=Math.max(1,Math.round(Math.hypot(q[i+1][0]-q[i][0],q[i+1][1]-q[i][1])/1.7));for(let t=0;t<n;t++)mt.push([0,1,2].map(k=>r2(q[i][k]+(q[i+1][k]-q[i][k])*t/n)))}if(q.length>1)mt.push(q[q.length-1].map(r2))});
const wonders=D.W.map(([p,n,m,k,v,d])=>({p:idx(p),n,m,k,v,d}));
const FORM=['eufed','nordic','balkan','arab','andes','sam','cam','seasia','eastas','africa','atlan','world'];
const M={B:[-172,-97,172,73],countries,provs,ctx:[],mt,rv,wonders,flags:[...Object.keys(D.C),...FORM]};
fs.writeFileSync('map-data.js','// 地形: Natural Earth (public domain)。1939 年 9 月ごろの国と都市を、ゲーム用にまとめたもの。国旗は 1939 年ごろのもの（連邦の旗はゲーム用のデザイン）\nwindow.MAP='+JSON.stringify(M)+';\nwindow.FLAGS="flags.webp";\n');
console.log('provs',provs.length,'verts',provs.reduce((s,p)=>s+p.g.flat().reduce((t,r)=>t+r.length/2,0),0),'KB',fs.statSync('map-data.js').size>>10,'Yrange',Math.min(...P.map(p=>p.bb[1])),Math.max(...P.map(p=>p.bb[3])),'countries',Object.keys(countries).length);
