// 頂点ごとに「空からの光 + 太陽が1回はね返った光」を光線で数える (BVH・2スレッド)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <omp.h>
typedef struct{float lo[3],hi[3];int l,r,s,n;}Nd;
static float*T,*A;static int nt,*id;static Nd*N;static int nn;static float*C;
static int cmpax;static int cmp(const void*a,const void*b){float x=C[*(int*)a*3+cmpax],y=C[*(int*)b*3+cmpax];return x<y?-1:x>y;}
static int build(int s,int n){int k=nn++;Nd*d=&N[k];for(int a=0;a<3;a++){d->lo[a]=1e9;d->hi[a]=-1e9;}float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};
 for(int i=s;i<s+n;i++){float*t=T+id[i]*9;for(int v=0;v<3;v++)for(int a=0;a<3;a++){float q=t[v*3+a];if(q<d->lo[a])d->lo[a]=q;if(q>d->hi[a])d->hi[a]=q;}for(int a=0;a<3;a++){float q=C[id[i]*3+a];if(q<cl[a])cl[a]=q;if(q>ch[a])ch[a]=q;}}
 d->s=s;d->n=n;d->l=-1;if(n<=4)return k;int ax=0;for(int a=1;a<3;a++)if(ch[a]-cl[a]>ch[ax]-cl[ax])ax=a;cmpax=ax;qsort(id+s,n,4,cmp);int m=n/2;int l=build(s,m),r=build(s+m,n-m);N[k].l=l;N[k].r=r;N[k].n=0;return k;}
static int trace(const float*o,const float*d,float maxt,float*ht,int any){float inv[3];for(int a=0;a<3;a++)inv[a]=1.f/(fabsf(d[a])>1e-8f?d[a]:1e-8f);int st[64],sp=0,best=-1;float bt=maxt;st[sp++]=0;
 while(sp){Nd*k=&N[st[--sp]];float t0=0,t1=bt;for(int a=0;a<3;a++){float x=(k->lo[a]-o[a])*inv[a],y=(k->hi[a]-o[a])*inv[a];if(x>y){float z=x;x=y;y=z;}if(x>t0)t0=x;if(y<t1)t1=y;}if(t0>t1)continue;
  if(k->n){for(int i=k->s;i<k->s+k->n;i++){float*t=T+id[i]*9;float e1[3],e2[3],p[3],q[3],s[3];for(int a=0;a<3;a++){e1[a]=t[3+a]-t[a];e2[a]=t[6+a]-t[a];s[a]=o[a]-t[a];}
    p[0]=d[1]*e2[2]-d[2]*e2[1];p[1]=d[2]*e2[0]-d[0]*e2[2];p[2]=d[0]*e2[1]-d[1]*e2[0];float det=e1[0]*p[0]+e1[1]*p[1]+e1[2]*p[2];if(fabsf(det)<1e-12f)continue;float iv=1/det;float u=(s[0]*p[0]+s[1]*p[1]+s[2]*p[2])*iv;if(u<0||u>1)continue;
    q[0]=s[1]*e1[2]-s[2]*e1[1];q[1]=s[2]*e1[0]-s[0]*e1[2];q[2]=s[0]*e1[1]-s[1]*e1[0];float v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])*iv;if(v<0||u+v>1)continue;float tt=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])*iv;if(tt>1e-4f&&tt<bt){bt=tt;best=id[i];if(any)return best;}}}
  else{st[sp++]=k->l;st[sp++]=k->r;}}
 *ht=bt;return best;}

static float SKZ[3],SKH[3],GRD[3],SUN[3],SUC[3];static float*LP;static int nl;static float*EM,*B;static float DR[256][3];static int NRY;
static void basis(const float*n,float*t,float*b){if(fabsf(n[1])<.9f){t[0]=n[2];t[1]=0;t[2]=-n[0];}else{t[0]=1;t[1]=0;t[2]=0;}float d=t[0]*n[0]+t[1]*n[1]+t[2]*n[2];for(int a=0;a<3;a++)t[a]-=d*n[a];float l=sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]);for(int a=0;a<3;a++)t[a]/=l;b[0]=n[1]*t[2]-n[2]*t[1];b[1]=n[2]*t[0]-n[0]*t[2];b[2]=n[0]*t[1]-n[1]*t[0];}
static void lamps(const float*o,const float*n,float*e){for(int i=0;i<nl;i++){float*l=LP+i*7;float d[3],r2=0;for(int a=0;a<3;a++){d[a]=l[a]-o[a];r2+=d[a]*d[a];}float mx=l[3]>l[4]?l[3]:l[4];if(l[5]>mx)mx=l[5];if(mx/(r2+.05f)<.0025f)continue;float r=sqrtf(r2)+1e-6f;float nl_=0;for(int a=0;a<3;a++){d[a]/=r;nl_+=d[a]*n[a];}nl_=(nl_+.12f)/1.12f;if(nl_<=0)continue;float h;if(r>l[6]&&trace(o,d,r-l[6],&h,1)>=0)continue;float k=nl_/(r2+l[6]*l[6]+.04f);for(int a=0;a<3;a++)e[a]+=l[3+a]*k;}}
static void gather(const float*p,const float*n,int nr,unsigned sd,float*e){float t[3],b[3];basis(n,t,b);float rot=((sd*2654435761u)>>8&1023)*.00613592f,cr=cosf(rot),sr=sinf(rot);float o[3]={p[0]+n[0]*.012f,p[1]+n[1]*.012f,p[2]+n[2]*.012f};float s[3]={0,0,0};
 for(int i=0;i<nr;i++){float u=(i+.5f)/nr,a=i*2.3999632f,r=sqrtf(u),x0=r*cosf(a),y0=r*sinf(a),z=sqrtf(1-u);float x=x0*cr-y0*sr,y=x0*sr+y0*cr,d[3];for(int q=0;q<3;q++)d[q]=t[q]*x+b[q]*y+n[q]*z;float ht;int h=trace(o,d,60,&ht,0);
  if(h<0){if(d[1]>0){float k=sqrtf(d[1]);for(int q=0;q<3;q++)s[q]+=SKH[q]+(SKZ[q]-SKH[q])*k;}else for(int q=0;q<3;q++)s[q]+=GRD[q];}else for(int q=0;q<3;q++)s[q]+=B[h*3+q];}
 for(int q=0;q<3;q++)e[q]+=s[q]/nr;}
int main(int c,char**v){FILE*f=fopen(v[1],"rb");int nv;if(fread(&nt,4,1,f)+fread(&nv,4,1,f)+fread(&nl,4,1,f)!=3)return 1;if(fread(SKZ,4,3,f)+fread(SKH,4,3,f)+fread(GRD,4,3,f)+fread(SUN,4,3,f)+fread(SUC,4,3,f)!=15)return 1;
 T=malloc(nt*36);A=malloc(nt*12);EM=malloc(nt*12);LP=malloc(nl*28+28);float*P=malloc(nv*24);if(fread(T,36,nt,f)!=nt||fread(A,12,nt,f)!=nt||fread(EM,12,nt,f)!=nt||fread(LP,28,nl,f)!=nl||fread(P,24,nv,f)!=nv)return 2;fclose(f);
 id=malloc(nt*4);C=malloc(nt*12);N=malloc(sizeof(Nd)*2*nt);for(int i=0;i<nt;i++){id[i]=i;for(int a=0;a<3;a++)C[i*3+a]=(T[i*9+a]+T[i*9+3+a]+T[i*9+6+a])/3;}float*Cc=malloc(nt*12);memcpy(Cc,C,nt*12);build(0,nt);
 B=calloc(nt,12);float*D0=calloc(nt,12),*Nn=calloc(nt,12);
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<nt;i++){float*q=T+i*9,e1[3],e2[3],*m=Nn+i*3;for(int a=0;a<3;a++){e1[a]=q[3+a]-q[a];e2[a]=q[6+a]-q[a];}m[0]=e1[1]*e2[2]-e1[2]*e2[1];m[1]=e1[2]*e2[0]-e1[0]*e2[2];m[2]=e1[0]*e2[1]-e1[1]*e2[0];float l=sqrtf(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])+1e-9f;for(int a=0;a<3;a++)m[a]/=l;
  float o[3];for(int a=0;a<3;a++)o[a]=Cc[i*3+a]+m[a]*.015f;float e[3]={0,0,0};float s=m[0]*SUN[0]+m[1]*SUN[1]+m[2]*SUN[2],h;if(s>0&&SUC[1]>0&&trace(o,SUN,80,&h,1)<0)for(int a=0;a<3;a++)e[a]+=SUC[a]*s;lamps(o,m,e);for(int a=0;a<3;a++)D0[i*3+a]=EM[i*3+a]+A[i*3+a]*e[a];}
 memcpy(B,D0,nt*12);float*B2=malloc(nt*12);for(int it=0;it<2;it++){
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<nt;i++){float e[3]={0,0,0};gather(Cc+i*3,Nn+i*3,40,i+it*7919,e);for(int a=0;a<3;a++)B2[i*3+a]=D0[i*3+a]+A[i*3+a]*e[a];}
 memcpy(B,B2,nt*12);}
 float*O=calloc(nv,12);
 #pragma omp parallel for schedule(dynamic,256)
 for(int k=0;k<nv;k++){float*p=P+k*6,o[3];for(int a=0;a<3;a++)o[a]=p[a]+p[3+a]*.015f;gather(p,p+3,256,k,O+k*3);lamps(o,p+3,O+k*3);}
 f=fopen(v[2],"wb");fwrite(O,12,nv,f);fclose(f);return 0;}
