/* Portada · Belén Tomic
   El avatar parte de la cintura para arriba y saluda; la cámara se aleja hasta verla completa;
   al seguir bajando camina hacia abajo, mira hacia atrás una vez y sale por el costado.
   El scroll se suaviza para que todo se mueva con inercia, sin saltos. */
(() => {
  const A = window.Avatar, R = A.R;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const outQuart = t => 1 - Math.pow(1 - clamp(t), 4);

  const portada = document.querySelector('.portada');
  const frases = [...document.querySelectorAll('.frase')].map(f => ({
    el: f, desde: +f.dataset.desde, hasta: +f.dataset.hasta,
    lineas: [...f.querySelectorAll('.l > span')], nota: f.querySelector('small')
  }));
  const bajar = document.querySelector('.bajar');
  const eti = document.querySelector('.p-eti');
  const canvas = A.canvas;
  canvas.style.opacity = 0;

  // Camino de la caminata: hacia la cámara (abajo) y luego hacia la derecha hasta salir
  const camino = u => ({ x: 3.4 * Math.pow(ss(.3, 1, u), 1.4), z: 1.7 * ss(0, .85, u) });
  const largo = []; { let L = 0, prev = camino(0); for (let i = 0; i <= 400; i++) { const q = camino(i / 400); L += Math.hypot(q.x - prev.x, q.z - prev.z); largo.push(L); prev = q; } }
  const largoEn = u => { const f = clamp(u) * 400, i = Math.floor(f), r = f - i; return mix(largo[i], largo[Math.min(400, i + 1)], r); };

  let mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  const t0 = performance.now();
  let prev = t0, yaw = 0, pS = null, saludo = 0, mirada = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    const t = (now - t0) / 1000;
    const total = portada.offsetHeight - innerHeight;
    const pReal = clamp(scrollY / Math.max(1, total));
    if (pS === null || Math.abs(pReal - pS) > .25) pS = pReal;   // en un salto (desde el menú) no se recorre la portada entera
    pS += (pReal - pS) * (reduce ? 1 : 1 - Math.exp(-dt * 5.5));   // scroll con inercia
    const p = pS;
    const mobile = innerWidth < 820;
      // la portada parte cuando termina la carga (carga.js): ahí entra el texto
    const C = window.Carga, tE = C ? C.tEntrada : 0;
    const tv = now / 1000 - tE;                                 // segundos desde que entró la portada
    const entrada = reduce ? 1 : outQuart(tv / 1.1);

    // Textos: cada línea sube desde su máscara, una tras otra; al irse suben y se desvanecen
    frases.forEach((f, i) => {
      const vin = i === 0 ? entrada : ss(f.desde, f.desde + .08, p);
      const vout = i === frases.length - 1 ? ss(f.hasta - .03, f.hasta + .02, p) : ss(f.hasta - .07, f.hasta, p);
      f.el.style.opacity = 1 - vout;
      f.el.style.transform = `translateY(calc(-50% - ${vout * 40}px))`;
      f.lineas.forEach((l, k) => {
        const e = outQuart(clamp((vin - k * .12) / (1 - .24)));
        l.style.transform = `translateY(${(1 - e) * 110}%)`;
      });
      if (f.nota) { const e = outQuart(clamp((vin - .35) / .65)); f.nota.style.opacity = e; f.nota.style.transform = `translateY(${(1 - e) * 14}px)`; }
    });
    bajar.style.opacity = (1 - ss(.01, .05, p)) * ss(.9, 1.6, tv);
    eti.style.opacity = 1 - ss(.9, .98, p);   // al final de la portada deja paso al club

    // Avatar: visible solo mientras dura la portada
    const visible = scrollY < total + innerHeight * .2;
    canvas.style.opacity = visible && !A.suelta && (!C || C.armando) ? 1 : 0;   // se ve desde que empieza a armarse   // A.suelta: ya soltó sus puntos (club.js)
    if (visible) {
      const cerca = 1 - ss(.06, .36, p);                       // cintura → cuerpo entero
      const u = clamp((p - .38) / .58);                        // caminata
      const q = camino(u);
      A.raiz.position.set(q.x, 0, q.z);
      const q2 = camino(Math.min(1, u + .015));
      const dir = u > 0 ? Math.atan2(q2.x - q.x, q2.z - q.z) : 0;
      yaw += (dir - yaw) * (1 - Math.exp(-dt * 5));
      A.raiz.rotation.y = yaw;
      const s0 = reduce ? 1 : .9 + .1 * outQuart(entrada);     // aparece con un pequeño crecimiento
      A.raiz.scale.setScalar(s0);
      A.M.w = ss(0, .06, u);
      const quieta = 1 - A.M.w;
      const k = 1 - Math.exp(-dt * 3);
      A.M.mirX += (mx * .45 * quieta - A.M.mirX) * k;
      A.M.mirY += (my * .16 * quieta - A.M.mirY) * k;
      const fase = largoEn(u) / .8 * Math.PI * 2;               // un paso cada 0,8 unidades de camino
      A.pose(reduce ? 0 : t, fase);

      // Saludo: levanta la mano al llegar y cada 7 s mientras dice «Hola»
      const enHola = 1 - ss(.12, .2, p);
      const ciclo = (tv - .6) % 7;
      const quiereSaludar = !reduce && tv > .6 && ciclo < 2.4 ? enHola : 0;
      saludo += (quiereSaludar - saludo) * (1 - Math.exp(-dt * (quiereSaludar > saludo ? 6 : 4)));
      if (saludo > .001) {
        const g = saludo, ola = Math.sin(t * 9);
        R.hombroD.rotation.z = mix(R.hombroD.rotation.z, -2.75, g);
        R.hombroD.rotation.x = mix(R.hombroD.rotation.x, .05, g);
        R.codoD.rotation.x = mix(R.codoD.rotation.x, -.3, g);
        R.codoD.rotation.z = g * (.35 + ola * .4);
        R.cabeza.rotation.z += g * .1;
        R.torso.rotation.z += g * .04;
      }
      // Antes de irse, mira hacia atrás un momento
      const quiereMirar = ss(.42, .55, u) * (1 - ss(.7, .8, u));
      mirada += (quiereMirar - mirada) * (1 - Math.exp(-dt * 5));
      R.cabeza.rotation.y += -yaw * .75 * mirada;
      R.cabeza.rotation.z += mirada * .06;

      A.render({ cerca, dx: mobile ? 0 : mix(-.95, -.5, cerca) * (1 - .45 * A.M.w) });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
