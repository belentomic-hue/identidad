/* Recorrido de un proyecto (genérico, para todos menos el club, que tiene su entrada propia).
   Cada <section class="nt proy"> trae su configuración en atributos:
     data-marcos       marcos de la ventana por paso en escritorio (JSON, fracciones de pantalla; {"lleno":true} = casi toda la pantalla)
     data-marcos-cel   lo mismo en celular
     data-pesos        cuánto scroll toma cada paso
   Las imágenes de .nt-fotos llevan su tramo (data-desde / data-hasta, en pasos),
   su punto de interés (data-f) y cuánto avanza la cámara (data-z). Las láminas y
   planos van con class="contener" para no recortarlos. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const menu = document.querySelector('.menu');
  const radio = () => innerWidth <= 768 ? 24 : 40;
  const margen = () => innerWidth <= 768 ? 10 : 16;
  function enPx(F, vw, vh) {
    if (F.lleno) { const m = margen(); return { x: m, y: m, w: vw - 2 * m, h: vh - 2 * m }; }
    return { x: F.x * vw, y: F.y * vh, w: F.w * vw, h: F.h * vh };
  }

  const recorridos = [...document.querySelectorAll('.nt.proy')].map(sec => {
    const ESC = JSON.parse(sec.dataset.marcos), CEL = JSON.parse(sec.dataset.marcosCel || sec.dataset.marcos);
    const PESOS = JSON.parse(sec.dataset.pesos || 'null') || ESC.map(() => 1);
    const ACUM = PESOS.reduce((a, p) => (a.push(a[a.length - 1] + p), a), [0]), TOTAL = ACUM[ACUM.length - 1];
    const pasoDe = f => { const u = f * TOTAL; let k = 0; while (k < PESOS.length - 1 && u > ACUM[k + 1]) k++; return clamp(k - .5 + (u - ACUM[k]) / PESOS[k], 0, PESOS.length - 1); };
    const fotos = [...sec.querySelectorAll('.nt-fotos img')].map(el => {
      const [fx, fy] = (el.dataset.f || '50 50').split(' ').map(Number);
      el.style.transformOrigin = `${fx}% ${fy}%`;
      return { el, z: +(el.dataset.z || .08), c: el.dataset.c || '', a: +el.dataset.desde, b: +el.dataset.hasta, contener: el.classList.contains('contener'), on: false };
    });
    sec.querySelectorAll('.nt-senales li').forEach((li, i) => { li.style.setProperty('--g', ((i * 37) % 9 - 4) + 'deg'); li.style.transitionDelay = (.35 + i * .07) + 's'; });
    return { sec, ESC, CEL, pasoDe, fotos, ventana: sec.querySelector('.nt-ventana'), cap: sec.querySelector('.nt-cap span'), capCaja: sec.querySelector('.nt-cap'),
      pasos: [...sec.querySelectorAll('.nt-paso')], barra: sec.querySelector('.nt-progreso i'), fS: null, paso: -1, capActual: '' };
  });
  if (!recorridos.length) return;

  function video(R, s, t) {
    let top = null;
    R.fotos.forEach((f, i) => {
      if (s < f.a - .02 || s > f.b + .3) { if (f.on) { f.el.style.opacity = 0; f.on = false; } return; }
      f.on = true;
      const op = i === 0 ? 1 : ss(f.a, f.a + .22, s);
      const u = clamp((s - f.a) / (f.b - f.a + .3));
      const avance = f.z >= 0 ? f.z * u : -f.z * (1 - u);
      const respira = reduce ? 0 : .01 * Math.sin(t * .35 + i * 1.7);
      const bx = reduce ? 0 : Math.sin(t * .5 + i) * 3, by = reduce ? 0 : Math.cos(t * .4 + i) * 2.5;
      f.el.style.opacity = op; f.el.style.zIndex = 10 + i;
      f.el.style.transform = `translate3d(${bx}px,${by}px,0) scale(${(f.contener ? 1 : 1.03) + avance + respira})`;
      if (op > .5) top = f;
    });
    if (top && R.cap && top.c !== R.capActual) { R.capActual = top.c; R.cap.textContent = top.c; }
  }

  let prev = performance.now();
  function cuadro(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    const vw = innerWidth, vh = innerHeight;
    let algunoOscuro = false, algunoVisible = false;
    for (const R of recorridos) {
      const r = R.sec.getBoundingClientRect();
      if (!(r.bottom > 0 && r.top < vh)) { R.sec.classList.remove('oscuro'); continue; }
      algunoVisible = true;
      const fReal = clamp(-r.top / Math.max(1, r.height - vh));
      if (R.fS === null) R.fS = fReal;
      R.fS += (fReal - R.fS) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
      const M = vw <= 768 ? R.CEL : R.ESC, N = M.length;
      const s = R.pasoDe(R.fS), k = Math.min(N - 2, Math.floor(s)), e = io(ss(.2, .8, s - k));
      const A = enPx(M[k], vw, vh), B = enPx(M[k + 1], vw, vh);
      const x = mix(A.x, B.x, e), y = mix(A.y, B.y, e), w = mix(A.w, B.w, e), h = mix(A.h, B.h, e);
      R.ventana.style.transform = `translate3d(${x}px,${y}px,0)`;
      R.ventana.style.width = w + 'px'; R.ventana.style.height = h + 'px';
      R.ventana.style.borderRadius = Math.min(radio(), w / 2, h / 2) + 'px';
      if (R.capCaja) R.capCaja.style.opacity = w < 230 ? 0 : '';
      const p = Math.round(s);
      if (p !== R.paso) { R.paso = p; R.pasos.forEach((el, i) => el.classList.toggle('ver', i === p)); }
      const oscuro = w > vw * .85 && h > vh * .85;
      R.sec.classList.toggle('oscuro', oscuro);
      if (oscuro && r.top <= 0 && r.bottom >= vh) algunoOscuro = true;
      if (R.barra) R.barra.style.transform = `scaleX(${R.fS})`;
      video(R, s, now / 1000);
    }
    // el menú se invierte sobre las imágenes a pantalla completa (si el club no lo está pidiendo)
    if (menu && algunoVisible) menu.classList.toggle('sobre-imagen', algunoOscuro);
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})();
