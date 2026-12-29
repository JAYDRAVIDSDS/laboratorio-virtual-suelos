/* Tu primer modelo. Metros, kN, kPa, grados y un metro de espesor.
   buscar(datos) minimiza el método indicado. evaluar(datos, {xc,yc,R})
   conserva el círculo. Ambos devuelven null si no hay solución admisible.
   Por defecto el pie está en (0,0). perfil admite cuatro pares [x,y]. */
(function (raiz) {
  'use strict';
  const GW = 9.81, rad = Math.PI / 180;
  const ejemplo = { H: 5, m: 2, gamma: 19, c: 5, phi: 28, hw: 2, seco: false, N: 40, metodo: 'bishop' };

  function modelo(datos) {
    const p = { ...ejemplo, ...datos };
    let x0 = 0, y0 = 0, izq, der;
    if (p.perfil) {
      const [[a, ya], [b, yb], [c, yc], [d, yd]] = p.perfil;
      if (!(a < b && b < c && c < d && ya === yb && yc === yd && yc > yb &&
          [a,b,c,d,ya,yc].every(Number.isFinite))) throw RangeError('Revisa los cuatro puntos del perfil.');
      x0 = b; y0 = yb; izq = a; der = d;
      p.H = yc - yb; p.m = (c - b) / p.H;
    }
    const { H, m, gamma, c, phi, N, metodo } = p;
    const seco = datos.seco ?? (p.hw == null || p.hw === 0);
    if (![H,m,gamma,c,phi].every(Number.isFinite) || H <= 0 || m <= 0 || gamma <= 0 ||
        c < 0 || phi < 0 || phi >= 90 || !Number.isInteger(N) || N < 2 || N > 2000 ||
        !['bishop','fellenius'].includes(metodo) ||
        (!seco && !(Number.isFinite(p.hw) && p.hw >= 0 && p.hw <= H)))
      throw RangeError('Revisa la geometría, el suelo, el agua y el número de dovelas.');
    const B = m * H, fin = x0 + B, tan = Math.tan(phi * rad);
    izq ??= x0 - 2 * H; der ??= fin + 2 * H;
    const suelo = x => y0 + Math.min(H, Math.max(0, (x - x0) / m));
    const agua = x => y0 + p.hw * Math.min(1, Math.max(0, (x - x0) / B));
    const eps = H * 1e-9;
    const tramos = [[izq,x0,0,y0], [x0,fin,1/m,y0], [fin,der,0,y0+H]];
    // Intersecciones analíticas de cada recta con la semicircunferencia inferior.
    // Los quiebres se cuentan una sola vez. Se exige un arco continuo enterrado.
    function arco(xc,yc,R) {
      if (!(R > 0 && yc > y0) || ![xc,yc,R].every(Number.isFinite)) return null;
      const cortes = [];
      for (const [a,b,k,y] of tramos) {
        const t = yc - y - k * (xc - x0), q = 1 + k*k;
        const disc = q*R*R - t*t;
        if (disc < 0) continue;
        const dx = Math.sqrt(disc) / q, mid = xc + k*t/q;
        for (let i = -1; i <= 1; i += 2) {
          const x = mid + i*dx;
          if (x < a-eps || x > b+eps || suelo(x) > yc+eps) continue;
          if (!cortes.length || x - cortes[cortes.length-1] > eps) cortes.push(x);
        }
      }
      if (cortes.length !== 2) return null;
      const [a,b] = cortes;
      if (b <= x0 || a >= fin || suelo(b) <= suelo(a) || yc < suelo(b)-eps) return null;
      const base = x => yc - Math.sqrt(Math.max(0,R*R-(x-xc)**2));
      for (const x of [x0,fin,(a+b)/2]) {
        if (x > a+eps && x < b-eps && base(x) >= suelo(x)) return null;
      }
      return {xc,yc,R,a,b};
    }

    // Reutilizar memoria durante la búsqueda. α positivo si la base desciende
    // hacia el pie (izquierda). Las dovelas con α negativo frenan el giro.
    const cos = new Float64Array(N), sen = new Float64Array(N), num = new Float64Array(N);
    function resolver(circulo, detalle) {
      const {xc,yc,R,a,b: extremo} = circulo;
      const b = (extremo-a)/N, dovelas = [], iteraciones = [];
      let sumT = 0, sumF = 0;
      for (let i=0; i<N; i++) {
        const x = a + (i+.5)*b;
        sen[i] = (x-xc)/R;
        cos[i] = Math.sqrt(1-sen[i]**2);
        if (!(cos[i] > 0)) return null;
        const y = yc - R*cos[i], h = suelo(x)-y;
        if (!(h > 0)) return null;
        const W = gamma*b*h, u = seco ? 0 : GW*Math.max(0,agua(x)-y);
        const l = b/cos[i], T = W*sen[i];
        const NF = W*cos[i]-u*l, SF = c*l + NF*tan;
        sumF += SF; sumT += T;
        num[i] = c*b + (W-u*b)*tan;
        if (detalle) dovelas.push({x,y,b,h,l,alpha:Math.asin(sen[i])/rad,W,u,T,NF,SF});
      }
      if (!(sumT > 0)) return null;
      const fellenius = sumF/sumT;
      let F = 1;
      for (let j=1; j<=100; j++) {
        let sumB = 0;
        for (let i=0; i<N; i++) {
          const ma = cos[i] + sen[i]*tan/F;
          if (!(ma > .2)) return null;
          sumB += num[i]/ma;
        }
        const sig = sumB/sumT;
        if (!Number.isFinite(sig) || sig < 0 || (sig === 0 && tan > 0)) return null;
        if (detalle) iteraciones.push({paso:j, entrada:F, sumB, salida:sig, cambio:Math.abs(sig-F)});
        // Cerca de cero, exigir también convergencia relativa para no
        // interpretar como equilibrio una sucesión que decae hacia cero.
        if (Math.abs(sig-F) <= 1e-8*Math.min(1,sig) || tan === 0) {
          const bishop = sig, FS = metodo === 'bishop' ? bishop : fellenius;
          if (!(FS >= 0 && Number.isFinite(FS))) return null;
          for (let i=0; i<N; i++) {
            const ma = cos[i] + (tan ? sen[i]*tan/bishop : 0);
            if (!(ma > .2)) return null;
            if (detalle) {
              const d = dovelas[i];
              // Equilibrio vertical con corte movilizado S/F.
              const NB = (d.W-d.u*b-(bishop ? c*b*sen[i]/(cos[i]*bishop) : 0))/ma;
              const SB = c*d.l + NB*tan;
              const [Np,S] = metodo === 'bishop' ? [NB,SB] : [d.NF,d.SF];
              Object.assign(d,{ma,NB,SB,Np,S});
            }
          }
          return {FS,bishop,fellenius,metodo,circulo,dovelas,iteraciones,sumT};
        }
        F = sig;
      }
      return null;
    }
    return {H,m,x0,y0,izq,fin,suelo,arco,resolver};
  }

  function evaluar(datos, {xc,yc,R}) {
    const mod = modelo(datos), arco = mod.arco(xc,yc,R);
    return arco && mod.resolver(arco,true);
  }

  function buscar(datos) {
    const {H,m,x0,y0,izq,fin,suelo,arco,resolver} = modelo(datos);
    let mejor = null, probados = 0, validos = 0;
    const muestras = [];
    // Para cada centro se varía el radio pasando por puntos de salida
    // sobre el terreno. Así la malla incluye siempre el pie exacto.
    function probar(x,y,s) {
      if (s < izq || s >= fin || y <= suelo(s)) return;
      probados++;
      const circ = arco(x,y,Math.hypot(x-s,y-suelo(s)));
      // Evitar arcos que colapsan en un punto al refinar en arenas sin cohesión.
      if (!circ || circ.b-circ.a < H/4 || Math.abs(circ.a-s) > H*1e-7) return;
      const r = resolver(circ,false);
      if (!r) return;
      validos++;
      if (!mejor || r.FS < mejor.FS) {
        mejor = r;
        muestras.push(circ);
      }
    }
    const dx = (m+2)*H/20, dy = (m+4)*H/22;
    for (let i=0; i<=20; i++) {
      const x = x0-1.5*H + i*dx;
      for (let j=1; j<=22; j++) {
        const y = y0+j*dy;
        for (let k=-8; k<=7; k++) probar(x,y,x0+k*(k<0 ? H/4 : m*H/8));
      }
    }
    if (!mejor) return null;
    for (let nivel=1; nivel<=6; nivel++) {
      const {xc,yc,a} = mejor.circulo, f = 3**(-nivel);
      for (let i=-3; i<=3; i++) for (let j=-3; j<=3; j++) {
        const x = xc+i*dx*f, y = yc+j*dy*f;
        for (let k=-3; k<=3; k++) probar(x,y,a+k*Math.max(.25,m/8)*H*f);
        if (Math.abs(a-x0) < H*f) probar(x,y,x0);
      }
    }
    return {...resolver(mejor.circulo,true),probados,validos,muestras};
  }

  const api = { buscar,evaluar,ejemplo:Object.freeze(ejemplo),GW };
  raiz.Talud = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
