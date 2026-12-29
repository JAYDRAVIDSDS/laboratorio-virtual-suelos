/* Modelos 3D. Cada escena devuelve { grupo, poner(estado), tic(dt,t), marco, rotulos() } */
(function () {
  const T = THREE, F = window.Fisica;
  const C = { arena: 0xd9b06a, arcilla: 0xa65f45, concreto: 0xd9dcd6, agua: 0x4cc3e6, acero: 0x39484c, roca: 0x5f6b6c, blanco: 0xffffff, alerta: 0xff5a36 };
  const mate = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o));
  const caja = (w, h, p, m) => new T.Mesh(new T.BoxGeometry(w, h, p), m);
  const en = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const suave = (a, b, k) => a + (b - a) * k;
  const azar = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
  const m4 = new T.Matrix4(), q0 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3();
  const poner = (im, i, x, y, z, r) => { m4.compose(v1.set(x, y, z), q0, v2.set(r, r, r)); im.setMatrixAt(i, m4); };
  const flecha = (color, largo) => { const g = new T.Group(), m = mate(color);
    const a = new T.Mesh(new T.CylinderGeometry(.06, .06, 1, 10), m), p = new T.Mesh(new T.ConeGeometry(.17, .36, 14), m);
    g.add(a, p); g.largo = l => { const c = Math.max(.02, l - .36); a.scale.y = c; a.position.y = -l + c / 2; p.position.y = -.18; g.visible = l > .05; }; p.rotation.x = 0; g.largo(largo); return g; }; // la punta queda en el origen, mirando a +y
  // rampa de color: azul (mucha presión o carga) → arena (nada)
  const rampa = t => { t = Math.max(0, Math.min(1, t)); const p = [[236, 200, 137], [122, 190, 190], [36, 128, 190], [14, 58, 140]], k = Math.min(2, Math.floor(t * 3)), f = t * 3 - k; return p[k].map((c, i) => c + (p[k + 1][i] - c) * f); };
  const textura = (nx, ny) => { const d = new Uint8Array(nx * ny * 4), t = new T.DataTexture(d, nx, ny); t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter;
    t.pintar = f => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = rampa(f((i + .5) / nx, (j + .5) / ny)), k = 4 * (j * nx + i); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } t.needsUpdate = true; }; return t; };

  function estudio(renderer, escena) {
    renderer.localClippingEnabled = true;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    escena.background = new T.Color(0xE9ECEE);

    // Paneles luminosos de estudio. El entorno se precalcula una sola vez.
    const sala = new T.Scene();
    sala.background = new T.Color(.36,.4,.43);
    for (const [x,y,z,w,h,potencia] of [[-5,4,3,4,5,5],[4,2,-4,3,6,3],[0,6,0,6,4,3],[5,1,4,1,6,2]]) {
      const panel = en(new T.Mesh(new T.PlaneGeometry(w,h),
        new T.MeshBasicMaterial({color:new T.Color(potencia,potencia,potencia)})),x,y,z);
      panel.lookAt(0,0,0);
      sala.add(panel);
    }
    const pmrem = new T.PMREMGenerator(renderer);
    escena.environment = pmrem.fromScene(sala,.04,.1,30).texture;
    pmrem.dispose();
    sala.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    const sol = new T.DirectionalLight(0xfff1dc,2.1);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024,1024);
    sol.shadow.bias = -.00025;
    escena.add(sol,sol.target,new T.HemisphereLight(0xe6f4ff,0xb99c81,.65));
    return sol;
  }

  const mapas = new Map();
  function relieve(tipo) {
    if (mapas.has(tipo)) return mapas.get(tipo);
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 256;
    const ctx = lienzo.getContext('2d');
    ctx.fillStyle = '#bababa';
    ctx.fillRect(0,0,256,256);
    const [cantidad,ancho,alto] = {
      arena:[19000,2,2], arcilla:[5000,8,1.8], pasto:[11000,1.8,6],
      concreto:[8500,2.4,2.4], agua:[1700,18,1.8]
    }[tipo];
    for (let i=0;i<cantidad;i++) {
      const gris = Math.floor(azar()*210+45);
      ctx.fillStyle = 'rgba('+gris+','+gris+','+gris+','+(.2+azar()*.7)+')';
      ctx.fillRect(azar()*256,azar()*256,.4+azar()*ancho,.4+azar()*alto);
    }
    const mapa = new T.CanvasTexture(lienzo);
    mapa.wrapS = mapa.wrapT = T.RepeatWrapping;
    mapa.anisotropy = 4;
    mapas.set(tipo,mapa);
    return mapa;
  }
  function suelo(tipo,color,opciones={}) {
    const mapa = relieve(tipo);
    return mate(color,{map:mapa,bumpMap:mapa,bumpScale:tipo==='pasto' ? .15:.07,roughness:.93,...opciones});
  }
  function vidrio(color,opacity) {
    const agua = color===C.agua || color===0x4aa7bd;
    const material = new T.MeshPhysicalMaterial({
      color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,
      roughness:agua ? .19:.09,ior:agua?1.333:1.5,clearcoat:.68,clearcoatRoughness:.14,
      specularIntensity:1,envMapIntensity:agua ? .7:1.25,
      bumpMap:agua?relieve('agua'):null,bumpScale:.022
    });
    // Evita una segunda pasada sobre el vidrio de las cámaras.
    material.forceSinglePass = true;
    return material;
  }

  // Cada vértice coincidente recibe la misma deformación para que no haya fisuras.
  function granos(total,paleta,detalle=0) {
    const geo = new T.IcosahedronGeometry(1,detalle);
    const pos = geo.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      const a=1+.105*Math.sin(13*x+6*y+3*z)+.09*Math.cos(7*y-9*z);
      pos.setXYZ(i,x*a*1.08,y*a*.94,z*a);
    }
    geo.computeVertexNormals();
    const im = new T.InstancedMesh(geo,mate(0xffffff,{roughness:.83}),total);
    im.frustumCulled = false;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const tono = new T.Color();
    for (let i=0;i<total;i++) im.setColorAt(i,tono.setHex(paleta[Math.floor(azar()*paleta.length)]));
    return im;
  }
  const ocres = [0x986137,0xb17a42,0xd1a464,0xeabf82,0xd6b27d,0xf7dea5,0xc79152];
  // Ubica una capa de granos en el plano del corte. Las filas alternan media celda.
  function capa(g,nx,ny,x,y,z,paso,paleta=ocres) {
    const im = granos(nx*ny,paleta,1);
    const pieza = new T.Object3D();
    const datos = Array.from({length:nx*ny},(_,i) => {
      const fila = Math.floor(i/nx), col = i%nx;
      return [(col+.5+(fila%2)*.5+azar()*.07)*paso,(fila+.5)*paso*.85,
        (azar()-.5)*paso*.22,paso*(.47+azar()*.09),azar()*Math.PI];
    });
    function actualizar(fn) {
      datos.forEach(([a,b,c,r,t],i) => {
        pieza.position.set(a,b,c);
        pieza.scale.setScalar(r);
        pieza.rotation.set(t*.3,t,t*.7);
        fn?.(pieza,i);
        pieza.updateMatrix();
        im.setMatrixAt(i,pieza.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
    actualizar();
    g.add(en(im,x,y,z));
    return {im,actualizar};
  }
  const vista = (c,w,h,yaw=0,pitch=0) => ({c,w,h,yaw,pitch});

  function dique() {
    const g = new T.Group(), X0 = -26, X1 = 12, P = 12, Z = 4, b = 16; let p, s, FS = 9;
    g.add(en(caja(X1 - X0, P, 2 * Z, suelo('arena',0xffd589)), (X0 + X1) / 2, -P / 2, 0));
    const tex = textura(152, 48), cara = new T.Mesh(new T.PlaneGeometry(X1 - X0, P), new T.MeshStandardMaterial({ map: tex, bumpMap:relieve("arena"), bumpScale:.07, roughness:.92 })); g.add(en(cara, (X0 + X1) / 2, -P / 2, Z + .02));
    const f = new T.Shape([[-16, 0], [-10, 6.6], [-6, 6.6], [0, 0]].map(a => new T.Vector2(...a)));
    g.add(en(new T.Mesh(new T.ExtrudeGeometry(f, { depth: 2 * Z, bevelEnabled: false }), suelo('arcilla',0xcc915b)), 0, 0, -Z)); g.add(en(caja(3.2, .16, 2 * Z + .02, suelo('concreto',0x515555)), -8, 6.66, 0));
    const agua = new T.Mesh(new T.BufferGeometry(), vidrio(C.agua, .55)); g.add(agua);
    const pila = caja(.3, 1, 2 * Z + .2, mate(C.acero, { metalness: .5, roughness: .4 })); g.add(pila);
    const red = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); g.add(red);
    const N = 170, tinta = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: C.blanco }), N), part = []; tinta.frustumCulled = false; g.add(tinta);
    for (let i = 0; i < N; i++) part.push({ u: azar() * Math.PI, v: .06 + 2.1 * azar() ** 1.3 });
    const NB = 90, boil = granos(NB,ocres); boil.frustumCulled = false; g.add(boil); const bb = Array.from({ length: NB }, () => [azar(), azar(), azar(), azar()]);
    // El corte conserva la red de Khosla. La lupa muestra el suelo de salida.
    const lecho = capa(g,25,13,.21,-3.53,Z+.19,.32);
    const rasante = caja(16,.22,2*Z+.06,suelo('concreto',0xe4ded2));
    g.add(en(rasante,-8,.1,0));
    const chorros = [-.7,0,.7].map((_,i) => {
      const f = flecha(0x026697,1);
      g.add(en(f,.65+i*1.52,.9,Z+.52));
      return f;
    });
    g.userData.vista = modo => {
      lecho.im.visible = modo===2;
      chorros.forEach(f => f.visible = modo===2);
    };
    const dentro = q => q.x > X0 && q.x < X1 && q.prof < P;
    return { grupo: g, marco: { ...vista([-7,-2,0],21,11.8,.32,.23), corte:vista([-7,-2,3],20,10.5), cerca:vista([1,-2.2,4],5.7,4.4,.06,.09) },
      poner(e) { s = e; p = F.presa(b, e.d, e.H); FS = F.pesos(2.65, e.e).ic / p.iSalida;
        const wa = new T.Shape([[X0, 0], [X0, e.H], [-16 + e.H * 6 / 6.6, e.H], [-16, 0]].map(a => new T.Vector2(...a))); agua.geometry.dispose(); agua.geometry = new T.ExtrudeGeometry(wa, { depth: 2 * Z - .04, bevelEnabled: false }); agua.position.z = -Z + .02; pila.scale.y = e.d + .6; pila.position.set(0, -(e.d - .6) / 2, 0);
        tex.pintar((i, j) => p.carga(X0 + i * (X1 - X0), P * (1 - j)) / e.H);
        const pts = [], tramo = (fn, n) => { let a = fn(0); for (let k = 1; k <= n; k++) { const c = fn(k / n); if (dentro(a) && dentro(c)) pts.push(a.x, -a.prof, Z + .05, c.x, -c.prof, Z + .05); a = c; } };
        for (let k = 1; k < 8; k++) tramo(t => p.punto(k * Math.PI / 8, t * 2.6), 40);
        for (let k = 1; k < 7; k++) tramo(t => p.punto(t * Math.PI, k * Math.PI / 8), 60);
        red.geometry.dispose(); red.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)); },
      tic(dt, t) { for (let i = 0; i < N; i++) { const a = part[i], q = p.punto(a.u, a.v), r = p.punto(a.u - .002, a.v), V = .002 / Math.max(1e-5, Math.hypot(q.x - r.x, q.prof - r.prof));
          a.u -= dt * s.H * Math.min(.35, Math.max(.004, 1.6 * V * V)); if (a.u < .01) { a.u = Math.PI - .01; a.v = .06 + 2.1 * azar() ** 1.3; } poner(tinta, i, q.x, -q.prof, Z + .12, dentro(q) ? .13 : 0); } tinta.instanceMatrix.needsUpdate = true;
        if (lecho.im.visible) {
          chorros.forEach((f,i) => f.largo(.6+Math.min(2.5,1.2/FS)/(1+i*.4)));
          lecho.actualizar((pieza,i) => {
            const x = pieza.position.x+.21;
            const local = p.carga(x,.001)/.001;
            if (local >= F.pesos(2.65,s.e).ic) {
              pieza.position.y += .17*pieza.position.y*(1+Math.sin(4*t+i)*.47);
              pieza.rotation.z += t;
            }
          });
        }
        const ic = F.pesos(2.65, s.e).ic; bb.forEach((a, i) => { const x = .02 + a[3] * .9, act = FS <= 1 && p.carga(x, .001) / .001 >= ic, f = (t * (.5 + a[0] * .6) + a[1]) % 1, h = 1.7 * a[2]; poner(boil, i, x + .15, 4 * h * f * (1 - f) + .05, (a[1] - .5) * 7.4, act ? .1 + .09 * a[2] : 0); }); boil.instanceMatrix.needsUpdate = true; },
      rotulos: () => [[-19, s.H + .7, Z, `Canal, H = ${n(s.H, 1)} m`], [-3, -s.d - 2.6, Z, `Tablestaca, d = ${n(s.d, 1)} m`], [9, 3.2, Z, 'Aquí sale el agua']] };
  }

  function columna() {
    const g = new T.Group(), R = 1.05, K = 3, base = 0; let s, r, sube = 0, hund = 0; // K: escala visual, 1 m = 3 u
    const tubo = new T.Mesh(new T.CylinderGeometry(R + .06, R + .06, 5.1, 48, 1, true), vidrio(0xffffff, .16)); g.add(en(tubo, 0, 2.45, 0));
    const aguaC = new T.Mesh(new T.CylinderGeometry(R, R, 3.9, 48), vidrio(C.agua, .2)); g.add(en(aguaC, 0, 1.95, 0));
    g.add(en(new T.Mesh(new T.CylinderGeometry(R + .25, R + .35, .3, 48), mate(C.acero,{metalness:.64,roughness:.32})), 0, -.2, 0));
    const tq = new T.Group(); g.add(tq); tq.add(caja(1.7, 1.3, 1.5, vidrio(0xffffff, .16)), en(caja(1.64, .9, 1.44, vidrio(C.agua, .6)), 0, -.15, 0)); const poste = caja(.14, 1, .14, mate(C.acero,{metalness:.64,roughness:.32})); g.add(poste);
    const mang = new T.Mesh(new T.BufferGeometry(), vidrio(C.agua, .8)); g.add(mang);
    const N = 1430, gr = granos(N,ocres,1), pos = [];
    // Empaquetamiento hexagonal por capas. La cara abierta deja ver los contactos.
    for (let j=0;j<16;j++) for (let k=-5;k<=5;k++) for (let i=-5;i<=5;i++) {
      const x = (i+(k%2)*.5+(j%2)*.5)*.214, z = k*.184;
      if (Math.hypot(x,z)>.957) continue;
      pos.push([x,.102+j*.185,z,.102+azar()*.013,azar()*6.28,azar()]);
    }
    gr.count = pos.length;
    g.add(gr);
    const enlaces = new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x842618}));
    g.add(enlaces);
    const lineas = [];
    for (let j=1;j<16;j++) for (let i=-3;i<=3;i++) {
      const x=(i+(j%2)*.5)*.214;
      for (const d of [-1,1]) lineas.push(x,.102+j*.185,.115,x+d*.107,.102+(j-1)*.185,.115);
    }
    enlaces.geometry.setAttribute('position',new T.Float32BufferAttribute(lineas,3));
    let corte = false;
    g.userData.vista = modo => {
      corte = modo>0;
      tubo.visible = aguaC.visible = !corte;
    };
    for (const y of [0,5]) {
      const aro = new T.Mesh(new T.TorusGeometry(R+.06,.025,8,48),mate(0x819dab,{metalness:.7}));
      aro.rotation.x = Math.PI/2;
      g.add(en(aro,0,y,0));
    }
    const escala = new T.Group();
    for (let i=0;i<=10;i++) escala.add(en(caja(i%5 ? .09:.18,.015,.018,mate(C.acero)),.82,.3*i,.76));
    g.add(escala);
    const casa = new T.Group(); casa.add(en(caja(.62, .5, .5, mate(0xf3f1ea)), 0, .25, 0)); const te = new T.Mesh(new T.ConeGeometry(.5, .32, 4), mate(C.alerta)); te.rotation.y = Math.PI / 4; casa.add(en(te, 0, .66, 0)); g.add(casa);
    const NG = 34, bur = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0x0387c5, transparent: true, opacity: .9 }), NG); bur.frustumCulled = false; g.add(bur);
    return { grupo: g, marco: { ...vista([1.1,3.65,0],3.2,4.8,.25,.1), corte:vista([0,2.24,0],1.9,2.95), cerca:vista([0,1.8,.05],.89,.9,.04,.03) },
      poner(e) { s = e; r = F.columna(1, .3, e.h, 2.65, e.e); const y = 3.9 + e.h * K; tq.position.set(3.1, y - .3, 0); poste.scale.y = y - .6; poste.position.set(3.1, (y - 1.3) / 2, -.6);
        const cv = new T.CatmullRomCurve3([[3.1, y - .9, 0], [3.1, y - 1.8, 0], [2.7, .6, 0], [1.9, -.1, 0], [1.1, -.1, 0]].map(a => new T.Vector3(...a))); mang.geometry.dispose(); mang.geometry = new T.TubeGeometry(cv, 50, .1, 10); },
      tic(dt, t) { const flota = r.i >= r.ic - 1e-9, v = Math.min(1, r.i / r.ic); sube = suave(sube, flota ? 1 : 0, Math.min(1, dt * 1.6)); hund = suave(hund, flota ? 1 : 0, Math.min(1, dt * .8));
        g.userData.sombra = Math.abs(hund-Number(flota))>.005;
        enlaces.visible = corte && !flota;
        escala.visible = !corte;
        enlaces.material.transparent = true;
        enlaces.material.opacity = Math.max(.1,1-v);
        const tam = Math.cbrt(1.65/(1+s.e));
        for (let i = 0; i < pos.length; i++) { const a = pos[i], w = t * (1.4 + a[5]) + a[4]; poner(gr, i, a[0] + sube * .1 * Math.sin(w), Math.min(3.75, a[1] * (1 + .1 * sube) + sube * .13 * Math.sin(w * 1.3)), a[2] + sube * .1 * Math.cos(w * .9), corte && a[2]>.05 ? 0 : a[3]*tam); } gr.instanceMatrix.needsUpdate = true;
        casa.position.set(0, 2.98 - .5 * hund, .1); casa.rotation.z = .5 * hund + sube * .04 * Math.sin(t * 2);
        for (let i = 0; i < NG; i++) { const a = pos[i * 7], f = (t * v * .35 * (.6 + a[5]) + a[5]) % 1; poner(bur, i, a[0], f * 3.8, corte ? .16 : a[2], s.h > .001 ? .035 : 0); } bur.instanceMatrix.needsUpdate = true; },
      rotulos: () => [[3.1, 4.75 + s.h * K, 0, `h = ${n(s.h, 2)} m`], [-1.1, 1.5, 0, 'Arena, L = 1 m'], [1.9, -.55, 0, 'El agua entra por debajo']] };
  }

  function consolida() {
    const g = new T.Group(), W = 15, Z = 7, EX = 4; let s, r;
    const inf = caja(W, 1.4, Z, suelo('arena',0xffd589)); g.add(en(inf, 0, -.7, 0));
    const tex = textura(2, 64), marc = caja(W, 1, Z, [0, 1, 2, 3, 4, 5].map(i => i === 2 || i === 3 ? suelo('arcilla',C.arcilla) : new T.MeshStandardMaterial({ map: tex, bumpMap:relieve("arena"), bumpScale:.07, roughness:.92 }))); g.add(marc);
    const sup = caja(W, .9, Z, suelo('arena',0xffd589)); g.add(sup);
    const f = new T.Shape([[-5.4, 0], [-3.4, 1], [3.4, 1], [5.4, 0]].map(a => new T.Vector2(...a))), ter = new T.Mesh(new T.ExtrudeGeometry(f, { depth: Z, bevelEnabled: false }), suelo('pasto',0x9daa58)); g.add(ter);
    const NP = 5, pz = Array.from({ length: NP }, (_, i) => { const tb = new T.Mesh(new T.CylinderGeometry(.17, .17, 1, 18, 1, true), vidrio(0xffffff, .35)), ag = new T.Mesh(new T.CylinderGeometry(.13, .13, 1, 14), vidrio(C.agua,.93)), pt = new T.Mesh(new T.SphereGeometry(.22, 16, 12), mate(C.acero,{metalness:.64,roughness:.32})); g.add(tb, ag, pt); return { tb, ag, pt, f: (i + .5) / NP, x: -5 + i * 2.5 }; });
    const laminas = capa(g,23,16,-7.35,0,Z/2+.09,.62,[0xaa6747,0xcc895f,0xa35537,0xe1a474]);
    const drenaje = [];
    for (const d of [-1,1]) for (const x of [-4,-2,0,2,4]) {
      const f = flecha(0x0078a8,1);
      f.rotation.z = d<0 ? Math.PI : 0;
      drenaje.push({f,d,x});
      g.add(f);
    }
    const marco = {...vista([0,7.6,0],9.7,10.2,.34,.16),corte:vista([0,6.9,3.5],8,10),cerca:vista([0,2.5,4],4.5,3.9)};
    let cerca = false;
    function enfocarArcilla() {
      const hc = s.Hc-EX*r.S;
      marco.cerca.c[1] = hc/2;
      // Se reduce la separación entre láminas, no su espesor.
      laminas.actualizar(p => {
        p.position.y *= hc/(16*.62*.85);
        p.scale.y *= .04*s.Hc;
        p.scale.z *= .45;
        p.rotation.set(0,0,.14*Math.sin(p.position.x*3+p.position.y*4));
      });
      drenaje.forEach(({f,d,x}) => {
        f.position.set(x,d>0 ? hc+.7 : -.7,Z/2+.6);
        f.largo(1.5*(1-r.U));
        f.visible = cerca && (d>0 || s.doble) && r.U<.98;
      });
    }
    g.userData.vista = modo => {
      cerca = modo===2;
      laminas.im.visible = cerca;
      pz.forEach(({tb,ag,pt}) => { tb.visible = ag.visible = pt.visible = !cerca; });
      if (s) enfocarArcilla();
    };
    return { grupo: g, marco,
      poner(e) { s = e; r = F.consolidacion({ H: e.Hc, doble: e.doble, cv: e.cv, s0: 50, ds: e.ds, Cc: .35, e0: 1.1, t: e.t }); const hc = e.Hc - EX * r.S * 1; inf.material.color.set(e.doble ? C.arena : C.roca);
        if (cerca) enfocarArcilla();
        else drenaje.forEach(({f}) => f.visible = false);
        marc.scale.y = hc; marc.position.y = hc / 2; tex.pintar((i, j) => r.ue((1 - j) * e.Hc) / e.ds); sup.position.y = hc + .45; ter.scale.y = e.ds / 20; ter.position.set(0, hc + .9, -Z / 2);
        pz.forEach(p => { const z = p.f * e.Hc, y0 = hc * (1 - p.f), top = hc + .9 + 8.6, ys = hc + .9, h = r.ue(z) / F.GW, zf = Z / 2 + .35; p.pt.position.set(p.x, y0, zf); p.tb.scale.y = top - y0; p.tb.position.set(p.x, (top + y0) / 2, zf); p.ag.scale.y = ys + h - y0; p.ag.position.set(p.x, (ys + h + y0) / 2, zf); }); },
      tic() { }, rotulos: () => { const hc = s.Hc - EX * r.S; return [[-5, hc + 1.7 + r.ue(.1 * s.Hc) / F.GW, Z / 2, 'Piezómetros'], [5.6, hc * .5, Z / 2, 'Arcilla'], [3.6, -.7, Z / 2, s.doble ? 'Arena: drena' : 'Roca: no drena'], [3.4, hc + 1.4 + s.ds / 20, 0, `Terraplén, ${n(s.ds, 0)} kPa`]]; } };
  }

  function falla() {
    const g = new T.Group(), R = 1, H = 4; let s, r, mov = 0, defo = 0; const pl = [new T.Plane(), new T.Plane()], mit = [], nrm = new T.Vector3(), dir = new T.Vector3();
    g.add(en(new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 5.6, 56, 1, true), vidrio(0xffffff, .1)), 0, 2.2, 0), en(new T.Mesh(new T.CylinderGeometry(2.4, 2.4, .3, 56), mate(C.acero,{metalness:.64,roughness:.32})), 0, -.75, 0), en(new T.Mesh(new T.CylinderGeometry(2.4, 2.4, .3, 56), mate(C.acero,{metalness:.64,roughness:.32})), 0, 5.1, 0));
    for (let k = 0; k < 2; k++) { const h = new T.Group(), m = suelo('arcilla',0xd78e68,{clippingPlanes:[pl[k]]}), cu = new T.Mesh(new T.CylinderGeometry(R, R, H, 64), m), tapa = new T.Mesh(new T.CircleGeometry(R, 64), mate(0xd98b66, { side: T.DoubleSide })); h.add(cu, tapa); const pe = new T.Mesh(new T.CylinderGeometry(R + .06, R + .06, .35, 48), mate(0xe9ebe6)); pe.position.y = k ? H + .17 : -.17; g.add(h, pe); if (k) h.piston = pe; mit.push({ h, cu, tapa, pe }); }
    const vast = new T.Mesh(new T.CylinderGeometry(.22, .22, 2.4, 24), mate(C.concreto, { metalness: .87, roughness: .22 })); g.add(vast);
    const lat = [], fq = flecha(C.alerta, 1); fq.rotation.z = Math.PI; g.add(fq);
    for (let i = 0; i < 8; i++) for (const y of [1, 3]) { const f = flecha(C.agua, 1), a = i * Math.PI / 4; f.position.set(Math.cos(a) * 1.08, y, Math.sin(a) * 1.08); f.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-Math.cos(a), 0, -Math.sin(a))); g.add(f); lat.push(f); }
    const interior = capa(g,12,28,-.98,.05,.03,.162,[0x946143,0xbd7851,0xe4a36a,0xf3c995]);
    const banda = new T.Mesh(new T.PlaneGeometry(1,.055),new T.MeshBasicMaterial({color:0xa61c31,side:T.DoubleSide}));
    g.add(banda);
    const camara = g.children[0];
    let corte = false;
    g.userData.vista = modo => {
      corte = modo>0;
      camara.visible = !corte;
      mit.forEach(m => m.h.visible = !corte);
      lat.forEach((f,i) => f.visible = !corte || i<2 || (i>=8 && i<10));
      interior.im.visible = corte;
    };
    return { grupo: g, marco: { ...vista([0,3.5,0],3.2,5,0,.12), corte:vista([0,2.2,0],2.75,3.05), cerca:vista([-.1,1.93,0],1.24,1.5,.12,.06) },
      poner(e) { s = e; r = F.triaxial(e.s3, e.u, e.c, e.phi, e.q); const a = r.ang * Math.PI / 180; dir.set(Math.cos(a), Math.sin(a), 0); nrm.set(-Math.sin(a), Math.cos(a), 0);
        for (const t of mit.map(m => m.tapa)) { t.rotation.set(-Math.PI / 2, 0, 0); t.geometry.dispose(); const ge = new T.CircleGeometry(R, 64), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i); p.setXYZ(i, x, x * Math.tan(a), z); } ge.computeVertexNormals(); t.geometry = ge; t.rotation.set(0, 0, 0); t.position.y = H / 2; }
        lat.forEach((f,i) => { f.largo(.45 + .75 * Math.max(0, r.s3e) / 300); if (corte && i>=2 && (i<8 || i>=10)) f.visible = false; }); fq.largo(e.q > 0 ? .3 + 1.5 * Math.min(e.q, r.qf) / 700 : .001); },
      tic(dt) { mov = suave(mov, r.falla ? .55 : 0, Math.min(1, dt * 2.4)); defo = suave(defo, .12 * Math.min(1, r.uso), Math.min(1, dt * 4)); const ex = 1 - defo / 4, cor = mov > .004;
        g.userData.sombra = Math.abs(mov-(r.falla ? .55:0))>.005 || Math.abs(defo-.12*Math.min(1,r.uso))>.002;
        // Cae la mitad superior a lo largo del plano.
        const dx = -dir.x * mov, dy = -dir.y * mov; mit[0].h.position.set(0, 0, 0); mit[1].h.position.set(dx, dy, 0);
        banda.visible = corte && cor;
        if (corte) {
          banda.rotation.z = r.ang*Math.PI/180;
          banda.scale.x = 1.88/dir.x;
          banda.position.set(dx/2,2+dy/2,.23);
          interior.actualizar((p,i) => {
            const x = p.position.x-.98, y = (p.position.y+.05-2)*ex;
            const dist = x*nrm.x+y*nrm.y;
            const avance = Math.max(0,Math.min(1,.5+dist/.16));
            p.position.x += dx*avance;
            p.position.y = y+1.95+dy*avance;
            if (Math.abs(dist)<.15) p.rotation.z += mov*5*(i%2?1:-1);
          });
        }
        mit.forEach((m, k) => { m.cu.position.y = H / 2; m.cu.scale.set(1 + defo / 6, ex, 1 + defo / 6); m.tapa.visible = cor; const o = new T.Vector3(k ? dx : 0, H / 2 + (k ? dy : 0), 0); pl[k].setFromNormalAndCoplanarPoint(nrm.clone().multiplyScalar(k ? 1 : -1), o); });
        const y = H / 2 + H / 2 * ex; mit[1].pe.position.set(dx, y + .17 + dy, 0); vast.position.set(dx, y + 1.5 + dy, 0); fq.position.set(dx, y + 2.75 + dy, 0); mit[0].pe.position.y = H / 2 - H / 2 * ex - .17; },
      rotulos: () => [[-1.9, 3.1, 1, `σ₃′ = ${n(r.s3e, 0)} kPa`], [1.2, 6.9, 0, `q = ${n(Math.min(s.q, r.qf), 0)} kPa`], ...(r.falla ? [[1.1, 1.1, 1, `Plano a ${n(r.ang, 1)}°`]] : [])] };
  }

  function caso() {
    const g = new T.Group(), ZL = 15, N = 15; let s = { p: 0 }, niv = 3.2, bre = 0, inu = 0; const META = [[3.2, 0, 0], [6, 0, 0], [5.6, 1, .35], [4.6, 1, 1], [4.6, 1, 1], [4.6, 1, 1]];
    g.add(en(caja(46, 3, 2 * ZL, [0, 1, 2, 3, 4, 5].map(i => i===2 ? suelo('pasto',0x99ba56) : suelo('arena',0xd8ac66))), 1, -1.5, 0)); g.add(en(caja(13.9, .3, 2 * ZL - .1, mate(0x7a6142)), -15, .06, 0));
    const can = caja(16, 1, 2 * ZL - .06, vidrio(0x4aa7bd, .8)); g.add(can);
    const f = new T.Shape([[-9, 0], [-4.4, 6.6], [-.6, 6.6], [4, 0]].map(a => new T.Vector2(...a))), seg = [];
    for (let i = 0; i < N; i++) { const q = new T.Group(); q.add(new T.Mesh(new T.ExtrudeGeometry(f, { depth: 2.0, bevelEnabled: false }), suelo('arcilla',0xbe8752)), en(caja(3, .14, 2, suelo('concreto',0x515555)), -2.5, 6.66, 1), en(caja(.14, .03, 1, mate(0xf2d25a)), -2.5, 6.75, 1)); for (const lado of [-1,1]) {
        const cubierta = caja(8.02,.12,1.998,suelo('pasto',0x91ab53));
        cubierta.rotation.z = -lado*Math.atan2(6.6,4.6);
        q.add(en(cubierta,-2.5+lado*4.2,3.34,1));
      }
      q.position.z = -ZL + 2 * i; g.add(q); seg.push(q); }
    const flo = caja(20, 1, 2 * ZL - .08, vidrio(0x4aa7bd, .8)); g.add(flo);
    // Lámina de agua que conecta el canal con el terreno a través de la brecha.
    const vertidos = new T.PlaneGeometry(1,1,16,1);
    const paso = new T.Mesh(vertidos,vidrio(C.agua,.86));
    paso.frustumCulled = false;
    g.add(paso);
    const col = [0xf2e3c2, 0xe9b44c, 0x7fb7c4, 0xe28a6b, 0xf4f1e8, 0x9ec27a];
    [[8, -11], [13, -12], [19, -10], [9, -5], [15, -6], [21, -3], [11, 1], [17, 2], [8, 7], [13, 8], [20, 7], [10, 12], [16, 13], [21, 12]].forEach(([x, z], i) => { const h = new T.Group(); h.add(en(caja(2.6, 1.9, 2.2, suelo('concreto',col[i % 6])), 0, .95, 0), en(caja(.6, 1.2, .06, mate(0x5a4334)), 0, .6, 1.12)); const te = new T.Mesh(new T.ConeGeometry(2.1, 1.2, 4), suelo('arcilla',0xd36c47)); te.rotation.y = Math.PI / 4; te.scale.z = .85; h.add(en(te, 0, 2.5, 0)); for (const lado of [-1,1]) h.add(en(caja(.5,.6,.06,mate(0x264656)),lado*.82,1.05,1.12));
      h.rotation.y = (azar() - .5) * .5; g.add(en(h, x, 0, z)); });
    [[6.5, -8], [16.5, -9], [12, -2.5], [19, -6.5], [6.6, 10], [18, 5], [22.5, 3], [14, 10.7]].forEach(([x, z]) => { const t = new T.Group(), h = 1.8 + azar(); t.add(en(new T.Mesh(new T.CylinderGeometry(.12, .18, h, 8), mate(0x6b4f35)), 0, h / 2, 0), en(new T.Mesh(new T.IcosahedronGeometry(1.1, 1), mate(0x4f7d3a)), 0, h + .7, 0)); g.add(en(t, x, 0, z)); });
    const NE = 130, esp = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshBasicMaterial({ color: 0xf6f0dc }), NE), ee = Array.from({ length: NE }, () => [azar(), azar(), azar()]); esp.frustumCulled = false; g.add(esp);
    const estratos = new T.Group();
    g.add(estratos);
    for (const [y,h,color] of [[-2.65,.7,0x8d4b35],[-1.9,.85,0xc4814e],[-.97,1,0xe9bf77],[-.25,.5,0x785134]]) {
      estratos.add(en(caja(46,h,.08,suelo(h===1?'arena':'arcilla',color)),1,y,ZL+.01));
    }
    const nucleo = new T.Shape([[-7.6,0],[-4.05,5.85],[-.94,5.85],[2.6,0]].map(a=>new T.Vector2(...a)));
    estratos.add(en(new T.Mesh(new T.ShapeGeometry(nucleo),suelo('arcilla',0xe0a368)),0,0,ZL+.1));
    for(let j=0;j<6;j++) estratos.add(en(caja(9.4-j*1.1,.11,.09,suelo('arcilla',0x8b5031)),-2.5,.48+j*.9,ZL+.12));
    const contacto = capa(g,40,9,-8.5,-2.2,ZL+.17,.31);
    contacto.actualizar(p => {
      if (p.position.y < .78 || p.position.y > 1.6) {
        p.scale.y *= .54;
        p.rotation.set(0,0,.07*Math.sin(p.position.x));
      }
    });
    g.userData.vista = modo => {
      estratos.visible = modo>0;
      contacto.im.visible = modo===2;
    };
    return { grupo: g, marco: { ...vista([1,1.7,0],27,17,.4,.52), corte:vista([0,2,ZL],23.6,6.7), cerca:vista([-2.5,-.1,ZL],5,3.6,.04,.08) }, poner(e) { s = e; },
      tic(dt, t) { const m = META[Math.min(5, s.p)], k = Math.min(1, dt * 1.1); niv = suave(niv, m[0], k); bre = suave(bre, m[1], k); inu = suave(inu, m[2], dt>=1 ? 1 : k * .8);
        g.userData.sombra = Math.abs(bre-m[1])>.003;
        paso.visible = bre>.58;
        if (paso.visible) {
          const vertices = vertidos.attributes.position;
          for (let j=0;j<2;j++) for (let i=0;i<=16;i++) {
            const f = i/16, h = Math.max(.82,1.5*inu,niv*(1-f)**1.5);
            vertices.setXYZ(j*17+i,-6+15*f,h+.05,-2+(j-.5)*(5+8*f*f));
          }
          vertices.needsUpdate = true;
          vertidos.computeVertexNormals();
        }
        can.scale.y = niv; can.position.set(-14, niv / 2, 0); seg.forEach((q, i) => { const d = Math.abs(i - 6), a = Math.max(0, Math.min(1, bre * 1.6 - d * .25)) * (d < 3 ? 1 : 0); q.scale.y = 1 - .93 * a; });
        flo.visible = inu > .02; flo.scale.y = Math.max(.01, 1.5 * inu); flo.position.set(13.9, 1.5 * inu / 2, 0);
        ee.forEach((a, i) => { const q = (t * (.35 + .3 * a[0]) + a[1]) % 1, on = bre > .6; poner(esp, i, -6 + 15 * q, on ? Math.max(.9,1.5*inu, niv * (1 - q) ** 1.5) + .1 : -9, -2 + (a[2] - .5) * (6 + 9 * q), on ? .1 + .1 * a[0] : 0); }); esp.instanceMatrix.needsUpdate = true;
      },
      rotulos: () => [[-15, 7.4, 4, 'Canal'], [-2.5, 7.6, -10, 'Dique con vía'], [16, 4.2, -9, s.p < 2 ? 'Pueblo' : 'Zona inundada'], ...(s.p === 2 || s.p === 3 ? [[-1, 3.2, -1, 'Rompimiento']] : [])] };
  }

  function muestra() {
    const g = new T.Group(), NT = 7, R = 1.5;
    const trama = document.createElement('canvas');
    trama.width = trama.height = 128;
    const ctx = trama.getContext('2d');
    ctx.fillStyle = '#fff';
    for(let i=0;i<128;i+=4) {
      ctx.fillRect(i,0,1,128);
      ctx.fillRect(0,i,128,1);
    }
    const mapa = new T.CanvasTexture(trama);
    const rejilla = mate(0x909b97,{alphaMap:mapa,alphaTest:.31,roughness:.42,metalness:.55,side:T.DoubleSide});
    const plano = new T.Plane(new T.Vector3(0,0,-1),0);
     let s, r; const tam = [], gr = [], N = 260;
    for (let k = 0; k < NT; k++) { const y = 5.4 - k * .9, q = new T.Group(); const aro = new T.Mesh(new T.CylinderGeometry(R, R - .04, .5, 56, 1, true), mate(0xc9a24d, { metalness: .75, roughness: .32, side: T.DoubleSide })); q.add(aro); const malla = new T.Mesh(new T.CircleGeometry(R - .05, 48), k < NT - 1 ? rejilla : mate(0x8b9698,{side:T.DoubleSide})); malla.rotation.x = -Math.PI / 2; malla.position.y = -.22; q.add(malla); q.position.y = y; g.add(q); tam.push(q);
      const im = granos(N,[0xffffff,0xd6c4a1,0xe7ceac,0xb29a82,0xf9e6c3],1); im.frustumCulled = false; g.add(im); gr.push(im); }
    const base = new T.Mesh(new T.CylinderGeometry(1.9, 2.05, .4, 48), mate(C.acero,{metalness:.64,roughness:.32})); g.add(en(base, 0, -.55, 0)); for (const x of [-1.75, 1.75]) g.add(en(new T.Mesh(new T.CylinderGeometry(.06, .06, 7, 12), mate(C.acero, { metalness: .6 })), x, 2.8, 0));
    const pt = Array.from({ length: N }, () => [Math.sqrt(azar()) * (R - .18), azar() * 6.283, azar()]);
    const marco = {...vista([.35,2.55,0],3.4,4.15,.2,.32), corte:vista([.45,2.6,0],3.35,3.75,0,.07), cerca:vista([0,1.8,0],1.7,1.6,.2,.63)};
    let modo = 0;
    function seleccionar() {
      const indice = r ? r.ret.indexOf(Math.max(...r.ret)) : 0;
      marco.cerca.c[1] = 5.4-indice*.9;
      tam.forEach((q,k) => {
        q.visible = gr[k].visible = modo!==2 || k===indice;
        const aro = q.children[0].material;
        aro.clippingPlanes = modo>0 ? [plano] : null;
        aro.needsUpdate = true;
      });
    }
    g.userData.vista = v => { modo = v; seleccionar(); };
    return { grupo: g, marco,
      poner(e, resultado) { s = e; r = resultado || F.muestra(e.m); seleccionar(); const cc = [0x8a5a44, 0xb58d58, 0xe3c383][e.m]; gr.forEach((im, k) => { im.material.color.set(cc); const n0 = Math.round(N * Math.min(1, r.ret[k] / 45)), rr = .13 - .014 * k; im.count = n0; im.userData = { n0, rr }; }); },
      tic(dt, t) { const v = .035 * Math.sin(t * 22) * (Math.sin(t * .9) > 0 ? 1 : 0); tam.forEach(q => q.position.x = v); gr.forEach((im, k) => { const y = 5.4 - k * .9 - .2, { n0, rr } = im.userData; for (let i = 0; i < n0; i++) { const p = pt[(i * 7 + k * 31) % N]; poner(im, i, p[0] * Math.cos(p[1]) + v, y + rr + p[2] * .22 * Math.min(1, n0 / 120), p[0] * Math.sin(p[1]), rr * (.75 + .5 * p[2])); } im.instanceMatrix.needsUpdate = true; }); },
      rotulos: () => ['N.º 4', 'N.º 10', 'N.º 40', 'N.º 60', 'N.º 100', 'N.º 200', 'Fondo'].map((q, k) => [2.5, 5.4 - k * .9, .6, `${q}: ${n(r.ret[k], 0)} %`]) };
  }
  const n = (x, d) => x.toFixed(d).replace('.', ',');
  window.Escenas = { estudio, caso, muestra, dique, columna, consolida, falla, n };
})();
