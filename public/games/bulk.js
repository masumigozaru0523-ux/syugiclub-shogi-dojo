/* 一斉強化の研究（ヨーロッパ・アジア・世界をコントロール共通）
   100,000 コインで、そのゲームにずっと使える。1 回で 3 万まで：街・防衛・技術はお金 30,000（$3兆）ぶん、編成は 3 万人ぶんをまとめて行う。
   オンライン対戦でも使える：操作は「bulk」1 回だけホストへ送り、ホストがその国のぶんをまとめて行う（1 つずつ送ると通信の回数制限にかかるため）。
   研究済みの印は国ごとの C[国].blk。技術を同時にいくつでも研究できる */
window.BULK = (() => {
  const K = 'yugi-ctl-bulk', G = (location.pathname.match(/games\/(\w+)\//) || [])[1] || '', P = 100000, MAX = 30000;
  const rd = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const C = () => { try { return parent !== window && parent.Coins || null; } catch (e) { return null; } };
  const own = () => !!rd()[G];
  function buy() {
    if (own()) return { ok: 1, m: '' }; const c = C(); if (!c) return { ok: 0, m: 'アミューズメントの台からひらくと、コインで研究できます' };
    if (!c.spend(P)) return { ok: 0, m: 'コインが足りません（あと ' + (P - c.get()).toLocaleString() + ' 枚）' };
    const o = rd(); o[G] = 1; try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} return { ok: 1, m: '「一斉強化」の研究が完了しました' };
  }
  /* 安いものから順に、予算いっぱいまでえらぶ */
  function plan(S, M, k, m = S.me) {
    const c = S.C[m], cap = Math.min(MAX, Math.max(0, c.money)); let sum = 0, L = [];
    if (k === 't' || k === 'd') { const max = k === 't' ? 6 : 5, f = k === 't' ? M.tierCost : M.defCost; S.P.map((p, i) => i).filter(i => S.P[i].o === m && S.P[i][k] < max).map(i => [i, f(S, i)]).sort((a, b) => a[1] - b[1]).forEach(q => { if (sum + q[1] <= cap) { sum += q[1]; L.push(q); } }); }
    else if (k === 'r') Object.keys(M.TECH).filter(t => M.tl(S, m, t) < 4 && !c.res.some(r => r.k === t)).map(t => [t, M.techCost(S, m, t)]).sort((a, b) => a[1] - b[1]).forEach(q => { if (sum + q[1] <= cap) { sum += q[1]; L.push(q); } });
    else { const u = M.costOf ? M.costOf(S, m, 'inf') : M.UNIT.inf.cost, n = Math.floor(Math.min(MAX, c.mp, c.money / u * 1000) / 1000), F = S.P.map((p, i) => i).filter(i => S.P[i].o === m && !S.Q.some(q => q.p === i)).sort((a, b) => (b === c.cap) - (a === c.cap) || S.P[b].t - S.P[a].t).slice(0, 10), w = Math.min(n, F.length); for (let i = 0; i < w; i++) { const q = Math.floor(n / w) + (i < n % w ? 1 : 0); L.push([F[i], q * 1000]); sum += q * u; } }
    return { L, sum, n: k === 'u' ? L.reduce((a, q) => a + q[1], 0) : L.length };
  }
  /* 計算の本体（net.js より前に読むので、中で呼ぶのは手元の関数。オンラインでは net.js が M.bulk だけをホストへ送る） */
  const M0 = SIM, F = { research: M0.research, train: M0.train, build: M0.build };
  M0.bulk = (S, m, k) => {
    const c = S.C[m]; if (!c || !['o', 't', 'd', 'r', 'u'].includes(k)) return { ok: 0, m: '' }; c.blk = 1; if (k === 'o') return { ok: 1, m: '' };
    const p = plan(S, M0, k, m); let n = 0; if (!p.L.length) return { ok: 0, m: '今まとめて行えるものがありません' };
    for (const [i, v] of p.L) { const r = k === 'r' ? F.research(S, m, i) : k === 'u' ? F.train(S, m, i, 'inf', v) : F.build(S, m, i, k); if (r.ok) n += k === 'u' ? v : 1; }
    return n ? { ok: 1, m: { t: n + '都市の街ティアを上げました', d: n + '都市の守りを強くしました', r: n + 'つの技術の研究を始めました', u: n.toLocaleString() + '人の編成を始めました' }[k] } : { ok: 0, m: 'まとめて行えませんでした' };
  };
  const mark = (S, M) => { if (own() && !S.C[S.me].blk) M.bulk(S, S.me, 'o'); };
  const run = (S, M, k) => own() ? M.bulk(S, S.me, k) : { ok: 0, m: '先に研究してください' };
  return { own, buy, plan, run, mark, P, MAX, on: () => own() };
})();
