/* Taller de agentes IA: la parte de «Programa».
   1. `python` descarga el motor una vez, lo arranca en un hilo aparte y le pide cosas.
   2. verPrograma(m, …) pinta los pasos de una misión: adivina, ordena, rellena, arregla y escribe. */

/* ───────────── Python ───────────── */
const python = (() => {
  const PESO = 14.1e6, oyentes = new Set(), esperan = new Map();
  let estado = 'dormido', parte = 0, cosas = null, obrero = null, arranque = null, n = 0;
  const cuenta = (e, p = parte) => { estado = e; parte = p; oyentes.forEach(f => f(estado, parte)); };

  async function baja(url, suma) {
    const r = await fetch(url); if (!r.ok) throw new Error('No se ha podido bajar ' + url);
    const lector = r.body.getReader(), trozos = [];
    for (;;) { const { done, value } = await lector.read(); if (done) return new Blob(trozos).arrayBuffer(); trozos.push(value); suma(value.length); }
  }
  const pagina = url => fetch(url).then(r => { if (!r.ok) throw new Error('Falta ' + url); return r.text(); });
  const descarga = () => cosas ??= (async () => {
    let llevo = 0; const suma = b => { llevo += b; cuenta('bajando', Math.min(.99, llevo / PESO)); };
    cuenta('bajando', 0);
    const [motor, biblioteca, arnes] = await Promise.all([
      baja('python/motor.wasm', suma).then(b => WebAssembly.compile(b)),
      baja('python/biblioteca.json', suma).then(b => JSON.parse(new TextDecoder().decode(b))),
      pagina('python/arnes.py'),
    ]);
    return { motor, biblioteca, arnes };
  })().catch(e => { cosas = null; throw e; });

  const prepara = () => arranque ??= (async () => {
    const c = await descarga(); cuenta('arrancando', 1);
    const w = new Worker('python/obrero.js', { type: 'module' });
    await new Promise((si, no) => {
      w.onmessage = ({ data }) => data.tipo === 'listo' ? si() : no(new Error(data.texto));
      w.onerror = e => { e.preventDefault?.(); no(new Error(e.message || 'Python no arranca')); };
      w.postMessage({ tipo: 'arranca', ...c });
    });
    w.onmessage = ({ data }) => esperan.get(data.n)?.(data);
    obrero = w; cuenta('listo'); return w;
  })().catch(e => { arranque = null; cuenta('mal'); throw e; });

  function apaga() { obrero?.terminate(); obrero = arranque = null; for (const f of [...esperan.values()]) f({ colgado: true }); }

  /* Los bucles infinitos los corta el corrector. Esto es para lo que ni él puede cortar. */
  async function pide(que, datos, limite = 10000) {
    const w = await prepara(), id = ++n;
    return new Promise((si, no) => {
      const reloj = setTimeout(() => { apaga(); prepara().catch(() => {}); }, limite);
      esperan.set(id, d => {
        clearTimeout(reloj); esperan.delete(id);
        if (d.colgado) return si({ salida: '', casos: [], error: { linea: 0, que: 'Tu código se ha quedado colgado y he reiniciado Python. ¿Hay alguna cuenta o alguna lista gigantesca?', python: '' } });
        d.mal ? no(new Error(d.mal)) : si(JSON.parse(d.valor));
      });
      w.postMessage({ tipo: 'pide', n: id, que, datos: JSON.stringify(datos) });
    });
  }
  return {
    prepara: () => prepara().catch(() => {}), get estado() { return estado; },
    correr: d => pide('correr', d), adivinar: d => pide('adivinar', d), calcular: d => pide('calcular', d), exportar: d => pide('exportar', d), charlar: d => pide('charlar', d),
    mira(f) { oyentes.add(f); f(estado, parte); return () => oyentes.delete(f); },
  };
})();

/* Un renglón que dice cómo va Python. Desaparece cuando ya no hace falta. */
function comoVaPython() {
  const barra = $h('i'), texto = $h('span'), otra = $h('button', { type: 'button', class: 'enlace', text: 'Reintentar', onclick: () => python.prepara() });
  const caja = $h('p', { class: 'va-python', role: 'status' }, $h('span', { class: 'deposito', 'aria-hidden': 'true' }, barra), texto, otra);
  const quita = python.mira((e, p) => {
    caja.hidden = e === 'listo' || e === 'dormido'; caja.dataset.tono = e === 'mal' ? 'mal' : ''; otra.hidden = e !== 'mal';
    barra.style.width = p * 100 + '%'; barra.parentNode.hidden = e === 'mal';
    texto.textContent = { bajando: `Preparando Python: ${Math.round(p * 100)} %. Son 5 MB, solo la primera vez.`, arrancando: 'Python está arrancando…', mal: 'No he podido cargar Python. Comprueba tu conexión.' }[e] || '';
  });
  return { caja, quita };
}

/* ───────────── código de colores ───────────── */
const TROZOS = /(#[^\n]*)|([rf]?'(?:[^'\\\n]|\\.)*'|[rf]?"(?:[^"\\\n]|\\.)*")|\b(def|class|return|for|in|if|elif|else|while|import|from|and|or|not|is|try|except|raise|with|as|break|continue|lambda|pass)\b|\b(None|True|False|\d+(?:\.\d+)?)\b/g;
function colorea(codigo) {
  const sale = []; let i = 0;
  for (const m of codigo.matchAll(TROZOS)) {
    if (m.index > i) sale.push(codigo.slice(i, m.index));
    sale.push($h('span', { class: 'cm-' + (m[1] ? 'comment' : m[2] ? 'string' : m[3] ? 'keyword' : 'number'), text: m[0] })); i = m.index + m[0].length;
  }
  sale.push(codigo.slice(i)); return sale;
}
/* Un renglón que no cabe sigue más adentro: así no parece otra línea del programa. */
const sangria = l => l.search(/\S|$/), renglon = (tag, l) => { const s = sangria(l); return $h(tag, { class: 'renglon', style: '--s:' + s }, s ? $h('span', { text: l.slice(0, s) }) : '', colorea(l.slice(s))); };
const codigoFijo = codigo => $h('pre', { class: 'fijo cm-s-taller', tabindex: '0' }, codigo.split('\n').map(l => renglon('span', l + '\n')));

/* CodeMirror si llega a tiempo; si no, un área de texto normal. */
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/';
const guion = src => new Promise((si, no) => document.body.append($h('script', { src, onload: si, onerror: no })));
let cargando; const cargaEditor = () => cargando ??= guion(CDN + 'codemirror.min.js').then(() => guion(CDN + 'mode/python/python.min.js')).catch(() => {});
/* Lo que algunos móviles escriben por su cuenta y Python no entiende: comillas tipográficas, rayas, puntos suspensivos, espacios duros. */
const recta = t => t.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/—/g, '--').replace(/–/g, '-').replace(/…/g, '...').replace(/\u00a0/g, ' ');
/* Al pegar, solo lo que rompe el código: los espacios duros y las comillas, si no hay ninguna recta. */
const pegado = t => { const r = t.replace(/\u00a0/g, ' '); return /["']/.test(r) ? r : r.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'"); };
/* Tocar un hueco ___ lo selecciona entero, y lo que se escriba lo sustituye. */
const hueco = (t, i) => { for (const m of t.matchAll(/___/g)) if (i >= m.index && i <= m.index + 3) return [m.index, m.index + 3]; return null; };

/* En el teclado del móvil los símbolos de Python están escondidos y no hay tabulador: esta barra los deja a un toque.
   haz.mete(texto) escribe; las demás teclas salen solo si el editor sabe hacerlas. */
const TECLAS = ['sangra', 'saca', ...'()[]=:"_+-*/<>{}', 'izquierda', 'derecha', 'deshace'], NOMBRE = { sangra: 'Meter sangría', saca: 'Quitar sangría', izquierda: 'Ir a la izquierda', derecha: 'Ir a la derecha', deshace: 'Deshacer' };
function barraDeTeclas(haz, ejecuta) {
  /* Sin quitarle el foco al editor, o el teclado se cerraría a cada toque. */
  const tecla = (clase, nombre, dentro, f) => $h('button', { type: 'button', class: clase, tabindex: '-1', 'aria-label': nombre, onpointerdown: e => e.preventDefault(), onclick: f }, dentro);
  return $h('div', { class: 'teclas', role: 'toolbar', 'aria-label': 'Símbolos de Python' },
    $h('div', {}, TECLAS.filter(t => haz[t] || !NOMBRE[t]).map(t => tecla('', NOMBRE[t], NOMBRE[t] ? icono(t) : t, () => NOMBRE[t] ? haz[t]() : haz.mete(t)))), tecla('ya', 'Comprobar', icono('corre'), ejecuta));
}

/* Con el teclado abierto, que se vean a la vez la barra y el renglón en el que se escribe.
   Dentro de un marco, como en claude.ai, no se sabe cuánto tapa el teclado: si la página no encoge, se supone algo más de la mitad. */
function alaVistaConTeclado(cm, caja) {
  const barra = caja.firstChild, entero = innerHeight; let reloj = 0, espera = 0, alto = visualViewport.height;
  const acomoda = () => {
    if (!caja.isConnected || !cm.hasFocus()) return;
    const v = visualViewport.height, fondo = (v < innerHeight - 120 ? v : innerHeight < entero - 120 ? innerHeight : innerHeight * .42) - 14, techo = barra.offsetHeight + 8, c = cm.cursorCoords(null, 'window');
    const falta = c.bottom > fondo ? c.bottom - fondo + 30 : c.top < techo && barra.getBoundingClientRect().top <= 0 ? c.top - techo : 0;
    if (falta) scrollBy({ top: falta, behavior: 'instant' }); barra.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  };
  const luego = () => { clearTimeout(reloj); reloj = setTimeout(acomoda, Math.max(140, espera - Date.now())); };
  /* Solo los cambios grandes son del teclado. Los pequeños son la barra del navegador al desplazarse: ahí manda el dedo. */
  const cambiaAlto = () => { if (!caja.isConnected) return visualViewport.removeEventListener('resize', cambiaAlto); const v = visualViewport.height; if (Math.abs(v - alto) > 120) luego(); alto = v; };
  cm.on('focus', () => { espera = Date.now() + 450; luego(); setTimeout(acomoda, 950); }); cm.on('cursorActivity', luego); visualViewport.addEventListener('resize', cambiaAlto);
}

function editor(valor, { etiqueta, cambia, ejecuta, sal }) {
  const ta = $h('textarea', { class: 'codigo', ...LITERAL, 'aria-label': etiqueta }), caja = $h('div', { class: 'editor' }, ta); ta.value = valor;
  const conBarra = haz => { if (tactil()) caja.prepend(barraDeTeclas(haz, ejecuta)); };
  if (!window.CodeMirror?.modes?.python) {
    const alto = () => { ta.rows = Math.max(8, ta.value.split('\n').length + 1); }, mete = t => { ta.focus(); ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); alto(); cambia(ta.value); }; alto();
    ta.addEventListener('input', e => { const t = e.data || '', r = recta(t); if (r !== t) ta.setRangeText(r, ta.selectionEnd - t.length, ta.selectionEnd, 'end'); alto(); cambia(ta.value); });
    ta.addEventListener('click', () => { const h = ta.selectionStart === ta.selectionEnd && hueco(ta.value, ta.selectionEnd); if (h) ta.setSelectionRange(...h); });
    ta.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); ejecuta(); }
      else if (e.key === 'Escape') sal();
      else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); mete('    '); }
    });
    conBarra({ mete, sangra: () => mete('    ') });
    return { caja, valor: () => ta.value, pon(v) { ta.value = v; alto(); cambia(v); }, marca() {}, suelta() { if (tactil()) ta.blur(); } };
  }
  const sangra = () => cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection(' '.repeat(4 - cm.getCursor().ch % 4));
  const cm = CodeMirror.fromTextArea(ta, { mode: 'python', theme: 'taller', lineNumbers: true, lineWrapping: true, indentUnit: 4, tabSize: 4, viewportMargin: Infinity,
    extraKeys: { 'Ctrl-Enter': ejecuta, 'Cmd-Enter': ejecuta, Esc: sal, Tab: sangra, 'Shift-Tab': 'indentLess' } });
  cm.on('beforeChange', (_, c) => {
    if (!c.update || !/^(\+input|\+delete|paste)/.test(c.origin)) return; const { from: a, to: b } = c, aqui = cm.getCursor(), t = c.origin === 'paste' ? pegado(c.text.join('\n')).split('\n') : c.text.map(recta);
    /* Borrar dentro de la sangría quita los cuatro espacios de golpe, también en Android, que no avisa de la tecla. */
    if (c.text.length === 1 && !c.text[0] && a.line === b.line && b.ch - a.ch === 1 && b.ch % 4 === 0 && aqui.line === b.line && aqui.ch === b.ch && !cm.somethingSelected() && !cm.getLine(b.line).slice(0, b.ch).trim()) c.update({ line: a.line, ch: b.ch - 4 }, b);
    else if (t.some((x, i) => x !== c.text[i])) c.update(a, b, t);
  });
  cm.on('renderLine', (_, l, n) => { const s = sangria(l.text) + 2; n.style.textIndent = -s + 'ch'; n.style.paddingLeft = `calc(4px + ${s}ch)`; });
  const zona = cm.getScrollerElement(), elige = () => { const p = cm.getCursor(), h = !cm.somethingSelected() && hueco(cm.getLine(p.line), p.ch); if (!h) return; const a = { line: p.line, ch: h[0] }, b = { line: p.line, ch: h[1] }; cm.setSelection(a, b); if (!tactil()) elegido = cm.markText(a, b, { className: 'elegido' }); }; let toque = 0, elegido = null;
  cm.on('cursorActivity', () => { elegido?.clear(); elegido = null; });
  zona.addEventListener('click', elige); zona.addEventListener('touchstart', () => { toque = Date.now(); }, { passive: true }); zona.addEventListener('touchmove', () => { toque = 0; }, { passive: true }); zona.addEventListener('touchend', () => { if (Date.now() - toque < 300) elige(); });
  /* El editor tarda unas décimas en leer lo que escribe el teclado del móvil. Antes de cambiar nada hay que leerlo, o se perdería. */
  const lee = () => { const e = cm.display.input; if (e.composing || !e.updateFromDOM) e.ensurePolled(); else e.updateFromDOM(); }, con = f => () => { lee(); f(); cm.focus(); };
  cm.on('keydown', (_, e) => { if (e.keyCode !== 229) lee(); });   // 229: Android no dice qué tecla es
  conBarra({ mete: t => con(() => cm.replaceSelection(t, null, '+input'))(), sangra: con(sangra), saca: con(() => cm.execCommand('indentLess')), izquierda: con(() => cm.execCommand('goCharLeft')), derecha: con(() => cm.execCommand('goCharRight')), deshace: con(() => cm.undo()) });
  if (tactil()) alaVistaConTeclado(cm, caja);
  cm.addOverlay({ token: s => { if (s.match('___')) return 'hueco'; s.next(); while (!s.eol() && !s.match('___', false)) s.next(); return null; } });
  cm.getInputField().setAttribute('aria-label', etiqueta); cm.on('change', () => cambia(cm.getValue())); requestAnimationFrame(() => cm.refresh());
  let mala = null;
  return { caja, valor: () => cm.getValue(), pon: v => cm.setValue(v), 
    /* Lee lo último que se ha tecleado y, en el móvil, cierra el teclado. */
    suelta() { if (tactil()) { cm.getInputField().blur(); cm.display.input.composing = null; } lee(); },
    marca(n) { if (mala) cm.removeLineClass(mala, 'background', 'linea-mala'); mala = n && n <= cm.lineCount() ? cm.addLineClass(n - 1, 'background', 'linea-mala') : null; } };
}

/* ───────────── piezas de un paso ───────────── */
const VERBO = { adivina: 'Adivina', ordena: 'Ordena', rellena: 'Rellena', arregla: 'Arregla', escribe: 'Escribe' };
const listaDeCodigos = xs => xs.map((x, i) => [i ? (i === xs.length - 1 ? ' y ' : ', ') : '', $h('code', { text: x })]);

/* Lo que entra, la función y lo que sale, con números de verdad. */
function maquina({ nombre, entra, sale, amano }) {
  return $h('figure', { class: 'maquina', 'aria-label': `Qué entra en ${nombre} y qué sale` },
    $h('ul', { class: 'entra' }, entra.map(([n, v, t]) => $h('li', {}, $h('code', {}, $h('b', { text: n }), ' = ' + v), t && $h('small', { text: t })))),
    $h('b', { class: 'nombre', text: nombre }),
    $h('div', { class: 'sale' }, $h('code', { text: sale[0] }), sale[1] && $h('small', { text: sale[1] })),
    amano && $h('figcaption', {}, $h('b', { text: 'A mano: ' }), amano + '.'));
}

/* La tabla de comprobaciones. Es también el enunciado: dice qué tiene que salir en cada caso. */
const queDebe = c => c.debe ?? (c.error ? 'un error' : c.sale ?? 'sí');
function tablaDeCasos(casos) {
  const filas = casos.map(c => {
    const sale = $h('code', { text: '–' }), nota = $h('small'), luz = $h('span', { class: 'luz', role: 'img', 'aria-label': 'Sin comprobar' }, icono('bien'), icono('mal'));
    const tr = $h('tr', {}, $h('td', { class: 'foco' }, luz),
      $h('td', {}, $h('span', { text: c.que }), c.ver !== '' && $h('code', { class: 'llamada', text: c.ver ?? [c.antes, c.llama].filter(Boolean).join('\n') })),
      $h('td', { 'data-l': 'Tiene que salir' }, $h('code', { text: queDebe(c) })), $h('td', { 'data-l': 'Te sale' }, sale, nota));
    return { tr, pon(r) {
      tr.className = !r ? '' : r.ok ? 'si' : 'no'; luz.setAttribute('aria-label', !r ? 'Sin comprobar' : r.ok ? 'Correcta' : 'No sale');
      sale.textContent = !r ? '–' : r.error ? (r.error.linea ? `error en la línea ${r.error.linea}` : 'un error') : r.sale; nota.textContent = r?.nota || '';
    } };
  });
  return { caja: $h('table', { class: 'casos' }, $h('caption', { text: 'Comprobaciones' }), $h('thead', {}, $h('tr', {}, $h('th', {}, $h('span', { class: 'oculto', text: 'Estado' })), ['Prueba', 'Tiene que salir', 'Te sale'].map(t => $h('th', { text: t })))), $h('tbody', {}, filas.map(f => f.tr))),
    limpia: () => filas.forEach(f => f.pon(null)), pon(rs) { const dichas = new Set(); filas.forEach((f, i) => { const r = rs[i]; f.pon(r?.nota && dichas.has(r.nota) ? { ...r, nota: '' } : r); dichas.add(r?.nota); }); }, bien: () => filas.forEach((f, i) => f.pon({ ok: true, sale: queDebe(casos[i]) })) };
}

/* Un error, dicho con palabras, y debajo lo que dice Python de verdad. */
function queja() {
  const donde = $h('b'), que = $h('span'), original = $h('small'), caja = $h('div', { class: 'queja', role: 'status', hidden: true }, $h('p', {}, donde, que), original);
  return { caja, dice(e) { caja.hidden = !e; if (!e) return; donde.textContent = e.linea ? `Línea ${e.linea}. ` : ''; que.textContent = e.que; original.textContent = e.python ? 'Python lo dice así: ' + e.python : ''; original.hidden = !e.python; } };
}

/* En el móvil: cuando ya se ha cerrado el teclado, baja lo justo para que se vea lo que ha pasado. */
const aLaVista = n => setTimeout(() => { if (n.isConnected) n.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'nearest' }); }, 350);

const chuleta = claves => $h('details', { class: 'chuleta' }, $h('summary', { text: 'Chuleta de Python para este paso' }),
  $h('div', { class: 'recetas' }, claves.map(k => CHULETA[k]).map(r => $h('div', {}, $h('h4', { text: r.t }), codigoFijo(r.py.trimEnd()), r.java && $h('p', { class: 'java' }, 'En Java: ', $h('code', { text: r.java }))))));

/* Líneas desordenadas: tocas una pieza y se añade al programa. */
function rompecabezas(lineas, puestas, cambia) {
  const pila = $h('ul', { class: 'piezas' }), hecho = $h('ol', { class: 'montado' }), voz = $h('p', { class: 'oculto', 'aria-live': 'polite' }); let prog = puestas.filter(l => lineas.includes(l)), mala = 0;
  const linea = l => renglon('code', l), flecha = d => $s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, $s('path', { d: d < 0 ? 'M6 14l6-6 6 6' : 'M6 10l6 6 6-6' }));
  const pinta = foco => {
    const quedan = lineas.filter(l => !prog.includes(l));
    pila.replaceChildren(...quedan.map(l => $h('li', {}, $h('button', { type: 'button', 'aria-label': 'Añadir: ' + l.trim(), onclick: () => mueve(() => prog.push(l), 'Añadida', { pila: quedan.indexOf(l) }) }, linea(l)))));
    hecho.replaceChildren(...prog.map((l, i) => $h('li', { class: mala === i + 1 ? 'linea-mala' : '' }, $h('button', { type: 'button', class: 'quita', 'aria-label': `Quitar la línea ${i + 1}: ${l.trim()}`, onclick: () => mueve(() => prog.splice(i, 1), 'Quitada', { hecho: Math.max(0, i - 1) }) }, linea(l)),
      $h('span', { class: 'flechas' }, [-1, 1].map(d => $h('button', { type: 'button', class: 'icono', disabled: !prog[i + d], 'aria-label': `${d < 0 ? 'Subir' : 'Bajar'} la línea ${i + 1}`, onclick: () => mueve(() => { [prog[i], prog[i + d]] = [prog[i + d], prog[i]]; }, 'Movida', { hecho: i + d, d }) }, flecha(d)))))));
    if (!prog.length) hecho.append($h('li', { class: 'vacio', text: 'Toca las piezas en el orden que creas. Para devolver una, tócala aquí.' }));
    if (!quedan.length) pila.append($h('li', { class: 'vacio', text: 'No quedan piezas.' }));
    if (foco?.pila !== undefined) (pila.querySelectorAll('button')[Math.min(foco.pila, quedan.length - 1)] || hecho.querySelector('button'))?.focus({ preventScroll: true });
    if (foco?.hecho !== undefined) { const f = hecho.children[foco.hecho]; (foco.d ? f?.querySelectorAll('.icono')[foco.d < 0 ? 0 : 1] : f?.querySelector('button'))?.focus({ preventScroll: true }); }
  };
  const mueve = (f, que, foco) => { f(); mala = 0; pinta(foco); voz.textContent = `${que}. Llevas ${prog.length} ${prog.length === 1 ? 'línea' : 'líneas'}.`; cambia(prog); };
  pinta();
  return { caja: $h('div', { class: 'puzle cm-s-taller' + (Math.max(...lineas.map(l => l.length)) > 38 ? ' largas' : '') }, $h('div', {}, $h('h4', { text: 'Piezas' }), pila), $h('div', {}, $h('h4', { text: 'Tu programa' }), hecho), voz), valor: () => prog.join('\n') + '\n', pon(ls) { prog = ls; mala = 0; pinta(); cambia(prog); }, marca(n) { mala = n; pinta(); } };
}

/* ───────────── la sección entera ───────────── */
/* paso(id) da lo guardado de un paso: { c: lo que ha escrito, b: lo que ya pasó, p: pistas }. guarda() lo apunta.
   piezas() son sus funciones de otras misiones. alResolver(primera) avisa cuando la misión queda completa. */
function verPrograma(m, { paso: de, guarda, piezas, faltan, alResolver, alCambiar }) {
  const P = m.programa, pasos = P.pasos, hecho = p => !!de(p.id).b, programables = pasos.filter(p => p.tipo !== 'adivina');
  const escalones = $h('ol', { class: 'escalones', 'aria-label': 'Pasos' }), sitio = $h('div', { class: 'paso' }), remate = $h('div', { class: 'remate', hidden: true }), va = comoVaPython(); let limpiezas = [], ahora = null, quitaRemate = null;
  const cierra = () => { limpiezas.forEach(f => f()); limpiezas = []; };
  const anteriores = p => p.tipo === 'adivina' ? pasos.slice(0, pasos.indexOf(p)).filter(x => x.tipo !== 'adivina') : programables.slice(0, programables.indexOf(p));
  /* Un paso solo espera a los que de verdad usa: los que definen algún nombre que aparece en él, y los que estos necesiten. */
  const define = x => [...((x.codigo || '') + '\n' + (x.lineas || []).join('\n')).matchAll(/^(?:def|class) (\w+)|^([A-Z]+) =/gm)].map(m => m[1] || m[2]);
  const usa = p => { const t = [p.codigo, ...(p.lineas || []), ...(p.tienes || []), p.ayuda, ...(p.casos || []).flatMap(c => [c.antes, c.llama])].join('\n'); return anteriores(p).filter(x => x.id === p.desde || define(x).some(n => new RegExp('\\b' + n + '\\b').test(t))); };
  const pendiente = p => { if (p.tipo === 'adivina') return null; const hay = new Set(), mira = x => usa(x).forEach(y => { if (!hay.has(y)) { hay.add(y); mira(y); } }); mira(p); return programables.find(x => hay.has(x) && !hecho(x)); };
  const siguienteDe = p => pasos.slice(pasos.indexOf(p) + 1).find(x => !hecho(x)) || pasos.find(x => !hecho(x));
  const pintaEscalones = () => escalones.replaceChildren(...pasos.map((p, i) => $h('li', { class: hecho(p) ? 'si' : '' }, $h('button', { type: 'button', 'aria-current': p === ahora ? 'step' : null, 'aria-label': `Paso ${i + 1}, ${VERBO[p.tipo].toLowerCase()}: ${p.titulo}${hecho(p) ? ' (hecho)' : ''}`, onclick: () => abre(p, true) }, $h('b', {}, hecho(p) ? icono('bien') : String(i + 1)), $h('span', { text: VERBO[p.tipo] })))));

  function resuelto(p, codigo) {
    const d = de(p.id), primera = !hecho(p), entera = pasos.every(hecho); d.b = codigo.slice(0, 20000); d.tb = Date.now(); guarda(); pintaEscalones();
    if (pasos.every(hecho)) { alResolver(!entera); remata(); }
    return primera;
  }

  /* El premio: su propio código, dibujado. */
  async function remata() {
    quitaRemate?.(); quitaRemate = null; const R = P.remate; if (!R || faltan.length || !pasos.every(hecho)) { remate.hidden = true; return; }
    const caja = $h('div', { class: 'juguete' }), frase = $h('p', { class: 'nota', text: 'Ejecutando tu código…' }); remate.hidden = false; remate.replaceChildren($h('h3', { text: R.titulo }), $h('p', { html: R.texto }), caja); caja.append(frase);
    const calcula = async (entrada = null) => { const r = await python.calcular({ previo: [P.datos, P.ejemplos, ...programables.map(p => de(p.id).b)].filter(Boolean), piezas: piezas(), ayuda: [P.ayuda, ...programables.map(p => p.ayuda)].filter(Boolean).join('\n'), expresion: R.codigo, entrada }); if (r.error) throw new Error(r.error.que); return r.valor; };
    try { const primero = R.entrada === undefined ? await calcula() : (await python.prepara(), null); if (!caja.isConnected) return; caja.replaceChildren(); quitaRemate = REMATES[R.tipo || m.id](caja, { valor: primero, calcula, R }); }
    catch (e) { frase.textContent = 'No he podido ejecutarlo: ' + e.message; }
  }

  function abre(p, mueve) {
    cierra(); ahora = p; pintaEscalones(); python.prepara();
    const i = pasos.indexOf(p), D = () => de(p.id), antes = pendiente(p);
    const h = $h('h3', { tabindex: '-1' }, $h('span', { class: 'verbo', text: `${i + 1}. ${VERBO[p.tipo]}` }), p.titulo), frase = aviso(), mal = queja(), salida = $h('div', { class: 'imprime', hidden: true }, $h('h4', { text: 'Lo que imprime' }), $h('pre', { class: 'consola', tabindex: '0' }));
    const imprime = t => { salida.hidden = !t; salida.lastChild.textContent = t; };
    const logro = $h('div', { class: 'logro', hidden: true, 'aria-live': 'polite' }), ayuda = $h('div', { class: 'ayuda' });
    const celebra = foco => {
      logro.hidden = !hecho(p); if (logro.hidden) return; const q = siguienteDe(p), b = q && boton(`Siguiente: ${q.titulo}`, () => abre(q, true), 'azul');
      logro.replaceChildren($h('p', { html: p.luego }), b || '');
      if (foco) { if (!tactil() || p.tipo === 'adivina') logro.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'nearest' }); b?.focus({ preventScroll: true }); }
    };

    /* Pistas */
    const lista = $h('ol', { class: 'pistas' }), todas = p.pistas || [], mas = boton('', () => { D().p = Math.min(todas.length, (D().p || 0) + 1); guarda(); pintaPistas(); });
    const pintaPistas = () => { const k = Math.min(todas.length, D().p || 0); lista.replaceChildren(...todas.slice(0, k).map(t => $h('li', { html: t }))); lista.hidden = !k; mas.hidden = k >= todas.length; mas.textContent = k ? `Otra pista (quedan ${todas.length - k})` : 'Dame una pista'; };
    pintaPistas();
    if (p.chuleta?.length) ayuda.append(chuleta(p.chuleta));
    ayuda.append(lista, $h('div', { class: 'fila' }, mas));

    const base = { previo: [P.datos, P.ejemplos, ...anteriores(p).map(x => de(x.id).b)].filter(Boolean), piezas: piezas() }, cabeza = [h, $h('p', { class: 'pide', html: p.pide })];
    if (p.formula) cabeza.push($h('pre', { class: 'formula', tabindex: '0', text: p.formula }));
    if (p.maquina) cabeza.push(maquina(p.maquina));
    if (p.tienes) cabeza.push($h('p', { class: 'tienes' }, 'Ya puedes usar ', listaDeCodigos(p.tienes), '.'));

    if (p.tipo === 'adivina') {
      const campo = $h('input', { type: 'text', id: 'adivina', ...LITERAL, enterkeyhint: 'go', onfocus: () => campo.select(), value: hecho(p) ? D().c || '' : '' }); let intentos = 0, viendo = false;
      const mira = boton('Ejecutarlo y mirar', async () => { const r = await python.correr({ ...base, codigo: p.codigo }).catch(() => null); if (r) imprime(r.salida); }); mira.hidden = true;
      const forma = $h('form', { class: 'fila adivina', onsubmit: async e => {
        e.preventDefault(); if (viendo) return; if (!campo.value.trim()) return frase.dice('Escribe lo que crees que sale.');
        viendo = true; frase.dice(python.estado === 'listo' ? '' : 'Espero a que Python esté listo…');
        try {
          const r = await python.adivinar({ ...base, codigo: p.codigo, respuesta: recta(campo.value) });
          if (ahora !== p) return;
          if (r.ok) { D().c = campo.value.slice(0, 200); D().tc = Date.now(); resuelto(p, '1'); frase.dice('¡Eso es!', 'bien'); imprime(r.salida); celebra(true); }
          else { intentos++; frase.dice(intentos < 2 ? 'No es eso. Ve línea a línea y apunta en un papel cuánto vale cada cosa.' : 'Tampoco. Si quieres, ejecútalo, mira lo que sale y busca por qué.', 'mal'); mira.hidden = intentos < 2; if (tactil()) { campo.blur(); aLaVista(frase); } else campo.select(); }
        } catch { frase.dice('No he podido ejecutarlo. Prueba otra vez.', 'mal'); }
        viendo = false;
      } }, $h('label', { for: 'adivina', text: p.pregunta || '¿Qué imprime?' }), campo, $h('button', { class: 'boton azul', text: 'Comprobar' }), mira);
      sitio.replaceChildren(...cabeza, codigoFijo(p.codigo), forma, frase, salida, logro, ayuda);
    } else {
      const tabla = tablaDeCasos(p.casos), sitioEditor = $h('div', { class: 'editor espera' }); let ed = null, corriendo = false, callado = true;
      const inicio = () => p.desde && de(p.desde).b ? de(p.desde).c || de(p.desde).b : p.tipo === 'ordena' ? '' : (p.codigo ?? pasos.find(x => x.id === p.desde).codigo).replace(/\n*$/, '\n') + (p.prueba ? `\n\n# Para probar por tu cuenta: pulsa «Solo ejecutar».\nprint(${p.prueba})\n` : '');
      const lanza = async comprobar => { ed?.suelta?.(); await corre(comprobar); if (tactil()) aLaVista((comprobar ? [mal.caja, tabla.caja.querySelector('.no'), logro, frase] : [mal.caja, salida, frase]).find(n => n && !n.hidden)); };
      const corre = async comprobar => {
        if (corriendo || !ed) return; if (antes) return frase.dice(`Antes termina el paso ${pasos.indexOf(antes) + 1}: este lo usa.`, 'mal');
        corriendo = true; correr.disabled = probar.disabled = true; ed.marca(0); mal.dice(null); imprime(''); frase.dice(python.estado === 'listo' ? 'Ejecutando…' : 'Espero a que Python esté listo…'); if (comprobar) tabla.limpia();
        const codigo = ed.valor(); let r;
        try { r = await python.correr({ ...base, codigo, ayuda: [P.ayuda, p.ayuda].filter(Boolean).join('\n'), casos: comprobar ? p.casos.map(({ antes, llama, sale, margen, error, mal }) => ({ antes, llama, sale, margen, error, mal })) : [] }); } catch { r = null; }
        corriendo = false; correr.disabled = probar.disabled = false; if (ahora !== p) return;
        if (!r) return frase.dice('Python no ha contestado. Prueba otra vez.', 'mal');
        const roto = r.error || r.casos.find(c => c.error)?.error; imprime(r.salida.trimEnd()); frase.dice('');
        if (comprobar) tabla.pon(r.casos); if (roto) { ed.marca(roto.linea); mal.dice(roto); }
        if (!comprobar) return roto || r.salida ? null : frase.dice('Se ha ejecutado sin errores, pero no imprime nada. Usa print(…) para ver un valor.');
        const bien = r.casos.filter(c => c.ok).length; if (r.error) return;
        if (bien < p.casos.length) return frase.dice(`${bien} de ${p.casos.length}. ${roto ? '' : 'Fíjate en la primera fila en rojo.'}`);
        D().c = codigo.slice(0, 20000); D().tc = Date.now(); const primera = resuelto(p, r.limpio || codigo); frase.dice(p.casos.length > 1 ? `¡Las ${p.casos.length} salen!` : '¡Sale!', 'bien'); celebra(primera);
      };
      const correr = boton('Comprobar', () => lanza(true), 'azul'), probar = boton('Solo ejecutar', () => lanza(false)); probar.hidden = p.tipo === 'ordena';
      let seguro = 0; const cero = boton('Empezar de cero', () => {
        if (!seguro) { cero.textContent = '¿Borrar lo que llevas?'; seguro = setTimeout(() => { seguro = 0; cero.textContent = 'Empezar de cero'; }, 3500); return; }
        clearTimeout(seguro); seguro = 0; cero.textContent = 'Empezar de cero'; ed?.pon(p.tipo === 'ordena' ? [] : inicio()); tabla.limpia(); mal.dice(null); imprime(''); ed?.marca(0); frase.dice('');
      }); limpiezas.push(() => clearTimeout(seguro));
      let reloj = 0; const apunta = v => { if (callado) return; if (p.tipo !== 'ordena') ed?.marca(0); D().c = v.slice(0, 20000); D().tc = Date.now(); clearTimeout(reloj); reloj = setTimeout(() => { reloj = 0; guarda(); alCambiar?.(); }, 500); };
      const yaMismo = () => { if (reloj) { clearTimeout(reloj); reloj = 0; guarda(); } }, alOcultar = () => { if (document.hidden) yaMismo(); };
      document.addEventListener('visibilitychange', alOcultar); limpiezas.push(yaMismo, () => document.removeEventListener('visibilitychange', alOcultar));
      sitio.replaceChildren(...cabeza,
        antes ? $h('p', { class: 'dependencia' }, `Este paso usa lo que haces en el paso ${pasos.indexOf(antes) + 1}. `, $h('button', { type: 'button', class: 'enlace', text: `Ir a «${antes.titulo}»`, onclick: () => abre(antes, true) })) : '',
        sitioEditor, $h('div', { class: 'fila' }, correr, probar, cero), p.tipo === 'ordena' ? '' : $h('p', { class: 'nota tecla', text: 'Ctrl+Intro comprueba. Esc sale del editor.' }), frase, mal.caja, salida, logro, tabla.caja, ayuda);
      if (hecho(p)) tabla.bien();
      if (p.tipo === 'ordena') { ed = rompecabezas(p.lineas, (D().c || '').split('\n'), prog => apunta(prog.join('\n'))); sitioEditor.replaceWith(ed.caja); callado = false; }
      else Promise.race([cargaEditor(), new Promise(r => setTimeout(r, 3000))]).then(() => {
        if (ahora !== p || !sitioEditor.isConnected) return; ed = editor(D().c ?? inicio(), { etiqueta: `Tu código: ${p.titulo}`, ejecuta: () => lanza(true), sal: () => correr.focus(), cambia: apunta }); sitioEditor.replaceWith(ed.caja); callado = false;
      });
    }
    celebra(false);
    if (mueve) { h.focus({ preventScroll: true }); escalones.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }); }
  }

  const caja = $h('section', { class: 'parte programa' }, $h('h2', { tabindex: '-1', text: 'Programa' }), $h('p', { html: P.texto }),
    P.puente && $h('table', { class: 'puente' + (P.puente.some(([, b]) => b.length > 22) ? ' largo' : '') }, $h('thead', {}, $h('tr', {}, (P.columnas || ['En el juego', 'En Python']).map(t => $h('th', { text: t })))), $h('tbody', {}, P.puente.map(([a, b]) => $h('tr', {}, $h('td', { text: a }), $h('td', {}, $h('code', { text: b })))))),
    (P.datos || P.ejemplos) && $h('details', { class: 'chuleta' }, $h('summary', { text: 'Código que ya viene hecho' }), $h('div', { class: 'recetas' }, codigoFijo([P.datos, P.ejemplos].filter(Boolean).map(x => x.trim()).join('\n\n')))),
    faltan.length > 0 && $h('p', { class: 'dependencia' }, 'Esta misión usa código tuyo que aún no existe. Resuelve antes: ', faltan.map((x, i) => [i ? ', ' : '', $h('a', { href: '#' + x.id, text: x.titulo })]), '.'),
    escalones, va.caja, sitio, remate);
  abre(pasos.find(p => !hecho(p)) || pasos[pasos.length - 1]); remata();
  return { caja, quita: () => { cierra(); va.quita(); quitaRemate?.(); } };
}
