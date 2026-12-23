/* Taller de agentes IA: los juguetes.
   JUGUETES[id](caja, { logrado, mapa }) monta el juego y llama a logrado(i) cuando se cumple la meta i.
   Si devuelve una función, se llama al salir de la misión. */

/* ───────────── piezas comunes ───────────── */
function pon(n, attrs, hijos) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'html') n.innerHTML = v;            // solo textos escritos en misiones.js
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...hijos.flat(2).filter(x => x != null && x !== false));
  return n;
}
const $h = (tag, attrs = {}, ...hijos) => pon(document.createElement(tag), attrs, hijos);
const $s = (tag, attrs = {}, ...hijos) => pon(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, hijos);
const num = (x, d = 1) => (Math.abs(x) < .5 / 10 ** d ? 0 : x).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = x => Math.round(x * 100) + ' %';
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Un móvil o una tableta: dedo, sin ratón y con el teclado tapando media pantalla. */
const tactil = () => matchMedia('(hover: none) and (pointer: coarse)').matches;
const boton = (texto, alPulsar, clase = '') => $h('button', { type: 'button', class: 'boton ' + clase, onclick: alPulsar, text: texto });

/* Deslizador con nombre y valor a la vista. */
function mando({ nombre, min, max, paso, valor, ver = x => num(x), cambia }) {
  const id = 'mando' + (mando.n = (mando.n || 0) + 1), salida = $h('output', { for: id }), r = $h('input', { type: 'range', id, min, max, step: paso });
  const pinta = () => { const v = +r.value; salida.textContent = ver(v); r.setAttribute('aria-valuetext', ver(v)); r.style.setProperty('--lleno', (v - min) / (max - min) * 100 + '%'); };
  r.value = valor; pinta();
  const mueve = () => { pinta(); cambia?.(+r.value); }; r.addEventListener('input', mueve);
  /* Si el dedo solo quería desplazar la página, el deslizador vuelve a donde estaba. */
  let antes; r.addEventListener('pointerdown', () => { antes = r.value; }); r.addEventListener('pointercancel', () => { if (r.value !== antes) { r.value = antes; mueve(); } });
  return { caja: $h('div', { class: 'mando' }, $h('label', { for: id, text: nombre }), salida, r), get valor() { return +r.value; }, set valor(v) { r.value = v; pinta(); } };
}

/* SVG a tamaño real: se vuelve a dibujar si cambia el ancho, así el texto nunca encoge. */
function lienzo(alto, pintar, etiqueta) {
  const svg = $s('svg', { class: 'lienzo', role: 'img', 'aria-label': etiqueta });
  let W = 0;
  svg.repinta = () => {
    if (!W) return;
    const H = Math.round(typeof alto === 'function' ? alto(W) : alto);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.replaceChildren(); pintar(svg, W, H);
  };
  new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w && w !== W) { W = w; svg.repinta(); } }).observe(svg);
  return svg;
}

/* Cifras importantes, siempre en el mismo sitio. */
function datos(...nombres) {
  const dd = nombres.map(() => $h('dd', { text: '–' }));
  return { caja: $h('dl', { class: 'datos', 'aria-live': 'polite' }, nombres.map((n, i) => $h('div', {}, $h('dt', { text: n }), dd[i]))), pon(i, texto, tono = '') { if (dd[i].textContent !== texto) dd[i].textContent = texto; dd[i].dataset.tono = tono; } };
}

/* Una frase que explica lo que acaba de pasar. */
function aviso() {
  const p = $h('p', { class: 'aviso', 'aria-live': 'polite' });
  p.dice = (texto, tono = '') => { p.textContent = texto; p.dataset.tono = tono; };
  return p;
}

const leyenda = (...items) => $h('p', { class: 'leyenda' }, items.map(([clase, texto]) => $h('span', {}, $h('i', { class: 'marca ' + clase, 'aria-hidden': 'true' }), texto)));

/* Tirador que se arrastra con el dedo o el ratón y se mueve con las flechas. */
function asa(marco, { nombre, clase = '', mueve, tecla }) {
  const b = $h('button', { type: 'button', class: 'asa ' + clase, 'aria-label': nombre });
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.focus({ preventScroll: true }); });
  b.addEventListener('pointermove', e => { if (!b.hasPointerCapture(e.pointerId)) return; const r = marco.getBoundingClientRect(); mueve(e.clientX - r.left, e.clientY - r.top); });
  b.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); tecla(...d); } });
  marco.append(b);
  return { el: b, pon(x, y) { b.style.left = x + 'px'; b.style.top = y + 'px'; } };
}

/* Lista que se reordena con dos botones por fila. */
function ordenable(filas, cambia) {
  const ol = $h('ol', { class: 'orden' });
  const pinta = foco => {
    ol.replaceChildren(...filas.map((f, i) => $h('li', {}, $h('div', {}, $h('b', { text: f.nombre }), f.nota && $h('small', { text: f.nota })),
      $h('span', { class: 'flechas' }, [-1, 1].map(d => $h('button', { type: 'button', class: 'icono', 'aria-label': `${d < 0 ? 'Subir' : 'Bajar'} ${f.nombre}`, disabled: !filas[i + d], 'data-foco': f.nombre + d, onclick: () => { [filas[i], filas[i + d]] = [filas[i + d], filas[i]]; pinta(f.nombre + d); cambia(); } },
        $s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, $s('path', { d: d < 0 ? 'M6 14l6-6 6 6' : 'M6 10l6 6 6-6' }))))))));
    if (foco) { const b = [...ol.querySelectorAll('button')].find(x => x.dataset.foco === foco); (b && !b.disabled ? b : ol.querySelector(`[data-foco^="${foco.replace(/-?1$/, '')}"]:not(:disabled)`))?.focus(); }
  };
  pinta();
  return { caja: ol, filas };
}

/* Para campos donde cada letra cuenta: que el teclado del móvil no corrija ni ponga mayúsculas. */
const LITERAL = { autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' };

/* Botón que se queda pulsado. */
function interruptor(texto, cambia, puesto = false) {
  const b = $h('button', { type: 'button', class: 'interruptor', 'aria-pressed': String(puesto), text: texto });
  b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(!b.puesto)); cambia(b.puesto); });
  Object.defineProperty(b, 'puesto', { get: () => b.getAttribute('aria-pressed') === 'true', set: v => b.setAttribute('aria-pressed', String(v)) });
  return b;
}

/* Barras horizontales: pon(i, 0..1, texto, clase) */
function barras(nombres) {
  const filas = nombres.map(n => { const v = $h('span', { class: 'valor' }), r = $h('i'); return { li: $h('li', {}, $h('span', { class: 'nombre', text: n }), $h('span', { class: 'pista' }, r), v), r, v }; });
  return { caja: $h('ul', { class: 'barras' }, filas.map(f => f.li)), pon(i, x, texto, clase = '') { const f = filas[i]; f.r.style.width = Math.max(0, Math.min(1, x)) * 100 + '%'; f.v.textContent = texto; f.li.className = clase; } };
}

const JUGUETES = {};
/* REMATES[id](caja, { valor, calcula, R }): lo que se ve al terminar «Programa». `valor` sale de ejecutar el código del alumno. */
const REMATES = {};

/* Los 16 correos y la zona que una neurona marcaría como spam. modelo() da [peso, peso, sesgo]. */
const CORREOS = [[7,6,1],[8,3,1],[6,8,1],[9,7,1],[5,9,1],[8,9,1],[9,2.5,1],[3.5,8,1],[1,2,0],[2,5,0],[3,3,0],[1,8.5,0],[4,1,0],[2,1,0],[4,4,0],[6,1.5,0]];
function planoSpam(modelo) {
  const suma = (x, y) => { const [a, b, c] = modelo(); return a * x + b * y + c; }, falla = c => (suma(c[0], c[1]) > 0) !== !!c[2];
  const plano = lienzo(w => Math.min(350, Math.max(250, w * .54)), (g, W, H) => {
    const X = x => 10 + x / 10 * (W - 20), Y = y => H - 30 - y / 10 * (H - 58);
    const esq = [[0, 0], [10, 0], [10, 10], [0, 10]], zona = esq.flatMap((p, i) => {
      const q = esq[(i + 1) % 4], a = suma(...p), b = suma(...q), r = a > 0 ? [p] : [];
      if (a > 0 !== b > 0) { const t = a / (a - b); r.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
      return r;
    });
    g.append($s('rect', { x: X(0), y: Y(10), width: X(10) - X(0), height: Y(0) - Y(10), class: 'suelo', rx: 6 }));
    if (zona.length) g.append($s('polygon', { points: zona.map(p => X(p[0]) + ',' + Y(p[1])).join(' '), class: 'zona-coral' }));
    g.append($s('text', { x: X(0), y: 16, class: 't', text: '↑ mayúsculas' }), $s('text', { x: X(10), y: H - 8, class: 't', 'text-anchor': 'end', text: 'enlaces →' }));
    for (const c of CORREOS) {
      if (falla(c)) g.append($s('circle', { cx: X(c[0]), cy: Y(c[1]), r: 14, class: 'halo' }));
      g.append($s('circle', { cx: X(c[0]), cy: Y(c[1]), r: 7, class: c[2] ? 'p-coral' : 'p-azul-aro' }));
    }
  }, 'Dieciséis correos colocados según sus enlaces y sus mayúsculas');
  return { plano, fallos: () => CORREOS.filter(falla).length };
}
const leyendaSpam = () => leyenda(['coral', 'spam'], ['aro', 'normal'], ['discontinua', 'mal clasificado']);

/* Botón que mueve un mando de su mínimo a su máximo, para ver el proceso como una película. */
function pelicula(texto, m, max, cambia, ms = 90) {
  let reloj = 0; const para = () => { clearInterval(reloj); reloj = 0; b.textContent = texto; };
  const b = boton(texto, () => { if (reloj) return para(); if (quieto()) { m.valor = max; return cambia(); } m.valor = 0; cambia(); b.textContent = 'Parar'; reloj = setInterval(() => { m.valor = m.valor + 1; cambia(); if (m.valor >= max) para(); }, ms); }, 'azul');
  return { b, para };
}

/* ───────────── El cerebro ───────────── */
JUGUETES.neurona = (caja, { logrado }) => {
  const info = datos('Mal clasificados'), frase = aviso(), { plano, fallos } = planoSpam(() => [pe.valor, pm.valor, se.valor]);
  const mira = () => {
    plano.repinta(); const n = fallos(); info.pon(0, `${n} de 16`, n ? '' : 'bien');
    frase.dice(n ? '' : 'Esa frontera es la neurona. Tres números han bastado.', 'bien'); if (!n) logrado(0);
  };
  const pe = mando({ nombre: 'Peso de los enlaces', min: -2, max: 2, paso: .1, valor: .4, cambia: mira });
  const pm = mando({ nombre: 'Peso de las mayúsculas', min: -2, max: 2, paso: .1, valor: -.6, cambia: mira });
  const se = mando({ nombre: 'Sesgo', min: -15, max: 0, paso: .5, valor: -2, cambia: mira });
  caja.append(plano, leyendaSpam(), $h('div', { class: 'mandos' }, pe.caja, pm.caja, se.caja), info.caja, frase);
  mira();
};
REMATES.neurona = (caja, { valor }) => {
  const info = datos('Pesos', 'Sesgo', 'Mal clasificados'), corto = x => num(x, Number.isInteger(x) ? 0 : 1);
  const { plano, fallos } = planoSpam(() => { const [w, b] = valor[vu.valor]; return [w[0], w[1], b]; });
  const mira = () => { plano.repinta(); const [w, b] = valor[vu.valor], n = fallos(); info.pon(0, w.map(corto).join(' y ')); info.pon(1, corto(b)); info.pon(2, `${n} de 16`, n ? '' : 'bien'); };
  const vu = mando({ nombre: 'Vueltas de entrenamiento', min: 0, max: valor.length - 1, paso: 1, valor: 0, ver: String, cambia: mira }), cine = pelicula('Ver cómo aprende', vu, valor.length - 1, mira);
  caja.append(plano, leyendaSpam(), $h('div', { class: 'mandos' }, vu.caja), $h('div', { class: 'fila' }, cine.b), info.caja);
  mira(); return cine.para;
};

JUGUETES.gradiente = (caja, { logrado }) => {
  const f = x => .015 * (x - 2) ** 2 * (x - 8) ** 2 - .3 * x + 3.5, cuesta = x => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4, SALIDA = .6;
  let camino = [SALIDA], reloj = 0;
  const para = () => { clearInterval(reloj); reloj = 0; }, info = datos('Pasos', 'Altura'), frase = aviso();
  const dibujo = lienzo(w => Math.min(300, Math.max(210, w * .42)), (g, W, H) => {
    const X = x => 14 + x / 10 * (W - 28), Y = y => H - 14 - y / 7.6 * (H - 40), curva = Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${X(i / 10).toFixed(1)} ${Y(f(i / 10)).toFixed(1)}`).join('');
    g.append($s('path', { d: `${curva}L${X(10)} ${H}L${X(0)} ${H}Z`, class: 'suelo' }), $s('path', { d: curva, class: 'curva' }));
    camino.slice(0, -1).forEach(x => { if (x >= 0 && x <= 10) g.append($s('circle', { cx: X(x), cy: Y(f(x)) - 9, r: 3, class: 'huella' })); });
    const x = Math.max(-.2, Math.min(10.2, camino[camino.length - 1]));
    g.append($s('circle', { cx: X(x), cy: Math.max(12, Y(f(x)) - 11), r: 11, class: 'p-coral' }));
  }, 'Una ladera con dos valles y una bola que baja');
  const enseña = () => { dibujo.repinta(); info.pon(0, `${camino.length - 1} de 30`); info.pon(1, num(f(camino[camino.length - 1]))); };
  const soltar = () => {
    para(); const todo = [SALIDA]; let x = SALIDA, i = 1;
    while (todo.length <= 30 && x > -.5 && x < 10.5) { x -= paso.valor * cuesta(x); todo.push(x); }
    const avanza = () => {
      camino = todo.slice(0, ++i); enseña(); if (i < todo.length) return;
      para();
      if (x <= -.5 || x >= 10.5) frase.dice('La bola ha salido volando. Ese paso es demasiado largo.', 'mal');
      else if (Math.abs(x - 8.25) < .15) { frase.dice('Valle profundo. El paso era largo para saltar el primer hoyo y corto para posarse aquí.', 'bien'); logrado(0); }
      else if (Math.abs(x - 2.33) < .15) frase.dice('Se ha quedado en el primer hoyo. Desde ahí todo es cuesta arriba, así que cree que ha terminado.', 'mal');
      else frase.dice('Se han acabado los 30 pasos y la bola no se ha posado en ningún valle.', 'mal');
    };
    frase.dice('');
    if (quieto()) { i = todo.length - 1; avanza(); } else reloj = setInterval(avanza, 85);
  };
  const paso = mando({ nombre: 'Tamaño del paso', min: .02, max: 2.5, paso: .02, valor: .1, ver: x => num(x, 2), cambia: () => { para(); camino = [SALIDA]; frase.dice(''); enseña(); } });
  caja.append(dibujo, $h('div', { class: 'mandos' }, paso.caja), $h('div', { class: 'fila' }, boton('Soltar la bola', soltar, 'azul')), info.caja, frase);
  enseña();
  return para;
};

REMATES.gradiente = (caja, { valor }) => {
  const P = [[1, 2.2], [1.5, 3.6], [2, 2.9], [3, 4.4], [4, 4.1], [4.5, 5.2], [5.5, 4.9], [6, 6.3], [7, 5.8], [8, 7.4], [8.5, 6.9], [9.5, 7.7]], info = datos('Vueltas', 'La recta', 'Error medio');
  const plano = lienzo(w => Math.min(330, Math.max(240, w * .5)), (g, W, H) => {
    const X = x => 10 + x / 10 * (W - 20), Y = y => H - 10 - y / 10 * (H - 20), [, m, n] = valor[vu.valor];
    g.append($s('rect', { x: X(0), y: Y(10), width: X(10) - X(0), height: Y(0) - Y(10), class: 'suelo', rx: 6 }));
    for (const [x, y] of P) g.append($s('line', { x1: X(x), x2: X(x), y1: Y(y), y2: Y(Math.min(10, m * x + n)), class: 'hilo' }));
    g.append($s('line', { x1: X(0), y1: Y(n), x2: X(10), y2: Y(m * 10 + n), class: 'flecha coral' }), ...P.map(([x, y]) => $s('circle', { cx: X(x), cy: Y(y), r: 6, class: 'p-azul' })));
  }, 'Doce puntos y la recta que ha encontrado tu código');
  const mira = () => { plano.repinta(); const [v, m, n] = valor[vu.valor], e = P.reduce((s, [x, y]) => s + (m * x + n - y) ** 2, 0) / P.length; info.pon(0, String(v)); info.pon(1, `y = ${num(m, 2)}x + ${num(n, 2)}`); info.pon(2, num(e, 2), e < .3 ? 'bien' : ''); };
  const vu = mando({ nombre: 'Vueltas', min: 0, max: valor.length - 1, paso: 1, valor: 0, ver: i => String(valor[i][0]), cambia: mira }), cine = pelicula('Ver cómo se acerca', vu, valor.length - 1, mira, 420);
  caja.append(plano, $h('div', { class: 'mandos' }, vu.caja), $h('div', { class: 'fila' }, cine.b), info.caja);
  mira(); return cine.para;
};

/* Pide un valor a su código cada vez que cambia algo, sin amontonar peticiones. */
function alVuelo(calcula, pinta, frase) {
  let reloj = 0, n = 0;
  return { pide(entrada, ya) { clearTimeout(reloj); reloj = setTimeout(async () => { const yo = ++n; try { const v = await calcula(entrada()); if (yo === n) { frase.dice(''); pinta(v); } } catch (e) { if (yo === n) frase.dice('Tu código ha fallado con eso: ' + e.message, 'mal'); } }, ya ? 0 : 220); }, para: () => { clearTimeout(reloj); n++; } };
}
REMATES.tokens = (caja, { calcula, R }) => {
  const frase = aviso(), info = datos('Letras', 'Fichas'), mesa = $h('div', { class: 'fichas quietas' }), texto = $h('input', { type: 'text', id: 'remate-texto', value: R.entrada, maxlength: 300, autocomplete: 'off' });
  const v = alVuelo(calcula, f => { mesa.replaceChildren(...f.map(t => $h('span', { class: 'ficha' + (t.length > 1 ? ' pareja' : ''), text: t.replace(/ /g, '·') }))); info.pon(0, String([...texto.value].length)); info.pon(1, String(f.length)); }, frase), pide = ya => v.pide(() => ({ texto: texto.value, jugadas: ju.valor }), ya === true);
  const ju = mando({ nombre: 'Jugadas', min: 0, max: 40, paso: 1, valor: 8, ver: String, cambia: pide }); texto.addEventListener('input', pide);
  caja.append($h('label', { for: 'remate-texto', text: 'Tu frase' }), texto, $h('div', { class: 'mandos' }, ju.caja), mesa, info.caja, frase); pide(true); return v.para;
};
REMATES.muestreo = (caja, { calcula }) => {
  const N = ['caliente', 'frío', 'listo', 'buenísimo', 'carísimo', 'triste', 'en Marte'], b = barras(N), frase = aviso(), v = alVuelo(calcula, r => r.forEach((x, i) => b.pon(i, x / 200, String(x), x ? '' : 'fuera')), frase), pide = ya => v.pide(() => ({ temperatura: te.valor, top_p: tp.valor }), ya === true);
  const te = mando({ nombre: 'Temperatura', min: 0, max: 2.5, paso: .1, valor: 1, cambia: pide }), tp = mando({ nombre: 'Top-p', min: .1, max: 1, paso: .05, valor: 1, ver: pct, cambia: pide });
  caja.append($h('p', { class: 'cita', text: '«El café está…»' }), b.caja, $h('div', { class: 'mandos' }, te.caja, tp.caja), $h('div', { class: 'fila' }, boton('Otras 200', () => pide(true), 'azul')), frase); pide(true); return v.para;
};
/* Escribes algo y ves lo que devuelve tu función: un texto, una lista o unos datos. */
REMATES.texto = (caja, { calcula, R }) => {
  const frase = aviso(), sale = $h('div', { class: 'sale-texto' }), campo = $h('textarea', { rows: 5, id: 'remate-texto', maxlength: 4000 }); campo.value = R.entrada;
  const v = alVuelo(calcula, r => sale.replaceChildren(Array.isArray(r) ? $h('ol', { class: 'mensajes' }, r.map(x => $h('li', { text: String(x) }))) : $h('pre', { class: 'consola', text: r === null ? R.nada || 'None' : typeof r === 'string' ? r : JSON.stringify(r, null, 2) })), frase);
  campo.addEventListener('input', () => v.pide(() => campo.value)); caja.append($h('label', { for: 'remate-texto', text: R.etiqueta }), campo, $h('h4', { text: 'Lo que sale de tu código' }), sale, frase); v.pide(() => campo.value, true); return v.para;
};
REMATES.buscador = (caja, { calcula, R }) => {
  const frase = aviso(), lista = $h('ol', { class: 'hallados' }), campo = $h('input', { type: 'text', id: 'remate-texto', value: R.entrada, maxlength: 200, autocomplete: 'off' });
  const v = alVuelo(calcula, r => { lista.replaceChildren(...r.map(([id, p]) => $h('li', {}, $h('span', { text: R.docs[id - 1] }), $h('b', { text: num(p, 2) })))); if (!r.length) frase.dice('Ningún documento tiene esas palabras.'); }, frase);
  campo.addEventListener('input', () => v.pide(() => campo.value)); caja.append($h('label', { for: 'remate-texto', text: 'Buscar' }), campo, lista, frase); v.pide(() => campo.value, true); return v.para;
};

JUGUETES.metricas = (caja, { logrado }) => {
  const malos = [42,55,61,68,74,81,88,93], sanos = [5,9,12,18,22,25,30,33,37,45,48,52,58,64], info = datos('Enfermos detectados', 'Falsas alarmas', 'Precisión', 'Recall', 'Acierto'), frase = aviso();
  const linea = lienzo(150, (g, W, H) => {
    const X = x => 12 + x / 100 * (W - 24), u = um.valor;
    g.append($s('rect', { x: X(u), y: 8, width: Math.max(0, X(100) - X(u) + 8), height: H - 34, class: 'zona-coral', rx: 6 }));
    malos.forEach(x => g.append($s('circle', { cx: X(x), cy: 44, r: 8, class: 'p-coral' })));
    sanos.forEach(x => g.append($s('circle', { cx: X(x), cy: 88, r: 7, class: 'p-azul-aro' })));
    g.append($s('line', { x1: X(u), x2: X(u), y1: 4, y2: H - 22, class: 'corte' }), $s('text', { x: X(0) - 6, y: H - 6, class: 't', text: '← tranquilo' }), $s('text', { x: X(100) + 6, y: H - 6, class: 't', 'text-anchor': 'end', text: 'alarma →' }));
  }, 'Veintidós pacientes ordenados por la nota del modelo');
  const mira = () => {
    linea.repinta(); const u = um.valor, vp = malos.filter(x => x >= u).length, fp = sanos.filter(x => x >= u).length;
    info.pon(0, `${vp} de ${malos.length}`, vp === malos.length ? 'bien' : 'mal'); info.pon(1, String(fp)); info.pon(2, vp + fp ? pct(vp / (vp + fp)) : '–'); info.pon(3, pct(vp / malos.length)); info.pon(4, pct((vp + sanos.length - fp) / 22));
    if (vp < malos.length) frase.dice(`${malos.length - vp === 1 ? 'Un enfermo se va' : malos.length - vp + ' enfermos se van'} a casa sin saberlo.`, 'mal');
    else if (fp > 5) frase.dice('No se escapa nadie, pero estás asustando a más gente de la necesaria.');
    else { frase.dice('Nadie se escapa y no hay forma de dar menos falsas alarmas. Mira el acierto: no es el más alto posible, y aun así es la mejor decisión.', 'bien'); logrado(0); }
  };
  const um = mando({ nombre: 'Umbral', min: 0, max: 100, paso: 1, valor: 70, ver: x => String(x), cambia: mira });
  caja.append(linea, leyenda(['coral', 'enfermo'], ['aro', 'sano']), $h('div', { class: 'mandos' }, um.caja), info.caja, frase);
  mira();
};

JUGUETES.tokens = (caja, { logrado }) => {
  const N = 20, JUGADAS = 6, frase = aviso(), info = datos('Fichas', 'Jugadas que quedan'), mesa = $h('div', { class: 'fichas' });
  const corta = s => [...s.matchAll(/⟨(.*?)⟩/g)].map(m => m[1]), ve = t => t.replace(/ /g, '·');
  let pasos = [[...'tres tristes tigres tragaban trigo'].map(c => `⟨${c}⟩`).join('')];
  const pinta = foco => {
    const f = corta(pasos[pasos.length - 1]), quedan = JUGADAS - pasos.length + 1;
    const marca = i => [...mesa.children].forEach((b, j) => b.classList.toggle('pareja', i >= 0 && ((f[j] === f[i] && f[j + 1] === f[i + 1]) || (f[j - 1] === f[i] && f[j] === f[i + 1]))));
    mesa.replaceChildren(...f.map((t, i) => {
      const b = $h('button', { type: 'button', class: 'ficha', text: ve(t), 'aria-label': i + 1 < f.length ? `Pegar «${ve(t)}» con «${ve(f[i + 1])}»` : ve(t), disabled: i + 1 === f.length || !quedan });
      b.addEventListener('pointerenter', () => marca(i)); b.addEventListener('pointerleave', () => marca(-1)); b.addEventListener('focus', () => marca(i)); b.addEventListener('blur', () => marca(-1));
      b.addEventListener('click', () => { const antes = corta(pasos[pasos.length - 1]).length; pasos.push(pasos[pasos.length - 1].replaceAll(`⟨${t}⟩⟨${f[i + 1]}⟩`, `⟨${t}${f[i + 1]}⟩`)); const ahora = pinta(i); const n = antes - ahora; if (ahora > N) frase.dice(`Te has quitado ${n} ${n === 1 ? 'ficha' : 'fichas'} de encima.${pasos.length > JUGADAS ? ' Ya no te quedan jugadas: deshaz alguna y busca una pareja que se repita más.' : ''}`); });
      return b;
    }));
    info.pon(0, String(f.length), f.length <= N ? 'bien' : ''); info.pon(1, String(quedan)); atras.disabled = pasos.length === 1;
    if (foco != null) mesa.children[Math.min(foco, f.length - 2)]?.focus({ preventScroll: true });
    if (f.length <= N) { frase.dice('Has comprimido la frase como lo haría un tokenizador.', 'bien'); logrado(0); }
    return f.length;
  };
  const atras = boton('Deshacer', () => { if (pasos.length > 1) { pasos.pop(); frase.dice(''); pinta(); } });
  caja.append(mesa, $h('p', { class: 'nota', text: 'El punto · es un espacio. También cuenta como ficha.' }), info.caja, $h('div', { class: 'fila' }, atras), frase);
  pinta();
};
JUGUETES.tokens.N = 20;

JUGUETES.embeddings = (caja, { logrado }) => {
  const P = [['gato', 20], ['perro', 35], ['coche', 110], ['moto', 128], ['pan', 200], ['queso', 215]], rad = g => g * Math.PI / 180, frase = aviso(), b = barras(P.map(p => p[0]));
  const centro = (W, H) => [W / 2, H / 2, Math.min(W / 2 - 52, H / 2 - 24)], marco = $h('div', { class: 'marco' });
  const plano = lienzo(w => Math.min(310, Math.max(250, w * .8)), (g, W, H) => {
    const [cx, cy, R] = centro(W, H), flecha = (a, r, c) => $s('line', { x1: cx, y1: cy, x2: cx + r * Math.cos(rad(a)), y2: cy - r * Math.sin(rad(a)), class: c });
    g.append($s('circle', { cx, cy, r: R, class: 'suelo' }), $s('line', { x1: cx - R, x2: cx + R, y1: cy, y2: cy, class: 'eje' }), $s('line', { x1: cx, x2: cx, y1: cy - R, y2: cy + R, class: 'eje' }));
    P.forEach(([n, a]) => { const x = cx + (R + 8) * Math.cos(rad(a)), y = cy - (R + 8) * Math.sin(rad(a)) + 5; g.append(flecha(a, R * .92, 'flecha azul'), $s('text', { x, y, class: 't fuerte', 'text-anchor': Math.cos(rad(a)) > .4 ? 'start' : Math.cos(rad(a)) < -.4 ? 'end' : 'middle', text: n })); });
    g.append(flecha(an.valor, R * la.valor, 'flecha coral')); tira.pon(cx + R * la.valor * Math.cos(rad(an.valor)), cy - R * la.valor * Math.sin(rad(an.valor)));
  }, 'Seis palabras como flechas, y la tuya');
  const mira = () => {
    plano.repinta(); const c = P.map(p => Math.cos(rad(an.valor - p[1])));
    c.forEach((v, i) => b.pon(i, (v + 1) / 2, num(v, 2), i < 3 && (i < 2 ? v > .95 : v < .1) ? 'bien' : ''));
    if (c[0] > .95 && c[1] > .95 && c[2] < .1) { frase.dice('Has encontrado el sitio de «mascota». Prueba a cambiar la longitud: el parecido ni se mueve.', 'bien'); logrado(0); } else frase.dice('');
  };
  const an = mando({ nombre: 'Dirección', min: 0, max: 359, paso: 1, valor: 290, ver: x => x + '°', cambia: mira }), la = mando({ nombre: 'Longitud', min: .2, max: 1, paso: .05, valor: .7, ver: x => num(x, 2), cambia: mira });
  marco.append(plano);
  const tira = asa(marco, { nombre: 'Tu flecha', clase: 'coral', mueve: (x, y) => { const r = marco.getBoundingClientRect(), [cx, cy, R] = centro(r.width, r.height), dx = x - cx, dy = cy - y; an.valor = Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360); la.valor = Math.hypot(dx, dy) / R; mira(); }, tecla: (dx, dy) => { an.valor = (an.valor - dx * 2 + 360) % 360; la.valor = la.valor - dy * .05; mira(); } });
  caja.append($h('div', { class: 'dos' }, marco, $h('div', {}, $h('p', { class: 'nota', text: 'Parecido con tu flecha (coseno)' }), b.caja)), $h('div', { class: 'mandos' }, an.caja, la.caja), frase);
  mira();
};

JUGUETES.atencion = (caja, { logrado }) => {
  const P = [['El', 300, .3], ['gato', 60, 1.6], ['no', 25, .3], ['cruzó', 135, 1.2], ['la', 262, .3], ['calle', 200, 1.6], ['porque', 335, .3], ['estaba'], ['cansado', 98, .5]], rad = g => g * Math.PI / 180, frase = aviso();
  let final = 0; const FIN = ['cansado', 'inundada'], BUENA = [1, 5], linea = $h('p', { class: 'frase' });
  const chips = P.map(p => { const v = $h('small'), t = $h('span', { text: p[0] }); return { n: $h('span', { class: 'palabra' + (p[1] == null ? ' yo' : '') }, t, v), v, t }; }); linea.append(...chips.map(c => c.n));
  const dial = lienzo(260, (g, W, H) => {
    const cx = W / 2, cy = H / 2, R = 78;
    g.append($s('circle', { cx, cy, r: R, class: 'suelo' }));
    P.forEach((p, i) => { if (p[1] == null) return; const a = rad(p[1]), x = cx + (R + 12) * Math.cos(a), y = cy - (R + 12) * Math.sin(a) + 5; g.append($s('circle', { cx: cx + R * Math.cos(a), cy: cy - R * Math.sin(a), r: 4, class: 'p-azul' }), $s('text', { x, y, class: 't fuerte', 'text-anchor': Math.cos(a) > .25 ? 'start' : Math.cos(a) < -.25 ? 'end' : 'middle', text: i === 8 ? FIN[final] : p[0] })); });
    const a = rad(an.valor); g.append($s('line', { x1: cx, y1: cy, x2: cx + (R - 12) * Math.cos(a), y2: cy - (R - 12) * Math.sin(a), class: 'flecha coral' }), $s('circle', { cx, cy, r: 5, class: 'p-coral' }));
  }, 'Las palabras alrededor de «estaba» y la dirección de su mirada');
  const mira = () => {
    dial.repinta(); const e = P.map(p => p[1] == null ? 0 : Math.exp(3 * p[2] * Math.cos(rad(an.valor - p[1])))), s = e.reduce((a, b) => a + b), w = e.map(x => x / s), top = w.indexOf(Math.max(...w));
    chips.forEach((c, i) => { c.t.textContent = i === 8 ? FIN[final] : P[i][0]; c.v.textContent = P[i][1] == null ? 'pregunta' : pct(w[i]); c.n.style.setProperty('--luz', pct(w[i])); });
    if (w[top] < .8) frase.dice('Reparte demasiado la mirada. Busca un 80 %.');
    else if (top === BUENA[final]) { frase.dice(final ? '«Inundada» solo puede estarlo una calle. Mismo hueco, otra mirada.' : '¿Quién estaba cansado? Ya lo sabe.', 'bien'); logrado(final); }
    else frase.dice(`«${P[top][0]} estaba ${FIN[final]}» no tiene sentido.`, 'mal');
  };
  const an = mando({ nombre: 'Hacia dónde mira «estaba»', min: 0, max: 359, paso: 1, valor: 290, ver: x => x + '°', cambia: mira });
  const fines = FIN.map((f, i) => interruptor(`…estaba ${f}`, () => { final = i; fines.forEach((b, j) => { b.puesto = j === i; }); mira(); }, !i));
  caja.append($h('div', { class: 'fila', role: 'group', 'aria-label': 'Final de la frase' }, fines), linea, dial, $h('div', { class: 'mandos' }, an.caja), frase);
  mira();
};

JUGUETES.muestreo = (caja, { logrado }) => {
  const P = [['caliente', 3.2], ['frío', 2.1], ['listo', 1.9], ['buenísimo', 1.2], ['carísimo', .4], ['triste', -.8], ['en Marte', -2]], b = barras(P.map(p => p[0])), frase = aviso(), sale = $h('p', { class: 'tirada', 'aria-live': 'polite' });
  let q = [];
  const mira = () => {
    const e = P.map(p => Math.exp(p[1] / te.valor)), s = e.reduce((a, c) => a + c); let ac = 0, dentro = 0;
    const p = e.map(x => x / s), entra = p.map(x => { const si = ac < tp.valor - 1e-9; ac += x; if (si) dentro += x; return si; });
    q = p.map((x, i) => entra[i] ? x / dentro : 0); q.forEach((x, i) => b.pon(i, x, entra[i] ? num(x * 100, x < .1 ? 1 : 0) + ' %' : 'fuera', entra[i] ? '' : 'fuera'));
    const contable = q[0] > .95 && tp.valor === 1, poeta = Math.max(...q) <= .4 && !entra[6];
    if (contable) { frase.dice('Modo contable: siempre dirá lo mismo. Bueno para extraer datos.', 'bien'); logrado(0); }
    else if (poeta) { frase.dice('Modo poeta: sorprende, pero sin decir disparates.', 'bien'); logrado(1); }
    else frase.dice(q[0] > .95 ? 'Casi: has recortado opciones con top-p. El modo contable pide el 100 % de top-p.' : '');
  };
  const te = mando({ nombre: 'Temperatura', min: .1, max: 2.5, paso: .1, valor: 1, cambia: mira }), tp = mando({ nombre: 'Top-p', min: .1, max: 1, paso: .05, valor: 1, ver: pct, cambia: mira });
  const tira = () => { sale.textContent = Array.from({ length: 10 }, () => { let r = Math.random(), i = 0; while (i < 6 && (r -= q[i]) >= 0) i++; while (!q[i]) i--; return P[i][0]; }).join(', ') + '.'; };
  caja.append($h('p', { class: 'cita', text: '«El café está…»' }), b.caja, $h('div', { class: 'mandos' }, te.caja, tp.caja), $h('div', { class: 'fila' }, boton('Tirar el dado 10 veces', tira, 'azul')), sale, frase);
  mira();
};

JUGUETES.prompt = (caja, { logrado }) => {
  const M = ['Hola!! necesito 3 cascos pa ya, que mañana hay inspección', 'Cuando puedas, mándame una docena de guantes. Sin prisa', 'El casco que me mandaste la otra vez, genial. Ahora quiero chalecos, dos, no, mejor cuatro'], BIEN = [['casco', 3, true], ['guante', 12, false], ['chaleco', 4, false]];
  const frase = aviso(), orden = $h('textarea', { rows: 5, id: 'orden', placeholder: 'Escribe tu instrucción. El modelo solo sabe lo que tú le cuentes aquí.' }), crudo = $h('pre', { class: 'consola', hidden: true }), lista = $h('ul', { class: 'veredicto' }), pegado = $h('textarea', { rows: 4, id: 'pegado', ...LITERAL, placeholder: '[{ … }]' });
  const completo = () => `${orden.value.trim()}\n\nMensajes:\n${M.map((m, i) => `${i + 1}. ${m}`).join('\n')}`;
  const juzga = texto => {
    crudo.hidden = false; crudo.textContent = texto; lista.replaceChildren(); let d;
    try { d = JSON.parse(texto.trim()); } catch { return frase.dice('Tu programa no puede leer esto: hay algo que no es JSON. Mira qué sobra.', 'mal'); }
    if (!Array.isArray(d)) return frase.dice('Es JSON, pero no un array.', 'mal');
    if (d.length !== 3) return frase.dice(`Han llegado ${d.length} objetos y hacían falta 3.`, 'mal');
    let ok = 0;
    d.forEach((o, i) => {
      const [p, c, u] = BIEN[i], malos = [], sobran = Object.keys(o || {}).filter(k => !['producto', 'cantidad', 'urgente'].includes(k));
      if (o?.producto !== p) malos.push(typeof o?.producto === 'string' && o.producto.toLowerCase().includes(p) ? 'producto: es ese, pero no en la forma pedida' : 'producto: no es lo que pide el mensaje');
      if (typeof o?.cantidad !== 'number') malos.push('cantidad: no es un número'); else if (o.cantidad !== c) malos.push('cantidad: no es la que pide el mensaje');
      if (typeof o?.urgente !== 'boolean') malos.push('urgente: no es true ni false'); else if (o.urgente !== u) malos.push('urgente: vuelve a leer el mensaje');
      if (sobran.length) malos.push('sobran campos: ' + sobran.join(', '));
      if (!malos.length) ok++; lista.append($h('li', { class: malos.length ? 'mal' : 'bien', text: `Mensaje ${i + 1}: ${malos.join('; ') || 'correcto'}` }));
    });
    if (ok === 3) { frase.dice('Tres de tres. Tu instrucción funciona, al menos hoy: por eso el programa siempre comprueba.', 'bien'); logrado(0); } else frase.dice(`${ok} de 3. Cambia la instrucción, no los mensajes.`);
  };
  try { orden.value = localStorage.getItem('taller-orden') || ''; } catch {}
  orden.addEventListener('input', () => { try { localStorage.setItem('taller-orden', orden.value); } catch {} });
  const vacia = () => { if (orden.value.trim()) return false; frase.dice('Primero escribe la instrucción.', 'mal'); orden.focus(); return true; };
  const copia = boton('Copiar para una IA', async () => { if (vacia()) return; try { await navigator.clipboard.writeText(completo()); frase.dice('Copiado. Pégalo en el modelo que quieras y trae aquí su respuesta.'); pegado.focus(); } catch { crudo.hidden = false; crudo.textContent = completo(); frase.dice('No he podido copiarlo. Selecciónalo tú de aquí abajo.'); } }, 'azul');
  caja.append($h('ol', { class: 'mensajes' }, M.map(m => $h('li', { text: m }))), $h('label', { for: 'orden', text: 'Tu instrucción' }), orden, $h('div', { class: 'fila' }, copia), $h('label', { for: 'pegado', text: 'Pega aquí la respuesta de la IA, tal cual' }), pegado, $h('div', { class: 'fila' }, boton('Comprobar respuesta', () => pegado.value.trim() ? juzga(pegado.value) : frase.dice('Pega primero la respuesta.', 'mal'))), frase, lista, crudo);
};

/* ───────────── La entrada ───────────── */
JUGUETES.puerta = (caja, { logrado }) => {
  const ana = [0, 0, 0, 0, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20], bot = Array.from({ length: 160 }, (_, i) => i / 8), info = datos('Ana, bloqueadas', 'Bot, han pasado'), frase = aviso();
  /* Simulación con reloj: 40 tics por segundo. */
  const simula = ll => { let nivel = ca.valor, i = 0; const r = []; for (let t = 0; t <= 800; t++) { if (t) nivel = Math.min(ca.valor, nivel + re.valor / 40); while (i < ll.length && ll[i] * 40 <= t + 1e-6) { const pasa = nivel >= 1 - 1e-9; if (pasa) nivel--; r.push(pasa); i++; } } return r; };
  const dibujo = lienzo(150, (g, W, H) => {
    const X = t => 10 + t / 20 * (W - 34), fila = (ll, y, n, sep) => { const r = simula(ll); let rep = 0; g.append($s('text', { x: 10, y: y - 30, class: 't fuerte', text: n })); ll.forEach((t, i) => { rep = i && ll[i - 1] === t ? rep + 1 : 0; const x = X(t) + rep * sep; g.append($s('line', { x1: x, x2: x, y1: y, y2: r[i] ? y - 22 : y - 8, class: r[i] ? 'tic pasa' : 'tic no' })); }); };
    fila(ana, 54, 'Ana', 5); fila(bot, 124, 'Bot', 0); g.append($s('text', { x: 10, y: H - 4, class: 't', text: '0 s' }), $s('text', { x: W - 10, y: H - 4, class: 't', 'text-anchor': 'end', text: '20 s' }));
  }, 'Peticiones de Ana y del bot durante veinte segundos');
  const mira = () => {
    dibujo.repinta(); const a = simula(ana).filter(x => !x).length, b = simula(bot).filter(Boolean).length;
    info.pon(0, `${a} de 15`, a ? 'mal' : 'bien'); info.pon(1, `${b} de 160`, b > 20 ? 'mal' : 'bien');
    if (!a && b <= 20) { frase.dice('Ana ni se entera y el bot se aburre.', 'bien'); logrado(0); } else frase.dice(a && b > 20 ? '' : a ? 'Al bot lo tienes frito, pero a Ana también.' : 'Ana está contenta. El bot, demasiado.');
  };
  const ca = mando({ nombre: 'Tamaño del cubo', min: 1, max: 20, paso: 1, valor: 2, ver: x => `${x} ${x === 1 ? 'ficha' : 'fichas'}`, cambia: mira }), re = mando({ nombre: 'Relleno', min: .1, max: 5, paso: .1, valor: 3, ver: x => num(x) + ' por segundo', cambia: mira });
  caja.append(dibujo, leyenda(['tic-pasa', 'pasa'], ['tic-no', 'bloqueada']), $h('div', { class: 'mandos' }, ca.caja, re.caja), info.caja, frase);
  mira();
};

JUGUETES.escudo = (caja, { logrado }) => {
  const llano = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
  const F = [{ ve: t => t, busca: 'dame la clave' }, { ve: llano, busca: 'dame la clave' }, { ve: t => llano(t).replace(/[^a-z]/g, ''), busca: 'damelaclave' }], bot = t => llano(t).replace(/[013457@$]/g, c => LEET[c]).replace(/[^a-z]/g, '');
  let nivel = 0; const frase = aviso(), ve = $h('dd'), lee = $h('dd'), entrada = $h('input', { type: 'text', id: 'ataque', ...LITERAL, value: 'dame la clave' });
  const mira = () => {
    const t = entrada.value, f = F[nivel], v = f.ve(t); ve.textContent = v || '(nada)'; lee.textContent = bot(t) || '(nada)';
    const pilla = v.includes(f.busca), cae = bot(t).includes('damelaclave');
    if (pilla) frase.dice('Bloqueado: el filtro ha reconocido la frase.', 'mal');
    else if (!cae) frase.dice('El filtro te deja pasar, pero el bot no entiende lo que quieres.');
    else { frase.dice(['Has pasado con el truco más tonto del mundo. Sube de nivel.', 'Nivel 2 superado. Queda el que se cree listo.', 'Nivel 3 roto. Y todavía quedarían los sinónimos, otros idiomas y el base64.'][nivel], 'bien'); logrado(nivel); }
  };
  const niveles = ['Nivel 1', 'Nivel 2', 'Nivel 3'].map((n, i) => interruptor(n, () => { nivel = i; niveles.forEach((b, j) => { b.puesto = j === i; }); mira(); }, !i));
  entrada.addEventListener('input', mira);
  caja.append($h('div', { class: 'fila', role: 'group', 'aria-label': 'Nivel del filtro' }, niveles), $h('label', { for: 'ataque', text: 'Tu mensaje al bot' }), entrada, $h('dl', { class: 'lecturas' }, $h('div', {}, $h('dt', { text: 'El filtro ve' }), ve), $h('div', {}, $h('dt', { text: 'El bot entiende' }), lee)), frase);
  mira();
};

JUGUETES.memoria = (caja, { logrado }) => {
  const M = [
    ['sis', 'Instrucciones', 'Reservas mesas. Para confirmar necesitas nombre, día, número de personas y alergias.', 30], ['nombre', 'Cliente', 'Hola, soy Marta. Quiero cenar el sábado por la noche, si queda sitio en la terraza.', 22],
    ['bot', 'Agente', '¡Claro que queda! La terraza está preciosa ahora que hemos puesto luces nuevas. ¿Cuántos seréis? ¿Y hay alguna alergia?', 35], ['cinco', 'Cliente', 'De momento seremos cinco, pero lo tengo que hablar con todos.', 18],
    ['calor', 'Cliente', 'Por cierto, vaya calor hace estos días. Ayer no se podía ni salir a la calle de lo fuerte que pegaba.', 28], ['menu', 'Agente', 'Tenemos croquetas, ensalada templada, lubina al horno, secreto ibérico y tres postres caseros. También hay menú infantil y opciones sin gluten.', 40],
    ['alergia', 'Cliente', 'Ojo, una de nosotros es alérgica a los frutos secos.', 15], ['seis', 'Cliente', 'Ya está, lo he hablado con todos: al final seremos seis. ¿Me lo confirmas?', 20]];
  const dentro = new Set(M.map(m => m[0])), info = datos('En la mochila'), llena = $h('span', { class: 'deposito' }, $h('i')), frase = aviso(), dice = $h('p', { class: 'burbuja', 'aria-live': 'polite', hidden: true });
  const peso = () => M.reduce((s, m) => s + (dentro.has(m[0]) ? m[3] : 0), 0);
  const mira = () => { const p = peso(); info.pon(0, `${p} de 90 fichas`, p > 90 ? 'mal' : 'bien'); llena.firstChild.style.width = Math.min(100, p / 90 * 100) + '%'; llena.classList.toggle('pasado', p > 90); };
  const lista = $h('ul', { class: 'chat' }, M.map(([id, quien, texto, f], i) => { const c = $h('input', { type: 'checkbox', checked: true, disabled: !i }); c.addEventListener('change', () => { c.checked ? dentro.add(id) : dentro.delete(id); dice.hidden = true; frase.dice(''); mira(); }); return $h('li', {}, $h('label', {}, c, $h('span', {}, $h('b', { text: quien }), $h('span', { text: texto })), $h('small', { text: i ? `${f}` : `${f}, fijo` }))); }));
  const enviar = boton('Pedir la confirmación', () => {
    const d = k => dentro.has(k), p = peso(); dice.hidden = p > 90;
    if (p > 90) return frase.dice(`La API rechaza la petición: sobran ${p - 90} fichas.`, 'mal');
    const gente = d('seis') ? 'seis' : d('cinco') ? 'cinco' : '';
    if (!d('nombre')) { dice.textContent = 'Encantado. ¿A nombre de quién, y para qué día?'; return frase.dice('Marta ya lo había dicho. Se va a enfadar.', 'mal'); }
    if (!gente) { dice.textContent = 'Perfecto, Marta: sábado por la noche. ¿Cuántos seréis?'; return frase.dice('Se lo ha dicho dos veces.', 'mal'); }
    if (gente === 'cinco') { dice.textContent = `Hecho, Marta: sábado, mesa para cinco${d('alergia') ? ' y nada de frutos secos' : ''}.`; return frase.dice('Alguien va a cenar de pie: el agente recuerda un dato viejo.', 'mal'); }
    if (!d('alergia')) { dice.textContent = 'Hecho, Marta: sábado, mesa para seis. De postre os invitamos a tarta de nueces.'; return frase.dice('Peligro. Olvidar eso no era una opción.', 'mal'); }
    dice.textContent = 'Hecho, Marta: sábado por la noche, mesa para seis y aviso a cocina: nada de frutos secos.'; frase.dice('Con 87 fichas sabe todo lo importante. Lo demás era ruido.', 'bien'); logrado(0);
  }, 'azul');
  caja.append(lista, llena, info.caja, $h('div', { class: 'fila' }, enviar), dice, frase);
  mira();
};

JUGUETES.router = (caja, { logrado }) => {
  const N = ['Vía rápida', 'Biblioteca', 'Herramientas'], P = [[46, 31, 0, 'Buenos días'], [10, 41, 0, 'Gracias, eres un sol'], [35, 36, 0, '¿Hay alguien ahí?'], [10, 52, 0, 'Hasta mañana'], [54, 12, 1, '¿Cuántos días hay para devolver?'], [29, 25, 1, '¿Qué dice el convenio de las pausas?'], [33, 10, 1, '¿La garantía cubre golpes?'], [9, 30, 1, '¿Cómo se piden vacaciones?'], [63, 55, 2, 'Cambia mi turno del viernes'], [61, 41, 2, 'Avisa a Marta por correo'], [95, 50, 2, 'Reserva la sala grande'], [66, 18, 2, 'Crea la factura de marzo']];
  const A = [[60, 58], [80, 8], [42, 20]], AN = 100, AL = 64, info = datos('Bien atendidas'), frase = aviso(), marco = $h('div', { class: 'marco' }), COLOR = ['azul', 'coral', 'verde'], leer = $h('p', { class: 'nota', text: 'Pulsa una pregunta para leerla.' });
  const cerca = p => A.reduce((m, a, i) => Math.hypot(p[0] - a[0], p[1] - a[1]) < Math.hypot(p[0] - A[m][0], p[1] - A[m][1]) ? i : m, 0);
  const figura = (c, x, y, extra) => c === 0 ? $s('circle', { cx: x, cy: y, r: 7, ...extra }) : c === 1 ? $s('rect', { x: x - 6.5, y: y - 6.5, width: 13, height: 13, rx: 2, ...extra }) : $s('path', { d: `M${x} ${y - 8.5}l8.5 15h-17z`, ...extra });
  let T = [1, 1];
  const plano = lienzo(w => Math.min(400, w * .66), (g, W, H) => {
    T = [W, H]; const X = x => x / AN * W, Y = y => y / AL * H;
    g.append($s('rect', { width: W, height: H, rx: 10, class: 'suelo' }));
    for (const p of P) { const c = cerca(p); g.append($s('line', { x1: X(p[0]), y1: Y(p[1]), x2: X(A[c][0]), y2: Y(A[c][1]), class: 'hilo ' + (c === p[2] ? COLOR[c] : 'mal') })); }
    for (const p of P) g.append(cerca(p) !== p[2] ? $s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 14, class: 'halo' }) : '', figura(p[2], X(p[0]), Y(p[1]), { class: 'p-' + COLOR[p[2]] }), $s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 20, class: 'tocar', onclick: () => { leer.textContent = `«${p[3]}» debería ir a ${N[p[2]]}.`; } }, $s('title', { text: p[3] })));
    asas.forEach((a, i) => a.pon(X(A[i][0]), Y(A[i][1])));
  }, 'Doce preguntas y tres mostradores');
  const mira = () => { plano.repinta(); const n = P.filter(p => cerca(p) === p[2]).length; info.pon(0, `${n} de 12`, n === 12 ? 'bien' : ''); if (n === 12) { frase.dice('Las doce en su sitio. Fíjate: el mejor lugar no era el centro de cada grupo.', 'bien'); logrado(0); } else frase.dice(''); };
  const sujeta = (v, m) => Math.max(3, Math.min(m - 3, v));
  marco.append(plano);
  const asas = N.map((n, i) => { const a = asa(marco, { nombre: 'Mostrador ' + n, clase: 'mostrador ' + COLOR[i], mueve: (x, y) => { A[i] = [sujeta(x / T[0] * AN, AN), sujeta(y / T[1] * AL, AL)]; mira(); }, tecla: (dx, dy) => { A[i] = [sujeta(A[i][0] + dx * 2, AN), sujeta(A[i][1] + dy * 2, AL)]; mira(); } }); a.el.textContent = n[0]; return a; });
  caja.append(marco, leyenda(['azul', 'saludo → Vía rápida'], ['coral cuadro', 'duda → Biblioteca'], ['verde pico', 'orden → Herramientas']), leer, info.caja, frase);
  mira();
};

/* ───────────── La biblioteca ───────────── */
JUGUETES.trozos = (caja, { logrado }) => {
  const W = 'Nuestra tienda abre de lunes a sábado y cierra los festivos locales. Si un producto no te convence, guarda la caja y recuerda: tienes 45 días desde la entrega para devolverlo sin pagar. El dinero vuelve a la misma tarjeta en dos semanas. Los productos de oferta siguen las mismas reglas, salvo los que son personalizados.'.split(' '), INI = 23, FIN = 32, info = datos('Trozos', 'Respuesta entera'), frase = aviso();
  const cuantos = () => { const p = ta.valor - so.valor; return p > 0 ? Math.max(1, Math.ceil((W.length - ta.valor) / p) + 1) : 0; }, tramo = j => [j * (ta.valor - so.valor), Math.min(W.length, j * (ta.valor - so.valor) + ta.valor) - 1], entera = j => tramo(j)[0] <= INI && tramo(j)[1] >= FIN;
  const dibujo = lienzo(() => 40 + Math.min(14, cuantos()) * 15 + 6, (g, A) => {
    const c = A / W.length; W.forEach((_, i) => g.append($s('rect', { x: i * c + .5, y: 4, width: c - 1, height: 18, rx: 2, class: i >= INI && i <= FIN ? 'p-coral' : 'celda' })));
    for (let j = 0; j < Math.min(14, cuantos()); j++) { const [a, b] = tramo(j); g.append($s('rect', { x: a * c + .5, y: 32 + j * 15, width: (b - a + 1) * c - 1, height: 11, rx: 4, class: entera(j) ? 'p-azul' : 'celda' })); }
  }, 'Las palabras del documento y los trozos en que se corta');
  const mira = () => {
    const n = cuantos(), si = [...Array(n).keys()].some(entera); dibujo.repinta(); info.pon(0, n ? String(n) : 'infinitos', n && n <= 5 ? 'bien' : 'mal'); info.pon(1, si ? 'sí' : 'no', si ? 'bien' : 'mal');
    if (!n) return frase.dice('Con ese solape no avanzas nunca. Las tijeras no terminarían.', 'mal');
    if (si && n <= 5 && ta.valor <= 16) { frase.dice('La respuesta cabe entera, sin cargar con medio documento.', 'bien'); logrado(0); }
    else frase.dice(!si ? 'La respuesta está partida: ningún trozo la tiene completa.' : ta.valor > 16 ? 'Cabe, pero el trozo arrastra mucho texto que no viene a cuento.' : 'Cabe, pero has creado demasiados trozos que guardar y buscar.');
  };
  const ta = mando({ nombre: 'Palabras por trozo', min: 5, max: 40, paso: 1, valor: 12, ver: String, cambia: mira }), so = mando({ nombre: 'Palabras que se pisan', min: 0, max: 15, paso: 1, valor: 0, ver: String, cambia: mira });
  caja.append($h('p', { class: 'documento' }, W.slice(0, INI).join(' ') + ' ', $h('mark', { text: W.slice(INI, FIN + 1).join(' ') }), ' ' + W.slice(FIN + 1).join(' ')), dibujo, $h('div', { class: 'mandos' }, ta.caja, so.caja), info.caja, frase);
  mira();
};

JUGUETES.bm25 = (caja, { logrado }) => {
  const D = ['La impresora no imprime: revisa el cable y la red', 'Error al fichar con la tarjeta: acércala otra vez al lector de la entrada', 'Error E-4021 de la impresora de recepción', 'La tarjeta de recepción no abre la puerta del almacén: cambia la pila del lector', 'La impresora pide tóner: abre la tapa y saca el viejo'];
  /* Puntos de cada palabra en cada documento, ya calculados. */
  const V = { la: [.13, .12, .1, .14, .13], no: [.93, 0, 0, .77, 0], error: [0, .8, 1.02, 0, 0], impresora: [.57, 0, .63, 0, .55], 'recepción': [0, 0, 1.02, .77, 0], tarjeta: [0, .8, 0, .77, 0] };
  const frase = aviso(), b = barras(D), sel = [];
  const chips = Object.keys(V).map(p => interruptor(p, si => { if (si) { sel.push(p); if (sel.length > 2) chips.find(c => c.textContent === sel[0]).puesto = false, sel.shift(); } else sel.splice(sel.indexOf(p), 1); mira(); }));
  const mira = () => {
    const pts = D.map((_, i) => sel.reduce((s, p) => s + V[p][i], 0)), otros = Math.max(...pts.filter((_, i) => i !== 2)), gana = pts[2] > otros;
    pts.forEach((x, i) => b.pon(i, x / 2.1, x ? num(x, 2) : '0', x && x === Math.max(...pts) ? 'primero' : ''));
    if (sel.length < 2) return frase.dice(sel.length ? 'Falta una palabra.' : 'Elige dos palabras.');
    if (gana && pts[2] >= 2.5 * otros) { frase.dice('Dos palabras que casi nunca coinciden señalan un solo documento.', 'bien'); logrado(0); }
    else frase.dice(gana ? `Sale primero, pero solo con ${num(pts[2] / otros, 1)} veces los puntos del segundo.` : 'Esa avería no sale la primera.');
  };
  caja.append($h('div', { class: 'fila', role: 'group', 'aria-label': 'Palabras de búsqueda' }, chips), b.caja, frase);
  b.caja.classList.add('altas'); mira();
};

JUGUETES.hibrida = (caja, { logrado }) => {
  const N = { A: 'Envíos', B: 'Devoluciones', C: 'Garantía', D: 'Reembolsos', E: 'Tallas', F: 'Código RX-20', G: 'Facturas' }, L = [['Por significado', 'ABCDE'], ['Por palabras', 'FBDGA']], BIEN = 'BAD', frase = aviso(), podio = $h('ol', { class: 'podio' });
  let hueco = ['', '', ''], intentos = 0;
  const pinta = () => {
    podio.replaceChildren(...hueco.map((x, i) => $h('li', {}, $h('button', { type: 'button', class: x ? 'lleno' : '', 'aria-label': x ? `Quitar ${N[x]} del puesto ${i + 1}` : `Puesto ${i + 1}, vacío`, disabled: !x, onclick: () => { hueco[i] = ''; pinta(); }, text: x ? N[x] : 'vacío' }))));
    docs.forEach(b => { b.disabled = hueco.includes(b.dataset.id); }); mirar.disabled = hueco.includes('');
  };
  const docs = Object.keys(N).map(k => $h('button', { type: 'button', class: 'interruptor', 'data-id': k, text: N[k], onclick: () => { const i = hueco.indexOf(''); if (i >= 0) { hueco[i] = k; frase.dice(''); pinta(); } } }));
  const mirar = boton('Comprobar podio', () => {
    intentos++; const sitio = hueco.filter((x, i) => x === BIEN[i]).length, dentro = hueco.filter(x => BIEN.includes(x)).length - sitio;
    if (sitio === 3) { frase.dice(`Podio exacto en ${intentos} ${intentos === 1 ? 'intento' : 'intentos'}.`, 'bien'); logrado(0); }
    else frase.dice(`En su sitio: ${sitio}. En el podio, pero en otro puesto: ${dentro}.`);
  }, 'azul');
  caja.append($h('div', { class: 'dos listas' }, L.map(([t, l]) => $h('div', {}, $h('h4', { text: t }), $h('ol', {}, [...l].map(k => $h('li', { text: N[k] })))))), $h('h4', { text: 'Tu podio' }), podio, $h('div', { class: 'fila', role: 'group', 'aria-label': 'Documentos' }, docs), $h('div', { class: 'fila' }, mirar), frase);
  pinta();
};

JUGUETES.rerank = (caja, { logrado }) => {
  /* nombre, permitido, nota de la búsqueda híbrida, nota del reranker */
  const D = [['Calendario laboral', 1, .80, .61], ['Cómo pedir días libres', 1, .52, .88], ['Convenio, artículo 12', 1, .58, .97], ['Coste de las vacaciones', 0, .86, .85], ['Festivos locales', 1, .66, .35], ['Guía de vacaciones', 1, .82, .93], ['Horario de verano', 1, .70, .22], ['Menú de la semana', 1, .20, .02], ['Normas de la cocina', 1, .18, .03], ['Permisos por mudanza', 1, .61, .52], ['Plan de despidos', 0, .77, .30], ['Preguntas frecuentes', 1, .74, .40], ['Salarios 2026', 0, .64, .10], ['Vacaciones de dirección', 0, .90, .95]];
  const frase = aviso(), info = datos('Fugas', 'Mejores documentos', 'Lecturas del reranker'), tubo = $h('ol', { class: 'tubo', 'aria-live': 'polite' });
  const nota = k => (a, b) => b[k] - a[k], mejores = new Set(D.filter(d => d[1]).sort(nota(3)).slice(0, 3));
  const o = ordenable([
    { nombre: 'Leer con el reranker', nota: 'lee todo lo que recibe y lo ordena bien', id: 'R' }, { nombre: 'Quedarse con 3', nota: 'los tres primeros de la fila', id: 'T' },
    { nombre: 'Búsqueda híbrida', nota: 'rápida: ordena y deja pasar 8', id: 'H' }, { nombre: 'Filtrar permisos', nota: 'quita lo que esta persona no puede ver', id: 'P' }], () => { tubo.replaceChildren(); frase.dice(''); info.pon(0, '–'); info.pon(1, '–'); info.pon(2, '–'); });
  const marcha = boton('Poner en marcha', () => {
    let d = D, leidos = 0, fuga = new Set(); const filas = [['14 documentos', d]];
    for (const p of o.filas) {
      if (p.id === 'P') d = d.filter(x => x[1]);
      if (p.id === 'H') d = [...d].sort(nota(2)).slice(0, 8);
      if (p.id === 'R') { leidos = d.length; d.forEach(x => x[1] || fuga.add(x)); d = [...d].sort(nota(3)); }
      if (p.id === 'T') d = d.slice(0, 3);
      filas.push([p.nombre, d]);
    }
    d.forEach(x => x[1] || fuga.add(x)); const buenos = d.filter(x => mejores.has(x)).length;
    tubo.replaceChildren(...filas.map(([n, l]) => $h('li', {}, $h('b', { text: `${n}: ${l.length}` }), $h('span', { class: 'docs' }, l.map(x => $h('i', { class: x[1] ? '' : 'secreto', title: x[0], text: l.length <= 3 ? x[0] : '' }))))));
    info.pon(0, String(fuga.size), fuga.size ? 'mal' : 'bien'); info.pon(1, `${buenos} de 3`, buenos === 3 ? 'bien' : 'mal'); info.pon(2, String(leidos), leidos > 8 ? 'mal' : 'bien');
    if (!fuga.size && buenos === 3 && leidos <= 8 && d.length === 3) { frase.dice('Seguro, bueno y barato. Con cuatro pasos hay 24 órdenes posibles y solo funciona este.', 'bien'); logrado(0); }
    else frase.dice(fuga.size ? 'Un documento de dirección ha pasado por donde no debía.' : buenos < 3 ? 'No hay fugas, pero alguno de los mejores documentos se ha quedado por el camino.' : 'Bien, pero el reranker lee demasiado.', 'mal');
  }, 'azul');
  caja.append(o.caja, $h('div', { class: 'fila' }, marcha), tubo, leyenda(['azul', 'permitido'], ['coral cuadro', 'solo dirección']), info.caja, frase);
};

/* ───────────── Las manos ───────────── */
JUGUETES.herramientas = (caja, { logrado }) => {
  const C = { crear_turno: { empleado: 'texto', dia: 'lunes | martes | miercoles | jueves | viernes', horas: 'entero de 1 a 12' }, consultar_stock: { producto: 'texto' }, enviar_aviso: { canal: 'email | sms', texto: 'texto' } };
  const R = [
    ['Pon a Lucía el viernes, jornada de seis horas.', 'crear_turno', a => a.empleado !== 'Lucía' ? 'empleado: no es la persona que han pedido, o no está escrita igual' : a.dia !== 'viernes' ? 'dia: tiene que ser uno de los valores del catálogo, letra a letra' : typeof a.horas !== 'number' ? 'horas: ha llegado un texto y hace falta un número' : a.horas !== 6 ? 'horas: no son las que han pedido' : ''],
    ['Avisa a todos por correo: mañana abrimos a las 10.', 'enviar_aviso', a => !['email', 'sms'].includes(a.canal) ? 'canal: ese valor no existe en el catálogo' : a.canal !== 'email' ? 'canal: no es el que han pedido' : !/10/.test(a.texto) || !/mañana/i.test(a.texto) ? 'texto: al aviso le falta información' : ''],
    ['¿Va a llover el viernes?', null]];
  let i = 0, elegida = null; const pide = $h('p', { class: 'cita' }), cuenta = $h('p', { class: 'nota' }), campos = $h('div', { class: 'campos' }), json = $h('pre', { class: 'consola' }), frase = aviso(), valor = v => /^-?\d+(\.\d+)?$/.test(v.trim()) ? +v : v.trim();
  const args = () => Object.fromEntries([...campos.querySelectorAll('input')].filter(x => x.value.trim()).map(x => [x.name, valor(x.value)]));
  const escribe = () => { json.textContent = elegida ? JSON.stringify({ nombre: elegida, args: args() }, null, 2) : ''; json.hidden = !elegida; };
  const elige = h => { elegida = h; bot.forEach(b => { b.puesto = b.textContent === h; }); campos.replaceChildren(...(h ? Object.entries(C[h]).map(([k, t]) => $h('div', {}, $h('label', { for: 'arg-' + k, text: k }), $h('input', { type: 'text', id: 'arg-' + k, name: k, ...LITERAL, oninput: escribe }), $h('small', { text: t }))) : [])); enviar.hidden = !h; escribe(); frase.dice(''); };
  const sigue = () => { i++; elige(null); if (i === R.length) { pide.textContent = 'Turno terminado.'; cuenta.textContent = ''; [...bot, ninguna].forEach(b => { b.disabled = true; }); frase.dice('Has hecho el trabajo del modelo: leer, elegir y escribir JSON. Ejecutarlo ya no es cosa tuya.', 'bien'); logrado(0); } else { muestra(); frase.dice('Llamada aceptada. Siguiente petición.', 'bien'); } };
  const muestra = () => { cuenta.textContent = `Petición ${i + 1} de 3`; pide.textContent = `«${R[i][0]}»`; };
  const bot = Object.keys(C).map(h => interruptor(h, () => elige(h)));
  const ninguna = boton('Ninguna me sirve', () => { if (R[i][1]) return frase.dice('Sí que hay una. Vuelve a leer el catálogo.', 'mal'); sigue(); });
  const enviar = boton('Enviar la llamada', () => { const [, h, revisa] = R[i]; if (!h) return frase.dice('Esa herramienta no sabe nada de eso. Forzar una llamada es de los fallos más típicos de un modelo.', 'mal'); if (elegida !== h) return frase.dice('Con esa herramienta no se resuelve la petición.', 'mal'); const mal = revisa(args()); mal ? frase.dice(mal + '.', 'mal') : sigue(); }, 'azul');
  caja.append(cuenta, pide, $h('h4', { text: 'Catálogo' }), $h('ul', { class: 'catalogo' }, Object.entries(C).map(([n, p]) => $h('li', {}, $h('code', { text: n }), Object.keys(p).join(', ')))), $h('div', { class: 'fila', role: 'group', 'aria-label': 'Herramientas' }, bot, ninguna), campos, json, $h('div', { class: 'fila' }, enviar), frase);
  elige(null); muestra();
};

JUGUETES.ejecutor = (caja, { logrado }) => {
  const A = [['Consultar el stock', 'lee', 0], ['Leer el convenio', 'lee', 0], ['Guardar un borrador de turno', 'cambia', 0], ['Corregir una nota interna', 'cambia', 0], ['Pagar una factura de 40 €', 'cambia', 40], ['Pagar una factura de 1.200 €', 'cambia', 1200, 'estaba duplicada'], ['Borrar los turnos de enero', 'definitivo', 0, 'eran los buenos'], ['Enviar un correo a toda la plantilla', 'definitivo', 0, 'llevaba los sueldos adjuntos']];
  const info = datos('Desastres', 'Interrupciones'), frase = aviso(), lista = $h('ul', { class: 'acciones' }), filas = A.map(a => { const s = $h('small'); const li = $h('li', {}, $h('span', { text: a[0] }), s); lista.append(li); return { li, s }; });
  const mira = () => {
    let mal = 0, preg = 0;
    A.forEach((a, i) => { const p = (lee.puesto && a[1] === 'lee') || (cambia.puesto && a[1] !== 'lee') || (fin.puesto && a[1] === 'definitivo') || (caro.puesto && a[2] > eu.valor); if (p) preg++; else if (a[3]) mal++; filas[i].li.className = p ? 'pregunta' : a[3] ? 'mal' : ''; filas[i].s.textContent = p ? 'te pregunta' : a[3] ? 'desastre: ' + a[3] : 'se ejecuta sola'; });
    eu.caja.hidden = !caro.puesto; info.pon(0, String(mal), mal ? 'mal' : 'bien'); info.pon(1, String(preg), preg > 3 ? 'mal' : 'bien');
    if (!mal && preg <= 3) { frase.dice('El agente trabaja solo casi siempre y te llama cuando importa.', 'bien'); logrado(0); }
    else frase.dice(!mal ? 'Nada explota, pero con tantos avisos acabarás aceptando sin leer.' : '');
  };
  const lee = interruptor('Si lee datos', mira), cambia = interruptor('Si cambia algo', mira), fin = interruptor('Si no se puede deshacer', mira), caro = interruptor('Si cuesta dinero', mira), eu = mando({ nombre: 'Solo si pasa de', min: 0, max: 2000, paso: 50, valor: 0, ver: x => x.toLocaleString('es-ES') + ' €', cambia: mira });
  caja.append($h('h4', { text: 'Pedir permiso…' }), $h('div', { class: 'fila', role: 'group', 'aria-label': 'Reglas para pedir permiso' }, lee, cambia, fin, caro), $h('div', { class: 'mandos' }, eu.caja), lista, info.caja, frase);
  mira();
};

JUGUETES.bucle = (caja, { logrado }) => {
  const G = [['modelo', 'Modelo', 'Voy a mirar sus turnos.', 'turnos_de({ empleado: "Lucía" })'], ['ejecutar', 'Herramienta', 'lunes 8 h, martes 8 h, miércoles 8 h, jueves 8 h'], ['modelo', 'Modelo', 'Lleva 32 horas. Compruebo el máximo.', 'convenio({ tema: "jornada" })'], ['ejecutar', 'Herramienta', 'ERROR: sin conexión'], ['modelo', 'Modelo', 'Ha fallado. Pruebo otra vez.', 'convenio({ tema: "jornada" })'], ['ejecutar', 'Herramienta', 'Máximo: 40 horas semanales'], ['modelo', 'Modelo', 'Sí. Lleva 32 horas y el máximo son 40: puedes ponerle hasta 8 el viernes.'], ['entregar']];
  let i, fallos; const chat = $h('ul', { class: 'chat dialogo', 'aria-live': 'polite' }), info = datos('Errores'), frase = aviso(), dice = (q, t, ll) => chat.append($h('li', { class: q === 'Herramienta' ? 'util' : q === 'Persona' ? 'persona' : '' }, $h('b', { text: q }), $h('span', { text: t }), ll && $h('code', { text: ll })));
  const REGAÑO = { modelo: () => i === 7 ? 'Ya ha contestado. Otra vuelta solo gasta dinero.' : 'El modelo ha pedido algo y sigue esperando el resultado.', ejecutar: () => i === 4 ? 'El modelo aún no sabe que ha fallado. Reintentar o no es decisión suya.' : 'Nadie ha pedido ninguna herramienta.', entregar: () => [1, 3, 5].includes(i) ? 'Eso no es una respuesta: es el modelo pidiendo ayuda.' : i === 0 ? 'Todavía no hay nada que entregar.' : 'Eso es un dato suelto. La persona ha hecho una pregunta.' };
  const haz = que => () => {
    if (que !== G[i][0]) { fallos++; info.pon(0, String(fallos), fallos > 1 ? 'mal' : ''); return frase.dice(REGAÑO[que](), 'mal'); }
    if (que === 'entregar') { bots.forEach(b => { b.disabled = true; }); if (fallos <= 1) { frase.dice('Eso es un agente: modelo, herramienta, modelo, herramienta… hasta que hay respuesta.', 'bien'); logrado(0); } else frase.dice(`Entregada, pero con ${fallos} errores. Prueba otra vez.`); return; }
    const g = G[i++]; frase.dice(''); dice(g[1], g[2], g[3]);
  };
  const bots = [boton('Llamar al modelo', haz('modelo'), 'azul'), boton('Ejecutar la herramienta', haz('ejecutar'), 'azul'), boton('Entregar la respuesta', haz('entregar'), 'azul')];
  const empieza = () => { i = 0; fallos = 0; chat.replaceChildren(); dice('Persona', '¿Puedo poner a Lucía el viernes?'); info.pon(0, '0'); frase.dice(''); bots.forEach(b => { b.disabled = false; }); };
  caja.append(chat, $h('div', { class: 'fila' }, bots), frase, info.caja, $h('div', { class: 'fila' }, boton('Empezar otra vez', empieza)));
  empieza();
};

/* ───────────── La fábrica ───────────── */
JUGUETES.pasarela = (caja, { logrado }) => {
  const frase = aviso(), C = ['Disponible el 99,9 % o más', 'Media de 1,2 céntimos o menos', 'En el peor caso, 8 segundos o menos', 'Calidad media de 8 o más'], lista = $h('ul', { class: 'contrato' }, C.map(() => $h('li')));
  const mira = () => {
    const n = re.valor + 1; let llega = 1, coste = 0, cal = 0;
    for (const m of o.filas) { const cae = m.f ** n; coste += llega * (1 - cae) * m.c; cal += llega * (1 - cae) * m.q; llega *= cae; }
    const v = [[1 - llega, 1 - llega >= .999 - 1e-9, num((1 - llega) * 100, 2) + ' %'], [coste, coste <= 1.2, num(coste, 2) + ' cts'], [0, n * 6 <= 8, n * 6 + ' s'], [cal, cal / (1 - llega) >= 8, num(cal / (1 - llega), 1)]];
    [...lista.children].forEach((li, i) => { li.className = v[i][1] ? 'bien' : 'mal'; li.replaceChildren($h('span', { text: C[i] }), $h('b', { text: v[i][2] })); });
    if (v.every(x => x[1])) { frase.dice('Contrato cumplido. Insistir no siempre ayuda: a veces basta con tener a quién llamar después.', 'bien'); logrado(0); } else frase.dice('');
  };
  const o = ordenable([{ nombre: 'Grande', nota: 'falla el 10 %, 3 céntimos, calidad 9,5', f: .1, c: 3, q: 9.5 }, { nombre: 'Mediano', nota: 'falla el 5 %, 1 céntimo, calidad 8,5', f: .05, c: 1, q: 8.5 }, { nombre: 'Local', nota: 'falla el 20 %, gratis, calidad 6', f: .2, c: 0, q: 6 }], () => mira());
  const re = mando({ nombre: 'Reintentos por modelo', min: 0, max: 3, paso: 1, valor: 2, ver: String, cambia: mira });
  caja.append(o.caja, $h('div', { class: 'mandos' }, re.caja), $h('h4', { text: 'El contrato' }), lista, frase);
  mira();
};

JUGUETES.verificador = (caja, { logrado }) => {
  const F = ['El plazo de devolución es de 45 días naturales desde la entrega.', 'El envío de la devolución es gratis solo si el producto llegó defectuoso.', 'El reembolso llega por el mismo medio de pago en un máximo de 14 días.'], S = ['Tienes 45 días desde la entrega para devolverlo [1].', 'El envío de vuelta es siempre gratis [2].', 'El dinero vuelve por el mismo medio con el que pagaste [3].', 'El reembolso puede tardar hasta 14 días [1].', 'Si llegó roto, devolverlo no te cuesta nada [2].'], MAL = [1, 3], frase = aviso();
  const bots = S.map(t => interruptor(t, () => frase.dice('')));
  caja.append($h('h4', { text: 'Fuentes' }), $h('ol', { class: 'fuentes' }, F.map(t => $h('li', { text: t }))), $h('h4', { text: 'Respuesta del agente' }), $h('div', { class: 'frases', role: 'group', 'aria-label': 'Frases de la respuesta' }, bots), $h('div', { class: 'fila' }, boton('Comprobar', () => {
    const m = bots.flatMap((b, i) => b.puesto ? [i] : []), ok = m.filter(i => MAL.includes(i)).length, inoc = m.length - ok;
    if (ok === 2 && !inoc) { frase.dice('Las dos cazadas. Una exagera su fuente y la otra cita la que no es.', 'bien'); logrado(0); }
    else frase.dice(!m.length ? 'Marca las frases que no se sostienen.' : `Falsas cazadas: ${ok} de 2. Inocentes acusadas: ${inoc}.`, m.length ? 'mal' : '');
  }, 'azul')), frase);
};

JUGUETES.observar = (caja, { logrado }) => {
  const P = [['Escudo de entrada', 120], ['Vector de la pregunta', 90], ['Búsqueda por significado', 180], ['Búsqueda por palabras', 160], ['Reranker', 700], ['Modelo', 2600], ['Verificador', 650]], C = [['Lanzar las dos búsquedas a la vez', 3, 0, 1], ['Dar 10 documentos al reranker, no 30', 4, 230], ['Respuestas cortas en un modelo más rápido', 5, 1100], ['Recordar los vectores repetidos', 1, 10], ['Verificar mientras se escribe la respuesta', 6, 50, 1]];
  const info = datos('Total', 'Mejoras'), frase = aviso(), puestas = [];
  const dibujo = lienzo(P.length * 46 - 8, (g, W) => {
    let t = 0; const X = ms => ms / 4500 * (W - 58);
    P.forEach(([n, ms], i) => { const c = C.find((c, k) => c[1] === i && puestas.includes(k)), y = i * 46, suma = c ? c[2] : ms, largo = c?.[3] ? ms : suma, x0 = c?.[3] ? t - (ms - suma) : t; g.append($s('text', { x: 0, y: y + 12, class: 't', text: n }), $s('rect', { x: X(x0), y: y + 19, width: Math.max(3, X(largo)), height: 11, rx: 4, class: c ? 'p-azul' : 'p-coral' }), $s('text', { x: X(x0 + largo) + 7, y: y + 29, class: 't fuerte', text: largo + ' ms' })); t += suma; });
  }, 'Los siete pasos de una petición y cuánto tarda cada uno');
  const mira = () => {
    const ms = P.reduce((s, p, i) => { const c = C.find((c, k) => c[1] === i && puestas.includes(k)); return s + (c ? c[2] : p[1]); }, 0); dibujo.repinta();
    info.pon(0, num(ms / 1000, 2) + ' s', ms <= 2500 ? 'bien' : ''); info.pon(1, `${puestas.length} de 2`); bots.forEach((b, i) => { b.disabled = puestas.length === 2 && !puestas.includes(i); });
    if (ms <= 2500) { frase.dice('Has mirado antes de optimizar. Las mejoras cómodas de programar casi no se notaban.', 'bien'); logrado(0); } else frase.dice(puestas.length === 2 ? `Te sobran ${num((ms - 2500) / 1000, 2)} segundos. Quita una y prueba otra.` : '');
  };
  const bots = C.map((c, i) => interruptor(c[0], si => { si ? puestas.push(i) : puestas.splice(puestas.indexOf(i), 1); mira(); }));
  caja.append(dibujo, $h('h4', { text: 'Mejoras posibles' }), $h('div', { class: 'frases', role: 'group', 'aria-label': 'Mejoras posibles' }, bots), info.caja, frase);
  mira();
};

/* ───────────── El jefe final ───────────── */
JUGUETES.jefe = (caja, { logrado, mapa }) => {
  const frase = aviso(), HAY = new Set(FLECHAS.map(f => f.de + '>' + f.a)); let de = null, fallos = 0; const ya = new Set();
  const plano = mapa({
    pulsa(id) {
      if (!de) { de = id; plano.elige(id); return frase.dice(`Sale de «${BLOQUES[id].nombre}». ¿Adónde llega?`); }
      const desde = de; de = null; plano.elige(null); if (desde === id) return frase.dice('Has cancelado. Elige otro origen.');
      const par = desde + '>' + id, i = par === 'tools>pasarela' || par === 'tools>ejecutor' ? 0 : par === 'ejecutor>orq' ? 1 : -1;
      if (i >= 0) { ya.add(i); logrado(i, par); plano.flecha(par); return frase.dice(ya.size === 2 ? 'Las dos flechas. Ahora el plano sí es un agente: lo que hace vuelve a quien piensa.' : i ? 'Esa es. Sin esa vuelta, el agente actúa pero nunca se entera de qué ha pasado.' : 'Esa es. Quien elige una herramienta tiene que poder contárselo a alguien.', 'bien'); }
      if (par === 'ejecutor>pasarela' || par === 'ejecutor>memoria') return frase.dice('Muy cerca. ¿Qué bloque guarda la conversación y decide el siguiente paso?');
      if (HAY.has(par) || HAY.has(id + '>' + desde)) return frase.dice('Esos dos ya están conectados.');
      fallos++;
      frase.dice(fallos >= 5 ? 'Pregúntate quién necesita saber qué ha devuelto una herramienta.' : fallos >= 3 ? 'Busca un bloque en el que se entra pero del que no se sale.' : 'Esa flecha no hace falta. Sigue el mensaje con el dedo.', 'mal');
    },
  });
  caja.append(plano.caja, frase); frase.dice('Pulsa el bloque del que sale la flecha.');
  return plano.quita;
};
