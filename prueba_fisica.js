// node prueba_fisica.js  → comprueba las fórmulas contra otra vía de cálculo
const F = require('./fisica.js'); let mal = 0;
const ok = (n, v, r, tol = 1e-3) => { const b = Math.abs(v - r) <= tol * Math.max(1, Math.abs(r)); if (!b) mal++; console.log((b ? 'ok   ' : 'MAL  ') + n, v.toPrecision(6), 'ref', r.toPrecision(6)); };
// presa: Laplace, ida y vuelta, contornos y gradiente por diferencias finitas
for (const [b, d, H] of [[12, 3, 4], [12, 6, 4], [12, 1, 6]]) {
  const p = F.presa(b, d, H), e = 1e-3;
  let peor = 0, vuelta = 0;
  for (let u = .2; u < 3.1; u += .3) for (let v = .15; v < 1.6; v += .25) { const q = p.punto(u, v), h = 1e-2;
    const lap = (p.carga(q.x + h, q.prof) + p.carga(q.x - h, q.prof) + p.carga(q.x, q.prof + h) + p.carga(q.x, q.prof - h) - 4 * p.carga(q.x, q.prof)) / h / h;
    if (Math.abs(q.x) > .1 && q.prof > .1) peor = Math.max(peor, Math.abs(lap)); vuelta = Math.max(vuelta, Math.abs(p.carga(q.x, q.prof) - H * u / Math.PI)); }
  ok(`presa ${b},${d},${H} laplaciano máx`, peor, 0, 2e-2); ok('  ida y vuelta', vuelta, 0, 1e-9);
  ok('  carga embalse', p.carga(-b - 5, 0), H); ok('  carga aguas abajo', p.carga(4, 0), 0);
  ok('  gradiente salida', (p.carga(1e-3, e) - p.carga(1e-3, 0)) / e, p.iSalida, 5e-3);
  const lam = (1 + Math.sqrt(1 + (b / d) ** 2)) / 2; ok('  Khosla', p.iSalida, H / d / Math.PI / Math.sqrt(lam), 1e-9);
  console.log('   i=', p.iSalida.toFixed(4), 'FS=', (F.pesos(2.65, .65).ic / p.iSalida).toFixed(3), 'cargas/H base:', [-b, -b / 2, -1e-9].map(x => (p.carga(x, 0) / H).toFixed(4)), 'punta', (p.carga(0, d) / H).toFixed(4));
}
// consolidación contra diferencias finitas
for (const Tv of [.05, .197, .5, .848]) { const N = 200, u = Array(N + 1).fill(1); u[0] = 0; const r = .4, n = Math.round(Tv * N * N / r);
  for (let k = 0; k < n; k++) { const a = u.slice(); for (let i = 1; i < N; i++) u[i] = a[i] + r * (a[i + 1] - 2 * a[i] + a[i - 1]); u[N] = a[N] + 2 * r * (a[N - 1] - a[N]); }
  let s = 0; for (let i = 0; i < N; i++) s += (u[i] + u[i + 1]) / 2 / N; ok(`U Tv=${Tv}`, F.gradoU(Tv), 1 - s, 4e-3); ok('  u centro', F.exceso(1, Tv), u[N], 4e-3); }
for (const doble of [true, false]) for (const t of [.5, 1, 2, 5]) { const r = F.consolidacion({ H: 6, doble, cv: 2, s0: 50, ds: 60, Cc: .35, e0: 1.1, t }); console.log(doble ? 'doble ' : 'simple', t, 'a: Sf', r.Sf.toFixed(4), 'U', r.U.toFixed(4), 'S', r.S.toFixed(4), 'ue(3m)', r.ue(3).toFixed(2), 'ue(6m)', r.ue(6).toFixed(2)); }
for (const h of [0, .5, .9, 1]) { const r = F.columna(1, .3, h, 2.65, .65); console.log('columna h', h, r.sigma.toFixed(3), r.u.toFixed(3), r.efectivo.toFixed(3)); }
for (const a of [[100, 0, 0, 30], [100, 0, 10, 30], [200, 80, 0, 30]]) { const r = F.triaxial(...a, 0); console.log('triaxial', a.join(), 's1f', r.s1f.toFixed(2), 'ang', r.ang, 'sn', r.sn.toFixed(2), 'tau', r.tf.toFixed(2)); ok('  sobre envolvente', r.tf, a[2] + r.sn * Math.tan(a[3] * Math.PI / 180), 1e-9); }
for (const [i, c] of ['CL', 'SM', 'SP'].entries()) { const m = F.muestra(i), b = m.clase === c && Math.abs(m.ret.reduce((x, y) => x + y) - 100) < 1e-9; if (!b) mal++; console.log(b ? 'ok  ' : 'MAL ', 'muestra', m.n, m.clase, m.Cu, m.Cc, 'e', m.e.toFixed(3)); }
for (const [p, LL, LP, c] of [[[95, 80, 50, 35, 20, 4], 0, 0, 'SP'], [[90, 55, 22, 14, 9, 4], 0, 0, 'SW'], [[100, 100, 100, 99, 97, 95], 70, 30, 'CH'], [[100, 100, 100, 99, 97, 90], 60, 40, 'MH'], [[40, 30, 20, 16, 14, 13], 30, 15, 'GC'], [[100, 100, 98, 95, 90, 70], 25, 19, 'CL-ML']]) { const r = F.sucs(p, LL, LP); if (r !== c) mal++; console.log(r === c ? 'ok  ' : 'MAL ', 'SUCS', c, r); }
console.log(mal ? `${mal} FALLOS` : 'TODO CORRECTO'); process.exit(mal ? 1 : 0);
