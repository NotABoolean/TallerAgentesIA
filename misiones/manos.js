/* Taller de agentes IA: misiones de «Las manos». El formato se explica en misiones.js. */
MISIONES.push(
{
  id: 'herramientas', acto: 'manos', corto: 'Herramientas', min: 30,
  titulo: 'Tú eres el modelo',
  objetivo: 'Entender qué es de verdad el function calling.',
  juega: {
    texto: 'Te llegan tres peticiones y un catálogo de herramientas. Escribe la llamada que haría el modelo. Si ninguna herramienta sirve, dilo.',
    metas: ['3 de 3 bien resueltas'],
  },
  idea: [
    'Un LLM no ejecuta nada: escribe un JSON que dice «me gustaría llamar a esto con estos datos». Quien lo ejecuta es tu código.',
    'Por eso se valida siempre. Y por eso importa tanto describir bien cada herramienta: es lo único que el modelo sabe de ella. <b>MCP</b> es un estándar para compartirlas entre aplicaciones.',
  ],
  busca: ['function calling', 'JSON Schema', 'MCP', 'OWASP LLM05'],
  programa: {
    texto: 'Un modelo se equivoca y a veces se inventa datos. Vas a escribir el control que revisa cada llamada antes de ejecutar nada.',
    puente: [
      ['Los datos que escribías tú', 'args = {"empleado": "Lucía", "horas": 6}'],
      ['El catálogo', 'esquema, con las reglas de cada dato'],
      ['Un dato mal puesto', '{"horas": "tipo"}'],
    ],
    ejemplos: py`
TURNO = {
    "properties": {
        "empleado": {"type": "string"},
        "dia": {"type": "string", "enum": ["lunes", "viernes"]},
        "horas": {"type": "integer", "minimum": 0, "maximum": 12},
        "precio": {"type": "number"},
        "nocturno": {"type": "boolean"},
    },
    "required": ["empleado", "dia", "horas"],
}
`,
    exporta: ['validar'],
    pasos: [
      {
        id: 'cero', tipo: 'adivina', titulo: '¿Han llegado las horas?',
        pide: 'Alguien ha pedido un turno de cero horas. <b>¿Qué frase imprime?</b>',
        codigo: py`
datos = {"horas": 0}

if datos["horas"]:
    print("hay horas")
else:
    print("faltan horas")`,
        pistas: ['En un <code>if</code>, el 0 cuenta como falso. También un texto vacío, una lista vacía y <code>None</code>.'],
        chuleta: ['if'],
        luego: 'Pero sí habían llegado: eran cero. Para saber si un dato está, se pregunta <code>"horas" in datos</code>.',
      },
      {
        id: 'tipo', tipo: 'escribe', titulo: '¿Es del tipo correcto?',
        pide: 'La primera pregunta ya está hecha. Añade las <b>tres que faltan</b>: <code>"boolean"</code>, <code>"integer"</code> (sin decimales) y <code>"number"</code> (con o sin ellos).',
        maquina: { nombre: 'tipo_correcto', entra: [['valor', '"6"'], ['tipo', '"integer"']], sale: ['False'], amano: 'lleva comillas: es un texto con un 6 dentro, no un número' },
        codigo: py`
def tipo_correcto(valor, tipo):
    if tipo == "string":
        return isinstance(valor, str)
    
    return False
`,
        prueba: 'tipo_correcto("6", "integer")',
        casos: [
          { que: 'Un texto', llama: 'tipo_correcto("Lucía", "string")', sale: 'True' },
          { que: 'Un entero', llama: 'tipo_correcto(6, "integer")', sale: 'True' },
          { que: 'Un 6 entre comillas no es un entero', llama: 'tipo_correcto("6", "integer")', sale: 'False' },
          { que: 'Dos y medio tampoco', llama: 'tipo_correcto(2.5, "integer")', sale: 'False' },
          { que: 'Pero sí es un número', llama: 'tipo_correcto(2.5, "number")', sale: 'True' },
          { que: 'Y un entero también es un número', llama: 'tipo_correcto(3, "number")', sale: 'True' },
          { que: 'Verdadero o falso', llama: 'tipo_correcto(False, "boolean")', sale: 'True' },
          { que: 'True no vale como entero', llama: 'tipo_correcto(True, "integer")', sale: 'False', mal: 'Para Python, True es también un entero. Hay que descartarlo antes.' },
        ],
        pistas: ['Copia la forma de la primera pregunta. Los tipos de Python son <code>int</code>, <code>float</code> y <code>bool</code>.', 'Para «number» valen dos tipos. En la chuleta está cómo preguntar por dos a la vez.', 'Para la última fila: si el valor es un <code>bool</code>, solo puede valer cuando el tipo pedido es «boolean». ¿Dónde pones esa pregunta para que se haga primero?'],
        chuleta: ['tipos', 'logica'],
        luego: 'Que <code>True</code> cuente como un 1 es una trampa clásica de Python. Tú ya la has esquivado.',
      },
      {
        id: 'valor', tipo: 'escribe', titulo: '¿Está entre los permitidos?',
        pide: 'Un dato puede ser del tipo correcto y aun así no valer. La lista de opciones ya se mira. Añade el <b>mínimo</b> y el <b>máximo</b>, que solo están en algunas reglas.',
        maquina: { nombre: 'valor_permitido', entra: [['valor', '40'], ['regla', '{"minimum": 0, "maximum": 12}']], sale: ['False', 'se pasa'] },
        codigo: py`
def valor_permitido(valor, regla):
    if "enum" in regla and valor not in regla["enum"]:
        return False
    
    return True
`,
        prueba: 'valor_permitido(40, {"minimum": 0, "maximum": 12})',
        casos: [
          { que: 'Una opción de la lista', llama: 'valor_permitido("lunes", {"enum": ["lunes", "viernes"]})', sale: 'True' },
          { que: 'Una que no está', llama: 'valor_permitido("domingo", {"enum": ["lunes", "viernes"]})', sale: 'False' },
          { que: 'Se pasa', llama: 'valor_permitido(40, {"minimum": 0, "maximum": 12})', sale: 'False' },
          { que: 'No llega', llama: 'valor_permitido(-1, {"minimum": 0, "maximum": 12})', sale: 'False' },
          { que: 'El máximo justo sí vale', llama: 'valor_permitido(12, {"minimum": 0, "maximum": 12})', sale: 'True' },
          { que: 'Sin reglas, todo vale', llama: 'valor_permitido(5, {})', sale: 'True' },
        ],
        pistas: ['Cada comprobación tiene la misma forma que la primera: si la regla existe <b>y</b> no se cumple, <code>False</code>.', 'Si te salta un KeyError, estás leyendo una regla sin preguntar antes si está.'],
        chuleta: ['logica', 'dic'],
        luego: 'Un turno de 40 horas ya no llega a ninguna parte.',
      },
      {
        id: 'validar', tipo: 'rellena', titulo: 'El control completo',
        pide: 'Recorre las reglas y apunta <b>qué dato está mal y por qué</b>. Si todo está bien, el diccionario sale vacío. Rellena las tres preguntas.',
        maquina: { nombre: 'validar', entra: [['esquema', 'TURNO'], ['args', '{"empleado": "Lucía", "dia": "domingo"}']], sale: ['{"dia": "valor", "horas": "falta"}', 'los fallos'], amano: 'no se trabaja en domingo y no ha dicho cuántas horas' },
        codigo: py`
def validar(esquema, args):
    errores = {}
    for campo, regla in esquema["properties"].items():
        if campo not in args:
            if campo in esquema["required"]:
                errores[campo] = "falta"
        # Ha llegado, pero no es del tipo que toca.
        elif ___:
            errores[campo] = "tipo"
        # El tipo está bien, pero ese valor no se admite.
        elif ___:
            errores[campo] = "valor"

    for campo in args:
        # Ha llegado algo que no está en el catálogo.
        if ___:
            errores[campo] = "sobra"
    return errores
`,
        prueba: 'validar(TURNO, {"empleado": "Lucía", "dia": "domingo"})',
        tienes: ['tipo_correcto(valor, tipo)', 'valor_permitido(valor, regla)', 'TURNO'],
        casos: [
          { que: 'Todo bien: ningún fallo', llama: 'validar(TURNO, {"empleado": "Lucía", "dia": "viernes", "horas": 6})', sale: '{}' },
          { que: 'Cero horas también es un dato', llama: 'validar(TURNO, {"empleado": "Lucía", "dia": "viernes", "horas": 0})', sale: '{}' },
          { que: 'Un valor que no se admite y un dato que falta', llama: 'validar(TURNO, {"empleado": "Lucía", "dia": "domingo"})', sale: '{"dia": "valor", "horas": "falta"}' },
          { que: 'Un tipo equivocado', llama: 'validar(TURNO, {"empleado": "Lucía", "dia": "viernes", "horas": "6"})', sale: '{"horas": "tipo"}' },
          { que: 'Un dato inventado', llama: 'validar(TURNO, {"empleado": "Lucía", "dia": "viernes", "horas": 6, "sueldo": 9999})', sale: '{"sueldo": "sobra"}' },
        ],
        pistas: ['En cada vuelta tienes <code>campo</code> (su nombre) y <code>regla</code> (lo que se le pide). El valor que ha llegado es <code>args[campo]</code>.', 'Los dos primeros huecos usan tus dos funciones con un <code>not</code> delante.', 'El tipo que se pide está en <code>regla["type"]</code>. Y los campos que existen son las claves de <code>esquema["properties"]</code>.'],
        chuleta: ['logica', 'items', 'dic'],
        luego: 'Entre el modelo y tu base de datos hay ahora una puerta con llave.',
      },
    ],
  },
  campo: {
    pasos: [
      'Escribe una herramienta real, como una función que cuente los ficheros de una carpeta.',
      'Pásasela a tu modelo en el parámetro <code>tools</code> de <code>ollama.chat</code>. Para esto rinde mejor el de 8b.',
      'Valida la llamada, ejecútala y devuélvele el resultado.',
    ],
    cmd: 'docker exec ollama ollama pull qwen3:8b\nuv run --with ollama herramientas.py',
    hecho: 'Le preguntas cuántos ficheros hay y contesta el número de verdad.',
    enlaces: [{ t: 'Ollama: tool calling', u: 'https://docs.ollama.com/capabilities/tool-calling' }, { t: 'Model Context Protocol', u: 'https://modelcontextprotocol.io/' }],
  },
},
{
  id: 'ejecutor', acto: 'manos', corto: 'Ejecutor', min: 35,
  titulo: 'El freno de mano',
  objetivo: 'Que tu agente actúe sin poder liarla.',
  juega: {
    texto: 'Estas son las ocho acciones que el agente quiere ejecutar hoy. Decide en qué casos debe pedir permiso a una persona.',
    metas: ['0 desastres y 3 interrupciones como mucho'],
  },
  idea: [
    '<b>Human-in-the-loop</b>: lo irreversible y lo caro espera a una persona. Pero si preguntas por todo, la gente acaba aceptando sin leer.',
    '<b>Idempotencia</b>: si la red falla y el modelo repite la llamada, el pago no se hace dos veces.',
  ],
  busca: ['human-in-the-loop', 'idempotency key', 'dry-run', 'OWASP LLM06'],
  programa: {
    texto: 'Esta es la pieza que hace las cosas de verdad, así que la montas en capas: primero que no se caiga, después que pida permiso y por último que no repita.',
    puente: [
      ['Una acción del agente', '{"id": "1", "nombre": "pagar", "args": {"euros": 40}}'],
      ['Lo que sabe hacer', 'herramientas["pagar"]'],
      ['Pedir permiso', 'aprobar(llamada), que da True o False'],
    ],
    ejemplos: py`
pagos = []          # aquí se apunta cada pago que se hace

def leer(n):
    return f"dato {n}"

def pagar(euros):
    pagos.append(euros)
    return f"pagados {euros} euros"

def rota():
    raise RuntimeError("sin red")

HERRAMIENTAS = {
    "leer": {"critica": False, "hacer": leer},
    "pagar": {"critica": True, "hacer": pagar},
    "rota": {"critica": False, "hacer": rota},
}
LEER = {"id": "1", "nombre": "leer", "args": {"n": 7}}
PAGAR = {"id": "2", "nombre": "pagar", "args": {"euros": 40}}
ROTA = {"id": "3", "nombre": "rota", "args": {}}
INVENTADA = {"id": "4", "nombre": "volar", "args": {}}

def dice_si(llamada):
    return True

def dice_no(llamada):
    return False
`,
    exporta: ['Ejecutor'],
    pasos: [
      {
        id: 'nombre', tipo: 'adivina', titulo: 'Llamar a algo por su nombre',
        pide: 'El modelo pide una herramienta con un texto, y el programa la busca en un diccionario. <b>¿Qué número imprime?</b>',
        codigo: py`
def doblar(n):
    return n * 2

herramientas = {"doblar": doblar}
llamada = {"nombre": "doblar", "args": {"n": 4}}

funcion = herramientas[llamada["nombre"]]
print(funcion(**llamada["args"]))`,
        pistas: ['<code>funcion</code> acaba siendo <code>doblar</code>: una función se puede guardar como cualquier otro dato.', 'Los dos asteriscos reparten el diccionario. <code>doblar(**{"n": 4})</code> es lo mismo que <code>doblar(n=4)</code>.'],
        chuleta: ['funcion', 'reparte'],
        luego: 'Así llama un agente a tu código: un nombre y unos datos, todo en texto.',
      },
      {
        id: 'hacer', tipo: 'arregla', titulo: 'Que no se caiga',
        pide: 'Esto va bien mientras la herramienta exista y no falle. Haz que en los demás casos devuelva <code>{"estado": "error", "error": …}</code>, con <b>el mensaje del fallo</b> en lugar de los puntos.',
        maquina: { nombre: 'hacer', entra: [['herramientas', 'HERRAMIENTAS'], ['llamada', 'ROTA', 'una que falla: «sin red»']], sale: ['{"estado": "error", "error": "sin red"}'] },
        codigo: py`
def hacer(herramientas, llamada):
    herramienta = herramientas[llamada["nombre"]]
    resultado = herramienta["hacer"](**llamada["args"])
    return {"estado": "ok", "resultado": resultado}
`,
        prueba: 'hacer(HERRAMIENTAS, ROTA)',
        tienes: ['HERRAMIENTAS', 'LEER', 'ROTA', 'INVENTADA'],
        casos: [
          { que: 'Cuando todo va bien', llama: 'hacer(HERRAMIENTAS, LEER)', sale: '{"estado": "ok", "resultado": "dato 7"}' },
          { que: 'Una herramienta que falla', llama: 'hacer(HERRAMIENTAS, ROTA)', sale: '{"estado": "error", "error": "sin red"}' },
          { que: 'Una herramienta que no existe', llama: 'hacer(HERRAMIENTAS, INVENTADA)["estado"]', sale: '"error"' },
        ],
        pistas: ['«Inténtalo y, si falla, haz esto otro»: <code>try</code> y <code>except</code>.', 'La línea que busca la herramienta también puede fallar. ¿Está dentro del <code>try</code>?', 'La chuleta enseña a leer el mensaje de un error como texto.'],
        chuleta: ['trye', 'dic'],
        luego: 'Un fallo ya no tira el agente: se cuenta y se sigue.',
      },
      {
        id: 'permiso', tipo: 'escribe', titulo: 'Que pida permiso',
        pide: 'Antes de hacer nada: si la herramienta existe, es <b>crítica</b> y <code>aprobar(llamada)</code> dice que <b>no</b>, devuelve <code>{"estado": "rechazada"}</code>.',
        maquina: { nombre: 'con_permiso', entra: [['herramientas', 'HERRAMIENTAS'], ['aprobar', 'dice_no'], ['llamada', 'PAGAR', 'es crítica']], sale: ['{"estado": "rechazada"}', 'y no se paga'] },
        codigo: py`
def con_permiso(herramientas, aprobar, llamada):
    # Si la herramienta no existe, aquí habrá None.
    herramienta = herramientas.get(llamada["nombre"])
    
    return hacer(herramientas, llamada)
`,
        prueba: 'con_permiso(HERRAMIENTAS, dice_no, PAGAR)',
        tienes: ['hacer(herramientas, llamada)', 'dice_si', 'dice_no'],
        casos: [
          { que: 'Con permiso, se paga', llama: 'con_permiso(HERRAMIENTAS, dice_si, PAGAR)', sale: '{"estado": "ok", "resultado": "pagados 40 euros"}' },
          { que: 'Sin permiso, no', llama: 'con_permiso(HERRAMIENTAS, dice_no, PAGAR)', sale: '{"estado": "rechazada"}' },
          { que: 'Y el dinero no se ha movido', antes: 'pagos.clear()\ncon_permiso(HERRAMIENTAS, dice_no, PAGAR)', llama: 'pagos', ver: 'pagos, después de un «no»', sale: '[]' },
          { que: 'Leer no es crítico: ni pregunta', llama: 'con_permiso(HERRAMIENTAS, dice_no, LEER)', sale: '{"estado": "ok", "resultado": "dato 7"}' },
          { que: 'Una inventada sigue dando error', llama: 'con_permiso(HERRAMIENTAS, dice_si, INVENTADA)["estado"]', sale: '"error"' },
        ],
        pistas: ['Son tres condiciones unidas con <code>and</code>. ¿En qué orden, para no preguntar de más?', 'Si es crítica o no, está en <code>herramienta["critica"]</code>. Ojo: si la herramienta no existe, <code>herramienta</code> es <code>None</code>.', '<code>and</code> se para en cuanto algo es falso. Pon primero lo que protege a lo siguiente.'],
        chuleta: ['logica', 'none', 'dic'],
        luego: 'Este es el «Humano al mando» de tu diagrama.',
      },
      {
        id: 'ejecutor', tipo: 'escribe', titulo: 'Que no repita',
        pide: 'Si la misma llamada (el mismo <code>id</code>) llega dos veces, la segunda <b>no se ejecuta</b>: se devuelve lo que salió la primera vez. Solo se recuerda lo que ha salido bien; lo demás se puede volver a intentar.',
        maquina: { nombre: 'ejecutor.ejecutar', entra: [['llamada', 'PAGAR', 'por segunda vez']], sale: ['{"estado": "ok", …}', 'lo mismo que antes'], amano: 'dos órdenes iguales, un solo pago' },
        codigo: py`
class Ejecutor:
    def __init__(self, herramientas, aprobar):
        self.herramientas = herramientas
        self.aprobar = aprobar
        self.hechas = {}          # id de la llamada -> lo que salió

    def ejecutar(self, llamada):
        # 1. ¿Ya está hecha? Devuelve lo que salió.
        
        # 2. Si no, hazla con con_permiso.
        
        # 3. Si ha salido "ok", guárdala. Y devuelve el resultado.
        
`,
        prueba: 'Ejecutor(HERRAMIENTAS, dice_si).ejecutar(PAGAR)',
        tienes: ['con_permiso(herramientas, aprobar, llamada)'],
        ayuda: py`
intentos = []
def a_la_segunda():
    intentos.append(1)
    if len(intentos) == 1:
        raise RuntimeError("sin red")
    return "recuperado"
OTRAS = {"a_la_segunda": {"critica": False, "hacer": a_la_segunda}}
TERCA = {"id": "9", "nombre": "a_la_segunda", "args": {}}
opiniones = [False, True]
def cambia_de_idea(llamada):
    return opiniones.pop(0)
pagos.clear()
`,
        casos: [
          { que: 'Ejecuta y cuenta qué ha salido', antes: 'e = Ejecutor(HERRAMIENTAS, dice_si)', llama: 'e.ejecutar(PAGAR)', sale: '{"estado": "ok", "resultado": "pagados 40 euros"}' },
          { que: 'La misma orden dos veces: un solo pago', antes: 'e = Ejecutor(HERRAMIENTAS, dice_si)\ne.ejecutar(PAGAR)\ne.ejecutar(PAGAR)', llama: 'pagos', sale: '[40]' },
          { que: 'Y la segunda vez contesta lo mismo', antes: 'e = Ejecutor(HERRAMIENTAS, dice_si)\ne.ejecutar(PAGAR)', llama: 'e.ejecutar(PAGAR)', sale: '{"estado": "ok", "resultado": "pagados 40 euros"}' },
          { que: 'Si falló, se puede reintentar', antes: 'e = Ejecutor(OTRAS, dice_si)', llama: '[e.ejecutar(TERCA)["estado"], e.ejecutar(TERCA)["estado"]]', ver: 'dos veces una que falla solo la primera', sale: '["error", "ok"]' },
          { que: 'Tras un «no», se puede volver a pedir', antes: 'e = Ejecutor(HERRAMIENTAS, cambia_de_idea)', llama: '[e.ejecutar(PAGAR)["estado"], e.ejecutar(PAGAR)["estado"]]', ver: 'dos veces, con un «no» y después un «sí»', sale: '["rechazada", "ok"]' },
        ],
        pistas: ['El identificador es <code>llamada["id"]</code>. Con <code>in</code> preguntas si ya está en <code>self.hechas</code>.', 'Para llamar a <code>con_permiso</code> necesitas las herramientas y a quien aprueba. Los tienes guardados en <code>self</code>.', 'Si la segunda fila sale con dos pagos, ¿estás guardando el resultado antes del <code>return</code>?'],
        chuleta: ['clase', 'dic', 'if'],
        luego: 'Se llama <b>idempotencia</b>. Las pasarelas de pago la usan para que un doble clic no te cobre dos veces.',
      },
    ],
  },
  campo: {
    pasos: [
      'Da a tu agente dos herramientas: una que lee y otra que borra, limitadas a una carpeta de pruebas.',
      'Antes de borrar, pregunta en la terminal con <code>input()</code>.',
      'Añade un modo simulacro que diga lo que haría sin hacerlo.',
    ],
    cmd: 'uv run agente.py',
    hecho: 'No puede borrar nada sin que tú teclees <kbd>s</kbd>, y tampoco salir de esa carpeta.',
    enlaces: [],
  },
},
{
  id: 'bucle', acto: 'manos', corto: 'Bucle', min: 25,
  titulo: 'Piensa, actúa, observa',
  objetivo: 'Programar el bucle que convierte un chat en un agente.',
  juega: {
    texto: 'Hoy el orquestador eres tú. Lee el último mensaje de la conversación y decide qué toca ahora.',
    metas: ['Entregas la respuesta con un error como mucho'],
  },
  idea: [
    'Un agente es un modelo, unas herramientas y un bucle. El modelo pide, tu código ejecuta, el resultado vuelve a la conversación y otra vuelta.',
    'El freno lo pones tú: sin un máximo de pasos, un agente confundido puede gastar dinero toda la noche.',
  ],
  busca: ['agent loop', 'ReAct', 'LangGraph', 'AutoGen'],
  programa: {
    texto: 'LangGraph y AutoGen hacen esto por ti. Hoy lo montas tú, para saber qué hay debajo. Son los mismos tres botones del juego.',
    puente: [
      ['Llamar al modelo', 'modelo(mensajes)'],
      ['Ejecutar la herramienta', 'ejecutar(llamada)'],
      ['El modelo pide algo', '{"llamadas": [{"id": "a", …}]}'],
      ['El modelo ha terminado', '{"texto": "Quedan 4"}'],
    ],
    ejemplos: py`
# Un modelo de mentira: contesta, por orden, lo que le digas.
def guion(*respuestas):
    def modelo(mensajes):
        modelo.visto.append(list(mensajes))
        return respuestas[min(len(modelo.visto), len(respuestas)) - 1]
    modelo.visto = []          # lo que ha leído cada vez
    return modelo

def pide(id):
    return {"llamadas": [{"id": id, "nombre": "stock", "args": {}}]}

def quedan_4(llamada):
    return "quedan 4"

def falla(llamada):
    raise RuntimeError("sin red")
`,
    exporta: ['bucle'],
    pasos: [
      {
        id: 'vueltas', tipo: 'adivina', titulo: '¿Cuántas vueltas?',
        pide: 'Esto contesta el modelo cada vez que le preguntas. El bucle para cuando por fin hay texto. <b>¿Qué número imprime?</b>',
        codigo: py`
respuestas = [
    {"llamadas": ["stock"]},
    {"llamadas": ["precio"]},
    {"texto": "Quedan 4 y cuestan 9 euros"},
]
vueltas = 0
for respuesta in respuestas:
    vueltas = vueltas + 1
    if "texto" in respuesta:
        break
print(vueltas)`,
        pistas: ['<code>"texto" in respuesta</code> pregunta si el diccionario tiene esa clave.'],
        chuleta: ['break', 'dic'],
        luego: 'Dos para pedir cosas y una para contestar. Cada vuelta es una llamada al modelo, y se paga.',
      },
      {
        id: 'mensaje', tipo: 'escribe', titulo: 'Contárselo al modelo',
        pide: 'El modelo no ve tu programa: solo lee mensajes. Ejecuta la llamada y guarda en <code>texto</code> lo que devuelva. Si falla, que se entere: <b><code>ERROR: </code> y el mensaje del fallo</b>.',
        maquina: { nombre: 'como_mensaje', entra: [['ejecutar', 'falla', 'siempre da «sin red»'], ['llamada', '{"id": "b"}']], sale: ['{"rol": "herramienta", "id": "b", "texto": "ERROR: sin red"}'] },
        codigo: py`
def como_mensaje(ejecutar, llamada):
    texto = ""
    
    return {"rol": "herramienta", "id": llamada["id"], "texto": texto}
`,
        prueba: 'como_mensaje(falla, {"id": "b"})',
        tienes: ['quedan_4', 'falla'],
        casos: [
          { que: 'Una que funciona', llama: 'como_mensaje(quedan_4, {"id": "a"})', sale: '{"rol": "herramienta", "id": "a", "texto": "quedan 4"}' },
          { que: 'Una que falla', llama: 'como_mensaje(falla, {"id": "b"})', sale: '{"rol": "herramienta", "id": "b", "texto": "ERROR: sin red"}' },
        ],
        pistas: ['<code>ejecutar</code> es una función que te llega como dato. Se usa como cualquier otra: <code>ejecutar(llamada)</code>.', 'Dentro del <code>try</code>, el resultado bueno. Dentro del <code>except</code>, el texto con el error.'],
        chuleta: ['trye', 'f', 'funcion'],
        luego: 'Si el modelo sabe que ha fallado, puede probar otra cosa. Si no se lo dices, se lo inventa.',
      },
      {
        id: 'bucle', tipo: 'ordena', titulo: 'El corazón del agente',
        pide: 'Pregunta al modelo y apunta lo que dice. Si ha terminado, devuelve su texto. Si pide herramientas, ejecútalas, apunta los resultados y <b>vuelve a preguntar</b>. Ordena las piezas. <b>Sobra una.</b>',
        maquina: { nombre: 'bucle', entra: [['modelo', 'el modelo'], ['ejecutar', 'quien hace las cosas'], ['pregunta', '"¿Cuántos quedan?"'], ['max_pasos', '6', 'el freno']], sale: ['{"estado": "ok", "texto": "Quedan 4"}'] },
        lineas: [
          '        for llamada in respuesta["llamadas"]:',
          '        respuesta = modelo(mensajes)',
          '    return {"estado": "limite"}',
          '            return {"estado": "ok", "texto": respuesta["texto"]}',
          '    for paso in range(max_pasos):',
          '        return {"estado": "limite"}',
          '            mensajes.append(como_mensaje(ejecutar, llamada))',
          'def bucle(modelo, ejecutar, pregunta, max_pasos=6):',
          '        mensajes.append({"rol": "asistente", **respuesta})',
          '        if "texto" in respuesta:',
          '    mensajes = [{"rol": "usuario", "texto": pregunta}]',
        ],
        tienes: ['como_mensaje(ejecutar, llamada)'],
        prueba: 'bucle(guion(pide("a"), {"texto": "Quedan 4"}), quedan_4, "¿Cuántos quedan?")',
        casos: [
          { que: 'Si no hacen falta herramientas, contesta', llama: 'bucle(guion({"texto": "Hola"}), quedan_4, "Hola")', sale: '{"estado": "ok", "texto": "Hola"}' },
          { que: 'Usa una herramienta y después contesta', llama: 'bucle(guion(pide("a"), {"texto": "Quedan 4"}), quedan_4, "¿Cuántos quedan?")', sale: '{"estado": "ok", "texto": "Quedan 4"}' },
          { que: 'La segunda vez, el modelo lee toda la conversación', antes: 'm = guion(pide("a"), {"texto": "ya"})\nbucle(m, quedan_4, "¿Cuántos quedan?")', llama: '[x["rol"] for x in m.visto[1]]', ver: 'quién habla en cada mensaje', sale: '["usuario", "asistente", "herramienta"]' },
          { que: 'Si una herramienta falla, no se rinde', llama: 'bucle(guion(pide("a"), {"texto": "Prueba luego"}), falla, "¿Cuántos quedan?")', sale: '{"estado": "ok", "texto": "Prueba luego"}' },
          { que: 'Un agente que no acaba nunca se frena solo', llama: 'bucle(guion(pide("a")), quedan_4, "¿Cuántos quedan?", 3)', sale: '{"estado": "limite"}' },
        ],
        pistas: ['La conversación empieza con la pregunta. Todo lo demás pasa dentro del bucle de pasos.', 'Cada vuelta empieza igual: preguntar al modelo y apuntar lo que ha dicho. Después solo hay dos caminos.', 'Hay dos «limite» casi iguales. ¿Cuándo sabes que se han acabado los pasos: dentro del bucle o cuando ya ha terminado?'],
        chuleta: ['range', 'reparte', 'crea'],
        luego: 'Diez líneas. Todos los agentes que has visto en vídeos son esto con más adornos.',
      },
    ],
  },
  campo: {
    pasos: [
      'Conecta tu bucle a tu modelo local con las herramientas reales de las misiones anteriores.',
      'Hazle una pregunta que necesite dos herramientas seguidas.',
      'Rompe una a propósito y mira cómo se recupera.',
    ],
    cmd: 'uv run --with ollama agente.py',
    hecho: 'Resuelve solo la pregunta de dos pasos y no se cuelga cuando una herramienta falla.',
    enlaces: [{ t: 'Hugging Face: curso de agentes', u: 'https://huggingface.co/learn/agents-course' }],
  },
},
);
