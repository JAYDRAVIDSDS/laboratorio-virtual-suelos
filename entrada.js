// Entrada: la clave se convierte en una llave AES-256 en el propio equipo. Nunca se envía ni se guarda la clave.
'use strict';
(() => {
  const $ = i => document.getElementById(i), cod = new TextEncoder(), dec = new TextDecoder(), MIME = { js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', mp4: 'video/mp4', json: 'application/json', bin: 'application/octet-stream', woff2: 'font/woff2' };
  const limpia = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[\s_-]+/g, '-');
  const baul = () => new Promise((si, no) => { const r = indexedDB.open('labsuelos', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => si(r.result); r.onerror = no; });
  const guarda = async (v, k) => { try { const d = await baul(); await new Promise((si, no) => { const t = d.transaction('k', 'readwrite'); v ? t.objectStore('k').put(v, k) : t.objectStore('k').clear(); t.oncomplete = si; t.onerror = no; }); } catch { } }, lee = async k => { try { const d = await baul(); return await new Promise((si, no) => { const r = d.transaction('k').objectStore('k').get(k); r.onsuccess = () => si(r.result); r.onerror = no; }); } catch { } };
  const abre = async (llave, b) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, llave, b.slice(12)));
  async function trae(u, av) { const r = await fetch(u); if (!r.ok) throw new Error('red'); const n = +r.headers.get('content-length') || 0, L = r.body?.getReader(); if (!L || !n) return new Uint8Array(await r.arrayBuffer()); const p = []; let s = 0; for (; ;) { const { done, value } = await L.read(); if (done) break; p.push(value); s += value.length; av?.(Math.min(1, s / n)); } const o = new Uint8Array(s); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; }
  const saca = b => { const n = new DataView(b.buffer, b.byteOffset).getUint32(0), I = JSON.parse(dec.decode(b.subarray(4, 4 + n))), o = {}; let p = 4 + n; for (const [f, t] of I) { o[f] = b.subarray(p, p + t); p += t; } return o; }, url = (f, b) => URL.createObjectURL(new Blob([b], { type: MIME[f.split('.').pop()] || 'application/octet-stream' }));
  async function entra(llave, M, recuerda) {
    const prueba = Uint8Array.from(atob(M.prueba), c => c.charCodeAt(0)); await abre(llave, prueba); if (recuerda) await guarda(llave, M.v);
    $('avance').hidden = false; $('aviso0').textContent = 'Cargando los modelos'; const F = saca(await abre(llave, await trae(M.app, v => $('avance').value = v))), IMG = window.IMG = {}; let css, html; const J = [];
    for (const f in F) { if (f === 'app.html') html = dec.decode(F[f]); else if (f.endsWith('.css')) css = dec.decode(F[f]); else if (f.endsWith('.js')) J.push(f); else IMG[f] = url(f, F[f]); }
    window.SALIR = async () => { await guarda(); location.hash = ''; location.reload(); };
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url('a.css', cod.encode(css.replace(/url\((letra\/[^)]+)\)/g, (_, q) => `url(${IMG[q]})`))); await new Promise(s => { l.onload = l.onerror = s; document.head.append(l); }); document.querySelector('link[href="entrada.css"]').remove(); document.body.innerHTML = html;
    for (const f of J) await new Promise((s, n) => { const x = document.createElement('script'); x.src = url(f, F[f]); x.onload = s; x.onerror = n; document.body.append(x); });
    for (const [f, u] of Object.entries(M.video)) { try { IMG[f] = url(f, await abre(llave, await trae(u))); dispatchEvent(new CustomEvent('video-listo', { detail: f })); } catch { } }
  }
  (async () => {
    const pase = window.INTRO?.(); if (!crypto?.subtle) { $('aviso0').textContent = 'Abre la página con https.'; return; } const M = await (await fetch('d/i.json', { cache: 'no-cache' })).json(); const k = await lee(M.v); if (k) try { await pase; await entra(k, M); return; } catch { await guarda(); }
    let fallos = 0; $('muestra').onchange = e => $('clave').type = e.target.checked ? 'text' : 'password'; pase?.then(() => $('clave')?.focus());
    $('puerta').onsubmit = async ev => { ev.preventDefault(); const b = $('entra'); b.disabled = true; $('aviso0').textContent = 'Revisando la clave';
      try { const base = await crypto.subtle.importKey('raw', cod.encode(limpia($('clave').value)), 'PBKDF2', false, ['deriveKey']), llave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(atob(M.sal), c => c.charCodeAt(0)), iterations: M.vueltas }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); await entra(llave, M, $('recuerda').checked); }
      catch (x) { if (x.name !== 'OperationError') { $('aviso0').textContent = 'No se pudo cargar. Revisa tu conexión.'; $('avance').hidden = true; b.disabled = false; return; } fallos++; $('aviso0').textContent = 'Esa no es la clave. Revísala y prueba de nuevo.'; setTimeout(() => b.disabled = false, Math.min(8000, 500 * 2 ** fallos)); } };
  })();
})();
