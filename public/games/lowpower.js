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
  const low = iOS || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  window.YG_IOS = iOS; window.YG_LOW = !!low;
  const gls = [], acs = []; window.__ygGL = gls; window.__ygAC = acs;
  if (low) {
    const real = window.devicePixelRatio || 1, cap = Math.min(real, 1);
    try { Object.defineProperty(window, 'devicePixelRatio', { get: () => cap, configurable: true }); } catch (e) {}
  }
  function lostUI() {
    if (document.getElementById('ygLost')) return;
    const d = document.createElement('div'); d.id = 'ygLost';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.82);color:#fff;font:700 16px/1.6 "Hiragino Sans","Noto Sans JP",sans-serif;text-align:center;padding:20px';
    d.innerHTML = '<div><div style="font-size:20px;margin-bottom:8px">画面の記憶が足りなくなりました</div><div style="opacity:.8;font-weight:500;margin-bottom:14px">ほかのアプリやタブを閉じると、止まりにくくなります</div><button style="font:inherit;padding:10px 22px;border-radius:12px;border:0;background:#ffc65c;color:#1d1410;cursor:pointer">再読み込み</button></div>';
    d.querySelector('button').onclick = () => location.reload();
    (document.body || document.documentElement).appendChild(d);
  }
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, a) {
    if (typeof t === 'string' && /webgl/.test(t)) {
      if (low) a = Object.assign({}, a || {}, { antialias: false, powerPreference: 'default' });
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
