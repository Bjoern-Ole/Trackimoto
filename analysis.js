'use strict';
/* Statistik & Zusammenhangs-Analyse – läuft komplett lokal. */
const Stats = (() => {
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const variance = (a, m) => a.length < 2 ? 0 : a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1);

  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (const ci of c) ser += ci / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function betacf(a, b, x) {
    const MAXIT = 300, EPS = 3e-12, FPMIN = 1e-300;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d; let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  // zweiseitiger p-Wert der t-Verteilung
  const tTestP = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);

  // Welch-Test: Gruppe A (Faktor vorhanden) vs. B (nicht vorhanden)
  function compare(A, B, minN = 3) {
    if (A.length < minN || B.length < minN) return null;
    const ma = mean(A), mb = mean(B), va = variance(A, ma), vb = variance(B, mb);
    const sa = va / A.length, sb = vb / B.length, se = Math.sqrt(sa + sb), diff = ma - mb;
    let p;
    if (se < 1e-9) p = Math.abs(diff) < 1e-9 ? 1 : 0.001;
    else {
      const t = diff / se;
      const df = (sa + sb) ** 2 / ((sa * sa) / Math.max(1, A.length - 1) + (sb * sb) / Math.max(1, B.length - 1));
      p = tTestP(Math.abs(t), Math.max(1, df));
    }
    const sd = Math.sqrt((va + vb) / 2) || 1;
    return { ma, mb, na: A.length, nb: B.length, diff, p, d: diff / sd };
  }
  function pearson(x, y) {
    const n = x.length; if (n < 5) return null;
    const mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
    if (sxx === 0 || syy === 0) return null;
    const r = sxy / Math.sqrt(sxx * syy);
    const t = r * Math.sqrt((n - 2) / Math.max(1e-12, 1 - r * r));
    return { r, n, p: tTestP(Math.abs(t), n - 2) };
  }
  function quantile(arr, q) {
    const a = [...arr].sort((x, y) => x - y);
    const pos = (a.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return a[lo] + (a[hi] - a[lo]) * (pos - lo);
  }
  return { mean, compare, pearson, quantile };
})();

/* Allgemeine Zusammenhangs-Analyse.
   days: [{k, e, y}]  (y = Zielwert, z. B. Befinden, oder null)
   factors: [{id, kind, pres(i) -> true/false/null, has(i)?, maxLag}]
   goodHigh: true, wenn hohe Werte gut sind (Befinden) */
const Analysis = (() => {
  function lagProfile(days, pres, maxLag) {
    const out = [];
    for (let L = 0; L <= maxLag; L++) {
      const A = [], B = [];
      for (let i = 0; i + L < days.length; i++) {
        const p = pres(i); if (p == null) continue;
        const y = days[i + L].y; if (y == null) continue;
        (p ? A : B).push(y);
      }
      out.push(Stats.compare(A, B));
    }
    return out;
  }
  function bestLag(prof) {
    let best = null;
    prof.forEach((r, L) => {
      if (!r) return;
      if (!best || r.p < best.r.p - 1e-9 || (Math.abs(r.p - best.r.p) < 1e-9 && Math.abs(r.diff) > Math.abs(best.r.diff))) best = { r, lag: L };
    });
    return best;
  }
  function sinceProfile(days, has, worse) {
    const since = []; let last = null;
    for (let i = 0; i < days.length; i++) { if (has(i)) last = i; since.push(last == null ? null : i - last); }
    const buckets = Array.from({ length: 8 }, () => []);
    days.forEach((d, i) => { if (d.y != null && since[i] != null) buckets[Math.min(7, since[i])].push(d.y); });
    let best = null;
    for (let N = 2; N <= 7; N++) {
      const A = [], B = [];
      days.forEach((d, i) => { if (d.y == null || since[i] == null) return; (since[i] >= N ? A : B).push(d.y); });
      const r = Stats.compare(A, B);
      if (r && worse(r.diff) && (!best || r.p < best.r.p)) best = { N, r };
    }
    return { best, buckets: buckets.map(b => ({ n: b.length, m: b.length ? Stats.mean(b) : null })) };
  }
  function strength(r, range) {
    if (!r) return null;
    const ad = Math.abs(r.diff) / range * 10;   // auf 0–10-Skala normiert
    if (r.p < 0.01 && ad >= 1) return { label: 'starker Zusammenhang', cls: 's3', rank: 3 };
    if (r.p < 0.05 && ad >= 0.5) return { label: 'deutlicher Zusammenhang', cls: 's2', rank: 2 };
    if (r.p < 0.2 && ad >= 0.5) return { label: 'erster Hinweis', cls: 's1', rank: 1 };
    return null;
  }
  function run(days, factors, opts) {
    const { goodHigh, range } = opts;
    const worse = d => goodHigh ? d < 0 : d > 0;
    const out = [];
    for (const f of factors) {
      let count = 0;
      for (let i = 0; i < days.length; i++) if (f.pres(i) === true) count++;
      if (count < 3) continue;
      const prof = lagProfile(days, f.pres, f.maxLag);
      const b = bestLag(prof);
      if (b) out.push({ ...f, type: 'lag', lag: b.lag, r: b.r, prof, count });
      if (f.has) {
        const sp = sinceProfile(days, f.has, worse);
        if (sp.best) out.push({ ...f, id: 'since-' + f.id, type: 'since', N: sp.best.N, r: sp.best.r, buckets: sp.buckets, count });
      }
    }
    out.forEach(f => { f.strength = strength(f.r, range); f.worse = worse(f.r.diff); });
    out.sort((a, b) => a.r.p - b.r.p || Math.abs(b.r.diff) - Math.abs(a.r.diff));
    return out;
  }
  return { run, lagProfile };
})();
