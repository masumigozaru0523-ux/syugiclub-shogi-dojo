import trimesh, numpy as np, json, re, sys, subprocess
s = trimesh.load('/mnt/user-data/uploads/7344b11a-yunagi_mall_1.glb', force='scene')
PASS = re.compile(r'leaf|blade|cloth|wire|decal|glow|lamp|neon|sign|^ad$')
X0, X1, Z0, Z1, Y0, Y1 = -42, 42, -22, 22, -0.2, 11.2
H, HY = 0.2, 0.1
nx, nz, ny = int((X1-X0)/H), int((Z1-Z0)/H), int((Y1-Y0)/HY)
occ = np.zeros((nx, ny, nz), np.uint8)
used = {}
for node in s.graph.nodes_geometry:
    T, gname = s.graph[node]
    if node.startswith('far_'): continue
    g = s.geometry[gname]
    mat = getattr(getattr(g.visual, 'material', None), 'name', '') or ''
    if PASS.search(mat): continue
    v = trimesh.transform_points(g.vertices, T); f = g.faces
    tri = v[f]                                   # (n,3,3)
    e1 = tri[:, 1] - tri[:, 0]; e2 = tri[:, 2] - tri[:, 0]
    L = np.maximum(np.linalg.norm(e1, axis=1), np.linalg.norm(e2, axis=1))
    n = np.ceil(L / 0.06).astype(int) + 1
    pts = []
    for k in np.unique(n):
        sel = np.where(n == k)[0]
        a = np.linspace(0, 1, k + 1)
        uu, vv = np.meshgrid(a, a); m = (uu + vv) <= 1.0001; uu = uu[m]; vv = vv[m]
        P = tri[sel, 0][:, None, :] + e1[sel][:, None, :] * uu[None, :, None] + e2[sel][:, None, :] * vv[None, :, None]
        pts.append(P.reshape(-1, 3))
    P = np.concatenate(pts)
    ix = np.floor((P[:, 0] - X0) / H).astype(int); iz = np.floor((P[:, 2] - Z0) / H).astype(int); iy = np.floor((P[:, 1] - 1e-4 - Y0) / HY).astype(int)
    ok = (ix >= 0) & (ix < nx) & (iz >= 0) & (iz < nz) & (iy >= 0) & (iy < ny)
    occ[ix[ok], iy[ok], iz[ok]] = 1
    used[node] = (mat, int(ok.sum()))
print('solid voxels', int(occ.sum()), 'nodes', len(used))
np.save('/tmp/ym/occ.npy', occ)
json.dump({'X0': X0, 'Z0': Z0, 'Y0': Y0, 'H': H, 'HY': HY, 'shape': [nx, ny, nz]}, open('/tmp/ym/occ.json', 'w'))
