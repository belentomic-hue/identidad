/* Avatar de Belén en puntillismo · prueba 1
   Un personaje 3D suave (cabeza grande, formas redondas) dibujado solo con puntos negros sobre blanco.
   Las piezas reales solo escriben profundidad (no se ven): sirven para que los puntos de atrás se oculten. */
window.Avatar = (() => {
  const T = THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- Escena ---------- */
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })   // se puede leer para disolverla en el fondo del menú;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0xF6F3EE, 0);
  renderer.domElement.id = 'avatar';
  document.body.prepend(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, .1, 100);

  const LUZ = new T.Vector3(-.55, .85, .65).normalize();
  const pointMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true,
    uniforms: { uSize: { value: 15 }, uPix: { value: renderer.getPixelRatio() }, uLight: { value: new T.Vector3() }, uMax: { value: 7 }, uArma: { value: 1 } },
    vertexShader: `
      attribute float aTone; attribute float aRand; attribute float aRim; attribute float aFuzz; attribute float aSz;
      uniform float uSize; uniform float uPix; uniform vec3 uLight; uniform float uMax; uniform float uArma;
      varying float vShow; varying float vTone;
      void main(){
        vec3 n = normalize(normalMatrix * normal);
        // Armado (al terminar la carga): cada punto llega desde la nube, con su propio retraso y un giro suave
        float dl = fract(aRand * 13.73 + aSz * 3.1) * 0.55;
        float k = clamp((uArma - dl) / 0.45, 0.0, 1.0);
        float e = 1.0 - pow(1.0 - k, 3.0);
        vec3 dir = normalize(vec3(sin(aRand * 311.7), cos(aRand * 173.3) * 0.7 + 0.35, sin(aRand * 97.1 + 1.3)));
        vec3 base = position + normal * (0.006 + aFuzz);
        vec3 p = mix(base + dir * (1.0 + fract(aRand * 57.3) * 1.5), base, e);
        float g = (1.0 - e) * 2.2, cg = cos(g), sg = sin(g);
        p.xz = mat2(cg, -sg, sg, cg) * p.xz;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vec3 v = normalize(-mv.xyz);
        float ndv = dot(n, v);
        float lam = max(dot(n, uLight), 0.0);
        float rim = pow(1.0 - abs(ndv), 2.2);
        float tone = aTone + (1.0 - lam) * 0.2 * (1.0 - aTone * 0.7) + rim * 0.62 * aRim;
        vShow = (k > 0.0 && (ndv > -0.08 || k < 0.98) && aRand < tone) ? 1.0 : 0.0;
        vTone = tone;
        gl_Position = projectionMatrix * mv;
        float s = uSize * (0.55 + aSz * 0.9) * (0.85 + clamp(tone, 0.0, 1.0) * 0.35) * uPix / -mv.z;
        gl_PointSize = vShow > 0.5 ? min(s, uMax * uPix) * (0.45 + 0.55 * e) : 0.0;
      }`,
    fragmentShader: `
      varying float vShow; varying float vTone;
      void main(){
        if (vShow < 0.5) discard;
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.18, d) * 0.92;
        gl_FragColor = vec4(vec3(0.067), a);
      }`
  });
  const depthMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });

  /* ---------- Muestreo de puntos sobre una pieza ---------- */
  const DENS = 15000; // puntos por unidad²
  function sample(geo, toneFn, opts = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const P = g.attributes.position.array, Nn = g.attributes.normal.array;
    const tris = P.length / 9, areas = new Float32Array(tris); let total = 0;
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3();
    for (let t = 0; t < tris; t++) {
      a.fromArray(P, t * 9); b.fromArray(P, t * 9 + 3); c.fromArray(P, t * 9 + 6);
      total += ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2; areas[t] = total;
    }
    const count = Math.round(total * DENS * (opts.dens || 1));
    const pos = [], nor = [], tone = [], rand = [], rim = [], fuzz = [], sz = [];
    const p = new T.Vector3(), n = new T.Vector3(), na = new T.Vector3(), nb = new T.Vector3(), nc = new T.Vector3();
    for (let i = 0; i < count; i++) {
      const r = rnd() * total; let lo = 0, hi = tris - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (areas[m] < r) lo = m + 1; else hi = m; }
      let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
      a.fromArray(P, lo * 9); b.fromArray(P, lo * 9 + 3); c.fromArray(P, lo * 9 + 6);
      na.fromArray(Nn, lo * 9); nb.fromArray(Nn, lo * 9 + 3); nc.fromArray(Nn, lo * 9 + 6);
      p.set(0, 0, 0).addScaledVector(a, w).addScaledVector(b, u).addScaledVector(c, v);
      n.set(0, 0, 0).addScaledVector(na, w).addScaledVector(nb, u).addScaledVector(nc, v).normalize();
      if (opts.shape) opts.shape(p, n);
      const res = toneFn(p, n);
      if (res === null) continue;
      const [tn, rk] = Array.isArray(res) ? res : [res, 1];
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
      tone.push(tn); rim.push(rk); rand.push(rnd()); fuzz.push(rnd() * (opts.fuzz ?? .018)); sz.push(rnd());
    }
    const pg = new T.BufferGeometry();
    pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    pg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    pg.setAttribute('aTone', new T.Float32BufferAttribute(tone, 1));
    pg.setAttribute('aRand', new T.Float32BufferAttribute(rand, 1));
    pg.setAttribute('aRim', new T.Float32BufferAttribute(rim, 1));
    pg.setAttribute('aFuzz', new T.Float32BufferAttribute(fuzz, 1));
    pg.setAttribute('aSz', new T.Float32BufferAttribute(sz, 1));
    const pts = new T.Points(pg, pointMat); pts.frustumCulled = false; pts.renderOrder = 1;
    return pts;
  }
  let totalPts = 0;
  function pieza(parent, geo, toneFn, opts = {}) {
    geo.computeVertexNormals && !geo.attributes.normal && geo.computeVertexNormals();
    if (opts.depth !== false) { const m = new T.Mesh(geo, depthMat); m.renderOrder = 0; parent.add(m); }
    const pts = sample(geo, toneFn, opts); parent.add(pts); totalPts += pts.geometry.attributes.position.count;
    return pts;
  }
  const grupo = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const capsula = (r, len, sx = 1, sz = 1) => { const g = new T.CapsuleGeometry(r, len, 10, 18); g.scale(sx, 1, sz); return g; };

  /* ---------- Tonos (0 = blanco, 1 = negro) ---------- */
  const PIEL = .05, NEGRO = .88, BLANCO = .02;

  /* ---------- Personaje ---------- */
  const raiz = grupo(scene);
  const R = {}; // articulaciones
  R.pelvis = grupo(raiz, 0, .98, 0);

  // Falda blanca tipo cargo, a media pierna
  const perfil = [[.2, .16], [.235, .07], [.262, -.06], [.29, -.24], [.31, -.42], [.318, -.5]].map(([r, y]) => new T.Vector2(r, y));
  R.falda = grupo(R.pelvis);
  const faldaG = new T.LatheGeometry(perfil, 48); { const na = faldaG.attributes.normal.array; for (let i = 0; i < na.length; i++) na[i] *= -1; }
  pieza(R.falda, faldaG, (p, n) => {
    const ang = Math.atan2(p.x, p.z);
    let t = BLANCO;
    // bolsillos laterales (contorno)
    for (const c of [Math.PI / 2, -Math.PI / 2]) {
      const da = Math.abs(ang - c), inA = da < .32, inY = p.y < -.12 && p.y > -.36;
      if (inA && inY && (da > .26 || p.y > -.15 || p.y < -.33)) t = .55;
      if (inA && Math.abs(p.y + .14) < .012) t = .5;
    }
    if (p.y < -.485) t = .45; // ruedo
    return [t, 1.25];
  }, { fuzz: .008 });

  // Cinturón ancho de tachas
  const cint = grupo(R.pelvis, 0, .115, 0); cint.rotation.z = .07;
  const tor = new T.CylinderGeometry(.238, .232, .1, 56, 1, true); tor.scale(1, 1, .9);
  pieza(cint, tor, (p) => {
    const ang = Math.atan2(p.x, p.z);
    const tacha = Math.sin(ang * 44) > .8 && Math.abs(Math.abs(p.y) - .033) < .012;
    return [tacha ? .12 : NEGRO, .3];
  });

  // Torso con top negro transparente y la guata a la vista
  R.torso = grupo(R.pelvis, 0, .12, 0);
  pieza(R.torso, capsula(.2, .2, 1.08, .82).translate(0, .26, 0), (p) => {
    if (p.y < .07) return [PIEL, .9];                          // guata
    if (p.y > .2 && p.y < .44) return [.88, .25];              // banda opaca del top
    return [.62 + Math.sin(p.y * 160) * .06, .35];            // tela transparente
  });
  // Cuello alto con collar plateado
  R.cuello = grupo(R.torso, 0, .56, 0);
  pieza(R.cuello, new T.CylinderGeometry(.068, .075, .16, 18, 1, true).translate(0, .06, 0), (p) => {
    if (Math.abs(p.y - .0) < .012) return [.1, .3];             // collar
    return [p.y < .03 ? .8 : PIEL, .6];
  }, { dens: 1.3 });

  // Cabeza grande y redonda (tierna), con lentes oscuros y boca pequeña
  R.cabeza = grupo(R.torso, 0, .66, 0);
  const cab = new T.SphereGeometry(.245, 48, 36); cab.scale(.97, 1.02, .97); cab.translate(0, .2, 0);
  pieza(R.cabeza, cab, (p, n) => {
    const x = p.x, y = p.y - .2, front = n.z;
    if (front > .2) {
      for (const sx of [-.09, .09]) {                         // lentes
        const e = ((x - sx) / .085) ** 2 + ((y + .0) / .056) ** 2;
        if (e < 1) return [1.05, .1];
        if (e < 1.4) return [.9, .1];                          // marco
      }
      if (Math.abs(x) < .02 && Math.abs(y - .005) < .012) return [.8, .1]; // puente
      if (Math.abs(x) < .03 && Math.abs(y + .12) < .009) return [.7, .1]; // boca
      if (Math.abs(x) < .012 && y < -.03 && y > -.075) return [.22, .1];   // nariz suave
    }
      if (front > .2) for (const sx of [-.12, .12]) if (((x - sx) / .04) ** 2 + ((y + .075) / .028) ** 2 < 1) return [.16, .1]; // mejillas
    return [PIEL, .7];
  }, { dens: 3 });

  // Pelo corto tipo bob con partidura al medio (solo puntos, más esponjoso)
  const pelo = new T.SphereGeometry(.266, 56, 40); pelo.scale(.98, 1.05, 1.0); pelo.translate(0, .2, 0);
  pieza(R.cabeza, pelo, (p, n) => {
    const y = p.y - .2;
    if (y < -.155) return null;                                  // largo: hasta el mentón
    if (n.z > .28 && y < .13 && Math.abs(p.x) < .175) return null; // ventana de la cara
    if (Math.abs(p.x) < .014 && y > .14 && n.z > -.2) return [.35, .2]; // partidura
    const brillo = Math.max(0, n.x * -.5 + n.y * .6) * .25;
    return [.93 - brillo, .35];
  }, {
    depth: false, fuzz: .032, dens: 2.4,
    shape: (p, n) => { const y = p.y - .2; const f = 1 + .13 * ss(.02, -.155, y); p.x *= f; p.z *= f; } // puntas del bob hacia afuera
  });

  // Brazos (sin mangas) con pulseras
  for (const lado of [1, -1]) {
    const hombro = grupo(R.torso, .25 * lado, .44, 0); hombro.rotation.z = .06 * lado;
    pieza(hombro, new T.SphereGeometry(.078, 18, 14), () => [PIEL, .6]);
    pieza(hombro, capsula(.07, .2).translate(0, -.15, 0), () => [PIEL, .9]);
    const codo = grupo(hombro, 0, -.31, 0);
    pieza(codo, capsula(.056, .19).translate(0, -.14, 0), (p) => [(p.y < -.2 && p.y > -.26 && (lado > 0 || p.y < -.235)) ? .8 : PIEL, .9]);
    const mano = grupo(codo, 0, -.3, 0);
    const mg = new T.SphereGeometry(.064, 18, 14); mg.scale(.82, 1.15, .62); mg.translate(0, -.04, 0);
    pieza(mano, mg, () => [PIEL, .9]);
    R['hombro' + (lado > 0 ? 'I' : 'D')] = hombro; R['codo' + (lado > 0 ? 'I' : 'D')] = codo;
  }

  // Piernas con calcetín y zapato negro
  for (const lado of [1, -1]) {
    const cadera = grupo(R.pelvis, .105 * lado, -.02, 0);
    pieza(cadera, capsula(.088, .28).translate(0, -.22, 0), () => [PIEL, .8]);
    const rodilla = grupo(cadera, 0, -.45, 0);
    pieza(rodilla, capsula(.066, .3).translate(0, -.2, 0), (p) => [p.y < -.27 ? .82 : PIEL, .9]);
    const pie = grupo(rodilla, 0, -.43, 0);
    const zg = new T.RoundedBoxGeometry(.12, .09, .23, 3, .04); zg.translate(0, -.035, .045);
    pieza(pie, zg, () => [.9, .3]);
    R['cadera' + (lado > 0 ? 'I' : 'D')] = cadera; R['rodilla' + (lado > 0 ? 'I' : 'D')] = rodilla; R['pie' + (lado > 0 ? 'I' : 'D')] = pie;
  }

  // Sombra en el suelo, también de puntos
  const suelo = new T.CircleGeometry(.62, 48); suelo.rotateX(-Math.PI / 2); suelo.translate(0, .004, 0); suelo.scale(1, 1, .55);
  const sombra = pieza(raiz, suelo, (p) => { const r = Math.hypot(p.x / .62, p.z / .34); return [.55 * Math.pow(clamp(1 - r), 1.6), 0]; }, { depth: false, fuzz: 0, dens: .6 });

  /* ---------- Movimiento ---------- */
  const M = { w: 0, yaw: 0, cam: 0, mirX: 0, mirY: 0 };
  function pose(t, fase) {
    // Caminata con rebote suave (tierna) y reposo que respira y cambia el peso de pie
    const w = M.w, ph = fase ?? t * Math.PI * 2 / 1.08, s = Math.sin(ph), c = Math.cos(ph);
    const thI = -.46 * s * w, thD = .46 * s * w;
    const knI = w * (.08 + .82 * Math.max(0, c)), knD = w * (.08 + .82 * Math.max(0, -c));
    R.caderaI.rotation.x = thI; R.caderaD.rotation.x = thD;
    R.rodillaI.rotation.x = knI; R.rodillaD.rotation.x = knD;
    R.pieI.rotation.x = -(thI + knI) * .8 + w * .16 * Math.max(0, -s);
    R.pieD.rotation.x = -(thD + knD) * .8 + w * .16 * Math.max(0, s);
    const resp = Math.sin(t * 1.6) * .014 * (1 - w);            // respiración
    const peso = Math.sin(t * .55) * (1 - w);                    // cambia el peso de un pie al otro
    const rebote = Math.pow(Math.abs(Math.cos(ph)), 1.6);        // sube en cada paso
    R.pelvis.position.y = .98 + w * (.045 * rebote - .03) + resp * .4;
    R.pelvis.position.x = peso * .018;
    R.pelvis.rotation.y = w * .14 * s;
    R.pelvis.rotation.z = w * .05 * s + peso * .03;
    R.falda.rotation.y = -R.pelvis.rotation.y * .5; R.falda.rotation.x = .05 * w * c; R.falda.rotation.z = -.04 * w * s;
    R.torso.rotation.y = -w * .2 * s; R.torso.rotation.x = .06 * w; R.torso.rotation.z = -w * .04 * s - peso * .035;
    R.torso.scale.set(1 + resp, 1 + resp * .6, 1 + resp);
    R.hombroI.rotation.x = w * .58 * s; R.hombroD.rotation.x = -w * .58 * s;
    R.hombroI.rotation.z = .07 + (1 - w) * (.03 + resp); R.hombroD.rotation.z = -.07 - (1 - w) * (.03 + resp);
    R.codoI.rotation.x = -(.2 + w * .45 * Math.max(0, -s)); R.codoD.rotation.x = -(.2 + w * .45 * Math.max(0, s));
    R.codoI.rotation.z = 0; R.codoD.rotation.z = 0;
    // Cabeza: estabiliza el paso, rebota un poco y mira hacia el cursor cuando está quieta
    R.cabeza.rotation.y = -R.torso.rotation.y * .75 + M.mirX * (1 - w * .6);
    R.cabeza.rotation.x = .045 * Math.sin(2 * ph) * w + M.mirY;
    R.cabeza.rotation.z = w * .04 * s + (1 - w) * (Math.sin(t * .5) * .05 + peso * .03);
  }



  const LUZv = new T.Vector3();
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    pointMat.uniforms.uPix.value = renderer.getPixelRatio() * (h / 900);
  }
  addEventListener('resize', resize); resize();
  // encuadre: cerca 0 = cuerpo entero … 1 = de la cintura para arriba; dx corre el encuadre a un lado
  function render({ cerca = 0, dx = 0 } = {}) {
    const aspect = innerWidth / innerHeight, fit = aspect < .8 ? 1.45 : 1;
    const e = cerca * cerca * (3 - 2 * cerca);
    const ty = mix(1.02, 1.6, e), dist = mix(6.6 * fit, 3.9 * fit, e);
    camera.position.set(dx, ty + mix(.25, .06, e), dist);
    camera.lookAt(dx, ty, 0);
    camera.updateMatrixWorld();
    LUZv.copy(LUZ).transformDirection(camera.matrixWorldInverse);
    pointMat.uniforms.uLight.value.copy(LUZv);
    pointMat.uniforms.uMax.value = mix(5, 4.4, e);
    renderer.render(scene, camera);
  }
  // dónde queda el pecho del avatar en la pantalla (px): ahí llegan los puntos de la rueda de carga
  const _v = new T.Vector3();
  function centro() {
    raiz.updateMatrixWorld(); _v.set(0, 1.35, 0).applyMatrix4(raiz.matrixWorld).project(camera);
    return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight };
  }
  const armar = v => { pointMat.uniforms.uArma.value = v; };
  return { M, R, pose, raiz, sombra, render, centro, armar, canvas: renderer.domElement, puntos: () => totalPts };
})();
