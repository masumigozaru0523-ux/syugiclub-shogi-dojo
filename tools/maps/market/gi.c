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
int main(int c,char**v){FILE*f=fopen(v[1],"rb");int nv;float sun[3];if(fread(&nt,4,1,f)+fread(&nv,4,1,f)+fread(sun,4,3,f)!=5)return 1;T=malloc(nt*36);A=malloc(nt*12);float*P=malloc(nv*24);
 if(fread(T,36,nt,f)!=nt||fread(A,12,nt,f)!=nt||fread(P,24,nv,f)!=nv)return 2;fclose(f);id=malloc(nt*4);C=malloc(nt*12);N=malloc(sizeof(Nd)*2*nt);for(int i=0;i<nt;i++){id[i]=i;for(int a=0;a<3;a++)C[i*3+a]=(T[i*9+a]+T[i*9+3+a]+T[i*9+6+a])/3;}build(0,nt);
 float*O=calloc(nv,12);const int NR=128;float D[128][3];for(int i=0;i<NR;i++){float u=(i+.5f)/NR,a=i*2.3999632f,r=sqrtf(u);D[i][0]=r*cosf(a);D[i][1]=r*sinf(a);D[i][2]=sqrtf(1-u);}
 #pragma omp parallel for schedule(dynamic,256)
 for(int k=0;k<nv;k++){float*p=P+k*6,*n=p+3;float t[3];if(fabsf(n[1])<.9f){t[0]=n[2];t[1]=0;t[2]=-n[0];}else{t[0]=1;t[1]=0;t[2]=0;}float l=0,dt=t[0]*n[0]+t[1]*n[1]+t[2]*n[2];for(int a=0;a<3;a++){t[a]-=dt*n[a];}l=sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]);for(int a=0;a<3;a++)t[a]/=l;float b[3]={n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]};
  float rot=((k*2654435761u)>>8&1023)*.00613592f,cr=cosf(rot),sr=sinf(rot);float o[3]={p[0]+n[0]*.012f,p[1]+n[1]*.012f,p[2]+n[2]*.012f};float e[3]={0,0,0};
  for(int i=0;i<NR;i++){float x=D[i][0]*cr-D[i][1]*sr,y=D[i][0]*sr+D[i][1]*cr,z=D[i][2],d[3];for(int a=0;a<3;a++)d[a]=t[a]*x+b[a]*y+n[a]*z;float ht;int h=trace(o,d,40,&ht,0);
   if(h<0){float s=d[1]>0?1.f:.0f;float g=d[1]>0?.85f+.3f*d[1]:.0f;if(s>0){e[0]+=g*.94f;e[1]+=g*1.f;e[2]+=g*1.1f;}else{e[0]+=.20f;e[1]+=.30f;e[2]+=.38f;}}
   else{float*q=T+h*9;float e1[3],e2[3],m[3];for(int a=0;a<3;a++){e1[a]=q[3+a]-q[a];e2[a]=q[6+a]-q[a];}m[0]=e1[1]*e2[2]-e1[2]*e2[1];m[1]=e1[2]*e2[0]-e1[0]*e2[2];m[2]=e1[0]*e2[1]-e1[1]*e2[0];float ml=sqrtf(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])+1e-9f;float sd=(m[0]*d[0]+m[1]*d[1]+m[2]*d[2])>0?-1:1;for(int a=0;a<3;a++)m[a]*=sd/ml;
    float nl=m[0]*sun[0]+m[1]*sun[1]+m[2]*sun[2],L=.22f*(.7f+.3f*m[1]);if(nl>0){float ho[3];for(int a=0;a<3;a++)ho[a]=o[a]+d[a]*ht+m[a]*.01f;float hh;if(trace(ho,sun,60,&hh,1)<0)L+=nl*2.1f;}
    for(int a=0;a<3;a++)e[a]+=A[h*3+a]*L*(a==0?1.05f:a==1?1.f:.9f);}}
  for(int a=0;a<3;a++)O[k*3+a]=e[a]/NR;}
 f=fopen(v[2],"wb");fwrite(O,12,nv,f);fclose(f);return 0;}
