// Lo que se dice y se muestra en cada momento de la partida. [imagen, quién, pose, texto, fórmula]
window.GUION = {
  apertura: [
    ['casos/dique2.jpg', 'mujer', 'explica', 'Atlántico, diciembre de 2010. Bajo esta agua hay una vía.'],
    ['caso_corte', 'hombre', 'senala', 'Un dique de tierra, con una vía encima, separaba el Canal del Dique de los pueblos. La Niña trajo una creciente extraordinaria.'],
    ['caso_general', 'mujer', 'pensando', 'El 30 de noviembre, en Santa Lucía, el dique se rompió. La Gobernación contó 35.176 hectáreas inundadas.'],
    ['caso_cerca', 'hombre', 'pregunta', 'La justicia habló de la creciente. Pero no hallamos un informe público que pruebe cómo falló el suelo. Esa es tu pregunta.']
  ],
  // Ensayo físico: [grupo, qué ensayos hacer, imagen, campos [clave, nombre, unidad, mín, máx]]
  pagina: 'https://jaydravidsds.github.io/laboratorio-geotecnia/',
  real: [
    ['Qué suelo es', 'Humedad, gravedad específica, límites, hidrometría y peso unitario', 'tamices_general', [['clase', 'Clasificación SUCS', '', 0, 0], ['Gs', 'Gravedad específica, Gs', '', 2, 3.5], ['e', 'Relación de vacíos, e', '', .1, 5], ['gamma', 'Peso unitario, γ', 'kN/m³', 10, 26]]],
    ['Cómo pasa el agua', 'Permeabilidad, en el equipo del laboratorio. La página todavía no la calcula', 'columna_general', [['k', 'Permeabilidad, k', 'm/s', 0, 1]]],
    ['Cuánto se comprime', 'Consolidación', 'consolida_general', [['Cc', 'Índice de compresión, Cc', '', 0, 10], ['cv', 'Coeficiente de consolidación, cv', 'm²/año', 0, 1000]]],
    ['Cuánto resiste', 'Corte directo o triaxial', 'triaxial_general', [['c', 'Intercepto de cohesión, c′', 'kPa', 0, 200], ['phi', 'Ángulo de fricción, φ′', '°', 0, 50]]]
  ],
  niveles: ['muestra', 'columna', 'dique', 'consolida', 'falla'],
  muestra: { nombre: 'Clasificación', gana: 'Qué suelo es', img: 'tamices_general',
    teoria: [
      ['tamices_general', 'mujer', 'explica', 'Un suelo es una mezcla de granos. Para saber cuál es, lo pasamos por tamices: mallas cada vez más finas.'],
      ['tamices_cerca', 'hombre', 'senala', 'Cada malla retiene los granos más grandes que su abertura. Pesas lo que queda y calculas qué porcentaje pasa.', '% que pasa = 100 − % retenido acumulado'],
      ['suelos_granos', 'mujer', 'explica', 'Arena, limo y arcilla. No solo cambia el tamaño: la arcilla son láminas diminutas que guardan agua entre ellas.'],
      ['suelos_granos', 'hombre', 'dato', 'Si hay finos, medimos con cuánta agua cambia su consistencia: límite líquido y límite plástico. La resta dice qué tan plástico es.', 'IP = LL − LP']
    ],
    problema: ['mujer', 'pregunta', 'Hay tres muestras: A del cuerpo del dique, B de su base y C de la boca de una filtración.', '¿Cuál es una arena limpia y uniforme, la primera sospechosa de dejarse arrastrar?'],
    inicio: { m: 0 },
    pasos: [
      { haz: s => { s.m = 0; }, vista: 0, quien: 'mujer', pose: 'dato', txt: 'Muestra A, del cuerpo del dique. Mira en qué tamiz se queda y cuántos finos tiene.', cifras: 1 },
      { haz: s => { s.m = 1; }, vista: 0, quien: 'mujer', pose: 'dato', txt: 'Muestra B, de la base. Compárala con la anterior.', cifras: 1 },
      { haz: s => { s.m = 2; }, vista: 0, quien: 'mujer', pose: 'dato', txt: 'Muestra C, de la boca de la filtración. Casi todo se queda en los mismos tamices.', cifras: 1 },
      { pregunta: 1, quien: 'hombre', pose: 'pregunta', txt: 'Ya viste las tres. ¿Cuál es la arena limpia y uniforme?' },
      { calculo: 1 }, { grafica: 1, quien: 'mujer', pose: 'explica', txt: 'Esta es la curva granulométrica. Si cae casi vertical, los granos son del mismo tamaño.' }
    ],
    dato: r => [r.clase, 'arena mal gradada'], llevas: 'Una arena limpia y uniforme deja pasar el agua y no tiene plasticidad que la sujete. Es sospechosa, pero el tamizado solo no prueba que se erosionó.' },
  columna: { nombre: 'Columna de arena', gana: 'Cuándo flota', img: 'columna_general',
    teoria: [
      ['poros_quieta', 'mujer', 'explica', 'Así se ve una arena por dentro. Los granos se apoyan unos en otros. Los puntos naranja son sus contactos.'],
      ['poros_quieta_cerca', 'hombre', 'senala', 'El peso baja por esos contactos. Lo que cargan los granos se llama esfuerzo efectivo; el resto lo carga el agua.', 'σ′ = σ − u'],
      ['video:arena_flota.mp4', 'mujer', 'pensando', 'Si el agua sube, empuja los granos hacia arriba. Mira los contactos: pierden fuerza hasta desaparecer.'],
      ['poros_flota', 'hombre', 'dato', 'Ese punto es el gradiente crítico. El esfuerzo efectivo llega a cero y la arena pierde su resistencia.', 'i crítico = (Gs − 1) / (1 + e)']
    ], repaso: 1,
    problema: ['hombre', 'pregunta', 'Llevamos la arena de la filtración a una columna de 1 m. Está suelta: su relación de vacíos es e = 0,80.', '¿Cuánto hay que subir el depósito para que la arena empiece a flotar?'],
    inicio: { h: 0, e: .65 },
    pasos: [
      { vista: 0, quien: 'mujer', pose: 'explica', txt: 'Este es el montaje. El agua baja del depósito y entra por debajo de la arena. Arrastra para girarlo.' },
      { ctl: 'e', vista: 0, meta: s => s.e === .8, quien: 'hombre', pose: 'dato', txt: 'Primero prepara la arena. Pon la relación de vacíos en 0,80.', ayuda: 'Mueve hasta 0,80. Más suelta significa más huecos.' },
      { ctl: 'h', vista: 0, reto: 1, quien: 'mujer', pose: 'explica', txt: 'Ahora sube el depósito, despacio. Detente justo cuando la casa se hunda.', ayuda: 'Está cerca de 0,92 m. Busca el primer valor en que flota.', cifras: 1 },
      { calculo: 1 }, { grafica: 1, quien: 'hombre', pose: 'explica', txt: 'El peso total no cambió. Cambió quién lo carga: ahora todo lo lleva el agua.' }
    ],
    dato: r => [r.ic.toFixed(2).replace('.', ','), 'gradiente crítico'], llevas: 'Si en algún punto del dique el agua sube con ese gradiente, la arena se suelta. Falta saber si el agua llega con tanta fuerza.' },
  dique: { nombre: 'Filtración', gana: 'Por dónde sale el agua', img: 'dique_general',
    teoria: [
      ['dique_general', 'mujer', 'explica', 'El agua del canal busca salida. Una parte pasa por debajo del dique.'],
      ['dique_corte', 'hombre', 'senala', 'Las líneas azules son su camino. Las blancas unen puntos con la misma carga. Juntas forman la red de flujo.'],
      ['dique_corte', 'mujer', 'dato', 'El agua pierde carga mientras avanza. Lo que pierde por cada metro se llama gradiente.', 'i = Δh / L'],
      ['dique_salida', 'hombre', 'pensando', 'El punto delicado es la salida. Si allí el gradiente llega al crítico, la arena hierve y el agua empieza a llevársela.', 'FS = i crítico / i de salida']
    ],
    problema: ['mujer', 'pregunta', 'El canal sube a 5 m. Para alargar el camino del agua puedes enterrar una pared al pie del dique: la tablestaca.', '¿Cuál es la tablestaca más corta que deja un factor de seguridad de 3 o más?'],
    inicio: { H: 3, d: .5, e: .65 },
    pasos: [
      { vista: 0, quien: 'hombre', pose: 'explica', txt: 'El canal está a la izquierda y el pueblo a la derecha. Los puntos que se mueven son el agua.' },
      { ctl: 'H', vista: 0, meta: s => s.H === 5, quien: 'mujer', pose: 'dato', txt: 'Sube el canal a 5 m y mira la salida.', ayuda: 'Llévalo a 5,0 m.', cifras: 1 },
      { ctl: 'd', vista: 1, reto: 1, quien: 'hombre', pose: 'senala', txt: 'Ahora alarga la tablestaca hasta que el factor de seguridad llegue a 3. Ni un paso de más.', ayuda: 'Busca el primer valor en que el factor pasa de 3. Prueba entre 2 y 5 m.', cifras: 1 },
      { calculo: 1 }, { grafica: 1, quien: 'mujer', pose: 'explica', txt: 'Bajo el dique la carga cae poco a poco. Lo que queda al llegar a la tablestaca se pierde en la salida.' }
    ],
    dato: r => [r.FS.toFixed(2).replace('.', ','), 'factor de seguridad a la salida'], llevas: 'Alargar el camino protege la salida. Pero una tubería enterrada sería un atajo, y este modelo no la incluye.' },
  consolida: { nombre: 'Consolidación', gana: 'Cuánto baja y cuándo', img: 'consolida_general',
    teoria: [
      ['consolida_general', 'hombre', 'pregunta', 'Un terraplén sobre arcilla blanda. ¿Baja de una vez? No. Puede tardar años.'],
      ['arcilla_antes', 'mujer', 'explica', 'Por dentro, la arcilla son láminas con agua en medio. Recién cargada, el agua sostiene el peso nuevo.'],
      ['arcilla_despues', 'mujer', 'explica', 'El agua sale despacio. Las láminas se acercan y la capa baja. Eso es consolidación.', 'U = asentamiento hoy / asentamiento final'],
      ['consolida_corte', 'hombre', 'dato', 'Los tubos muestran la presión del agua. En el centro tarda más en bajar, porque el camino de salida es más largo.', 'Tv = cv · t / Hdr²']
    ], repaso: 1,
    problema: ['mujer', 'pregunta', 'Van a realzar un dique sobre 6 m de arcilla. Debajo hay roca: el agua solo puede salir por arriba.', '¿En qué año se completa el 90 % del asentamiento?'],
    inicio: { t: 0, Hc: 6, cv: 2, ds: 60, doble: true },
    pasos: [
      { vista: 0, quien: 'mujer', pose: 'explica', txt: 'Acaban de poner la carga. El agua de los tubos está alta: todavía sostiene el peso.' },
      { drenaje: 1, vista: 0, meta: s => !s.doble, quien: 'hombre', pose: 'dato', txt: 'Debajo hay roca. Cambia el drenaje para que el agua salga solo por arriba.', ayuda: 'Toca «Solo por arriba».' },
      { ctl: 't', vista: 0, reto: 1, quien: 'mujer', pose: 'explica', txt: 'Deja pasar el tiempo. Detente en el primer año en que se llega al 90 %.', ayuda: 'Con drenaje simple tarda cuatro veces más que con doble. Busca cerca de los 15 años.', cifras: 1 },
      { calculo: 1 }, { grafica: 1, quien: 'hombre', pose: 'explica', txt: 'Al principio baja rápido y luego cada vez más lento. La línea gris es la misma arcilla drenando por los dos lados.' }
    ],
    dato: r => [(r.Sf * 100).toFixed(0) + ' cm', 'asentamiento final'], llevas: 'La corona baja con los años. Si nadie la vuelve a levantar, el dique queda más bajo que el día en que se diseñó.' },
  falla: { nombre: 'Triaxial', gana: 'Cuánto resiste', img: 'triaxial_general',
    teoria: [
      ['triaxial_general', 'hombre', 'explica', 'Esta es la cámara triaxial. El agua aprieta la probeta por los lados y un pistón la carga desde arriba.'],
      ['corte_antes', 'mujer', 'explica', 'Por dentro, la carga baja por cadenas de granos: las naranja. Los demás las sostienen de lado.'],
      ['corte_despues', 'mujer', 'pensando', 'Si la carga crece demasiado, los granos ruedan y se deslizan en una banda delgada. Eso es la falla.'],
      ['triaxial_cerca', 'hombre', 'dato', 'La resistencia depende de cuánto se aprietan los granos. Si sube la presión del agua, se aprietan menos.', 'τ = c′ + σ′ · tan φ′']
    ], repaso: 1,
    problema: ['hombre', 'pregunta', 'Una probeta del talud está en la cámara a 150 kPa. Tiene φ′ = 30° y c′ = 0. Le ponemos 200 kPa de carga y aguanta.', 'Sin tocar la carga, ¿con qué presión de agua se rompe?'],
    inicio: { s3: 150, u: 0, q: 0, phi: 30, c: 0 },
    pasos: [
      { vista: 0, quien: 'hombre', pose: 'explica', txt: 'La probeta está lista. Las flechas azules la aprietan por los lados.' },
      { ctl: 'q', vista: 0, meta: s => s.q === 200, quien: 'mujer', pose: 'dato', txt: 'Baja el pistón hasta 200 kPa. La muestra aguanta.', ayuda: 'Llévalo a 200 kPa.', cifras: 1 },
      { ctl: 'u', vista: 0, reto: 1, quien: 'hombre', pose: 'senala', txt: 'No toques la carga. Sube solo la presión del agua, como cuando se infiltra en el talud.', ayuda: 'Se rompe cuando el confinamiento efectivo baja a 100 kPa.', cifras: 1 },
      { calculo: 1 }, { grafica: 1, quien: 'mujer', pose: 'explica', txt: 'Es el círculo de Mohr. No creció: se movió a la izquierda hasta tocar la recta de resistencia.' }
    ],
    dato: (r, s) => ['φ′ = ' + s.phi + '°', 'c′ = ' + s.c + ' kPa'], llevas: 'El mismo talud, con la misma carga, puede fallar solo porque subió el agua. Con estos datos ya puedes armar el modelo.' }
};
