/* Taller de agentes IA: estado, mapa, camino y misiones. */

const MIS = Object.fromEntries(MISIONES.map(m => [m.id, m]));

/* ───────────── el plano ───────────── */
const BLOQUES = {
  canales: { nombre: 'Tú preguntas', m: [] },
  puerta: { nombre: 'Gateway', m: ['puerta'] },
  escudo: { nombre: 'Escudo de entrada', m: ['escudo'] },
  memoria: { nombre: 'Memoria', m: ['memoria'] },
  orq: { nombre: 'Orquestador', m: ['bucle'] },
  router: { nombre: 'Router', m: ['router'] },
  rapida: { nombre: 'Vía rápida', m: ['router'], eco: true },
  rag: { nombre: 'Biblioteca', m: ['trozos', 'bm25', 'hibrida', 'rerank'] },
  tools: { nombre: 'Herramientas', m: ['herramientas'] },
  cerebro: { nombre: 'Cerebro', m: ['neurona', 'gradiente', 'metricas', 'tokens', 'embeddings', 'atencion', 'muestreo', 'prompt'] },
  pasarela: { nombre: 'Pasarela de modelos', m: ['pasarela'] },
  humano: { nombre: 'Humano al mando', m: ['ejecutor'], eco: true },
  ejecutor: { nombre: 'Ejecutor', m: ['ejecutor'] },
  verificador: { nombre: 'Verificador', m: ['verificador'] },
  respuesta: { nombre: 'Respuesta', m: ['jefe'] },
  obs: { nombre: 'Trazas', m: ['observar'] },
};
const RUTA = ['canales', 'puerta', 'escudo', 'orq', 'router', 'rag', 'pasarela', 'ejecutor', 'verificador', 'respuesta'];
const FLECHAS = ['canales>puerta', 'puerta>escudo', 'escudo>orq', 'orq>memoria', 'orq>router', 'router>rapida', 'router>rag', 'router>tools', 'rapida>pasarela', 'rag>pasarela', 'cerebro>pasarela', 'pasarela>ejecutor', 'humano>ejecutor', 'ejecutor>verificador', 'verificador>respuesta']
  .map(f => { const [de, a] = f.split('>'); return { de, a, doble: f === 'orq>memoria' || f === 'cerebro>pasarela' }; });

const ICONOS = {
  neurona: 'M3 5l6.5 5M3 12h6M3 19l6.500-5M15 12h6M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  gradiente: 'M3 4c1.500 9 3.500 15 7.500 15S16 9 21 7M6.500 5.500a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  metricas: 'M5 20v-6M10 20V9M20 20V6M15 3v18',
  tokens: 'M3 8h7v8H3zM14 8h7v8h-7zM10 12h4',
  embeddings: 'M4 20L20 11M4 20l5-16M20 11l-4.500.300M20 11l-2.200 4M9 4L5.700 7M9 4l1.500 4.200',
  atencion: 'M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM9.500 12a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0',
  muestreo: 'M5 5h14v14H5zM9 9h.010M15 15h.010M15 9h.010M9 15h.010M12 12h.010',
  prompt: 'M4 5h16v11h-9l-5 4v-4H4zM8.500 8.500L11 10.500l-2.500 2M13 12.500h3',
  puerta: 'M6 21V4h12v17M3 21h18M14.500 12.500h.010',
  escudo: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  memoria: 'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4',
  router: 'M12 21v-7M12 14L5 7M12 14l7-7M5 12V7h5M19 12V7h-5',
  trozos: 'M5 3h14v5H5zM5 16h14v5H5zM3 12h2M8 12h2.500M13.500 12H16M19 12h2',
  bm25: 'M4 10.500a6.500 6.500 0 1 0 13 0 6.500 6.500 0 1 0-13 0M15.500 15.500L21 21',
  hibrida: 'M3 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0M9 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
  rerank: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  herramientas: 'M14.500 6.500a4.200 4.200 0 0 1 5.300-1.300l-2.800 2.800 1.300 1.300 2.800-2.800a4.200 4.200 0 0 1-5.700 5.200l-7.300 7.300a2 2 0 0 1-2.900-2.900l7.300-7.300a4.200 4.200 0 0 1 2-2.300z',
  ejecutor: 'M8.500 3h7L21 8.500v7L15.500 21h-7L3 15.500v-7zM8.500 12h7',
  bucle: 'M20 11a8 8 0 0 0-14.300-4M5 3.500V8h4.500M4 13a8 8 0 0 0 14.300 4M19 20.500V16h-4.500',
  pasarela: 'M3 7h9M18 7h3M3 17h3M12 17h9M12 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  verificador: 'M6 3h9l4 4v14H6zM9.500 13.500l2.200 2.200 3.800-4.700',
  observar: 'M3 12h4l3-7 4 14 3-7h4',
  jefe: 'M12 3v9M6.500 6.500a8 8 0 1 0 11 0',
  bien: 'M5 12.500l4.500 4.500L19 7.500', mal: 'M7 7l10 10M17 7L7 17', atras: 'M11 5l-7 7 7 7M4 12h16', sigue: 'M13 5l7 7-7 7M20 12H4',
  corre: 'M8 5.500v13l10.500-6.500z', sangra: 'M20 5v14M4 12h11M10.500 7l5 5-5 5', saca: 'M4 5v14M20 12H9M13.500 7l-5 5 5 5', izquierda: 'M15 5l-7 7 7 7', derecha: 'M9 5l7 7-7 7', deshace: 'M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-4',
};
const icono = (id, clase = '') => $s('svg', { viewBox: '0 0 24 24', class: 'ico ' + clase, 'aria-hidden': 'true' }, $s('path', { d: ICONOS[id] }));

/* ───────────── estado ───────────── */
const CLAVE = 'taller-agentes-v1', estado = { m: {} };
const de = id => estado.m[id] ??= { juega: [], pasos: {} };
const pasoDe = (id, p) => de(id).pasos[p] ??= {};            // { c, tc: lo que ha escrito; b, tb: lo que ya pasó; p: pistas vistas }
const jugada = id => MIS[id].juega.metas.every((_, i) => de(id).juega.includes(i));
const pasosHechos = id => MIS[id].programa.pasos.filter(p => de(id).pasos[p.id]?.b).length;
const resuelta = id => pasosHechos(id) === MIS[id].programa.pasos.length;
const hecha = id => jugada(id) && resuelta(id);
const siguiente = () => MISIONES.find(m => !hecha(m.id));
const construido = b => BLOQUES[b].m.every(hecha);

/* De dos copias se queda con lo conseguido en cualquiera y con el código más reciente. */
function funde(a, b) {
  const nuevo = (x, y, t, c) => { const g = (y[t] || 0) > (x[t] || 0) ? y : x; return g[t] ? { [t]: g[t], [c]: g[c] } : {}; };
  const junta = c => [...new Set([...(a[c] || []), ...(b[c] || [])])].sort(), pasos = {};
  for (const id of [...new Set([...Object.keys(a.pasos || {}), ...Object.keys(b.pasos || {})])].sort()) {
    const x = a.pasos?.[id] || {}, y = b.pasos?.[id] || {}, p = Math.max(x.p || 0, y.p || 0), d = { ...nuevo(x, y, 'tc', 'c'), ...nuevo(x, y, 'tb', 'b'), ...(p ? { p } : {}) };
    if (Object.keys(d).length) pasos[id] = d;
  }
  return { juega: junta('juega'), flechas: junta('flechas'), pasos, ...nuevo(a, b, 'tf', 'campo') };
}

let textoGuardado = 'Tu progreso se guarda en este navegador.';
const notaGuardado = t => { if (t === textoGuardado) return; textoGuardado = t; document.querySelectorAll('.guardado').forEach(n => { n.textContent = t; }); };
const lee = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const absorbe = g => { for (const id in g) if (MIS[id]) estado.m[id] = funde(de(id), g[id]); };
function guarda() {
  absorbe(lee());   // por si hay otra pestaña abierta
  try { localStorage.setItem(CLAVE, JSON.stringify(estado.m)); notaGuardado('Tu progreso se guarda en este navegador.'); }
  catch { notaGuardado('Este navegador no deja guardar: si cierras la página, perderás tu progreso.'); }
}

/* ───────────── dibujar el mapa ───────────── */
const curva = (p, r = 12) => p.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`; if (i === p.length - 1) return `L${x} ${y}`;
  const [ax, ay] = p[i - 1], [bx, by] = p[i + 1], a = Math.hypot(x - ax, y - ay), b = Math.hypot(bx - x, by - y), q = Math.min(r, a / 2, b / 2);
  return `L${x - (x - ax) / a * q} ${y - (y - ay) / a * q}Q${x} ${y} ${x + (bx - x) / b * q} ${y + (by - y) / b * q}`;
}).join('');

function trazo(f, R, W, estrecho) {
  const [a, b] = f.split('>'), A = R[a], B = R[b];
  const v = x => [[x ?? A.cx, A.b], [x ?? A.cx, B.t]], h = A.cx < B.cx ? [[A.r, A.cy], [B.l, B.cy]] : [[A.l, A.cy], [B.r, B.cy]];
  if (estrecho) switch (f) {
    case 'escudo>orq': return v(B.cx);
    case 'router>rapida': case 'router>tools': return v(B.cx);
    case 'router>rag': return v((R.rapida.r + R.tools.l) / 2);
    case 'rapida>pasarela': return [[A.l, A.cy], [14, A.cy], [14, B.cy], [B.l, B.cy]];
    case 'rag>pasarela': return v(B.cx);
    case 'tools>pasarela': case 'tools>ejecutor': { const y = B.t - 12; return [[A.r, A.cy], [W - 6, A.cy], [W - 6, y], [B.cx + 34, y], [B.cx + 34, B.t]]; }
    case 'ejecutor>orq': return [[A.l, A.cy], [4, A.cy], [4, B.cy], [B.l, B.cy]];
  }
  else switch (f) {
    case 'escudo>orq': return [[A.cx, A.b], [A.cx, B.cy - 9], [B.r, B.cy - 9]];
    case 'router>rapida': return [[A.l, A.cy], [B.cx, A.cy], [B.cx, B.t]];
    case 'router>tools': return [[A.r, A.cy], [B.cx, A.cy], [B.cx, B.t]];
    case 'rapida>pasarela': { const y = (A.b + B.t) / 2; return [[A.cx, A.b], [A.cx, y], [B.cx - 40, y], [B.cx - 40, B.t]]; }
    case 'tools>pasarela': return [[A.cx, A.b], [A.cx, B.cy], [B.r, B.cy]];
    case 'tools>ejecutor': return [[A.cx, A.b], [A.cx, B.cy - 9], [B.r, B.cy - 9]];
    case 'ejecutor>orq': return [[A.r, A.cy + 9], [W - 8, A.cy + 9], [W - 8, B.cy + 9], [B.r, B.cy + 9]];
  }
  return Math.abs(A.cy - B.cy) < 8 ? h : v();
}

/* Sin `pulsa` es el mapa del curso. Con `pulsa`, el del jefe final: los bloques son botones. */
function mapa({ pulsa } = {}) {
  const caja = $h('div', { class: 'mapa' + (pulsa ? ' suelto' : '') }), svg = $s('svg', { class: 'hilos', 'aria-hidden': 'true' }), B = {}, prox = !pulsa && siguiente()?.id, extra = new Set(de('jefe').flechas || []);
  caja.append(svg);
  for (const [id, b] of Object.entries(BLOQUES)) {
    const listas = b.m.filter(hecha).length, lleno = pulsa || listas === b.m.length, sig = !b.eco && b.m.includes(prox), fin = id === 'canales';
    const dentro = [icono(b.icono || { canales: 'prompt', orq: 'bucle', rapida: 'sigue', rag: 'bm25', tools: 'herramientas', cerebro: 'neurona', humano: 'bien', respuesta: 'jefe', obs: 'observar' }[id] || id),
      $h('span', {}, b.nombre, sig && $h('small', { text: 'Siguiente' }), b.m.length > 1 && !pulsa && $h('span', { class: 'tramos', 'aria-hidden': 'true' }, b.m.map(x => $h('i', { class: hecha(x) ? 'si' : '' }))))];
    const attrs = { class: `bloque ${fin && !pulsa ? 'origen' : lleno ? 'hecho' : ''} ${sig ? 'sig' : ''}`, style: `grid-area:${id}`, 'data-acto': b.m.length ? MIS[b.m[0]].acto : 'final' };
    B[id] = pulsa ? $h('button', { ...attrs, type: 'button', onclick: () => pulsa(id) }, dentro)
      : fin ? $h('div', attrs, dentro)
      : $h('a', { ...attrs, href: '#' + (b.m.find(x => !hecha(x)) || b.m[0]), 'aria-label': `${b.nombre}: ${lleno ? 'construido' : sig ? 'siguiente misión' : b.m.length > 1 ? `${listas} de ${b.m.length} partes` : 'sin construir'}` }, dentro);
    caja.append(B[id]);
  }
  const dibuja = () => {
    const c = caja.getBoundingClientRect(); if (!c.width) return;
    const R = Object.fromEntries(Object.entries(B).map(([id, n]) => { const q = n.getBoundingClientRect(), r = { l: q.left - c.left, t: q.top - c.top, r: q.right - c.left, b: q.bottom - c.top }; r.cx = (r.l + r.r) / 2; r.cy = (r.t + r.b) / 2; return [id, r]; }));
    const estrecho = getComputedStyle(caja).gridTemplateColumns.split(' ').length === 2, vivo = id => pulsa || construido(id), punta = (p, q) => { const [x, y] = q, g = Math.atan2(y - p[1], x - p[0]) * 180 / Math.PI; return $s('path', { d: 'M0 0l-9-5v10z', transform: `translate(${x} ${y}) rotate(${g})`, class: 'punta' }); };
    svg.setAttribute('viewBox', `0 0 ${c.width} ${c.height}`); svg.replaceChildren();
    for (const f of [...FLECHAS.map(f => ({ ...f, id: f.de + '>' + f.a })), ...[...extra].map(id => ({ id, de: id.split('>')[0], a: id.split('>')[1], nueva: true }))]) {
      const p = trazo(f.id, R, c.width, estrecho);
      svg.append($s('g', { class: f.nueva ? 'nueva' : vivo(f.de) && vivo(f.a) ? 'viva' : '' }, $s('path', { d: curva(p), class: 'hilo' }), punta(p[p.length - 2], p[p.length - 1]), f.doble && punta(p[1], p[0])));
    }
    if (pulsa) return;
    const corte = RUTA.findIndex(id => !construido(id)), tramo = RUTA.slice(0, (corte < 0 ? RUTA.length : corte + 1)), puntos = tramo.slice(1).flatMap((id, i) => trazo(tramo[i] + '>' + id, R, c.width, estrecho));
    const largo = puntos.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - puntos[i - 1][0], p[1] - puntos[i - 1][1]) : 0), 0), fin = puntos[puntos.length - 1];
    if (quieto()) svg.append($s('circle', { cx: fin[0], cy: fin[1], r: 6, class: 'mensaje' }));
    else { const s = Math.max(1.4, largo / 170) + 's'; svg.append($s('circle', { r: 6, class: 'mensaje' }, $s('animateMotion', { path: curva(puntos), dur: s, repeatCount: 'indefinite' }), $s('animate', { attributeName: 'opacity', values: '0;1;1;0', keyTimes: '0;0.08;0.88;1', dur: s, repeatCount: 'indefinite' }))); }
  };
  const ojo = new ResizeObserver(dibuja); ojo.observe(caja); document.fonts?.ready.then(dibuja);
  return { caja, flecha(f) { extra.add(f); dibuja(); }, elige(id) { for (const k in B) B[k].classList.toggle('elegido', k === id); }, quita: () => ojo.disconnect() };
}

/* ───────────── pantalla del mapa ───────────── */
const horas = min => min >= 90 ? `unas ${Math.round(min / 60)} horas` : `${min} minutos`;
const fuera = (texto, u) => $h('a', { href: u, target: '_blank', rel: 'noopener', text: texto });
const tics = id => { const v = [jugada(id), resuelta(id), !!de(id).campo]; return $h('span', { class: 'tics', role: 'img', 'aria-label': ['juega', 'programa', 'en tu máquina'].map((n, i) => `${n}: ${v[i] ? 'hecho' : 'pendiente'}`).join(', ') }, v.map(x => $h('i', { class: x ? 'si' : '' }))); };

function verMapa() {
  const sig = siguiente(), n = MISIONES.filter(m => hecha(m.id)).length, faltan = MISIONES.reduce((s, m) => s + (hecha(m.id) ? 0 : m.min), 0), tocado = Object.values(estado.m).some(d => d.juega.length || Object.values(d.pasos).some(p => p.c || p.b));
  const plano = mapa(), corte = RUTA.find(id => !construido(id)), piezas = MISIONES.filter(m => resuelta(m.id));
  const cabeza = $h('header', { class: 'plano' }, $h('div', { class: 'ancho portada' },
    $h('div', { class: 'saludo' },
      $h('h1', { tabindex: '-1', text: sig ? 'Construye tu agente de IA, pieza a pieza' : 'Tu agente está en marcha' }),
      $h('p', { text: sig ? 'Cada misión enciende un bloque de tu diagrama. Primero juegas, después lo programas en Python y al final lo pruebas en tu ordenador. El último día, todas las piezas funcionan juntas, y son tuyas.' : 'Las 23 piezas son tuyas y funcionan juntas. Habla con él, busca cómo romperlo o llévate el código a tu ordenador.' }),
      sig ? $h('a', { class: 'boton blanco', href: '#' + sig.id }, $h('span', {}, `${tocado ? 'Seguir' : 'Empezar'}: ${sig.titulo}`), icono('sigue')) : $h('a', { class: 'boton blanco', href: '#jefe' }, 'Hablar con tu agente'),
      $h('div', { class: 'progreso' }, $h('span', { class: 'deposito', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': MISIONES.length, 'aria-valuenow': n, 'aria-label': 'Misiones completadas' }, $h('i', { style: `width:${n / MISIONES.length * 100}%` })), $h('p', { text: sig ? `${n} de ${MISIONES.length} misiones. Quedan ${horas(faltan)}.` : `${n} de ${MISIONES.length} misiones.` }), $h('p', { class: 'guardado', text: textoGuardado }))),
    $h('div', { class: 'lamina' }, plano.caja, $h('p', { class: 'llega' }, corte ? ['Tu mensaje llega hasta: ', $h('b', { text: BLOQUES[corte].nombre })] : 'Tu mensaje recorre el plano entero y vuelve con respuesta.'))));

  const camino = $h('main', { class: 'ancho camino' },
    $h('div', { class: 'leeme' }, $h('h2', { text: 'El camino' }), $h('p', {}, 'Cada misión tiene tres objetivos: ', $h('b', { text: 'Juega' }), ', ', $h('b', { text: 'Programa' }), ' y ', $h('b', { text: 'En tu máquina' }), '. Los dos primeros encienden la pieza. No hay nada bloqueado: si te atascas, salta a otra.')),
    ACTOS.map(a => {
      const ms = MISIONES.filter(m => m.acto === a.id), l = ms.filter(m => hecha(m.id)).length;
      return $h('section', { class: 'acto', 'data-acto': a.id }, $h('header', {}, $h('h3', { text: a.nombre }), $h('span', { class: 'cuenta', text: `${l} de ${ms.length}` }), $h('p', { text: a.meta })),
        $h('ol', { class: 'via' }, ms.map(m => $h('li', { class: `${hecha(m.id) ? 'hecha' : ''} ${m === sig ? 'sig' : ''}` }, $h('a', { href: '#' + m.id }, $h('span', { class: 'parada' }, icono(m.id)), $h('span', { class: 'texto' }, $h('b', { text: m.titulo }), $h('small', { text: m.objetivo })), $h('span', { class: 'lado' }, tics(m.id), $h('small', { text: m.min + ' min' })))))),
        a.sigue && $h('p', { class: 'sigue' }, 'Un curso para ir más lejos: ', fuera(a.sigue.t, a.sigue.u)));
    }),
    $h('section', { class: 'mas' }, $h('h2', { text: 'Lo que tu diagrama no enseña' }), $h('p', { text: 'La IA es más grande que un agente. Estas ocho salidas van por libre y cada una termina con algo que puedes enseñar.' }),
      $h('ul', { class: 'salidas' }, EXPEDICIONES.map(e => $h('li', {}, $h('h3', { text: e.n }), $h('p', { text: e.o }), fuera(e.t, e.u))))),
    piezas.length > 0 && llevarme(piezas), traslado(tocado));
  return { nodos: [cabeza, camino], quita: plano.quita };
}

/* El código resuelto de una misión, tal y como lo pide el corrector. */
const misCodigos = id => [MIS[id].programa.datos, ...MIS[id].programa.pasos.filter(p => p.tipo !== 'adivina').map(p => de(id).pasos[p.id]?.b)].filter(Boolean);
/* Para que el fichero haga algo al ejecutarlo: los ejemplos de la misión y una llamada. */
const miFinal = id => { const P = MIS[id].programa, u = P.pasos[P.pasos.length - 1]; return P.final || [P.ejemplos, `print(${u.prueba})`].filter(Boolean).join('\n'); };
const miPieza = id => ({ id, titulo: MIS[id].titulo, exporta: MIS[id].programa.exporta, codigos: misCodigos(id) });
/* Las misiones de las que depende otra, y las de esas, en el orden del camino. */
const necesita = id => { const hay = new Set(), mira = x => (MIS[x].programa.usa || []).forEach(u => { if (!hay.has(u)) { hay.add(u); mira(u); } }); mira(id); return MISIONES.filter(m => hay.has(m.id)).map(m => m.id); };

/* Un botón que junta varias piezas en un solo fichero de Python y lo copia. */
function copiador(texto, pedido) {
  const frase = aviso(), ver = $h('textarea', { class: 'codigo', rows: 12, readonly: true, hidden: true, 'aria-label': 'Tu código' }); let listo = null;
  const copia = async () => { try { await navigator.clipboard.writeText(listo); frase.dice(`Copiado: ${listo.trimEnd().split('\n').length} líneas.`, 'bien'); } catch { ver.hidden = false; ver.value = listo; ver.focus({ preventScroll: true }); ver.select(); frase.dice('No he podido copiarlo solo. Lo tienes aquí abajo, ya seleccionado: cópialo.'); } };
  const b = boton(texto, async () => {
    frase.dice(python.estado === 'listo' ? '' : 'Preparando Python…'); b.disabled = true;
    try { listo = await python.exportar(pedido()); await copia(); } catch { frase.dice('No he podido prepararlo. Prueba otra vez.', 'mal'); }
    b.disabled = false;
  });
  return { fila: [$h('div', { class: 'fila' }, b), frase, ver], b };
}
function llevarme(piezas) {
  const c = copiador('Copiar mi agente', () => ({ titulo: 'Mi agente, hecho en el Taller de agentes IA', piezas: piezas.map(m => miPieza(m.id)), final: miFinal(piezas[piezas.length - 1].id) })); c.b.classList.add('azul');
  return $h('section', { class: 'llevar' }, $h('h2', { text: 'Llévate tu código' }), $h('p', { text: `Llevas ${piezas.length} ${piezas.length === 1 ? 'pieza' : 'piezas'}. Se copian juntas en un solo fichero: guárdalo como mi_agente.py y úsalo en las tareas de «En tu máquina».` }), c.fila);
}

/* ───────────── llevar el progreso a otro navegador ───────────── */
/* Un fichero de fuera puede traer cualquier cosa: solo pasa lo que tiene la forma del progreso. Las fechas futuras se recortan, o ganarían siempre. */
function limpia(g) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, lista = x => Array.isArray(x) ? x : [], sale = {};
  const fecha = t => Number.isFinite(t) && t > 0 ? Math.min(t, Date.now()) : 0, texto = (d, t, c) => typeof d[c] === 'string' && fecha(d[t]) ? { [t]: fecha(d[t]), [c]: d[c].slice(0, 20000) } : {};
  for (const m of MISIONES) {
    const d = obj(obj(g)[m.id]), pasos = {};
    for (const { id, pistas = [] } of m.programa.pasos) {
      const p = obj(obj(d.pasos)[id]), vistas = Number.isInteger(p.p) ? Math.max(0, Math.min(p.p, pistas.length)) : 0, q = { ...texto(p, 'tc', 'c'), ...texto(p, 'tb', 'b'), ...(vistas ? { p: vistas } : {}) };
      if (Object.keys(q).length) pasos[id] = q;
    }
    const juega = m.juega.metas.map((_, i) => i).filter(i => lista(d.juega).includes(i)), flechas = lista(d.flechas).filter(f => typeof f === 'string' && f.split('>').length === 2 && f.split('>').every(b => Object.hasOwn(BLOQUES, b)));
    const campo = typeof d.campo === 'boolean' && fecha(d.tf) ? { tf: fecha(d.tf), campo: d.campo } : {};
    if (juega.length || flechas.length || Object.keys(pasos).length || campo.tf) sale[m.id] = { juega, flechas, pasos, ...campo };
  }
  return sale;
}
function traslado(hay) {
  const frase = aviso(), fichero = $h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  const exporta = boton('Exportar progreso', () => {
    if (!hay) return frase.dice('Todavía no hay progreso que exportar.');
    absorbe(lee()); const u = URL.createObjectURL(new Blob([JSON.stringify({ taller: CLAVE, m: limpia(estado.m) })], { type: 'application/json' }));
    $h('a', { href: u, download: `taller-progreso-${new Date().toLocaleDateString('sv')}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
    frase.dice('Descargado. Llévalo al otro navegador y pulsa allí «Importar progreso».', 'bien');
  });
  fichero.addEventListener('change', async () => {
    const f = fichero.files[0]; fichero.value = ''; if (!f) return;
    let d = null; try { d = f.size < 2e7 ? JSON.parse(await f.text()) : null; } catch {}
    const m = d?.taller === CLAVE ? limpia(d.m) : {};
    if (!Object.keys(m).length) return frase.dice('Ese fichero no es un progreso exportado del taller. No he cambiado nada.', 'mal');
    absorbe(m); guarda(); if (!caja.isConnected) return; pinta();
    const nueva = raiz.querySelector('.traslado'), n = MISIONES.filter(x => hecha(x.id)).length; nueva.scrollIntoView({ block: 'nearest' }); nueva.querySelector('.aviso').dice(`Importado. Llevas ${n} de ${MISIONES.length} misiones.`, 'bien');
  });
  const caja = $h('section', { class: 'llevar traslado' }, $h('h2', { text: 'Llévate tu progreso' }), $h('p', { text: 'Descárgalo en un fichero para tener una copia o seguir en otro dispositivo. Al importar se suma a lo que ya tengas: no se pierde nada conseguido y, si un paso está en los dos sitios, se queda el código más reciente.' }),
    $h('div', { class: 'fila' }, exporta, boton('Importar progreso', () => fichero.click())), fichero, frase);
  return caja;
}

/* ───────────── pantalla de una misión ───────────── */
function verMision(id) {
  const m = MIS[id], n = MISIONES.indexOf(m), antes = MISIONES[n - 1], luego = MISIONES[n + 1], bloque = Object.entries(BLOQUES).find(([, b]) => b.m.includes(id) && !b.eco), limpiezas = [];
  const metasJuego = m.juega.metas.map(t => $h('li', {}, icono('bien'), $h('span', { text: t.replace('{N}', JUGUETES[id].N) })));
  const chip = $h('span', { text: 'Programa' }), total = m.programa.pasos.length;
  const irA = q => () => { partes[q].scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }); partes[q].querySelector('h2').focus({ preventScroll: true }); };
  const objetivos = ['Juega', 'Programa', 'En tu máquina'].map((t, i) => $h('li', {}, $h('button', { type: 'button', onclick: irA(['juega', 'programa', 'campo'][i]) }, icono('bien'), i === 1 ? chip : $h('span', { text: t }))));
  const pieza = $h('span', { class: 'pieza' }, icono(id));
  const cabecera = $h('header', { class: 'cabecera' }, $h('div', { class: 'ancho' },
    $h('a', { class: 'volver', href: '#mapa' }, icono('atras'), 'Mapa'),
    $h('div', { class: 'titulo' }, pieza, $h('div', {}, $h('h1', { tabindex: '-1', text: m.titulo }), $h('p', { text: m.objetivo }))),
    $h('ol', { class: 'objetivos', 'aria-label': 'Objetivos de la misión' }, objetivos)));

  const exito = $h('div', { class: 'exito', 'aria-live': 'polite', hidden: true });
  const refresca = () => {
    [jugada(id), resuelta(id), !!de(id).campo].forEach((si, i) => { objetivos[i].classList.toggle('si', si); objetivos[i].firstChild.setAttribute('aria-label', `${['Juega', 'Programa', 'En tu máquina'][i]}: ${si ? 'hecho' : 'pendiente'}`); });
    metasJuego.forEach((li, i) => li.classList.toggle('si', de(id).juega.includes(i)));
    pieza.classList.toggle('hecha', hecha(id)); const k = pasosHechos(id); chip.textContent = k && k < total ? `Programa: ${k} de ${total}` : 'Programa';
    llevar.hidden = !resuelta(id) || (m.programa.usa || []).some(x => !resuelta(x)); exito.hidden = !resuelta(id); if (exito.hidden) return;
    const [bid, b] = bloque, l = b.m.filter(hecha).length;
    exito.replaceChildren($h('h3', { text: !hecha(id) ? 'Programa terminado' : id === 'jefe' ? 'Tu agente funciona de punta a punta' : l === b.m.length ? `Pieza construida: ${b.nombre}` : `${b.nombre}: ${l} de ${b.m.length} partes` }),
      $h('p', { text: !hecha(id) ? 'Te falta el juego de arriba para encender la pieza en el mapa.' : id === 'jefe' ? 'Todo lo que acaba de ejecutarse lo has escrito tú. Habla con él aquí abajo.' : 'Ya está encendida en el mapa. Tu código queda guardado para el agente final.' }),
      $h('div', { class: 'fila' }, !hecha(id) ? boton('Ir al juego', irA('juega'), 'azul') : luego ? $h('a', { class: 'boton azul', href: '#' + luego.id }, $h('span', { text: `Siguiente: ${luego.titulo}` })) : null, $h('a', { class: 'boton', href: '#mapa', text: 'Ver el mapa' })));
  };
  const logrado = (i, flecha) => {
    const d = de(id), nueva = !d.juega.includes(i), otra = flecha && !(d.flechas || []).includes(flecha);
    if (nueva) d.juega = [...d.juega, i].sort(); if (otra) d.flechas = [...(d.flechas || []), flecha];
    if (nueva || otra) { guarda(); refresca(); }
  };

  /* Juega */
  const panel = $h('div', { class: 'juguete' });
  const juega = $h('section', { class: 'parte' }, $h('h2', { tabindex: '-1', text: 'Juega' }), $h('p', { html: m.juega.texto }), $h('ul', { class: 'metas', 'aria-label': 'Meta del juego' }, metasJuego), panel);

  /* La idea */
  const idea = $h('section', { class: 'parte idea' }, $h('h2', { tabindex: '-1', text: 'La idea' }), m.idea.map(t => $h('p', { html: t })), $h('p', { class: 'busca' }, 'Para buscar por tu cuenta: ', $h('span', { text: m.busca.join(', ') + '.' })));

  /* Programa */
  const charla = id === 'jefe' ? hablar() : null; if (charla) limpiezas.push(charla.quita);
  const programa = verPrograma(m, {
    paso: p => pasoDe(id, p), guarda: () => { guarda(); refresca(); }, piezas: () => necesita(id).filter(resuelta).map(miPieza), faltan: (m.programa.usa || []).filter(x => !resuelta(x)).map(x => MIS[x]),
    alResolver: primera => { refresca(); charla?.recarga(); if (primera) { pieza.classList.add('salta'); setTimeout(() => exito.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'nearest' }), 300); } },
  });
  programa.caja.append(exito); limpiezas.push(programa.quita);

  /* En tu máquina */
  const casilla = $h('input', { type: 'checkbox', checked: !!de(id).campo }); casilla.addEventListener('change', () => { const d = de(id); d.campo = casilla.checked; d.tf = Date.now(); guarda(); refresca(); });
  const lleva = copiador('Copiar mi código de esta misión', () => ({ titulo: m.titulo, piezas: [...necesita(id), id].map(miPieza), final: miFinal(id) })), llevar = $h('div', { class: 'copiar' }, lleva.fila);
  const campo = $h('section', { class: 'parte' }, $h('h2', { tabindex: '-1', text: 'En tu máquina' }), tactil() && $h('p', { class: 'nota', text: 'Esta parte necesita un ordenador. Desde aquí puedes hacer las otras dos, que son las que encienden la pieza.' }), $h('ol', { class: 'pasos' }, m.campo.pasos.map(t => $h('li', { html: t }))), llevar, m.campo.cmd && $h('pre', { class: 'consola', tabindex: '0', text: m.campo.cmd }),
    m.campo.enlaces.length > 0 && $h('p', { class: 'enlaces' }, m.campo.enlaces.map(e => fuera(e.t, e.u))), $h('label', { class: 'lotienes' }, casilla, $h('span', {}, $h('b', { text: 'Lo tienes cuando… ' }), $h('span', { html: m.campo.hecho }))));

  const partes = { juega, programa: programa.caja, campo };
  const pasos = $h('nav', { class: 'vecinas', 'aria-label': 'Otras misiones' }, antes && $h('a', { href: '#' + antes.id }, $h('small', { text: 'Anterior' }), antes.titulo), luego && $h('a', { class: 'der', href: '#' + luego.id }, $h('small', { text: 'Siguiente' }), luego.titulo));
  const main = $h('main', { class: 'ancho mision' }, juega, idea, programa.caja, charla?.caja, campo, pasos, $h('p', { class: 'guardado', text: textoGuardado }));

  limpiezas.push(JUGUETES[id](panel, { logrado, mapa })); refresca();
  return { nodos: [$h('div', { class: 'hoja', 'data-acto': m.acto }, cabecera, main)], quita: () => limpiezas.forEach(f => typeof f === 'function' && f()) };
}

/* ───────────── rutas y arranque ───────────── */
const raiz = document.getElementById('app'), ruta = () => decodeURIComponent(location.hash.slice(1));
let vista = null;
function pinta(mueve) {
  vista?.quita?.(); vista = MIS[ruta()] ? verMision(ruta()) : verMapa(); raiz.replaceChildren(...vista.nodos);
  if (mueve) { scrollTo(0, 0); raiz.querySelector('h1').focus({ preventScroll: true }); }
}
absorbe(lee());
addEventListener('hashchange', () => pinta(true));
pinta(); (window.requestIdleCallback || setTimeout)(cargaEditor);
