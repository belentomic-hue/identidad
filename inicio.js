/* Belén Tomic · Portafolio · fase 3 — carga y portada
   1. La rueda de 96 puntos se llena con lo que de verdad se descarga: three.js y el retrato
      (64.000 puntos sacados de un cuadro del video de Belén, como una fotocopia).
   2. Al llegar a 100, cada punto deja la rueda y vuela en arco a su lugar: el retrato se arma.
      Una banda de tinta la recorre una vez.
   3. Aparece la hoja: titular de afiche, marcos de cámara, anotaciones con líneas, índice.
      El cursor es una lupa: los puntos cercanos se hinchan y se tiñen de azul, y la cabeza lo sigue. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hoja = document.querySelector('.hoja');
  const carga = hoja.querySelector('.carga');
  const num = carga.querySelector('.c-num');
  const anillo = carga.querySelector('.anillo');
  const reg = k => carga.querySelector(`.c-registro [data-k="${k}"] b`);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, '0');

  /* ---------- 1. La rueda ---------- */
  const NS = 'http://www.w3.org/2000/svg', N_ANILLO = 96, R_ANILLO = 92;
  const circulos = [];
  for (let i = 0; i < N_ANILLO; i++) {
    const a = i / N_ANILLO * Math.PI * 2 - Math.PI / 2;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', (R_ANILLO * Math.cos(a)).toFixed(2));
    c.setAttribute('cy', (R_ANILLO * Math.sin(a)).toFixed(2));
    c.setAttribute('r', 1.6);
    anillo.appendChild(c); circulos.push(c);
  }

  // Descargas con progreso real (los tamaños se conocen: el servidor puede comprimir y mentir el largo)
  const T_MOTOR = 686300, T_PUNTOS = 682668;
  const bytes = { motor: 0, puntos: 0 };
  async function bajar(url, k) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url + ' ' + res.status);
    if (!res.body || !res.body.getReader) { const b = await res.arrayBuffer(); bytes[k] = b.byteLength; return b; }
    const lector = res.body.getReader(), trozos = [];
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      trozos.push(value); bytes[k] += value.length;
    }
    const out = new Uint8Array(bytes[k]); let o = 0;
    for (const t of trozos) { out.set(t, o); o += t.length; }
    return out.buffer;
  }
  const motor = window.THREE ? Promise.resolve() : bajar('three.min.js', 'motor').then(b => new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = URL.createObjectURL(new Blob([b], { type: 'text/javascript' }));
    s.onload = ok; s.onerror = mal; document.head.appendChild(s);
  }));
  // los puntos viajan en base64 (img/belen-puntos.txt): 8 bytes por punto
  const puntos = bajar('img/belen-puntos.txt', 'puntos').then(b => {
    const s = new TextDecoder().decode(b).trim(), bin = atob(s), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { reg('tipos').textContent = 'OK'; });

  let mostrado = 0, encendidos = 0, todo = false;
  const t0 = performance.now(), MIN = reduce ? 200 : 1700;
  Promise.all([motor, puntos]).then(([, b]) => { todo = true; preparar(b); })
    .catch(err => { num.textContent = 'ERR'; carga.querySelector('.c-eti').textContent = 'No se pudo cargar · recarga la página'; console.error(err); });

  function tickCarga(now) {
    const real = (Math.min(bytes.motor, T_MOTOR) + Math.min(bytes.puntos, T_PUNTOS)) / (T_MOTOR + T_PUNTOS);
    const meta = Math.min(todo ? 1 : Math.min(real, .99), clamp((now - t0) / MIN));
    mostrado += (meta - mostrado) * (reduce ? 1 : .12);
    if (todo && meta >= 1 && mostrado > .996) mostrado = 1;
    const pct = Math.round(mostrado * 100);
    num.textContent = String(pct).padStart(3, '0');
    carga.setAttribute('aria-valuenow', pct);
    while (encendidos < N_ANILLO && encendidos / N_ANILLO < mostrado) circulos[encendidos++].setAttribute('data-on', '');
    reg('motor').textContent = String(Math.round(clamp(bytes.motor / T_MOTOR) * 100) || (window.THREE ? 100 : 0)).padStart(3, '0') + '%';
    reg('puntos').textContent = String(Math.round(clamp(bytes.puntos / T_PUNTOS) * 100)).padStart(3, '0') + '%';
    if (mostrado >= 1 && listoEscena) { setTimeout(arrancar, reduce ? 0 : 380); return; }
    requestAnimationFrame(tickCarga);
  }
  requestAnimationFrame(tickCarga);

  /* ---------- 2. El retrato ---------- */
  let listoEscena = false, T, renderer, scene, camera, mat, polvoMat, vista = { h: 2.6, cy: .25, dist: 5 };
  const raton = { x: innerWidth * .5, y: innerHeight * .45, dentro: false };
  const ANCLAS = { lentes: [.12, .727, .24], mano: [-.298, -.071, .15], pies: [.002, -.975, .1] };

  function preparar(buf) {
    T = window.THREE;
    const dv = new DataView(buf), n = buf.byteLength / 8;
    const pos = new Float32Array(n * 3), tono = new Float32Array(n), azar = new Float32Array(n), parte = new Float32Array(n);
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      pos[i * 3] = dv.getInt16(i * 8, true) / 1e4;
      pos[i * 3 + 1] = dv.getInt16(i * 8 + 2, true) / 1e4;
      pos[i * 3 + 2] = dv.getInt16(i * 8 + 4, true) / 1e4;
      tono[i] = dv.getUint8(i * 8 + 6) / 255;
      parte[i] = dv.getUint8(i * 8 + 7);
      azar[i] = rnd();
    }
    renderer = new T.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    document.getElementById('escena').appendChild(renderer.domElement);
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(30, 1, .1, 100);

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aTono', new T.BufferAttribute(tono, 1));
    geo.setAttribute('aAzar', new T.BufferAttribute(azar, 1));
    geo.setAttribute('aParte', new T.BufferAttribute(parte, 1));
    mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: {
        uT: { value: 0 }, uArma: { value: reduce ? 1 : 0 }, uTam: { value: 9 }, uAnillo: { value: 1 }, uCentro: { value: 0 },
        uLuz: { value: new T.Vector3(0, 0, 0) }, uLuzOn: { value: 0 }, uBanda: { value: 99 }, uCabeza: { value: new T.Vector2() },
        uTinta: { value: new T.Color('#131313') }, uAzul: { value: new T.Color('#2E4FD0') }, uRojo: { value: new T.Color('#C7321F') }
      },
      vertexShader: `
        attribute float aTono; attribute float aAzar; attribute float aParte;
        uniform float uT, uArma, uTam, uAnillo, uLuzOn, uBanda, uCentro; uniform vec3 uLuz; uniform vec2 uCabeza;
        varying float vA, vLupa, vBanda, vParte;
        void main(){
          vec3 p = position;
          // la cabeza gira hacia el cursor; el cuerpo la acompaña un poco
          float cab = smoothstep(.5, .7, p.y);
          vec2 g = uCabeza * (.15 + .85 * cab);
          vec3 q = p - vec3(0., .55, 0.);
          float c = cos(g.x), s = sin(g.x); q.xz = vec2(c*q.x + s*q.z, -s*q.x + c*q.z);
          float c2 = cos(g.y), s2 = sin(g.y); q.yz = vec2(c2*q.y - s2*q.z, s2*q.y + c2*q.z);
          p = q + vec3(0., .55, 0.);
          // respira
          p.z += sin(uT * 1.3 + aAzar * 60.) * .004;
          p.x += sin(uT * .5) * .006 * (p.y + 1.);
          vec3 casa = p;
          // entrada: desde la rueda, cada punto con su retraso, en arco hacia la cámara
          float r2 = fract(sin(aAzar * 91.7) * 43758.5453);
          float t = clamp((uArma - aAzar * .45) / .55, 0., 1.);
          float e = t < .5 ? 4.*t*t*t : 1. - pow(-2.*t + 2., 3.) / 2.;
          float th = aAzar * 6.2831853 - 1.5707963;
          vec3 ini = vec3(cos(th), -sin(th), 0.) * uAnillo * (1. + (r2 - .5) * .06) + vec3(0., uCentro, 0.);
          p = mix(ini, casa, e) + vec3(sin(aAzar * 40. + uT * .3), cos(aAzar * 31.), .9 + r2 * 1.4) * sin(e * 3.14159) * .38;
          // lupa del cursor y banda de tinta
          float d = distance(casa.xy, uLuz.xy);
          float lupa = exp(-d * d * 40.) * uLuzOn;
          float b = casa.y - casa.x * .5 - uBanda;
          float banda = exp(-b * b * 9.);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          float tam = uTam * (.5 + aTono * .95) * (.72 + r2 * .6) * (1. + lupa * 1.1 + banda * .55);
          gl_PointSize = tam / -mv.z;
          vA = clamp((.14 + .86 * aTono) * mix(.55, 1., e) * (1. + lupa * .7 + banda * .9), 0., 1.);
          vLupa = lupa; vBanda = banda; vParte = aParte;
        }`,
      fragmentShader: `
        uniform vec3 uTinta, uAzul, uRojo;
        varying float vA, vLupa, vBanda, vParte;
        void main(){
          float r = length(gl_PointCoord - .5);
          if (r > .5) discard;
          float a = exp(-14. * r * r) * vA;
          vec3 col = mix(uTinta, uAzul, clamp(vLupa * .6, 0., 1.));
          if (vParte > .5) col = mix(col, uRojo, clamp(vBanda * .9, 0., 1.));
          gl_FragColor = vec4(col, a);
        }`
    });
    const retrato = new T.Points(geo, mat); retrato.frustumCulled = false; scene.add(retrato);

    // polvo de fotocopia que sube despacio
    const NP = 520, pp = new Float32Array(NP * 3), pa = new Float32Array(NP);
    for (let i = 0; i < NP; i++) { pp[i * 3] = (rnd() - .5) * 7; pp[i * 3 + 1] = (rnd() - .5) * 5; pp[i * 3 + 2] = (rnd() - .5) * 3; pa[i] = rnd(); }
    const gp = new T.BufferGeometry();
    gp.setAttribute('position', new T.BufferAttribute(pp, 3)); gp.setAttribute('aAzar', new T.BufferAttribute(pa, 1));
    polvoMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uTam: { value: 9 } },
      vertexShader: `attribute float aAzar; uniform float uT, uTam; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y + 2.5 + uT * (.02 + aAzar * .04), 5.) - 2.5; p.x += sin(uT * .2 + aAzar * 40.) * .12;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = uTam * (.4 + aAzar) / -mv.z; vA = .12 + aAzar * .22; }`,
      fragmentShader: `uniform float uOn; varying float vA; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard;
          gl_FragColor = vec4(vec3(.07), exp(-14. * r * r) * vA * uOn); }`
    });
    const polvo = new T.Points(gp, polvoMat); polvo.frustumCulled = false; scene.add(polvo);

    ajustar(); addEventListener('resize', ajustar);
    listoEscena = true;
    renderer.render(scene, camera);
  }

  // Encuadre: el retrato llena casi todo el alto, un poco bajo para dejar el titular libre
  function ajustar() {
    const w = innerWidth, h = innerHeight, asp = w / h, movil = w <= 760;
    const tan = Math.tan(15 * Math.PI / 180);
    vista.h = movil ? Math.max(2.95, 1.05 / asp) : 2.62;
    vista.cy = movil ? .08 : .25;
    vista.dist = vista.h / 2 / tan;
    renderer.setSize(w, h, false);
    camera.aspect = asp; camera.updateProjectionMatrix();
    camera.position.set(0, vista.cy, vista.dist); camera.lookAt(0, vista.cy, 0);
    const dpr = renderer.getPixelRatio();
    // un punto de tono medio mide ~2,3 px de pantalla
    mat.uniforms.uTam.value = 2.35 * vista.dist / .975 * dpr * (h / 900) * (movil ? 1.1 : 1);
    polvoMat.uniforms.uTam.value = 9 * dpr * (h / 900);
    // la rueda del SVG (92 px) en unidades de la escena; nace en el centro de la pantalla (y = cy)
    mat.uniforms.uAnillo.value = R_ANILLO * vista.h / h;
    mat.uniforms.uCentro.value = vista.cy;
    if (fase !== 'carga') dibujarLineas();
  }

  // de la escena a la pantalla (px)
  const _v = { x: 0, y: 0 };
  function aPantalla([x, y]) {
    const h = innerHeight, w = innerWidth;
    _v.x = w / 2 + x / vista.h * h;
    _v.y = h / 2 - (y - vista.cy) / vista.h * h;
    return { x: _v.x, y: _v.y };
  }

  /* ---------- 3. La hoja ---------- */
  let fase = 'carga', tA = 0;
  function arrancar() {
    tA = performance.now();
    requestAnimationFrame(cuadro);
  }

  // titular: cada palabra sube desde su máscara
  hoja.querySelectorAll('.titular .pal').forEach((p, i) => {
    const s = document.createElement('span'); s.textContent = p.textContent; p.textContent = ''; p.appendChild(s);
    s.style.transitionDelay = (.12 + i * .07) + 's';
  });

  function abrir() {
    fase = 'lista'; hoja.dataset.fase = 'lista';
    dibujarLineas(true);
    setTimeout(() => hoja.classList.add('asentada'), 2200);   // ya entró todo: el hover sin retrasos
  }

  // índice: cada nombre tiene su copia en serif cursiva para rodar en el hover
  hoja.querySelectorAll('.indice .i-t').forEach(t => {
    const txt = t.textContent; t.innerHTML = `<span>${txt}</span><span aria-hidden="true">${txt}</span>`;
  });

  // fotos e índice llevan a su proyecto; mientras no exista, avisa
  const aviso = hoja.querySelector('.aviso'); let avisoT = 0;
  hoja.querySelectorAll('.indice a, a.rec').forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    // un proyecto con página propia: la foto crece hasta llenar la pantalla y se entra
    if (!href.startsWith('#')) {
      e.preventDefault();
      const img = a.querySelector('img'), r = (img || a).getBoundingClientRect();
      try { sessionStorage.setItem('vuelo', JSON.stringify({ src: img ? img.getAttribute('src') : '' })); } catch (err) {}
      if (reduce || !img) { location.href = href; return; }
      const d = document.createElement('div');
      Object.assign(d.style, { position: 'fixed', zIndex: 80, background: `#111 url(${img.getAttribute('src')}) center/cover`, left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      document.body.appendChild(d);
      d.animate([{ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }, { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px' }],
        { duration: 750, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }).onfinish = () => { location.href = href; };
      return;
    }
    const id = href.slice(1), destino = document.getElementById(id);
    if (destino) return;                         // cuando el capítulo exista, el enlace funciona solo
    e.preventDefault();
    const nombre = a.querySelector('.i-t span') ? a.querySelector('.i-t span').textContent : a.getAttribute('aria-label').replace('Ver ', '');
    aviso.textContent = `${nombre} · en construcción`;
    aviso.style.left = Math.min(innerWidth - 160, Math.max(160, e.clientX)) + 'px';
    aviso.style.top = Math.min(innerHeight - 50, e.clientY + 26) + 'px';
    aviso.classList.add('ver'); clearTimeout(avisoT);
    avisoT = setTimeout(() => aviso.classList.remove('ver'), 1800);
  }));

  // líneas, nodos y tiempos: se calculan desde los puntos reales del retrato
  const svg = document.getElementById('lineas');
  const notas = [...hoja.querySelectorAll('.nota')];
  const rec1 = hoja.querySelector('.rec-1'), rec2 = hoja.querySelector('.rec-2'), rec3 = hoja.querySelector('.rec-3'), vertical = hoja.querySelector('.vertical');
  const trazoRojo = hoja.querySelector('.t-rojo'), trazoAzul = hoja.querySelector('.t-azul');
  const TIEMPOS = ['12:48:19', '52:18:11', '02:28:54', '17:48:50', '92:28:54', '39:38:30'];
  function dibujarLineas(animar) {
    const w = innerWidth, h = innerHeight, movil = w <= 760;
    const A = {}; for (const k in ANCLAS) A[k] = aPantalla(ANCLAS[k]);
    const out = []; let ti = 0;
    const nodo = (x, y) => out.push(`<circle cx="${x}" cy="${y}" r="2.4"/>`);
    const tiempo = (x, y, anc = 'start') => out.push(`<text x="${x}" y="${y}" text-anchor="${anc}">${TIEMPOS[ti++ % TIEMPOS.length]}</text>`);
    const linea = (d) => out.push(`<path pathLength="1" d="${d}"/>`);
    // “OBSERVA” → lentes
    const nO = notas[0], oX = Math.min(w - 150, A.lentes.x + w * (movil ? .2 : .19)), oY = A.lentes.y - h * (movil ? .03 : .07);
    nO.style.left = oX + 'px'; nO.style.top = oY + 'px';
    linea(`M${oX - 10} ${oY} L${oX - 60} ${oY} L${A.lentes.x + 34} ${A.lentes.y}`); nodo(oX - 10, oY); nodo(A.lentes.x + 34, A.lentes.y);
    tiempo(oX - 60, oY - 9);
    if (!movil) {
      // “HACE” → mano
      const nH = notas[1], hX = A.mano.x - w * .17, hY = Math.min(A.mano.y + h * .16, h - 70);
      nH.style.left = hX + 'px'; nH.style.top = hY + 'px'; nH.style.display = '';
      const hW = nH.offsetWidth;
      linea(`M${hX + hW + 10} ${hY} L${A.mano.x - 30} ${hY} L${A.mano.x - 8} ${A.mano.y + 6}`); nodo(hX + hW + 10, hY); nodo(A.mano.x - 8, A.mano.y + 6);
      tiempo(A.mano.x - 30, hY + 16, 'end');
      // “HABITA” → pies
      const nB = notas[2], bX = A.pies.x + w * .13, bY = Math.min(h - 96, A.pies.y - h * .06);
      nB.style.left = bX + 'px'; nB.style.top = bY + 'px'; nB.style.display = '';
      linea(`M${bX - 10} ${bY} L${A.pies.x + 40} ${A.pies.y - 6}`); nodo(bX - 10, bY); nodo(A.pies.x + 40, A.pies.y - 6);
      tiempo(bX - 10, bY + 18);
      // marcos de cámara: codo entre ellos, y una diagonal larga del primero a la cabeza
      const r1 = rec1.getBoundingClientRect(), r2 = rec2.getBoundingClientRect();
      linea(`M${r1.left + r1.width * .45} ${r1.bottom} L${r1.left + r1.width * .45} ${r2.top + r2.height * .55} L${r2.left} ${r2.top + r2.height * .55}`);
      linea(`M${r2.right} ${r2.top + r2.height * .3} L${hX - 18} ${r2.top + r2.height * .3} L${hX - 18} ${hY}`); nodo(hX - 18, hY);
      const kY = Math.max(h * .25, A.lentes.y - h * .08), kX = A.lentes.x - w * .14;
      linea(`M${r1.right} ${r1.top + 8} L${kX} ${kY} L${A.lentes.x - w * .075} ${A.lentes.y}`); nodo(kX, kY); nodo(A.lentes.x - w * .075, A.lentes.y);
      tiempo(kX - 6, kY - 8, 'end');
      // regla horizontal a la altura de las manos, con cortes, como en una hoja técnica
      const ry = A.mano.y + h * .055;
      linea(`M${w * .62} ${ry} L${w * .7} ${ry} M${w * .715} ${ry} L${w * .74} ${ry} M${w * .755} ${ry} L${w - 28} ${ry}`);
      // el tercer marco cuelga de la regla
      const r3 = rec3.getBoundingClientRect(), x3 = r3.left + r3.width * .5;
      linea(`M${x3} ${ry} L${x3} ${r3.top}`); nodo(x3, ry); tiempo(x3 + 8, ry - 8);
      vertical.style.left = (A.lentes.x + w * .3) + 'px'; vertical.style.top = (h * .3) + 'px';
    } else { notas[1].style.display = notas[2].style.display = 'none'; }
    svg.innerHTML = out.join('');
    // trazos de lápiz: rayas rojas junto a los lentes, una línea azul que baja desde la mano
    const L = A.lentes, M = A.mano;
    trazoRojo.setAttribute('d', `M${L.x + 52} ${L.y - 30} q6 -8 12 -2 M${L.x + 70} ${L.y - 12} q9 4 4 12 M${L.x + 58} ${L.y + 14} l10 6 M${L.x + 80} ${L.y + 26} q3 7 -4 9`);
    trazoAzul.setAttribute('d', `M${M.x - 40} ${M.y - 70} c-18 14 -10 30 -34 34 s-30 4 -36 22 c-4 10 -22 8 -30 16`);
    if (animar) {
      svg.querySelectorAll('path').forEach((p, i) => {
        p.style.strokeDasharray = 1; p.style.strokeDashoffset = 1;
        p.style.transition = reduce ? 'none' : `stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1) ${.8 + i * .12}s`;
        requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = 0; }));
      });
      svg.querySelectorAll('circle,text').forEach((c, i) => { c.style.opacity = 0; c.style.transition = `opacity .4s ${1.2 + i * .05}s`; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 1; })); });
      [trazoRojo, trazoAzul].forEach((p, i) => {
        const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
        p.style.transition = reduce ? 'none' : `stroke-dashoffset 1.4s ease ${2 + i * .4}s`;
        requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = 0; }));
      });
      // las notas se escriben letra por letra
      notas.forEach((nn, i) => {
        const txt = nn.dataset.txt || (nn.dataset.txt = nn.textContent);
        nn.textContent = '';
        let k = 0; const ini = 1300 + i * 380;
        setTimeout(function escribir() { nn.textContent = txt.slice(0, ++k); if (k < txt.length) setTimeout(escribir, 45); }, reduce ? 0 : ini);
      });
    } else {
      svg.querySelectorAll('path').forEach(p => { p.style.strokeDasharray = 'none'; });
    }
  }

  /* ---------- 4. El cuadro ---------- */
  const mira = hoja.querySelector('.mira'), miraT = mira.querySelector('span'), coord = hoja.querySelector('.p-coord');
  const recTC = [...hoja.querySelectorAll('.r-tc')];
  const reloj = document.getElementById('reloj');
  addEventListener('pointermove', e => { raton.x = e.clientX; raton.y = e.clientY; raton.dentro = true; }, { passive: true });
  let sobre = null;
  hoja.addEventListener('pointerover', e => { sobre = e.target.closest('a'); mira.classList.toggle('sobre', !!sobre); });
  document.addEventListener('pointerleave', () => { raton.dentro = false; });
  const hora = tz => new Intl.DateTimeFormat('es-CL', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
  let ultimoSeg = -1, lx = 0, ly = .6, prev = 0, bandaT = -1, mx2 = innerWidth / 2, my2 = innerHeight / 2;

  function cuadro(now) {
    const dt = Math.min(.05, (now - (prev || now)) / 1000); prev = now;
    const t = (now - tA) / 1000;
    const u = mat.uniforms;
    u.uT.value = t; polvoMat.uniforms.uT.value = t;
    u.uArma.value = reduce ? 1 : Math.min(1, t / 2.6);
    if (fase === 'carga' && u.uArma.value > .55) abrir();
    polvoMat.uniforms.uOn.value += (1 - polvoMat.uniforms.uOn.value) * (1 - Math.exp(-dt * .8));
    // banda de tinta, una vez, cuando termina de armarse
    if (bandaT < 0 && u.uArma.value >= 1) bandaT = t;
    u.uBanda.value = bandaT >= 0 && !reduce ? 2.4 - (t - bandaT) * 3.4 : 99;
    if (u.uBanda.value < -3) u.uBanda.value = 99;
    // lupa y cabeza
    const mx = (raton.x / innerWidth - .5) * vista.h * camera.aspect;
    const my = vista.cy - (raton.y / innerHeight - .5) * vista.h;
    const k = 1 - Math.exp(-dt * 6);
    lx += (mx - lx) * k; ly += (my - ly) * k;
    u.uLuz.value.set(lx, ly, 0);
    const on = fase === 'lista' && raton.dentro && innerWidth > 760 ? 1 : 0;
    u.uLuzOn.value += (on - u.uLuzOn.value) * (1 - Math.exp(-dt * 4));
    const cabX = clamp(lx * .32, -.38, .38) * u.uLuzOn.value, cabY = clamp((ly - .85) * -.12, -.1, .1) * u.uLuzOn.value;
    u.uCabeza.value.x += (cabX - u.uCabeza.value.x) * (1 - Math.exp(-dt * 3));
    u.uCabeza.value.y += (cabY - u.uCabeza.value.y) * (1 - Math.exp(-dt * 3));
    renderer.render(scene, camera);

    // mira, coordenadas, códigos de tiempo y relojes
    mx2 += (raton.x - mx2) * (1 - Math.exp(-dt * 28)); my2 += (raton.y - my2) * (1 - Math.exp(-dt * 28));
    mira.style.transform = `translate3d(${mx2}px,${my2}px,0)`;
    const cx = (lx / 1).toFixed(2), cy = (ly / 1).toFixed(2);
    miraT.textContent = sobre ? 'ver' : `x ${cx} · y ${cy}`;
    coord.textContent = `x ${cx} · y ${cy}`;
    const f = Math.floor(t * 24);
    const tc = `${pad(f / 86400)}:${pad(f / 1440 % 60)}:${pad(f / 24 % 60)}:${pad(f % 24)}`;
    recTC.forEach((el, i) => { el.textContent = i ? `00:${pad(f / 1440 % 60 + 12)}:${pad((f / 24 + 37) % 60)}:${pad(f % 24)}` : tc; });
    const seg = Math.floor(Date.now() / 1000);
    if (reloj && seg !== ultimoSeg) { ultimoSeg = seg; reloj.textContent = `BCN ${hora('Europe/Madrid')} · SCL ${hora('America/Santiago')}`; }
    requestAnimationFrame(cuadro);
  }
})();
