// El clasificador también se usa desde Node, sin depender de la escena ni del DOM.
(function (F) {
  'use strict';
  const numero = v => String(+v.toPrecision(12)).replace('.', ',');
  const n = (v, d = 2) => v.toFixed(d).replace('.', ',');
  const parrafo = t => '<p>' + t + '</p>';
  const formula = t => '<p class="formula">' + t + '</p>';
  const tamices = [4, 10, 40, 60, 100, 200];
  const suelos = {
    CL:'arcilla de baja plasticidad', CH:'arcilla de alta plasticidad',
    ML:'limo de baja plasticidad', MH:'limo de alta plasticidad',
    GW:'grava bien gradada', GP:'grava mal gradada', GM:'grava limosa', GC:'grava arcillosa',
    SW:'arena bien gradada', SP:'arena mal gradada', SM:'arena limosa', SC:'arena arcillosa'
  };
  function decimal(texto) {
    const valor = String(texto).trim().replace(',', '.');
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(valor) && Number.isFinite(+valor) ? +valor : null;
  }
  function diametro(p, porcentaje) {
    // Interpolación con el diámetro en escala logarítmica. No extrapolar ni elegir un extremo de una meseta.
    const i = p.findIndex(v => v <= porcentaje);
    if (i < 0) return null;
    if (p[i] === porcentaje) return p[i + 1] === porcentaje ? null : F.TAM[i];
    if (!i) return null;
    const f = (porcentaje - p[i - 1]) / (p[i] - p[i - 1]);
    return F.TAM[i - 1] * (F.TAM[i] / F.TAM[i - 1]) ** f;
  }
  function clasificar(pasa, LL, LP) {
    if (!Array.isArray(pasa) || pasa.length !== F.TAM.length) throw new Error('Falta un porcentaje por tamiz.');
    const p = Array.from(pasa, decimal);
    p.forEach((v, i) => {
      if (v === null || v < 0 || v > 100) throw new Error('Escribe un porcentaje entre 0 y 100.');
      if (i && v > p[i - 1]) throw new Error('Al disminuir la abertura, el porcentaje que pasa no puede subir.');
    });
    LL = decimal(LL);
    LP = decimal(LP);
    if (LL < 0 || LP < 0 || (LL !== null && LP !== null && LP > LL)) throw new Error('Revisa los límites. Se requiere 0 ≤ LP ≤ LL.');
    const IP = LL === null || LP === null ? null : LL - LP;
    const d10 = diametro(p, 10), d30 = diametro(p, 30), d60 = diametro(p, 60);
    const Cu = d10 && d60 ? d60 / d10 : null;
    const Cc = d10 && d30 && d60 ? d30 ** 2 / (d10 * d60) : null;
    const ret = p.map((v, i) => (i ? p[i - 1] : 100) - v).concat(p[5]);
    const finos = p[5], doble = finos >= 5 && finos <= 12;
    const falta = [];
    if (finos <= 12 && Cc === null) falta.push('faltan diámetros únicos para evaluar la gradación');
    if (finos >= 5 && IP === null) falta.push('faltan los límites de plasticidad o la confirmación de que el suelo no es plástico');
    // La función base asume que dispone de los diámetros. No usar ese supuesto fuera del intervalo medido.
    let clase = null;
    if (!falta.length) {
      clase = F.sucs(p, LL, LP);
      if (clase.split('-').length > 2) {
        clase = null;
        falta.push('la plasticidad también cae en la zona de transición y debes revisar los finos');
      }
    }
    const aviso = [
      doble || clase?.includes('-') ? 'Se requiere símbolo doble.' : '',
      falta.length ? 'Clasificación pendiente porque ' + falta.join(' y ') + '.' : ''
    ].join(' ').trim();
    return {n:'propia', pasa:p, ret, LL, LP, IP, d10, d30, d60, Cu, Cc, clase, aviso};
  }

  function nombre(r) {
    return 'Muestra ' + r.n + ' · ' + (suelos[r.clase] || (r.clase ? 'símbolo doble ' + r.clase : 'clasificación pendiente'));
  }
  function manoMuestra(r) {
    const f = r.pasa[5], grava = 100 - r.pasa[0], arena = r.pasa[0] - f;
    let html = formula('Finos = ' + numero(f) + ' % · Arena = ' + numero(arena) + ' % · Grava = ' + numero(grava) + ' %');
    html += parrafo(f >= 50 ? 'Al menos el 50 % pasa el tamiz 200. El suelo es fino.' :
      f < 5 ? 'Con menos del 5 % de finos, clasifica por la distribución de tamaños.' :
      f <= 12 ? 'Con un 5 a 12 % de finos necesitas tanto la distribución de tamaños como la plasticidad de los finos.' :
      'Con más del 12 % de finos en un suelo grueso, revisa la plasticidad de los finos.');
    if (f < 50) html += parrafo(grava === arena ? 'Las fracciones de arena y grava son iguales. Se usa S.' :
      'En la fracción gruesa predomina la ' + (grava > arena ? 'grava (G).' : 'arena (S).'));
    if (f <= 12) {
      html += formula(['D₁₀', 'D₃₀', 'D₆₀'].map((d,i) => d + ' = ' + ([r.d10,r.d30,r.d60][i] ? n([r.d10,r.d30,r.d60][i],3) + ' mm' : 'sin lectura única')).join(' · '));
      if (r.Cc !== null) {
        html += formula('Cu = D₆₀ / D₁₀ = ' + n(r.Cu) + ' · Cc = D₃₀² / (D₁₀ · D₆₀) = ' + n(r.Cc));
        html += parrafo('Para una buena gradación (W), Cu debe ser al menos ' + (grava > arena ? 4 : 6) + ' y Cc debe estar entre 1 y 3. En otro caso corresponde P.');
      }
    }
    if (f >= 5) {
      if (r.IP === null) html += parrafo('Sin límites confirmados no se puede determinar la plasticidad.');
      else if (r.LL === 0) html += parrafo('La ficha indica que el material no es plástico (NP). Los finos se tratan como limo.');
      else {
        html += formula('IP = LL − LP = ' + numero(r.LL) + ' − ' + numero(r.LP) + ' = ' + numero(r.IP));
        html += formula('Línea A = 0,73 · (' + numero(r.LL) + ' − 20) = ' + n(.73 * (r.LL - 20)));
        html += parrafo('Bajo la línea A o con IP menor que 4 se identifica limo. Sobre la línea o en ella, con IP mayor que 7, se identifica arcilla. Entre 4 y 7 sobre la línea o en ella hay transición.');
        if (f >= 50) html += parrafo('Para un suelo fino, LL menor que 50 indica baja plasticidad (L). Desde 50 se usa H.');
      }
    }
    html += parrafo((r.aviso || '') + (r.clase ? ' Clasificación SUCS del suelo inorgánico · ' + r.clase + '.' : ''));
    if (r.e != null) {
      html += formula('Con saturación completa, e = w · Gs = ' + n(r.w / 100,3) + ' · ' + n(r.Gs) + ' = ' + numero(r.e));
      html += formula('γsat = γw · (Gs + e) / (1 + e) = ' + n(F.pesos(r.Gs,r.e).sat) + ' kN/m³');
    } else html += parrafo('Para hallar e y el peso unitario saturado faltan la humedad y la gravedad específica de los sólidos con saturación confirmada, o mediciones de masa y volumen.');
    return html;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {clasificar, decimal, manoMuestra};
    return;
  }
  const $ = id => document.getElementById(id);
  const etapas = ['Conoce','Datos','Proceso','Interpreta','Detrás'];
  const fichas = {
    muestra: {
      inicio:'En el tamizado separas granos por tamaño. Mira en Corte cuánto retiene cada malla.',
      ensayo:'Pesas lo que queda en cada tamiz y calculas qué porcentaje de la masa seca lo atraviesa. Los límites de Atterberg indican con qué humedad el suelo cambia de consistencia.',
      software:'Registra la clase en la descripción del estrato. Si mediste el peso unitario saturado, escríbelo en las propiedades del material con sus unidades. Para filtración, mide por separado la conductividad hidráulica.',
      lectura:r => (r.aviso || '') + (r.clase ? ' ' + nombre(r) + '. ' : ' Completa la ficha antes de asignar una clase. ') +
        (r.pasa[5] >= 50 ? 'Al menos la mitad pasa el tamiz fino. Revisa la compresibilidad con un ensayo de consolidación.' : 'Predominan los granos gruesos. Compara la curva con la del filtro que retendrá el suelo.') + ' El tamizado por sí solo no demuestra erosión interna.',
      salida:r => {
        const gamma = r.e != null ? F.pesos(r.Gs,r.e).sat : null;
        return {texto:(r.clase || 'Finos ' + numero(r.pasa[5]) + ' %') + (gamma ? ' · γsat ' + n(gamma) + ' kN/m³ · e ' + numero(r.e) : ''), datos:gamma ? {gamma,e:r.e} : {}};
      }
    },
    columna: {
      inicio:'El agua sube por una columna de arena. Mira en Corte cómo se tocan los granos.',
      ensayo:'En el ensayo de flujo ascendente mides la diferencia de nivel entre depósitos. La divides por el espesor de arena para saber cuánta carga de agua se pierde por metro. Ese cociente se llama gradiente.',
      software:'En el modelo de filtración fija los niveles de agua en los extremos. Compara el gradiente vertical que resulta con el crítico del mismo suelo y con la misma relación de vacíos.',
      lectura:(r,s) => (r.i >= r.ic - 1e-9 ? 'El agua ya compensa el peso sumergido. Los granos pierden contacto.' : 'Los granos aún transmiten carga. Con ' + numero(s.h) + ' m todavía no flotan.') + ' El umbral calculado es h = ' + n(r.hCritica,3) + ' m. Úsalo para revisar el flujo ascendente. No determina cuánto peso soportaría una casa.',
      salida:r => ({texto:'i crítico ' + n(r.ic,3),datos:{ic:r.ic}}),
      motivos:['Define la columna que soporta la carga.', 'Suma el peso del agua y de la arena saturada por unidad de área.', 'Obtén la presión del agua a partir de su altura en la base.', 'Resta lo que sostiene el agua para saber cuánto transmiten los granos.', 'Compara la pérdida de carga por metro con el umbral de flotación.']
    },
    dique: {
      inicio:'Sigue el agua bajo el dique. En Corte, busca la barrera vertical que alarga su camino.',
      ensayo:'En un tanque de filtración, tubos de observación llamados piezómetros indican la carga de agua. Aquí estimas cuánto cambia por metro en la salida, junto a la barrera o tablestaca.',
      software:'Dibuja la base y la profundidad de la barrera impermeable. Asigna las cargas de agua a ambos lados y consulta el gradiente en el pie de salida. El caudal requiere además la conductividad del suelo.',
      lectura:r => (r.FS <= 1 ? 'La salida alcanza o supera el gradiente crítico. Revisa la pérdida de contacto entre granos.' : 'El gradiente de salida está por debajo del crítico. El crítico equivale a ' + n(r.FS) + ' veces el de salida.') + ' Compara profundidades de barrera. Este cálculo no descarta otros recorridos del agua ni prueba la causa de la rotura.',
      salida:r => ({texto:'i de salida ' + n(r.i,3) + ' · FS ' + n(r.FS),datos:{}}),
      motivos:['Fija la geometría a la que se aplica esta solución.', 'Relaciona el ancho de la base con la profundidad de la barrera.', 'Calcula la pérdida de carga por metro en la salida.', 'Halla el gradiente que anula el contacto entre granos.', 'Divide el crítico por el de salida para medir el margen frente a la flotación.']
    },
    consolida: {
      inicio:'Al cargar una arcilla, sale agua y la capa baja. En Corte, compara el agua de los tubos.',
      ensayo:'En el edómetro comprimes una muestra sin dejar que se ensanche y mides cuánto baja con el tiempo. Con esa curva estimas el descenso de la capa bajo el dique.',
      software:'Introduce el espesor en el perfil del terreno y el coeficiente de consolidación en el material. Define las caras drenantes, la carga y el tiempo de cada etapa antes de leer los desplazamientos.',
      lectura:(r,s) => 'En ' + numero(s.t) + ' años se alcanza el ' + n(r.U*100,1) + ' % del descenso previsto. ' + (r.U < .9 ? 'Queda por asentarse alrededor de ' + n((r.Sf-r.S)*100,1) + ' cm.' : 'La mayor parte del descenso previsto ya ocurrió.') + ' Compara tiempos de espera para aplicar otra carga. Esto no verifica la estabilidad del talud.',
      salida:r => ({texto:'Descenso ' + n(r.S*100,1) + ' cm',datos:{}}),
      motivos:['Identifica la carga inicial y la compresibilidad de la arcilla.', 'Compara la carga final con la inicial para hallar el descenso total.', 'Calcula la distancia de drenaje para convertir los años en tiempo relativo.', 'La solución de Terzaghi da la fracción completada U. Multiplícala por el descenso final.']
    },
    falla: {
      inicio:'En el triaxial comprimes una probeta de suelo. Acércate para ver dónde se deslizan los granos.',
      ensayo:'Una cámara presiona la muestra por los lados y un pistón la carga desde arriba. Mides las presiones y la carga adicional que provoca la falla. El círculo de color representa los esfuerzos que transmiten los granos.',
      software:'Asigna c′ y φ′ al material con resistencia de Mohr-Coulomb en esfuerzos efectivos. Define por separado el agua y sus presiones. El esfuerzo aplicado a la probeta no es una propiedad del estrato.',
      lectura:(r,s) => 'Para q = ' + numero(s.q) + ' kPa, ' + (r.falla ? 'se alcanza la falla.' : 'quedan ' + n(r.qf - s.q,1) + ' kPa antes de la falla.') + ' Compara cómo cambia ese margen al subir la presión del agua. Una probeta no determina la estabilidad de todo el talud. Aquí c′ y φ′ son datos de entrada.',
      salida:(r,s) => ({texto:'c′ ' + numero(s.c) + ' kPa · φ′ ' + numero(s.phi) + '°',datos:{c:s.c,phi:s.phi}}),
      motivos:['Descuenta el agua para conocer la presión lateral entre granos.', 'Convierte el ángulo de fricción en un factor de resistencia.', 'Calcula la presión axial efectiva que agota la resistencia.', 'Compara la carga adicional aplicada con la que produce la falla.', 'Ubica el plano de deslizamiento en la probeta.', 'Interpreta el límite del círculo dibujado.']
    }
  };

  const fuentes = {
    h:'Resta los niveles de agua leídos en los tubos de entrada y salida de la columna.',
    e:'En la ficha de masa y volumen, divide el volumen de huecos por el de sólidos. Es una razón sin unidad.',
    H:'En el perfil hidráulico, resta al nivel del canal el nivel del agua del lado de salida.',
    d:'Lee en el plano la distancia desde la base hasta la punta de la barrera.',
    t:'Cuenta los años desde que se aplicó la carga según el registro de obra.',
    Hc:'Busca en el registro de sondeo la distancia entre el techo y la base de la arcilla.',
    ds:'Toma del cálculo del terraplén el aumento de presión vertical sobre la capa.',
    cv:'Toma de la curva de tiempo del edómetro la rapidez con que la arcilla pierde presión de agua. Convierte la unidad a m²/año.',
    q:'En la hoja del triaxial resta la presión lateral a la presión axial.',
    u:'Lee en el sensor de la probeta la presión del agua entre los granos.',
    s3:'Lee en el manómetro la presión lateral que ejerce la cámara.',
    phi:'En el informe de varios triaxiales lee la inclinación de la recta de resistencia en esfuerzos efectivos.',
    c:'En ese informe lee dónde la recta de resistencia corta el eje de esfuerzo cortante.',
    LL:'En el ensayo de límite líquido lee la humedad a la que el suelo pasa del estado plástico al líquido.',
    LP:'En el ensayo de límite plástico lee la humedad a la que los rollos de suelo empiezan a desmoronarse.'
  };
  function motivoMuestra(texto) {
    if (texto.startsWith('Finos')) return 'Separa los finos que pasan el tamiz 200, la grava retenida en el 4 y la arena entre ambos.';
    if (texto.startsWith('Al menos') || (texto.startsWith('Con ') && !texto.startsWith('Con saturación'))) return 'Usa la cantidad de finos para elegir el criterio de clasificación.';
    if (texto.includes('fracción gruesa') || texto.includes('iguales')) return 'Compara la masa de grava con la de arena para elegir la primera letra.';
    if (texto.startsWith('Para una buena')) return 'Decide si hay una mezcla de tamaños bien distribuida.';
    if (texto.startsWith('Bajo la línea')) return 'Ubica el punto de tu muestra en la gráfica de plasticidad.';
    if (texto.startsWith('Para un suelo fino')) return 'Usa el límite líquido para definir la segunda letra.';
    if (texto.startsWith('Para hallar e')) return 'Distingue qué propiedades requieren otra medición.';
    if (texto.startsWith('D₁₀')) return 'Lee en la curva los tamaños correspondientes al 10, 30 y 60 % que pasa.';
    if (texto.startsWith('Cu')) return 'Mide la variedad de tamaños y la forma de la curva.';
    if (texto.startsWith('IP')) return 'Halla el intervalo de humedad en que el suelo se puede moldear.';
    if (texto.startsWith('Línea A')) return 'Compara el índice de plasticidad con la frontera entre limos y arcillas.';
    if (texto.startsWith('Con saturación')) return 'Usa la humedad w y la gravedad específica Gs para estimar la proporción de huecos.';
    if (texto.startsWith('γsat')) return 'Suma el peso de los sólidos y del agua por unidad de volumen.';
    if (texto.includes('SUCS')) return 'Combina las observaciones en el Sistema Unificado de Clasificación de Suelos.';
    return 'Comprueba qué criterio se puede aplicar con tu ficha.';
  }
  function crear({est, R, orden, pintar, parar, guia, cambiarVista}) {
    let k, d, s, g, ficha, lineas, validar;
    const leccion = $('leccion');
    const ejemplos = Object.fromEntries(orden.map(id => [id,{...est[id]}]));
    const hablar = (pose, texto) => guia(d.guia[0], pose, texto);
    function barra(actual) {
      const completados = orden.filter(id => est.recorrido[id]).length;
      $('avance').textContent = completados + ' de ' + orden.length;
      $('recorrido').replaceChildren();
      for (const id of [...orden,'taller']) {
        const a = document.createElement('a');
        a.href = '#' + id;
        if (id === actual) a.setAttribute('aria-current','step');
        const titulo = document.createElement('span');
        titulo.textContent = id === 'taller' ? 'Taller →' : R[id].tab;
        a.append(titulo);
        if (est.recorrido[id]) {
          const dato = document.createElement('small');
          dato.textContent = est.recorrido[id].texto;
          a.append(dato);
        }
        $('recorrido').append(a);
      }
    }
    function datos() {
      const salida = {};
      for (const id of orden) {
        const valores = est.recorrido[id]?.datos;
        for (const campo of ['gamma','c','phi','e','ic']) {
          if (Number.isFinite(valores?.[campo])) salida[campo] = valores[campo];
        }
      }
      return salida;
    }
    function muestra(estado) {
      const p = est.pasos.muestra;
      if (p?.manual && !p.libre && p.propia) return clasificar(p.propia.pasa,p.propia.LL,p.propia.LP);
      return F.muestra(estado.m);
    }
    function abrir(id) {
      k = id;
      d = R[k];
      s = est[k];
      ficha = fichas[k];
      g = est.pasos[k] ??= {paso:0, campo:0, linea:0, libre:false, entradas:[]};
      dibujar();
    }
    function cerrar() {
      document.body.classList.remove('conGuia');
      for (const id of ['etapa','leccion','lectura','navegar','modalidad']) $(id).hidden = true;
    }
    function total() {
      if (k === 'muestra') return g.manual ? 9 : 1;
      return d.ctl.length + (k === 'consolida' ? 1 : 0);
    }
    function cambiar(sentido) {
      if (g.paso === 1) {
        if (sentido > 0 && validar && !validar()) { $('valor').focus(); return; }
        if (g.campo + sentido >= 0 && g.campo + sentido < total()) {
          g.campo += sentido;
          return dibujar(true);
        }
      }
      if (g.paso === 2 && g.linea + sentido >= 0 && g.linea + sentido < lineas.length) {
        g.linea += sentido;
        return proceso(true);
      }
      if (sentido > 0 && g.paso === 4) return $('destino').click();
      if (g.paso + sentido < 0) return;
      g.paso += sentido;
      if (g.paso === 1) {
        g.campo = sentido > 0 ? 0 : total()-1;
        if (k === 'muestra' && g.campo === 8 && g.entradas[6] == null) g.campo = 7;
      }
      if (g.paso === 2) g.linea = sentido > 0 ? 0 : Infinity;
      dibujar(true);
    }
    function modo(libre) {
      if (g.libre === libre) return;
      parar();
      g.libre = libre;
      dibujar();
    }
    $('guiado').onclick = () => modo(false);
    $('libre').onclick = () => modo(true);
    $('anterior').onclick = () => cambiar(-1);
    $('siguiente').onclick = () => cambiar(1);
    document.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat ||
          (!$('lab').contains(e.target) && e.target !== document.body) ||
          $('lab').hidden || $('navegar').hidden || $('ampliacion').open ||
          e.target.closest('input,textarea,select,[contenteditable],#vista')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        cambiar(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    function dibujar(enfocar = false) {
      validar = null;
      const paso = g.paso;
      document.body.classList.toggle('conGuia',!g.libre);
      $('modalidad').hidden = false;
      $('guiado').setAttribute('aria-pressed', !g.libre);
      $('libre').setAttribute('aria-pressed', g.libre);
      for (const id of ['etapa','leccion','navegar']) $(id).hidden = g.libre;
      $('votacion').hidden = !g.libre && paso !== 3;
      $('lectura').hidden = g.libre || paso !== 3;
      $('cifras').hidden = $('curva').hidden = !g.libre && ![1,3].includes(paso);
      leccion.replaceChildren();
      pintar();
      if (g.libre) return guia(...d.guia);
      const r = d.calc(s);
      $('tituloPaso').textContent = (paso+1) + ' de 5 · ' + etapas[paso];
      $('progreso').value = paso + 1;
      $('anterior').disabled = paso === 0;
      $('siguiente').hidden = paso === 4;
      $('destino').hidden = paso !== 4;
      $('siguiente').textContent = 'Siguiente';
      if (paso === 0) {
        hablar('saludo', $('camaras').hidden ? 'Observa la ilustración del ensayo. Puedes seguir todos los pasos sin el modelo 3D.' : ficha.inicio);
        leccion.innerHTML = parrafo(ficha.ensayo) + ($('camaras').hidden ? '' :
          parrafo('Prueba General para ver el montaje, Corte para mirar dentro y Cerca para observar el detalle. Arrastra la escena para girarla.')) +
          '<p class="pista">Avanza con Siguiente o usa ← y → fuera del modelo y de los campos.</p>';
      } else if (paso === 1) {
        datosPaso();
      } else if (paso === 2) {
        hablar('pensando','Sigue tus valores en cada renglón. Pulsa Siguiente para ver cómo se usa el resultado.');
        lineas = [...$('mano').children];
        g.linea = Math.min(g.linea,lineas.length-1);
        proceso();
      } else if (paso === 3) {
        hablar('pregunta', k === 'muestra' ? 'Para votar, compara los ejemplos A, B y C. Debajo leerás el resultado de tu selección.' : 'Elige una respuesta y revisa la explicación. Compárala con tu resultado.');
        $('lectura').innerHTML = '<h3>Tu resultado</h3>' + parrafo(ficha.lectura(r,s));
      } else {
        hablar(d.guia[0] === 'hombre' ? 'senala' : 'explica','Revisa los supuestos antes de usar el resultado. Ya guardé tu dato en el recorrido.');
        const salida = ficha.salida(r,s);
        est.recorrido[k] = salida;
        barra(k);
        leccion.innerHTML = '<h3>Qué supone el modelo</h3>' + d.lim + '<h3>En el software</h3>' + parrafo(ficha.software) +
          '<div class="llevar"><h3>Dato que te llevas</h3>' + parrafo(salida.texto) + '</div>';
        const id = orden[orden.indexOf(k)+1] || 'taller';
        $('destino').href = '#' + id;
        $('destino').textContent = (R[id]?.tab || 'Taller de modelación') + ' →';
      }
      if (paso === 0 || paso === 1) cambiarVista(paso === 0 ? 1 : 2);
      if (enfocar) {
        $('tituloPaso').focus({preventScroll:true});
        $('etapa').scrollIntoView({block:'nearest'});
      }
    }
    function proceso(enfocar) {
      const i = g.linea;
      const lista = document.createElement('ol');
      lista.id = 'operaciones';
      for (const [j, fila] of lineas.slice(0,i+1).entries()) {
        const li = document.createElement('li');
        const razon = document.createElement('p');
        razon.textContent = k === 'muestra' ? motivoMuestra(fila.textContent) :
          k === 'columna' && fila.textContent.includes('negativo') ? 'Comprueba si la fórmula sigue siendo válida.' :
          ficha.motivos[Math.min(j,ficha.motivos.length-1)];
        li.append(razon, fila.cloneNode(true));
        lista.append(li);
      }
      leccion.replaceChildren(lista);
      $('siguiente').textContent = i+1 < lineas.length ? 'Siguiente · ' + (i+1) + '/' + lineas.length : 'Siguiente';
      if (enfocar) {
        const ultimo = lista.lastElementChild;
        ultimo.tabIndex = -1;
        ultimo.focus({preventScroll:true});
        ultimo.scrollIntoView({block:'nearest'});
        $('navegar').scrollIntoView({block:'nearest'});
      }
    }
    function datosPaso() {
      if (k === 'muestra' && !g.campo) return elegir();
      if (k === 'consolida' && g.campo === d.ctl.length) {
        hablar('dato','Busca qué caras dejan escapar el agua. El camino más largo retrasa el descenso.');
        leccion.innerHTML = '<h3>Drenaje de la arcilla</h3><p>Revisa las capas vecinas en el sondeo. Elige las caras permeables que admite este modelo.</p>' +
          '<div class="op"><button id="dos">Ambas caras</button><button id="una">Solo arriba</button></div><p id="cambio"></p>';
        const elegirDrenaje = doble => {
          s.doble = doble;
          $('dos').setAttribute('aria-pressed', doble);
          $('una').setAttribute('aria-pressed', !doble);
          $('cambio').textContent = 'Camino de drenaje · ' + n(d.calc(s).Hdr) + ' m';
          pintar();
        };
        $('dos').onclick = () => elegirDrenaje(true);
        $('una').onclick = () => elegirDrenaje(false);
        elegirDrenaje(s.doble);
      } else {
        const manual = k === 'muestra', i = g.campo-1;
        const control = !manual ? d.ctl[g.campo] : i < 6 ?
          ['pasa','Pasa el tamiz N.º ' + tamices[i] + ' (' + numero(F.TAM[i]) + ' mm)',0,100,.1,1,'%'] :
          i === 6 ? ['LL','Límite líquido, LL',0,Infinity,.1,1,'%'] :
          ['LP','Límite plástico, LP',0,g.entradas[6],.1,1,'%'];
        entrada(control,manual,i);
      }
      botonEjemplo();
    }
    function botonEjemplo() {
      const b = document.createElement('button');
      b.textContent = 'Usar datos de ejemplo';
      b.className = 'ejemplo';
      b.onclick = () => {
        if (k === 'muestra') {
          const m = F.muestra(s.m);
          g.entradas = [...m.pasa,m.LL,m.LP];
          g.propia = {pasa:m.pasa.slice(),LL:m.LL,LP:m.LP};
          g.manual = true;
          g.campo = 1;
        } else {
          Object.assign(s,ejemplos[k]);
          g.campo = 0;
        }
        dibujar(true);
      };
      leccion.append(b);
    }
    function elegir() {
      hablar('dato','Elige una ficha o escribe tus mediciones. La curva muestra qué porcentaje pasa por cada tamiz.');
      leccion.innerHTML = '<h3>Origen de la muestra</h3><div class="op" id="origen">' +
        ['A · Dique','B · Base','C · Filtración','Escribe tus datos'].map(t => '<button>' + t + '</button>').join('') +
        '</div><p id="cambio"></p>';
      const botones = [...$('origen').children];
      const marcar = () => {
        botones.forEach((b,i) => b.setAttribute('aria-pressed', g.manual ? i === 3 : i === s.m));
        const r = d.calc(s);
        $('cambio').textContent = g.manual ? 'Siguiente abre el primer tamiz.' : 'Ficha ' + r.n + ' · ' + r.pasa.join(' / ') + ' % que pasa · ' + (r.LL ? 'LL ' + r.LL + ' % · LP ' + r.LP + ' %' : 'No plástica');
      };
      botones.forEach((b,i) => b.onclick = () => {
        g.manual = i === 3;
        if (g.manual) { g.campo = 1; return dibujar(true); }
        s.m = i;
        marcar();
        pintar();
      });
      marcar();
      botonEjemplo();
    }

    function entrada([clave,nombre,min,max,paso,,unidad],manual,i) {
      const porcentaje = clave === 'pasa';
      const tope = porcentaje && i ? g.entradas[i-1] : max;
      const unidadTexto = unidad || 'sin unidad';
      const intervalo = tope === Infinity ? 'Desde 0 %' : 'De ' + numero(min) + ' a ' + numero(tope) + ' ' + unidadTexto;
      const origen = porcentaje ? 'En la hoja de tamizado busca el porcentaje acumulado de masa seca que atraviesa esta abertura.' : fuentes[clave];
      const mensaje = porcentaje ? 'Escribe el porcentaje que pasa. Con una abertura menor puede bajar o mantenerse.' :
        'Escribe el valor o mueve el deslizador. Puedes usar coma o punto decimal.';
      hablar('dato',mensaje);
      leccion.innerHTML = '<div class="campo"><small>Dato ' + (manual ? i+1 : g.campo+1) + ' de ' + (manual ? 8 : total()) + '</small>' +
        '<label id="nombreDato" for="valor">' + nombre + '</label>' + parrafo(origen) +
        '<div id="intervalo">' + intervalo + (porcentaje && i ? ' · según el tamiz anterior' : '') + '</div>' +
        '<div class="par"><input id="valor" type="text" inputmode="decimal" autocomplete="off" aria-describedby="intervalo dice"><span>' + unidadTexto + '</span>' +
        '<input id="barraDato" type="range" aria-labelledby="nombreDato" aria-describedby="intervalo"></div></div><p id="cambio" role="status"></p>';
      const valor = $('valor'), barra = $('barraDato'), cambio = $('cambio');
      function mostrarCurva(completa) {
        $('cifras').hidden = $('curva').hidden = !completa;
        if (!completa) $('estado').textContent = 'Referencia · muestra ' + F.muestra(s.m).n;
      }
      const inicial = manual ? g.entradas[i] : s[clave];
      valor.value = inicial == null ? '' : numero(inicial);
      barra.min = min;
      barra.max = tope === Infinity ? Math.max(100,inicial || 0) : tope;
      barra.step = 'any';
      barra.disabled = min === tope;
      barra.value = inicial ?? min;
      function error(texto) {
        hablar('pensando',texto);
        valor.setAttribute('aria-invalid','true');
        cambio.textContent = 'Corrige este dato para continuar. Se conserva la última vista válida.';
        return false;
      }
      validar = () => {
        const v = decimal(valor.value);
        if (v === null) return error(valor.value.trim() ? 'Usa solo un número, con coma o punto decimal.' : 'Falta este dato. Escríbelo o mueve el deslizador.');
        if (v < min || v > tope) return error(porcentaje && i && v > tope ?
          'La curva no puede subir. Escribe como máximo ' + numero(tope) + ' %.' :
          'El valor está fuera del intervalo. ' + intervalo + '.');
        if (valor.getAttribute('aria-invalid') === 'true') hablar('dato',mensaje);
        valor.setAttribute('aria-invalid','false');
        if (tope === Infinity) barra.max = Math.max(100,v);
        barra.value = v;
        if (manual) {
          g.entradas[i] = v;
          const p = g.entradas.slice(0,6);
          const completa = p.length === 6 && Array.from(p).every((x,j) => Number.isFinite(x) && (!j || x <= p[j-1]));
          if (completa) {
            const [LL, LP] = g.entradas.slice(6);
            g.propia = {pasa:p, LL:LL ?? null, LP:LP <= LL ? LP : null};
          } else g.propia = null;
          const r = completa ? d.calc(s) : null;
          cambio.textContent = (porcentaje ? 'Retenido aquí · ' + numero(tope-v) + ' %' : clave + ' · ' + numero(v) + ' %') +
            (r ? ' · ' + (r.aviso || 'SUCS · ' + r.clase) : ' · Vista de referencia hasta completar la curva.');
        } else {
          s[clave] = v;
          const r = d.calc(s);
          const indice = {e:k === 'columna' ? 2 : 1,u:0,s3:0,c:1,phi:1,q:2,cv:2}[clave] ?? 0;
          const [resultado,etiqueta] = d.cifras(r)[indice];
          cambio.textContent = d.estado(r) + ' · ' + resultado + ' ' + etiqueta;
        }
        pintar();
        if (manual) mostrarCurva(!!g.propia);
        return true;
      };
      valor.oninput = validar;
      valor.onkeydown = e => {
        if (e.key === 'Enter') { e.preventDefault(); cambiar(1); }
      };
      barra.oninput = () => {
        const ajustado = min + Math.round((+barra.value - min) / paso) * paso;
        valor.value = numero(Math.min(tope, +barra.value === tope ? tope : ajustado));
        validar();
      };
      barra.onkeydown = e => {
        const dir = {ArrowRight:1,ArrowUp:1,ArrowDown:-1,ArrowLeft:-1}[e.key];
        if (!dir) return;
        e.preventDefault();
        valor.value = numero(Math.max(min,Math.min(tope,+barra.value + dir*paso)));
        validar();
      };
      if (inicial != null) validar();
      else {
        cambio.textContent = 'La vista conserva la última referencia hasta que completes los datos.';
        if (manual) mostrarCurva(!!g.propia);
      }
      if (clave === 'LL') {
        const opciones = document.createElement('div');
        opciones.className = 'op';
        for (const np of [true,false]) {
          const b = document.createElement('button');
          b.textContent = np ? 'La ficha indica no plástico (NP)' : 'No tengo los límites';
          b.onclick = () => {
            g.entradas[6] = g.entradas[7] = np ? 0 : null;
            g.propia.LL = g.propia.LP = g.entradas[6];
            g.paso = 2;
            g.linea = 0;
            dibujar(true);
          };
          opciones.append(b);
        }
        leccion.append(opciones);
      }
    }
    return {abrir,cerrar,barra,datos,muestra};
  }
  window.Guia = {fichas,fuentes,crear,clasificar,nombre,manoMuestra,numero};
})(typeof module !== 'undefined' && module.exports ? require('./fisica.js') : Fisica);

