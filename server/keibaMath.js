/* 競馬「JISSEN TURF」の確率とオッズの計算。サーバーと画面の両方で同じものを使う（画面側は組み立てのときに取り込む） */
export const KBM = (() => {
  const TYPES = ['tan', 'fuku', 'waku', 'umaren', 'wide', 'umatan', 'sanfuku', 'santan'];
  const NAME = { tan: '単勝', fuku: '複勝', waku: '枠連', umaren: '馬連', wide: 'ワイド', umatan: '馬単', sanfuku: '3連複', santan: '3連単' };
  const NSEL = { tan: 1, fuku: 1, waku: 2, umaren: 2, wide: 2, umatan: 2, sanfuku: 3, santan: 3 };
  const ORDERED = { umatan: true, santan: true };
  /* 控除率（本物の競馬と同じくらい） */
  const TAKE = { tan: .2, fuku: .2, waku: .225, umaren: .225, wide: .225, umatan: .25, sanfuku: .25, santan: .275 };
  /* お客さん全体（見えない大勢の人）の売上。実際に買った人の分がこれに足される */
  const VPOOL = { tan: 300000, fuku: 300000, waku: 150000, umaren: 400000, wide: 200000, umatan: 300000, sanfuku: 400000, santan: 600000 };

  /* 12 頭立てのときの枠：1〜4 枠は 1 頭、5〜8 枠は 2 頭 */
  function wakuOf(no, n) {
    if (n <= 8) return no;
    const singles = 16 - n;               // 1 頭だけの枠の数
    if (no <= singles) return no;
    return singles + Math.ceil((no - singles) / 2);
  }
  function key(t, sel) {
    const s = sel.map(v => v | 0);
    if (!ORDERED[t]) s.sort((a, b) => a - b);
    return s.join('-');
  }
  function validSel(t, sel, n) {
    if (!Array.isArray(sel) || sel.length !== NSEL[t]) return false;
    const lim = t === 'waku' ? wakuOf(n, n) : n;
    if (!sel.every(v => Number.isInteger(v) && v >= 1 && v <= lim)) return false;
    if (t === 'waku') {
      if (sel[0] === sel[1]) { let c = 0; for (let i = 1; i <= n; i++) if (wakuOf(i, n) === sel[0]) c++; return c >= 2; }
      return true;
    }
    return new Set(sel).size === sel.length;
  }

  /* 勝つ確率 p（馬番 1..n の順）から、各券種の組み合わせごとの確率（ハービルの式） */
  function shares(p) {
    const n = p.length, S = {}; TYPES.forEach(t => S[t] = {});
    const add = (t, k, v) => { S[t][k] = (S[t][k] || 0) + v; };
    for (let i = 0; i < n; i++) {
      add('tan', String(i + 1), p[i]);
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const pij = p[i] * p[j] / Math.max(1e-9, 1 - p[i]);
        add('umatan', (i + 1) + '-' + (j + 1), pij);
        add('umaren', key('umaren', [i + 1, j + 1]), pij);
        const wi = wakuOf(i + 1, n), wj = wakuOf(j + 1, n);
        add('waku', key('waku', [wi, wj]), pij);
        for (let k = 0; k < n; k++) {
          if (k === i || k === j) continue;
          const pijk = pij * p[k] / Math.max(1e-9, 1 - p[i] - p[j]);
          add('santan', (i + 1) + '-' + (j + 1) + '-' + (k + 1), pijk);
          add('sanfuku', key('sanfuku', [i + 1, j + 1, k + 1]), pijk);
          [i, j, k].forEach(h => add('fuku', String(h + 1), pijk));
          add('wide', key('wide', [i + 1, j + 1]), pijk); add('wide', key('wide', [i + 1, k + 1]), pijk); add('wide', key('wide', [j + 1, k + 1]), pijk);
        }
      }
    }
    /* 複勝・ワイドは 1 レースで 3 つ当たるので合計 3 → 1 にそろえる */
    for (const k in S.fuku) S.fuku[k] /= 3;
    for (const k in S.wide) S.wide[k] /= 3;
    return S;
  }

  /* 売上（見えない大勢の分 ＋ 実際に買われた分） */
  function pools(sh, real) {
    const P = {};
    TYPES.forEach(t => {
      const r = (real && real[t]) || {}, tot = Object.values(r).reduce((a, b) => a + b, 0);
      P[t] = { total: VPOOL[t] + tot, on: k => VPOOL[t] * (sh[t][k] || 0) + (r[k] || 0) };
    });
    return P;
  }
  const fl = v => Math.max(1, Math.floor(v * 10 + 1e-9) / 10);   /* 0.1 倍きざみで切り捨て、最低 1.0 倍 */
  /* 1 つだけ当たる券種のオッズ */
  function odds1(P, t, k) { const on = P[t].on(k); return on > 0 ? fl((1 - TAKE[t]) * P[t].total / on) : 0; }
  /* 3 つ当たる券種（複勝・ワイド）：当たった 3 つに配る */
  function odds3(P, t, keys) {
    const ons = keys.map(k => P[t].on(k)), sum = ons.reduce((a, b) => a + b, 0), profit = (1 - TAKE[t]) * P[t].total - sum;
    return ons.map(o => o > 0 ? fl(1 + Math.max(0, profit) / 3 / o) : 0);
  }
  /* 締切前の複勝オッズの幅 */
  function fukuRange(P, n) {
    const out = [];
    for (let i = 1; i <= n; i++) {
      const others = []; for (let j = 1; j <= n; j++) if (j !== i) others.push([j, P.fuku.on(String(j))]);
      others.sort((a, b) => b[1] - a[1]);
      const a = odds3(P, 'fuku', [String(i), String(others[0][0]), String(others[1][0])])[0];
      const b = odds3(P, 'fuku', [String(i), String(others[others.length - 1][0]), String(others[others.length - 2][0])])[0];
      out.push([Math.min(a, b), Math.max(a, b)]);
    }
    return out;
  }
  function wideRange(P, a, b, n) {
    let lo = 1e9, hi = 0;
    for (let c = 1; c <= n; c++) {
      if (c === a || c === b) continue;
      const v = odds3(P, 'wide', [key('wide', [a, b]), key('wide', [a, c]), key('wide', [b, c])])[0];
      lo = Math.min(lo, v); hi = Math.max(hi, v);
    }
    return [lo, hi];
  }
  /* 着順 order（馬番の配列、1 着から）から払戻（100 あたりの倍率） */
  function payouts(P, order, n) {
    const [a, b, c] = order, w = x => wakuOf(x, n), R = {};
    R.tan = [[String(a), odds1(P, 'tan', String(a))]];
    const fk = [String(a), String(b), String(c)], fo = odds3(P, 'fuku', fk); R.fuku = fk.map((k, i) => [k, fo[i]]);
    const wk = key('waku', [w(a), w(b)]); R.waku = [[wk, odds1(P, 'waku', wk)]];
    const ur = key('umaren', [a, b]); R.umaren = [[ur, odds1(P, 'umaren', ur)]];
    const wd = [key('wide', [a, b]), key('wide', [a, c]), key('wide', [b, c])], wo = odds3(P, 'wide', wd); R.wide = wd.map((k, i) => [k, wo[i]]);
    const ut = a + '-' + b; R.umatan = [[ut, odds1(P, 'umatan', ut)]];
    const sf = key('sanfuku', [a, b, c]); R.sanfuku = [[sf, odds1(P, 'sanfuku', sf)]];
    const st = a + '-' + b + '-' + c; R.santan = [[st, odds1(P, 'santan', st)]];
    return R;
  }
  /* 買い目を展開（ボックス・ながし） */
  function expand(t, mode, A, B, C) {
    const n = NSEL[t], out = [], seen = new Set();
    const push = s => { if (new Set(s).size !== s.length && t !== 'waku') return; const k = key(t, s); if (seen.has(k)) return; seen.add(k); out.push(ORDERED[t] ? s.slice() : k.split('-').map(Number)); };
    if (n === 1) { (A || []).forEach(x => push([x])); return out; }
    if (mode === 'box') {
      const L = A || [];
      if (n === 2) { for (const x of L) for (const y of L) if (x !== y || t === 'waku') { if (!ORDERED[t] && x > y) continue; if (x === y && t === 'waku') continue; push([x, y]); } }
      else for (const x of L) for (const y of L) for (const z of L) { if (x === y || y === z || x === z) continue; if (!ORDERED[t] && !(x < y && y < z)) continue; push([x, y, z]); }
      return out;
    }
    if (mode === 'nagashi') {   /* 軸 A（1 頭）から相手 B へ */
      const ax = (A || [])[0]; if (!ax) return out;
      const L = (B || []).filter(x => x !== ax);
      if (n === 2) L.forEach(y => push([ax, y]));
      else for (const y of L) for (const z of L) { if (y === z) continue; if (!ORDERED[t] && y > z) continue; push([ax, y, z]); }
      return out;
    }
    /* フォーメーション（1 着 A・2 着 B・3 着 C。順番のない券種でも同じ形で選べる） */
    if (n === 2) { for (const x of A || []) for (const y of B || []) push([x, y]); }
    else for (const x of A || []) for (const y of B || []) for (const z of C || []) push([x, y, z]);
    return out;
  }
  return { TYPES, NAME, NSEL, ORDERED, TAKE, VPOOL, wakuOf, key, validSel, shares, pools, odds1, odds3, fukuRange, wideRange, payouts, expand };
})();
