#include <stdio.h>
#include <stdlib.h>
int main(int c, char **v) {
  int nx = atoi(v[2]), ny = atoi(v[3]), nz = atoi(v[4]);
  long N = (long)nx * ny * nz; unsigned char *o = malloc(N); FILE *f = fopen(v[1], "rb"); fseek(f, 128, SEEK_SET); fread(o, 1, N, f); fclose(f);
  #define I(x,y,z) (((long)(x) * ny + (y)) * nz + (z))
  unsigned char *u = calloc(N, 1); long nb = 0;
  for (int x = 0; x < nx; x++) for (int y = 0; y < ny; y++) for (int z = 0; z < nz; z++) {
    if (!o[I(x,y,z)] || u[I(x,y,z)]) continue;
    int z1 = z; while (z1 + 1 < nz && o[I(x,y,z1+1)] && !u[I(x,y,z1+1)]) z1++;
    int x1 = x; for (;;) { if (x1 + 1 >= nx) break; int ok = 1; for (int k = z; k <= z1; k++) if (!o[I(x1+1,y,k)] || u[I(x1+1,y,k)]) { ok = 0; break; } if (!ok) break; x1++; }
    int y1 = y; for (;;) { if (y1 + 1 >= ny) break; int ok = 1; for (int i = x; i <= x1 && ok; i++) for (int k = z; k <= z1; k++) if (!o[I(i,y1+1,k)] || u[I(i,y1+1,k)]) { ok = 0; break; } if (!ok) break; y1++; }
    for (int i = x; i <= x1; i++) for (int j = y; j <= y1; j++) for (int k = z; k <= z1; k++) u[I(i,j,k)] = 1;
    printf("%d %d %d %d %d %d\n", x, y, z, x1 + 1, y1 + 1, z1 + 1); nb++;
  }
  fprintf(stderr, "boxes %ld\n", nb); return 0;
}
