/* Taller de agentes IA: actos, chuleta de Python y salidas.
   Las misiones están en misiones/*.js, un fichero por acto. Aquí no hay soluciones, a propósito.

   Una misión = juego (juguetes.js) + idea + programa + tarea fuera de la página.
   `programa.pasos` son retos cortos. Tipos:
     adivina   leer unas líneas y decir qué imprimen (la respuesta sale de ejecutarlas)
     ordena    poner en orden las `lineas`, guardadas ya revueltas
     rellena   completar los huecos ___
     arregla   código que falla y hay que corregir
     escribe   terminar una función
   Cada `caso` es { que, llama, sale }: qué se prueba, la llamada y lo que tiene que devolver. Con `error: true`
   tiene que saltar un error; sin `sale`, basta con que se cumpla. `antes` prepara, `ver` y `debe` cambian lo que se enseña.
   El código de un paso puede usar lo de los pasos anteriores, lo de `datos` (que se lleva a mi_agente.py), lo de `ejemplos`
   (que solo sirve para probar aquí) y lo que exportan las misiones de `usa`. */

const py = (...a) => String.raw(...a).replace(/^\n/, '');

const ACTOS = [
  { id: 'cerebro', nombre: 'El cerebro', meta: 'Sabrás qué pasa dentro de un modelo: cómo aprende y cómo elige la siguiente palabra.',
    sigue: { t: 'Google DeepMind: AI Research Foundations', u: 'https://www.skills.google/paths/3135' } },
  { id: 'entrada', nombre: 'La entrada', meta: 'Controlarás quién entra, cuánto gasta y con qué intención.',
    sigue: { t: 'PortSwigger: Web LLM attacks', u: 'https://portswigger.net/web-security/learning-paths/llm-attacks' } },
  { id: 'biblioteca', nombre: 'La biblioteca', meta: 'Tu agente contestará con tus documentos y enseñará de dónde lo saca.',
    sigue: { t: 'Hugging Face: LLM Course', u: 'https://huggingface.co/learn/llm-course' } },
  { id: 'manos', nombre: 'Las manos', meta: 'Dejará de hablar y empezará a hacer cosas, con freno de mano.',
    sigue: { t: 'Hugging Face: AI Agents Course, con certificado gratuito', u: 'https://huggingface.co/learn/agents-course' } },
  { id: 'fabrica', nombre: 'La fábrica', meta: 'Aguantará en producción: no se cae, no inventa y sabes cuánto cuesta.',
    sigue: { t: 'AWS Skill Builder', u: 'https://skillbuilder.aws/' } },
  { id: 'final', nombre: 'El jefe final', meta: 'Tus piezas, conectadas y funcionando de punta a punta.' },
];

const MISIONES = [];

/* La chuleta: solo sintaxis, con ejemplos que no tienen que ver con el reto. */
const CHULETA = {
  lista: { t: 'Sacar algo de una lista', py: py`
notas = [7, 4, 9]
notas[0]      # 7, el primero
notas[-1]     # 9, el último
len(notas)    # 3`, java: 'notas.get(0), notas.size()' },
  def: { t: 'Hacer una función', py: py`
def doble(n):
    return n * 2

doble(5)      # 10`, java: 'static int doble(int n) { return n * 2; }' },
  if: { t: 'Elegir un camino', py: py`
if edad >= 65:
    entrada = 6
elif edad >= 18:
    entrada = 12
else:
    entrada = 8`, java: 'if (…) { } else if (…) { } else { }' },
  logica: { t: 'Y, o, no', py: py`
if edad >= 18 and tiene_carnet:
    print("puede conducir")
if not puertas or puertas == 5:
    print("vale")`, java: '&&, ||, !' },
  for: { t: 'Recorrer una lista', py: py`
for nota in notas:
    print(nota)`, java: 'for (int nota : notas) { … }' },
  range: { t: 'Contar de 0 en adelante', py: py`
for i in range(3):
    print(i)        # 0, 1, 2

for i in range(len(notas)):
    print(i, notas[i])`, java: 'for (int i = 0; i < 3; i++)' },
  enumerate: { t: 'Posición y valor a la vez', py: py`
for puesto, quien in enumerate(["Ana", "Luis"], start=1):
    print(puesto, quien)      # 1 Ana, 2 Luis` },
  while: { t: 'Repetir mientras se cumpla', py: py`
agua = 10
while agua > 0:
    agua = agua - 3`, java: 'while (agua > 0) { … }' },
  break: { t: 'Salir de un bucle antes de tiempo', py: py`
for nota in notas:
    if nota < 5:
        break       # deja de recorrer`, java: 'break;' },
  acumula: { t: 'Ir sumando en un bucle', py: py`
total = 0
for precio in [3, 8, 2]:
    total = total + precio
# total vale 13` },
  crea: { t: 'Construir una lista', py: py`
dobles = []
for n in [1, 2, 3]:
    dobles.append(n * 2)
# dobles vale [2, 4, 6]`, java: 'lista.add(n * 2);' },
  comp: { t: 'Construir una lista en una línea', py: py`
dobles = [n * 2 for n in [1, 2, 3]]
pares = [n for n in [1, 2, 3, 4] if n % 2 == 0]` },
  delante: { t: 'Meter o quitar por delante', py: py`
cola = ["b", "c"]
cola.insert(0, "a")   # ["a", "b", "c"]
cola.pop(0)           # quita "a"
cola[1:]              # todo menos el primero` },
  corta: { t: 'Cortar un trozo', py: py`
letras = ["a", "b", "c", "d"]
letras[1:3]     # ["b", "c"]
letras[:2]      # ["a", "b"], los dos primeros
letras[2:]      # ["c", "d"]`, java: 'letras.subList(1, 3)' },
  zip: { t: 'Recorrer dos listas a la vez', py: py`
for quien, edad in zip(["Ana", "Luis"], [31, 25]):
    print(quien, edad)` },
  dos: { t: 'Devolver dos cosas', py: py`
def extremos(lista):
    return min(lista), max(lista)

menor, mayor = extremos([4, 9, 1])` },
  dic: { t: 'Un diccionario', py: py`
edades = {"Ana": 31}
edades["Luis"] = 25
edades["Ana"]           # 31
"Eva" in edades         # False`, java: 'HashMap: put, get, containsKey' },
  get: { t: 'Leer un diccionario con valor de reserva', py: py`
edades.get("Ana", 0)    # 31
edades.get("Eva", 0)    # 0, porque no está`, java: 'edades.getOrDefault("Eva", 0)' },
  items: { t: 'Recorrer un diccionario', py: py`
for quien, edad in edades.items():
    print(quien, edad)`, java: 'for (var e : edades.entrySet())' },
  ordena: { t: 'Ordenar sin tocar el original', py: py`
sorted([3, 1, 2])                  # [1, 2, 3]
sorted([3, 1, 2], reverse=True)    # [3, 2, 1]
sorted(palabras, key=len)          # por su tamaño`, java: 'lista.stream().sorted(…)' },
  lambda: { t: 'Decir por qué dato ordenar', py: py`
gente = [{"n": "Ana", "edad": 31}, {"n": "Luis", "edad": 25}]
sorted(gente, key=lambda p: p["edad"])    # Luis, Ana` },
  minmax: { t: 'El mayor y el menor', py: py`
max(4, 9)          # 9
min([3, 8, 5])     # 3` },
  math: { t: 'Cuentas', py: py`
import math

math.sqrt(9)      # 3.0
2 ** 5            # 32, dos elevado a cinco
7 % 5             # 2, el resto`, java: 'Math.sqrt(9), Math.pow(2, 5), 7 % 5' },
  explog: { t: 'Exponencial y logaritmo', py: py`
import math

math.exp(1)       # 2.718…
math.log(8)       # 2.079…
math.ceil(2.1)    # 3, hacia arriba`, java: 'Math.exp, Math.log, Math.ceil' },
  texto: { t: 'Separar y pegar texto', py: py`
"uno  dos tres".split()     # ["uno", "dos", "tres"]
" ".join(["uno", "dos"])    # "uno dos"
"\n".join(["uno", "dos"])   # uno y dos, en dos líneas` },
  f: { t: 'Meter valores dentro de un texto', py: py`
quien = "Ana"
f"Hola, {quien}"        # "Hola, Ana"`, java: '"Hola, " + quien' },
  try: { t: 'Intentar algo que puede fallar', py: py`
try:
    edad = int("treinta")
except ValueError:
    edad = 0            # si falla, sigue por aquí`, java: 'try { … } catch (Exception e) { … }' },
  trye: { t: 'Leer el mensaje de un error', py: py`
try:
    int("treinta")
except Exception as error:
    print(str(error))   # el mensaje, como texto`, java: 'e.getMessage()' },
  raise: { t: 'Lanzar un error', py: py`
if edad < 0:
    raise ValueError("la edad no puede ser negativa")`, java: 'throw new IllegalArgumentException("…");' },
  reraise: { t: 'Dejar que un error siga su camino', py: py`
try:
    abrir_puerta()
except ErrorDeLlave as error:
    if error.puerta != "garaje":
        raise           # no lo arreglo yo: que siga` },
  json: { t: 'Leer JSON', py: py`
import json

json.loads('{"edad": 31}')    # {"edad": 31}
json.loads('hola')            # salta un error` },
  none: { t: 'Preguntar si hay algo', py: py`
if resultado is None:
    print("no hay nada")
if resultado is not None:
    print("hay algo, aunque sea 0 o {}")`, java: 'resultado == null' },
  re: { t: 'Buscar y cambiar por la forma', py: py`
import re

re.findall(r"\d+", "sala 12, planta 3")    # ["12", "3"]
re.sub(r"\d+", "#", "sala 12")             # "sala #"` },
  patrones: { t: 'Cómo se escribe una forma', py: py`
\d        una cifra
\w        una letra, una cifra o _
[abc]     una de estas letras
[2-5]     una cifra del 2 al 5
a+        una a o más
a?        una a, o ninguna
a{3}      tres aes seguidas
( … )?    todo el grupo, o nada
\b        el borde de una palabra` },
  clase: { t: 'Una clase', py: py`
class Contador:
    def __init__(self, inicio):    # el constructor
        self.n = inicio            # self es el this de Java

    def subir(self):
        self.n = self.n + 1
        return self.n

c = Contador(10)
c.subir()          # 11`, java: 'class Contador { int n; Contador(int inicio) { n = inicio; } }' },
  funcion: { t: 'Una función también es un dato', py: py`
def saludar(quien):
    return "Hola, " + quien

f = saludar        # sin paréntesis: la función
f("Ana")           # con paréntesis: la llamas` },
  reparte: { t: 'Repartir un diccionario', py: py`
ficha = {"nombre": "Ana", "edad": 31}
saludar(**ficha)          # saludar(nombre="Ana", edad=31)
{"id": 7, **ficha}        # copia lo de ficha y añade el id` },
  tipos: { t: '¿De qué tipo es?', py: py`
isinstance(3, int)          # True
isinstance("3", str)        # True
isinstance(2.5, float)      # True
isinstance(2, (int, float)) # True: cualquiera de los dos` },
  alguno: { t: '¿Alguno lo cumple? ¿Todos?', py: py`
edades = [12, 31, 25]
any(e >= 18 for e in edades)     # True, al menos uno
all(e >= 18 for e in edades)     # False, no todos` },
  suma: { t: 'Sumar una lista', py: py`
sum([3, 8, 2])                       # 13
sum(p["precio"] for p in compra)     # un dato de cada cosa` },
};

/* Lo que queda fuera del diagrama. */
const EXPEDICIONES = [
  { n: 'Una red entera', o: 'Escribe tu propio micrograd y haz que por fin aprenda XOR.', t: 'Karpathy: Zero to Hero', u: 'https://karpathy.ai/zero-to-hero.html' },
  { n: 'Visión', o: 'Que tu webcam cuente cuántos lápices hay en la mesa.', t: 'Hugging Face: Computer Vision', u: 'https://huggingface.co/learn/computer-vision-course' },
  { n: 'Afinar un modelo', o: 'Enseña a un modelo pequeño a contestar con tu estilo, usando LoRA.', t: 'Hugging Face: smol course', u: 'https://huggingface.co/learn/smol-course' },
  { n: 'Crear imágenes', o: 'Entrena un modelo de difusión que dibuje a partir de ruido.', t: 'Hugging Face: Diffusion', u: 'https://huggingface.co/learn/diffusion-course' },
  { n: 'Refuerzo', o: 'Entrena una nave para que aprenda a aterrizar sola.', t: 'Hugging Face: Deep RL', u: 'https://huggingface.co/learn/deep-rl-course' },
  { n: 'Videojuegos', o: 'Mete un personaje que converse en un juego hecho por ti.', t: 'Hugging Face: ML for Games', u: 'https://huggingface.co/learn/ml-games-course' },
  { n: 'Herramientas para todos', o: 'Publica una de las tuyas como servidor MCP y úsala desde otra aplicación.', t: 'Model Context Protocol', u: 'https://modelcontextprotocol.io/' },
  { n: 'Ley y ética', o: 'Clasifica tu agente según el Reglamento europeo de IA y escribe qué te obligaría a hacer.', t: 'AI Act: texto y guías', u: 'https://artificialintelligenceact.eu/' },
];
