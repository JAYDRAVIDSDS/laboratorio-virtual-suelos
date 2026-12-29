/* Tu primer modelo · asistente local. El cálculo independiente está en talud.js. */
(function () {
  'use strict';
  const pasos = [
    ['Pregunta','mujer-saludo','¿Puede una parte del talud deslizarse hacia el pie? Sigue los pasos y compara lo que mueve la masa con lo que la frena.'],
    ['Geometría','hombre-senala','Selecciona una medida y busca su trazo en el dibujo. Cambia el valor para ver qué parte del perfil se modifica.'],
    ['Suelo','mujer-dato','Elige datos que representen el mismo suelo y las mismas condiciones. Abre cada explicación para identificar el ensayo que necesitas.'],
    ['Agua','hombre-pregunta','¿Qué ocurre si sube el nivel del agua? Mueve el control y observa dónde quedaría la línea azul.'],
    ['Calcular','mujer-pensando','Imagina varias superficies curvas por las que podría deslizarse el suelo. Pulsa Calcular para buscar la que ofrece menos margen.'],
    ['Por dentro','hombre-explica','Cada franja vertical es una dovela. Toca una en el dibujo y sigue su peso hasta la suma final.'],
    ['Interpreta','mujer-pregunta','¿Qué dato convendría medir con más cuidado? Compara los cambios del factor de seguridad antes de sacar conclusiones.']
  ];
  const campos = {
    H:['Altura H','m',.5,100,'Mide el desnivel vertical entre el pie y la corona.'],
    m:['Inclinación m : 1','',.5,5,'Escribe la distancia horizontal por cada metro vertical. Un valor mayor da una cara más tendida.'],
    gamma:['Peso unitario γ','kN/m³',10,30,'En el ensayo de fases, divide el peso total de la muestra por su volumen total, incluidos los vacíos. Usa el peso unitario del estado que vas a representar.'],
    c:['Cohesión efectiva c′','kPa',0,200,'En corte directo o triaxial, ajusta la envolvente de falla en esfuerzos efectivos. El corte de la recta con el eje de resistencia es c′.'],
    phi:['Ángulo de fricción φ′','°',0,55,'Usa corte directo o triaxial en esfuerzos efectivos. La pendiente de la envolvente de falla es tan φ′. Ingresa el ángulo en grados.']
  };
  const metodos = {bishop:'Bishop simplificado',fellenius:'Fellenius (ordinario)'};
  const dec = (x,n=2) => x.toFixed(n).replace('.',',');
  const num = x => String(+x.toFixed(6)).replace('.',',');
  const leer = s => /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(String(s).trim()) ?
    Number(String(s).trim().replace(',','.')) : NaN;
  const boton = (id,t,cl='') => `<button type="button" id="tm-${id}" class="${cl}">${t}</button>`;
  const tabla = (titulo,cols,filas) => `<div class="tm-tabla" role="region" aria-label="${titulo}" tabindex="0">
    <table><caption>${titulo}</caption><thead><tr>${cols.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead>
    <tbody>${filas.map(f=>`<tr>${f.map((v,i)=>i ? `<td>${v}</td>` : `<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  // El perfil usa la misma escala en ambos ejes. Los cortes del arco son a y b.
  function perfil(p,circulo,paso,activo,elegida,prueba) {
    const {H,m,seco,N} = p, B=H*m, hw=Math.min(p.hw,H);
    const suelo = x => Math.min(H,Math.max(0,x/m));
    const C = circulo;
    const min = Math.min(-.38*H,(C ? C.a : 0)-.12*H);
    const max = Math.max(B+.38*H,(C ? C.b : B)+.12*H);
    const dx = C ? Math.max(0,C.a-C.xc,C.xc-C.b) : 0;
    const fondo = C ? Math.min(-.25*H,C.yc-Math.sqrt(C.R**2-dx**2)-.1*H) : -.25*H;
    const k = Math.min(416/(max-min),200/(H-fondo));
    const X = x => 243+(x-(min+max)/2)*k, Y = y => 155+((H+fondo)/2-y)*k;
    const pie=X(0), corona=X(B), bajo=Y(0), alto=Y(H);
    const xy=(x,y)=>`${X(x)},${Y(y)}`;
    const sueloD=`M0,${bajo} H${pie} L${corona},${alto} H540`;
    const linea=(d,color,ancho=2,extra='')=>`<path d="${d}" stroke="${color}" stroke-width="${ancho}" fill="none" ${extra}/>`;
    const rot=(x,y,t,f='#02475B',pos='middle')=>`<text x="${x}" y="${y}" text-anchor="${pos}" fill="${f}">${t}</text>`;
    const dim = (id,d,x,y,t) => {
      const edita=paso===1 && activo===id, color=edita?'#671144':'#0F4A70';
      return linea(d,color,edita?4:1.8)+rot(x,y,t,color);
    };
    let arcos = '';
    if (C) {
      const {xc,yc,R,a,b}=C;
      const base=x=>yc-Math.sqrt(Math.max(0,R*R-(x-xc)**2));
      const arco=z=>`A${R*k},${R*k} 0 0 0 ${xy(z,base(z))}`;
      for (let i=0; i<N && !prueba; i++) {
        const x=a+(b-a)*i/N,z=a+(b-a)*(i+1)/N;
        const borde=[0,B].filter(v=>v>x && v<z).reverse().map(v=>'L'+xy(v,suelo(v))).join('');
        const sel=paso===5 && i===elegida;
        arcos+=`<path d="M${xy(x,base(x))}${arco(z)} L${xy(z,suelo(z))}${borde} L${xy(x,suelo(x))} Z"
          data-dovela="${i}" fill="${sel?'#D74B0A':'#94B43B'}" fill-opacity="${sel ? .85 : .23}"
          stroke="${sel?'#671144':'#02475B'}" stroke-width="${sel?2:.85}"><title>Dovela ${i+1}</title></path>`;
        if (sel) arcos+=linea(`M${X((x+z)/2)},${Y(suelo((x+z)/2))-8}v-16`,'#671144',4);
      }
      arcos+=linea(`M${xy(a,base(a))}${arco(b)}`,'#671144',4,'pointer-events="none"');
    }
    const aguaD=`M0,${bajo} H${pie} L${xy(B,hw)} H540`;
    const yDim=alto-28, xDim=486;
    const flechaX=(pie+corona)/2, flechaY=(alto+bajo)/2-22;
    return `<svg viewBox="0 0 540 316" role="img" aria-label="Perfil del talud. Altura ${num(H)} m, horizontal ${num(B)} m. ${seco?'Seco':'Nivel de agua '+num(hw)+' m'}. El movimiento va hacia la izquierda.${paso===5?' Dovela '+(elegida+1)+' seleccionada.':''}">
      <defs><pattern id="tm-grano" patternUnits="userSpaceOnUse" width="23" height="19"><path d="M2 5h4m9 9h3" stroke="#697F2A" opacity=".35" stroke-width="1.7"/></pattern></defs>
      <path d="${sueloD} V316 H0Z" fill="#f2f5e9"/><path d="${sueloD} V316 H0Z" fill="url(#tm-grano)"/>
      ${seco?'':`<path d="${aguaD} V316 H0Z" fill="#0F4A70" opacity=".1"/>`}
      ${linea(sueloD,'#697F2A',5)}${arcos}
      ${seco?'':linea(aguaD,'#0F4A70',3,'stroke-dasharray="9 4" pointer-events="none"')}
      ${dim('m',`M${pie},${yDim+7}v-14m0,7H${corona}v-7m0,7v7`,flechaX,yDim-10,`${num(B)} m`)}
      ${dim('H',`M${xDim-7},${alto}h14m-7,0V${bajo}h-7m7,0h7`,xDim,(alto+bajo)/2+6,`H ${num(+H.toFixed(2))} m`)}
      ${rot(Math.max(23,pie-19),bajo-12,'Pie')}
      ${rot(Math.min(corona+44,485),alto-9,'Corona')}
      <g transform="translate(${flechaX-11},${flechaY}) rotate(${-Math.atan(1/m)*180/Math.PI})">
        <path d="M35 0H-30m12 -10 -12 10 12 10" fill="none" stroke="#D74B0A" stroke-width="5" stroke-linejoin="round"/>
      </g>
      ${rot(18,297,`${num(m)} : 1`,'#02475B','start')}
      ${rot(522,297,seco?'Seco':`Agua · ${num(hw)} m`,'#0F4A70','end')}
    </svg>`;
  }

  function fuerzas(d) {
    // Ejes locales de la base: tangente ascendente y normal hacia el suelo superior.
    function vector(x,y,dx,dy,t,color) {
      const ang=Math.atan2(dy,dx)*180/Math.PI;
      return `<g transform="translate(${x},${y}) rotate(${ang})"><path d="M0 0H58m-10 -6 10 6-10 6" stroke="${color}" stroke-width="3" fill="none"/></g>
        <text x="${x+dx*75}" y="${y+dy*75+5}" text-anchor="middle" fill="${color}">${t}</text>`;
    }
    const a=d.alpha*Math.PI/180, co=Math.cos(a),si=Math.sin(a);
    const dir=Math.sign(d.T), normal=d.Np<0?-1:1, res=d.S<0?-1:1;
    // Separar el peso del detalle de la base para que las etiquetas no se
    // tapen ni siquiera cuando S y T apuntan en la misma dirección.
    return `<svg viewBox="0 0 330 222" role="img" aria-label="Peso vertical, reacción normal efectiva y empuje de agua perpendiculares a la base, resistencia y componente del peso tangenciales. Flechas sin escala.">
      <path d="M${60-42*co} 30H${60+42*co}V${157-42*si}L${60-42*co} ${157+42*si}Z" fill="#f2f5e9" stroke="#697F2A" stroke-width="2"/>
      ${vector(60,46,0,1,'W','#212529')}
      <path d="M${220-92*co} ${111+92*si}L${220+92*co} ${111-92*si}" stroke="#212529" stroke-width="2"/>
      ${vector(220-18*co,111+18*si,-si*normal,-co*normal,'N′','#02475B')}
      ${d.u?vector(220+18*co,111-18*si,-si,-co,'U','#0F4A70'):''}
      ${d.S?vector(220-12*si,111-12*co,co*res,-si*res,'S','#671144'):''}
      ${dir?vector(220+12*si,111+12*co,-co*dir,si*dir,'T','#963405'):''}
    </svg>`;
  }

  function detalle(p,r,i) {
    const d=r.dovelas[i], {x,b,h,l,alpha,W,u,Np,S,T,ma}=d;
    const tan=Math.tan(p.phi*Math.PI/180), f=v=>dec(v,4);
    const a=dec(alpha)+'°', F=f(r.bishop), t=f(tan);
    const agua=p.hw*Math.max(0,Math.min(1,x/(p.H*p.m)));
    const {xc,yc,R,a:izq,b:der}=r.circulo;
    return `<h4>Dovela ${i+1} de ${p.N} · x = ${dec(x)} m</h4>
      <div class="tm-fuerzas">${fuerzas(d)}
        <p>W es el peso. N′ es la reacción efectiva y U el empuje del agua. S es la resistencia disponible y T la parte del peso paralela a la base. Flechas sin escala.</p></div>
      <p>El ancho b es igual para todas. Medimos la altura h y el ángulo α en el centro de cada franja. Si α es negativo, T resta al movimiento hacia el pie.</p>
      <details><summary>Del círculo a la dovela</summary>
        <p>Dividimos la distancia horizontal entre los extremos del arco por el número de dovelas. El pie es el origen.</p>
        <p>b = (${f(der)} − (${f(izq)})) / ${p.N} ≈ ${f(b)} m</p>
        <p>La base está en la mitad inferior del círculo. Si su centro es (x<sub>c</sub>, y<sub>c</sub>) y su radio es R, usamos el teorema de Pitágoras.</p>
        <p>y = y<sub>c</sub> − √(R² − (x − x<sub>c</sub>)²)<br>
        y ≈ ${f(yc)} − √(${f(R)}² − (${f(x)} − (${f(xc)}))²) ≈ ${f(d.y)} m</p>
        <p>h = cota del terreno − y<br>h ≈ ${f(d.y+h)} − (${f(d.y)}) ≈ ${f(h)} m</p>
        <p>La base es tangente al arco. Calculamos su ángulo con la horizontal.<br>
        α = arcsen((x − x<sub>c</sub>) / R)<br>α ≈ arcsen((${f(x)} − (${f(xc)})) / ${f(R)}) ≈ ${a}</p>
      </details>
      <ol class="tm-cuentas">
        <li>Longitud de base ℓ ≈ b / cos α<br>${f(b)} / cos(${a}) ≈ <b>${f(l)} m</b></li>
        <li>Peso W = γ · b · h<br>${num(p.gamma)} × ${f(b)} × ${f(h)} ≈ <b>${f(W)} kN</b></li>
        <li>Presión u = γ<sub>w</sub> · altura de agua<br>${p.seco?'Seco':`9,81 × máx(0, ${f(agua)} − (${f(d.y)}))`} ≈ <b>${f(u)} kPa</b><br>
          U = u · ℓ ≈ ${f(u*l)} kN</li>
        ${p.metodo==='bishop'?`<li>Corrección de Bishop al converger<br>mα = cos α + sen α · tan φ′ / FS<br>
          cos(${a}) + sen(${a}) × ${t} / ${F} ≈ <b>${f(ma)}</b></li>
          <li>N′ = (W − u·b − c′·b·tan α / FS) / mα<br>
          (${f(W)} − ${f(u)} × ${f(b)} − ${num(p.c)} × ${f(b)} × tan(${a}) / ${F}) / ${f(ma)} ≈ <b>${f(Np)} kN</b></li>`:
          `<li>N′ = W · cos α − U<br>${f(W)} × cos(${a}) − ${f(u*l)} ≈ <b>${f(Np)} kN</b></li>`}
        <li>Resistencia S = c′ · ℓ + N′ · tan φ′<br>${num(p.c)} × ${f(l)} + (${f(Np)}) × ${t} ≈ <b>${f(S)} kN</b></li>
        <li>Componente actuante T = W · sen α<br>${f(W)} × sen(${a}) ≈ <b>${f(T)} kN</b></li>
      </ol>`;
  }

  function interior(p,r,i) {
    const sumS=r.dovelas.reduce((s,d)=>s+d.S,0);
    return `<label for="tm-elegir">Elige una dovela de izquierda a derecha</label>
      <input id="tm-elegir" type="range" min="1" max="${p.N}" value="${i+1}">
      <div id="tm-detalle">${detalle(p,r,i)}</div>
      <h4>Del corte al círculo</h4>
      <p>El peso gira la masa alrededor del centro. Al sumar momentos, el radio común se cancela. Usamos un metro de espesor y calculamos con valores sin redondear.</p>
      <p class="tm-nota">FS = ΣS / ΣT ≈ ${dec(sumS,3)} / ${dec(r.sumT,3)} = <b>${dec(r.FS,4)}</b></p>
      <details><summary>Tabla de las ${p.N} dovelas</summary>
      <p>Longitudes en m, α en grados, u en kPa y fuerzas en kN. El origen está en el pie. Desplaza la tabla para ver todas las columnas.</p>
      ${tabla(metodos[p.metodo],['N.º','x','b','h','α','W','u','N′','S','T'],
        r.dovelas.map((d,j)=>[j+1,...['x','b','h','alpha','W','u','Np','S','T'].map(k=>dec(d[k],3))]))}</details>
      <details><summary>Iteraciones de Bishop · ${r.iteraciones.length}</summary>
      <p>Bishop equilibra cada dovela en vertical y omite el corte entre dovelas. Como mα depende del FS, empezamos con 1 y usamos cada salida como nueva entrada. Fellenius omite las fuerzas entre dovelas y calcula directamente.</p>
      <p>FS siguiente = Σ[(c′·b + (W − u·b)·tan φ′) / mα] / ΣT. Si mα ≤ 0,2 se descarta el círculo.</p>
      ${tabla('Bishop en el mismo círculo',['Paso','FS entrada','ΣS (kN)','FS salida','Cambio absoluto'],
        r.iteraciones.map(v=>[v.paso,dec(v.entrada,9),dec(v.sumB,4),dec(v.salida,9),dec(v.cambio,9)]))}
      <p>Terminamos cuando los cambios absoluto y relativo son como máximo 0,00000001. Si φ′ es cero, la resistencia es independiente del FS y basta una pasada.</p></details>`;
  }

  function sensibilidad(p,r) {
    const tan=Math.tan(p.phi*Math.PI/180);
    const casos=[
      ['c′',k=>({c:p.c*k})],
      ['tan φ′',k=>({phi:Math.atan(tan*k)*180/Math.PI})],
      ['Nivel de agua',k=>({hw:p.seco?0:p.hw*k})]
    ];
    let maximo=0, nombre='', limitado=false;
    const filas=casos.map(([titulo,cambiar])=>[titulo,...[.9,1.1].map(k=>{
      const q={...p,...cambiar(k)};
      if (q.hw>q.H) { limitado=true; return 'Supera H'; }
      const otro=window.Talud.buscar(q);
      if (!otro) { limitado=true; return 'Sin solución'; }
      const dif=otro.FS-r.FS;
      if (Math.abs(dif)>maximo) { maximo=Math.abs(dif); nombre=titulo; }
      return `${dec(otro.FS,4)}<br>(${dif>0?'+':''}${dec(dif,4)})`;
    })]);
    return `<h4>¿Qué dato pesa más?</h4>
      <p>Repetimos la búsqueda variando un dato a la vez. Cada celda muestra el FS y, entre paréntesis, su cambio frente al original.</p>
      ${tabla('Sensibilidad del FS',['Dato','−10 %','+10 %'],filas)}
      <p class="tm-nota">${maximo>1e-8?`El mayor cambio absoluto entre los casos calculados corresponde a <b>${nombre}</b> (${dec(maximo,4)} de FS).`:'Los cambios calculados son despreciables.'}</p>
      <p>Variamos la tangente del ángulo, no los grados. Un dato en cero sigue en cero.${p.seco?' En seco se mantiene u = 0.':''}${limitado?' Se excluyen del contraste los casos sin solución o con agua por encima de la corona.':''}</p>`;
  }

  function lectura(p,r) {
    const F=r.FS;
    const sentido=F<1?'En este arco, la resistencia calculada no alcanza para equilibrar el movimiento.':
      F>1?'En este arco, la resistencia calculada supera lo que impulsa el movimiento.':'La resistencia y la demanda están equilibradas.';
    return `<div class="tm-resultado"><strong>FS = ${dec(F,2)}</strong><p>${sentido}
      ${dec(F,1)==='1,0'?'Está cerca de 1 al redondear a un decimal. Revisa si los cambios de la tabla invierten la conclusión.':''}</p></div>
      <p>Con FS menor que 1 falta resistencia. En 1 se alcanza el equilibrio límite. Un valor mayor que 1 indica un margen en el modelo.</p>
      ${sensibilidad(p,r)}
      <h4>Qué no dice el modelo</h4>
      <p>El mínimo solo cubre los círculos probados. Suponemos un suelo homogéneo, peso unitario constante y agua simplificada. No predice cuándo fallaría, cuánto se deformaría ni si habría erosión interna. Tampoco comprueba la seguridad de una obra.</p>
      <h4>Contrasta</h4>
      <p>En otro programa usa la misma geometría, agua, suelo, método y número de dovelas. Fija el mismo círculo para aislar las diferencias de cálculo.</p>
      ${resumenCirculo(r)}
      ${tabla(metodos[p.metodo],['Aquí','Otro programa','Diferencia'],[[dec(F,4),
        '<input id="tm-otro" type="text" inputmode="decimal" aria-label="FS de otro programa" placeholder="FS">',
        '<output id="tm-dif" for="tm-otro" aria-live="polite">—</output>']])}
      <p>Diferencia = 100 × |FS de aquí − FS externo| / FS externo.</p>
      ${boton('copiar','Copiar datos y resultados','tm-principal')}
      <p id="tm-copiado" role="status"></p><textarea hidden readonly id="tm-texto" aria-label="Datos y resultados para copiar" rows="8"></textarea>`;
  }
  function resumenCirculo(r) {
    const {xc,yc,R}=r.circulo;
    return `<p>Desde el pie, x hacia la derecha e y hacia arriba. Centro (${dec(xc,4)} m, ${dec(yc,4)} m) y radio ${dec(R,4)} m.</p>`;
  }
  function balance(p,r) {
    return `<div class="tm-resultado"><strong>FS = ${dec(r.FS,2)}</strong> · ${metodos[p.metodo]}
      <p>De ${r.probados} intentos, ${r.validos} dieron un arco admisible. El trazo vino marca el menor FS encontrado.</p></div>
      <p>Sobre ese mismo círculo, Bishop da ${dec(r.bishop,4)} y Fellenius da ${dec(r.fellenius,4)}. El otro método podría encontrar un mínimo en otro lugar.</p>
      ${resumenCirculo(r)}${advertencia(r)}`;
  }
  function advertencia(r) {
    return r.dovelas.some(d=>d.Np<0)?'<p class="tm-aviso">Hay reacción efectiva negativa en alguna base. La fórmula conserva ese signo y no modela la pérdida de contacto. Revisa el agua y las hipótesis antes de interpretar.</p>':'';
  }

  window.Taller = function Taller(el, datos={}) {
    const motor=window.Talud, p={...motor.ejemplo};
    let paso=0, r=null, activa='H', elegida=0, animando=false;
    const $=id=>el.querySelector('#tm-'+id);
    const origen=()=>['H','m','gamma','c','phi','hw','seco'].every(k=>p[k]===motor.ejemplo[k]) ?
      'datos de ejemplo':'datos modificados';
    el.innerHTML=`<div class="tm-cabecera">
      <h2>Tu primer modelo</h2><span id="tm-paso"></span></div>
      <div id="tm-progreso" role="progressbar" aria-label="Avance del taller" aria-valuemin="0" aria-valuemax="7">
      ${pasos.map(([t])=>`<span>${t}</span>`).join('')}</div>
      <div class="tm-columnas"><figure id="tm-perfil">
        <div class="tm-franja"><span id="tm-origen"></span><b>Uso académico. No sirve para diseñar.</b></div>
        <div id="tm-svg"></div><figcaption id="tm-leyenda"></figcaption>
      </figure><div class="tm-panel">
        <h3 id="tm-titulo" tabindex="-1"></h3>
        <div class="tm-guia"><img id="tm-avatar" alt=""><p id="tm-globo"></p></div>
        <div id="tm-contenido"></div>
        <div class="tm-nav">${boton('atras','Anterior')}${boton('sigue','Siguiente','tm-principal')}</div>
      </div></div>`;
    const cont=$('contenido'), graf=$('svg'), avatar=$('avatar');
    avatar.onerror=()=>{avatar.hidden=true;};
    function dibujar(muestra) {
      const prueba=!!muestra;
      $('origen').textContent=origen();
      graf.innerHTML=perfil(p,muestra || r?.circulo,paso,activa,elegida,prueba);
      graf.classList.toggle('tm-tocar',paso===5);
      $('leyenda').textContent=prueba?'Probando superficies de deslizamiento…':
        r ? `${paso===5?'Dovela '+(elegida+1)+' de '+p.N+' · ':''}Arco crítico · FS ${dec(r.FS,2)} · ${metodos[p.metodo]}` :
        paso===1?`Base = ${num(p.m)} × ${num(p.H)} m = ${num(p.H*p.m)} m`:
        paso===2?`γ = ${num(p.gamma)} kN/m³ · c′ = ${num(p.c)} kPa · φ′ = ${num(p.phi)}°`:
        'La flecha indica el movimiento hacia el pie.'+(p.seco?'':' La línea azul representa el nivel del agua.');
    }
    function habilitar() {
      $('atras').disabled=paso===0 || animando;
      $('sigue').disabled=animando || (paso===4 && !r) || !!cont.querySelector('[aria-invalid="true"]');
    }
    function cambio(k,v) {
      if (p[k]!==v) {
        p[k]=v;
        r=null;
        if (paso===4) $('balance').textContent='';
      }
      dibujar();
      habilitar();
    }
    function campo(k) {
      const [nombre,unidad,min,max,ayuda]=campos[k], valor=leer(datos?.[k]);
      const ofrece=paso===2 && Number.isFinite(valor);
      return `<div class="tm-campo">
        <label for="tm-${k}">${nombre} ${unidad?'('+unidad+')':''}</label>
        <input id="tm-${k}" type="text" inputmode="decimal" value="${num(p[k])}"
          aria-describedby="tm-rango-${k} tm-err-${k}" autocomplete="off">
        <small id="tm-rango-${k}">Intervalo del taller · ${num(min)} a ${num(max)} ${unidad}</small>
        <span class="tm-error" id="tm-err-${k}" aria-live="polite"></span>
        ${paso===2?`<details><summary>¿De dónde sale?<span class="tm-oculto"> ${nombre}</span></summary><p>${ayuda}</p></details>`:`<p>${ayuda}</p>`}
        ${ofrece?boton('usar-'+k,'Usar el dato de tu ensayo · '+num(valor)+' '+unidad,'tm-usar'):''}
        ${ofrece && k==='gamma'?'<small>En la actividad de fases, γ corresponde al suelo saturado.</small>':''}
      </div>`;
    }
    function editar(claves) {
      cont.innerHTML=`<p>Puedes escribir con coma o punto decimal. El dibujo conserva el último valor válido.</p>`+
        claves.map(campo).join('');
      for (const k of claves) {
        const entrada=$(k), [, ,min,max]=campos[k];
        entrada.onfocus=()=>{activa=k;dibujar();};
        entrada.oninput=()=>{
          const v=leer(entrada.value);
          const aviso=!entrada.value.trim()?'Falta este dato.':!Number.isFinite(v)?'Escribe un número.':
            v<min||v>max?`Usa un valor entre ${num(min)} y ${num(max)}.`:'';
          $('err-'+k).textContent=aviso;
          entrada.setAttribute('aria-invalid',String(!!aviso));
          if (aviso) { habilitar(); return; }
          cambio(k,v);
        };
        if ($('usar-'+k)) $('usar-'+k).onclick=()=>{
          entrada.value=num(leer(datos[k])); entrada.oninput(); entrada.focus();
        };
      }
    }
    function agua() {
      cont.innerHTML=`<fieldset><legend>Condición del agua</legend>
        <label><input type="radio" name="tm-agua" value="seco" ${p.seco?'checked':''}> Seco</label>
        <label><input type="radio" name="tm-agua" value="nivel" ${p.seco?'':'checked'}> Con nivel</label></fieldset>
        <label for="tm-hw">Nivel aguas arriba · <output id="tm-nivel" for="tm-hw"></output></label>
        <input id="tm-hw" type="range" min="0" max="${p.H}" step="any" value="${p.hw}">
        <div class="tm-extremos"><span>0 m</span><span>${num(p.H)} m</span></div>
        <p id="tm-agua-info"></p>
        <p>El agua en los poros reduce la presión efectiva entre los granos. Aquí mantenemos el mismo peso unitario en todo el suelo.</p>`;
      const actualizar=()=>{
        $('hw').disabled=p.seco;
        $('nivel').textContent=p.seco?'seco':num(p.hw)+' m';
        $('hw').setAttribute('aria-valuetext',num(p.hw)+' metros');
        $('agua-info').textContent=p.seco?'En seco, la presión del agua es cero en todas las bases.':
          'Medimos el nivel desde la cota del pie. Bajo la corona es horizontal y baja en línea recta hasta el pie. A la izquierda sigue en la cota del pie. Si una base queda por debajo, hay presión incluso con nivel cero.';
      };
      for (const radio of cont.querySelectorAll('input[type="radio"]')) {
        radio.onchange=()=>{cambio('seco',radio.value==='seco');actualizar();};
      }
      $('hw').oninput=()=>{cambio('hw',Math.min(p.H,+Number($('hw').value).toFixed(3)));actualizar();};
      actualizar();
    }
    function calculo() {
      cont.innerHTML=`<p class="tm-nota"><b>Revisa las entradas</b><br>
        H = ${num(p.H)} m · ${num(p.m)} : 1 · ${p.seco?'Seco':'Agua a '+num(p.hw)+' m'}<br>
        γ = ${num(p.gamma)} kN/m³ · c′ = ${num(p.c)} kPa · φ′ = ${num(p.phi)}°</p>
        <p>Dividimos el suelo sobre cada arco en franjas verticales llamadas <b>dovelas</b>. Más franjas describen la curva con mayor detalle.</p>
        <label for="tm-metodo">Método para buscar el menor FS</label>
        <select id="tm-metodo">${Object.entries(metodos).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>
        <p>Bishop repite el cálculo hasta que el FS se estabiliza. Fellenius estima la reacción de la base directamente a partir del peso y del agua.</p>
        <label for="tm-N">Número de dovelas</label>
        <select id="tm-N">${[10,20,40,60,80,100].map(n=>`<option>${n}</option>`).join('')}</select>
        <details><summary>¿Cómo se busca el círculo crítico?</summary>
        <p>Probamos una malla de centros y radios. Conservamos el menor FS y repetimos en una malla más fina a su alrededor. El perfil se prolonga dos alturas a cada lado. Para evitar arcos diminutos, la búsqueda exige un ancho de al menos H/4.</p>
        <p>Descartamos arcos que salen del perfil, cortan mal el terreno o no tienen giro neto hacia el pie. También descartamos los que no convergen o dan mα ≤ 0,2.</p></details>
        ${boton('calcular','Calcular','tm-principal')}<div id="tm-balance" role="status">${r?balance(p,r):''}</div>`;
      for (const k of ['metodo','N']) {
        $(k).value=p[k];
        $(k).onchange=()=>cambio(k,k==='N'?Number($(k).value):$(k).value);
      }
      $('calcular').onclick=()=>{
        if (p.c===0 && p.phi===0) {
          $('balance').textContent='Sin cohesión ni fricción, la resistencia es nula. Vuelve a Suelo y revisa los dos parámetros.';
          return;
        }
        animando=true; habilitar();
        const bloquear=v=>{for (const k of ['metodo','N','calcular']) $(k).disabled=v;};
        bloquear(true);
        $('balance').textContent='Buscando el menor FS…';
        const sol=motor.buscar(p);
        const terminar=()=>{
          r=sol; el.dispatchEvent(new CustomEvent('modelo',{detail:{fs:sol.FS},bubbles:true})); animando=false; elegida=Math.floor(p.N/2);
          bloquear(false); habilitar(); dibujar();
          $('balance').innerHTML=r?balance(p,r):'<p class="tm-aviso">No se encontró un círculo admisible. Revisa la geometría, el agua y la resistencia.</p>';
          $('calcular').focus({preventScroll:true});
        };
        if (!sol || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return terminar();
        const lista=sol.muestras, n=Math.min(10,lista.length);
        let j=0;
        function cuadro() {
          if (!el.contains(graf)) return;
          if (j===n) return terminar();
          dibujar(lista[Math.floor(j++*lista.length/n)]);
          setTimeout(cuadro,90);
        }
        cuadro();
      };
    }
    function elegir(i) {
      elegida=i;
      $('elegir').value=i+1;
      $('detalle').innerHTML=detalle(p,r,i);
      dibujar();
    }
    graf.onclick=e=>{
      const d=e.target.closest('[data-dovela]');
      if (paso===5 && d) elegir(Number(d.dataset.dovela));
    };
    function contraste() {
      cont.innerHTML=lectura(p,r)+advertencia(r);
      const externo=$('otro'), dif=$('dif');
      externo.oninput=()=>{
        const v=leer(externo.value);
        dif.textContent=!externo.value.trim()?'—':v>0 && Number.isFinite(v)?dec(100*Math.abs(r.FS-v)/v)+' %':'Usa un FS positivo';
      };
      $('copiar').onclick=async()=>{
        const {xc,yc,R,a,b}=r.circulo;
        const texto=[
          'Tu primer modelo · '+origen(),'Uso académico. No sirve para diseñar.',
          `H = ${num(p.H)} m, m = ${num(p.m)} : 1`,
          `γ = ${num(p.gamma)} kN/m³, c′ = ${num(p.c)} kPa, φ′ = ${num(p.phi)}°`,
          p.seco?'Seco':`Agua lineal hasta el pie, nivel aguas arriba = ${num(p.hw)} m, γw = 9,81 kN/m³`,
          `${p.N} dovelas, mínimo encontrado por ${metodos[p.metodo]}, FS = ${dec(r.FS,6)}`,
          `Pie en (0, 0), x hacia la derecha, y hacia arriba. Centro (${num(xc)}, ${num(yc)}) m, radio ${num(R)} m.`,
          `Arco de x = ${num(a)} a x = ${num(b)} m. Ancho mínimo de búsqueda H/4, horizontales de 2H.`,
          `Mismo arco. Bishop = ${dec(r.bishop,6)}, Fellenius = ${dec(r.fellenius,6)}.`,
          `${r.iteraciones.length} iteraciones de Bishop. ${r.validos} soluciones admisibles en ${r.probados} intentos.`
        ];
        if (leer(externo.value)>0) texto.push('FS externo = '+externo.value+', diferencia = '+dif.textContent);
        if (advertencia(r)) texto.push('Hay reacciones efectivas negativas. Revisar hipótesis.');
        const salida=texto.join('\n'), caja=$('texto'), aviso=$('copiado');
        try {
          await navigator.clipboard.writeText(salida);
        } catch {
          caja.value=salida; caja.hidden=false; caja.focus(); caja.select();
          let ok=false;
          try { ok=document.execCommand('copy'); } catch { /* queda la selección manual */ }
          if (!ok) { aviso.textContent='Copia la selección con Ctrl+C, ⌘+C o el menú de tu dispositivo.'; return; }
          caja.hidden=true;
          $('copiar')?.focus();
        }
        aviso.textContent='Datos y resultados copiados.';
      };
    }
    function mostrar(enfocar=true) {
      const [titulo,pose,mensaje]=pasos[paso], ruta='img/'+pose+'.png';
      $('paso').textContent=`Paso ${paso+1} de 7`;
      $('progreso').setAttribute('aria-valuenow',paso+1);
      [...$('progreso').children].forEach((s,i)=>{
        s.classList.toggle('tm-hecho',i<paso);
        if (i===paso) s.setAttribute('aria-current','step'); else s.removeAttribute('aria-current');
      });
      $('titulo').textContent=titulo;
      avatar.hidden=false;
      avatar.src=window.IMG?.[pose] || window.IMG?.[ruta] || ruta;
      $('globo').innerHTML=`<b>${pose.startsWith('mujer')?'Lina':'Sebastián'}</b>${mensaje}`;
      $('sigue').textContent=paso===6?'Volver al inicio':'Siguiente';
      if (paso===0) cont.innerHTML=`<h4>¿Qué es el factor de seguridad?</h4>
          <p>Imagina que una masa de suelo gira sobre un arco. El peso tiende a moverla y la resistencia del suelo se opone al giro.</p>
          <div class="tm-razon"><b>FS =</b><span>Momento resistente disponible<br><span>Momento que impulsa el giro</span></span></div>
          <p>Un momento mide la capacidad de una fuerza para producir giro. Al llegar a FS = 1, la resistencia disponible justo equilibra el movimiento.</p>
          <p>Avanza con <b>Siguiente</b>. Puedes probar los datos de ejemplo o editarlos y volver con <b>Anterior</b>.</p>`;
      if (paso===1) { activa='H'; editar(['H','m']); }
      if (paso===2) editar(['gamma','c','phi']);
      if (paso===3) agua();
      if (paso===4) calculo();
      if (paso===5) {
        cont.innerHTML=interior(p,r,elegida);
        $('elegir').oninput=()=>elegir(Number($('elegir').value)-1);
      }
      if (paso===6) contraste();
      dibujar(); habilitar();
      if (enfocar) {
        $('titulo').focus({preventScroll:true});
        el.scrollIntoView({block:'start'});
      }
    }
    $('atras').onclick=()=>{paso--;mostrar();};
    $('sigue').onclick=()=>{
      paso=(paso+1)%7;
      const ajustar=paso===3 && p.hw>p.H;
      if (ajustar) p.hw=p.H;
      mostrar();
      if (ajustar) $('agua-info').prepend('El nivel anterior superaba la nueva altura y se ajustó a la corona. ');
    };
    mostrar(false);
  };
})();
