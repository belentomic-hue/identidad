/* Carga · la rueda de puntos
   Una rueda de 60 puntos se va llenando de 0 a 100 % mientras llega lo pesado (three.js, el avatar,
   las fuentes). El porcentaje sigue a la carga real, con un mínimo de tiempo para que se alcance a ver.
   Al llegar a 100 la rueda dice «Hola», sus puntos vuelan al pecho del avatar y el avatar se arma
   desde la nube de puntos; recién ahí entran los textos y el menú (script.js mira Carga.tEntrada). */
window.Carga = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = { tEntrada: Infinity, armando: false, listo: false };
  const raiz = document.getElementById('carga');
  const html = document.documentElement;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  if (!raiz) { C.tEntrada = 0; C.armando = C.listo = true; return C; }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const N = 60;
  const rueda = raiz.querySelector('.c-puntos');
  const num = raiz.querySelector('.c-num b');
  const voz = raiz.querySelector('.c-voz');
  const puntos = [];
  for (let i = 0; i < N; i++) {
    const p = document.createElement('i');
    p.style.setProperty('--a', (i / N * 360) + 'deg');
    rueda.appendChild(p); puntos.push(p);
  }

  // Lo que falta por llegar: cada hito sube el techo del porcentaje
  let techo = .12;
  const subir = v => { techo = Math.max(techo, v); };
  const t0 = performance.now(), MIN = reduce ? 300 : 2300;   // mínimo para que la rueda se alcance a leer
  const vigilar = () => {
    if (window.THREE) subir(.5);
    if (window.Avatar) subir(.68);
    if (techo < .68) requestAnimationFrame(vigilar);
  };
  vigilar();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => subir(techo + .14));
  if (document.readyState === 'complete') subir(1); else addEventListener('load', () => subir(1));
  setTimeout(() => subir(1), 9000);   // por si algo se queda colgado, igual se entra

  let mostrado = 0, encendidos = 0, cerrando = false;
  function tick(now) {
    const tiempo = clamp((now - t0) / MIN);
    const meta = Math.min(techo, tiempo < 1 ? tiempo * (2 - tiempo) : 1);
    mostrado += (meta - mostrado) * (reduce ? 1 : .085);
    if (meta >= 1 && mostrado > .995) mostrado = 1;
    const pct = Math.floor(mostrado * 100);
    num.textContent = pct;
    raiz.style.setProperty('--p', mostrado);
    const deben = Math.floor(mostrado * N + .0001);
    while (encendidos < deben) puntos[encendidos++].classList.add('on');
    if (mostrado >= 1 && !cerrando) { cerrando = true; setTimeout(cerrar, reduce ? 0 : 380); return; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // El avatar se arma desde la nube (uArma 0 → 1)
  function armar() {
    const A = window.Avatar;
    if (!A) { setTimeout(armar, 60); return; }
    C.armando = true;
    const ini = performance.now(), DUR = reduce ? 1 : 2100;
    (function paso(now) {
      const k = clamp((now - ini) / DUR);
      A.armar(k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      if (k >= .5 && C.tEntrada === Infinity) entrar();
      if (k < 1) requestAnimationFrame(paso); else C.listo = true;
    })(ini);
  }
  if (window.Avatar) window.Avatar.armar(0);
  else { const esperar = () => window.Avatar ? window.Avatar.armar(0) : requestAnimationFrame(esperar); esperar(); }

  function entrar() {
    C.tEntrada = performance.now() / 1000;
    html.classList.remove('cargando');
  }

  function cerrar() {
    if (reduce) { raiz.remove(); C.armando = true; window.Avatar && window.Avatar.armar(1); entrar(); C.listo = true; return; }
    voz.textContent = 'Hola';
    raiz.classList.add('fin');
    const A = window.Avatar;
    const meta = A && A.centro ? A.centro() : { x: innerWidth * .66, y: innerHeight * .5 };
    // los puntos de la rueda vuelan, en arco, al pecho del avatar
    setTimeout(() => {
      const giro = parseFloat(getComputedStyle(rueda).rotate) || 0, rad = giro * Math.PI / 180;
      const cg = Math.cos(rad), sg = Math.sin(rad);
      puntos.forEach((p, i) => {
        const r = p.getBoundingClientRect();
        // la rueda está girando: el vuelo se calcula en pantalla y se lleva al giro de la rueda
        const ex = meta.x - (r.left + r.width / 2), ey = meta.y - (r.top + r.height / 2);
        const dx = ex * cg + ey * sg, dy = -ex * sg + ey * cg;
        const curva = (i % 2 ? 1 : -1) * (40 + (i * 37) % 90);
        p.animate([
          { translate: '0 0', scale: 1, opacity: 1 },
          { translate: `${dx * .42 - dy * .18 + curva * .3}px ${dy * .42 + dx * .12 - 70}px`, scale: 1.25, opacity: 1, offset: .45 },
          { translate: `${dx}px ${dy}px`, scale: .35, opacity: 0 }
        ], { duration: 1000 + (i * 53) % 380, delay: (i * 7) % 260, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' });
      });
      setTimeout(armar, 380);
      setTimeout(() => raiz.classList.add('ido'), 1500);
      setTimeout(() => raiz.remove(), 2400);
    }, 520);
  }
  return C;
})();
