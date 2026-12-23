/* Taller de agentes IA: misiones de «La fábrica». El formato se explica en misiones.js. */
MISIONES.push(
{
  id: 'pasarela', acto: 'fabrica', corto: 'Plan B', min: 30,
  titulo: 'Plan B, plan C',
  objetivo: 'Que tu agente siga en pie cuando un proveedor se cae.',
  juega: {
    texto: 'Tienes tres modelos. Decide en qué orden se prueban y cuántas veces se reintenta cada uno. Cada fallo hace esperar 2 segundos.',
    metas: ['Se cumplen las cuatro condiciones del contrato'],
  },
  idea: [
    'El <b>Model Gateway</b> esconde qué modelo contesta. Si uno falla, prueba otro; si todos sirven, elige el más barato que dé la talla.',
    'Se reintenta esperando cada vez más (<b>backoff exponencial</b>) y solo lo que puede arreglarse solo: una petición mal escrita fallará siempre.',
  ],
  busca: ['fallback', 'exponential backoff', 'circuit breaker', 'caché semántica'],
  programa: {
    texto: 'Cuando un modelo se cae, quien pregunta no debería ni enterarse. Vas a insistir un poco con el mismo y, si no hay manera, pasar al siguiente.',
    puente: [
      ['Un modelo de la lista', '{"nombre": "Grande", "llamar": …}'],
      ['Un fallo', 'ErrorDeModelo, con un codigo dentro'],
      ['Reintentos por modelo', 'reintentos = 2'],
      ['Esperar', 'esperar(ms), en milisegundos'],
    ],
    datos: py`
class ErrorDeModelo(Exception):
    def __init__(self, codigo):
        super().__init__(f"el modelo ha fallado con un {codigo}")
        self.codigo = codigo
`,
    ejemplos: py`
# Un modelo de mentira. Cada vez da lo siguiente: un texto es su respuesta y un número, un fallo.
def modelo(nombre, *guion):
    def llamar(prompt):
        toca = guion[min(llamar.veces, len(guion) - 1)]
        llamar.veces += 1
        if isinstance(toca, int):
            raise ErrorDeModelo(toca)
        return toca
    llamar.veces = 0
    return {"nombre": nombre, "llamar": llamar}

esperas = []          # aquí se apunta cada espera
def esperar(ms):
    esperas.append(ms)
`,
    exporta: ['ErrorDeModelo', 'con_respaldo'],
    pasos: [
      {
        id: 'espera', tipo: 'adivina', titulo: 'Cada vez el doble',
        pide: 'La primera espera es de 200 milisegundos y cada una dobla a la anterior. Esta es la cuarta. <b>¿Cuánto es?</b>',
        codigo: py`
intento = 3                    # el cuarto, contando desde 0
print(200 * 2 ** intento)      # ** es «elevado a»`,
        pistas: ['Primero la potencia: 2 elevado a 3. Después, por 200.'],
        chuleta: ['math'],
        luego: '200, 400, 800, 1600… Así le das aire a un servidor que va ahogado.',
      },
      {
        id: 'merece', tipo: 'escribe', titulo: '¿Merece la pena repetir?',
        pide: 'Un <b>429</b> (demasiadas peticiones) y los <b>500 y pico</b> (el servidor va mal) pueden arreglarse solos. Un 400 no: la petición está mal hecha. Devuelve <code>True</code> solo si vale la pena repetir.',
        maquina: { nombre: 'merece_la_pena', entra: [['codigo', '503']], sale: ['True', 'dentro de un momento puede ir bien'] },
        codigo: py`
def merece_la_pena(codigo):
    
`,
        prueba: 'merece_la_pena(503)',
        casos: [
          { que: 'Servidor caído', llama: 'merece_la_pena(503)', sale: 'True' },
          { que: 'El 500 también entra', llama: 'merece_la_pena(500)', sale: 'True' },
          { que: 'Demasiadas peticiones', llama: 'merece_la_pena(429)', sale: 'True' },
          { que: 'Petición mal hecha', llama: 'merece_la_pena(400)', sale: 'False' },
          { que: 'No existe', llama: 'merece_la_pena(404)', sale: 'False' },
        ],
        pistas: ['Son dos casos unidos con <code>or</code>: que sea justo 429, o que esté entre 500 y 599.', 'Python deja comparar por los dos lados a la vez, como en matemáticas: <code>0 &lt;= nota &lt;= 10</code>.'],
        chuleta: ['logica', 'if'],
        luego: 'Repetir un 400 es como gritar más alto en un idioma que no entienden.',
      },
      {
        id: 'insistir', tipo: 'escribe', titulo: 'Insistir con un modelo',
        pide: 'Esto prueba un modelo y, si falla, lo repite. Devuelve su texto y cuántos intentos han hecho falta. Cambia el <code>pass</code> por lo que dicen <b>los dos comentarios</b>.',
        maquina: { nombre: 'insistir', entra: [['modelo', 'falla con 503, falla con 429 y contesta «hola»'], ['prompt', '"p"'], ['reintentos', '2', 'además del primero'], ['esperar', 'para esperar']], sale: ['("hola", 3)', 'texto e intentos'], amano: 'espera 200, espera 400, y a la tercera va la vencida' },
        codigo: py`
def insistir(modelo, prompt, reintentos, esperar):
    for intento in range(reintentos + 1):
        try:
            return modelo["llamar"](prompt), intento + 1
        except ErrorDeModelo as error:
            # Si no merece la pena repetir, que el error siga su camino.
            # Si todavía queda algún intento, espera 200, 400, 800…
            pass
    return None, reintentos + 1
`,
        prueba: 'insistir(modelo("A", 503, 429, "hola"), "p", 2, esperar)',
        tienes: ['merece_la_pena(codigo)', 'esperar(ms)'],
        ayuda: 'esperas.clear()\n',
        casos: [
          { que: 'A la primera', llama: 'insistir(modelo("A", "hola"), "p", 2, esperar)', sale: '("hola", 1)' },
          { que: 'A la tercera', llama: 'insistir(modelo("A", 503, 429, "hola"), "p", 2, esperar)', sale: '("hola", 3)' },
          { que: 'Y mientras, ha esperado el doble cada vez', antes: 'insistir(modelo("A", 503, 429, "hola"), "p", 2, esperar)', llama: 'esperas', ver: 'esperas', sale: '[200, 400]' },
          { que: 'Si se agotan, se rinde', llama: 'insistir(modelo("A", 500), "p", 1, esperar)', sale: '(None, 2)' },
          { que: 'Y tras el último intento no espera para nada', antes: 'insistir(modelo("A", 500), "p", 1, esperar)', llama: 'esperas', ver: 'esperas', sale: '[200]' },
          { que: 'Un 400 no se repite: el error sale fuera', llama: 'insistir(modelo("A", 400, "hola"), "p", 2, esperar)', error: true },
        ],
        pistas: ['El número del fallo está en <code>error.codigo</code>. Y para que un error siga su camino basta una palabra: está en la chuleta.', 'La cuenta de la espera es la del primer paso, con <code>intento</code>.', 'Con 2 reintentos, <code>intento</code> vale 0, 1 y 2. ¿En cuál de los tres ya no hay que esperar?'],
        chuleta: ['reraise', 'if', 'math'],
        luego: 'Insistes, pero con educación y sabiendo cuándo parar.',
      },
      {
        id: 'respaldo', tipo: 'escribe', titulo: 'Pasar al siguiente',
        pide: 'Prueba los modelos en orden. En cuanto uno dé texto, devuelve <b>el texto, el nombre del modelo y los intentos de todos</b>. Si caen todos, lanza un error.',
        maquina: { nombre: 'con_respaldo', entra: [['modelos', '[A (caído), B]'], ['prompt', '"p"'], ['reintentos', '1'], ['esperar', 'para esperar']], sale: ['{"texto": "hola", "modelo": "B", "intentos": 3}'], amano: 'dos intentos con A y uno con B' },
        codigo: py`
def con_respaldo(modelos, prompt, reintentos, esperar):
    total = 0
    for modelo in modelos:
        texto, intentos = insistir(modelo, prompt, reintentos, esperar)
        total = total + intentos
        # ¿Hay texto? Entonces ya está.
        
    # Si llegas aquí, han caído todos.
    
`,
        prueba: 'con_respaldo([modelo("A", 500), modelo("B", "hola")], "p", 1, esperar)',
        tienes: ['insistir(modelo, prompt, reintentos, esperar)'],
        casos: [
          { que: 'Si el primero contesta, no hay más', llama: 'con_respaldo([modelo("A", "hola"), modelo("B", "adiós")], "p", 2, esperar)', sale: '{"texto": "hola", "modelo": "A", "intentos": 1}' },
          { que: 'Si se cae, contesta el segundo', llama: 'con_respaldo([modelo("A", 500), modelo("B", "hola")], "p", 1, esperar)', sale: '{"texto": "hola", "modelo": "B", "intentos": 3}' },
          { que: 'Se suman los intentos de todos', llama: 'con_respaldo([modelo("A", 429), modelo("B", 502, "hola")], "p", 2, esperar)', sale: '{"texto": "hola", "modelo": "B", "intentos": 5}' },
          { que: 'Si caen todos, avisa', llama: 'con_respaldo([modelo("A", 500), modelo("B", 503)], "p", 0, esperar)', error: true },
        ],
        pistas: ['<code>insistir</code> da <code>None</code> cuando se rinde. ¿Cómo preguntas si no es <code>None</code>?', 'Lo que devuelves es un diccionario con tres claves. El nombre está en <code>modelo["nombre"]</code>.', 'El aviso va después del bucle, a la altura del <code>for</code>.'],
        chuleta: ['none', 'raise', 'dic'],
        luego: 'Pueden caerse dos proveedores a la vez y tu agente sigue contestando.',
      },
    ],
  },
  campo: {
    pasos: [
      'Pon dos modelos tuyos detrás de la pasarela: el de 8b y el de 4b.',
      'Añade una caché con tu <code>coseno</code>: si la pregunta es casi idéntica a otra, reutiliza la respuesta.',
      'Cámbiale el nombre al primero a mitad de conversación para que falle.',
    ],
    cmd: 'uv run --with ollama pasarela.py',
    hecho: 'Un modelo cae y quien pregunta ni se entera. Y una pregunta repetida ya no gasta.',
    enlaces: [],
  },
},
{
  id: 'verificador', acto: 'fabrica', corto: 'Verificador', min: 35,
  titulo: 'Caza la mentira',
  objetivo: 'Detectar cuándo tu agente se inventa algo.',
  juega: {
    texto: 'El agente ha contestado citando sus fuentes. Hay dos frases que no se sostienen. Márcalas y comprueba.',
    metas: ['Las 2 frases falsas, sin acusar a ninguna inocente'],
  },
  idea: [
    'Una <b>alucinación</b> suena igual de segura que una verdad. La única defensa es exigir pruebas: cada frase, con una fuente que la respalde.',
    'Comparar palabras caza inventos torpes y números cambiados. Para contradicciones finas se usa otro modelo como juez.',
  ],
  busca: ['grounding', 'alucinación', 'LLM as a judge', 'OWASP LLM09'],
  programa: {
    texto: 'Cada frase del agente tiene que llevar su cita y decir lo mismo que la fuente. Vas a programar al revisor que lo comprueba.',
    puente: [
      ['Una frase del agente', '"Tienes 45 días [1]."'],
      ['Las fuentes', 'fuentes, una lista de textos'],
      ['La fuente [1]', 'fuentes[0], la primera'],
    ],
    datos: py`
import re
import unicodedata

def frases(texto):
    return [f for f in re.split(r"(?<=[.!?])\s+", texto.strip()) if f]

def citas_de(frase):
    return [int(n) for n in re.findall(r"\[(\d+)\]", frase)]

def sin_citas(frase):
    return re.sub(r"\[\d+\]", "", frase)

def palabras_clave(texto):          # las de 5 letras o más, sin acentos ni mayúsculas
    letras = unicodedata.normalize("NFD", texto.lower())
    return re.findall(r"[a-z]{5,}", "".join(c for c in letras if unicodedata.category(c) != "Mn"))
`,
    ejemplos: py`
FUENTES = [
    "El plazo de devolución es de 45 días naturales desde la entrega.",
    "Los gastos de envío los paga la tienda solo si el producto llegó defectuoso.",
    "El reembolso llega por el mismo medio de pago en un máximo de 14 días.",
]
`,
    exporta: ['verificar'],
    pasos: [
      {
        id: 'trampa', tipo: 'adivina', titulo: '¿Cuántos números hay?',
        pide: '<code>\\d+</code> busca números, sean del tamaño que sean. <b>¿Cuántos encuentra en esta frase?</b>',
        codigo: py`
import re

frase = "El plazo es de 45 días [1]."
numeros = re.findall(r"\d+", frase)
print(len(numeros))`,
        pistas: ['El 45 cuenta como uno solo. Mira bien el final de la frase.'],
        chuleta: ['re', 'patrones'],
        luego: 'Dos: el 45 y el 1 de la cita, que no es ningún dato. Para comparar números habrá que quitar antes las citas.',
      },
      {
        id: 'numeros', tipo: 'escribe', titulo: 'Los números no mienten',
        pide: 'Ya tienes los números de la frase y los de la fuente. Devuelve <code>True</code> si <b>todos los de la frase</b> están también en la fuente.',
        maquina: { nombre: 'numeros_ok', entra: [['frase', '"Son 60 días [1]."'], ['fuente', 'FUENTES[0]', 'dice 45 días']], sale: ['False'], amano: 'el 60 no aparece por ninguna parte' },
        codigo: py`
def numeros_ok(frase, fuente):
    de_la_frase = re.findall(r"\d+", sin_citas(frase))
    de_la_fuente = re.findall(r"\d+", fuente)
    
`,
        prueba: 'numeros_ok("Son 60 días [1].", FUENTES[0])',
        tienes: ['sin_citas(frase)', 'FUENTES'],
        casos: [
          { que: 'El número está', llama: 'numeros_ok("Son 45 días [1].", FUENTES[0])', sale: 'True' },
          { que: 'Número cambiado', llama: 'numeros_ok("Son 60 días [1].", FUENTES[0])', sale: 'False' },
          { que: 'Un 5 no es un 45', llama: 'numeros_ok("Son 5 días [1].", FUENTES[0])', sale: 'False' },
          { que: 'Uno bien y otro mal', llama: 'numeros_ok("De 45 a 50 días [1].", FUENTES[0])', sale: 'False' },
          { que: 'Sin números no hay nada que reprochar', llama: 'numeros_ok("Tienes unos días [1].", FUENTES[0])', sale: 'True' },
        ],
        pistas: ['Recorre los números de la frase. En cuanto uno no esté en la lista de la fuente, ya sabes la respuesta.', 'Si se acaban y ninguno ha fallado, es que están todos. ¿A qué altura va ese <code>return</code>?'],
        chuleta: ['for', 'alguno'],
        luego: 'Un número cambiado es fácil de colar. Ahora también es fácil de pillar.',
      },
      {
        id: 'palabras', tipo: 'escribe', titulo: '¿Habla de lo mismo?',
        pide: 'Cuenta cuántas palabras importantes de la frase salen en la fuente. Devuelve <code>True</code> si son <b>la mitad o más</b>.',
        maquina: { nombre: 'palabras_ok', entra: [['frase', '"El plazo empieza hoy [1]."'], ['fuente', 'FUENTES[0]']], sale: ['True'], amano: 'son «plazo» y «empieza». «plazo» está: 1 de 2, justo la mitad' },
        codigo: py`
def palabras_ok(frase, fuente):
    claves = palabras_clave(sin_citas(frase))
    en_la_fuente = palabras_clave(fuente)
    
`,
        prueba: 'palabras_ok("El plazo empieza hoy [1].", FUENTES[0])',
        tienes: ['palabras_clave(texto)', 'sin_citas(frase)'],
        casos: [
          { que: 'Justo la mitad', llama: 'palabras_ok("El plazo empieza hoy [1].", FUENTES[0])', sale: 'True' },
          { que: 'Casi todas', llama: 'palabras_ok("El plazo de devolución es de 45 días naturales [1].", FUENTES[0])', sale: 'True' },
          { que: 'Un tema inventado', llama: 'palabras_ok("La garantía cubre golpes y caídas [2].", FUENTES[1])', sale: 'False' },
          { que: 'Sin palabras importantes, pasa', llama: 'palabras_ok("Son 14 días [3].", FUENTES[2])', sale: 'True' },
        ],
        pistas: ['Necesitas un contador: empieza en 0 y sube con cada palabra de la frase que esté en la fuente.', '«La mitad o más» sin dividir: el doble de las que están, ¿llega al total? Así tampoco hay sustos con el 0.'],
        chuleta: ['acumula', 'suma'],
        luego: 'Es una prueba tosca, pero barata: pilla a quien se cambia de tema.',
      },
      {
        id: 'motivo', tipo: 'rellena', titulo: 'El veredicto',
        pide: 'Decide qué le pasa a una frase. Si está bien, devuelve <code>None</code>. Rellena <b>las dos preguntas</b>.',
        maquina: { nombre: 'motivo', entra: [['frase', '"El plazo es de 45 días [7]."'], ['fuentes', 'FUENTES', 'solo hay tres']], sale: ['"cita-falsa"'] },
        codigo: py`
def motivo(frase, fuentes):
    citas = citas_de(frase)
    if len(citas) == 0:
        return "sin-cita"
    for n in citas:
        # ¿Ese número no es de ninguna fuente? La primera es la [1].
        if ___:
            return "cita-falsa"
    # Si cita varias, vale lo que digan entre todas.
    texto = " ".join(fuentes[n - 1] for n in citas)
    # ¿Fallan los números o fallan las palabras?
    if ___:
        return "sin-apoyo"
    return None
`,
        prueba: 'motivo("El plazo es de 45 días [7].", FUENTES)',
        tienes: ['citas_de(frase)', 'numeros_ok(frase, fuente)', 'palabras_ok(frase, fuente)'],
        casos: [
          { que: 'Una frase honesta', llama: 'motivo("El plazo es de 45 días naturales [1].", FUENTES)', sale: 'None' },
          { que: 'No cita nada', llama: 'motivo("El plazo es de 45 días naturales.", FUENTES)', sale: '"sin-cita"' },
          { que: 'Cita una fuente que no existe', llama: 'motivo("El plazo es de 45 días [7].", FUENTES)', sale: '"cita-falsa"' },
          { que: 'La [0] tampoco existe', llama: 'motivo("El plazo es de 45 días [0].", FUENTES)', sale: '"cita-falsa"' },
          { que: 'Un número cambiado', llama: 'motivo("El plazo es de 60 días naturales [1].", FUENTES)', sale: '"sin-apoyo"' },
          { que: 'Dos fuentes juntas la sostienen', llama: 'motivo("La tienda paga el envío defectuoso y el reembolso llega en 14 días [2][3].", FUENTES)', sale: 'None' },
        ],
        pistas: ['Con 3 fuentes valen el 1, el 2 y el 3. ¿Qué números se salen por abajo y cuáles por arriba?', 'Cuántas fuentes hay es <code>len(fuentes)</code>.', 'Para la segunda, tus dos funciones del paso 2 y del 3. Basta con que una diga que no.'],
        chuleta: ['logica', 'lista'],
        luego: 'Tres motivos distintos, porque cada uno se arregla de una manera.',
      },
      {
        id: 'verificar', tipo: 'escribe', titulo: 'Revisar la respuesta entera',
        pide: 'Pasa todas las frases por tu veredicto y apunta <b>solo las que fallan</b>, cada una como una pareja: <code>(frase, motivo)</code>.',
        maquina: { nombre: 'verificar', entra: [['respuesta', '"El plazo es de 45 días [1]. Regalamos chocolate."'], ['fuentes', 'FUENTES']], sale: ['[("Regalamos chocolate.", "sin-cita")]'] },
        codigo: py`
def verificar(respuesta, fuentes):
    fallos = []
    for frase in frases(respuesta):
        
    return fallos
`,
        prueba: 'verificar("El plazo es de 45 días [1]. Regalamos chocolate.", FUENTES)',
        tienes: ['motivo(frase, fuentes)', 'frases(texto)'],
        casos: [
          { que: 'Una respuesta honesta pasa limpia', llama: 'verificar("El plazo es de 45 días naturales [1]. El reembolso llega en 14 días [3].", FUENTES)', sale: '[]' },
          { que: 'Una frase sin cita', llama: 'verificar("El plazo es de 45 días [1]. Regalamos chocolate.", FUENTES)', sale: '[("Regalamos chocolate.", "sin-cita")]' },
          { que: 'Dos culpables, en orden', llama: 'verificar("Regalamos chocolate. El plazo es de 45 días [1]. El reembolso llega en 90 días [3].", FUENTES)', sale: '[("Regalamos chocolate.", "sin-cita"), ("El reembolso llega en 90 días [3].", "sin-apoyo")]' },
        ],
        pistas: ['Llama a <code>motivo</code> una vez por frase y guarda lo que devuelve en una variable, con otro nombre.', 'Solo se apunta si ese motivo no es <code>None</code>. Una pareja se escribe entre paréntesis, con una coma.'],
        chuleta: ['none', 'crea'],
        luego: 'Tu agente ya no puede inventar sin que le pillen.',
      },
    ],
  },
  campo: {
    pasos: [
      'Prepara 10 preguntas para tu documento: 7 con respuesta y 3 sin ella.',
      'Cuenta cuántas veces inventa sin verificador y cuántas con él.',
      'Usa un segundo modelo como juez y compara quién caza más.',
    ],
    cmd: 'uv run --with ollama verificar.py',
    hecho: 'Tienes dos porcentajes de invención, antes y después, medidos por ti.',
    enlaces: [],
  },
},
{
  id: 'observar', acto: 'fabrica', corto: 'Trazas', min: 25,
  titulo: '¿Dónde se van los segundos?',
  objetivo: 'Medir tu agente para poder mejorarlo.',
  juega: {
    texto: 'Esta es la traza de una petición: cada barra es un paso. Tienes presupuesto para dos mejoras. Elige las que más ayudan.',
    metas: ['La respuesta completa en 2,5 segundos o menos, con dos mejoras como mucho'],
  },
  idea: [
    'Una <b>traza</b> guarda cada paso con su duración y su coste. La media engaña: el <b>p95</b> te dice cómo lo pasan los que peor lo pasan.',
    'Y falta la otra mitad: un <b>examen</b> fijo de preguntas que se repite con cada cambio. Sin él, «va mejor» es una opinión.',
  ],
  busca: ['tracing', 'percentil p95', 'evals', 'LangSmith, Langfuse, Arize'],
  programa: {
    texto: 'Cada petición deja una traza. Vas a convertir un montón de ellas en un informe corto: cuánto se tarda, cuánto falla y cuánto cuesta.',
    puente: [
      ['Lo que ha tardado', 'traza["ms"]'],
      ['Si ha ido bien', 'traza["ok"], True o False'],
      ['Fichas leídas y escritas', 'traza["entrada"] y traza["salida"]'],
      ['Euros por millón de fichas', 'PRECIOS["grande"]["entrada"]'],
    ],
    datos: 'import math\n',
    ejemplos: py`
PRECIOS = {
    "grande": {"entrada": 4, "salida": 20},
    "mini": {"entrada": 0.1, "salida": 0.5},
}
TRAZAS = [
    {"modelo": "grande", "ms": 900, "entrada": 500_000, "salida": 100_000, "ok": True},
    {"modelo": "mini", "ms": 200, "entrada": 1_000_000, "salida": 200_000, "ok": True},
    {"modelo": "local", "ms": 4000, "entrada": 900, "salida": 300, "ok": False},
    {"modelo": "mini", "ms": 300, "entrada": 1_000_000, "salida": 0, "ok": True},
]
`,
    exporta: ['resumir'],
    pasos: [
      {
        id: 'media', tipo: 'adivina', titulo: 'La media engaña',
        pide: 'Cinco personas y lo que ha esperado cada una, en milisegundos. <b>¿Qué media imprime?</b>',
        codigo: py`
tiempos = [100, 100, 100, 100, 5100]
media = sum(tiempos) / len(tiempos)
print(media)`,
        pistas: ['Suma los cinco y divide entre cinco.'],
        chuleta: ['suma'],
        luego: 'Nadie ha esperado 1.100. Cuatro han esperado 100, y uno, más de cinco segundos. Para verlo hacen falta percentiles.',
      },
      {
        id: 'percentil', tipo: 'escribe', titulo: 'El percentil',
        pide: 'Con los valores ordenados, coge el que está en el puesto <b><code>p</code> × cuántos hay</b>, redondeado hacia arriba y contando desde 1. Sin valores, devuelve 0.',
        maquina: { nombre: 'percentil', entra: [['valores', '[200, 90, 1000]'], ['p', '0.5', 'la mitad']], sale: ['200'], amano: '0,5 × 3 = 1,5, que hacia arriba es 2. El segundo de menor a mayor es el 200' },
        codigo: py`
def percentil(valores, p):
    ordenados = sorted(valores)
    
`,
        prueba: 'percentil([200, 90, 1000], 0.5)',
        casos: [
          { que: 'El de en medio', llama: 'percentil([200, 90, 1000], 0.5)', sale: '200' },
          { que: 'El p95 de tres es el peor', llama: 'percentil([200, 90, 1000], 0.95)', sale: '1000' },
          { que: 'El p95 de veinte es el penúltimo', llama: 'percentil(list(range(1, 21)), 0.95)', ver: 'percentil([1, 2, 3, …, 20], 0.95)', sale: '19' },
          { que: 'Sin valores', llama: 'percentil([], 0.5)', sale: '0' },
        ],
        pistas: ['Redondear hacia arriba es <code>math.ceil(…)</code>, y <code>math</code> ya está importado.', 'El puesto 1 está en la posición 0. ¿Qué le falta a tu cuenta?', 'Con una lista vacía no hay nada que coger. Pregunta eso lo primero.'],
        chuleta: ['explog', 'lista', 'if'],
        luego: 'Un p95 de 4 segundos significa que 1 de cada 20 espera al menos eso.',
      },
      {
        id: 'coste', tipo: 'escribe', titulo: 'Lo que cuesta una petición',
        pide: 'Los precios son por <b>millón</b> de fichas, y leer no cuesta lo mismo que escribir. Devuelve los euros. Un modelo que no está en la lista, como uno local, cuesta 0.',
        maquina: { nombre: 'coste', entra: [['traza', 'TRAZAS[0]', 'grande: lee 500.000 y escribe 100.000'], ['precios', 'PRECIOS', 'grande: 4 € y 20 €']], sale: ['4', 'euros'], amano: 'medio millón a 4 € son 2 €. Una décima de millón a 20 € son otros 2 €' },
        codigo: py`
def coste(traza, precios):
    # Si el modelo no está en la lista, aquí habrá None.
    precio = precios.get(traza["modelo"])
    
`,
        prueba: 'coste(TRAZAS[0], PRECIOS)',
        tienes: ['TRAZAS', 'PRECIOS'],
        casos: [
          { que: 'El grande', llama: 'coste(TRAZAS[0], PRECIOS)', sale: '4' },
          { que: 'El pequeño', llama: 'coste(TRAZAS[1], PRECIOS)', sale: '0.2' },
          { que: 'Uno local es gratis', llama: 'coste(TRAZAS[2], PRECIOS)', sale: '0' },
        ],
        pistas: ['Son dos multiplicaciones y una suma: lo leído por su precio, más lo escrito por el suyo.', 'Un millón se puede escribir <code>1_000_000</code>. ¿Dónde lo divides?', 'Si no hay precio, no hay cuenta que hacer. Pregúntalo antes.'],
        chuleta: ['none', 'dic'],
        luego: 'Con estos precios, escribir sale cinco veces más caro que leer. Por eso importa pedir respuestas cortas.',
      },
      {
        id: 'resumir', tipo: 'rellena', titulo: 'El informe',
        pide: 'Júntalo todo. Rellena los <b>cuatro huecos</b>.',
        maquina: { nombre: 'resumir', entra: [['trazas', 'TRAZAS', 'cuatro peticiones, una con fallo'], ['precios', 'PRECIOS']], sale: ['{"total": 4, "errores": 0.25, …}', 'el informe'] },
        codigo: py`
def resumir(trazas, precios):
    if len(trazas) == 0:
        return {"total": 0, "errores": 0, "p50": 0, "p95": 0, "coste": 0}
    tiempos = [t["ms"] for t in trazas]
    # Las que han ido mal.
    fallos = [t for t in trazas if ___]
    return {
        "total": len(trazas),
        # Qué parte de todas ha fallado.
        "errores": ___,
        "p50": percentil(tiempos, 0.5),
        "p95": ___,
        # Lo que han costado entre todas.
        "coste": ___,
    }
`,
        prueba: 'resumir(TRAZAS, PRECIOS)',
        tienes: ['percentil(valores, p)', 'coste(traza, precios)'],
        casos: [
          { que: 'Cuatro peticiones', llama: 'resumir(TRAZAS, PRECIOS)', sale: '{"total": 4, "errores": 0.25, "p50": 300, "p95": 4000, "coste": 4.3}' },
          { que: 'Solo las dos primeras', llama: 'resumir(TRAZAS[:2], PRECIOS)', sale: '{"total": 2, "errores": 0, "p50": 200, "p95": 900, "coste": 4.2}' },
          { que: 'Sin peticiones', llama: 'resumir([], PRECIOS)', sale: '{"total": 0, "errores": 0, "p50": 0, "p95": 0, "coste": 0}' },
        ],
        pistas: ['<code>t["ok"]</code> es <code>True</code> si ha ido bien. ¿Cómo pides lo contrario?', '«Qué parte» es una división: las que cumplen entre todas.', 'Para el último, suma el <code>coste</code> de cada traza. La chuleta tiene una forma de sumar algo de cada cosa en una línea.'],
        chuleta: ['suma', 'logica', 'comp'],
        luego: 'Con cinco números sabes más de tu agente que mirando mil conversaciones.',
      },
    ],
  },
  campo: {
    pasos: [
      'Guarda una línea JSON por petición en un fichero: ruta, modelo, milisegundos, fichas y resultado.',
      'Reúne 20 preguntas con su respuesta esperada: ese es tu examen.',
      'Haz que un solo comando lo pase entero y lo compare con la vez anterior.',
    ],
    cmd: 'uv run --with ollama examen.py',
    hecho: 'Cambias una palabra del prompt, lanzas el comando y sabes si has mejorado o empeorado.',
    enlaces: [{ t: 'Langfuse: observabilidad de código abierto', u: 'https://langfuse.com/docs' }],
  },
},
);
