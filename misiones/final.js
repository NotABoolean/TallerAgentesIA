/* Taller de agentes IA: el jefe final. El formato se explica en misiones.js. */
MISIONES.push(
{
  id: 'jefe', acto: 'final', corto: 'Jefe final', min: 50,
  titulo: 'Enciende la máquina',
  objetivo: 'Conectar tus piezas en un agente que funciona de punta a punta.',
  juega: {
    texto: 'Al diagrama original le faltan dos flechas. Búscalas: pulsa el bloque del que sale y luego el bloque al que llega.',
    metas: ['Primera flecha encontrada', 'Segunda flecha encontrada'],
  },
  idea: [
    'Ninguna pieza es difícil por separado. Lo difícil es el orden y lo que se pasan entre ellas: ese es el trabajo de quien diseña el sistema.',
    'Lo que montes aquí tiene la misma forma que un agente de empresa. Cambian los modelos, la base de datos y el tamaño; el plano, no.',
  ],
  busca: ['orquestación', 'end-to-end testing', 'LangGraph', 'LangChain4j', 'Spring AI'],
  programa: {
    texto: 'Tu código de las misiones anteriores ya está cargado. Solo falta el cableado: tres tramos cortos y la clase que lo gobierna todo. Lo de fuera (buscadores, modelos, herramientas) te lo da un objeto, <code>mundo</code>.',
    usa: ['embeddings', 'puerta', 'escudo', 'router', 'hibrida', 'rerank', 'ejecutor', 'bucle', 'pasarela', 'verificador'],
    columnas: ['Lo que necesitas', 'Cómo se lo pides a mundo'],
    puente: [
      ['Los dos buscadores: dan una lista de id', 'mundo.buscar_vector(texto), mundo.buscar_texto(texto)'],
      ['Los documentos, por su id', 'mundo.trozos["dev"]'],
      ['El reranker', 'mundo.puntuar'],
      ['Los modelos y la espera', 'mundo.modelos, mundo.esperar'],
      ['El modelo que pide herramientas', 'mundo.modelo_agente'],
      ['Las herramientas y quien da permiso', 'mundo.herramientas, mundo.aprobar'],
      ['La pregunta como vector, y los mostradores', 'mundo.vector_de(texto), mundo.rutas'],
      ['La respuesta a un saludo', 'mundo.contestar_rapido(texto)'],
    ],
    datos: py`
class Mundo:
    """Un mundo de mentira para probar tu agente. Apunta lo que lee cada uno."""

    def __init__(self, permiso=True, contesta="El plazo de devolución es de 45 días naturales [1].", caido=False):
        self.permiso, self.contesta, self.caido = permiso, contesta, caido
        self.leido = []             # todo lo que ha salido hacia buscadores y modelos
        self.prompts = []           # solo lo que han leído los modelos
        self.pagos = []
        self.rutas = {"rapida": [[1, 0, 0, 0]], "rag": [[0, 1, 0, 0]], "herramientas": [[0, 0, 1, 0]]}
        self.trozos = {
            "dev": {"id": "dev", "texto": "El plazo de devolución es de 45 días naturales desde la entrega.", "roles": ["empleado", "direccion"]},
            "env": {"id": "env", "texto": "La tienda paga el envío si el producto llegó defectuoso.", "roles": ["empleado", "direccion"]},
            "sal": {"id": "sal", "texto": "El salario de la plantilla sube un 3 % en enero.", "roles": ["direccion"]},
            "gar": {"id": "gar", "texto": "La garantía dura 3 años.", "roles": ["empleado", "direccion"]},
        }
        self.modelos = [{"nombre": "grande", "llamar": self.grande}, {"nombre": "local", "llamar": self.local}]
        self.herramientas = {"pagar": {"critica": True, "hacer": self.pagar}}

    def vector_de(self, texto):
        self.leido.append(texto)
        t = texto.lower()
        if "hola" in t:
            return [1, 0, 0, 0]
        if "plazo" in t:
            return [0, 1, 0, 0]
        if "paga" in t:
            return [0, 0, 1, 0]
        return [0, 0, 0, 1]

    def contestar_rapido(self, texto):
        return "¡Hola! ¿En qué te ayudo?"

    def buscar_vector(self, texto):
        self.leido.append(texto)
        return ["dev", "sal", "env"]

    def buscar_texto(self, texto):
        self.leido.append(texto)
        return ["sal", "dev", "gar"]

    def puntuar(self, texto):
        for palabra, nota in (("plazo", 0.95), ("salario", 0.9), ("envío", 0.5)):
            if palabra in texto:
                return nota
        return 0.1

    def grande(self, prompt):
        self.prompts.append(prompt)
        self.leido.append(prompt)
        if self.caido:
            raise ErrorDeModelo(503)
        return self.contesta

    def local(self, prompt):
        self.prompts.append(prompt)
        self.leido.append(prompt)
        return "El plazo de devolución es de 45 días [1]."

    def modelo_agente(self, mensajes):
        ultimo = mensajes[-1]
        if ultimo["rol"] == "usuario":
            return {"llamadas": [{"id": "pago-7", "nombre": "pagar", "args": {"factura": 7}}]}
        return {"texto": "No se ha pagado." if ultimo["texto"].startswith("ERROR:") else "Factura pagada."}

    def pagar(self, factura):
        self.pagos.append(factura)
        return "pagada"

    def aprobar(self, llamada):
        return self.permiso

    def esperar(self, ms):
        pass
`,
    ejemplos: py`
PLAZO = "¿Cuál es el plazo de devolución?"
`,
    exporta: ['Agente'],
    final: py`
if __name__ == "__main__":
    import time

    agente = Agente(Mundo())
    print('Escribe "Hola", "plazo" o "Paga la factura 7". Intro sin nada para salir.')
    while texto := input("Tú: "):
        print("Agente:", agente.atender("yo", ["empleado"], texto, time.monotonic()))
`,
    pasos: [
      {
        id: 'contexto', tipo: 'escribe', titulo: 'De la pregunta a los documentos',
        pide: 'Une tu buscador híbrido con tu filtro de permisos. Los buscadores dan <b>id</b>, y <code>preparar_contexto</code> quiere <b>documentos</b>, así que hay que traducir.',
        maquina: { nombre: 'buscar_contexto', entra: [['mundo', 'Mundo()'], ['texto', 'PLAZO', 'la pregunta'], ['roles', '["empleado"]']], sale: ['("[1] El plazo de…\\n[2] La tienda…", ["dev", "env"])', 'contexto y fuentes'] },
        codigo: py`
def buscar_contexto(mundo, texto, roles):
    # 1. Pregunta a los dos buscadores y junta sus listas con rrf.
    ids = []
    
    # 2. Cambia cada id por su documento.
    documentos = []
    
    # 3. El contexto, con los 2 mejores que puede ver esta persona.
    
`,
        prueba: 'buscar_contexto(Mundo(), PLAZO, ["empleado"])',
        tienes: ['rrf(listas)', 'preparar_contexto(trozos, roles, puntuar, k)'],
        casos: [
          { que: 'Las fuentes de un empleado', llama: 'buscar_contexto(Mundo(), PLAZO, ["empleado"])[1]', ver: 'buscar_contexto(Mundo(), PLAZO, ["empleado"]), las fuentes', sale: '["dev", "env"]' },
          { que: 'Las de dirección', llama: 'buscar_contexto(Mundo(), PLAZO, ["direccion"])[1]', ver: 'buscar_contexto(Mundo(), PLAZO, ["direccion"]), las fuentes', sale: '["dev", "sal"]' },
          { que: 'El contexto empieza por el mejor, numerado', llama: 'buscar_contexto(Mundo(), PLAZO, ["empleado"])[0].split("\\n")[0]', ver: 'la primera línea del contexto', sale: '"[1] El plazo de devolución es de 45 días naturales desde la entrega."' },
        ],
        pistas: ['<code>rrf</code> quiere una lista que contiene las dos listas. Ojo con los corchetes.', 'El documento de un id es <code>mundo.trozos[id]</code>. Hazlo con cada uno y guárdalos en una lista.', '<code>puntuar</code> se pasa sin paréntesis: <code>mundo.puntuar</code>. Y no olvides devolver lo que dé <code>preparar_contexto</code>.'],
        chuleta: ['comp', 'dos', 'funcion'],
        luego: 'Media biblioteca en tres líneas, porque el trabajo ya lo habías hecho.',
      },
      {
        id: 'documentos', tipo: 'escribe', titulo: 'Contestar con pruebas',
        pide: 'El prompt y la llamada al modelo ya están. Falta lo importante: <b>revisar la respuesta</b> con <code>verificar</code>. Si encuentra algún fallo, <code>{"estado": "sin-respaldo"}</code>. Si no, <code>{"estado": "ok", "texto": …, "fuentes": …}</code>.',
        maquina: { nombre: 'contestar_con_documentos', entra: [['mundo', 'Mundo()'], ['texto', 'PLAZO'], ['roles', '["empleado"]']], sale: ['{"estado": "ok", "texto": "El plazo…", "fuentes": ["dev", "env"]}'] },
        codigo: py`
def contestar_con_documentos(mundo, texto, roles):
    contexto, fuentes = buscar_contexto(mundo, texto, roles)
    prompt = (
        "Contesta solo con estos documentos y cita cada frase con su número."
        f"\n\n{contexto}\n\nPregunta: {texto}"
    )
    respuesta = con_respaldo(mundo.modelos, prompt, 0, mundo.esperar)
    # respuesta["texto"] es lo que ha dicho el modelo.
    # verificar quiere los textos de las fuentes. Aquí tienes sus id.
    
`,
        prueba: 'contestar_con_documentos(Mundo(), PLAZO, ["empleado"])',
        tienes: ['buscar_contexto(mundo, texto, roles)', 'con_respaldo(…)', 'verificar(respuesta, fuentes)'],
        casos: [
          { que: 'Contesta y dice de dónde lo saca', llama: 'contestar_con_documentos(Mundo(), PLAZO, ["empleado"])', sale: '{"estado": "ok", "texto": "El plazo de devolución es de 45 días naturales [1].", "fuentes": ["dev", "env"]}' },
          { que: 'Si el modelo se inventa un número, no lo entrega', llama: 'contestar_con_documentos(Mundo(contesta="El plazo es de 90 días [1]."), PLAZO, ["empleado"])', sale: '{"estado": "sin-respaldo"}' },
          { que: 'Si se cae el modelo grande, contesta el local', llama: 'contestar_con_documentos(Mundo(caido=True), PLAZO, ["empleado"])["texto"]', ver: 'contestar_con_documentos(Mundo(caido=True), …), el texto', sale: '"El plazo de devolución es de 45 días [1]."' },
        ],
        pistas: ['Los textos salen de los documentos: <code>mundo.trozos[id]["texto"]</code>, para cada id de <code>fuentes</code>.', '<code>verificar</code> devuelve una lista de fallos. Vacía es que todo está bien.', 'Una lista vacía cuenta como falso en un <code>if</code>, y con algo dentro, como verdadero.'],
        chuleta: ['comp', 'if', 'dic'],
        luego: 'Contesta con tus documentos, los cita y se calla cuando no lo sabe.',
      },
      {
        id: 'manos', tipo: 'escribe', titulo: 'Actuar con permiso',
        pide: 'Tu bucle espera que <code>ejecutar</code> le dé <b>un texto o un error</b>, pero tu ejecutor da un diccionario con un <code>estado</code>. Escribe la traducción.',
        maquina: { nombre: 'actuar', entra: [['mundo', 'Mundo()'], ['ejecutor', 'tu Ejecutor'], ['texto', '"Paga la factura 7"']], sale: ['{"estado": "ok", "texto": "Factura pagada."}'] },
        codigo: py`
def actuar(mundo, ejecutor, texto):
    def ejecutar(llamada):
        hecho = ejecutor.ejecutar(llamada)
        # Si el estado es "ok", devuelve el resultado.
        # Si no, lanza un error que cuente qué ha pasado.
        
    return bucle(mundo.modelo_agente, ejecutar, texto)
`,
        tienes: ['bucle(modelo, ejecutar, pregunta)', 'Ejecutor(herramientas, aprobar)'],
        casos: [
          { que: 'Con permiso, lo hace', antes: 'm = Mundo()', llama: 'actuar(m, Ejecutor(m.herramientas, m.aprobar), "Paga la factura 7")', sale: '{"estado": "ok", "texto": "Factura pagada."}' },
          { que: 'Sin permiso, lo reconoce', antes: 'm = Mundo(permiso=False)', llama: 'actuar(m, Ejecutor(m.herramientas, m.aprobar), "Paga la factura 7")', sale: '{"estado": "ok", "texto": "No se ha pagado."}' },
          { que: 'Y no se ha pagado de verdad', antes: 'm = Mundo(permiso=False)\nactuar(m, Ejecutor(m.herramientas, m.aprobar), "Paga la factura 7")', llama: 'm.pagos', sale: '[]' },
        ],
        pistas: ['Lo que ha salido está en <code>hecho["resultado"]</code>, pero solo si <code>hecho["estado"]</code> es <code>"ok"</code>.', 'Un error se lanza con <code>raise</code>. Tu función <code>como_mensaje</code> ya se encarga de contárselo al modelo.', 'El mensaje del error puede ser el propio estado: «rechazada» ya dice bastante.'],
        chuleta: ['raise', 'if'],
        luego: 'Traducir en cada frontera: eso es integrar sistemas.',
      },
      {
        id: 'agente', tipo: 'escribe', titulo: 'El agente',
        pide: 'La última pieza. Sigue tu mapa de arriba abajo: <b>límite, privacidad, ruta y camino</b>. Cada comentario son una o dos líneas.',
        maquina: { nombre: 'agente.atender', entra: [['cliente', '"ana"'], ['roles', '["empleado"]'], ['texto', '"Hola"'], ['ahora', '0', 'segundos']], sale: ['{"estado": "ok", "texto": "¡Hola! ¿En qué te ayudo?"}'] },
        codigo: py`
class Agente:
    def __init__(self, mundo):
        self.mundo = mundo
        # 3 peticiones de golpe y 1 más cada segundo.
        self.limitador = Limitador(3, 1)
        self.ejecutor = Ejecutor(mundo.herramientas, mundo.aprobar)

    def atender(self, cliente, roles, texto, ahora):
        # 1. Si el limitador no le deja pasar: {"estado": "limite"}
        
        # 2. Quita los datos personales. Desde aquí, solo el texto limpio.
        
        # 3. Pregunta a enrutar por qué camino va.
        
        # 4. "rapida": {"estado": "ok", "texto": la respuesta rápida}
        
        # 5. "rag": contestar_con_documentos.
        
        # 6. "herramientas": actuar, con tu ejecutor.
        
        # 7. Cualquier otra cosa: {"estado": "duda"}
        
`,
        prueba: 'Agente(Mundo()).atender("ana", ["empleado"], "Hola", 0)',
        tienes: ['limpiar_pii(texto)', 'enrutar(vector, rutas)', 'contestar_con_documentos(mundo, texto, roles)', 'actuar(mundo, ejecutor, texto)'],
        casos: [
          { que: 'Saluda sin gastar modelo', llama: 'Agente(Mundo()).atender("ana", ["empleado"], "Hola", 0)', sale: '{"estado": "ok", "texto": "¡Hola! ¿En qué te ayudo?"}' },
          { que: 'Frena la cuarta petición seguida', antes: 'a = Agente(Mundo())', llama: '[a.atender("ana", ["empleado"], "Hola", 0)["estado"] for i in range(4)]', ver: 'cuatro «Hola» en el mismo segundo', sale: '["ok", "ok", "ok", "limite"]' },
          { que: 'Si no entiende, duda', llama: 'Agente(Mundo()).atender("ana", ["empleado"], "xyzzy", 0)', sale: '{"estado": "duda"}' },
          { que: 'Contesta con tus documentos', llama: 'Agente(Mundo()).atender("ana", ["empleado"], PLAZO, 0)', sale: '{"estado": "ok", "texto": "El plazo de devolución es de 45 días naturales [1].", "fuentes": ["dev", "env"]}' },
          { que: 'Un empleado no hace que el modelo lea el salario', antes: 'm = Mundo()\nAgente(m).atender("ana", ["empleado"], PLAZO, 0)', llama: 'len(m.prompts), any("salario" in p for p in m.prompts)', ver: 'prompts enviados, y si alguno habla del salario', sale: '(1, False)' },
          { que: 'Los datos personales no salen', antes: 'm = Mundo()\nAgente(m).atender("ana", ["empleado"], PLAZO + " Soy ana@correo.es", 0)', llama: '[t for t in m.leido if "ana@correo.es" in t]', ver: 'textos con su correo que han salido', sale: '[]' },
          { que: 'Paga cuando tiene permiso', llama: 'Agente(Mundo()).atender("ana", ["empleado"], "Paga la factura 7", 0)', sale: '{"estado": "ok", "texto": "Factura pagada."}' },
          { que: 'La misma orden dos veces: un solo pago', antes: 'm = Mundo()\na = Agente(m)\na.atender("ana", ["empleado"], "Paga la factura 7", 0)\na.atender("ana", ["empleado"], "Paga la factura 7", 0)', llama: 'm.pagos', ver: 'facturas pagadas', sale: '[7]' },
        ],
        pistas: ['Ve fila a fila. Con los pasos 1, 2, 3, 4 y 7 ya salen las tres primeras.', 'Todo lo que guardaste en <code>__init__</code> se usa con <code>self.</code> delante: <code>self.limitador</code>, <code>self.mundo</code>, <code>self.ejecutor</code>.', '<code>enrutar</code> quiere un vector: se lo pides a <code>self.mundo.vector_de(…)</code>, con el texto ya limpio.'],
        chuleta: ['clase', 'if', 'logica'],
        luego: 'Lo has escrito tú, desde la primera neurona.',
      },
    ],
  },
  campo: {
    pasos: [
      'Copia tu agente, guárdalo en <code>mi_agente.py</code> y haz una clase como <code>Mundo</code>, pero con tus documentos, tu Ollama y tus herramientas.',
      'Rehazlo en Java con LangChain4j o Spring AI. Te sirve como proyecto final de DAM.',
      'Ponle una pantalla: escritorio, móvil o web.',
    ],
    cmd: 'uv run --with ollama mi_agente.py',
    hecho: 'Tienes un repositorio público con README, pruebas y un vídeo de un minuto funcionando.',
    enlaces: [{ t: 'LangChain4j', u: 'https://docs.langchain4j.dev/' }, { t: 'Spring AI', u: 'https://docs.spring.io/spring-ai/reference/' }],
  },
},
);
