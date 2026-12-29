// La partida: una pantalla a la vez, sin títulos ni menús fijos.
{
const G = GUION, R = ENSAYOS, $ = i => document.getElementById(i), P = $('pantalla'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
const num = (v, d) => v.toFixed(d).replace('.', ','), src = p => { const r = 'img/' + (p.includes('/') || p.endsWith('.png') || p.endsWith('.mp4') ? p : 'r/' + p + '.webp'); return window.IMG?.[r] || r; };
const NOM = { mujer: 'Lina', hombre: 'Sebastián' }, nuevo = () => ({ ruta: '', caso: 'dique', hip: '', camino: '', concl: '', real: {}, datos: {}, est: Object.fromEntries(G.niveles.map(k => [k, { ...G[k].inicio }])), fs: null });
let S = nuevo();
const guarda = () => { try { localStorage.setItem('labsuelos', JSON.stringify(S)); } catch { } };
const ir = r => { if (location.hash === '#' + r) pinta(); else location.hash = r; };
const boton = (t, r, c = '') => `<button class="b ${c}" data-ir="${r}">${t}</button>`;
const caso = () => CASOS.find(c => c.id === S.caso) || CASOS[0];

/* ---------- piezas de pantalla */
function dialogo(quien, pose, texto, extra = '', pie = '') {
  return `<div class="dialogo"><img class="pj" src="${src(quien + '-' + pose + '.png')}" alt=""><div class="voz"><b>${NOM[quien]}</b><p>${texto}</p>${extra}</div><div class="pie">${pie}</div></div>`;
}
const figura = (f, alt = '') => f.startsWith('video:') ? `<video class="fig" src="${src('r/' + f.slice(6))}" muted loop playsinline ${quieto.matches ? 'controls' : 'autoplay'} aria-label="La arena pierde contacto y flota"></video>` : `<img class="fig ${f.includes('/') ? 'foto' : /_cerca|_salida|consolida_corte/.test(f) ? 'llena' : ''}" src="${src(f)}" alt="${alt}">`;
const nav = (atras, sigue, t = 'Seguir', off = '') => `${atras ? boton('Atrás', atras, 'sec') : '<span></span>'}<button class="b" id="sigue" data-ir="${sigue}" ${off}>${t}</button>`;
function hilo(i, n) { $('hilo').innerHTML = n ? Array.from({ length: n }, (_, k) => `<i class="${k <= i ? 'si' : ''}"></i>`).join('') : ''; }

/* ---------- pantallas */
const V = {
  titulo() {
    const hay = S.ruta && S.ruta !== 'titulo';
    return `<section class="titulo"><img class="maqueta" src="${src('portada')}" alt="Maqueta de un dique roto junto a un pueblo"><div class="menu"><h1>Laboratorio virtual de Mecánica de Suelos</h1><p>Un dique se rompió. Descubre qué pasó dentro del suelo.</p>${hay ? boton('Continuar', '@' + S.ruta) : ''}<button class="b ${hay ? 'sec' : ''}" id="nueva">Nueva partida</button>${boton('Elegir ensayo', 'mapa', 'sec')}<button class="b sec" id="cred">Créditos</button><small>Universidad Nacional de Colombia, Semillero SIGEO. Borrador para revisión docente.</small></div></section>`;
  },
  casos() {
    return `<section class="hoja oscura"><p class="lema">Elige el caso de tu grupo</p><div class="rejilla">${CASOS.map(c => `<button class="ficha" data-caso="${c.id}"><img src="${src('casos/' + c.foto)}" alt=""><span>${c.lugar}</span><small>${c.fecha}</small></button>`).join('')}</div></section>`;
  },
  apertura(i) {
    const c = caso(), esc = c.id === 'dique' ? G.apertura : [['casos/' + c.foto, 'mujer', 'explica', `${c.lugar}. ${c.fecha}.`], ['casos/' + c.foto, 'hombre', 'senala', c.ves], ['casos/' + c.foto, 'mujer', 'pregunta', c.preguntas[0]], ['casos/' + c.foto, 'hombre', 'dato', 'En el laboratorio vas a practicar con un dique de ejemplo. Al final usas lo aprendido para defender tu hipótesis de este caso.']];
    const n = esc.length; hilo(i, n + 1);
    if (i >= n) return hipotesis(c, `apertura/${n - 1}`);
    const e = esc[i], foto = e[0].includes('/');
    return `<section class="escena">${figura(e[0], c.ves)}${foto ? `<a class="credito" href="${c.creditoUrl}" target="_blank" rel="noopener">Foto: ${c.credito}</a>` : '<span class="credito">Render 3D ilustrativo, sin escala</span>'}${dialogo(e[1], e[2], e[3], '', nav(i ? `apertura/${i - 1}` : 'casos', `apertura/${i + 1}`))}</section>`;
  },
  mapa() {
    const f = G.niveles.filter(k => S.datos[k]).length, sig = G.niveles.find(k => !S.datos[k]);
    return `<section class="hoja oscura"><p class="lema">${f ? `${f} de 5 datos` : 'Reúne cinco datos'}</p><div class="rejilla niveles">${G.niveles.map((k, i) => `<button class="ficha ${k === sig ? 'sig' : ''} ${S.datos[k] ? 'ya' : ''}" data-ir="${k}/teoria/0"><img src="${src(G[k].img)}" alt=""><span>${i + 1}. ${G[k].nombre}</span><small>${S.datos[k] ? S.datos[k].join(', ') : G[k].gana}</small></button>`).join('')}<button class="ficha ${sig ? '' : 'sig'} ${S.fs ? 'ya' : ''}" data-ir="modelo"><img src="${src('dique_corte')}" alt=""><span>6. Modelo</span><small>${S.fs ? 'FS ' + num(S.fs, 2) : 'Calcula el talud'}</small></button></div><div class="centro">${boton('Mi suelo real', 'suelo', 'sec')}${boton('Escribir mi conclusión', 'final', f >= 1 ? '' : 'sec')}</div></section>`;
  },
  teoria(k, i) {
    const t = G[k].teoria, n = t.length + (G[k].repaso ? 1 : 0); hilo(i, n);
    const sig = i + 1 < n ? `${k}/teoria/${i + 1}` : `${k}/problema`, atras = i ? `${k}/teoria/${i - 1}` : 'mapa';
    if (i >= t.length) {
      const d = R[k]; return `<section class="hoja oscura quiz"><p class="preg">${d.preg}</p><div class="ops">${d.op.map((o, j) => `<button class="b sec op" data-op="${j}">${o}</button>`).join('')}</div><p id="eco" aria-live="polite"></p><div class="centro">${nav(atras, sig, 'Ver el problema', 'disabled')}</div></section>`;
    }
    const e = t[i]; return `<section class="escena blanca">${figura(e[0])}${e[4] ? `<p class="formula">${e[4]}</p>` : ''}${dialogo(e[1], e[2], e[3], '', nav(atras, sig, i + 1 < n ? 'Seguir' : 'Ver el problema'))}</section>`;
  },
  problema(k) {
    const p = G[k].problema;
    return `<section class="hoja oscura prob"><img class="pjg" src="${src(p[0] + '-' + p[1] + '.png')}" alt=""><div><p class="lema">El problema</p><p class="sit">${p[2]}</p><p class="preg">${p[3]}</p><div class="fila">${boton('Repasar', k + '/teoria/0', 'sec')}<button class="b" id="empieza">Empezar el ensayo</button></div><small>Datos de ejemplo para practicar. No son del sitio.</small></div></section>`;
  },
  ensayo(k, i) {
    const e = G[k].pasos[i], n = G[k].pasos.length, s = S.est[k], d = R[k]; hilo(i, n);
    e.haz?.(s); const at = i ? `${k}/ensayo/${i - 1}` : `${k}/problema`, sig = i + 1 < n ? `${k}/ensayo/${i + 1}` : `${k}/dato`;
    if (e.calculo) return `<section class="hoja papel"><div class="cuenta">${d.mano(d.calc(s), s)}</div><div class="centro">${nav(at, sig)}</div></section>`;
    if (e.grafica) return `<section class="escena blanca graf"><div class="fig svg">${d.graf(d.calc(s), s)}</div>${dialogo(e.quien, e.pose, e.txt, '', nav(at, sig))}</section>`;
    let x = '';
    if (e.ctl) { const c = d.ctl.find(c => c[0] === e.ctl); x = `<div class="ctl"><button class="mm" data-d="-1" aria-label="Menos">−</button><input id="ctl" type="range" min="${c[2]}" max="${c[3]}" step="${c[4]}" value="${s[c[0]]}" aria-label="${c[1]}"><button class="mm" data-d="1" aria-label="Más">+</button><label>${c[1]}<span><input id="val" inputmode="decimal" value="${num(s[c[0]], c[5])}" aria-label="Escribe ${c[1]}">${c[6]}</span></label></div>${Guia.fuentes[e.ctl] ? `<details><summary>¿De dónde sale este dato?</summary><p>${Guia.fuentes[e.ctl]}</p></details>` : ''}`; }
    if (e.drenaje) x = `<div class="ops dos"><button class="b sec op" data-dr="1" aria-pressed="${s.doble}">Por ambos lados</button><button class="b sec op" data-dr="0" aria-pressed="${!s.doble}">Solo por arriba</button></div>`;
    if (e.pregunta) x = `<div class="ops dos">${d.op.map((o, j) => `<button class="b sec op" data-op="${j}">${o.split(',')[0]}</button>`).join('')}</div><p id="eco" aria-live="polite"></p>`;
    return `<section class="vivo"><p id="aviso" role="status"></p><div class="lentes" role="group" aria-label="Punto de vista">${['General', 'Corte', 'Cerca'].map((v, j) => `<button data-v="${j}">${v}</button>`).join('')}</div>${dialogo(e.quien, e.pose, e.txt, x + (e.cifras ? '<div id="cifras"></div>' : ''), nav(at, sig, 'Seguir'))}</section>`;
  },
  dato(k) {
    const s = S.est[k], g = G[k], v = g.dato(R[k].calc(s), s), sg = G.niveles[G.niveles.indexOf(k) + 1]; S.datos[k] = v;
    return `<section class="hoja oscura gana"><p class="lema">Dato conseguido</p><p class="premio">${v[0]}</p><p class="sub">${v[1]}</p><p class="sit">${g.llevas}</p><details><summary>Qué supone este cálculo</summary>${R[k].lim}</details><details><summary>Dónde va en un programa</summary><p>${Guia.fichas[k].software}</p></details><div class="centro">${boton('Hacerlo con suelo real', 'suelo', 'sec')}${sg ? boton('Siguiente ensayo', sg + '/teoria/0') : boton('Armar el modelo', 'modelo')}</div></section>`;
  },
  suelo() {
    const r = S.real; return `<section class="hoja oscura"><p class="lema">Mi suelo real</p><p class="sit">Ya sabes cómo funciona cada ensayo. Ahora hazlo con tu muestra en el laboratorio, calcula en la <a href="${G.pagina}" target="_blank" rel="noopener">página del laboratorio</a> y trae tus resultados. El modelo usará tu suelo.</p><div class="origen"><label>Muestra<input data-real="muestra" value="${limpia(r.muestra)}" placeholder="Número o nombre"></label><label>De dónde es<input data-real="sitio" value="${limpia(r.sitio)}" placeholder="Sitio y profundidad"></label></div><div class="rejilla reales">${G.real.map(([t, q, im, cs]) => `<fieldset><legend>${t}</legend><img src="${src(im)}" alt=""><small>${q}</small>${cs.map(([c, nom, u, a, b]) => `<label>${nom}<span><input data-real="${c}" ${b ? 'inputmode="decimal"' : 'maxlength="7"'} value="${limpia(r[c])}">${u}</span></label>`).join('')}</fieldset>`).join('')}</div><p id="ecoreal" aria-live="polite"></p><div class="centro">${boton('Mis datos', 'mapa', 'sec')}${boton('Usarlos en el modelo', 'modelo')}</div></section>`;
  },
  modelo() { return `<section class="hoja modelo"><div id="tallerApp"></div><div class="centro">${boton('Ver mis datos', 'mapa', 'sec')}${boton('Escribir mi conclusión', 'final')}</div></section>`; },
  final() {
    const c = caso();
    return `<section class="hoja papel fin"><p class="lema">Tu informe</p><h2>${c.titulo}</h2><p>${c.lugar}. ${c.fecha}.</p><h3>Primera hipótesis</h3><p>${[S.camino, S.hip].filter(Boolean).map(limpia).join('. ') || 'Todavía no la has escrito.'}</p><h3>Mi suelo real</h3><ul>${lineasReal().map(t => `<li>${limpia(t)}</li>`).join('') || '<li>Sin ensayos físicos todavía.</li>'}</ul><h3>Práctica virtual, con datos de ejemplo</h3><ul>${G.niveles.map(k => `<li>${G[k].nombre}: ${S.datos[k] ? S.datos[k].join(', ') : 'pendiente'}</li>`).join('')}<li>Modelo: ${S.fs ? 'FS ' + num(S.fs, 2) : 'pendiente'}</li></ul><label for="concl"><h3>¿Se sostiene tu hipótesis? ¿Qué dato falta?</h3></label><textarea id="concl" rows="4">${limpia(S.concl)}</textarea><div class="fila">${boton('Volver', 'mapa', 'sec')}<button class="b sec" id="copia">Copiar informe</button><button class="b" id="diag" aria-expanded="false">Ver el diagnóstico</button></div><div id="res" hidden><h3>Lo que se concluyó</h3><p>${c.diagnostico}</p><p>${c.debate}</p><p><a href="${c.fuenteUrl}" target="_blank" rel="noopener">Fuente: ${c.fuente}</a></p></div></section>`;
  }
};
const numero = t => { const v = parseFloat(String(t ?? '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
const icReal = () => { const a = numero(S.real.Gs), e = numero(S.real.e); return a && e ? (a - 1) / (1 + e) : null; };
const lineasReal = () => { const r = S.real, L = []; if (r.muestra || r.sitio) L.push(`Muestra: ${[r.muestra, r.sitio].filter(Boolean).join(', ')}`); for (const [, , , cs] of G.real) for (const [c, nom, u] of cs) if (r[c]) L.push(`${nom}: ${r[c]} ${u}`.trim()); if (icReal()) L.push(`Gradiente crítico calculado: ${num(icReal(), 2)}`); return L; };
function revisaReal() { const mal = []; for (const [, , , cs] of G.real) for (const [c, nom, , a, b] of cs) { const x = document.querySelector(`[data-real="${c}"]`), v = numero(S.real[c]), m = !!b && !!S.real[c] && (v === null || v < a || v > b); x?.setAttribute('aria-invalid', m); if (m) mal.push(nom); } $('ecoreal').textContent = mal.length ? `Revisa ${mal.join(', ')}: está fuera de lo habitual o no es un número.` : icReal() ? `Con tu Gs y tu e, el gradiente crítico de tu suelo es ${num(icReal(), 2)}.` : ''; }
const limpia = t => String(t || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
function hipotesis(c, atras) {
  const ops = c.id === 'dique' ? ['Pasó por encima', 'Pasó por dentro', 'Pasó por debajo'] : [];
  return `<section class="hoja oscura prob"><img class="pjg" src="${src('mujer-pregunta.png')}" alt=""><div><p class="preg">${c.id === 'dique' ? '¿Por dónde crees que pasó el agua?' : c.preguntas[1]}</p>${ops.length ? `<div class="ops">${ops.map(o => `<button class="b sec op" data-camino="${o}" aria-pressed="${S.camino === o}">${o}</button>`).join('')}</div>` : ''}<label for="hip">¿Por qué? Escríbelo con tu grupo.</label><textarea id="hip" rows="3">${limpia(S.hip)}</textarea><div class="fila">${boton('Atrás', atras, 'sec')}${boton('Ir al laboratorio', 'mapa')}</div></div></section>`;
}

/* ---------- escena 3D */
const visor = $('visor'), esc = {}, vec = new THREE.Vector3(); let ren, cam, sc, sol, act, kAct, modo = 0, obj, ang, rot = [], sucio = 1, W, H, reloj = 0, ant = 0, corr = [0, 0];
function modelo3d(k) {
  if (!ren) { try { ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { visor.classList.add('sin'); return false; } visor.prepend(ren.domElement); sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, .05, 400); sol = Escenas.estudio(ren, sc); }
  if (kAct === k) return true; if (act) act.grupo.visible = false;
  if (!esc[k]) { esc[k] = Escenas[k](); sc.add(esc[k].grupo); esc[k].grupo.traverse(o => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent) return; o.receiveShadow = true; o.castShadow = !o.material.isMeshBasicMaterial; }); }
  act = esc[k]; kAct = k; act.grupo.visible = true; const m = act.marco, a = Math.max(m.w, m.h) * 1.37;
  sol.position.set(-.65, 1, .72).multiplyScalar(a * 1.8).add(sol.target.position.fromArray(m.c)); Object.assign(sol.shadow.camera, { left: -a, right: a, bottom: -a, top: a, near: .1, far: a * 6 }); sol.shadow.normalBias = a * .002; sol.shadow.camera.updateProjectionMatrix(); return true;
}
function lente(v, ya) { modo = v; act.grupo.userData.vista?.(v); const m = act.marco, q = v ? m[v === 1 ? 'corte' : 'cerca'] : m; obj = { x: q.c[0], y: q.c[1], z: q.c[2], w: q.w, h: q.h, yaw: q.yaw, pitch: q.pitch, zoom: 1 }; if (ya || quieto.matches || !ang) ang = { ...obj }; document.querySelectorAll('.lentes button').forEach((b, i) => b.setAttribute('aria-pressed', i === v)); refresca(); }
function refresca() {
  const { k, i } = donde(), s = S.est[k], r = R[k].calc(s), e = G[k].pasos[i]; k === 'muestra' ? act.poner(s, r) : act.poner(s); if (modo === 2) obj.y = act.marco.cerca.c[1]; rot = act.rotulos(); const c = $('rotulos'); while (c.children.length < rot.length) c.append(document.createElement('span')); [...c.children].forEach((x, j) => { x.hidden = !rot[j]; if (rot[j]) x.textContent = rot[j][3]; }); sucio = 1;
  if ($('aviso')) $('aviso').textContent = R[k].estado(r); if ($('cifras')) $('cifras').innerHTML = R[k].cifras(r).map(c => `<div><b>${c[0]}</b>${c[1]}</div>`).join('');
  const ok = e.meta ? e.meta(s) : e.reto ? R[k].logro(r, s) : e.pregunta ? S.acierto === 2 : true, b = $('sigue'); if (b) { b.disabled = !ok; if ((e.meta || e.reto) && ok && !b.dataset.ok) { b.dataset.ok = 1; b.classList.add('late'); } if (!ok) { delete b.dataset.ok; b.classList.remove('late'); } }
}
const dedos = new Map(); let sep = 0;
const mover = (dx, dy, f = 1) => { if (!obj) return; obj.yaw -= dx * .008; obj.pitch = Math.max(-.35, Math.min(1.35, obj.pitch + dy * .006)); obj.zoom = Math.max(.45, Math.min(1.85, obj.zoom * f)); sucio = 1; };
visor.onpointerdown = e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); visor.setPointerCapture(e.pointerId); sep = 0; };
visor.onpointermove = e => { const a = dedos.get(e.pointerId); if (!a) return; if (dedos.size === 1) mover(e.clientX - a[0], e.clientY - a[1]); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (sep && d) mover(0, 0, sep / d); sep = d; } };
visor.onpointerup = visor.onpointercancel = e => { dedos.delete(e.pointerId); sep = 0; };
visor.addEventListener('wheel', e => { e.preventDefault(); mover(0, 0, 1 + Math.sign(e.deltaY) * .08); }, { passive: false });
function cuadro(ms) {
  requestAnimationFrame(cuadro); const dt = Math.min(.08, (ms - ant) / 1000); ant = ms; if (visor.hidden || !act || $('menu').open) return; const w = visor.clientWidth, h = visor.clientHeight; if (!w || !h) return;
  // la escena se centra en el espacio que deja libre el diálogo
  const d = document.querySelector('.vivo .dialogo')?.getBoundingClientRect(), lado = d && d.left > w * .4, lw = lado ? d.left : w, lh = d && !lado ? d.top : h;
  if (W !== w || H !== h || corr[0] !== lw || corr[1] !== lh) { W = w; H = h; corr = [lw, lh]; ren.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(1800000 / (w * h)))); ren.setSize(w, h, false); cam.aspect = lw / lh; cam.setViewOffset(lw, lh, 0, 0, w, h); sucio = 1; }
  if (!quieto.matches) reloj += dt; let mv = false; for (const k in obj) { const r = obj[k] - ang[k]; if (quieto.matches || Math.abs(r) < .0005) ang[k] = obj[k]; else { ang[k] += r * (1 - Math.exp(-8 * dt)); mv = true; } }
  const a = ang, D = Math.max(a.w / (lw / lh), a.h) * a.zoom * 1.16 / Math.tan(16 * Math.PI / 180); cam.position.set(a.x + D * Math.sin(a.yaw) * Math.cos(a.pitch), a.y + D * Math.sin(a.pitch), a.z + D * Math.cos(a.yaw) * Math.cos(a.pitch)); cam.lookAt(a.x, a.y, a.z);
  act.tic(quieto.matches ? 2 : dt, reloj); if (sucio || act.grupo.userData.sombra) ren.shadowMap.needsUpdate = true; ren.render(sc, cam);
  const oc = []; rot.forEach(([x, y, z], i) => { const el = $('rotulos').children[i]; vec.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const f = 1 / Math.tan(16 * Math.PI / 180), px = lw / 2 + vec.x * f / (lw / lh) / -vec.z * lw / 2, py = lh / 2 - vec.y * f / -vec.z * lh / 2; el.hidden = modo === 2 || px < 0 || px > lw || py < 40 || py > lh - 10; if (el.hidden) return; const an = el.offsetWidth, al = el.offsetHeight, iz = Math.max(6, Math.min(lw - an - 6, px - an / 2)); let ar = py - al / 2; for (const o of oc) if (iz < o[1] && iz + an > o[0] && Math.abs(ar - o[2]) < al + 3) ar = o[2] + al + 3; oc.push([iz, iz + an, ar]); el.style.transform = `translate(${Math.round(iz)}px,${Math.round(ar)}px)`; }); sucio = mv;
}

/* ---------- conducción */
const donde = () => { const [a, b, c] = (location.hash.slice(1) || 'titulo').split('/'); return { a, k: a, f: b, i: +(c ?? b) || 0 }; };
function pinta() {
  const { a, k, f, i } = donde(); hilo(0, 0); S.acierto = 0; let h, vivo = false;
  if (R[a] && G[a]) { const n = G[a].pasos.length; if (f === 'ensayo') { const j = Math.min(i, n - 1); h = V.ensayo(k, j); vivo = !G[a].pasos[j].calculo && !G[a].pasos[j].grafica; } else h = f === 'problema' ? V.problema(k) : f === 'dato' ? V.dato(k) : V.teoria(k, i); }
  else h = (V[a] && !['teoria', 'problema', 'ensayo', 'dato'].includes(a) ? V[a] : V.titulo)(i);
  P.innerHTML = h; P.scrollTop = 0; document.body.dataset.v = P.firstElementChild.classList[0]; $('pausa').hidden = a === 'titulo' || !V[a] && !R[a]; visor.hidden = !vivo;
  if (a !== 'titulo' && location.hash) { S.ruta = location.hash.slice(1); guarda(); }
  if (vivo) { const antes = kAct, e = G[k].pasos[i]; if (modelo3d(k)) lente(e.vista ?? 0, antes !== k); else { $('aviso').textContent = 'Este equipo no pudo abrir el modelo 3D. Puedes seguir igual.'; } }
  if (a === 'modelo') { const s = S.est, datos = {}; if (S.datos.falla) Object.assign(datos, { c: s.falla.c, phi: s.falla.phi }); for (const c of ['gamma', 'c', 'phi']) if (numero(S.real[c]) !== null) datos[c] = numero(S.real[c]); Taller($('tallerApp'), datos); }
  if (a === 'suelo') revisaReal();
  $('sigue')?.focus?.({ preventScroll: true });
}
const cred = `<h2>Créditos y fuentes</h2><p>Semillero SIGEO, Universidad Nacional de Colombia. Material para Mecánica de Suelos, borrador para revisión docente, diciembre de 2026.</p><p>Lina y Sebastián son los personajes de los videos del laboratorio. Los modelos 3D son ilustrativos y sin escala. Los datos de los ensayos son de ejemplo: no sirven para diseñar.</p><h3>Fotos y fuentes de los casos</h3><ul>${CASOS.map(c => `<li>${c.lugar}: <a href="${c.creditoUrl}" target="_blank" rel="noopener">${c.credito}</a>. <a href="${c.fuenteUrl}" target="_blank" rel="noopener">${c.fuente}</a></li>`).join('')}</ul><p>Cifras del Canal del Dique: Gobernación del Atlántico, citada por <a href="https://repositorio.banrep.gov.co/server/api/core/bitstreams/272a6c99-4353-49ee-aea7-a00b24f34f1f/content" target="_blank" rel="noopener">Banco de la República, 2011</a>.</p><p>Hecho con three.js (licencia MIT) y Blender.</p>`;
function abre(html) { $('menu').innerHTML = html + '<button class="b" data-cierra>Cerrar</button>'; $('menu').showModal(); }
$('pausa').onclick = () => { const { k } = donde(); abre(`<h2>Pausa</h2>${R[k] ? boton('Repetir la explicación', k + '/teoria/0', 'sec') : ''}${boton('Mis datos', 'mapa', 'sec')}${boton('Salir al inicio', 'titulo', 'sec')}<button class="b sec" data-cred>Créditos y fuentes</button>`); };
const poneCtl = v => { const { k, i } = donde(), e = G[k].pasos[i], c = R[k].ctl.find(c => c[0] === e.ctl); v = Math.min(c[3], Math.max(c[2], Math.round((v - c[2]) / c[4]) * c[4] + c[2])); S.est[k][c[0]] = +v.toFixed(3); $('ctl').value = v; if (document.activeElement !== $('val')) $('val').value = num(+v, c[5]); refresca(); fallos(); guarda(); };
let toques = 0; const fallos = () => { const { k, i } = donde(), e = G[k].pasos[i]; clearTimeout(toques); toques = setTimeout(() => { if ($('sigue')?.disabled && e.ayuda && $('ctl') && !$('pista')) $('ctl').parentElement.insertAdjacentHTML('afterend', `<p id="pista">Pista: ${e.ayuda}</p>`); }, 9000); };
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const D = b.dataset, { k, i } = donde();
  if ('cierra' in D) return $('menu').close(); if ('cred' in D || b.id === 'cred') { if ($('menu').open) $('menu').close(); return abre(cred); }
  if (D.ir) { if ($('menu').open) $('menu').close(); return ir(D.ir.replace('@', '')); }
  if (b.id === 'nueva') { S = nuevo(); return ir('casos'); } if (D.caso) { S.caso = D.caso; S.hip = S.camino = ''; return ir('apertura/0'); }
  if (D.camino) { S.camino = D.camino; document.querySelectorAll('[data-camino]').forEach(x => x.setAttribute('aria-pressed', x === b)); return guarda(); }
  if (b.id === 'empieza') { S.est[k] = { ...G[k].inicio }; if (kAct === k) kAct = null; return ir(k + '/ensayo/0'); }
  if (D.op) { const d = R[k], ok = +D.op === d.ok; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('mal', x === b && !ok)); if (ok) b.classList.add('bien'); $('eco').textContent = ok ? d.porque : 'No es esa. Piensa en lo que viste y prueba otra.'; if (ok) { S.acierto = 2; $('sigue').disabled = false; $('sigue').classList.add('late'); } return; }
  if (D.dr) { S.est[k].doble = D.dr === '1'; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); refresca(); return guarda(); }
  if (D.v) return lente(+D.v); if (D.d) { const c = R[k].ctl.find(c => c[0] === G[k].pasos[i].ctl); return poneCtl(S.est[k][c[0]] + D.d * c[4]); }
  if (b.id === 'diag') { $('res').hidden = false; b.setAttribute('aria-expanded', true); b.disabled = true; $('res').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (b.id === 'copia') { const c = caso(), t = `Caso: ${c.titulo}, ${c.lugar}\nHipótesis: ${[S.camino, S.hip].filter(Boolean).join('. ')}\nSuelo real\n${lineasReal().join('\n') || 'pendiente'}\nPráctica virtual (datos de ejemplo)\n${G.niveles.map(q => G[q].nombre + ': ' + (S.datos[q] ? S.datos[q].join(', ') : 'pendiente')).join('\n')}\nModelo: ${S.fs ? 'FS ' + num(S.fs, 2) : 'pendiente'}\nConclusión: ${S.concl}\nDatos de ejemplo. Uso académico.`; navigator.clipboard?.writeText(t).then(() => b.textContent = 'Copiado', () => b.textContent = 'No se pudo copiar'); }
});
document.addEventListener('input', e => { if (e.target.id === 'ctl') poneCtl(+e.target.value); if (e.target.id === 'val') { const v = parseFloat(e.target.value.replace(',', '.')); if (Number.isFinite(v)) poneCtl(v); } if (e.target.id === 'hip') { S.hip = e.target.value; guarda(); } if (e.target.dataset.real) { S.real[e.target.dataset.real] = e.target.value; revisaReal(); guarda(); } if (e.target.id === 'concl') { S.concl = e.target.value; guarda(); } });
document.addEventListener('modelo', e => { S.fs = e.detail.fs; guarda(); });
document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('menu').open || donde().a === 'modelo') return; if (e.key === 'ArrowRight' && !$('sigue')?.disabled) $('sigue')?.click(); if (e.key === 'ArrowLeft') P.querySelector('.pie .sec, .centro .sec')?.click(); });
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') e.target.classList.add('roto'); }, true);
addEventListener('hashchange', pinta);
function arranca(d) { try { d = d || JSON.parse(localStorage.getItem('labsuelos')); } catch { } if (d?.est) S = { ...nuevo(), ...d, est: { ...nuevo().est, ...d.est } }; pinta(); requestAnimationFrame(cuadro); }
try { window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify(S))); } catch { }
arranca(window.claude?.hot?.data); // arranca siempre, sin esperar a nadie
}
