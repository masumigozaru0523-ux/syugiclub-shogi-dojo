/* ======================================================================
   iPad・iPhone など記憶（メモリ）の少ない端末で、重くて止まったり落ちたりしないようにする
   ・3D の描く細かさを 1 倍までに（見た目の文字や枠はくっきりのまま）
   ・3D の「ふちのギザギザ消し」（記憶をたくさん使う）を切る
   ・3D 画面が記憶不足で止まったら、真っ黒のまま固まらずに「再読み込み」を出す
   ・ゲームを閉じたら、そのゲームの 3D と音をすぐに片付ける（タワー側）
   ====================================================================== */
(function () {
  if (window.YG_LOWP) return; window.YG_LOWP = 1;
  const ua = navigator.userAgent || '';
  const iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  /* 動かす版：lite = iPad版（軽量）、full = PC版（フル）。えらんでいなければ端末を見て決める */
  let mode = ''; try { mode = localStorage.getItem('yugi-mode') || ''; } catch (e) {}
  const auto = iOS || (navigator.deviceMemory && navigator.deviceMemory <= 4), hq = mode === 'hq', low = hq || mode === 'lite' || (mode !== 'full' && auto); window.YG_AUTOLOW = !!auto; window.YG_MODE = hq ? 'hq' : low ? 'lite' : 'full'; window.YG_HQ = hq;
  window.YGSetMode = m => { try { localStorage.setItem('yugi-mode', m); localStorage.setItem('shogi-dojo-q-low1', '1'); localStorage.setItem('shogi-dojo-q-v2', m === 'lite' ? '0' : m === 'hq' ? '1' : '2'); localStorage.removeItem('yugi-hq-l'); } catch (e) {} };
  window.YG_IOS = iOS; window.YG_LOW = !!low;
  const gls = [], acs = []; window.__ygGL = gls; window.__ygAC = acs;
  if (low) {
    const real = window.devicePixelRatio || 1; let cap = Math.min(real, 1);
    /* iPad版（高画質）：部屋を 1 つだけ持つ・裏を止めるなどの「落ちない工夫」はそのままで、描く細かさを 1.5 倍、ふちのギザギザ消しと影を入れる。
       重い・落ちた時は 1.5 → 1.25 → 1 倍と、1 段ずつ自動で下げる（yugi-hq-l） */
    if (hq) {
      const CAPS = [1.5, 1.25, 1], set = l => { cap = Math.min(real, CAPS[l]); window.YG_HQL = l; }; let l = 0, top = true; try { l = Math.max(0, Math.min(2, +localStorage.getItem('yugi-hq-l') || 0)); top = window.top === window; } catch (e) {}
      window.YGHqDown = () => { const n = Math.min(2, (window.YG_HQL || 0) + 1); try { localStorage.setItem('yugi-hq-l', n); } catch (e) {} return n; };
      /* 記憶不足でページごと落ちた時は「閉じた」合図が残らない。次に開いた時に気づいて 1 段下げる */
      if (top) {
        const K = 'yugi-run', mark = on => { try { on ? localStorage.setItem(K, '1') : localStorage.removeItem(K); } catch (e) {} };
        let was = null; try { was = localStorage.getItem(K); } catch (e) {} set(l);
        if (was && l < 2) { l = window.YGHqDown(); const say = () => { const d = document.createElement('div'); d.id = 'ygHqMsg'; d.style.cssText = 'position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:2147483000;background:#14231fee;color:#fff;border:1px solid #e9b93c;border-radius:12px;padding:10px 18px;font:700 14px/1.6 "Hiragino Sans","Noto Sans JP",sans-serif;width:max-content;max-width:88vw;pointer-events:none'; d.textContent = '前回とちゅうで止まったようなので、画質を 1 段下げました（「メニュー」で選び直すと元に戻ります）'; document.body.appendChild(d); setTimeout(() => d.remove(), 9000); }; document.body ? say() : addEventListener('DOMContentLoaded', say); }
        if (!document.hidden) mark(1); addEventListener('pagehide', () => mark(0)); addEventListener('pageshow', () => mark(1)); document.addEventListener('visibilitychange', () => mark(!document.hidden));
      }
      set(l); window.__ygCap = set;
    }
    try { Object.defineProperty(window, 'devicePixelRatio', { get: () => cap, configurable: true }); } catch (e) {}
  }
  /* iPad版：裏のむだな動きをおさえる
     ・タワーは 1 秒 30 コマ、ゲームは 60 コマまで（120Hz の iPad で 2 倍働かないように）
     ・ゲームで画面がかくれている間、後ろのタワーはほぼ止める。1 分さわらない時も、ゆっくりにする
     ・ほかのアプリに切りかえている間は、音の計算も止める ・すりガラスのぼかしを使わない */
  if (low) {
    const raf = window.requestAnimationFrame.bind(window); let top0 = true; try { top0 = window.top === window; } catch (e) { top0 = false; }
    let Q = [], id = 0, armed = false, last = 0, cov = false, covT = 0, act = performance.now(), dead = null, fT = 0, fN = 0, fS = 0;
    const covered = () => { const F = document.getElementsByTagName('iframe'); for (let i = 0; i < F.length; i++) { const r = F[i].getBoundingClientRect(); if (r.width * r.height > innerWidth * innerHeight * .7 && F[i].offsetParent !== null || (r.width * r.height > innerWidth * innerHeight * .7 && getComputedStyle(F[i]).visibility !== 'hidden')) return true; } return false; };
    const pump = now => {
      if (top0 && now - covT > 500) { covT = now; cov = covered(); } const gap = cov ? 400 : top0 && now - act > 60000 ? 66 : top0 ? 33.3 : 16.6; if (now - last < gap - 4) { raf(pump); return; }
      /* 高画質版のゲーム：カクカクが 4 秒ほど続いたら、描く細かさを 1 段下げる（そのゲームの間だけ） */
      if (hq && !top0 && last && !document.hidden && now > 9000) { const dt = now - last; fT += Math.min(dt, 700); fN++; if (fT > 2000) { fS = fN * 1000 / fT < 27 ? fS + 1 : 0; fT = fN = 0; if (fS >= 2 && window.YG_HQL < 2) { fS = 0; __ygCap(window.YG_HQL + 1); dispatchEvent(new Event('resize')); } } }
      armed = false; last = now; const q = Q; Q = []; dead = new Set(); for (const [k, f] of q) if (!dead.has(k)) try { f(now); } catch (e) { setTimeout(() => { throw e; }); } dead = null; if (Q.length && !armed) { armed = true; raf(pump); }
    };
    window.requestAnimationFrame = f => { Q.push([++id, f]); if (!armed) { armed = true; raf(pump); } return id; }; window.cancelAnimationFrame = k => { if (dead) dead.add(k); Q = Q.filter(q => q[0] !== k); };
    for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(t, () => { act = performance.now(); }, { passive: true, capture: true });
    const media = new Set(), pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { media.add(this); return pl.apply(this, arguments); }; let held = [], hac = [];
    document.addEventListener('visibilitychange', () => { if (document.hidden) { held = [...media].filter(m => !m.paused && !m.ended); held.forEach(m => m.pause()); hac = acs.filter(c => c.state === 'running'); hac.forEach(c => { try { c.suspend(); } catch (e) {} }); for (const m of media) if (m.ended) media.delete(m); } else { held.forEach(m => { const p = pl.call(m); p && p.catch && p.catch(() => {}); }); hac.forEach(c => { try { c.state !== 'closed' && c.resume(); } catch (e) {} }); held = []; hac = []; } });
    const st = document.createElement('style'); st.textContent = '*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}'; (document.head || document.documentElement).appendChild(st); window.__ygPump = () => ({ cov, last, n: Q.length });
  }
  function lostUI() {
    if (document.getElementById('ygLost')) return;
    const d = document.createElement('div'); d.id = 'ygLost';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.82);color:#fff;font:700 16px/1.6 "Hiragino Sans","Noto Sans JP",sans-serif;text-align:center;padding:20px';
    d.innerHTML = '<div><div style="font-size:20px;margin-bottom:8px">画面の記憶が足りなくなりました</div><div style="opacity:.8;font-weight:500;margin-bottom:14px">ほかのアプリやタブを閉じると、止まりにくくなります</div><button style="font:inherit;padding:10px 22px;border-radius:12px;border:0;background:#ffc65c;color:#1d1410;cursor:pointer">再読み込み</button>' + (low ? '' : '<button data-lite style="font:inherit;padding:10px 22px;border-radius:12px;border:1px solid #ffc65c;background:none;color:#ffc65c;cursor:pointer;margin-left:8px">iPad版（軽量）にする</button>') + '</div>';
    d.querySelector('button').onclick = () => { if (hq) { YGHqDown(); try { return window.top.location.reload(); } catch (e) {} } location.reload(); }; { const b = d.querySelector('[data-lite]'); if (b) b.onclick = () => { YGSetMode('lite'); try { window.top.location.reload(); } catch (e) { location.reload(); } }; }
    (document.body || document.documentElement).appendChild(d);
  }
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, a) {
    if (typeof t === 'string' && /webgl/.test(t)) {
      if (low && !hq) a = Object.assign({}, a || {}, { antialias: false, powerPreference: 'default' });
      const g = gc.call(this, t, a);
      if (g && !this.__ygW) { this.__ygW = 1; gls.push(g); this.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!window.__ygClosing) setTimeout(() => { if (this.isConnected) lostUI(); }, 300); }); }
      return g;
    }
    return gc.call(this, t, a);
  };
  for (const k of ['AudioContext', 'webkitAudioContext']) {
    const A = window[k]; if (!A || A.__yg) continue;
    const W = function (o) { const c = o ? new A(o) : new A(); acs.push(c); return c; };
    W.prototype = A.prototype; W.__yg = 1; try { Object.setPrototypeOf(W, A); } catch (e) {} window[k] = W;
  }
  /* 閉じたゲーム（iframe）の 3D と音を片付ける */
  function freeFrame(fr) {
    try {
      const w = fr.contentWindow; if (!w || fr.__ygFreed) return; fr.__ygFreed = 1; w.__ygClosing = 1;
      (w.__ygGL || []).forEach(g => { try { const x = g.getExtension('WEBGL_lose_context'); x && x.loseContext(); } catch (e) {} });
      (w.__ygAC || []).forEach(c => { try { c.state !== 'closed' && c.close(); } catch (e) {} });
    } catch (e) {}
  }
  window.YGFreeFrame = freeFrame;
  try {
    const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src');
    if (d && d.set) Object.defineProperty(HTMLIFrameElement.prototype, 'src', { configurable: true, enumerable: d.enumerable, get() { return d.get.call(this); }, set(v) { if (v === 'about:blank') freeFrame(this); else this.__ygFreed = 0; d.set.call(this, v); } });
    const rm = Element.prototype.remove;
    Element.prototype.remove = function () { try { if (this.tagName === 'IFRAME') freeFrame(this); else if (this.firstElementChild && this.getElementsByTagName) { const f = this.getElementsByTagName('iframe'); for (let i = 0; i < f.length; i++) freeFrame(f[i]); } } catch (e) {} return rm.call(this); };
  } catch (e) {}
})();
