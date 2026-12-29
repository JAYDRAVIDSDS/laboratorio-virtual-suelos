'use strict';
// Ejecutar con node prueba_talud.js
const Talud = require('./talud.js');
const inicio = Date.now();
let fallos = 0;
function prueba(nombre, fn) {
  try {
    const [ok, detalle] = fn();
    if (!ok) fallos++;
    console.log(ok ? 'OK' : 'FALLO', nombre, detalle);
  } catch (error) {
    fallos++;
    console.error('FALLO', nombre, error.message);
  }
}
const relativo = (v, ref) => Math.abs(v-ref)/Math.abs(ref);
const f = x => x.toFixed(7);

prueba('ACADS 1(a), Bishop, 80 dovelas', () => {
  const r = Talud.buscar({perfil:[[20,25],[30,25],[50,35],[70,35]],
    gamma:20,c:3,phi:19.6,seco:true,N:80,metodo:'bishop'});
  const ref = .987; // Referencia de Rocscience indicada para ACADS 1(a).
  const dif = relativo(r.bishop,ref);
  return [dif <= .02, f(r.bishop)+' frente a '+ref+' (diferencia '+(100*dif).toFixed(4)+' %)'];
});

prueba('φ′ = 0, momento independiente del peso', () => {
  // El arco desde el pie hasta la corona tiene centro (0,R).
  // h(x)=x/2-R+√(R²-x²). Integrar γ·x·h(x) entre 0 y 10.
  const R = 12.5, X = 10, c = 12, gamma = 19;
  const L = R*Math.asin(X/R);
  const momento = gamma*(X**3/6-R*X*X/2+(R**3-(R*R-X*X)**1.5)/3);
  const manual = c*L*R/momento;
  const r = Talud.evaluar({H:5,m:2,c,gamma,phi:0,seco:true,N:400},{xc:0,yc:R,R});
  return [[r.bishop,r.fellenius].every(v => relativo(v,manual) < .0001),
    'manual '+f(manual)+', Bishop '+f(r.bishop)+', Fellenius '+f(r.fellenius)];
});

for (const metodo of ['bishop','fellenius']) {
  const fs = cambios => Talud.buscar({ ...Talud.ejemplo, metodo, ...cambios }).FS;
  prueba(metodo+' al subir el agua', () => {
    const seco=fs({seco:true}), bajo=fs({hw:2}), alto=fs({hw:4});
    return [seco>bajo && bajo>alto,[seco,bajo,alto].map(f).join(' > ')];
  });
  prueba(metodo+' al subir c′ o φ′ por separado', () => {
    const base=fs({}), c=fs({c:6}), phi=fs({phi:31});
    return [c>base && phi>base,'base '+f(base)+', con c′ '+f(c)+', con φ′ '+f(phi)];
  });
  prueba(metodo+' con 20, 40 y 80 dovelas', () => {
    const valores = [20,40,80].map(N=>fs({N}));
    const [a,b,c] = valores;
    return [Math.abs(b-c)<Math.abs(a-b) && relativo(b,c)<.01,valores.map(f).join(', ')];
  });
}
prueba('Equilibrio, sentido hacia el pie e iteraciones', () => {
  const r=Talud.buscar({}), ds=r.dovelas, it=r.iteraciones;
  const sumar = k => ds.reduce((s,d)=>s+d[k],0);
  return [ds.length===40 && sumar('T')>0 && ds.every(d=>d.ma>.2 && d.u>=0 &&
    Math.abs(d.T-d.W*(d.x-r.circulo.xc)/r.circulo.R)<1e-9) &&
    relativo(sumar('S')/sumar('T'),r.bishop)<1e-8 &&
    relativo(sumar('SF')/sumar('T'),r.fellenius)<1e-10 &&
    it.every((v,i)=>i===0 || v.entrada===it[i-1].salida) && it.at(-1).cambio<=1e-8,
    it.length+' iteraciones'];
});
prueba('Rechazo de geometría inválida y mα ≤ 0,2', () => {
  const circ = {xc:4,yc:6,R:10};
  return [Talud.evaluar({}, {xc:2,yc:12,R:1})===null &&
    Talud.evaluar({}, {...circ,R:-1})===null && Talud.evaluar({phi:0},circ)!==null &&
    Talud.evaluar({phi:40},circ)===null,''];
});
const ms = Date.now()-inicio;
prueba('Tiempo total',()=>[ms<30000,ms+' ms']);
console.log(fallos ? fallos+' FALLOS' : 'TODO CORRECTO');
process.exitCode = fallos ? 1 : 0;
