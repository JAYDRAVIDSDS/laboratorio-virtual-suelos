/* Cálculos del simulador «Salva la presa». Sin dibujo: se pueden probar solos en Node.
   Unidades: m, kPa, kN/m³, años. */
(function (raiz) {
  const GW = 9.81;
  // ---- complejos mínimos [re, im]
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const raizC = a => { const r = Math.hypot(a[0], a[1]), s = Math.sqrt((r + Math.abs(a[0])) / 2);
    if (r === 0) return [0, 0];
    return a[0] >= 0 ? [s, a[1] / (2 * s)] : [Math.abs(a[1]) / (2 * s), a[1] < 0 ? -s : s]; };
  const pesos = (Gs, e) => ({ sat: (Gs + e) * GW / (1 + e), sum: (Gs - 1) * GW / (1 + e), ic: (Gs - 1) / (1 + e) });

  /* 1. PRESA: base impermeable de largo b (de x=-b a x=0), tablestaca de profundidad d en x=0,
     suelo homogéneo, isótropo y muy profundo. Solución exacta por transformación conforme (Khosla). */
  function presa(b, d, H) {
    const L = Math.hypot(b, d), a = (d + L) / 2, c = (d - L) / 2;
    // punto del suelo (x, prof) para u en [0,π] (u=π: embalse, u=0: aguas abajo) y v>=0
    const punto = (u, v) => {
      const w = [c + a * Math.cos(u) * Math.cosh(v), a * Math.sin(u) * Math.sinh(v)];
      let z = raizC([w[0] * w[0] - w[1] * w[1] - d * d, 2 * w[0] * w[1]]);
      if (z[1] < 0 || (Math.abs(z[1]) < 1e-12 && z[0] * w[0] < 0)) z = [-z[0], -z[1]];
      return { x: z[0], prof: Math.max(0, z[1]) };
    };
    // carga hidráulica respecto al nivel de aguas abajo
    const carga = (x, prof) => {
      const q = raizC([x * x - prof * prof + d * d, 2 * x * prof]);
      let w = q; if (w[1] < 0 || (Math.abs(w[1]) < 1e-12 && w[0] * x < 0)) w = [-w[0], -w[1]];
      const p = (w[0] - c) / a, s = w[1] / a;
      const A = Math.hypot(p + 1, s), B = Math.hypot(p - 1, s);
      return H * Math.acos(Math.max(-1, Math.min(1, (A - B) / 2))) / Math.PI;
    };
    return { a, c, punto, carga, iSalida: H / (Math.PI * Math.sqrt(a * d)) };
  }

  /* 2. COLUMNA con flujo ascendente. L arena, hw agua encima, h diferencia de carga total. */
  function columna(L, hw, h, Gs, e, z) {
    const p = pesos(Gs, e), i = h / L, zz = z === undefined ? L : z;
    const sigma = GW * hw + p.sat * zz, u = GW * (hw + zz + i * zz);
    return { i, ic: p.ic, FS: i > 0 ? p.ic / i : Infinity, sigma, u, efectivo: sigma - u, hCritica: p.ic * L };
  }

  /* 3. CONSOLIDACIÓN de Terzaghi, exceso inicial uniforme. */
  const M = m => Math.PI * (2 * m + 1) / 2;
  function gradoU(Tv) { if (Tv <= 0) return 0; let s = 0;
    for (let m = 0; m < 400; m++) { const t = 2 / (M(m) ** 2) * Math.exp(-(M(m) ** 2) * Tv); s += t; if (t < 1e-12) break; } return 1 - s; }
  function exceso(Z, Tv) { if (Tv <= 0) return Z <= 0 ? 0 : 1; let s = 0;       // Z = z/Hdr desde el borde drenante
    for (let m = 0; m < 400; m++) { const f = Math.exp(-(M(m) ** 2) * Tv); s += 2 / M(m) * Math.sin(M(m) * Z) * f; if (f < 1e-12) break; }
    return Math.max(0, Math.min(1, s)); }
  function consolidacion({ H, doble, cv, s0, ds, Cc, e0, t }) {
    const Hdr = doble ? H / 2 : H, Tv = cv * t / (Hdr * Hdr), U = gradoU(Tv);
    const Sf = Cc * H / (1 + e0) * Math.log10((s0 + ds) / s0);
    return { Hdr, Tv, U, Sf, S: Sf * U, t90: 0.848 * Hdr * Hdr / cv,
      ue: z => ds * exceso(doble ? Math.min(z, H - z) / Hdr : z / Hdr, Tv) }; // z desde el techo; simple: drena arriba
  }

  /* 4. MOHR-COULOMB en compresión triaxial. s3 total, u, q = desviador. */
  function triaxial(s3, u, c, phi, q) {
    const f = phi * Math.PI / 180, K = Math.tan(Math.PI / 4 + f / 2) ** 2, s3e = s3 - u;
    const s1f = s3e * K + 2 * c * Math.sqrt(K), qf = s1f - s3e, ang = 45 + phi / 2, r = qf / 2;
    return { s3e, s1e: s3e + q, qf, s1f, ang, falla: q >= qf - 1e-9, uso: q / qf,
      sn: (s1f + s3e) / 2 - r * Math.sin(f), tf: r * Math.cos(f) };
  }
  /* 5. MUESTRAS DE EJEMPLO (no son datos del sitio). Pasa % en tamices 4, 10, 40, 60, 100 y 200. */
  const TAM = [4.75, 2, .425, .25, .15, .075];
  const MUESTRAS = [{ n: 'A', de: 'cuerpo del dique', pasa: [100, 100, 98, 95, 90, 82], LL: 42, LP: 21, w: 24, Gs: 2.7 }, { n: 'B', de: 'base del dique', pasa: [100, 98, 85, 60, 36, 22], LL: 0, LP: 0, w: 22, Gs: 2.66 }, { n: 'C', de: 'boca de la filtración', pasa: [100, 99, 88, 52, 14, 3], LL: 0, LP: 0, w: 24.5, Gs: 2.65 }];
  function diametro(p, pct) { for (let k = 0; k < 5; k++) if (p[k] >= pct && p[k + 1] < pct) return TAM[k + 1] * (TAM[k] / TAM[k + 1]) ** ((pct - p[k + 1]) / (p[k] - p[k + 1])); return null; }
  function sucs(p, LL, LP) { const finos = p[5], IP = LL - LP, A = .73 * (LL - 20), arcilla = IP > 7 && IP >= A, limo = IP < 4 || IP < A;
    if (finos >= 50) return LL >= 50 ? (IP >= A ? 'CH' : 'MH') : arcilla ? 'CL' : limo ? 'ML' : 'CL-ML';
    const g = 100 - p[0] > (100 - finos) / 2 ? 'G' : 'S', fin = arcilla ? 'C' : limo ? 'M' : 'C-' + g + 'M'; if (finos > 12) return g + fin;
    const d1 = diametro(p, 10), d3 = diametro(p, 30), d6 = diametro(p, 60), Cu = d6 / d1, Cc = d3 * d3 / d1 / d6, w = Cu >= (g === 'G' ? 4 : 6) && Cc >= 1 && Cc <= 3 ? 'W' : 'P'; return finos < 5 ? g + w : g + w + '-' + g + fin; }
  function muestra(i) { const m = MUESTRAS[i], p = m.pasa, d10 = diametro(p, 10), d30 = diametro(p, 30), d60 = diametro(p, 60);
    return Object.assign({}, m, { ret: [100 - p[0], p[0] - p[1], p[1] - p[2], p[2] - p[3], p[3] - p[4], p[4] - p[5], p[5]], IP: m.LL - m.LP, d10, d30, d60, Cu: d10 && d60 / d10, Cc: d10 && d30 * d30 / d10 / d60, clase: sucs(p, m.LL, m.LP), e: m.w / 100 * m.Gs }); }
  const api = { TAM, muestra, sucs, GW, pesos, presa, columna, gradoU, exceso, consolidacion, triaxial };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Fisica = api;
})(typeof window !== 'undefined' ? window : globalThis);
