/* Espacios · 01 Club de bienestar · Parte 1: Cómo nace
   Dos relojes:
   - El "video": corre solo con el tiempo. Una cámara que avanza por los renders
     (se acerca a un punto de cada imagen y se funde con la siguiente), en bucle.
   - La historia: avanza con el scroll. Cada paso cambia el texto y el tamaño del
     video: ventana en arco, ventana más grande, esquina chica o pantalla completa. */
(() => {
  const nt = document.querySelector('.nt');
  if (!nt) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const ventana = nt.querySelector('.nt-ventana');
  const fotos = [...nt.querySelectorAll('.nt-fotos img')].map(el => {
    const [fx, fy] = el.dataset.f.split(' ').map(Number);
    el.style.transformOrigin = `${fx}% ${fy}%`;
    return { el, z: +el.dataset.z, c: el.dataset.c, a: +el.dataset.desde, b: +el.dataset.hasta, e: +(el.dataset.e || 1) };
  });
  const cap = nt.querySelector('.nt-cap span');
  const capCaja = nt.querySelector('.nt-cap');
  const pasos = [...nt.querySelectorAll('.nt-paso')];
  const barra = nt.querySelector('.nt-progreso i');
  const etiquetaParte = nt.querySelector('.nt-progreso span');
  const menu = document.querySelector('.menu');

  // las señales caen un poco desordenadas y se acomodan
  nt.querySelectorAll('.nt-senales li').forEach((li, i) => {
    li.style.setProperty('--g', ((i * 37) % 9 - 4) + 'deg');
    li.style.transitionDelay = (.35 + i * .07) + 's';
  });

  /* Marcos del video en cada paso, en fracciones de la pantalla.
     La forma no cambia nunca: siempre las cuatro esquinas redondeadas con el mismo radio.
     Al bajar solo cambian el tamaño y el lugar. "lleno" = casi toda la pantalla, con un margen. */
  // La forma es siempre casi cuadrada; el tamaño cuenta la arquitectura (compresión y apertura).
  const ESCRITORIO = [
    { x: .5, y: .1, w: .45, h: .8 },        // 0 apertura: la fachada vista desde la vereda
    { x: .53, y: .13, w: .42, h: .74 },     // 1 el encargo
    { x: .49, y: .09, w: .48, h: .82 },     // 2 observar: mirar en grande
    { x: .58, y: .42, w: .38, h: .5 },      // 3 la base: los datos mandan, la imagen se corre
    { lleno: true },                        // 4 la tendencia envuelve
    { x: .52, y: .11, w: .45, h: .78 },     // 5 para quién
    { lleno: true },                        // 6 la visión: la cámara llega a la puerta
    { lleno: true },                        // 7 llegar: se cruzó el umbral
    { x: .6, y: .22, w: .32, h: .56 },      // 8 prepararse: una pausa, más chico
    { x: .5, y: .1, w: .46, h: .8 },        // 9 habitar: se abre el pasillo
    { x: .62, y: .26, w: .28, h: .5 },      // 10 la pieza: la más chica, lo íntimo
    { x: .47, y: .07, w: .5, h: .86 },      // 11 comer: la más grande, el centro que abre
    { lleno: true },                        // 12 encontrarse: la apertura máxima
    { lleno: true }                         // 13 cierre
  ];
  const CELULAR = [
    { x: .05, y: .5, w: .9, h: .45 }, { x: .1, y: .58, w: .8, h: .37 }, { x: .06, y: .66, w: .88, h: .3 }, { x: .38, y: .74, w: .58, h: .21 },
    { lleno: true }, { x: .5, y: .76, w: .44, h: .2 }, { lleno: true }, { lleno: true },
    { x: .2, y: .66, w: .6, h: .3 }, { x: .1, y: .62, w: .8, h: .34 }, { x: .3, y: .74, w: .4, h: .19 }, { x: .04, y: .6, w: .92, h: .36 },
    { lleno: true }, { lleno: true }
  ];
  const radio = () => innerWidth <= 768 ? 24 : 40;
  const margen = () => innerWidth <= 768 ? 10 : 16;
  function enPx(F, vw, vh) {
    if (F.lleno) { const m = margen(); return { x: m, y: m, w: vw - 2 * m, h: vh - 2 * m }; }
    return { x: F.x * vw, y: F.y * vh, w: F.w * vw, h: F.h * vh };
  }

  /* ---------- El video ----------
     Una sola toma que recorre el lugar en orden, conducida por el scroll (s = paso).
     En la Parte 1 solo se ve la fachada y la cámara se acerca a la puerta; en la visión
     llega a ella y cruza: empieza el recorrido por dentro. Cada imagen tiene su tramo
     (data-desde / data-hasta): mientras dura, la cámara avanza hacia su punto de interés;
     la siguiente entra fundiéndose encima, con la cámara todavía en movimiento.
     Un vaivén leve y continuo la mantiene viva aunque no se esté bajando. */
  let capActual = '';
  function video(s, t) {
    let top = null;
    fotos.forEach((f, i) => {
      const fin = f.b + .3;
      if (s < f.a - .02 || s > fin) { if (f.on) { f.el.style.opacity = 0; f.on = false; } return; }
      f.on = true;
      const op = i === 0 ? 1 : ss(f.a, f.a + .22, s);
      const u = clamp((s - f.a) / (f.b - f.a + .3));
      const avance = f.z >= 0 ? f.z * (i === 0 ? Math.pow(u, 2.4) : u) : -f.z * (1 - u);
      const respira = reduce ? 0 : .012 * Math.sin(t * .35 + i * 1.7);
      const esc = 1.03 + avance + respira;
      const bx = reduce ? 0 : Math.sin(t * .5 + i) * 3, by = reduce ? 0 : Math.cos(t * .4 + i) * 2.5;
      f.el.style.opacity = op;
      f.el.style.zIndex = 10 + i;
      f.el.style.transform = `translate3d(${bx}px,${by}px,0) scale(${esc})`;
      if (op > .5) top = f;
    });
    if (top && top.c !== capActual) { capActual = top.c; cap.textContent = capActual; }
  }

  /* ---------- La lluvia de puntos ----------
     Cuando la avatar va saliendo, se leen sus puntos tal como se ven en pantalla y
     ella se oculta: queda su copia en puntos, que se suelta de la cabeza a los pies
     y cae como lluvia por toda la pantalla, de arriba abajo, hasta desaparecer.
     Recién ahí aparece la información del proyecto. Si se vuelve a subir, ella vuelve. */
  const A = window.Avatar;
  const lluvia = document.createElement('canvas'); lluvia.className = 'nt-lluvia'; lluvia.setAttribute('aria-hidden', 'true');
  document.body.appendChild(lluvia);
  const lctx = lluvia.getContext('2d');
  let gotas = null, NG = 0, tLluvia = 0, estado = 'antes', tListo = -1e9, LW = 0, LH = 0;
  function soltar(now) {
    const av = document.getElementById('avatar');
    const vw = innerWidth, vh = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    LW = vw; LH = vh; lluvia.width = vw * dpr; lluvia.height = vh * dpr; lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gotas = null; NG = 0;
    try {
      if (av && !reduce && parseFloat(av.style.opacity || '0') > .2) {
        const off = document.createElement('canvas'); off.width = vw; off.height = vh;
        const oc = off.getContext('2d', { willReadFrequently: true });
        oc.drawImage(av, 0, 0, vw, vh);
        const d = oc.getImageData(0, 0, vw, vh).data, pts = [];
        for (let y = 0; y < vh; y += 2) for (let x = 0; x < vw; x += 2) if (d[(y * vw + x) * 4 + 3] > 90) pts.push(x, y);
        let n = pts.length / 2;
        if (n > 40) {
          const M = Math.min(n, 7000); let top = vh, bot = 0;
          gotas = new Float32Array(M * 8); NG = M;
          for (let k = 0; k < M; k++) {
            const r = (Math.random() * n) | 0, x = pts[r * 2], y = pts[r * 2 + 1];
            const g = k * 8;
            gotas[g] = x; gotas[g + 1] = y;
            // cada punto vuela en curva hacia «Sobre mí»: un desvío propio y su propio tiempo
            gotas[g + 2] = (Math.random() - .5) * vw * .5;   // desvío lateral de la curva
            gotas[g + 3] = (Math.random() - .2) * vh * .45;  // desvío vertical de la curva
            gotas[g + 5] = 1 + Math.random() * 1.8;          // tamaño del cuadradito
            gotas[g + 6] = .9 + Math.random() * .7;          // cuánto tarda en llegar
            gotas[g + 7] = Math.random();
            if (y < top) top = y; if (y > bot) bot = y;
          }
          const alto = Math.max(1, bot - top);
          for (let k = 0; k < M; k++) gotas[k * 8 + 4] = .55 * (gotas[k * 8 + 1] - top) / alto + .3 * gotas[k * 8 + 7];   // se suelta de la cabeza a los pies
        }
      }
    } catch (e) { gotas = null; NG = 0; }
    if (av) av.style.transition = 'none';
    if (A) A.suelta = true;
    tLluvia = now; estado = NG ? 'lloviendo' : 'listo';
    tListo = NG ? now + 1600 : now;   // la info aparece cuando ya llegaron casi todos
  }
  function volver() {
    const av = document.getElementById('avatar');
    if (A) A.suelta = false;
    if (av) setTimeout(() => { av.style.transition = ''; }, 50);
    estado = 'antes'; gotas = null; NG = 0; lctx.clearRect(0, 0, LW, LH); tListo = -1e9;
  }
  const sobreMi = document.querySelector('.cats a[data-cat="sobre-mi"]');
  let llegaron = 0;
  function llover(now) {
    if (estado !== 'lloviendo') return;
    const t = (now - tLluvia) / 1000;
    const rr = sobreMi ? sobreMi.getBoundingClientRect() : { left: LW - 200, top: 20, width: 80, height: 20 };
    const tx = Math.min(LW - 24, Math.max(24, rr.left + rr.width / 2)), ty = Math.max(16, rr.top + rr.height / 2);
    lctx.clearRect(0, 0, LW, LH);
    lctx.fillStyle = '#111';
    let vivas = 0, recien = 0;
    for (let k = 0; k < NG; k++) {
      const g = k * 8, te = t - gotas[g + 4];
      const ox = gotas[g], oy = gotas[g + 1];
      let x = ox, y = oy, a = 1, s = gotas[g + 5];
      if (te > 0) {
        const u = Math.min(1, te / gotas[g + 6]);
        if (u >= 1) { recien++; continue; }
        const e = io(u);
        // curva: sale hacia un lado y sube hasta el menú
        const cx = (ox + tx) / 2 + gotas[g + 2], cy = Math.min(oy, ty) + gotas[g + 3] - LH * .15;
        x = (1 - e) * (1 - e) * ox + 2 * (1 - e) * e * cx + e * e * tx + (rr.width / 2) * (gotas[g + 7] - .5) * e;
        y = (1 - e) * (1 - e) * oy + 2 * (1 - e) * e * cy + e * e * ty;
        s *= 1 - .55 * e;
        a = 1 - ss(.82, 1, u);
      }
      vivas++;
      lctx.globalAlpha = a;
      lctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    lctx.globalAlpha = 1;
    // «Sobre mí» se enciende mientras recibe los puntos
    if (sobreMi) {
      const k = recien / Math.max(1, NG);
      sobreMi.style.opacity = vivas ? .55 + .45 * Math.min(1, k * 3) : '';
      sobreMi.style.transform = vivas && k > .02 ? `scale(${1 + .08 * Math.sin(Math.min(1, k) * Math.PI)})` : '';
      if (!vivas) { sobreMi.classList.add('recibio'); setTimeout(() => sobreMi.classList.remove('recibio'), 1400); }
    }
    if (!vivas) { estado = 'listo'; lctx.clearRect(0, 0, LW, LH); }
  }

  /* ---------- Desde el menú: la foto del panel vuela y se vuelve el arco ---------- */
  let enVuelo = false;
  function marcoPaso0() {
    const M = innerWidth <= 768 ? CELULAR : ESCRITORIO, F = enPx(M[0], innerWidth, innerHeight);
    return { ...F, rad: Math.min(radio(), F.w / 2, F.h / 2) };
  }
  window.Club = {
    volar(desde, src) {   // desde: rect de la foto en el panel
      const top = nt.getBoundingClientRect().top + scrollY;
      scrollTo({ top, behavior: 'instant' });
      fS = 0; estado = 'listo'; tListo = performance.now() - 5000;
      if (A) A.suelta = true;
      const B = marcoPaso0();
      if (reduce || !desde || !desde.width) return;
      enVuelo = true;
      const v = document.createElement('div'); v.className = 'nt-vuelo';
      v.style.backgroundImage = `url("${src}")`;
      Object.assign(v.style, { width: desde.width + 'px', height: desde.height + 'px', transform: `translate3d(${desde.left}px,${desde.top}px,0)` });
      document.body.appendChild(v);
      const anim = v.animate([
        { transform: `translate3d(${desde.left}px,${desde.top}px,0)`, width: desde.width + 'px', height: desde.height + 'px', borderRadius: getComputedStyle(document.querySelector('.pd-media') || document.body).borderTopLeftRadius || '0px' },
        { transform: `translate3d(${B.x}px,${B.y}px,0)`, width: B.w + 'px', height: B.h + 'px', borderRadius: `${B.rad}px` }
      ], { duration: 1050, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
      anim.onfinish = () => {
        enVuelo = false;
        v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease', fill: 'forwards' }).onfinish = () => v.remove();
      };
    }
  };

  /* ---------- La historia ---------- */
  let fS = null, pasoActual = -1, prev = performance.now();
  function contar(dl) {
    dl.querySelectorAll('dt').forEach(dt => {
      const n = +dt.dataset.n, t0 = performance.now();
      if (reduce) { dt.textContent = n; return; }
      const paso = now => { const k = clamp((now - t0) / 900); dt.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    });
  }
  function frame(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    const r = nt.getBoundingClientRect(), vh = innerHeight, vw = innerWidth;
    const visible = r.bottom > 0 && r.top < vh;
    if (visible) {
      const llega = reduce ? 1 : clamp(1 - r.top / vh);   // 0 cuando la sección asoma, 1 cuando queda fija
      const fReal = clamp(-r.top / Math.max(1, r.height - vh));
      if (fS === null) fS = fReal;
      fS += (fReal - fS) * (reduce ? 1 : 1 - Math.exp(-dt * 6));   // con inercia, como la portada
      const M = vw <= 768 ? CELULAR : ESCRITORIO, N = M.length;
      const s = fS * (N - 1), k = Math.min(N - 2, Math.floor(s)), e = io(ss(.2, .8, s - k));
      const A = enPx(M[k], vw, vh), B = enPx(M[k + 1], vw, vh);
      const x = mix(A.x, B.x, e), y = mix(A.y, B.y, e), w = mix(A.w, B.w, e), h = mix(A.h, B.h, e);
      ventana.style.transform = `translate3d(${x}px,${y}px,0)`;
      ventana.style.width = w + 'px'; ventana.style.height = h + 'px';
      ventana.style.borderRadius = Math.min(radio(), w / 2, h / 2) + 'px';
      capCaja.style.opacity = w < 230 ? 0 : '';   // en ventanas muy chicas el rótulo no cabe
      // la avatar suelta sus puntos al ir saliendo; la info aparece cuando terminan de caer
      if (llega > .18 && estado === 'antes' && fS < .02) soltar(now);
      if (llega < .08 && estado !== 'antes') volver();
      if (llega >= .999 && estado === 'antes') { estado = 'listo'; tListo = now - 5000; }
      const ve = estado === 'antes' ? 0 : ss(0, 900, now - tListo);
      ventana.style.opacity = enVuelo ? 0 : (fS > .02 ? '' : ve);
      if (pasos[0]) pasos[0].style.opacity = fS > .02 ? '' : (estado === 'antes' ? 0 : ss(150, 1000, now - tListo));
      llover(now);
      // el paso que se lee: el más cercano
      const p = Math.round(s);
      if (p !== pasoActual) {
        pasoActual = p;
        pasos.forEach((el, i) => el.classList.toggle('ver', i === p));
        const dl = pasos[p] && pasos[p].querySelector('.nt-datos'); if (dl) contar(dl);
      }
      const oscuro = w > vw * .85 && h > vh * .85;
      nt.classList.toggle('oscuro', oscuro);
      if (menu) menu.classList.toggle('sobre-imagen', oscuro && r.top <= 0);
      const parte2 = s > 6.5;
      if (etiquetaParte && etiquetaParte.dataset.p !== String(parte2)) { etiquetaParte.dataset.p = String(parte2); etiquetaParte.textContent = parte2 ? 'Parte 2 · Entrar al club' : 'Parte 1 · Cómo nace'; }
      if (barra) barra.style.transform = `scaleX(${parte2 ? clamp((s - 6.5) / 6.5) : clamp(s / 6.5)})`;
      video(s, now / 1000);
    } else if (menu && nt.classList.contains('oscuro')) {
      nt.classList.remove('oscuro'); menu.classList.remove('sobre-imagen');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
