/* Espacios · 01 Club de bienestar — su entrada propia.
   El recorrido (ventana, imágenes, pasos) lo mueve proyecto.js, igual que en los demás proyectos.
   Aquí solo vive lo que es del club:
   - la avatar se deshace en puntos que vuelan a «Sobre mí» y recién ahí aparece el proyecto;
   - desde el menú, la foto del panel vuela y se vuelve la primera ventana. */
(() => {
  const nt = document.getElementById('club');
  const RC = window.Recorridos && window.Recorridos.porId.club;
  if (!nt || !RC) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const radio = () => innerWidth <= 768 ? 24 : 40;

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
    const F = window.Recorridos.caja(RC, 0);
    return { ...F, rad: Math.min(radio(), F.w / 2, F.h / 2) };
  }
  window.Club = {
    volar(desde, src) {   // desde: rect de la foto en el panel
      const top = nt.getBoundingClientRect().top + scrollY;
      scrollTo({ top, behavior: 'instant' });
      window.Recorridos.reiniciar(RC); estado = 'listo'; tListo = performance.now() - 5000;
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

  /* ---------- Lo que el motor le pregunta al club en cada cuadro ---------- */
  RC.antes = (R, { r, vh, now }) => {
    const llega = reduce ? 1 : clamp(1 - r.top / vh);   // 0 cuando la sección asoma, 1 cuando queda fija
    if (llega > .18 && estado === 'antes' && R.fS < .02) soltar(now);
    if (llega < .08 && estado !== 'antes') volver();
    if (llega >= .999 && estado === 'antes') { estado = 'listo'; tListo = now - 5000; }
    const ve = estado === 'antes' ? 0 : ss(0, 900, now - tListo);
    return {
      ventana: enVuelo ? 0 : (R.fS > .02 ? '' : ve),
      paso0: R.fS > .02 ? '' : (estado === 'antes' ? 0 : ss(150, 1000, now - tListo))
    };
  };
  (function lluviaCuadro(now) { llover(now); requestAnimationFrame(lluviaCuadro); })(performance.now());
})();
