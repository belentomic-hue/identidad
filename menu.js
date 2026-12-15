/* Apartados · panel que se expande desde la esquina superior derecha
   Basado en «Nocturne · expanding menu»: el valor v va de 0 (cerrado) a 1 (abierto)
   en 618 ms con cubic-bezier(.175,.885,.32,1), partiendo siempre desde donde esté,
   así que se puede revertir a medio camino sin saltos. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

  /* ---------- Contenido de cada apartado ---------- */
  const APARTADOS = {
    espacios: { n: '01', nombre: 'Espacios', linea: 'Lugares donde la emoción marca la pauta.', items: [
      { id: 'club', nom: 'Club de bienestar', lin: 'New Trends · Elisava · 2026', img: 'img/club.jpg', color: '#BD531F' },
      { id: 'refugio', nom: 'Habitar el viento', lin: 'Refugio · Concurso CORMA, 3.er lugar · UDD · 2026', img: 'img/refugio.jpg', color: '#A3671F' } ] },
    'para-otros': { n: '02', nombre: 'Para otros', linea: 'Proyectos pensados para un cliente: escuchar, ordenar y entregar.', items: [
      { id: 'azul', nom: 'Azul Studio × Gimaguas', lin: 'Design Management · Elisava · 2026', img: 'img/azul.jpg', color: '#7E2E9E' } ] },
    digital: { n: '03', nombre: 'Experiencia digital', linea: 'Herramientas para ordenar la mente, los días y los viajes.', items: [
      { id: 'mia', nom: 'MIA', lin: 'Proyecto personal · Elisava · 2026', color: '#2E50B8' },
      { id: 'orden', nom: 'Orden mental', lin: 'Personal · en desarrollo', color: '#3D7F59' },
      { id: 'trabel', nom: 'trabel', lin: 'Personal · 2026', color: '#247D8F' },
      { id: 'tarot', nom: 'Tarot', lin: 'Personal · en desarrollo', color: '#8F2447' } ] },
    expresion: { n: '04', nombre: 'Expresión', linea: 'Del otro lado de la cámara.', items: [
      { id: 'moda', nom: 'Shooting moda', lin: 'Modelo · UDD · 2026', img: 'img/moda.jpg', pos: '50% 20%', color: '#72767B' },
      { id: 'lentes', nom: 'Shooting lentes', lin: 'Modelo · Elisava · esta semana', color: '#CC4733' } ] },
    'sobre-mi': { n: '05', nombre: 'Sobre mí', linea: 'La historia de cómo pienso, contada como un recorrido.', items: [
      { id: 'sobre-mi', nom: 'Mi historia', lin: 'En construcción', color: '#5946B9' } ] },
    contacto: { n: '06', nombre: 'Contacto', linea: 'Conversemos.', sinMedia: true, items: [
      { href: 'mailto:belentomic@gmail.com', nom: 'belentomic@gmail.com', lin: 'Correo' },
      { href: 'https://instagram.com/belentomict', nom: '@belentomict', lin: 'Instagram', fuera: true },
      { nom: 'LinkedIn', lin: 'Pronto' },
      { nom: 'CV', lin: 'Pronto' } ] }
  };
  // Media: si el proyecto tiene video (campo «video») se usa; si no, su foto; si no, un espacio con su nombre.

  /* ---------- Elementos ---------- */
  const panel = document.getElementById('panel');
  const dentro = panel.querySelector('.panel-dentro');
  const cerrar = panel.querySelector('.panel-cerrar');
  const barras = [...cerrar.querySelectorAll('i')];
  const capa = document.querySelector('.capa');
  const cursorX = document.querySelector('.cursor-x');
  const disparadores = [...document.querySelectorAll('.cats a[data-cat]')];

  /* ---------- Curvas ---------- */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; for (let i = 0; i < 20 && Math.abs(sx(t) - x) > 1e-6; i++) { if (sx(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return sy(t);
    };
  }
  const EASE = bezier(.175, .885, .32, 1), DUR = 618.03398875;
  const cubicOut = t => 1 - Math.pow(1 - t, 3);

  // Interpolación que siempre parte desde el valor actual
  class Tween {
    constructor(v = 0) { this.v = v; this.from = v; this.to = v; this.t0 = 0; this.dur = 1; this.delay = 0; this.ease = EASE; }
    go(to, now, dur = DUR, delay = 0, ease = EASE) {
      Object.assign(this, { from: this.v, to, t0: now, dur: reduce ? 0 : dur, delay: reduce ? 0 : delay, ease });
    }
    step(now) {
      const t = now - this.t0 - this.delay;
      if (t <= 0) return this.v = this.from;
      const p = this.dur <= 0 ? 1 : clamp(t / this.dur);
      return this.v = this.from + (this.to - this.from) * this.ease(p);
    }
    get moving() { return this.v !== this.to; }
  }


  /* ---------- Puntillismo en el fondo que queda detrás del panel ----------
     Fondo blanco con puntos negros, como el avatar: cada punto tiene un umbral al azar
     y se ve solo donde el tono lo supera (estipulado). El tono es un campo líquido que
     fluye lento. Encima corre una simulación de fluido simple en una grilla gruesa:
     el cursor le da velocidad y tinta; la velocidad se arrastra a sí misma, se difumina
     y se calma; la tinta y los puntos viajan con esa corriente y vuelven de a poco. */
  const puntos = (() => {
    let cv = null, ctx = null, W = 0, H = 0, dpr = 1, N = 0, B = null, raf = 0, activo = false;
    let semilla = 0, prevMs = 0, t0 = 0, aparece = 0;
    // disolución de la avatar: sus puntos se sueltan y viajan hasta ser parte del fondo
    const dis = { on: false, M: 0, A: null, O: null, top: 0, alto: 1 };
    const cur = { x: 0, y: 0, sx: 0, sy: 0, on: false, nuevo: true };
    const CEL = 18; let GC = 0, GF = 0, U, V, U2, V2, T, T2, Pr, Pr2, Dv;
    const sstep = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    function preparar() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = Math.max(1, cv.clientWidth); H = Math.max(1, cv.clientHeight);
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const paso = Math.max(6.5, Math.sqrt(W * H / 26000));   // a lo más ~26.000 puntos posibles
      const cols = Math.ceil(W / paso) + 2, filas = Math.ceil(H / paso) + 2;
      N = cols * filas; B = new Float32Array(N * 6);
      let k = 0;
      for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++, k++) {
        const j = k * 6;
        B[j] = (c - 1 + Math.random()) * paso; B[j + 1] = (r - 1 + Math.random()) * paso;
        B[j + 4] = Math.random(); B[j + 5] = Math.random();
      }
      GC = Math.ceil(W / CEL) + 2; GF = Math.ceil(H / CEL) + 2;
      const n = GC * GF; U = new Float32Array(n); V = new Float32Array(n); U2 = new Float32Array(n); V2 = new Float32Array(n); T = new Float32Array(n); T2 = new Float32Array(n); Pr = new Float32Array(n); Pr2 = new Float32Array(n); Dv = new Float32Array(n);
    }
    function mover(e) { cur.x = e.clientX; cur.y = e.clientY; if (!cur.on) { cur.sx = cur.x; cur.sy = cur.y; } cur.on = true; }
    function salir() { cur.on = false; }
    // lectura bilineal de un campo en coordenadas de grilla
    function leer(F, gx, gy) {
      gx = Math.max(0, Math.min(GC - 1.001, gx)); gy = Math.max(0, Math.min(GF - 1.001, gy));
      const x0 = gx | 0, y0 = gy | 0, fx = gx - x0, fy = gy - y0, i = y0 * GC + x0;
      return (F[i] * (1 - fx) + F[i + 1] * fx) * (1 - fy) + (F[i + GC] * (1 - fx) + F[i + GC + 1] * fx) * fy;
    }
    // el cursor empuja: una mancha de velocidad y de tinta
    function impulso(x, y, vx, vy, tinta) {
      const gx = x / CEL, gy = y / CEL, R = 4.2;
      for (let fy = Math.max(1, gy - R | 0); fy <= Math.min(GF - 2, gy + R + 1 | 0); fy++)
        for (let fx = Math.max(1, gx - R | 0); fx <= Math.min(GC - 2, gx + R + 1 | 0); fx++) {
          const ex = fx - gx, ey = fy - gy, d2 = (ex * ex + ey * ey) / (R * R);
          if (d2 >= 1) continue;
          const w = Math.exp(-d2 * 3.2);
          const i = fy * GC + fx;
          U[i] += vx * .9 * w;
          V[i] += vy * .9 * w;
          T[i] = Math.min(1.5, T[i] + tinta * w);
        }
    }
    function fluido(dt, t) {
      const k = dt / CEL, dif = Math.min(.45, dt * 7), decV = Math.exp(-dt * 1.1), decT = Math.exp(-dt * .5);
      for (let y = 1; y < GF - 1; y++) for (let x = 1; x < GC - 1; x++) {
        const i = y * GC + x;
        // corriente de fondo, la misma que mece los puntos
        const ax = Math.sin(y * CEL * .0054 - t * .25) * 10, ay = Math.sin(x * CEL * .0047 + t * .3) * 10;
        const bx = x - (U[i] + ax) * k, by = y - (V[i] + ay) * k;   // de dónde viene el líquido
        let u = leer(U, bx, by), v = leer(V, bx, by), c = leer(T, bx, by);
        const mu = (U[i - 1] + U[i + 1] + U[i - GC] + U[i + GC]) * .25, mv = (V[i - 1] + V[i + 1] + V[i - GC] + V[i + GC]) * .25;
        const mt = (T[i - 1] + T[i + 1] + T[i - GC] + T[i + GC]) * .25;
        U2[i] = (u + (mu - u) * dif) * decV; V2[i] = (v + (mv - v) * dif) * decV;
        T2[i] = (c + (mt - c) * dif * .35) * decT;
      }
      let s = U; U = U2; U2 = s; s = V; V = V2; V2 = s; s = T; T = T2; T2 = s;
      proyectar();
    }
    // el líquido no se comprime: se quita la parte que diverge, y lo que queda gira en remolinos
    function proyectar() {
      for (let y = 1; y < GF - 1; y++) for (let x = 1; x < GC - 1; x++) {
        const i = y * GC + x;
        Dv[i] = -.5 * (U[i + 1] - U[i - 1] + V[i + GC] - V[i - GC]); Pr[i] = 0;
      }
      for (let it = 0; it < 14; it++) {
        for (let y = 1; y < GF - 1; y++) for (let x = 1; x < GC - 1; x++) {
          const i = y * GC + x;
          Pr2[i] = (Dv[i] + Pr[i - 1] + Pr[i + 1] + Pr[i - GC] + Pr[i + GC]) * .25;
        }
        const s = Pr; Pr = Pr2; Pr2 = s;
      }
      for (let y = 1; y < GF - 1; y++) for (let x = 1; x < GC - 1; x++) {
        const i = y * GC + x;
        U[i] -= .5 * (Pr[i + 1] - Pr[i - 1]); V[i] -= .5 * (Pr[i + GC] - Pr[i - GC]);
      }
    }
    function cuadro(ms) {
      if (!activo) return;
      if (Math.abs(cv.clientWidth - W) > 2 || Math.abs(cv.clientHeight - H) > 2) preparar();
      const dt = Math.min(.04, prevMs ? (ms - prevMs) / 1000 : .016); prevMs = ms;
      const t = reduce ? 0 : (ms - t0) / 1000 + semilla * 5;
      const sd = (ms - t0) / 1000;
      if (dis.on) { aparece = sstep(.3, 1.6, sd); if (sd > 2.6) dis.on = false; }
      else aparece = Math.min(1, aparece + dt / 1.1);
      if (cur.on && !reduce) {
        // el cursor se suaviza para que el trazo sea una curva y no saltos
        const ox = cur.sx, oy = cur.sy, kk = 1 - Math.exp(-dt * 16);
        cur.sx += (cur.x - cur.sx) * kk; cur.sy += (cur.y - cur.sy) * kk;
        const mx = cur.sx - ox, my = cur.sy - oy, L = Math.hypot(mx, my);
        if (L > .2) {
          const vx = Math.max(-1400, Math.min(1400, mx / dt)), vy = Math.max(-1400, Math.min(1400, my / dt));
          const n = Math.max(1, Math.ceil(L / 8));
          for (let s = 1; s <= n; s++) impulso(ox + mx * s / n, oy + my * s / n, vx / n, vy / n, Math.min(.45, .04 + L * .016) / n);
        }
      }
      if (!reduce) fluido(dt, t);
      const amp = Math.min(W, H) * .016, vuelta = Math.exp(-dt * 1.3);
      if (dis.on) {   // el papel de la portada se vuelve blanco mientras la avatar se disuelve
        const k = sstep(0, 1.1, sd);
        ctx.fillStyle = `rgb(${246 + 9 * k | 0},${243 + 12 * k | 0},${238 + 17 * k | 0})`;
      } else ctx.fillStyle = '#fff';
      ctx.globalAlpha = 1; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#111';
      const lotes = [new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < N; i++) {
        const j = i * 6, bx = B[j], by = B[j + 1], r1 = B[j + 4], r2 = B[j + 5];
        const u = bx * .0036, v = by * .0036;
        const w1 = Math.sin(u * 1.3 + t * .3 + 1.7 * Math.sin(v * 1.1 - t * .2));
        const w2 = Math.sin(v * 1.5 - t * .25 + 1.5 * Math.sin(u * .9 + t * .17));
        const w3 = Math.sin(u * 2.7 - v * 2.1 + t * .45 + 1.2 * w1);
        let dx = B[j + 2], dy = B[j + 3];
        let px = bx + amp * (w2 + .3 * w3) + dx, py = by + amp * (w1 - .3 * w3) + dy;
        // el punto viaja con la corriente del fluido y vuelve despacio a su lugar
        const gx = px / CEL, gy = py / CEL, fu = leer(U, gx, gy), fv = leer(V, gx, gy);
        dx = (dx + fu * dt * .55) * vuelta; dy = (dy + fv * dt * .55) * vuelta;
        B[j + 2] = dx; B[j + 3] = dy;
        const rap = Math.min(1, Math.hypot(fu, fv) / 260);
        let tono = .07 + .48 * sstep(-.45, 1.1, w1 * w2 + .4 * w3) + .14 * sstep(.35, 1, w3);
        tono += 1.0 * leer(T, gx, gy) + .12 * rap;
        tono *= aparece;
        const vis = (tono - r1) / .1;   // los puntos crecen en vez de aparecer de golpe
        let rad = vis > 0 ? (.6 + .6 * r2) * Math.min(1, vis) * (1 + .3 * Math.min(1, tono)) : 0;
        const k = dis.on ? dis.A[i] : -1;
        if (k >= 0) {
          // punto que venía de la avatar: se suelta (de arriba hacia abajo, con algo de azar) y viaja en curva
          const ox = dis.O[k * 2], oy = dis.O[k * 2 + 1];
          const demora = .05 + .4 * (oy - dis.top) / dis.alto + .35 * r1;
          const e = sstep(0, 1, (sd - demora) / 1.35);
          if (e < 1) {
            const an = r2 * 6.2832 + w1, cur = Math.sin(Math.PI * e) * (40 + 90 * r1);
            px = ox + (px - ox) * e + Math.cos(an) * cur; py = oy + (py - oy) * e + Math.sin(an) * cur;
            rad = .95 + (rad - .95) * e;
          }
        }
        if (rad <= .05) continue;
        const P = lotes[r2 < .33 ? 0 : r2 < .66 ? 1 : 2];
        P.moveTo(px + rad, py); P.arc(px, py, rad, 0, 6.2832);
      }
      ctx.globalAlpha = .72; ctx.fill(lotes[0]);
      ctx.globalAlpha = .86; ctx.fill(lotes[1]);
      ctx.globalAlpha = 1; ctx.fill(lotes[2]);
      raf = requestAnimationFrame(cuadro);
    }
    // lee los puntos que la avatar tiene en pantalla en este momento
    function tomarAvatar() {
      dis.on = false;
      const av = document.getElementById('avatar');
      if (!av || reduce || parseFloat(av.style.opacity || getComputedStyle(av).opacity) < .3) return;
      try {
        const off = document.createElement('canvas'); off.width = W; off.height = H;
        const oc = off.getContext('2d', { willReadFrequently: true });
        oc.drawImage(av, 0, 0, W, H);
        const d = oc.getImageData(0, 0, W, H).data, pts = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 110) pts.push(x + Math.random() - .5, y + Math.random() - .5);
        let n = pts.length / 2; if (n < 50) return;
        const M = Math.min(n, Math.floor(N * .6), 9000);
        // se queda con M al azar de la avatar y los reparte entre M puntos del fondo, también al azar
        for (let i = 0; i < M; i++) { const r = i + (Math.random() * (n - i) | 0); [pts[i * 2], pts[r * 2]] = [pts[r * 2], pts[i * 2]]; [pts[i * 2 + 1], pts[r * 2 + 1]] = [pts[r * 2 + 1], pts[i * 2 + 1]]; }
        // la mayoría viaja hacia la franja que el panel deja libre, para que se vea la disolución
        const libre = W - medidas().w - 24, izq = [], der = [];
        for (let i = 0; i < N; i++) (B[i * 6] < libre - 8 ? izq : der).push(i);
        const mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const r = Math.random() * (i + 1) | 0; const s = a[i]; a[i] = a[r]; a[r] = s; } return a; };
        mezclar(izq); mezclar(der);
        const nI = Math.min(izq.length, Math.round(M * .8)), orden = izq.slice(0, nI).concat(der.slice(0, M - nI));
        dis.A = new Int32Array(N).fill(-1); dis.O = new Float32Array(M * 2);
        let top = H, bot = 0;
        for (let k = 0; k < orden.length; k++) { dis.A[orden[k]] = k; dis.O[k * 2] = pts[k * 2]; const y = dis.O[k * 2 + 1] = pts[k * 2 + 1]; if (y < top) top = y; if (y > bot) bot = y; }
        dis.M = M; dis.top = top; dis.alto = Math.max(1, bot - top); dis.on = orden.length === M;
      } catch (e) { dis.on = false; }
    }
    return {
      iniciar(sem) {
        if (innerWidth <= 768 || activo) return false;   // en el celular el panel tapa casi todo el fondo
        if (!cv) {
          cv = document.querySelector('.capa-puntos'); ctx = cv.getContext('2d');
          capa.addEventListener('pointermove', mover);
          capa.addEventListener('pointerleave', salir);
        }
        semilla = sem; aparece = 0; t0 = performance.now(); preparar();
        tomarAvatar();
        activo = true; raf = requestAnimationFrame(cuadro);
        return dis.on;
      },
      parar() { activo = false; prevMs = 0; cur.on = false; cancelAnimationFrame(raf); }
    };
  })();
  document.addEventListener('visibilitychange', () => { if (document.hidden) puntos.parar(); });

  /* ---------- Estado ---------- */
  const V = new Tween(0);
  let abierto = false, actual = null, origen = null, items = [], reglas = [], medias = [];
  let tCab = new Tween(0);

  let actualPintado = null;
  function pintar(cat) {
    const a = APARTADOS[cat]; actualPintado = cat;
    panel.classList.toggle('sin-media', !!a.sinMedia);
    dentro.innerHTML = `
      <header class="pd-cab"><p class="etiqueta">${a.n} · Apartado</p><h2 id="panel-titulo">${a.nombre}</h2></header>
      <ol class="pd-lista">${a.items.map((it, i) => {
        const tag = it.href || it.id ? 'a' : 'div';
        const href = it.href ? `href="${it.href}"${it.fuera ? ' target="_blank" rel="noopener"' : ''}` : it.id ? `href="#${it.id}" data-ir="${it.id}"` : '';
        return `<li><${tag} class="pd-item" ${href} data-i="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="nom">${it.nom}</span><span class="lin">${it.lin}</span></${tag}><span class="pd-regla"></span></li>`;
      }).join('')}</ol>
      <div class="pd-media">${a.items.map((it, i) => it.video
        ? `<video data-i="${i}" src="${it.video}" muted loop playsinline preload="metadata"></video>`
        : it.img ? `<img data-i="${i}" src="${it.img}" alt="" style="object-position:${it.pos || '50% 50%'}">`
        : `<div class="vacio" data-i="${i}"><b>${it.nom}</b><span>Video o foto · pronto</span></div>`).join('')}</div>
      <p class="pd-pie">${a.linea}</p>`;
    items = [dentro.querySelector('.pd-cab'), ...dentro.querySelectorAll('.pd-item')].map(el => ({ el, t: new Tween(0) }));
    reglas = [...dentro.querySelectorAll('.pd-regla')].map(el => ({ el, t: new Tween(0) }));
    medias = [...dentro.querySelectorAll('.pd-media [data-i]')];
    mostrarMedia(0);
    dentro.querySelectorAll('.pd-item').forEach(el => {
      const i = +el.dataset.i;
      el.addEventListener('pointerenter', () => mostrarMedia(i));
      el.addEventListener('focus', () => mostrarMedia(i));
      if (el.dataset.ir) el.addEventListener('click', e => { e.preventDefault(); ir(el.dataset.ir); });
    });
  }
  // color del panel: el característico de la imagen principal; letras blancas si se leen bien, si no negras
  const SIN_FOTO = '#5946B9';
  function luz(hex) {
    const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    const n = parseInt(hex.slice(1), 16);
    return .2126 * f(n >> 16 & 255) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255);
  }
  function colorear(it) {
    const c = APARTADOS[actualPintado].sinMedia ? null : (it.color || SIN_FOTO);
    if (!c) { panel.style.removeProperty('--pf'); panel.style.removeProperty('--pfi'); panel.classList.remove('oscuro'); return; }
    panel.style.setProperty('--pf', c);
    if (it.brillo) panel.style.setProperty('--pfi', it.brillo); else panel.style.removeProperty('--pfi');
    panel.classList.toggle('oscuro', 1.05 / (luz(c) + .05) >= 4.5);
  }
  function mostrarMedia(i) {
    if (abierto || V.to === 1) colorear(APARTADOS[actualPintado].items[i] || {});
    medias.forEach(m => {
      const on = +m.dataset.i === i;
      m.classList.toggle('ver', on);
      if (m.tagName === 'VIDEO') { if (on) m.play().catch(() => {}); else m.pause(); }
    });
    dentro.querySelectorAll('.pd-item').forEach(el => el.classList.toggle('actual', +el.dataset.i === i));
  }
  function ir(id) {
    // el club tiene su propia entrada: la foto del panel vuela y se vuelve el arco del proyecto
    if (id === 'club' && window.Club) {
      const img = dentro.querySelector('.pd-media img.ver');
      const r = img ? img.getBoundingClientRect() : null;
      cerrarPanel(false);
      window.Club.volar(r, img ? img.getAttribute('src') : '');
      return;
    }
    cerrarPanel(false);
    const destino = document.getElementById(id) || document.querySelector('.siguiente');
    setTimeout(() => destino && destino.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), reduce ? 0 : 320);
  }

  function abrir(cat, desde) {
    const now = performance.now();
    if (abierto && actual === cat) return;
    if (actual !== cat) {
      actual = cat; const md = medidas(); dentro.style.width = md.w + 'px'; dentro.style.height = md.h + 'px';
      pintar(cat);
      items.forEach(o => o.t.v = 0); reglas.forEach(o => o.t.v = 0);
    }
    actual = cat; abierto = true; origen = desde || origen;
    disparadores.forEach(d => { const on = d.dataset.cat === cat; d.setAttribute('aria-expanded', on); d.classList.toggle('activo', on); if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    panel.inert = false; panel.classList.add('vivo'); capa.classList.add('ver');
    // si la avatar está en pantalla, primero se disuelve y después entra el panel
    const espera = puntos.iniciar(Object.keys(APARTADOS).indexOf(cat) * 1.7) ? 700 : 0;
    document.documentElement.classList.add('sin-scroll');
    V.go(1, now, DUR, espera);
    items.forEach((o, i) => o.t.go(1, now, DUR, espera + 50 * i));
    reglas.forEach((o, i) => o.t.go(1, now, 420, espera + 150 + 50 * i, cubicOut));
    medias.forEach(m => m.style.transitionDelay = '');
    const ac = dentro.querySelector('.pd-item.actual'); mostrarMedia(ac ? +ac.dataset.i : 0);
    requestAnimationFrame(() => cerrar.focus({ preventScroll: true }));
    arrancar();
  }
  function cerrarPanel(devolverFoco = true) {
    if (!abierto) return;
    const now = performance.now();
    abierto = false;
    V.go(0, now);
    const n = items.length;
    items.forEach((o, i) => o.t.go(0, now, DUR * .6, 30 * (n - 1 - i)));
    reglas.forEach(o => o.t.go(0, now, 260, 0, cubicOut));
    capa.classList.remove('ver');
    puntos.parar();
    panel.style.removeProperty('--pf'); panel.style.removeProperty('--pfi'); panel.classList.remove('oscuro');
    panel.inert = true;
    document.documentElement.classList.remove('sin-scroll');
    disparadores.forEach(d => d.setAttribute('aria-expanded', 'false'));
    if (devolverFoco && origen) origen.focus({ preventScroll: true });
    arrancar();
  }

  /* ---------- Medidas: de 44 px a casi toda la pantalla ---------- */
  function medidas() {
    const W = innerWidth, H = innerHeight;
    let w;
    if (W <= 768) w = W - 32;
    else if (W <= 1280) w = W * .72;
    else w = Math.min(W * .62, 1180);
    if (APARTADOS[actual]?.sinMedia && W > 768) w = Math.min(w, 620);
    return { w, h: H - 48 };
  }

  /* ---------- Cursor × fuera del panel ---------- */
  let px = innerWidth / 2, py = innerHeight / 2, cx = px, cy = py, tactil = false, fuera = false;
  addEventListener('pointermove', e => {
    tactil = e.pointerType === 'touch'; px = e.clientX; py = e.clientY;
    const r = panel.getBoundingClientRect();
    fuera = !(px >= r.left && px <= r.right && py >= r.top && py <= r.bottom);
    if (abierto && !tactil) arrancar();
  }, { passive: true });

  /* ---------- Reloj único: corre solo mientras algo se mueve ---------- */
  let corriendo = false, prev = 0;
  function arrancar() { if (!corriendo && !document.hidden) { corriendo = true; prev = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = now - prev; prev = now;
    const v = V.step(now);
    const { w, h } = medidas();
    panel.style.width = (44 + (w - 44) * v) + 'px';
    panel.style.height = (44 + (h - 44) * v) + 'px';
    dentro.style.width = w + 'px'; dentro.style.height = h + 'px';
    // barras: se juntan en y=0 y giran ±45°
    barras[0].style.transform = `translateY(${-3 * (1 - v)}px) rotate(${-45 * v}deg)`;
    barras[1].style.transform = `translateY(${3 * (1 - v)}px) rotate(${45 * v}deg)`;
    let mov = V.moving;
    items.forEach(o => { const e = o.t.step(now); o.el.style.opacity = e; o.el.style.transform = `translateY(${-32 * (1 - e)}px)`; mov = mov || o.t.moving; });
    reglas.forEach(o => { o.el.style.transform = `scaleX(${o.t.step(now)})`; mov = mov || o.t.moving; });
    if (!abierto && v <= 0.0005) panel.classList.remove('vivo');
    // cursor ×
    const verX = abierto && !tactil && fuera && matchMedia('(pointer:fine)').matches;
    cursorX.classList.toggle('ver', verX);
    if (verX) {
      const k = 1 - Math.exp(-dt / 80);
      cx += (px - cx) * k; cy += (py - cy) * k;
      cursorX.style.transform = `translate(${cx}px, ${cy}px)`;
      mov = mov || Math.hypot(px - cx, py - cy) > .3;
    }
    if (mov) requestAnimationFrame(tick); else corriendo = false;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (abierto || V.moving)) arrancar(); });
  addEventListener('resize', () => { if (abierto || V.moving) arrancar(); });

  /* ---------- Eventos ---------- */
  disparadores.forEach(d => d.addEventListener('click', e => {
    e.preventDefault();
    if (abierto && actual === d.dataset.cat) cerrarPanel(); else abrir(d.dataset.cat, d);
  }));
  cerrar.addEventListener('click', () => cerrarPanel());
  capa.addEventListener('click', () => cerrarPanel());
  addEventListener('keydown', e => {
    if (!abierto) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrarPanel(); return; }
    if (e.key === 'Tab') { // el foco no sale del panel
      const f = [...panel.querySelectorAll('a[href], button')];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  // barras en reposo
  barras[0].style.transform = 'translateY(-3px)'; barras[1].style.transform = 'translateY(3px)';
})();
