// 頂点ごとの「まわりのふさがり具合」を、箱への光線で数える
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static int hitbox(const float*b,float ox,float oy,float oz,float dx,float dy,float dz,float maxd){
  float t0=0,t1=maxd; const float o[3]={ox,oy,oz},d[3]={dx,dy,dz};
  for(int a=0;a<3;a++){ float inv=1.f/(fabsf(d[a])>1e-6f?d[a]:1e-6f); float n=(b[a]-o[a])*inv,f=(b[a+3]-o[a])*inv; if(n>f){float s=n;n=f;f=s;} if(n>t0)t0=n; if(f<t1)t1=f; if(t0>t1) return 0; }
  return 1; }
int main(int c,char**v){ FILE*fi=fopen(v[1],"rb"); int nb,nv; fread(&nb,4,1,fi); fread(&nv,4,1,fi); float*B=malloc(nb*24),*P=malloc(nv*24); fread(B,24,nb,fi); fread(P,24,nv,fi); fclose(fi);
  float*out=malloc(nv*4); const int NR=40; float dirs[40][3]; for(int i=0;i<NR;i++){ float u=(i+.5f)/NR, a=i*2.39996f; float r=sqrtf(u); dirs[i][0]=r*cosf(a); dirs[i][1]=r*sinf(a); dirs[i][2]=sqrtf(1-u); }
  for(int k=0;k<nv;k++){ float*p=P+k*6,*n=p+3; float tx,ty,tz; if(fabsf(n[1])<.9f){tx=n[2];ty=0;tz=-n[0];}else{tx=1;ty=0;tz=0;} float l=sqrtf(tx*tx+ty*ty+tz*tz); tx/=l;ty/=l;tz/=l; float bx=n[1]*tz-n[2]*ty, by=n[2]*tx-n[0]*tz, bz=n[0]*ty-n[1]*tx;
    float ox=p[0]+n[0]*.03f, oy=p[1]+n[1]*.03f, oz=p[2]+n[2]*.03f; float occ=0;
    for(int i=0;i<NR;i++){ float dx=tx*dirs[i][0]+bx*dirs[i][1]+n[0]*dirs[i][2], dy=ty*dirs[i][0]+by*dirs[i][1]+n[1]*dirs[i][2], dz=tz*dirs[i][0]+bz*dirs[i][1]+n[2]*dirs[i][2];
      for(int b=0;b<nb;b++){ const float*q=B+b*6; if(hitbox(q,ox,oy,oz,dx,dy,dz,4.5f)){ occ+=1; break; } } }
    out[k]=1-occ/NR; }
  FILE*fo=fopen(v[2],"wb"); fwrite(out,4,nv,fo); fclose(fo); return 0; }
