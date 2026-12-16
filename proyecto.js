/* Recorridos de proyecto — un solo motor para todos (club, refugio y los que vengan).
   Cada <section class="nt" data-marcos="…"> se arma sola con su configuración:
     data-pesos       cuánto scroll toma cada paso
     data-marcos      caja de la ventana en cada paso (fracciones de pantalla; {"lleno":true} = pantalla completa)
     data-marcos-cel  lo mismo en celular
   Imágenes (.nt-fotos img): data-desde / data-hasta (en pasos), data-f (punto de interés), data-z (avance de cámara).
     class="ajustar"  la ventana toma la proporción de la imagen (dentro de la caja del paso)
     class="dibujo"   además se muestra entera, sobre papel blanco, sin velo
   Listas con class="sincro": cada <li data-en="…"> se enciende cuando llega su imagen.
   Un proyecto puede agregar su propia entrada con Recorridos.porId[id].antes = fn (ver club.js). */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const oo = t => 1 - Math.pow(1 - t, 3);
  const menu = document.querySelector('.menu');
  const movil = () => innerWidth <= 768;
  const radio = () => movil() ? 24 : 40;
  const margen = () => movil() ? 10 : 16;
  const enPx = (F, vw, vh) => {
    if (F.lleno) { const m = margen(); return { x: m, y: m, w: vw - 2 * m, h: vh - 2 * m }; }
    return { x: F.x * vw, y: F.y * vh, w: F.w * vw, h: F.h * vh };
  };
  // encaja una proporción dentro de una caja, centrada y sin pasar de sus bordes
  const encajar = (B, asp) => {
    asp = clamp(asp, .62, 1.8);
    if (B.w / B.h > asp) { const w = B.h * asp; return { x: B.x + (B.w - w) / 2, y: B.y, w, h: B.h }; }
    const h = B.w / asp; return { x: B.x, y: B.y + (B.h - h) / 2, w: B.w, h };
  };

  /* Títulos: cada palabra sube desde su propia línea, una tras otra */
  function partir(el) {
    if (!el || el.dataset.partido) return; el.dataset.partido = 1;
    let i = 0;
    const recorrer = nodo => [...nodo.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
          const caja = document.createElement('span'); caja.className = 'pal';
          const p = document.createElement('span'); p.textContent = t; p.style.setProperty('--i', i++);
          caja.appendChild(p); frag.appendChild(caja);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') recorrer(n);
    });
    recorrer(el);
  }

  function preparar(sec) {
    const ESC = JSON.parse(sec.dataset.marcos), CEL = JSON.parse(sec.dataset.marcosCel || sec.dataset.marcos);
    const PESOS = JSON.parse(sec.dataset.pesos || 'null') || ESC.map(() => 1);
    const ACUM = PESOS.reduce((a, p) => (a.push(a[a.length - 1] + p), a), [0]), TOTAL = ACUM[ACUM.length - 1];
    const pasoDe = f => { const u = f * TOTAL; let k = 0; while (k < PESOS.length - 1 && u > ACUM[k + 1]) k++; return clamp(k - .5 + (u - ACUM[k]) / PESOS[k], 0, PESOS.length - 1); };
    const fotos = [...sec.querySelectorAll('.nt-fotos img')].map(el => {
      const [fx, fy] = (el.dataset.f || '50 50').split(' ').map(Number);
      el.style.transformOrigin = `${fx}% ${fy}%`;
      const f = { el, z: +(el.dataset.z || .08), c: el.dataset.c || '', a: +el.dataset.desde, b: +el.dataset.hasta,
        dibujo: el.classList.contains('dibujo'), ajustar: el.classList.contains('ajustar') || el.classList.contains('dibujo'), asp: 0, on: false };
      const medir = () => { if (el.naturalWidth) f.asp = el.naturalWidth / el.naturalHeight; };
      if (el.complete) medir(); else el.addEventListener('load', medir, { once: true });
      return f;
    });
    const pasos = [...sec.querySelectorAll('.nt-paso')];
    pasos.forEach(p => partir(p.querySelector('.nt-tit')));
    // las señales caen un poco desordenadas y se acomodan
    sec.querySelectorAll('.nt-senales li').forEach((li, i) => { li.style.setProperty('--g', ((i * 37) % 9 - 4) + 'deg'); const d = (.45 + i * .06).toFixed(2) + 's'; li.style.transitionDelay = `${d},${d},0s,0s,0s`; });
    const listas = [...sec.querySelectorAll('.sincro')].map(l => [...l.children].map(li => ({ el: li, en: +li.dataset.en })));
    const cap = sec.querySelector('.nt-cap span');
    return { sec, id: sec.id, ESC, CEL, N: PESOS.length, pasoDe, fotos, pasos, listas, cap,
      ventana: sec.querySelector('.nt-ventana'), capCaja: sec.querySelector('.nt-cap'),
      barra: sec.querySelector('.nt-progreso i'), num: sec.querySelector('.nt-num'),
      fS: null, s: 0, paso: -1, capActual: cap ? cap.textContent : '', capT: 0, rect: null, papel: null, antes: null, oscuro: false };
  }

  const lista = [...document.querySelectorAll('.nt[data-marcos]')].map(preparar);
  if (!lista.length) return;
  const porId = Object.fromEntries(lista.map(R => [R.id, R]));
  window.Recorridos = {
    lista, porId,
    caja(R, k) { return enPx((movil() ? R.CEL : R.ESC)[k], innerWidth, innerHeight); },
    reiniciar(R) { R.fS = 0; R.rect = null; }
  };

  /* La toma: cada imagen entra como una cortina que sube, con la cámara avanzando hacia su punto.
     Devuelve la imagen que manda (la última que ya cubre más de la mitad). */
  function video(R, s, t) {
    let top = null;
    R.fotos.forEach((f, i) => {
      if (s < f.a - .02 || s > f.b + .3) { if (f.on) { f.el.style.visibility = 'hidden'; f.on = false; } return; }
      if (!f.on) { f.el.style.visibility = 'visible'; f.on = true; }
      const e = i === 0 ? 1 : ss(f.a, f.a + .24, s);           // cuánto ya entró
      const u = clamp((s - f.a) / (f.b - f.a + .3));          // cuánto avanzó su tramo
      const avance = f.z >= 0 ? f.z * u : -f.z * (1 - u);
      const vivo = reduce ? 0 : (f.dibujo ? .4 : 1);
      const respira = .01 * vivo * Math.sin(t * .35 + i * 1.7);
      const bx = Math.sin(t * .5 + i) * 3 * vivo, by = Math.cos(t * .4 + i) * 2.5 * vivo;
      const esc = (f.dibujo ? 1 : 1.04) + avance + respira + (1 - oo(e)) * .08;
      f.el.style.zIndex = 10 + i;
      f.el.style.transform = `translate3d(${bx}px,${by}px,0) scale(${esc})`;
      if (reduce) f.el.style.opacity = e;
      else f.el.style.clipPath = e >= 1 ? 'none' : `inset(${((1 - io(e)) * 100).toFixed(2)}% 0 0 0)`;
      if (e > .5) top = f;
    });
    return top;
  }

  function rotulo(R, texto, now) {
    if (!R.cap || texto === R.capActual) return;
    R.capActual = texto;
    R.cap.style.opacity = 0;
    clearTimeout(R.capT);
    R.capT = setTimeout(() => { R.cap.textContent = texto; R.cap.style.opacity = ''; }, 220);
  }

  function sincronizar(R, s) {
    R.listas.forEach(items => {
      let act = -1;
      items.forEach((it, i) => { if (it.en + .07 <= s) act = i; });   // se enciende cuando su imagen ya cubre la ventana
      items.forEach((it, i) => it.el.classList.toggle('activo', i === act));
    });
  }

  let prev = performance.now();
  function cuadro(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    const vw = innerWidth, vh = innerHeight;
    let sobreImagen = false;
    for (const R of lista) {
      const r = R.sec.getBoundingClientRect();
      if (!(r.bottom > 0 && r.top < vh)) { if (R.oscuro) { R.oscuro = false; R.sec.classList.remove('oscuro'); } continue; }
      const fReal = clamp(-r.top / Math.max(1, r.height - vh));
      if (R.fS === null) R.fS = fReal;
      R.fS += (fReal - R.fS) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
      const s = R.s = R.pasoDe(R.fS);
      const M = movil() ? R.CEL : R.ESC, N = M.length;
      const k = Math.min(N - 2, Math.floor(s)), e = io(ss(.2, .8, s - k));
      const A = enPx(M[k], vw, vh), B = enPx(M[k + 1], vw, vh);
      const caja = { x: mix(A.x, B.x, e), y: mix(A.y, B.y, e), w: mix(A.w, B.w, e), h: mix(A.h, B.h, e) };
      const top = video(R, s, now / 1000);
      // la ventana toma la forma del dibujo o la foto que manda, si lo pide
      const meta = top && top.ajustar && top.asp ? encajar(caja, top.asp) : caja;
      if (!R.rect || reduce) R.rect = { ...meta };
      else { const q = 1 - Math.exp(-dt * 9); for (const p of ['x', 'y', 'w', 'h']) R.rect[p] += (meta[p] - R.rect[p]) * q; }
      const { x, y, w, h } = R.rect;
      R.ventana.style.transform = `translate3d(${x}px,${y}px,0)`;
      R.ventana.style.width = w + 'px'; R.ventana.style.height = h + 'px';
      R.ventana.style.borderRadius = Math.min(radio(), w / 2, h / 2) + 'px';
      const papel = !!(top && top.dibujo);
      if (papel !== R.papel) { R.papel = papel; R.ventana.classList.toggle('papel', papel); }
      if (R.capCaja) R.capCaja.style.opacity = w < 230 ? 0 : '';
      if (top) rotulo(R, top.c, now);
      // entrada propia del proyecto (el club: la lluvia de puntos)
      const ext = R.antes ? R.antes(R, { r, vh, now }) : null;
      if (ext) { R.ventana.style.opacity = ext.ventana; if (R.pasos[0]) R.pasos[0].style.opacity = ext.paso0; }
      // el paso que se lee: el más cercano
      const p = Math.round(s);
      if (p !== R.paso) {
        R.paso = p;
        R.pasos.forEach((el, i) => el.classList.toggle('ver', i === p));
        if (R.num) R.num.textContent = String(p + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
      }
      sincronizar(R, s);
      const oscuro = w > vw * .85 && h > vh * .85;
      if (oscuro !== R.oscuro) { R.oscuro = oscuro; R.sec.classList.toggle('oscuro', oscuro); }
      if (oscuro && r.top <= 0 && r.bottom >= vh) sobreImagen = true;
      if (R.barra) R.barra.style.transform = `scaleX(${R.fS})`;
    }
    if (menu) menu.classList.toggle('sobre-imagen', sobreImagen);
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})();
