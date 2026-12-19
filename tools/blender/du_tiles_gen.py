import numpy as np, cv2
rng = np.random.default_rng(5); N = 512
def pnoise(scale, oct=4, seed=0):
    """周期的なノイズ（FFT でぼかした乱数＝つなぎ目なし）"""
    r = np.random.default_rng(seed); out = np.zeros((N, N), np.float32); amp = 1; tot = 0
    for o in range(oct):
        w = r.standard_normal((N, N)).astype(np.float32); f = np.fft.fft2(w); ky = np.fft.fftfreq(N)[:, None]; kx = np.fft.fftfreq(N)[None, :]
        s = scale / (2 ** o); g = np.exp(-((kx ** 2 + ky ** 2) * (s * s) * 20)); n = np.real(np.fft.ifft2(f * g)); n = (n - n.mean()) / (n.std() + 1e-6)
        out += n * amp; tot += amp; amp *= .5
    return out / tot
def save(name, img):
    img = np.clip(img, 0, 255).astype(np.uint8); cv2.imwrite(f'/home/claude/duel/assets/tile_{name}.webp', img, [cv2.IMWRITE_WEBP_QUALITY, 88]); print(name, img.mean().round())
def to3(g): return np.dstack([g, g, g])
# レンガ：2m を 8 段（1 段 64px）、目地は暗く、レンガごとに明るさを少し変える
b = np.full((N, N), 232, np.float32); bh, bw = 64, 128
for r_ in range(N // bh):
    off = (bw // 2) if r_ % 2 else 0
    for c in range(-1, N // bw + 1):
        x0 = c * bw + off; v = rng.uniform(-14, 10)
        xs = [(x0 + 4) % N, (x0 + bw - 4) % N]
        for x in range(x0 + 4, x0 + bw - 4): b[r_ * bh + 4: r_ * bh + bh - 4, x % N] += v
b[(np.arange(N) % bh < 4), :] = 150
for r_ in range(N // bh):
    off = (bw // 2) if r_ % 2 else 0
    for c in range(-1, N // bw + 1): b[r_ * bh:(r_ + 1) * bh, (c * bw + off) % N:(c * bw + off) % N + 4] = 150
b += pnoise(4, 3, 1) * 9 + pnoise(30, 2, 2) * 6; save('brick', to3(b))
# コンクリート：むら＋小さな穴＋型枠の線
c = 228 + pnoise(60, 4, 3) * 10 + pnoise(3, 2, 4) * 6
holes = rng.random((N, N)) < .0015; c[cv2.dilate(holes.astype(np.uint8), np.ones((3, 3))) > 0] -= 40
c[:, :3] -= 30; c[:3, :] -= 30; save('conc', to3(c))
# しま鋼板（ダイヤの粒）
m = 205 + pnoise(40, 3, 5) * 8
yy, xx = np.mgrid[0:N, 0:N]; cell = 32
u = (xx % cell) - cell / 2; v = (yy % cell) - cell / 2; a1 = np.abs((u + v) * .7) < 3; a2 = np.abs((u - v) * .7) < 3
bump = np.where((((xx // cell) + (yy // cell)) % 2 == 0), a1, a2); m[bump] += 35
sh = np.roll(bump, 2, 0) & ~bump; m[sh] -= 30; save('metalp', to3(m))
# 床タイル（50cm 角：64px）、目地と、タイルごとのむら
t = np.full((N, N), 236, np.float32); ts = 64
for i in range(N // ts):
    for j in range(N // ts): t[i * ts:(i + 1) * ts, j * ts:(j + 1) * ts] += rng.uniform(-8, 6)
t[(yy % ts) < 3] = 175; t[(xx % ts) < 3] = 175; t += pnoise(6, 2, 6) * 4; save('tiles', to3(t))
# アスファルト：細かい粒
a = 200 + pnoise(1.5, 2, 7) * 18 + pnoise(50, 3, 8) * 8; spk = rng.random((N, N)) < .02; a[spk] += 30; save('asph', to3(a))
# 岩：大きな割れ目と面
r = 215 + pnoise(25, 5, 9) * 22; cr = np.abs(pnoise(18, 3, 10)) < .05; r[cr] -= 60; save('rock', to3(r))
# 土：こまかい石と草の切れ端
d = 210 + pnoise(8, 4, 11) * 16; pebble = rng.random((N, N)) < .004; d[cv2.dilate(pebble.astype(np.uint8), np.ones((4, 4))) > 0] += 25; save('dirt', to3(d))
# SF のパネル：大小の四角と、すじ・ボルト
h = np.full((N, N), 222, np.float32) + pnoise(30, 3, 12) * 5
for (x0, y0, w, hh) in [(0, 0, 256, 256), (256, 0, 256, 128), (256, 128, 128, 128), (384, 128, 128, 128), (0, 256, 128, 256), (128, 256, 384, 192), (128, 448, 384, 64)]:
    h[y0:y0 + hh, x0:x0 + w] += rng.uniform(-8, 6)
    cv2.rectangle(h, (x0 + 2, y0 + 2), (x0 + w - 3, y0 + hh - 3), 150, 3); cv2.rectangle(h, (x0 + 6, y0 + 6), (x0 + w - 7, y0 + hh - 7), 245, 1)
    for (bx, by) in [(x0 + 12, y0 + 12), (x0 + w - 13, y0 + 12), (x0 + 12, y0 + hh - 13), (x0 + w - 13, y0 + hh - 13)]: cv2.circle(h, (bx, by), 4, 170, -1); cv2.circle(h, (bx - 1, by - 1), 2, 245, -1)
save('hex', to3(h))
