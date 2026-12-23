/* Taller de agentes IA: misiones de «La biblioteca». El formato se explica en misiones.js. */
MISIONES.push(
{
  id: 'trozos', acto: 'biblioteca', corto: 'Trozos', min: 25,
  titulo: 'Cortar sin romper',
  objetivo: 'Partir documentos sin partir las respuestas.',
  juega: {
    texto: 'La respuesta que buscas está subrayada. Ajusta el tamaño de los trozos y cuánto se pisan entre sí.',
    metas: ['La respuesta cabe entera en un trozo, con trozos de 16 palabras o menos y 5 trozos como mucho'],
  },
  idea: [
    'Mandar documentos enteros sale caro y distrae al modelo, así que se cortan en <b>chunks</b> y se buscan los mejores. Los grandes traen ruido; los pequeños pierden el contexto.',
    'El <b>solape</b> repite el final de un trozo al principio del siguiente, para que ninguna frase muera en la frontera.',
  ],
  busca: ['chunking', 'chunk overlap', 'RAG'],
  programa: {
    texto: 'Vas a programar las tijeras del juego: cortan un documento en trozos que se pisan un poco.',
    puente: [
      ['Las palabras del documento', 'palabras = ["a", "b", "c", …]'],
      ['Palabras por trozo', 'tam = 3'],
      ['Palabras que se pisan', 'solape = 1'],
    ],
    exporta: ['trocear'],
    pasos: [
      {
        id: 'segundo', tipo: 'adivina', titulo: 'El segundo trozo',
        pide: 'El primer trozo es <code>a b c</code>. <b>¿Qué letras tiene el segundo?</b> Escríbelas separadas por espacios.',
        codigo: py`
palabras = ["a", "b", "c", "d", "e", "f", "g"]
tam = 3
solape = 1

inicio = tam - solape
print(" ".join(palabras[inicio:inicio + tam]))`,
        pistas: ['¿Cuánto vale <code>inicio</code>? Recuerda que la «a» está en la posición 0.', '<code>palabras[2:5]</code> coge las posiciones 2, 3 y 4. La última no entra.'],
        chuleta: ['corta', 'texto'],
        luego: 'La «c» sale en los dos trozos. Eso es el solape.',
      },
      {
        id: 'inicios', tipo: 'escribe', titulo: '¿Dónde empieza cada uno?',
        pide: 'Cada trozo empieza <b><code>tam - solape</code> palabras después</b> del anterior. En cuanto uno llega al final del texto, no hace falta otro. Cambia el <code>break</code> suelto por lo que dicen los comentarios.',
        maquina: { nombre: 'donde_empiezan', entra: [['cuantas', '7', 'palabras hay'], ['tam', '3'], ['solape', '1']], sale: ['[0, 2, 4]'], amano: 'el que empieza en 4 tiene las palabras 4, 5 y 6. La 6 es la última, así que se acabó' },
        codigo: py`
def donde_empiezan(cuantas, tam, solape):
    inicios = []
    inicio = 0
    while inicio < cuantas:
        inicios.append(inicio)
        # Si este trozo ya llega al final, sal del bucle.
        # Si no, avanza hasta donde empieza el siguiente.
        break
    return inicios
`,
        prueba: 'donde_empiezan(7, 3, 1)',
        casos: [
          { que: 'Siete palabras, de tres en tres, pisando una', llama: 'donde_empiezan(7, 3, 1)', sale: '[0, 2, 4]' },
          { que: 'Sin pisarse, el último queda corto', llama: 'donde_empiezan(7, 3, 0)', sale: '[0, 3, 6]' },
          { que: 'Si uno ya ha llegado al final, no hay otro', llama: 'donde_empiezan(5, 4, 3)', sale: '[0, 1]' },
          { que: 'Un texto corto es un solo trozo', llama: 'donde_empiezan(2, 50, 10)', sale: '[0]' },
          { que: 'Sin palabras no hay trozos', llama: 'donde_empiezan(0, 5, 1)', sale: '[]' },
        ],
        pistas: ['El trozo que empieza en <code>inicio</code> acaba en <code>inicio + tam</code>. ¿Con qué lo comparas para saber si ha llegado al final?', 'El <code>break</code> tiene que ir dentro de un <code>if</code>. El avance va debajo, a la altura de ese <code>if</code>.', 'Si Python te dice que el bucle no termina, es que <code>inicio</code> no cambia de una vuelta a la siguiente.'],
        chuleta: ['while', 'break', 'if'],
        luego: 'Era la parte difícil. Las tijeras ya saben dónde cortar.',
      },
      {
        id: 'trocear', tipo: 'rellena', titulo: 'Las tijeras',
        pide: 'Solo queda cortar. Rellena los <b>dos huecos</b>: el aviso para cuando los números no tienen sentido y el texto de cada trozo.',
        maquina: { nombre: 'trocear', entra: [['texto', '"a b c d e"'], ['tam', '3'], ['solape', '1']], sale: ['[{"inicio": 0, "texto": "a b c"}, …]', 'cada trozo y dónde empieza'] },
        codigo: py`
def trocear(texto, tam, solape=0):
    if solape >= tam:
        # Así no se avanza nunca. Lanza un error que lo explique.
        ___
    palabras = texto.split()
    trozos = []
    for inicio in donde_empiezan(len(palabras), tam, solape):
        # Las palabras de este trozo, unidas con espacios.
        trozo = ___
        trozos.append({"inicio": inicio, "texto": trozo})
    return trozos
`,
        prueba: 'trocear("a b c d e", 3, 1)',
        tienes: ['donde_empiezan(cuantas, tam, solape)'],
        casos: [
          { que: 'Dos trozos que se pisan', llama: 'trocear("a b c d e", 3, 1)', sale: '[{"inicio": 0, "texto": "a b c"}, {"inicio": 2, "texto": "c d e"}]' },
          { que: 'Le dan igual los espacios de más', llama: 'trocear("  a   b    c ", 2)', sale: '[{"inicio": 0, "texto": "a b"}, {"inicio": 2, "texto": "c"}]' },
          { que: 'Un texto vacío no tiene trozos', llama: 'trocear("", 5)', sale: '[]' },
          { que: 'Si el solape no deja avanzar, protesta', llama: 'trocear("a b c", 2, 2)', error: true },
        ],
        pistas: ['En Java lanzarías una excepción. En la chuleta está cómo se hace aquí.', 'Primero corta la lista de palabras, como en el primer paso. Después, únelas en un solo texto.'],
        chuleta: ['raise', 'corta', 'texto'],
        luego: 'Ya puedes partir un convenio de 80 páginas sin partir ninguna respuesta.',
      },
    ],
    remate: { tipo: 'texto', titulo: 'Corta un texto tuyo', texto: 'Tus tijeras, con trozos de 12 palabras que se pisan 4.', codigo: '[t["texto"] for t in trocear(ENTRADA, 12, 4)]', entrada: 'Si un producto no te convence, guarda la caja y recuerda: tienes 45 días desde la entrega para devolverlo sin pagar. El dinero vuelve a la misma tarjeta en dos semanas. Los productos de oferta siguen las mismas reglas, salvo los que son personalizados.', etiqueta: 'El documento' },
  },
  campo: {
    pasos: [
      'Elige un documento tuyo de más de 10 páginas: un convenio, unos apuntes, un manual. Pásalo a texto.',
      'Léelo con <code>open("documento.txt", encoding="utf-8").read()</code> y córtalo con tu código.',
      'Guarda los trozos en un JSON con <code>json.dump</code>, cada uno con su archivo de origen y su posición.',
    ],
    cmd: 'uv run trocear.py',
    hecho: 'Tienes un JSON con más de 50 trozos y, desde cualquiera de ellos, sabes volver a su sitio en el original.',
    enlaces: [],
  },
},
{
  id: 'bm25', acto: 'biblioteca', corto: 'Palabras', min: 40,
  titulo: 'La palabra rara manda',
  objetivo: 'Construir un buscador de los de toda la vida.',
  juega: {
    texto: 'La impresora de recepción da un error. Elige solo dos palabras para buscar y mira qué documento gana.',
    metas: ['El documento de esa avería sale primero, con al menos 2,5 veces los puntos del segundo'],
  },
  idea: [
    '<b>BM25</b> se apoya en tres ideas: una palabra rara vale más que una común, repetirla ayuda cada vez menos y en un documento largo pesa menos.',
    'Es antiguo, rápido y no entiende nada. Justo por eso gana a los embeddings con códigos, nombres y siglas.',
  ],
  busca: ['BM25', 'TF-IDF', 'índice invertido'],
  programa: {
    texto: 'La fórmula de BM25 asusta, así que la montas en tres piezas: cuánto vale una palabra, cuántos puntos da en un documento y la suma de todas.',
    puente: [
      ['Un documento', 'una lista: ["gato", "negro"]'],
      ['Todos los documentos', 'docs, una lista de documentos'],
      ['Los puntos de la barra', 'puntos(palabra, doc, docs)'],
    ],
    datos: py`
import math
import re
import unicodedata

def palabras(texto):
    letras = unicodedata.normalize("NFD", texto.lower())
    return re.findall(r"[a-z0-9]+", "".join(c for c in letras if unicodedata.category(c) != "Mn"))
`,
    ejemplos: py`
DOCS = [["gato", "negro"], ["gato", "gato", "blanco"], ["perro", "negro", "grande", "y", "manso"]]
TEXTOS = {"a": "Gato negro", "b": "Gato, gato blanco", "c": "Perro negro, grande y manso"}
`,
    exporta: ['buscar'],
    pasos: [
      {
        id: 'raras', tipo: 'adivina', titulo: '¿En cuántos sale?',
        pide: 'El programa mira si «gato» está en cada documento. <b>¿Qué número imprime?</b>',
        codigo: py`
docs = [["gato", "negro"], ["gato", "gato", "blanco"], ["perro", "negro"]]

n = 0
for doc in docs:
    if "gato" in doc:
        n = n + 1
print(n)`,
        pistas: ['<code>in</code> pregunta si está. No cuenta cuántas veces.'],
        chuleta: ['for', 'if'],
        luego: 'Dos, aunque la palabra salga tres veces. Para saber si es rara se cuentan documentos, no apariciones.',
      },
      {
        id: 'rareza', tipo: 'escribe', titulo: 'Cuánto vale una palabra',
        pide: 'Cuenta en cuántos documentos sale la palabra y aplica la fórmula. Cuanto <b>más rara</b>, más alto tiene que salir.',
        formula: 'rareza = ln( 1 + (N − n + 0.5) / (n + 0.5) )\n\nN   cuántos documentos hay\nn   en cuántos sale la palabra',
        maquina: { nombre: 'rareza', entra: [['palabra', '"perro"'], ['docs', 'DOCS', 'gato negro · gato gato blanco · perro negro grande y manso']], sale: ['0.9808'], amano: 'sale en 1 de 3, así que ln(1 + 2,5 / 1,5)' },
        codigo: py`
def rareza(palabra, docs):
    N = len(docs)
    n = 0
    # Cuenta los documentos donde sale. Después, la fórmula.
    
`,
        prueba: 'rareza("perro", DOCS)',
        tienes: ['DOCS'],
        casos: [
          { que: 'Sale en uno de los tres', llama: 'rareza("perro", DOCS)', sale: '0.9808' },
          { que: 'Sale en dos: vale menos', llama: 'rareza("gato", DOCS)', sale: '0.47' },
          { que: 'No sale en ninguno', llama: 'rareza("jirafa", DOCS)', sale: '2.0794' },
        ],
        pistas: ['El <code>ln</code> de las fórmulas es <code>math.log(…)</code>, y <code>math</code> ya está importado.', 'Mete todo lo de arriba de la división en un paréntesis y todo lo de abajo en otro.', 'Si no cuadra, imprime <code>n</code> antes de la fórmula. Con «perro» tiene que valer 1.'],
        chuleta: ['explog', 'if', 'for'],
        luego: '«perro» vale el doble que «gato» porque sale en la mitad de documentos.',
      },
      {
        id: 'puntos', tipo: 'escribe', titulo: 'Los puntos en un documento',
        pide: 'La segunda fórmula. Las variables ya tienen su nombre: te falta calcular <code>medio</code> y <b>traducir la división</b>.',
        formula: 'puntos = rareza · f · (k1 + 1) / ( f + k1 · (1 − b + b · largo / medio) )\n\nf       cuántas veces sale en este documento\nlargo   cuántas palabras tiene este documento\nmedio   cuántas palabras tienen los documentos, de media',
        maquina: { nombre: 'puntos', entra: [['palabra', '"gato"'], ['doc', 'DOCS[0]', 'gato negro'], ['docs', 'DOCS']], sale: ['0.5732'], amano: 'la parte de abajo vale 2,05' },
        codigo: py`
def puntos(palabra, doc, docs):
    k1 = 1.5
    b = 0.75
    f = doc.count(palabra)
    largo = len(doc)
    medio = 0
    
`,
        prueba: 'puntos("gato", DOCS[0], DOCS)',
        tienes: ['rareza(palabra, docs)', 'DOCS'],
        casos: [
          { que: 'Sale una vez', llama: 'puntos("gato", DOCS[0], DOCS)', sale: '0.5732' },
          { que: 'Sale dos veces: más, pero no el doble', llama: 'puntos("gato", DOCS[1], DOCS)', sale: '0.6937' },
          { que: 'En un documento largo vale menos', llama: 'puntos("negro", DOCS[2], DOCS)', sale: '0.3837' },
          { que: 'Si no sale, cero', llama: 'puntos("gato", DOCS[2], DOCS)', sale: '0' },
        ],
        pistas: ['La media: el total de palabras de todos los documentos, dividido entre cuántos documentos hay. Aquí son 10 entre 3.', 'Calcula por separado la parte de arriba y la de abajo, en dos variables. Se lee mejor y se falla menos.', 'Imprime la parte de abajo. Con «gato» en el primer documento tiene que dar 2.05.'],
        chuleta: ['suma', 'math'],
        luego: 'Si sabes convertir esto en código, ya puedes leer artículos de investigación.',
      },
      {
        id: 'buscar', tipo: 'ordena', titulo: 'El buscador',
        pide: 'Para cada documento, suma los puntos de todas las palabras de la búsqueda. Se devuelven de <b>más a menos puntos</b>, sin los que tengan 0. Ordena las piezas. <b>Sobra una.</b>',
        maquina: { nombre: 'buscar', entra: [['consulta', '"gato"'], ['documentos', 'TEXTOS', 'a: Gato negro · b: Gato, gato blanco · c: Perro…']], sale: ['[("b", 0.6937), ("a", 0.5732)]', 'cada uno con sus puntos'] },
        lineas: [
          '            total = total + puntos(palabra, doc, docs)',
          '    return sorted(resultado, key=lambda r: r[1])',
          '    for nombre, doc in zip(documentos, docs):',
          '            resultado.append((nombre, total))',
          '    docs = [palabras(texto) for texto in documentos.values()]',
          'def buscar(consulta, documentos):',
          '        if total > 0:',
          '    return sorted(resultado, key=lambda r: r[1], reverse=True)',
          '        total = 0',
          '    resultado = []',
          '        for palabra in palabras(consulta):',
        ],
        tienes: ['puntos(palabra, doc, docs)', 'palabras(texto)'],
        prueba: 'buscar("gato", TEXTOS)',
        casos: [
          { que: 'Una palabra', llama: 'buscar("gato", TEXTOS)', sale: '[("b", 0.6937), ("a", 0.5732)]' },
          { que: 'Dos palabras suman, con mayúsculas o sin ellas', llama: 'buscar("GATO negro", TEXTOS)', sale: '[("a", 1.1464), ("b", 0.6937), ("c", 0.3837)]' },
          { que: 'Lo que no está, no sale', llama: 'buscar("jirafa", TEXTOS)', sale: '[]' },
        ],
        pistas: ['<code>palabras</code> ya está hecha: parte un texto en palabras, sin mayúsculas, acentos ni signos.', 'El total se pone a 0 al empezar cada documento, no al empezar el programa.', 'La pregunta del <code>if</code> va cuando ya has sumado todas las palabras. ¿A qué altura está?'],
        chuleta: ['for', 'acumula', 'ordena'],
        luego: 'Un buscador completo, con la fórmula que hay detrás de Elasticsearch y de muchos otros.',
      },
    ],
    remate: { tipo: 'buscador', titulo: 'Tu buscador, en marcha', texto: 'Los cinco documentos del juego y las palabras que tú quieras.', codigo: 'buscar(ENTRADA, {"1": "La impresora no imprime: revisa el cable y la red", "2": "Error al fichar con la tarjeta: acércala otra vez al lector de la entrada", "3": "Error E-4021 de la impresora de recepción", "4": "La tarjeta de recepción no abre la puerta del almacén: cambia la pila del lector", "5": "La impresora pide tóner: abre la tapa y saca el viejo"})', entrada: 'la tarjeta no abre', docs: ['La impresora no imprime: revisa el cable y la red', 'Error al fichar con la tarjeta: acércala otra vez al lector de la entrada', 'Error E-4021 de la impresora de recepción', 'La tarjeta de recepción no abre la puerta del almacén: cambia la pila del lector', 'La impresora pide tóner: abre la tapa y saca el viejo'] },
  },
  campo: {
    pasos: [
      'Mete los trozos de tu documento en un diccionario: su número y su texto.',
      'Prepara 5 preguntas con nombres propios, códigos o siglas.',
      'Compara tu buscador con el Ctrl+F de siempre.',
    ],
    cmd: 'uv run buscar.py',
    hecho: 'Las 5 preguntas devuelven el trozo correcto entre los 3 primeros.',
    enlaces: [],
  },
},
{
  id: 'hibrida', acto: 'biblioteca', corto: 'Fusión', min: 20,
  titulo: 'Dos jueces, un podio',
  objetivo: 'Juntar dos buscadores que puntúan distinto.',
  juega: {
    texto: 'Un juez busca por significado y el otro por palabras. Solo sabes en qué puesto dejó cada uno a cada documento. Monta el podio que saldría al juntarlos.',
    metas: ['El podio exacto'],
  },
  idea: [
    'No puedes sumar un coseno de 0,83 con un BM25 de 12,4: son escalas distintas. <b>RRF</b> ignora las notas y mira solo el puesto.',
    'Quien sale bien en las dos listas gana a quien es primero en una y ni aparece en la otra.',
  ],
  busca: ['reciprocal rank fusion', 'búsqueda híbrida', 'Qdrant', 'pgvector'],
  programa: {
    texto: 'Cada juez da puntos según el puesto: <code>1 / (k + puesto)</code>, donde <code>k</code> es un número fijo, casi siempre 60. El primero suma un poco más que el segundo, y así hasta el final. Se juntan los puntos y sale el podio.',
    puente: [
      ['La lista de un juez', '["a", "b"], el mejor primero'],
      ['Las dos listas', 'listas = [["a", "b"], ["b", "c"]]'],
      ['El puesto', '1 el primero, 2 el segundo…'],
    ],
    exporta: ['rrf'],
    pasos: [
      {
        id: 'quien', tipo: 'adivina', titulo: '¿Quién gana?',
        pide: '<code>a</code> es primero en una lista y no sale en la otra. <code>b</code> es segundo en las dos. <b>¿Qué letra imprime?</b>',
        codigo: py`
k = 60
a = 1 / (k + 1)
b = 1 / (k + 2) + 1 / (k + 2)

if a > b:
    print("a")
else:
    print("b")`,
        pistas: ['No hace falta calculadora: 1/61 y 1/62 son casi iguales. ¿Cuántos suma cada uno?'],
        luego: 'Que te voten dos jueces pesa más que ganar con uno solo.',
      },
      {
        id: 'sumar', tipo: 'escribe', titulo: 'Contar los votos',
        pide: 'Los dos bucles ya te dan cada documento con su puesto. Cambia el <code>pass</code> por la línea que le <b>suma <code>1 / (k + puesto)</code></b> a ese documento.',
        maquina: { nombre: 'sumar_puestos', entra: [['listas', '[["a", "b"], ["b", "c"]]'], ['k', '1']], sale: ['{"a": 0.5, "b": 0.8333, "c": 0.3333}'], amano: 'b es segundo en una y primero en la otra: 1/3 + 1/2 = 0,8333' },
        codigo: py`
def sumar_puestos(listas, k=60):
    total = {}
    for lista in listas:
        for puesto, doc in enumerate(lista, start=1):
            pass
    return total
`,
        prueba: 'sumar_puestos([["a", "b"], ["b", "c"]], 1)',
        casos: [
          { que: 'Dos listas', llama: 'sumar_puestos([["a", "b"], ["b", "c"]], 1)', sale: '{"a": 0.5, "b": 0.8333, "c": 0.3333}' },
          { que: 'Primero en tres listas', llama: 'sumar_puestos([["a"], ["a"], ["a"]], 1)', sale: '{"a": 1.5}' },
          { que: 'Una lista vacía no molesta', llama: 'sumar_puestos([[], ["a"]], 1)', sale: '{"a": 0.5}' },
        ],
        pistas: ['Ya hiciste algo casi igual contando parejas de fichas: leer lo que había, o 0, y sumarle algo.', 'La primera vez que sale un documento todavía no está en <code>total</code>. Mira en la chuleta cómo leerlo con un valor de reserva.'],
        chuleta: ['get', 'enumerate'],
        luego: 'Votos contados.',
      },
      {
        id: 'rrf', tipo: 'escribe', titulo: 'El podio',
        pide: 'Devuelve <b>los nombres</b> de los documentos, de más a menos puntos. Si empatan, primero el que apareció antes.',
        maquina: { nombre: 'rrf', entra: [['listas', '[["x", "m"], ["y", "m"]]']], sale: ['["m", "x", "y"]'], amano: 'm sale en las dos. x e y empatan, y x apareció antes' },
        codigo: py`
def rrf(listas, k=60):
    total = sumar_puestos(listas, k)
    
`,
        prueba: 'rrf([["x", "m"], ["y", "m"]])',
        tienes: ['sumar_puestos(listas, k)'],
        casos: [
          { que: 'Estar en las dos listas gana', llama: 'rrf([["x", "m"], ["y", "m"]])', sale: '["m", "x", "y"]' },
          { que: 'Si empatan, el que apareció antes', llama: 'rrf([["a"], ["b"], ["c"]])', sale: '["a", "b", "c"]' },
          { que: 'Una sola lista se queda igual', llama: 'rrf([["c", "a", "b"]])', sale: '["c", "a", "b"]' },
          { que: 'Sin listas, sin podio', llama: 'rrf([])', sale: '[]' },
        ],
        pistas: ['<code>sorted</code> también ordena los nombres de un diccionario. Solo hay que decirle por qué dato, con <code>key</code>.', 'Para cada nombre, el dato es <code>total[nombre]</code>. Y quieres los más altos primero.', 'De los empates no te preocupes: <code>sorted</code> respeta el orden en que estaban.'],
        chuleta: ['ordena', 'lambda'],
        luego: 'Búsqueda híbrida: el significado y las palabras exactas, a la vez. La tendrás en tu agente.',
      },
    ],
  },
  campo: {
    pasos: [
      'Escribe 10 preguntas sobre tu documento y apunta qué trozo tiene la respuesta.',
      'Mide cuántas veces sale entre los 5 primeros con embeddings, con BM25 y con la fusión.',
      'Si quieres una base de datos de verdad, mete los vectores en Qdrant o en PostgreSQL con pgvector.',
    ],
    cmd: 'uv run --with ollama comparar.py',
    hecho: 'Tienes una tabla de tres columnas y una frase que explica quién gana y por qué.',
    enlaces: [{ t: 'Qdrant: primeros pasos', u: 'https://qdrant.tech/documentation/quickstart/' }, { t: 'pgvector', u: 'https://github.com/pgvector/pgvector' }],
  },
},
{
  id: 'rerank', acto: 'biblioteca', corto: 'Permisos', min: 30,
  titulo: 'Permisos primero',
  objetivo: 'Dar al modelo los mejores documentos que esa persona puede ver.',
  juega: {
    texto: 'Ordena los cuatro pasos de la tubería y ponla en marcha. Pregunta una empleada; hay documentos que son solo para dirección.',
    metas: ['0 fugas, los 3 mejores documentos permitidos y 8 lecturas del reranker como mucho'],
  },
  idea: [
    'El <b>reranker</b> lee la pregunta y el documento juntos: acierta más, pero es lento, así que solo se le dan unos pocos.',
    'Filtrar permisos al final es tarde: el documento secreto ya ha pasado por otro modelo y le ha quitado el sitio a uno permitido.',
  ],
  busca: ['cross-encoder', 'ACL', 'citas y trazabilidad'],
  programa: {
    texto: 'Vas a preparar el texto que leerá el modelo: solo documentos permitidos, los mejores, y numerados para que pueda citarlos.',
    puente: [
      ['Un documento', '{"id": "a", "texto": "…", "roles": ["empleado"]}'],
      ['Quién pregunta', 'roles = ["empleado"]'],
      ['El reranker', 'puntuar(texto), que da una nota'],
    ],
    ejemplos: py`
TROZOS = [
    {"id": "a", "texto": "horario", "roles": ["empleado", "direccion"]},
    {"id": "b", "texto": "salarios", "roles": ["direccion"]},
    {"id": "c", "texto": "vacaciones", "roles": ["empleado"]},
    {"id": "d", "texto": "despidos", "roles": ["direccion"]},
    {"id": "e", "texto": "menú", "roles": ["empleado"]},
    {"id": "f", "texto": "uniforme", "roles": ["empleado"]},
]
def puntuar(texto):
    return {"horario": 0.2, "salarios": 0.99, "vacaciones": 0.9, "despidos": 0.8, "menú": 0.1, "uniforme": 0.5}[texto]
`,
    exporta: ['preparar_contexto'],
    pasos: [
      {
        id: 'citas', tipo: 'adivina', titulo: 'Numerar para citar',
        pide: 'El <code>print</code> está fuera del bucle, así que solo imprime una vez. <b>¿Qué línea sale?</b>',
        codigo: py`
textos = ["vacaciones", "uniforme"]
for n, texto in enumerate(textos, start=1):
    linea = f"[{n}] {texto}"
print(linea)`,
        pistas: ['<code>enumerate</code> da el número y el texto: 1 con el primero, 2 con el segundo.', 'La <code>f</code> de delante mete los valores donde están las llaves. Los corchetes se quedan tal cual.'],
        chuleta: ['f', 'enumerate'],
        luego: 'Con el número delante, el modelo puede decir de dónde ha sacado cada cosa.',
      },
      {
        id: 'puede', tipo: 'escribe', titulo: '¿Puede verlo?',
        pide: 'Una persona puede ver un documento si comparten <b>al menos un rol</b>. Devuelve <code>True</code> o <code>False</code>.',
        maquina: { nombre: 'puede_ver', entra: [['trozo', '{"roles": ["empleado", "direccion"]}'], ['roles', '["empleado"]', 'los de la persona']], sale: ['True'] },
        codigo: py`
def puede_ver(trozo, roles):
    
`,
        prueba: 'puede_ver(TROZOS[0], ["empleado"])',
        tienes: ['TROZOS'],
        casos: [
          { que: 'Comparten «empleado»', llama: 'puede_ver({"roles": ["empleado", "direccion"]}, ["empleado"])', sale: 'True' },
          { que: 'No comparten ninguno', llama: 'puede_ver({"roles": ["direccion"]}, ["empleado"])', sale: 'False' },
          { que: 'Basta con uno de los suyos', llama: 'puede_ver({"roles": ["empleado"]}, ["visita", "empleado"])', sale: 'True' },
          { que: 'Una persona sin roles no ve nada', llama: 'puede_ver({"roles": ["empleado"]}, [])', sale: 'False' },
        ],
        pistas: ['Los roles del documento están en <code>trozo["roles"]</code>. Con <code>in</code> preguntas si uno está en la lista.', 'Recorre los roles de la persona. En cuanto uno valga, ya sabes la respuesta. Si se acaban, también.'],
        chuleta: ['for', 'alguno'],
        luego: 'Una pregunta de una línea, y el documento secreto no sale.',
      },
      {
        id: 'mejores', tipo: 'rellena', titulo: 'Los mejores',
        pide: 'Pasa cada documento por el reranker y quédate con los <code>k</code> de más nota. Rellena los <b>tres huecos</b>.',
        maquina: { nombre: 'los_mejores', entra: [['trozos', '[a, c, e, f]'], ['puntuar', 'da una nota a cada texto'], ['k', '2']], sale: ['[c, f]', 'los de más nota'] },
        codigo: py`
def los_mejores(trozos, puntuar, k):
    def nota(trozo):
        # La nota que le da el reranker a su texto.
        return ___

    # Todos, del mejor al peor.
    ordenados = ___
    # Solo los k primeros.
    return ___
`,
        prueba: '[t["id"] for t in los_mejores(TROZOS, puntuar, 2)]',
        tienes: ['TROZOS', 'puntuar(texto)'],
        casos: [
          { que: 'Los dos mejores de todos', llama: '[t["id"] for t in los_mejores(TROZOS, puntuar, 2)]', ver: 'los_mejores(TROZOS, puntuar, 2)', sale: '["b", "c"]' },
          { que: 'Si pides de más, todos en orden', llama: '[t["id"] for t in los_mejores(TROZOS, puntuar, 99)]', ver: 'los_mejores(TROZOS, puntuar, 99)', sale: '["b", "c", "d", "f", "a", "e"]' },
          { que: 'De una lista vacía, ninguno', llama: 'los_mejores([], puntuar, 3)', sale: '[]' },
        ],
        pistas: ['<code>puntuar</code> quiere un texto, y tú tienes un documento entero. ¿Cómo sacas su texto?', 'Ya lo hiciste en el buscador de embeddings: <code>sorted</code>, con <code>key</code> y al revés.', 'En <code>key</code> va el nombre de la función, sin paréntesis: <code>key=nota</code>.'],
        chuleta: ['ordena', 'corta', 'funcion'],
        luego: '<code>sorted</code> pide la nota una sola vez por documento. Con un reranker de verdad, eso es dinero.',
      },
      {
        id: 'contexto', tipo: 'escribe', titulo: 'El contexto',
        pide: 'Sigue los cuatro comentarios. El orden es el del juego: <b>primero los permisos</b>, después lo demás.',
        maquina: { nombre: 'preparar_contexto', entra: [['trozos', 'TROZOS'], ['roles', '["empleado"]'], ['puntuar', 'el reranker'], ['k', '2']], sale: ['("[1] vacaciones\\n[2] uniforme", ["c", "f"])', 'el texto y sus fuentes'] },
        codigo: py`
def preparar_contexto(trozos, roles, puntuar, k=3):
    # 1. Quédate con los que esta persona puede ver.
    
    # 2. De esos, los k mejores.
    
    # 3. Una línea por documento, numerada: "[1] vacaciones"
    lineas = []
    
    # 4. Los id de esos documentos, en el mismo orden.
    fuentes = []
    
    return "\n".join(lineas), fuentes
`,
        prueba: 'preparar_contexto(TROZOS, ["empleado"], puntuar, 2)',
        tienes: ['puede_ver(trozo, roles)', 'los_mejores(trozos, puntuar, k)'],
        ayuda: py`
vistos = []
def espia(texto):
    vistos.append(texto)
    return puntuar(texto)
`,
        casos: [
          { que: 'Los dos mejores que puede ver un empleado', llama: 'preparar_contexto(TROZOS, ["empleado"], puntuar, 2)', sale: '("[1] vacaciones\\n[2] uniforme", ["c", "f"])' },
          { que: 'Dirección sí ve lo suyo', llama: 'preparar_contexto(TROZOS, ["direccion"], puntuar, 2)[1]', ver: 'preparar_contexto(TROZOS, ["direccion"], puntuar, 2), solo las fuentes', sale: '["b", "d"]' },
          { que: 'El reranker no lee lo prohibido', antes: 'preparar_contexto(TROZOS, ["empleado"], espia, 3)', llama: '[t for t in vistos if t in ("salarios", "despidos")]', ver: 'documentos de dirección que ha leído', sale: '[]', mal: 'El filtro de permisos llega tarde: el reranker ya los ha leído.' },
          { que: 'Sin permisos, no hay nada', llama: 'preparar_contexto(TROZOS, ["visita"], puntuar, 3)', sale: '("", [])' },
        ],
        pistas: ['Los dos primeros comentarios son una línea cada uno, con tus dos funciones anteriores.', 'Para las líneas, acuérdate del primer paso: <code>enumerate</code> y un texto con <code>f</code>.', 'Las fuentes salen de los mismos documentos y en el mismo orden: su <code>"id"</code>.'],
        chuleta: ['comp', 'enumerate', 'f'],
        luego: 'La biblioteca está montada: corta, busca, junta, filtra y cita. Eso es un RAG.',
      },
    ],
  },
  campo: {
    pasos: [
      'Marca algunos trozos de tu documento como privados.',
      'Pasa el contexto a tu modelo local con <code>ollama.chat</code> y pídele que conteste citando con <code>[n]</code>.',
      'Pregúntale también algo que no esté en el documento.',
    ],
    cmd: 'uv run --with ollama preguntar.py',
    hecho: 'Consigues tres respuestas con la cita correcta y un «no lo sé» honesto.',
    enlaces: [],
  },
},
);
