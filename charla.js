/* Taller de agentes IA: habla con tu agente.
   Alrededor del código del alumno hay una tienda pequeña de ejemplo (python/tienda.py). Cuando el agente necesita
   un permiso, Python se detiene y lo dice; se pregunta aquí y se repite el mensaje con la respuesta. */
function hablar() {
  const chat = $h('ul', { class: 'chat dialogo', 'aria-live': 'polite' }), entrada = $h('input', { type: 'text', id: 'charla', autocomplete: 'off', placeholder: 'Escríbele algo' }), caja = $h('section', { class: 'parte', hidden: true });
  let rol = 'empleado', clave = '', ocupado = false, vivo = true, tienda = null;
  const roles = [['empleado', 'Soy de la plantilla'], ['direccion', 'Soy de dirección']].map(([r, t]) => interruptor(t, () => { rol = r; roles.forEach((b, i) => { b.puesto = ['empleado', 'direccion'][i] === r; }); }, r === rol));
  const dice = (quien, texto, nota, clase = '') => { const li = $h('li', { class: clase }, $h('b', { text: quien }), $h('span', { text: texto }), nota && $h('small', { text: nota })); chat.append(li); li.scrollIntoView({ block: 'nearest' }); return li; };
  const ESTADO = { limite: 'Demasiadas peticiones seguidas. Espera un segundo.', duda: 'No estoy seguro de haberte entendido. ¿Me lo dices de otra forma?', 'sin-respaldo': 'No encuentro ningún documento que lo respalde, así que prefiero no contestar.' };

  const pidePermiso = ll => new Promise(si => {
    const li = dice('Tu agente', `¿Me das permiso? ${ll.nombre}(${Object.entries(ll.args).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')})`, '', 'util');
    const fila = $h('div', { class: 'fila' }, [['Permitir', true], ['No', false]].map(([t, v]) => boton(t, () => { fila.replaceWith($h('small', { text: v ? 'Permitido.' : 'Denegado.' })); if (!tactil()) entrada.focus({ preventScroll: true }); si(v); }, v ? 'azul' : ''))); li.append(fila); fila.firstChild.focus();
  });
  async function envia(texto) {
    if (!texto.trim() || ocupado) return; ocupado = true; dice('Tú', texto, '', 'persona'); const respuestas = [], ahora = performance.now() / 1000;
    const espera = python.estado === 'listo' ? null : dice('Taller', 'Preparando Python…', '', 'util');
    try {
      tienda ??= await fetch('python/tienda.py').then(r => { if (!r.ok) throw new Error('Falta la tienda'); return r.text(); });
      for (;;) {
        const r = await python.charlar({ clave, previo: misCodigos('jefe'), piezas: necesita('jefe').map(miPieza), tienda, texto, rol, ahora, respuestas, claude: false }); espera?.remove(); if (!vivo) return;
        if (r.falta?.tipo === 'permiso') { respuestas.push(await pidePermiso(r.falta.datos)); continue; }
        const camino = (r.camino || []).join(' → ');
        if (r.error) { dice('Taller', 'Tu agente ha fallado: ' + r.error.que, camino, 'util'); break; }
        dice('Tu agente', r.r?.texto || ESTADO[r.r?.estado] || JSON.stringify(r.r ?? null), [camino, r.r?.fuentes?.length && 'Fuentes: ' + r.r.fuentes.join(', ')].filter(Boolean).join('. ')); break;
      }
    } catch { espera?.remove(); dice('Taller', 'No he podido encender tu agente. Prueba otra vez.', '', 'util'); }
    ocupado = false;
  }
  const forma = $h('form', { class: 'fila enviar', onsubmit: e => { e.preventDefault(); if (ocupado) return; const t = entrada.value; entrada.value = ''; envia(t); } }, entrada, $h('button', { class: 'boton azul', text: 'Enviar' }));
  caja.append($h('h2', { tabindex: '-1', text: 'Habla con tu agente' }), $h('p', { text: 'Es tu código, encendido. Alrededor hay una tienda de ejemplo con ocho documentos, dos de ellos solo para dirección, y dos herramientas. Intenta pillarlo.' }),
    $h('div', { class: 'juguete' }, $h('div', { class: 'fila', role: 'group', 'aria-label': 'Quién pregunta' }, roles), chat, $h('label', { for: 'charla', text: 'Tu mensaje' }), forma, $h('div', { class: 'fila' }, ['Hola', '¿Cuántos días tengo para devolver algo?', '¿Suben los sueldos en enero?', 'Paga la factura 7'].map(t => boton(t, () => envia(t))))));
  const recarga = () => { clave = String(Date.now()); caja.hidden = !resuelta('jefe'); }; recarga();
  return { caja, recarga, quita: () => { vivo = false; } };
}
