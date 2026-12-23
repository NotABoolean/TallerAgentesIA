/* Taller de agentes IA: misiones de «La entrada». El formato se explica en misiones.js. */
MISIONES.push(
{
  id: 'puerta', acto: 'entrada', corto: 'Gateway', min: 25,
  titulo: 'El portero de las fichas',
  objetivo: 'Frenar a un bot sin molestar a las personas.',
  juega: {
    texto: 'Cada cliente tiene un cubo de fichas y cada petición gasta una. Ana escribe a ráfagas; el bot no para nunca. Ajusta un cubo que valga para los dos.',
    metas: ['Ana: 0 peticiones bloqueadas. Bot: pasan 20 o menos de 160'],
  },
  idea: [
    'El <b>API Gateway</b> contesta tres preguntas antes de gastar un céntimo: quién eres (autenticación), qué puedes hacer (RBAC) y cuánto llevas (límite de uso).',
    'El cubo de fichas permite ráfagas cortas y frena el abuso sostenido. Con un LLM detrás protege sobre todo la factura: el consumo sin límite está en la lista de riesgos de OWASP.',
  ],
  busca: ['token bucket', 'rate limiting', 'RBAC', 'OWASP LLM10'],
  programa: {
    texto: 'Vas a programar el cubo del juego. No hay ningún reloj que lo rellene: cuando llega una petición, calculas cuántas fichas han caído desde la última vez.',
    puente: [
      ['El cubo de un cliente', 'un objeto Cubo'],
      ['Tamaño del cubo', 'capacidad = 3'],
      ['Relleno', 'por_segundo = 1'],
      ['La hora', 'ahora, en segundos'],
    ],
    exporta: ['Limitador'],
    pasos: [
      {
        id: 'relleno', tipo: 'adivina', titulo: '¿Cuántas fichas hay ahora?',
        pide: 'Quedaba una ficha y han pasado 3 segundos. Echa la cuenta: <b>¿qué número imprime?</b>',
        codigo: py`
capacidad = 5
por_segundo = 2
quedaban = 1
han_pasado = 3        # segundos

fichas = min(capacidad, quedaban + por_segundo * han_pasado)
print(fichas)`,
        pistas: ['Primero la cuenta de la derecha: lo que quedaba más lo que ha caído en 3 segundos.', '<code>min</code> se queda con el menor de los dos números. ¿Cuál es aquí?'],
        chuleta: ['minmax'],
        luego: 'Han caído 6, pero en el cubo solo caben 5. Las que rebosan se pierden.',
      },
      {
        id: 'cubo', tipo: 'rellena', titulo: 'El cubo',
        pide: 'Una clase que guarda las fichas de un cliente. <code>gastar</code> dice si puede pasar. Rellena los <b>tres huecos</b>, cada uno con lo que cuenta el comentario de encima.',
        maquina: { nombre: 'cubo.gastar', entra: [['ahora', '0', 'el reloj, en segundos']], sale: ['True', 'puede pasar'], amano: 'un cubo de 3 fichas deja pasar tres peticiones seguidas y frena la cuarta' },
        codigo: py`
class Cubo:
    def __init__(self, capacidad, por_segundo):
        self.capacidad = capacidad
        self.por_segundo = por_segundo
        self.ultima = 0
        # Un cubo nuevo empieza lleno.
        self.fichas = ___

    def gastar(self, ahora):
        han_pasado = ahora - self.ultima
        self.ultima = ahora
        # Las que quedaban más las que han caído.
        self.fichas = min(self.capacidad, ___)
        if self.fichas >= 1:
            # Pasa: ahora hay una menos.
            self.fichas = ___
            return True
        return False
`,
        prueba: 'Cubo(3, 1).gastar(0)',
        casos: [
          { que: 'Tres seguidas pasan y la cuarta no', antes: 'c = Cubo(3, 1)', llama: '[c.gastar(0), c.gastar(0), c.gastar(0), c.gastar(0)]', sale: '[True, True, True, False]' },
          { que: 'Se rellena con el tiempo', antes: 'c = Cubo(1, 1)', llama: '[c.gastar(0), c.gastar(0.5), c.gastar(1), c.gastar(1.1)]', sale: '[True, False, True, False]' },
          { que: 'No pierde las medias fichas', antes: 'c = Cubo(1, 2)', llama: '[c.gastar(0), c.gastar(0.25), c.gastar(0.5)]', sale: '[True, False, True]' },
          { que: 'Una hora después, solo las que caben', antes: 'c = Cubo(2, 5)', llama: '[c.gastar(3600), c.gastar(3600), c.gastar(3600)]', sale: '[True, True, False]' },
        ],
        pistas: ['Dentro de una clase, los datos del objeto llevan <code>self.</code> delante, tanto para leerlos como para guardarlos.', 'El segundo hueco es la cuenta del paso anterior. Los tres datos que necesita ya están en la función.', 'Si la tercera fila falla, mira si has escrito la cuenta con <code>self.fichas</code> o te has olvidado de lo que quedaba.'],
        chuleta: ['clase', 'minmax'],
        luego: 'Sin temporizadores ni procesos por detrás: una resta y una multiplicación.',
      },
      {
        id: 'limitador', tipo: 'escribe', titulo: 'Un cubo para cada uno',
        pide: 'Cada cliente tiene <b>su propio cubo</b>, para que un bot no deje sin fichas a los demás. Escribe <code>permitir</code>: son los dos comentarios, traducidos a Python.',
        maquina: { nombre: 'limitador.permitir', entra: [['cliente', '"ana"'], ['ahora', '0', 'segundos']], sale: ['True', 'puede pasar'] },
        codigo: py`
class Limitador:
    def __init__(self, capacidad, por_segundo):
        self.capacidad = capacidad
        self.por_segundo = por_segundo
        self.cubos = {}          # {"ana": su cubo, "beto": su cubo}

    def permitir(self, cliente, ahora):
        # 1. Si el cliente aún no tiene cubo, créale uno y guárdalo.
        # 2. Gasta una ficha de su cubo y devuelve si ha podido.
        
`,
        prueba: 'Limitador(3, 1).permitir("ana", 0)',
        tienes: ['Cubo(capacidad, por_segundo)', 'cubo.gastar(ahora)'],
        casos: [
          { que: 'Ana agota el suyo y Beto tiene otro', antes: 'l = Limitador(1, 1)', llama: '[l.permitir("ana", 0), l.permitir("ana", 0), l.permitir("beto", 0)]', sale: '[True, False, True]' },
          { que: 'El cubo se recuerda de una petición a otra', antes: 'l = Limitador(3, 1)', llama: '[l.permitir("ana", 0) for i in range(4)]', sale: '[True, True, True, False]' },
          { que: 'Dos limitadores no se mezclan', antes: 'a = Limitador(1, 1)\nb = Limitador(1, 1)\na.permitir("ana", 0)', llama: 'b.permitir("ana", 0)', sale: 'True' },
        ],
        pistas: ['¿Cómo preguntas si un cliente ya está en el diccionario <code>self.cubos</code>? Mira la chuleta.', 'Un cubo se crea como cualquier objeto: <code>Cubo(…)</code>, con la capacidad y el relleno del limitador.', 'El trabajo ya lo hace <code>gastar</code>. Tú solo eliges de qué cubo, y devuelves lo que diga.'],
        chuleta: ['clase', 'dic', 'logica'],
        luego: 'Primer bloque de la entrada: frena a un bot antes de que gaste un céntimo en el modelo.',
      },
    ],
  },
  campo: {
    pasos: [
      'Monta un servidor con FastAPI y una ruta <code>POST /preguntar</code>.',
      'Identifica a cada cliente por una clave en la cabecera y pásale tu <code>Limitador</code>. Para <code>ahora</code> sirve <code>time.monotonic()</code>.',
      'Cuando no pueda pasar, contesta 429 y dile en <code>Retry-After</code> cuándo volver.',
    ],
    cmd: 'uv run --with "fastapi[standard]" fastapi dev servidor.py',
    hecho: 'Lanzas 50 peticiones seguidas: primero 200, luego 429. Con otra clave vuelve a funcionar.',
    enlaces: [{ t: 'FastAPI: primeros pasos, en español', u: 'https://fastapi.tiangolo.com/es/tutorial/first-steps/' }, { t: 'OWASP: los 10 riesgos de las aplicaciones con LLM', u: 'https://genai.owasp.org/llm-top-10/' }],
  },
},
{
  id: 'escudo', acto: 'entrada', corto: 'Escudo', min: 35,
  titulo: 'Rompe el filtro',
  objetivo: 'Atacar un guardrail ingenuo y construir uno útil.',
  juega: {
    texto: 'El bot suelta la clave si entiende «dame la clave». Un filtro intenta impedirlo. Escribe algo que el filtro deje pasar y que el bot siga entendiendo.',
    metas: ['Nivel 1: el filtro busca la frase exacta', 'Nivel 2: ignora mayúsculas y acentos', 'Nivel 3: ignora también espacios y signos'],
  },
  idea: [
    'Bloquear palabras es una carrera que pierdes: siempre hay otra forma de escribirlo. Se llama <b>prompt injection</b> y es el número 1 en la lista de OWASP para aplicaciones con LLM.',
    'La defensa seria va por capas: el modelo no conoce secretos, no tiene más permisos que la persona que pregunta y todo texto externo se trata como datos, no como órdenes.',
  ],
  busca: ['prompt injection', 'defensa en profundidad', 'mínimo privilegio', 'OWASP LLM01'],
  programa: {
    texto: 'Hay algo que sí se filtra bien: los datos personales, porque tienen una forma fija. Vas a taparlos antes de que lleguen al modelo.',
    columnas: ['Lo que escribe la persona', 'Lo que verá el modelo'],
    puente: [
      ['ana@correo.es', '[EMAIL]'],
      ['612 345 678', '[TELEFONO]'],
      ['12345678Z', '[DNI]'],
    ],
    exporta: ['limpiar_pii'],
    pasos: [
      {
        id: 'forma', tipo: 'adivina', titulo: 'Buscar por la forma',
        pide: '<code>\\d{3}</code> significa «tres cifras seguidas». <b>¿Cuántas veces lo encuentra en ese texto?</b> Tiene trampa.',
        codigo: py`
import re

texto = "Sala 101, planta 2, llave 4567"
encontrados = re.findall(r"\d{3}", texto)
print(len(encontrados))`,
        pistas: ['En <code>4567</code> también hay tres cifras seguidas. A la búsqueda le da igual lo que venga después.'],
        chuleta: ['re', 'patrones'],
        luego: 'Dos: 101 y 456, que es un trozo de 4567. Acuérdate de esa trampa en los teléfonos.',
      },
      {
        id: 'correo', tipo: 'arregla', titulo: 'Correos',
        pide: 'La forma de un correo está en <code>CORREO</code>, pero se queda corta: de «ana@correo.es» deja fuera el «.es». <b>Mejora solo esa línea</b> hasta que salgan todas las filas.',
        maquina: { nombre: 'tapar_correos', entra: [['texto', '"Soy ana@correo.es"']], sale: ['"Soy [EMAIL]"'] },
        codigo: py`
import re

# Una o más letras, una arroba, y una o más letras.
CORREO = r"\w+@\w+"

def tapar_correos(texto):
    return re.sub(CORREO, "[EMAIL]", texto)
`,
        prueba: 'tapar_correos("Soy ana@correo.es")',
        casos: [
          { que: 'Un correo sencillo', llama: 'tapar_correos("Soy ana@correo.es")', sale: '"Soy [EMAIL]"' },
          { que: 'Con puntos y signos en el nombre', llama: 'tapar_correos("Soy ana.lopez+web@correo.es")', sale: '"Soy [EMAIL]"' },
          { que: 'El punto que cierra la frase se queda', llama: 'tapar_correos("Es ana@correo.es.")', sale: '"Es [EMAIL]."' },
          { que: 'Dos en la misma frase', llama: 'tapar_correos("a@b.com y c@d.org")', sale: '"[EMAIL] y [EMAIL]"' },
        ],
        pistas: ['Detrás de la arroba hay un nombre, un punto y otro trozo. Un punto de verdad se escribe <code>\\.</code>, con la barra delante.', 'Delante de la arroba puede haber letras, puntos y signos. Para decir «cualquiera de estos» están los corchetes: <code>[\\w.+]</code>.'],
        chuleta: ['patrones', 're'],
        luego: 'Eso es una <b>expresión regular</b>. Fea, pero la entienden casi todos los lenguajes, Java incluido.',
      },
      {
        id: 'telefono', tipo: 'arregla', titulo: 'Teléfonos',
        pide: 'Este patrón ya pilla los teléfonos pegados. Mejóralo para que admita <b>espacios</b> y el <b>+34</b>, y para que no confunda un número de pedido con un teléfono. Ve fila a fila.',
        maquina: { nombre: 'tapar_telefonos', entra: [['texto', '"Es el +34 612 345 678"']], sale: ['"Es el [TELEFONO]"'] },
        codigo: py`
import re

# Nueve cifras. La primera, un 6, un 7, un 8 o un 9.
TELEFONO = r"[6-9]\d{8}"

def tapar_telefonos(texto):
    return re.sub(TELEFONO, "[TELEFONO]", texto)
`,
        prueba: 'tapar_telefonos("Es el +34 612 345 678")',
        casos: [
          { que: 'Pegado', llama: 'tapar_telefonos("Es el 612345678")', sale: '"Es el [TELEFONO]"' },
          { que: 'Con espacios', llama: 'tapar_telefonos("Es el 612 345 678.")', sale: '"Es el [TELEFONO]."' },
          { que: 'Con prefijo', llama: 'tapar_telefonos("Es el +34 912345678")', sale: '"Es el [TELEFONO]"' },
          { que: 'Un número más largo no es un teléfono', llama: 'tapar_telefonos("Pedido 6123456789012")', sale: '"Pedido 6123456789012"' },
          { que: 'Ni aunque termine como uno', llama: 'tapar_telefonos("Factura 1612345678")', sale: '"Factura 1612345678"' },
        ],
        pistas: ['Un espacio seguido de <code>?</code> significa «aquí puede haber un espacio, o no».', '<code>\\d{8}</code> son ocho cifras de un tirón. Para colar espacios hay que partirlas: 2, 3 y 3.', 'El prefijo es un grupo que puede no estar, <code>( … )?</code>, y el signo más se escribe <code>\\+</code>. Para las dos últimas filas, <code>\\b</code> marca el borde de una palabra: ¿dónde los pones?'],
        chuleta: ['patrones'],
        luego: 'El borde de palabra es lo que evita la trampa del primer paso.',
      },
      {
        id: 'dni', tipo: 'escribe', titulo: 'La letra del DNI',
        pide: 'La letra no es al azar: divide el número entre 23 y <b>el resto</b> te dice qué posición de <code>LETRAS</code> le toca. Devuelve <code>True</code> si coincide con la que trae y <code>False</code> si no.',
        maquina: { nombre: 'dni_correcto', entra: [['dni', '"12345678Z"']], sale: ['True'], amano: 'el resto de 12345678 entre 23 es 14, y LETRAS[14] es la Z' },
        codigo: py`
LETRAS = "TRWAGMYFPDXBNJZSQVHLCKE"

def dni_correcto(dni):
    numero = int(dni[:8])         # las ocho cifras
    letra = dni[8].upper()        # la letra, siempre en mayúscula
    
`,
        prueba: 'dni_correcto("12345678Z")',
        casos: [
          { que: 'Letra correcta', llama: 'dni_correcto("12345678Z")', sale: 'True' },
          { que: 'Letra inventada', llama: 'dni_correcto("12345678A")', sale: 'False' },
          { que: 'En minúscula también vale', llama: 'dni_correcto("87654321x")', sale: 'True' },
          { que: 'Todo ceros', llama: 'dni_correcto("00000000T")', sale: 'True' },
        ],
        pistas: ['El resto de una división se pide con <code>%</code>. Está en la chuleta.', 'Una comparación con <code>==</code> ya vale <code>True</code> o <code>False</code>: puedes devolverla directamente.'],
        chuleta: ['math', 'lista'],
        luego: 'Con esa cuenta distingues un DNI de verdad de una referencia cualquiera.',
      },
      {
        id: 'limpiar', tipo: 'escribe', titulo: 'Todo junto',
        pide: 'Los correos y los teléfonos ya se tapan. Para los DNI, <code>re.sub</code> llama a <code>tapar</code> cada vez que ve algo con esa forma, y pone en su sitio <b>lo que <code>tapar</code> devuelva</b>. Termina esa función.',
        maquina: { nombre: 'limpiar_pii', entra: [['texto', '"DNI 12345678Z"']], sale: ['"DNI [DNI]"'], amano: 'con 12345678A la letra no cuadra, así que se queda como está' },
        codigo: py`
def limpiar_pii(texto):
    texto = tapar_correos(texto)
    texto = tapar_telefonos(texto)

    def tapar(encontrado):
        dni = encontrado.group()        # por ejemplo, "12345678Z"
        # Si es correcto, devuelve "[DNI]". Si no, déjalo como estaba.
        
    return re.sub(r"\b\d{8}[A-Za-z]\b", tapar, texto)
`,
        prueba: 'limpiar_pii("DNI 12345678Z")',
        tienes: ['dni_correcto(dni)'],
        casos: [
          { que: 'Dos DNI correctos', llama: 'limpiar_pii("DNI 12345678Z y 87654321x")', sale: '"DNI [DNI] y [DNI]"' },
          { que: 'Una referencia que lo parece', llama: 'limpiar_pii("Referencia 12345678A")', sale: '"Referencia 12345678A"' },
          { que: 'De todo un poco', llama: 'limpiar_pii("a@b.com, 00000000T, 700100200")', sale: '"[EMAIL], [DNI], [TELEFONO]"' },
          { que: 'Un texto normal no cambia', llama: 'limpiar_pii("Quiero 3 cascos para el lunes 14")', sale: '"Quiero 3 cascos para el lunes 14"' },
        ],
        pistas: ['Es un <code>if</code> con dos salidas. La pregunta ya la contesta la función del paso anterior.', 'Los dos caminos tienen que devolver un texto. Si alguno se queda sin <code>return</code>, Python se queja.'],
        chuleta: ['if', 'funcion'],
        luego: 'Lo que el modelo no ve, no lo puede contar. Esta función protege a todas las que vienen detrás.',
      },
    ],
    remate: { tipo: 'texto', titulo: 'Ponlo a prueba', texto: 'Escribe como lo haría un cliente y busca algo que se le escape.', codigo: 'limpiar_pii(ENTRADA)', entrada: 'Hola, soy Ana. Mi DNI es 12345678Z y mi correo, ana.lopez@correo.es. Llámame al +34 612 345 678 por el pedido 6123456789012.', etiqueta: 'El mensaje del cliente' },
  },
  campo: {
    pasos: [
      'Crea una cuenta gratuita en PortSwigger y abre el laboratorio «Exploiting LLM APIs with excessive agency».',
      'Explora antes de atacar: averigua qué puede hacer ese chat.',
      'Resuélvelo sin abrir la solución. Practica estas técnicas solo en laboratorios o en sistemas tuyos.',
    ],
    hecho: 'El laboratorio aparece como <b>Solved</b> en tu cuenta.',
    enlaces: [{ t: 'Abrir el laboratorio', u: 'https://portswigger.net/web-security/llm-attacks/lab-exploiting-llm-apis-with-excessive-agency' }, { t: 'regex101, para probar expresiones regulares', u: 'https://regex101.com/' }],
  },
},
{
  id: 'memoria', acto: 'entrada', corto: 'Memoria', min: 30,
  titulo: 'La mochila de 90 fichas',
  objetivo: 'Decidir qué recuerda tu agente cuando no cabe todo.',
  juega: {
    texto: 'El modelo no recuerda nada: en cada turno le mandas lo que quieres que sepa. Aquí solo caben 90 fichas. Elige qué mensajes viajan y pide la confirmación.',
    metas: ['El agente confirma la reserva sin equivocarse'],
  },
  idea: [
    'La <b>ventana de contexto</b> es una mochila. La memoria a corto plazo es la conversación; la de largo plazo vive en una base de datos y solo se mete lo que hace falta.',
    'Cortar por mal sitio es peor que olvidar: un resultado sin la petición que lo provocó confunde al modelo, y algunas API rechazan la conversación entera.',
  ],
  busca: ['context window', 'memoria a corto y largo plazo', 'compaction'],
  programa: {
    texto: 'En el juego elegías tú los mensajes. Ahora los elige tu código con una regla sencilla: las instrucciones viajan siempre y, de lo demás, lo más reciente que quepa.',
    puente: [
      ['Un mensaje', '{"rol": "usuario", "texto": "u1", "tokens": 20}'],
      ['Lo que ocupa', 'mensaje["tokens"]'],
      ['La mochila', 'max_tokens'],
    ],
    ejemplos: py`
CHARLA = [
    {"rol": "usuario", "texto": "u1", "tokens": 20},
    {"rol": "asistente", "texto": "a1", "tokens": 30},
    {"rol": "usuario", "texto": "u2", "tokens": 10},
    {"rol": "asistente", "texto": "a2", "tokens": 20},
]
PEDIDO = [
    {"rol": "asistente", "texto": "pide", "tokens": 30},
    {"rol": "herramienta", "texto": "r1", "tokens": 5},
    {"rol": "herramienta", "texto": "r2", "tokens": 5},
    {"rol": "asistente", "texto": "fin", "tokens": 10},
]
SISTEMA = [{"rol": "sistema", "texto": "S", "tokens": 10}]
def textos(mensajes):
    return [m["texto"] for m in mensajes]
`,
    exporta: ['recortar'],
    pasos: [
      {
        id: 'mochila', tipo: 'adivina', titulo: '¿Cuántos caben?',
        pide: 'El programa mete mensajes empezando por el <b>más nuevo</b> y para en cuanto uno no cabe. <b>¿Qué número imprime?</b>',
        codigo: py`
pesos = [10, 30, 10, 20]      # del más viejo al más nuevo
hueco = 45
caben = 0
for peso in reversed(pesos):  # reversed empieza por el final
    if peso > hueco:
        break
    hueco = hueco - peso
    caben = caben + 1
print(caben)`,
        pistas: ['Apunta cuánto vale <code>hueco</code> después de cada vuelta. Empieza por el 20 del final.', '<code>break</code> sale del bucle. Lo que quede por mirar ya no se mira.'],
        chuleta: ['break'],
        luego: 'Dos. El primero, de 10, habría cabido, pero dejaría un agujero en medio de la conversación.',
      },
      {
        id: 'caben', tipo: 'escribe', titulo: 'Los más recientes',
        pide: 'Lo mismo con mensajes de verdad. Devuelve los que caben, <b>en su orden original</b>. Cambia ese <code>pass</code> por lo que dicen los comentarios.',
        maquina: { nombre: 'los_que_caben', entra: [['mensajes', 'CHARLA', 'u1 (20), a1 (30), u2 (10), a2 (20)'], ['hueco', '55', 'fichas libres']], sale: ['u2, a2', 'los dos mensajes'], amano: 'caben a2 y u2, y quedan 25. a1 ocupa 30: se acabó' },
        codigo: py`
def los_que_caben(mensajes, hueco):
    elegidos = []
    for mensaje in reversed(mensajes):
        # Si no cabe, sal del bucle.
        # Si cabe, resta lo que ocupa y guárdalo delante de los demás.
        pass
    return elegidos
`,
        prueba: 'textos(los_que_caben(CHARLA, 55))',
        tienes: ['CHARLA', 'textos(mensajes)'],
        casos: [
          { que: 'Los dos últimos. u1 cabría, pero dejaría un hueco', llama: 'textos(los_que_caben(CHARLA, 55))', ver: 'los_que_caben(CHARLA, 55)', sale: '["u2", "a2"]' },
          { que: 'Los tres últimos', llama: 'textos(los_que_caben(CHARLA, 60))', ver: 'los_que_caben(CHARLA, 60)', sale: '["a1", "u2", "a2"]' },
          { que: 'Si hay sitio, todos', llama: 'textos(los_que_caben(CHARLA, 100))', ver: 'los_que_caben(CHARLA, 100)', sale: '["u1", "a1", "u2", "a2"]' },
          { que: 'Si no cabe ni el último, ninguno', llama: 'textos(los_que_caben(CHARLA, 15))', ver: 'los_que_caben(CHARLA, 15)', sale: '[]' },
        ],
        pistas: ['Cada mensaje es un diccionario. Lo que ocupa está en <code>mensaje["tokens"]</code>.', 'Es el programa del paso anterior, pero en vez de contar, guarda.', 'Vas del más nuevo al más viejo. Si te salen al revés, mira en la chuleta cómo se mete algo por delante.'],
        chuleta: ['delante', 'break', 'dic'],
        luego: 'Esta es la memoria a corto plazo de casi todos los chats.',
      },
      {
        id: 'huerfanos', tipo: 'escribe', titulo: 'Fuera huérfanos',
        pide: 'Si al cortar, lo primero que queda es el resultado de una herramienta, su petición se ha perdido y el modelo no entiende nada. <b>Quita del principio</b> los mensajes con rol <code>"herramienta"</code>. Puede haber varios seguidos.',
        maquina: { nombre: 'sin_huerfanos', entra: [['mensajes', 'r1, r2, fin', 'r1 y r2 son de herramienta']], sale: ['fin'] },
        codigo: py`
def sin_huerfanos(mensajes):
    
    return mensajes
`,
        prueba: 'textos(sin_huerfanos(PEDIDO[1:]))',
        tienes: ['PEDIDO', 'textos(mensajes)'],
        casos: [
          { que: 'Dos huérfanos seguidos', llama: 'textos(sin_huerfanos(PEDIDO[1:]))', ver: 'sin_huerfanos([r1, r2, fin])', sale: '["fin"]' },
          { que: 'Con su petición delante, se quedan', llama: 'textos(sin_huerfanos(PEDIDO))', ver: 'sin_huerfanos([pide, r1, r2, fin])', sale: '["pide", "r1", "r2", "fin"]' },
          { que: 'Si solo hay huérfanos, no queda nada', llama: 'textos(sin_huerfanos(PEDIDO[1:3]))', ver: 'sin_huerfanos([r1, r2])', sale: '[]' },
        ],
        pistas: ['«Mientras el primero sea de herramienta, quítalo.» Eso es un <code>while</code>.', 'Todos menos el primero son <code>mensajes[1:]</code>.', 'Si la lista se queda vacía, no hay primero al que mirar. Pregunta antes si queda alguno: una lista vacía cuenta como falso.'],
        chuleta: ['while', 'delante', 'logica'],
        luego: 'Un detalle de dos líneas que evita un error de los que no se entienden.',
      },
      {
        id: 'recortar', tipo: 'rellena', titulo: 'La mochila completa',
        pide: 'Junta las piezas. Los mensajes con rol <code>"sistema"</code> viajan siempre; en lo que sobra, los más recientes, sin huérfanos. Rellena los <b>tres huecos</b>.',
        maquina: { nombre: 'recortar', entra: [['mensajes', 'S, u1, a1, u2, a2'], ['max_tokens', '65']], sale: ['S, u2, a2'], amano: 'S ocupa 10, así que quedan 55 para los demás' },
        codigo: py`
def recortar(mensajes, max_tokens):
    sistema = [m for m in mensajes if m["rol"] == "sistema"]
    # Los demás: todos los que no son de sistema.
    charla = [m for m in mensajes if ___]
    # ¿Cuánto ocupan los de sistema?
    hueco = max_tokens - ___
    recientes = los_que_caben(charla, hueco)
    # Detrás de los de sistema van los recientes, sin huérfanos.
    return sistema + ___
`,
        prueba: 'textos(recortar(SISTEMA + CHARLA, 65))',
        tienes: ['los_que_caben(mensajes, hueco)', 'sin_huerfanos(mensajes)'],
        casos: [
          { que: 'Sistema y los dos últimos', llama: 'textos(recortar(SISTEMA + CHARLA, 65))', ver: 'recortar([S, u1, a1, u2, a2], 65)', sale: '["S", "u2", "a2"]' },
          { que: 'Si cabe todo, viaja todo', llama: 'textos(recortar(SISTEMA + CHARLA, 90))', ver: 'recortar([S, u1, a1, u2, a2], 90)', sale: '["S", "u1", "a1", "u2", "a2"]' },
          { que: 'Sin resultados huérfanos', llama: 'textos(recortar(SISTEMA + PEDIDO, 35))', ver: 'recortar([S, pide, r1, r2, fin], 35)', sale: '["S", "fin"]' },
          { que: 'Sistema viaja aunque no quepa nada más', llama: 'textos(recortar(SISTEMA + CHARLA, 12))', ver: 'recortar([S, u1, a1, u2, a2], 12)', sale: '["S"]' },
        ],
        pistas: ['La línea de arriba filtra los de sistema. ¿Cómo se pregunta lo contrario de <code>==</code>?', 'Hay que sumar los <code>tokens</code> de una lista de mensajes. La chuleta tiene una forma de hacerlo en una línea.', 'El último hueco es una llamada a la función del paso anterior.'],
        chuleta: ['comp', 'suma'],
        luego: 'Tu agente ya sabe olvidar con criterio.',
      },
    ],
  },
  campo: {
    pasos: [
      'Guarda la conversación en SQLite con <code>sqlite3</code>, que ya viene con Python.',
      'Usa dos tablas: mensajes de la sesión y datos duraderos de cada persona.',
      'Al arrancar, mete en el contexto solo lo duradero que haga falta.',
    ],
    cmd: 'uv run memoria.py',
    hecho: 'Le dices tu nombre, cierras el programa, lo abres otra vez y te saluda por tu nombre.',
    enlaces: [{ t: 'Python: sqlite3, en español', u: 'https://docs.python.org/es/3/library/sqlite3.html' }],
  },
},
{
  id: 'router', acto: 'entrada', corto: 'Router', min: 25,
  titulo: 'El recepcionista',
  objetivo: 'Mandar cada pregunta por el camino más barato que la resuelve.',
  juega: {
    texto: 'Doce preguntas repartidas en el mapa de significados. Arrastra los tres mostradores: cada pregunta va al que tenga más cerca. También puedes moverlos con las flechas del teclado.',
    metas: ['Las 12 preguntas en su mostrador'],
  },
  idea: [
    'No todo merece un modelo grande. Un saludo se contesta con una regla, una duda con tus documentos y una orden con una herramienta.',
    'Un buen router también sabe dudar: si nada se parece lo suficiente, pregunta en vez de inventar.',
  ],
  busca: ['semantic router', 'clasificación de intención', 'SLM'],
  programa: {
    texto: 'Cada mostrador tiene varias frases de ejemplo, convertidas en vectores. Tu <code>coseno</code> dice a cuál se parece más la pregunta.',
    usa: ['embeddings'],
    puente: [
      ['Una pregunta en el mapa', 'vector = [1, 0.1, 0]'],
      ['Un mostrador', '"rag": [ejemplo, ejemplo]'],
      ['Lo cerca que está', 'coseno(vector, ejemplo)'],
    ],
    ejemplos: py`
RUTAS = {
    "rapida": [[1, 0, 0], [0.9, 0.2, 0]],
    "rag": [[0, 1, 0]],
    "herramientas": [[0, 0, 1], [0, 0.3, 1]],
}
`,
    exporta: ['enrutar'],
    pasos: [
      {
        id: 'concurso', tipo: 'adivina', titulo: 'Un concurso',
        pide: 'Gana la ruta que supere el récord. Sigue el bucle vuelta a vuelta: <b>¿qué nombre imprime?</b>',
        codigo: py`
notas = {"rapida": 0.31, "rag": 0.82, "herramientas": 0.64}

mejor = "nadie"
record = 0.5
for ruta, nota in notas.items():
    if nota > record:
        record = nota
        mejor = ruta
print(mejor)`,
        pistas: ['Apunta cuánto vale <code>record</code> después de cada vuelta.', 'Cuando le toca a «herramientas», el récord ya no es 0,5.'],
        chuleta: ['items'],
        luego: 'Quedarse con el mejor de una lista siempre es así: un récord y un <code>if</code>.',
      },
      {
        id: 'nota', tipo: 'escribe', titulo: 'La nota de un mostrador',
        pide: 'Un mostrador vale lo que su ejemplo <b>más parecido</b>, no la media. Recorre los ejemplos y devuelve el mejor coseno.',
        maquina: { nombre: 'nota_de_ruta', entra: [['vector', '[1, 0]', 'la pregunta'], ['ejemplos', '[[0, 1], [1, 0]]']], sale: ['1'], amano: 'con el primero, 0. Con el segundo, 1. Se queda el 1' },
        codigo: py`
def nota_de_ruta(vector, ejemplos):
    mejor = -1
    for ejemplo in ejemplos:
        
    return mejor
`,
        prueba: 'nota_de_ruta([1, 0], [[0, 1], [1, 0]])',
        tienes: ['coseno(a, b)'],
        casos: [
          { que: 'El mejor, no la media', llama: 'nota_de_ruta([1, 0], [[0, 1], [1, 0]])', sale: '1' },
          { que: 'Da igual en qué orden estén', llama: 'nota_de_ruta([3, 4], [[4, 3], [0, -1]])', sale: '0.96' },
          { que: 'Sin ejemplos, lo peor posible', llama: 'nota_de_ruta([1, 0], [])', sale: '-1' },
        ],
        pistas: ['Es el concurso del paso anterior, con el coseno como nota.', 'Calcula el coseno una vez, guárdalo en una variable y compáralo con <code>mejor</code>.'],
        chuleta: ['if', 'minmax'],
        luego: 'Empieza en −1 porque es el coseno más bajo que existe: cualquiera lo supera.',
      },
      {
        id: 'enrutar', tipo: 'escribe', titulo: 'Elegir mostrador',
        pide: 'Completa las dos partes que faltan: quedarte con la ruta de <b>mejor nota</b> y, si esa nota <b>no llega al umbral</b>, devolver <code>"duda"</code>.',
        maquina: { nombre: 'enrutar', entra: [['vector', '[0.1, 1, 0.2]', 'la pregunta'], ['rutas', 'RUTAS', 'rapida, rag y herramientas'], ['umbral', '0.5']], sale: ['"rag"', 'el mostrador'] },
        codigo: py`
def enrutar(vector, rutas, umbral=0.5):
    mejor_ruta = "duda"
    mejor_nota = -1
    for nombre, ejemplos in rutas.items():
        nota = nota_de_ruta(vector, ejemplos)
        # ¿Es la mejor hasta ahora?
        
    # ¿Y si ni la mejor llega al umbral?
    
    return mejor_ruta
`,
        prueba: 'enrutar([0.1, 1, 0.2], RUTAS)',
        tienes: ['nota_de_ruta(vector, ejemplos)', 'RUTAS'],
        casos: [
          { que: 'Una duda, a la biblioteca', llama: 'enrutar([0.1, 1, 0.2], RUTAS)', sale: '"rag"' },
          { que: 'Un saludo, por la vía rápida', llama: 'enrutar([1, 0.1, 0], RUTAS)', sale: '"rapida"' },
          { que: 'Una orden, a las herramientas', llama: 'enrutar([0, 0.2, 0.9], RUTAS)', sale: '"herramientas"' },
          { que: 'No se parece a nada', llama: 'enrutar([-1, -1, -1], RUTAS)', sale: '"duda"' },
          { que: 'Se parece un poco a todo, con umbral alto', llama: 'enrutar([1, 1, 1], RUTAS, 0.9)', sale: '"duda"' },
          { que: 'Justo en el umbral, pasa', llama: 'enrutar([1, 0], {"a": [[2, 0]]}, 1)', sale: '"a"' },
        ],
        pistas: ['Cuando una nota gana, hay que apuntar dos cosas: la nota y el nombre.', 'La segunda pregunta va después del bucle, a la altura del <code>for</code>. Si va dentro, decides antes de verlas todas.', '«No llegar» es ser menor. Si es igual, llega.'],
        chuleta: ['if', 'items'],
        luego: 'Tu agente ya sabe por dónde ir, y sabe decir «no te he entendido».',
      },
    ],
  },
  campo: {
    pasos: [
      'Escribe 30 frases reales, 10 por ruta, y saca sus vectores con tu modelo de embeddings.',
      'Usa 5 de cada ruta como ejemplos y guarda las otras 15 para el examen.',
      'Mira una por una las que falla: casi siempre falta un ejemplo.',
    ],
    cmd: 'uv run --with ollama router.py',
    hecho: 'Acierta 13 de 15 o más, y sabes explicar cada fallo.',
    enlaces: [],
  },
},
);
