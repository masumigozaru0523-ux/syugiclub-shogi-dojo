/* ======================================================================
   BGM のかけかえ（タワー・ガチデュエル・ヨーロッパで共通）
   ・<audio> を 2 台だけ使い回す（曲を丸ごとメモリに広げないので iPad でも軽い）
   ・音の大きさは WebAudio で変える（iPhone・iPad は <audio>.volume がきかないため）
   ・自動再生が止められていたら、次に画面にさわった時に鳴らす
   ====================================================================== */
(function () {
  if (window.YGDeck) return;
  const SIL = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
  window.YGDeck = function (o) {           // o.ctx() → AudioContext、o.out() → つなぐ先
    const D = [], pos = {}; let cur = -1, want = null, opt = {}, blocked = false, seq = 0;
    function build() {
      const c = o.ctx(); if (!c || D.length) return !!D.length;
      for (let i = 0; i < 2; i++) { const el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); const g = c.createGain(); g.gain.value = 0; c.createMediaElementSource(el).connect(g).connect(o.out()); const d = { el, g, url: null, un: false, t: 0 }; D.push(d);
        el.addEventListener('ended', () => { if (d.url && d.url === want) { if (d.o.once) { want = null; o.end && o.end(d.url); } else { try { el.currentTime = d.o.skip || 0; el.play().catch(() => {}); } catch (e) {} } } });
        el.addEventListener('error', () => { if (d.url && d.url === want) { want = null; o.bad && o.bad(d.url); } }); }
      return true;
    }
    function ramp(d, v, sec) { const c = o.ctx(), n = c.currentTime, g = d.g.gain; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(v, n + sec); }
    function stop(d, sec) { if (!d || !d.url) return; const u = d.url, id = ++d.t; ramp(d, 0, sec); setTimeout(() => { if (d.t !== id) return; try { pos[u] = d.el.currentTime; d.el.pause(); } catch (e) {} d.url = null; }, sec * 1000 + 60); }
    const A = {
      get now() { return want; }, get el() { return cur >= 0 ? D[cur].el : null; }, get blocked() { return blocked; },
      play(url, q) {
        q = q || {}; if (url === want && !blocked) { if (url && cur >= 0 && q.vol != null && q.vol !== opt.vol) { opt = Object.assign({}, opt, q); D[cur].o = opt; ramp(D[cur], q.vol, .6); } return; }
        want = url; opt = q; const f = q.fade == null ? 1.2 : q.fade, me = ++seq;
        if (!url) { blocked = false; if (cur >= 0) stop(D[cur], f); cur = -1; return; }
        if (!build()) { blocked = true; return; }
        const old = cur >= 0 ? D[cur] : null; if (old && old.url === url) { old.t++; }          // 同じ曲へもどる
        else { stop(old, f); cur = cur === 0 ? 1 : 0; const d = D[cur]; d.t++; d.g.gain.cancelScheduledValues(0); d.g.gain.value = 0; d.url = url; d.el.src = url; d.el.loop = !q.once && !q.skip; const at = q.keep && pos[url] ? pos[url] : q.skip || 0; if (at) d.el.addEventListener('loadedmetadata', () => { if (d.url === url) try { d.el.currentTime = at % (d.el.duration || 1e9); } catch (e) {} }, { once: true }); }
        const d = D[cur]; d.o = q; blocked = false; const p = d.el.play(); ramp(d, q.vol == null ? 1 : q.vol, old ? f : Math.min(f, .8));
        if (p && p.catch) p.catch(e => { if (me === seq && e && e.name === 'NotAllowedError') blocked = true; });
      },
      /* 画面にさわった時に呼ぶ：2 台とも「さわって鳴らした」ことにしておくと、あとは自動で曲を変えられる */
      unlock() { if (!build()) return; D.forEach(d => { if (d.un) return; d.un = true; if (!d.url) { d.el.src = SIL; const p = d.el.play(); p && p.catch && p.catch(() => { d.un = false; }); } }); if (blocked && want) { const u = want, q = opt; if (cur >= 0 && D[cur].url === u) { blocked = false; const me = seq; D[cur].el.play().then(() => ramp(D[cur], q.vol == null ? 1 : q.vol, .8)).catch(() => { if (me === seq) blocked = true; }); } else { want = null; A.play(u, q); } } },
      hush(h) { const d = cur >= 0 ? D[cur] : null; if (!d || !d.url) return; if (h) d.el.pause(); else if (!blocked) d.el.play().catch(() => { blocked = true; }); }
    };
    addEventListener('pointerdown', () => { if (want || o.eager) A.unlock(); }, true); addEventListener('keydown', () => { if (want || o.eager) A.unlock(); }, true);
    document.addEventListener('visibilitychange', () => A.hush(document.hidden));
    return A;
  };
})();
