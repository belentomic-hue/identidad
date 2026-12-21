/* Relatos de proyecto · motor común (fase 3)
   Piezas que se reutilizan en todos los proyectos:
   - [data-rev]       aparece al entrar en pantalla; [data-partir] además sube palabra por palabra
   - [data-tipeo]     se escribe a máquina cuando aparece
   - .cap             separador de capítulo: los puntos forman el número y el nombre, y luego se los lleva el viento
   - .ruido           notificaciones que se multiplican con el scroll; el cursor las aparta
   - [data-pasos]     dentro de una escena fija, cada párrafo se enciende a su turno
   - [data-lupa]      una lupa que enfoca los detalles de una imagen borrosa
   - .dato / .mesa / .historia: reloj que descuenta, mesa de evidencias, texto que se enfoca */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const pad = n => String(Math.floor(n)).padStart(2, '0');
  const avance = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const visible = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  let rx = -999, ry = -999;
  addEventListener('pointermove', e => { rx = e.clientX; ry = e.clientY; }, { passive: true });

  /* ---------- palabras y aparición ---------- */
  document.querySelectorAll('[data-partir]').forEach(el => {
    let i = 0;
    const recorrer = nodo => [...nodo.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { f.appendChild(document.createTextNode(' ')); return; }
          const c = document.createElement('span'); c.className = 'pw';
          const s = document.createElement('span'); s.textContent = t; s.style.setProperty('--i', i++);
          c.appendChild(s); f.appendChild(c);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) recorrer(n);
    });
    recorrer(el);
  });

  // a máquina: cada letra a su tiempo
  const tipear = el => {
    if (el.dataset.hecho) return; el.dataset.hecho = 1;
    const txt = el.dataset.full; let k = 0;
    if (reduce) { el.textContent = txt; return; }
    (function paso() { el.textContent = txt.slice(0, ++k); if (k < txt.length) setTimeout(paso, 18 + (txt[k] === ' ' ? 20 : 0)); })();
  };
  document.querySelectorAll('[data-tipeo]').forEach(el => { el.dataset.full = el.textContent.trim(); el.textContent = ''; el.style.minHeight = '1.4em'; });

  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in'); obs.unobserve(el);
    el.querySelectorAll('[data-tipeo]').forEach((t, i) => setTimeout(() => tipear(t), 350 + i * 1400));
    if (el.matches('[data-tipeo]')) setTimeout(() => tipear(el), 300);
    const s = el.querySelector('.sello'); if (s) setTimeout(() => s.classList.add('in'), 2600);
  }), { threshold: .12, rootMargin: '0px 0px -2% 0px' });
  document.querySelectorAll('[data-rev]').forEach(el => obs.observe(el));
  // las notas de campo se escriben cuando su fila aparece
  document.querySelectorAll('.registro li [data-tipeo]').forEach(t => {
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { setTimeout(() => tipear(t), 400); o.disconnect(); } }, { threshold: .6 });
    o.observe(t.closest('li'));
  });

  /* ---------- cabecera: capítulo activo ---------- */
  const enlaces = [...document.querySelectorAll('.r-caps a[data-cap]')];
  const zonas = [...document.querySelectorAll('[data-cap]')].filter(el => !el.matches('a'));
  function capituloActivo() {
    let act = null;
    for (const z of zonas) { const r = z.getBoundingClientRect(); if (r.top < innerHeight * .5 && r.bottom > innerHeight * .5) act = z.dataset.cap; }
    enlaces.forEach(a => a.classList.toggle('activo', a.dataset.cap === act));
  }

  /* ---------- separador de capítulo: puntos que forman letras ---------- */
  const caps = [...document.querySelectorAll('.cap')].map(sec => {
    const cv = sec.querySelector('canvas'), cx = cv.getContext('2d');
    const C = { sec, cv, cx, pts: [], w: 0, h: 0 };
    C.armar = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
      C.w = w; C.h = h; cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // dibujo el texto fuera de pantalla y tomo sus píxeles como destino de los puntos
      const [num, pal] = sec.dataset.texto.split('|');
      const o = document.createElement('canvas'); o.width = w; o.height = h; const ox = o.getContext('2d');
      const grande = Math.min(w * .19, h * .32, 260) * (pal.length > 7 ? .82 : 1);
      ox.fillStyle = '#000'; ox.textAlign = 'center'; ox.textBaseline = 'middle';
      ox.font = `500 ${grande}px Geist, sans-serif`; ox.fillText(pal, w / 2, h * .54);
      ox.font = `400 ${grande * .3}px "Geist Mono", monospace`; ox.fillText(`(${num})`, w / 2, h * .54 - grande * .78);
      const d = ox.getImageData(0, 0, w, h).data, paso = Math.max(4, Math.round(grande / 46));
      C.pts = [];
      let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let y = 0; y < h; y += paso) for (let x = 0; x < w; x += paso) if (d[(y * w + x) * 4 + 3] > 128) {
        C.pts.push({ tx: x + (rnd() - .5) * paso * .6, ty: y + (rnd() - .5) * paso * .6, sx: rnd() * w, sy: rnd() * h, r: rnd(), q: rnd() });
      }
    };
    C.armar();
    return C;
  });
  function dibujarCap(C, t) {
    const p = avance(C.sec), { cx, w, h } = C;
    cx.clearRect(0, 0, w, h);
    cx.fillStyle = '#131313';
    for (const q of C.pts) {
      const ent = io(clamp((p - q.r * .22) / .3));                 // llegan, cada uno a su tiempo
      const sal = ss(.62 + q.q * .12, .98, p);                     // se los lleva el viento hacia arriba
      let x = q.sx + (q.tx - q.sx) * ent, y = q.sy + (q.ty - q.sy) * ent;
      x += Math.sin(t * .8 + q.r * 30) * 1.2 * ent + sal * (q.q - .3) * 260;
      y += -sal * (180 + q.r * 420);
      const a = (.25 + .75 * ent) * (1 - sal);
      if (a < .02) continue;
      cx.globalAlpha = a;
      cx.beginPath(); cx.arc(x, y, 1.15 + q.q * .9, 0, 6.2832); cx.fill();
    }
    cx.globalAlpha = 1;
  }

  /* ---------- el ruido ---------- */
  const ruido = document.querySelector('.ruido');
  const FRASES = ['Thank you for being well connected!', 'Being alone is not recommended.', 'You are missing something. Right now.', 'Keep your phone close. Closer.',
    'If you feel silence, just… refresh.', 'You are never alone here!', '3 nuevos mensajes', 'Te mencionaron en un grupo', 'Alguien vio tu historia', '¿Sigues ahí?', 'Plan esta noche 🍷', '27 me gusta'];
  let notis = [];
  if (ruido) {
    let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 110; i++) {
      const pill = i % 4 === 0;
      notis.push({ pill, x: rnd(), y: rnd(), n: 1 + Math.floor(rnd() * 99), f: FRASES[Math.floor(rnd() * FRASES.length)], r: rnd(), dx: 0, dy: 0 });
    }
  }
  const rcv = ruido && ruido.querySelector('canvas'), rcx = rcv && rcv.getContext('2d');
  function tamRuido() { if (!rcv) return; const dpr = Math.min(devicePixelRatio || 1, 2); rcv.width = innerWidth * dpr; rcv.height = innerHeight * dpr; rcx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  tamRuido();
  const lineasR = ruido ? [...ruido.querySelectorAll('.lineas p')] : [];
  function dibujarRuido(t) {
    const p = avance(ruido), w = innerWidth, h = innerHeight;
    rcx.clearRect(0, 0, w, h);
    const cuantos = Math.floor(ss(.02, .78, p) * notis.length);
    const calma = 1 - ss(.86, 1, p) * .7;
    rcx.font = '500 11px "Geist Mono", monospace'; rcx.textBaseline = 'middle';
    notis.forEach((q, i) => {
      if (i >= cuantos) { q.nace = 0; return; }
      q.nace = Math.min(1, (q.nace || 0) + .08);
      let x = q.x * w, y = q.y * h;
      // el cursor las aparta (y vuelven)
      const ddx = x - rx, ddy = y - ry, d = Math.hypot(ddx, ddy), R = 170;
      const emp = d < R ? (1 - d / R) * 90 : 0;
      q.dx += ((d ? ddx / d : 0) * emp - q.dx) * .12; q.dy += ((d ? ddy / d : 0) * emp - q.dy) * .12;
      x += q.dx + Math.sin(t * .7 + q.r * 20) * 3; y += q.dy + Math.cos(t * .6 + q.r * 17) * 3;
      const k = q.nace < 1 ? 1 + (1 - q.nace) * .6 : 1;
      rcx.globalAlpha = Math.min(1, q.nace * 1.5) * calma * (Math.abs(y / h - .5) < .14 ? .35 : .92);
      if (q.pill) {
        const tw = rcx.measureText(q.f).width + 34;
        rcx.fillStyle = '#F6F4EF'; rcx.strokeStyle = 'rgba(19,19,19,.25)';
        rcx.beginPath(); rcx.roundRect(x - tw / 2 * k, y - 15 * k, tw * k, 30 * k, 15 * k); rcx.fill(); rcx.stroke();
        rcx.fillStyle = '#C7321F'; rcx.beginPath(); rcx.arc(x - tw / 2 * k + 14, y, 3.5, 0, 6.28); rcx.fill();
        rcx.fillStyle = '#131313'; rcx.fillText(q.f, x - tw / 2 * k + 24, y + .5);
      } else {
        const r = 11 * k;
        rcx.fillStyle = '#C7321F'; rcx.beginPath(); rcx.arc(x, y, r, 0, 6.28); rcx.fill();
        rcx.fillStyle = '#fff'; rcx.textAlign = 'center'; rcx.fillText(q.n, x, y + .5); rcx.textAlign = 'left';
      }
    });
    rcx.globalAlpha = 1;
    // las frases del cuento: una a la vez
    let act = -1; lineasR.forEach((l, i) => { if (p >= +l.dataset.d) act = i; });
    lineasR.forEach((l, i) => { l.classList.toggle('ver', i === act); l.classList.toggle('ida', i < act); });
  }

  /* ---------- escenas por pasos ---------- */
  const pasos = [...document.querySelectorAll('[data-pasos]')].map(el => ({ el, sec: el.closest('.esc'), hijos: [...el.querySelectorAll(':scope > p, :scope > .lapiz, :scope > .barras')] }));
  function dibujarPasos() {
    pasos.forEach(P => {
      if (!visible(P.sec)) return;
      const p = avance(P.sec), n = P.hijos.length;
      P.hijos.forEach((h, i) => {
        const on = p > (i + .3) / (n + .6) * .85;
        h.classList.toggle('ver', on);
        if (h.classList.contains('barras')) h.querySelectorAll('.barra').forEach(b => b.style.setProperty('--v', on ? b.dataset.v : '0%'));
      });
    });
  }

  /* ---------- reloj de quince minutos ---------- */
  const dato = document.querySelector('.dato'), reloj = dato && dato.querySelector('[data-reloj]');
  function dibujarReloj() { const p = ss(.05, .92, avance(dato)), s = Math.round(900 * (1 - p)); reloj.textContent = `${pad(s / 60)}:${pad(s % 60)}`; }

  /* ---------- mesa de evidencias ---------- */
  const mesa = document.querySelector('.mesa');
  const senales = mesa ? [...mesa.querySelectorAll('.senal')] : [], nucleo = mesa && mesa.querySelector('.nucleo'), msvg = mesa && mesa.querySelector('svg');
  function dibujarMesa() {
    const p = avance(mesa);
    senales.forEach(s => s.classList.toggle('ver', p >= +s.dataset.d));
    nucleo.classList.toggle('ver', p >= +nucleo.dataset.d);
    const base = msvg.getBoundingClientRect(), nr = nucleo.getBoundingClientRect();
    const nx = nr.left + nr.width / 2 - base.left, ny = nr.top + nr.height / 2 - base.top;
    let out = '';
    senales.forEach(s => {
      const k = ss(+s.dataset.d + .04, +s.dataset.d + .16, p) * (nucleo.classList.contains('ver') || p > +s.dataset.d ? 1 : 0);
      if (k <= 0) return;
      const r = s.getBoundingClientRect(), sx = r.left + r.width / 2 - base.left, sy = r.top + r.height / 2 - base.top;
      const ex = sx + (nx - sx) * k, ey = sy + (ny - sy) * k;
      const mx = (sx + ex) / 2 + (ey - sy) * .15, my = (sy + ey) / 2 - (ex - sx) * .15;
      out += `<path d="M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}"/><circle cx="${sx}" cy="${sy}" r="2.5"/>`;
      if (k >= 1) out += `<circle cx="${nx}" cy="${ny}" r="3"/>`;
    });
    msvg.innerHTML = out;
  }

  /* ---------- mi historia: la niebla se va ---------- */
  const historia = document.querySelector('.historia');
  function dibujarHistoria() { historia.style.setProperty('--f', ss(.12, .7, avance(historia)).toFixed(3)); }

  /* ---------- lupa ---------- */
  const lupas = [];
  document.querySelectorAll('[data-lupa]').forEach(L => {
    const puntos = [...L.querySelectorAll('.punto')], cont = L.parentElement.querySelector('[data-contador]');
    let dentro = false, lx = -300, ly = -300;
    const mover = (x, y) => {
      L.style.setProperty('--x', x + 'px'); L.style.setProperty('--y', y + 'px');
      const r = L.getBoundingClientRect(), R = parseFloat(getComputedStyle(L).getPropertyValue('--r')) || 120;
      puntos.forEach(pt => {
        const px = parseFloat(pt.style.left) / 100 * r.width, py = parseFloat(pt.style.top) / 100 * r.height;
        if (Math.hypot(px - x, py - y) < R * .75) pt.classList.add('visto');
      });
      if (cont) cont.textContent = `${puntos.filter(p => p.classList.contains('visto')).length} / ${puntos.length} detalles`;
    };
    L.addEventListener('pointermove', e => { dentro = true; const r = L.getBoundingClientRect(); lx = e.clientX - r.left; ly = e.clientY - r.top; mover(lx, ly); });
    L.addEventListener('pointerleave', () => { dentro = false; });
    L.style.setProperty('--r', Math.round(Math.min(150, innerWidth * .11)) + 'px');
    // sin cursor (celular) la lupa recorre sola la imagen
    L.auto = t => {
      if (dentro || !visible(L)) return;
      const r = L.getBoundingClientRect();
      mover(r.width * (.5 + .4 * Math.sin(t * .35)), r.height * (.48 + .12 * Math.sin(t * .7)));
    };
    lupas.push(L);
  });

  /* ---------- códigos de tiempo ---------- */
  const tcs = [...document.querySelectorAll('[data-tc]')];

  /* ---------- llegada desde la portada: la foto crece hasta su marco ---------- */
  try {
    const v = JSON.parse(sessionStorage.getItem('vuelo') || 'null');
    sessionStorage.removeItem('vuelo');
    const marco = document.getElementById('marco-entrada');
    if (v && marco && !reduce) {
      const d = document.createElement('div'); d.className = 'vuelo'; d.style.backgroundImage = `url(${v.src})`;
      Object.assign(d.style, { left: 0, top: 0, width: '100vw', height: '100vh' });
      document.body.appendChild(d);
      requestAnimationFrame(() => {
        const r = marco.getBoundingClientRect();
        d.animate([{ left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px' },
          { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }],
          { duration: 1000, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }).onfinish = () => d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => d.remove();
      });
    }
  } catch (e) { /* sin sessionStorage: entra sin vuelo */ }

  /* ---------- el cuadro ---------- */
  addEventListener('resize', () => { caps.forEach(C => C.armar()); tamRuido(); });
  document.fonts && document.fonts.ready.then(() => caps.forEach(C => C.armar()));
  const t0 = performance.now();
  function cuadro(now) {
    const t = (now - t0) / 1000;
    capituloActivo();
    caps.forEach(C => { if (visible(C.sec)) dibujarCap(C, t); });
    if (ruido && visible(ruido)) dibujarRuido(t);
    dibujarPasos();
    if (dato && visible(dato)) dibujarReloj();
    if (mesa && visible(mesa)) dibujarMesa();
    if (historia && visible(historia)) dibujarHistoria();
    lupas.forEach(L => L.auto(t));
    const f = Math.floor(t * 24), tc = `00:${pad(f / 1440 % 60)}:${pad(f / 24 % 60)}:${pad(f % 24)}`;
    tcs.forEach(el => { if (visible(el)) el.textContent = tc; });
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})();
