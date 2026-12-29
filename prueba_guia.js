// Ejecuta con node prueba_guia.js
'use strict';
const assert = require('node:assert/strict');
const F = require('./fisica.js');
const {clasificar, decimal, manoMuestra} = require('./guia.js');

for (let i = 0; i < 3; i++) {
  const ejemplo = F.muestra(i);
  const r = clasificar(ejemplo.pasa, ejemplo.LL, ejemplo.LP);
  assert.equal(r.clase, ejemplo.clase);
  assert.deepEqual(r.ret, ejemplo.ret);
  for (const dato of ['d10','d30','d60','Cu','Cc']) {
    if (ejemplo[dato] == null) assert.equal(r[dato],null);
    else assert.ok(Math.abs(ejemplo[dato] - r[dato]) < 1e-10);
  }
  assert.doesNotMatch(manoMuestra(r),/undefined|NaN|Infinity|γsat =/);
}
assert.equal(decimal(' 0,65 '),.65);
assert.equal(decimal('.65'),.65);
for (const t of ['', ' ', '3,2.1', '1e4', '0x10', null, 'abc', 'Infinity']) assert.equal(decimal(t),null);
const fina = [100,99,90,85,80,50];
for (const [LL,LP,simbolo] of [[42,21,'CL'],[70,30,'CH'],[60,40,'MH'],[32,30,'ML'],[25,19,'CL-ML']]) {
  const r = clasificar(fina,LL,LP);
  assert.equal(r.clase,simbolo);
  assert.equal(r.IP,LL-LP);
  if (simbolo.includes('-')) assert.match(r.aviso,/doble/);
}
assert.equal(clasificar([90,55,22,14,9,4]).clase,'SW');
assert.equal(clasificar([40,30,20,16,14,13],30,15).clase,'GC');
assert.equal(clasificar([100,90,80,60,15,'4,9']).clase,'SP');
const doble = clasificar([100,90,80,60,15,5],0,0);
assert.equal(doble.clase,'SP-SM');
assert.match(doble.aviso,/doble/);
for (const p of [[100,90,80,60,15,12],[40,30,20,10,8,4],[90,60,30,10,10,3]]) {
  const r = clasificar(p,30,15);
  assert.equal(r.clase,null);
  assert.match(r.aviso,/diámetros/);
}
assert.match(clasificar(fina).aviso,/límites/);
assert.equal(clasificar(fina, null, null).clase,null);
assert.equal(clasificar(fina,0,0).clase,'ML');
assert.throws(() => clasificar(fina,30,31),/LP/);
for (const p of [[100,88,89,40,10,5],[101,80,70,40,10,5],[100,80,70,40,10,-1],[90,70,40,10,5],[90,70,'',40,10,5]]) {
  assert.throws(() => clasificar(p,0,0));
}
console.log('Guía · clasificación SUCS y validación correctas.');

