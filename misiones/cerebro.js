/* Taller de agentes IA: misiones de «El cerebro». El formato se explica en misiones.js. */
MISIONES.push(
{
  id: 'neurona', acto: 'cerebro', corto: 'Neurona', min: 30,
  titulo: 'Una neurona que caza spam',
  objetivo: 'Entrenar una neurona desde cero, sin librerías.',
  juega: {
    texto: 'Cada punto es un correo: más a la derecha, más enlaces; más arriba, más mayúsculas. Los rellenos son spam. Mueve los tres mandos hasta que la zona coloreada tenga todo el spam y nada más.',
    metas: ['0 correos mal clasificados'],
  },
  idea: [
    'Acabas de entrenar una neurona a mano. Multiplica cada entrada por un <b>peso</b>, lo suma todo, añade un <b>sesgo</b> y decide: por encima de cero, spam.',
    '«Aprender» es mover esos números cada vez que falla. Un modelo de lenguaje hace lo mismo con miles de millones de pesos.',
  ],
  busca: ['perceptrón', 'pesos y sesgo (bias)', 'separación lineal'],
  programa: {
    texto: 'Vas a escribir en Python la neurona del juego, en cinco pasos cortos. Cada uno te dice qué hacer y se comprueba con un botón. Equivocarse no resta nada.',
    puente: [
      ['Un correo con 3 enlaces y 1 mayúscula', 'x = [3, 1]'],
      ['Los dos pesos', 'w = [2, -1]'],
      ['El sesgo', 'b = -4'],
      ['Spam o normal', '1 o 0'],
    ],
    exporta: ['predecir', 'entrenar'],
    pasos: [
      {
        id: 'cuenta', tipo: 'adivina', titulo: '¿Cuánto suma este correo?',
        pide: 'No hay que escribir código. Lee el programa, haz la cuenta con lápiz y papel y escribe <b>el número que imprime</b>.',
        codigo: py`
x = [3, 1]      # 3 enlaces, 1 mayúscula
w = [2, -1]     # un peso para cada cosa
b = -4          # el sesgo

suma = x[0] * w[0] + x[1] * w[1] + b
print(suma)`,
        pistas: ['<code>x[0]</code> es el primer número de la lista <code>x</code> y <code>x[1]</code>, el segundo. Se cuenta desde 0, como en Java.', 'Haz primero las dos multiplicaciones. Después suma las tres cosas, con cuidado con los signos.'],
        chuleta: ['lista'],
        luego: 'Más de 0: la neurona diría «spam». Toda la neurona es esa línea.',
      },
      {
        id: 'suma', tipo: 'ordena', titulo: 'La misma cuenta, con cualquier correo',
        pide: 'La línea de antes solo sirve si hay dos entradas. Ordena las piezas para montar <code>sumar(x, w, b)</code>, que hace la misma cuenta con <b>cualquier número</b> de entradas. <b>Sobra una pieza.</b>',
        maquina: { nombre: 'sumar', entra: [['x', '[3, 1]', 'el correo'], ['w', '[2, -1]', 'los pesos'], ['b', '-4', 'el sesgo']], sale: ['1', 'la suma'], amano: '3·2 + 1·(−1) − 4 = 1' },
        lineas: [
          '        suma = suma + x[i] * w[i]',
          '    return suma',
          'def sumar(x, w, b):',
          '        suma = x[i] * w[i]',
          '    suma = b',
          '    for i in range(len(x)):',
        ],
        casos: [
          { que: 'Dos entradas', llama: 'sumar([3, 1], [2, -1], -4)', sale: '1' },
          { que: 'Tres entradas', llama: 'sumar([1, 1, 1], [1, 2, 3], 0)', sale: '6' },
          { que: 'Todo a cero: queda el sesgo', llama: 'sumar([0, 0], [5, 5], 7)', sale: '7' },
        ],
        pistas: ['Empieza por la línea que le pone nombre a la función: la del <code>def</code>.', 'Una línea que empieza más a la derecha va <b>dentro</b> de la que tiene encima y acaba en dos puntos.', 'Dos piezas se parecen mucho. Una va sumando a lo que ya había; la otra lo olvida en cada vuelta. ¿Cuál es cuál?'],
        chuleta: ['def', 'range', 'acumula'],
        luego: 'Con mil entradas funcionaría igual. Esa es la gracia del bucle.',
      },
      {
        id: 'predecir', tipo: 'escribe', titulo: 'Spam o normal',
        pide: 'Termina <code>predecir</code>. Si la suma es <b>mayor que 0</b>, devuelve <code>1</code>. Si no, devuelve <code>0</code>.',
        maquina: { nombre: 'predecir', entra: [['x', '[3, 1]', 'el correo'], ['w', '[2, -1]', 'los pesos'], ['b', '-4', 'el sesgo']], sale: ['1', 'spam'], amano: 'la suma da 1, que es mayor que 0, así que devuelve 1' },
        codigo: py`
def predecir(x, w, b):
    suma = sumar(x, w, b)      # tu función del paso 2
    # Sigue aquí: ¿qué devuelves si suma es mayor que 0? ¿Y si no?
    
`,
        prueba: 'predecir([3, 1], [2, -1], -4)',
        tienes: ['sumar(x, w, b)'],
        casos: [
          { que: 'La suma da 1', llama: 'predecir([3, 1], [2, -1], -4)', sale: '1' },
          { que: 'La suma da −1', llama: 'predecir([0, 3], [5, -1], 2)', sale: '0' },
          { que: 'La suma da 0 justo', llama: 'predecir([1, 1], [1, 1], -2)', sale: '0' },
        ],
        pistas: ['Necesitas un <code>if</code> con su <code>else</code>. En la chuleta de abajo tienes cómo se escriben.', 'Dentro de cada camino va un <code>return</code>. Fíjate en los espacios: 4 por estar en la función y 4 más por estar en el <code>if</code>.'],
        chuleta: ['if', 'def'],
        luego: 'Tu neurona ya decide. Ahora le falta lo bueno: aprender.',
      },
      {
        id: 'corregir', tipo: 'arregla', titulo: 'Aprender de un fallo',
        pide: 'Esta función mira un correo y devuelve los pesos y el sesgo nuevos. Ahora los devuelve <b>sin tocar</b>, así que no aprende nada. Descubre la regla mirando la tabla de comprobaciones: <b>¿qué le pasa a cada peso cuando se equivoca?</b> Después retoca las dos líneas marcadas.',
        maquina: { nombre: 'corregir', entra: [['x', '[3, 1]', 'el correo'], ['y', '1', 'la verdad: era spam'], ['w', '[0, 0]', 'los pesos de ahora'], ['b', '0', 'el sesgo de ahora']], sale: ['([3, 1], 1)', 'pesos y sesgo nuevos'], amano: 'con todo a cero dice «normal», y era spam. Hay que corregir' },
        codigo: py`
def corregir(x, y, w, b):
    dice = predecir(x, w, b)     # lo que opina la neurona: 0 o 1
                                 # y es la verdad: 0 o 1
    nuevos = []
    for i in range(len(w)):
        nuevos.append(w[i])      # <- ¿qué hay que sumarle?
    return nuevos, b             # <- ¿y al sesgo?
`,
        prueba: 'corregir([3, 1], 1, [0, 0], 0)',
        tienes: ['predecir(x, w, b)'],
        casos: [
          { que: 'Acierta: no se toca nada', llama: 'corregir([3, 1], 1, [2, -1], -4)', sale: '([2, -1], -4)' },
          { que: 'Era spam y dice normal', llama: 'corregir([3, 1], 1, [0, 0], 0)', sale: '([3, 1], 1)' },
          { que: 'Era normal y dice spam', llama: 'corregir([2, 5], 0, [1, 1], 0)', sale: '([-1, -4], -1)' },
          { que: 'Una entrada a 0 no tuvo la culpa', llama: 'corregir([4, 0], 0, [1, 7], 0)', sale: '([-3, 7], -1)' },
        ],
        pistas: ['Segunda fila: los pesos eran <code>[0, 0]</code> y acaban en <code>[3, 1]</code>. ¿Dónde has visto ese 3 y ese 1?', 'Tercera fila: con <code>x = [2, 5]</code>, el primer peso pasa de 1 a −1 y el segundo de 1 a −4. ¿Es la misma cuenta, al revés?', 'Calcula <code>y - dice</code> en las cuatro filas y apúntalo al lado. ¿Qué tiene que ver con lo que cambia?'],
        chuleta: ['crea', 'dos'],
        luego: 'La diferencia entre la verdad y lo que dice la neurona se llama <b>error</b>. Todas las redes, de esta neurona a un modelo de lenguaje, aprenden moviéndose según su error.',
      },
      {
        id: 'entrenar', tipo: 'rellena', titulo: 'Que aprenda sola',
        pide: 'Solo queda repetir la corrección con todos los correos, muchas veces. Cambia cada hueco <code>___</code> por lo que falta. <b>Son tres.</b>',
        maquina: { nombre: 'entrenar', entra: [['datos', '[([3, 1], 1), ([1, 2], 0)]', 'correos con su respuesta'], ['vueltas', '100', 'cuántas veces los repasa']], sale: ['(w, b)', 'lo que ha aprendido'] },
        codigo: py`
def entrenar(datos, vueltas=50):
    # Empieza con todos los pesos a 0.
    w = [0] * len(datos[0][0])
    b = 0
    # ¿Cuántas veces se repite todo?
    for vuelta in range(___):
        # ¿Qué lista hay que recorrer?
        for x, y in ___:
            # ¿Quién da los pesos corregidos?
            w, b = ___
    return w, b
`,
        prueba: 'entrenar([([3, 1], 1), ([1, 2], 0)], 100)',
        tienes: ['corregir(x, y, w, b)', 'predecir(x, w, b)'],
        ayuda: py`
correos = [([7, 6], 1), ([8, 3], 1), ([6, 8], 1), ([9, 7], 1), ([5, 9], 1), ([8, 9], 1), ([9, 2.5], 1), ([3.5, 8], 1),
           ([1, 2], 0), ([2, 5], 0), ([3, 3], 0), ([1, 8.5], 0), ([4, 1], 0), ([2, 1], 0), ([4, 4], 0), ([6, 1.5], 0)]
nuevos = [([9.5, 9.5], 1), ([10, 6], 1), ([0.5, 0.5], 0), ([2, 2], 0)]
def aciertos(datos, modelo):
    return sum(predecir(x, *modelo) == y for x, y in datos)
`,
        casos: [
          { que: 'Con 0 vueltas no aprende nada', llama: 'entrenar([([3, 1], 1)], 0)', sale: '([0, 0], 0)' },
          { que: 'Con 1 vuelta y 1 correo, corrige una vez', llama: 'entrenar([([3, 1], 1)], 1)', sale: '([3, 1], 1)' },
          { que: 'Los 16 correos del juego, tras 100 vueltas', llama: 'aciertos(correos, entrenar(correos, 100))', ver: 'aciertos de 16', sale: '16' },
          { que: 'Cuatro correos que nunca ha visto', llama: 'aciertos(nuevos, entrenar(correos, 100))', ver: 'aciertos de 4', sale: '4' },
        ],
        pistas: ['Primer hueco: mira qué dos datos recibe <code>entrenar</code> en la línea del <code>def</code>. Uno es un número.', 'Segundo hueco: el otro dato es la lista con todos los correos y sus respuestas.', 'Tercer hueco: es una llamada a la función del paso 4. ¿Qué cuatro cosas necesita, y en qué orden?'],
        chuleta: ['range', 'for', 'dos'],
        luego: 'Nadie le ha explicado qué es el spam. Lo ha deducido de 16 ejemplos.',
      },
    ],
    remate: { titulo: 'Mira cómo aprende', texto: 'Es tu código. Mueve el mando y verás la frontera que dibuja tu neurona después de cada vuelta.', codigo: '[entrenar(correos, n) for n in range(0, 51)]' },
  },
  campo: {
    pasos: [
      'Crea una carpeta <code>mi-agente</code> y, dentro, un fichero <code>neurona.py</code>. Pega ahí tu código con el botón de abajo.',
      'Inventa seis correos y añade al final <code>print(entrenar(correos, 100))</code>.',
      'Ahora prueba con XOR: la respuesta es 1 si las dos entradas son distintas y 0 si son iguales. No va a salir por muchas vueltas que le des. Averigua por qué en TensorFlow Playground, con los datos en forma de tablero.',
    ],
    cmd: 'uv run neurona.py',
    hecho: 'Tu neurona acierta con tus correos, falla con XOR y sabes explicar por qué en una frase.',
    enlaces: [{ t: 'Instalar uv, que ejecuta Python sin instalar nada más', u: 'https://docs.astral.sh/uv/getting-started/installation/' }, { t: 'TensorFlow Playground', u: 'https://playground.tensorflow.org/' }],
  },
},
{
  id: 'gradiente', acto: 'cerebro', corto: 'Gradiente', min: 20,
  titulo: 'Bajar la montaña a ciegas',
  objetivo: 'Arreglar el motor con el que aprenden todas las redes.',
  juega: {
    texto: 'La bola solo nota la cuesta que tiene justo debajo. Tú eliges el tamaño del paso y la sueltas. Hay dos valles y el bueno es el profundo.',
    metas: ['La bola termina en el valle profundo'],
  },
  idea: [
    'La altura es el <b>error</b> del modelo. El <b>gradiente</b> dice hacia dónde sube la cuesta, y tú caminas al revés.',
    'El tamaño del paso (<b>learning rate</b>) es el mando más delicado: corto y te atascas en el primer hoyo, largo y sales volando.',
  ],
  busca: ['descenso por gradiente', 'learning rate', 'mínimo local'],
  programa: {
    texto: 'Un programa busca la recta que mejor pasa por unos puntos, bajando la montaña del error. Pero alguien lo ha roto. Primero, dos cuentas para calentar. Después, a cazar fallos.',
    puente: [
      ['La altura de la ladera', 'el error: cuánto falla la recta'],
      ['Dónde está la bola', 'm y n, los números de la recta'],
      ['El tamaño del paso', 'paso = 0.01'],
    ],
    exporta: ['ajustar'],
    pasos: [
      {
        id: 'error', tipo: 'adivina', titulo: '¿Cuánto falla la recta?',
        pide: 'La recta dice un valor y el punto tenía otro. El error es la diferencia. Haz la cuenta: <b>¿qué número imprime?</b>',
        codigo: py`
m = 2        # la recta es  y = m * x + n
n = 1
x = 3
y = 10       # lo que valía de verdad

error = (m * x + n) - y
print(error)`,
        pistas: ['Primero lo que dice la recta: <code>m * x + n</code>, con <code>x = 3</code>.', 'Después réstale el valor de verdad. Puede salir negativo.'],
        luego: 'Negativo: la recta se ha quedado corta. El signo dice hacia dónde falla, y el tamaño, cuánto.',
      },
      {
        id: 'cuesta', tipo: 'adivina', titulo: 'Un paso de la bola',
        pide: 'La bola está en la posición 5. La cuesta vale 4, que es positiva: hacia la derecha se <b>sube</b>. <b>¿Dónde acaba la bola?</b>',
        codigo: py`
posicion = 5
cuesta = 4
paso = 0.5

posicion = posicion - paso * cuesta
print(posicion)`,
        pistas: ['<code>paso * cuesta</code> es lo que se mueve. ¿Hacia qué lado?'],
        luego: 'Se ha ido hacia la izquierda, que es hacia abajo. Eso es todo el descenso por gradiente.',
      },
      {
        id: 'ajustar', tipo: 'arregla', titulo: 'Tres fallos sueltos',
        pide: 'Este programa debería encontrar la recta, pero <b>tiene tres fallos</b>. No lo reescribas: cada uno se arregla tocando una o dos líneas. Arregla uno, comprueba y mira qué fila se pone verde.',
        maquina: { nombre: 'ajustar', entra: [['xs', '[1, 2, 3]', 'dónde está cada punto'], ['ys', '[3, 5, 7]', 'su altura'], ['paso', '0.01'], ['vueltas', '2000']], sale: ['(2, 1)', 'm y n'], amano: 'la recta y = 2x + 1 pasa por los tres puntos' },
        codigo: py`
def ajustar(xs, ys, paso=0.01, vueltas=2000):
    m = 0
    n = 0
    cuesta_m = 0
    cuesta_n = 0

    for vuelta in range(vueltas):
        for x, y in zip(xs, ys):
            error = (m * x + n) - y
            cuesta_m = cuesta_m + 2 * error * x
            cuesta_n = cuesta_n + 2 * error

        m = m + paso * cuesta_m
        n = n + paso * cuesta_n

    return m, n
`,
        prueba: 'ajustar([1, 2, 3], [3, 5, 7], 0.01, 1)',
        ayuda: py`
def error_medio(xs, ys, m, n):
    return sum((m * x + n - y) ** 2 for x, y in zip(xs, ys)) / len(xs)
xs = [i / 25 for i in range(100)]
ys = [0.5 * x + 4 for x in xs]
`,
        casos: [
          { que: 'Con un solo paso, la recta ya se acerca a los puntos', llama: 'error_medio([1, 2, 3], [3, 5, 7], *ajustar([1, 2, 3], [3, 5, 7], 0.01, 1)) < error_medio([1, 2, 3], [3, 5, 7], 0, 0)', ver: 'ajustar([1, 2, 3], [3, 5, 7], 0.01, 1)', mal: 'Se está alejando: va cuesta arriba.' },
          { que: 'Encuentra y = 2x + 1 con 5 puntos', llama: 'ajustar([0, 1, 2, 3, 4], [1, 3, 5, 7, 9], 0.02, 2000)', sale: '(2, 1)', margen: 0.02 },
          { que: 'También una recta que baja', llama: 'ajustar([-2, -1, 0, 1, 2], [5, 3.5, 2, 0.5, -1], 0.05, 1000)', sale: '(-1.5, 2)', margen: 0.02 },
          { que: 'No explota con 100 puntos', llama: 'ajustar(xs, ys, 0.05, 1000)', sale: '(0.5, 4)', margen: 0.02 },
        ],
        pistas: ['El último número de la línea de prueba son las vueltas. Pon 1, 2 y 3, y pulsa «Solo ejecutar» cada vez. La recta buena es (2, 1). ¿Se acerca o se aleja?', 'En el paso anterior, la bola bajaba. Compara aquella línea con las dos que mueven <code>m</code> y <code>n</code>.', '¿Cuánto vale <code>cuesta_m</code> al empezar la segunda vuelta? Cada vuelta debería medir la cuesta de nuevo. Y otra: con 100 puntos esa suma sale 20 veces más grande que con 5. ¿Cómo haces que dé igual cuántos haya?'],
        chuleta: ['zip', 'acumula', 'lista'],
        luego: 'Acabas de depurar el bucle que entrena cualquier red neuronal. Las grandes solo tienen más números que mover.',
      },
    ],
    remate: { titulo: 'Mira cómo se acerca', texto: 'Doce puntos y tu código. Mueve el mando para ver la recta después de más y más vueltas.', codigo: '[[n, *ajustar([1, 1.5, 2, 3, 4, 4.5, 5.5, 6, 7, 8, 8.5, 9.5], [2.2, 3.6, 2.9, 4.4, 4.1, 5.2, 4.9, 6.3, 5.8, 7.4, 6.9, 7.7], 0.01, n)] for n in (0, 1, 2, 3, 5, 10, 20, 50, 100, 200, 400, 800)]' },
  },
  campo: {
    pasos: [
      'En un fichero <code>recta.py</code>, genera 100 puntos alrededor de una recta con algo de ruido. Te sirve <code>random.gauss(0, 1)</code>.',
      'Busca la recta con tu código.',
      'Haz lo mismo con <code>LinearRegression</code> de scikit-learn y compara. Con <code>uv</code> no tienes que instalar nada más.',
    ],
    cmd: 'uv run --with scikit-learn recta.py',
    hecho: 'Tu <code>m</code> y tu <code>n</code> coinciden con los de scikit-learn en dos decimales.',
    enlaces: [{ t: 'Guía de uv', u: 'https://docs.astral.sh/uv/' }, { t: 'scikit-learn', u: 'https://scikit-learn.org/stable/' }],
  },
},
{
  id: 'metricas', acto: 'cerebro', corto: 'Métricas', min: 30,
  titulo: 'El modelo mentiroso',
  objetivo: 'Detectar cuándo un 99 % de acierto no vale nada.',
  juega: {
    texto: 'Un modelo ha puntuado a 22 pacientes. Los círculos rellenos están enfermos. Mueve el umbral: todo lo que quede a su derecha dispara la alarma.',
    metas: ['No se escapa ningún enfermo, con las mínimas falsas alarmas posibles'],
  },
  idea: [
    '<b>Recall</b>: de todos los enfermos, ¿a cuántos pillas? <b>Precisión</b>: de todas tus alarmas, ¿cuántas eran verdad? Subir una suele bajar la otra.',
    'Si solo enferma 1 de cada 100, un modelo que siempre diga «sano» acierta el 99 %. Por eso el acierto a secas engaña.',
  ],
  busca: ['matriz de confusión', 'precision y recall', 'F1', 'overfitting'],
  programa: {
    texto: 'Vas a programar las notas que desenmascaran a un modelo malo. Empiezas contando y acabas buscando el mejor umbral sin tocar el mando.',
    puente: [
      ['Cada paciente: enfermo o sano', 'reales = [1, 1, 0], con 1 y 0'],
      ['Suena la alarma, o no', 'predichos = [1, 0, 0]'],
      ['El umbral', 'corte'],
    ],
    exporta: ['evaluar', 'mejor_umbral'],
    pasos: [
      {
        id: 'cuenta', tipo: 'adivina', titulo: 'Cuenta con los dedos',
        pide: 'Compara las dos listas, paciente a paciente. <b>¿Qué número imprime?</b>',
        codigo: py`
reales    = [1, 1, 0, 0, 1]     # 1 es enfermo
predichos = [1, 0, 1, 0, 1]     # 1 es alarma

pillados = 0
for real, predicho in zip(reales, predichos):
    if real == 1 and predicho == 1:
        pillados = pillados + 1
print(pillados)`,
        pistas: ['<code>zip</code> va cogiendo una de cada lista: primero (1, 1), luego (1, 0), luego (0, 1)…', 'Solo suma cuando los dos son 1.'],
        chuleta: ['zip'],
        luego: 'Eran tres enfermos y has pillado a dos. El otro se ha ido a casa sin saberlo.',
      },
      {
        id: 'contar', tipo: 'rellena', titulo: 'Tres montones',
        pide: 'Además de los pillados, hay que contar las <b>falsas alarmas</b> (sanos con alarma) y los <b>escapados</b> (enfermos sin alarma). Rellena las dos preguntas que faltan.',
        maquina: { nombre: 'contar', entra: [['reales', '[1, 1, 0]', 'enfermo, enfermo, sano'], ['predichos', '[1, 0, 1]', 'alarma, nada, alarma']], sale: ['(1, 1, 1)', 'pillados, falsas y escapados'], amano: 'el primero está pillado, el segundo se escapa y el tercero es una falsa alarma' },
        codigo: py`
def contar(reales, predichos):
    pillados = 0
    falsas = 0
    escapados = 0
    for real, predicho in zip(reales, predichos):
        if real == 1 and predicho == 1:
            pillados = pillados + 1
        elif ___:
            falsas = falsas + 1
        elif ___:
            escapados = escapados + 1
    return pillados, falsas, escapados
`,
        prueba: 'contar([1, 1, 0], [1, 0, 1])',
        casos: [
          { que: 'Uno de cada', llama: 'contar([1, 1, 0], [1, 0, 1])', sale: '(1, 1, 1)' },
          { que: 'Una alarma buena y dos falsas', llama: 'contar([1, 0, 0, 0], [1, 1, 1, 0])', sale: '(1, 2, 0)' },
          { que: 'Dos enfermos escapados', llama: 'contar([1, 1, 0, 0], [0, 0, 0, 0])', sale: '(0, 0, 2)' },
          { que: 'Todos sanos y en silencio', llama: 'contar([0, 0], [0, 0])', sale: '(0, 0, 0)' },
        ],
        pistas: ['Copia la forma de la primera pregunta: <code>real == … and predicho == …</code>', 'Falsa alarma: ¿cuánto vale <code>real</code>? ¿Y <code>predicho</code>?'],
        chuleta: ['if', 'logica'],
        luego: 'Con esos tres montones ya se puede juzgar a cualquier modelo.',
      },
      {
        id: 'evaluar', tipo: 'escribe', titulo: 'Las dos notas que importan',
        pide: 'Devuelve dos números. <b>Precisión</b>: de todas las alarmas, qué parte era verdad. <b>Recall</b>: de todos los enfermos, qué parte has pillado. Si no hay nada entre lo que dividir, esa nota es 0.',
        maquina: { nombre: 'evaluar', entra: [['reales', '[1, 1, 1, 0, 0]'], ['predichos', '[1, 1, 0, 1, 0]']], sale: ['(0.6667, 0.6667)', 'precisión y recall'], amano: 'de 3 alarmas, 2 eran verdad. De 3 enfermos, pillas a 2. Las dos notas son 2 entre 3' },
        codigo: py`
def evaluar(reales, predichos):
    pillados, falsas, escapados = contar(reales, predichos)
    precision = 0
    recall = 0
    # ¿Cuántas alarmas han sonado en total? ¿Cuántos enfermos había?
    
    return precision, recall
`,
        prueba: 'evaluar([1, 1, 1, 0, 0], [1, 1, 0, 1, 0])',
        tienes: ['contar(reales, predichos)'],
        casos: [
          { que: 'Un caso normal', llama: 'evaluar([1, 1, 1, 0, 0], [1, 1, 0, 1, 0])', sale: '(0.6667, 0.6667)' },
          { que: 'Lo pilla todo, pero con dos falsas alarmas', llama: 'evaluar([1, 0, 0, 0], [1, 1, 1, 0])', sale: '(0.3333, 1)' },
          { que: 'El que siempre dice «sano»', llama: 'evaluar([0, 0, 1, 0], [0, 0, 0, 0])', sale: '(0, 0)' },
        ],
        pistas: ['Las alarmas son de dos clases: las que eran verdad y las falsas. Ya tienes las dos cuentas.', 'Los enfermos también son de dos clases. ¿Qué dos montones los suman a todos?', 'La última fila divide entre 0 y Python se queja. Antes de dividir, pregunta si hay algo entre lo que dividir.'],
        chuleta: ['if', 'dos'],
        luego: 'El que siempre dice «sano» acertaba 3 de 4 y sus notas son 0 y 0. Desenmascarado.',
      },
      {
        id: 'f1', tipo: 'escribe', titulo: 'Una sola nota',
        pide: 'Con dos notas cuesta elegir. <b>F1</b> las junta en una, y solo es alta si lo son las dos. Traduce la fórmula a Python. Si las dos notas son 0, F1 también es 0.',
        formula: 'F1 = 2 · precisión · recall / (precisión + recall)',
        codigo: py`
def f1(reales, predichos):
    precision, recall = evaluar(reales, predichos)
    
`,
        prueba: 'f1([1, 1, 1, 0, 0], [1, 1, 0, 1, 0])',
        tienes: ['evaluar(reales, predichos)'],
        casos: [
          { que: 'Dos notas iguales', llama: 'f1([1, 1, 1, 0, 0], [1, 1, 0, 1, 0])', sale: '0.6667' },
          { que: 'Precisión mala y recall perfecto', llama: 'f1([1, 0, 0, 0], [1, 1, 1, 0])', sale: '0.5' },
          { que: 'El que siempre dice «sano»', llama: 'f1([0, 0, 1, 0], [0, 0, 0, 0])', sale: '0' },
        ],
        pistas: ['En Python el punto de multiplicar se escribe <code>*</code>, y los paréntesis hacen falta igual que en la fórmula.', '¿Qué pasa con la división cuando las dos notas son 0? Trata ese caso antes.'],
        chuleta: ['if', 'def'],
        luego: 'Traducir una fórmula a código es media carrera en IA. Ya llevas una.',
      },
      {
        id: 'umbral', tipo: 'ordena', titulo: 'El mejor corte, sin manos',
        pide: 'Prueba cada nota como corte y quédate con la que dé mejor F1. Si empatan, <b>gana la más baja</b>. Ordena las piezas. <b>Sobra una.</b>',
        maquina: { nombre: 'mejor_umbral', entra: [['reales', '[0, 0, 1, 1]', 'quién está enfermo'], ['notas', '[10, 40, 35, 80]', 'lo que puntúa el modelo']], sale: ['35', 'el corte'], amano: 'desde 35 pillas a los dos enfermos y solo molestas a un sano' },
        lineas: [
          '            umbral = corte',
          '        valor = f1(reales, predichos)',
          'def mejor_umbral(reales, notas):',
          '        if valor >= mejor:',
          '    return umbral',
          '        predichos = [1 if nota >= corte else 0 for nota in notas]',
          '    mejor = -1',
          '            mejor = valor',
          '    for corte in sorted(notas):',
          '        if valor > mejor:',
          '    umbral = 0',
        ],
        tienes: ['f1(reales, predichos)'],
        prueba: 'mejor_umbral([0, 0, 1, 1], [10, 40, 35, 80])',
        casos: [
          { que: 'Encuentra el corte', llama: 'mejor_umbral([0, 0, 1, 1], [10, 40, 35, 80])', sale: '35' },
          { que: 'Da igual el orden de los pacientes', llama: 'mejor_umbral([1, 0, 1, 0, 0], [70, 20, 65, 30, 5])', sale: '65' },
          { que: 'Si empatan, el más bajo', llama: 'mejor_umbral([1, 0, 0, 1], [90, 80, 70, 60])', sale: '60' },
        ],
        pistas: ['Antes del bucle van las dos variables que guardan lo mejor hasta ahora.', 'En cada vuelta: quién daría alarma con ese corte, qué nota saca y si es la mejor.', 'Las dos piezas del <code>if</code> solo se distinguen en los empates. Como los cortes van de menor a mayor, ¿cuál de las dos se queda con el primero?'],
        chuleta: ['for', 'comp', 'ordena'],
        luego: 'Lo que hiciste con el mando, hecho por tu código para cualquier hospital.',
      },
    ],
  },
  campo: {
    pasos: [
      'Carga <code>load_breast_cancer</code> de scikit-learn y separa datos de entrenamiento y de prueba.',
      'Entrena un árbol de decisión sin límite de profundidad y mide los dos grupos con tu <code>evaluar</code>.',
      'Ponle un límite y busca la profundidad que mejor recall da en la prueba.',
    ],
    cmd: 'uv run --with scikit-learn arbol.py',
    hecho: 'Tienes dos números, entrenamiento y prueba. Sabes cuál de los dos miente y cómo se llama ese problema.',
    enlaces: [{ t: 'Google: curso intensivo de machine learning', u: 'https://developers.google.com/machine-learning/crash-course?hl=es-419' }],
  },
},
{
  id: 'tokens', acto: 'cerebro', corto: 'Fichas', min: 35,
  titulo: 'Pegar letras como un LLM',
  objetivo: 'Construir el corazón de un tokenizador.',
  juega: {
    texto: 'Un modelo no lee letras: lee fichas. Pulsa una ficha para pegarla con la de su derecha. Se pegará en todos los sitios donde aparezca esa pareja. Tienes 6 jugadas.',
    metas: ['Deja la frase en {N} fichas o menos'],
  },
  idea: [
    'Eso es <b>BPE</b>: buscar la pareja de fichas que más se repite, pegarla y volver a empezar. Las palabras frecuentes acaban siendo una sola ficha y las raras se rompen en trozos.',
    'Importa por dos motivos: pagas por ficha (<b>token</b>), y el modelo no ve las letras sueltas. Por eso a veces cuenta mal las erres de una palabra.',
  ],
  busca: ['tokenización', 'byte pair encoding', 'ventana de contexto'],
  programa: {
    texto: 'En el juego elegías tú la pareja. Ahora la elige el código: siempre la que más se repite.',
    puente: [
      ['Las fichas de una frase', 'fichas = ["c", "a", "s", "a"]'],
      ['Una pareja vecina', '("c", "a")'],
      ['Una jugada', 'una vuelta del bucle'],
    ],
    exporta: ['par_mas_frecuente', 'fusionar', 'entrenar_bpe'],
    pasos: [
      {
        id: 'parejas', tipo: 'adivina', titulo: '¿Cuántas parejas hay?',
        pide: 'El programa mira cada ficha con su vecina de la derecha. <b>¿Qué número imprime?</b>',
        codigo: py`
fichas = ["c", "a", "s", "a"]
parejas = []
for i in range(len(fichas) - 1):
    parejas.append((fichas[i], fichas[i + 1]))
print(len(parejas))`,
        pistas: ['Escríbelas en un papel: c-a, a-s…', '<code>range(3)</code> da tres vueltas: 0, 1 y 2.'],
        chuleta: ['range', 'crea'],
        luego: 'Una menos que fichas: la última no tiene vecina a la derecha. Por eso el <code>- 1</code>.',
      },
      {
        id: 'contar', tipo: 'escribe', titulo: 'Cuenta las parejas',
        pide: 'Falta una sola línea: la que <b>suma 1</b> a la pareja que estás mirando, dentro del diccionario <code>cuenta</code>.',
        maquina: { nombre: 'contar_parejas', entra: [['fichas', '["a", "b", "a", "b"]']], sale: ['{("a", "b"): 2, ("b", "a"): 1}', 'cada pareja y cuántas veces sale'] },
        codigo: py`
def contar_parejas(fichas):
    cuenta = {}
    for i in range(len(fichas) - 1):
        pareja = (fichas[i], fichas[i + 1])
        
    return cuenta
`,
        prueba: 'contar_parejas(["a", "b", "a", "b"])',
        casos: [
          { que: '«abab»', llama: 'contar_parejas(["a", "b", "a", "b"])', sale: '{("a", "b"): 2, ("b", "a"): 1}' },
          { que: 'Con fichas ya pegadas', llama: 'contar_parejas(["la", " ", "la", " "])', sale: '{("la", " "): 2, (" ", "la"): 1}' },
          { que: 'Una sola ficha: no hay parejas', llama: 'contar_parejas(["a"])', sale: '{}' },
        ],
        pistas: ['La primera vez que ves una pareja, todavía no está en el diccionario. ¿Cuánto vale entonces su cuenta?', 'Mira en la chuleta cómo se lee un diccionario con un valor de reserva. Lo que había, más 1.'],
        chuleta: ['dic', 'get'],
        luego: 'Cuentas cosas con un diccionario. Lo usarás en media docena de misiones.',
      },
      {
        id: 'mejor', tipo: 'escribe', titulo: 'La que más se repite',
        pide: 'Recorre la cuenta y devuelve <b>la pareja con el número más alto</b>. Si empatan, la que apareció antes. Si no hay parejas, devuelve <code>None</code>. En la tabla, <code>list("abcd")</code> es la lista de sus letras.',
        maquina: { nombre: 'par_mas_frecuente', entra: [['fichas', '["a", "b", "a", "b"]']], sale: ['("a", "b")', 'sale 2 veces'] },
        codigo: py`
def par_mas_frecuente(fichas):
    cuenta = contar_parejas(fichas)
    mejor = None
    
    return mejor
`,
        prueba: 'par_mas_frecuente(["a", "b", "a", "b"])',
        tienes: ['contar_parejas(fichas)'],
        casos: [
          { que: '«xabab»: gana una que no es la primera', llama: 'par_mas_frecuente(list("xabab"))', sale: '("a", "b")' },
          { que: '«abcd»: empatan todas, así que la que salió antes', llama: 'par_mas_frecuente(list("abcd"))', sale: '("a", "b")' },
          { que: 'Sin parejas, None', llama: 'par_mas_frecuente(["a"])', sale: 'None' },
        ],
        pistas: ['Necesitas recordar dos cosas mientras recorres: la mejor pareja y cuántas veces sale.', 'Un diccionario se recorre con <code>.items()</code>, que te da a la vez la pareja y su número.', 'Para que en un empate gane la primera, ¿cambias de opinión cuando la nueva es mayor, o cuando es mayor o igual?'],
        chuleta: ['items', 'if'],
        luego: 'Lo que en el juego buscabas a ojo, ahora lo encuentra tu código.',
      },
      {
        id: 'fusionar', tipo: 'rellena', titulo: 'Pega la pareja',
        pide: 'Construye la lista nueva con la pareja ya pegada. Rellena los <b>cuatro huecos</b>: qué ficha apuntas y cuántas posiciones avanzas en cada caso.',
        maquina: { nombre: 'fusionar', entra: [['fichas', '["c", "a", "s", "a"]'], ['pareja', '("c", "a")']], sale: ['["ca", "s", "a"]', 'tres fichas en vez de cuatro'] },
        codigo: py`
def fusionar(fichas, pareja):
    nuevas = []
    i = 0
    while i < len(fichas):
        if fichas[i:i + 2] == list(pareja):
            # Aquí está la pareja: apunta una sola ficha, pegada.
            nuevas.append(___)
            i = i + ___
        else:
            # Aquí no: apunta esta ficha tal cual.
            nuevas.append(___)
            i = i + ___
    return nuevas
`,
        prueba: 'fusionar(["c", "a", "s", "a"], ("c", "a"))',
        casos: [
          { que: 'Pega «c» con «a»', llama: 'fusionar(["c", "a", "s", "a"], ("c", "a"))', sale: '["ca", "s", "a"]' },
          { que: 'Tres iguales: de izquierda a derecha', llama: 'fusionar(["a", "a", "a"], ("a", "a"))', sale: '["aa", "a"]' },
          { que: 'Si la pareja no está, todo igual', llama: 'fusionar(["h", "o", "l", "a"], ("x", "y"))', sale: '["h", "o", "l", "a"]' },
        ],
        pistas: ['Dos textos se pegan con <code>+</code>. ¿Qué dos textos forman la ficha nueva?', 'Si acabas de usar dos fichas de golpe, ¿por dónde tienes que seguir?', 'Si «Te sale» repite alguna letra, es que avanzas de menos. Si se come alguna, avanzas de más.'],
        chuleta: ['while', 'corta', 'crea'],
        luego: 'Una jugada del juego, programada.',
      },
      {
        id: 'entrenar', tipo: 'ordena', titulo: 'Todas las jugadas',
        pide: 'Junta las piezas: busca la mejor pareja, pégala y repite. Para antes si la mejor pareja <b>solo sale una vez</b>. <b>Sobra una pieza.</b>',
        maquina: { nombre: 'entrenar_bpe', entra: [['texto', '"abab"'], ['jugadas', '5', 'como mucho']], sale: ['(["ab", "ab"], [("a", "b")])', 'fichas y parejas pegadas'], amano: 'pega a+b. Después, ab-ab solo sale una vez y se acabó' },
        lineas: [
          '        fichas = fusionar(fichas, pareja)',
          '    for jugada in range(jugadas):',
          '            break',
          '    fichas = list(texto)',
          '        fichas = fusionar(texto, pareja)',
          '    return fichas, reglas',
          '        pareja = par_mas_frecuente(fichas)',
          'def entrenar_bpe(texto, jugadas):',
          '        reglas.append(pareja)',
          '        if pareja is None or contar_parejas(fichas)[pareja] == 1:',
          '    reglas = []',
        ],
        tienes: ['contar_parejas(fichas)', 'par_mas_frecuente(fichas)', 'fusionar(fichas, pareja)'],
        prueba: 'entrenar_bpe("la casa de la cosa", 3)',
        casos: [
          { que: 'Se para cuando ya no hay repeticiones', llama: 'entrenar_bpe("abab", 5)', sale: '(["ab", "ab"], [("a", "b")])' },
          { que: 'Tres jugadas: así quedan las fichas', llama: 'entrenar_bpe("la casa de la cosa", 3)[0]', ver: 'entrenar_bpe("la casa de la cosa", 3)', sale: '["la c", "a", "s", "a ", "d", "e", " ", "la c", "o", "s", "a"]' },
          { que: 'Y estas son las parejas que ha pegado', llama: 'entrenar_bpe("la casa de la cosa", 3)[1]', ver: '', sale: '[("a", " "), ("l", "a "), ("la ", "c")]' },
          { que: 'Sin nada repetido, no pega nada', llama: 'entrenar_bpe("abc", 10)', sale: '(["a", "b", "c"], [])' },
        ],
        pistas: ['Antes del bucle: partir el texto en letras y preparar la lista de reglas.', 'Dentro del bucle, primero decides si merece la pena seguir. Solo después pegas.', 'Una de las dos piezas de <code>fusionar</code> vuelve siempre al texto del principio y olvida lo ya pegado.'],
        chuleta: ['range', 'break', 'dos'],
        luego: 'Has escrito un tokenizador BPE. Los de verdad hacen esto mismo con montañas de texto y decenas de miles de jugadas.',
      },
    ],
    remate: { titulo: 'Parte lo que quieras', texto: 'Escribe cualquier cosa y sube las jugadas. Las fichas las hace tu código.', codigo: 'entrenar_bpe(ENTRADA["texto"], ENTRADA["jugadas"])[0]', entrada: 'tres tristes tigres tragaban trigo en un trigal' },
  },
  campo: {
    pasos: [
      'Pega el mismo párrafo en español y en inglés en el tokenizador de OpenAI.',
      'Calcula cuántas fichas más gastas en español.',
      'Busca un nombre o un tecnicismo que se rompa en cuatro trozos o más.',
    ],
    hecho: 'Sabes cuántas fichas ocupa una página tuya y qué proporción hay entre español e inglés.',
    enlaces: [{ t: 'Tokenizador de OpenAI', u: 'https://platform.openai.com/tokenizer' }],
  },
},
{
  id: 'embeddings', acto: 'cerebro', corto: 'Significado', min: 25,
  titulo: 'El significado es un lugar',
  objetivo: 'Buscar por significado, no por palabras.',
  juega: {
    texto: 'Cada palabra es una flecha. Arrastra la tuya, o usa los mandos, y mira cómo cambia el parecido con las demás. Prueba también a alargarla.',
    metas: ['Más de 0,95 con «gato» y con «perro», y menos de 0,10 con «coche»'],
  },
  idea: [
    'Un <b>embedding</b> convierte un texto en una lista de números. Textos con significado parecido apuntan en direcciones parecidas, aunque no compartan ni una palabra.',
    'El <b>coseno</b> mide solo el ángulo: 1 es la misma dirección, 0 es nada que ver. Aquí hay dos dimensiones; los modelos reales usan cientos.',
  ],
  busca: ['embeddings', 'similitud del coseno', 'búsqueda semántica'],
  programa: {
    texto: 'Cuatro pasos y tendrás un buscador por significado. El coseno lo volverás a usar en el router y en el agente final.',
    puente: [
      ['La flecha de una palabra', 'gato = [0.9, 0.3]'],
      ['Lo larga que es la flecha', 'longitud(gato)'],
      ['El parecido entre dos', 'coseno(a, b), entre -1 y 1'],
    ],
    exporta: ['producto', 'coseno', 'mas_parecidos'],
    pasos: [
      {
        id: 'producto', tipo: 'escribe', titulo: 'Multiplica por parejas',
        pide: 'Multiplica cada número de <code>a</code> por su compañero de <code>b</code> y <b>súmalo todo</b>. Se llama producto escalar.',
        maquina: { nombre: 'producto', entra: [['a', '[1, 2]'], ['b', '[3, 4]']], sale: ['11'], amano: '1·3 + 2·4 = 11' },
        codigo: py`
def producto(a, b):
    total = 0
    
    return total
`,
        prueba: 'producto([1, 2], [3, 4])',
        casos: [
          { que: 'Dos números', llama: 'producto([1, 2], [3, 4])', sale: '11' },
          { que: 'Tres números', llama: 'producto([1, 0, 2], [5, 9, 1])', sale: '7' },
          { que: 'Flechas en ángulo recto', llama: 'producto([1, 0], [0, 1])', sale: '0' },
        ],
        pistas: ['Es casi la <code>sumar</code> de tu neurona, sin el sesgo.', '<code>zip(a, b)</code> te da las parejas ya hechas.'],
        chuleta: ['zip', 'acumula'],
        luego: 'Esta cuenta tan tonta es la que más veces hace una tarjeta gráfica cuando corre una IA.',
      },
      {
        id: 'longitud', tipo: 'escribe', titulo: 'Lo larga que es la flecha',
        pide: 'Pitágoras: eleva cada número al cuadrado, súmalos y saca la <b>raíz cuadrada</b>.',
        maquina: { nombre: 'longitud', entra: [['v', '[3, 4]']], sale: ['5'], amano: '3² + 4² = 25, y la raíz de 25 es 5' },
        codigo: py`
import math

def longitud(v):
    
`,
        prueba: 'longitud([3, 4])',
        tienes: ['producto(a, b)'],
        casos: [
          { que: 'El triángulo de siempre', llama: 'longitud([3, 4])', sale: '5' },
          { que: 'Cuatro números', llama: 'longitud([1, 1, 1, 1])', sale: '2' },
          { que: 'Una flecha sin longitud', llama: 'longitud([0, 0])', sale: '0' },
        ],
        pistas: ['La raíz cuadrada es <code>math.sqrt(…)</code>.', '¿Qué te da <code>producto(v, v)</code>? Haz la cuenta con [3, 4].'],
        chuleta: ['math', 'acumula'],
        luego: 'Pitágoras funciona igual con 4 dimensiones que con 1.024.',
      },
      {
        id: 'coseno', tipo: 'escribe', titulo: 'El parecido',
        pide: 'Traduce la fórmula. Si alguna de las dos flechas <b>no tiene longitud</b>, devuelve 0.',
        formula: 'coseno = producto(a, b) / (longitud(a) · longitud(b))',
        codigo: py`
def coseno(a, b):
    
`,
        prueba: 'coseno([3, 4], [4, 3])',
        tienes: ['producto(a, b)', 'longitud(v)'],
        casos: [
          { que: 'Casi en la misma dirección', llama: 'coseno([3, 4], [4, 3])', sale: '0.96' },
          { que: 'La longitud no importa', llama: 'coseno([1, 2, 3], [20, 40, 60])', sale: '1' },
          { que: 'En direcciones contrarias', llama: 'coseno([1, 2], [-1, -2])', sale: '-1' },
          { que: 'Una flecha sin longitud', llama: 'coseno([0, 0], [1, 1])', sale: '0' },
        ],
        pistas: ['Los paréntesis de abajo importan: primero se multiplican las dos longitudes y después se divide.', 'La última fila divide entre 0. ¿Qué preguntas antes de dividir?'],
        chuleta: ['if', 'def'],
        luego: 'Con esto se comparan textos, fotos, canciones y personas en una web de citas.',
      },
      {
        id: 'buscar', tipo: 'arregla', titulo: 'Un buscador del revés',
        pide: 'Este buscador ordena el catálogo por parecido, pero <b>hace dos cosas mal</b>: empieza por el que menos se parece, y los devuelve todos en vez de quedarse con los <code>k</code> primeros.',
        maquina: { nombre: 'mas_parecidos', entra: [['consulta', '[1, 0.4]', 'lo que buscas'], ['catalogo', '{"gato": [0.9, 0.3], …}'], ['k', '2', 'cuántos quieres']], sale: ['["gato", "perro"]', 'del mejor al peor'] },
        codigo: py`
def mas_parecidos(consulta, catalogo, k=3):
    def nota(nombre):
        return coseno(consulta, catalogo[nombre])

    ordenados = sorted(catalogo, key=nota)
    return ordenados
`,
        tienes: ['coseno(a, b)'],
        ayuda: py`
CATALOGO = {"coche": [-0.3, 0.9], "gato": [0.9, 0.3], "pan": [-0.9, -0.3], "perro": [4, 2.8]}
`,
        prueba: 'mas_parecidos([1, 0.4], {"gato": [0.9, 0.3], "coche": [-0.3, 0.9], "perro": [4, 2.8]}, 2)',
        casos: [
          { que: 'Los dos más parecidos', llama: 'mas_parecidos([1, 0.4], CATALOGO, 2)', sale: '["gato", "perro"]' },
          { que: 'Si pides de más, da los que hay', llama: 'mas_parecidos([1, 0.4], CATALOGO, 10)', sale: '["gato", "perro", "coche", "pan"]' },
          { que: 'Si no dices cuántos, tres', llama: 'mas_parecidos([1, 0.4], CATALOGO)', sale: '["gato", "perro", "coche"]' },
        ],
        pistas: ['<code>sorted</code> ordena de menor a mayor. La chuleta dice cómo darle la vuelta.', 'Para quedarte con el principio de una lista, córtala con dos puntos.'],
        chuleta: ['ordena', 'corta'],
        luego: 'Sin una sola palabra en común, encuentra lo que se parece. Es la mitad de cualquier RAG.',
      },
    ],
  },
  campo: {
    pasos: [
      'Arranca Ollama con Docker y descarga un modelo de embeddings que entienda español. Son los dos primeros comandos.',
      'Escribe 20 frases tuyas en <code>buscador.py</code> y pide sus vectores con <code>ollama.embed(model="bge-m3", input=frases)</code>. Están en <code>["embeddings"]</code>.',
      'Busca con tu <code>mas_parecidos</code>.',
    ],
    cmd: 'docker run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama\ndocker exec ollama ollama pull bge-m3\nuv run --with ollama buscador.py',
    hecho: 'Buscas «me duele la cabeza» y sale primero la frase de la migraña, sin compartir ni una palabra.',
    enlaces: [{ t: 'Ollama: embeddings', u: 'https://docs.ollama.com/capabilities/embeddings' }],
  },
},
{
  id: 'atencion', acto: 'cerebro', corto: 'Atención', min: 30,
  titulo: 'A quién mira cada palabra',
  objetivo: 'Programar la pieza que hace funcionar a los transformers.',
  juega: {
    texto: 'En esta frase, «estaba» necesita saber quién estaba. Gira su mirada hasta que encuentre la palabra correcta. Luego cambia el final de la frase y repite.',
    metas: ['80 % de atención en la palabra correcta con «cansado»', '80 % de atención en la palabra correcta con «inundada»'],
  },
  idea: [
    'Cada palabra lanza una <b>pregunta</b> (query) y todas responden con su <b>clave</b> (key). Cuanto mejor encajan, más atención se llevan.',
    '<b>Softmax</b> convierte esas notas en porcentajes que suman 100. Con ellos se mezcla la información (<b>value</b>) de las demás palabras.',
  ],
  busca: ['self-attention', 'query, key, value', 'softmax', 'transformer'],
  programa: {
    texto: 'Esta es la pieza que llevan dentro ChatGPT, Claude y los demás. Parece magia y son cuatro funciones cortas. Tu <code>producto</code> de la misión anterior ya está cargado.',
    usa: ['embeddings'],
    puente: [
      ['Hacia dónde mira «estaba»', 'pregunta = [2, 0]'],
      ['Dónde está cada palabra', 'claves = [[2, 0], [0, 2]]'],
      ['El % de atención de cada una', 'pesos = [0.94, 0.06]'],
      ['Lo que cuenta cada palabra', 'valores'],
    ],
    datos: 'import math\n',
    exporta: ['softmax', 'atencion'],
    pasos: [
      {
        id: 'mitades', tipo: 'adivina', titulo: 'Repartir la atención',
        pide: 'Dos palabras con la misma nota. El programa las convierte en porcentajes. <b>¿Qué número imprime?</b>',
        codigo: py`
import math

notas = [0, 0]
subidas = [math.exp(n) for n in notas]    # math.exp(0) vale 1
total = sum(subidas)
print(subidas[0] / total)`,
        pistas: ['<code>subidas</code> es <code>[1, 1]</code>. ¿Cuánto suman?'],
        chuleta: ['explog', 'comp'],
        luego: 'La mitad para cada una. <code>math.exp</code> hace dos cosas: que todo sea positivo y que las notas altas destaquen.',
      },
      {
        id: 'softmax', tipo: 'escribe', titulo: 'Softmax',
        pide: 'Haz lo mismo con una lista de cualquier tamaño: devuelve <b>cada subida dividida entre la suma de todas</b>.',
        maquina: { nombre: 'softmax', entra: [['notas', '[0, 0]']], sale: ['[0.5, 0.5]', 'siempre suman 1'] },
        codigo: py`
def softmax(notas):
    subidas = [math.exp(n) for n in notas]
    
`,
        prueba: 'softmax([1, 3, 2])',
        casos: [
          { que: 'Dos notas iguales', llama: 'softmax([0, 0])', sale: '[0.5, 0.5]' },
          { que: 'La más alta se lleva casi todo', llama: 'softmax([1, 3, 2])', sale: '[0.09, 0.6652, 0.2447]' },
          { que: 'Una sola nota: todo para ella', llama: 'softmax([7])', sale: '[1]' },
        ],
        pistas: ['Primero calcula la suma y guárdala en una variable, fuera del bucle.', 'Hace falta una lista nueva con el mismo tamaño. Puedes usar un <code>for</code> con <code>append</code> o hacerlo en una línea.'],
        chuleta: ['crea', 'comp', 'suma'],
        luego: 'Softmax es el último paso de casi cualquier modelo de lenguaje: de ahí salen sus porcentajes.',
      },
      {
        id: 'grande', tipo: 'arregla', desde: 'softmax', titulo: 'Notas enormes',
        pide: 'Tu <code>softmax</code> se rompe con notas grandes: compruébalo. Con [1000, 1001] tiene que salir lo mismo que con [0, 1], porque <b>solo importa la diferencia</b> entre ellas. Arréglalo.',
        maquina: { nombre: 'softmax', entra: [['notas', '[1000, 1001]']], sale: ['[0.2689, 0.7311]', 'igual que con [0, 1]'] },
        casos: [
          { que: 'Notas pequeñas', llama: 'softmax([0, 1])', sale: '[0.2689, 0.7311]' },
          { que: 'La misma diferencia, con notas enormes', llama: 'softmax([1000, 1001])', sale: '[0.2689, 0.7311]' },
          { que: 'Y con notas muy negativas', llama: 'softmax([-1000, -1000])', sale: '[0.5, 0.5]' },
        ],
        pistas: ['El culpable es <code>math.exp(1000)</code>, que no cabe en ningún ordenador. ¿Y si haces las notas más pequeñas antes de empezar?', 'Si restas el mismo número a todas, la diferencia entre ellas no cambia.', '¿Qué número puedes restar para que la nota más alta se quede en 0?'],
        chuleta: ['minmax', 'comp'],
        luego: 'Este apaño está en todas las librerías serias. Ahora también en la tuya.',
      },
      {
        id: 'mirar', tipo: 'escribe', titulo: 'Cuánto encaja cada palabra',
        pide: 'La <b>nota</b> de cada clave es <code>producto(pregunta, clave)</code> dividido entre la raíz cuadrada de cuántos números tiene la pregunta. Cambia ese 0 por la nota de verdad.',
        maquina: { nombre: 'mirar', entra: [['pregunta', '[2, 0]'], ['claves', '[[2, 0], [0, 2]]', 'una por palabra']], sale: ['[0.9442, 0.0558]', 'la atención de cada una'], amano: 'la primera saca 4 entre 1,41, que es 2,83. La segunda, 0. Softmax hace el resto' },
        codigo: py`
def mirar(pregunta, claves):
    notas = []
    for clave in claves:
        nota = 0
        notas.append(nota)
    return softmax(notas)
`,
        prueba: 'mirar([2, 0], [[2, 0], [0, 2]])',
        tienes: ['producto(a, b)', 'softmax(notas)'],
        casos: [
          { que: 'Mira a la que encaja', llama: 'mirar([2, 0], [[2, 0], [0, 2]])', sale: '[0.9442, 0.0558]' },
          { que: 'Con cuatro números se divide entre 2', llama: 'mirar([1, 1, 1, 1], [[1, 1, 1, 1], [0, 0, 0, 0]])', sale: '[0.8808, 0.1192]' },
          { que: 'Si ninguna encaja, reparte por igual', llama: 'mirar([0, 0], [[1, 2], [3, 4]])', sale: '[0.5, 0.5]' },
        ],
        pistas: ['«Cuántos números tiene» es <code>len(pregunta)</code>.', 'La raíz es <code>math.sqrt(…)</code>, y <code>math</code> ya está importado.'],
        chuleta: ['math', 'lista'],
        luego: 'Se divide para que las notas no se disparen cuando los vectores tienen cientos de números.',
      },
      {
        id: 'mezclar', tipo: 'escribe', titulo: 'Mezclar lo que cuentan',
        pide: 'Cada palabra aporta su valor según su peso. Suma los valores <b>multiplicados por su peso</b>, posición a posición. La función <code>atencion</code> ya está hecha: junta tus piezas.',
        maquina: { nombre: 'mezclar', entra: [['pesos', '[0.9, 0.1]'], ['valores', '[[10, 0], [0, 10]]', 'uno por palabra']], sale: ['[9, 1]'], amano: 'primera posición: 0,9·10 + 0,1·0 = 9. Segunda: 0,9·0 + 0,1·10 = 1' },
        codigo: py`
def mezclar(pesos, valores):
    salida = [0] * len(valores[0])      # un 0 por cada posición
    
    return salida


def atencion(pregunta, claves, valores):
    pesos = mirar(pregunta, claves)
    return pesos, mezclar(pesos, valores)
`,
        prueba: 'mezclar([0.9, 0.1], [[10, 0], [0, 10]])',
        tienes: ['mirar(pregunta, claves)'],
        casos: [
          { que: 'Manda la de más peso', llama: 'mezclar([0.9, 0.1], [[10, 0], [0, 10]])', sale: '[9, 1]' },
          { que: 'A medias: la media', llama: 'mezclar([0.5, 0.5], [[2, 4, 6], [4, 6, 8]])', sale: '[3, 5, 7]' },
          { que: 'La atención completa', llama: 'atencion([2, 0], [[2, 0], [0, 2]], [[10, 0], [0, 10]])[1]', ver: 'atencion([2, 0], [[2, 0], [0, 2]], [[10, 0], [0, 10]])', sale: '[9.4419, 0.5581]' },
        ],
        pistas: ['Son dos bucles: por fuera, cada palabra con su peso; por dentro, cada posición de su valor.', '<code>zip(pesos, valores)</code> te da cada peso con su valor.', 'Lo que guardas en <code>salida[i]</code> es lo que ya había más algo.'],
        chuleta: ['zip', 'range', 'acumula'],
        luego: 'Eso es <i>self-attention</i>. Un transformer la repite muchas veces, una capa detrás de otra.',
      },
    ],
  },
  campo: {
    pasos: [
      'Abre Transformer Explainer: es un GPT-2 de verdad funcionando en tu navegador.',
      'Escribe una frase y recorre sus cabezas de atención.',
      'Encuentra una cabeza con una manía reconocible, como mirar siempre a la palabra anterior.',
    ],
    hecho: 'Tienes una captura de esa cabeza y una frase que explica qué hace.',
    enlaces: [{ t: 'Transformer Explainer', u: 'https://poloclub.github.io/transformer-explainer/' }, { t: '3Blue1Brown: redes neuronales, en vídeo', u: 'https://www.3blue1brown.com/topics/neural-networks' }],
  },
},
{
  id: 'muestreo', acto: 'cerebro', corto: 'Azar', min: 30,
  titulo: 'El dado trucado',
  objetivo: 'Controlar cuánto se arriesga un modelo al escribir.',
  juega: {
    texto: '«El café está…» Estas son las opciones del modelo para la siguiente palabra. Consigue los dos modos moviendo los mismos mandos.',
    metas: ['Modo contable: «caliente» por encima del 95 %, con top-p al 100 %', 'Modo poeta: ninguna pasa del 40 % y «en Marte» no puede salir'],
  },
  idea: [
    'El modelo no elige palabras: reparte notas. Después se tira un dado trucado. La <b>temperatura</b> reparte más o menos la suerte y <b>top-p</b> corta la cola de opciones absurdas.',
    'Por eso la misma pregunta puede dar respuestas distintas. En los modelos locales tienes estos mandos; algunas API comerciales recientes ya no dejan tocarlos.',
  ],
  busca: ['logits', 'temperature', 'top-p (nucleus sampling)'],
  programa: {
    texto: 'Programa los dos mandos y el dado. Tu <code>softmax</code> de la misión anterior ya está cargado.',
    usa: ['atencion'],
    puente: [
      ['La nota de cada palabra', 'notas = [1, 3, 2]'],
      ['La barra de cada palabra', 'probs = [0.09, 0.67, 0.24]'],
      ['Los dos mandos', 'temperatura y top_p'],
      ['El dado', 'azar, un número entre 0 y 1'],
    ],
    datos: py`
def de_mas_a_menos(probs):
    return sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
`,
    exporta: ['elegir'],
    pasos: [
      {
        id: 'templar', tipo: 'adivina', titulo: 'Qué hace la temperatura',
        pide: 'Antes de repartir, las notas se dividen entre la temperatura. <b>¿Qué lista imprime?</b> Escríbela con sus corchetes.',
        codigo: py`
notas = [4, 2]
temperatura = 2
print([n / temperatura for n in notas])`,
        pistas: ['Divide cada nota por separado. Una lista se escribe así: <code>[5, 7]</code>.'],
        chuleta: ['comp'],
        luego: 'Antes se llevaban 2 puntos y ahora solo 1. Con más temperatura, las notas se acercan y el resultado sorprende más.',
      },
      {
        id: 'repartir', tipo: 'escribe', titulo: 'El mando de la temperatura',
        pide: 'Divide las notas entre la temperatura y pásalas por <code>softmax</code>. Con <b>temperatura 0</b> no se puede dividir: ahí la nota más alta se lleva un 1 y las demás, un 0.',
        maquina: { nombre: 'repartir', entra: [['notas', '[1, 3, 2]'], ['temperatura', '1']], sale: ['[0.09, 0.6652, 0.2447]', 'suman 1'] },
        codigo: py`
def repartir(notas, temperatura):
    
`,
        prueba: 'repartir([1, 3, 2], 1)',
        tienes: ['softmax(notas)'],
        casos: [
          { que: 'Temperatura 1: tal cual', llama: 'repartir([1, 3, 2], 1)', sale: '[0.09, 0.6652, 0.2447]' },
          { que: 'Temperatura 100: casi por igual', llama: 'repartir([1, 3, 2], 100)', sale: '[0.33, 0.3367, 0.3333]' },
          { que: 'Temperatura 0: todo para la mejor', llama: 'repartir([1, 3, 2], 0)', sale: '[0, 1, 0]' },
        ],
        pistas: ['Empieza por el caso normal: una lista nueva con las notas divididas, y a <code>softmax</code>.', 'Para el 0: ¿cuál es la nota más alta? Recorre las notas y pon 1 en esa y 0 en las demás.'],
        chuleta: ['comp', 'minmax', 'if'],
        luego: 'Con temperatura 0, un modelo contesta casi siempre igual. Es lo que quieres para extraer datos.',
      },
      {
        id: 'cola', tipo: 'ordena', titulo: 'Cortar la cola',
        pide: 'Top-p se queda con las opciones más probables hasta que <b>suman al menos <code>top_p</code></b>. Las demás pasan a 0 y las que quedan se reajustan para volver a sumar 1. Ordena las piezas. <b>Sobra una.</b>',
        maquina: { nombre: 'quitar_cola', entra: [['probs', '[0.1, 0.6, 0.3]'], ['top_p', '0.8']], sale: ['[0, 0.6667, 0.3333]'], amano: '0,6 no llega a 0,8, así que entra otra: 0,6 + 0,3 = 0,9. La de 0,1 se queda fuera' },
        lineas: [
          '            total = total + probs[i]',
          '    return nuevas',
          '    for i in de_mas_a_menos(probs):',
          'def quitar_cola(probs, top_p):',
          '            nuevas[i] = probs[i]',
          '    return [p / total for p in nuevas]',
          '    total = 0',
          '        if total < top_p:',
          '    nuevas = [0] * len(probs)',
        ],
        tienes: ['de_mas_a_menos(probs)'],
        casos: [
          { que: 'Fuera la peor', llama: 'quitar_cola([0.1, 0.6, 0.3], 0.8)', sale: '[0, 0.6667, 0.3333]' },
          { que: 'Solo la mejor', llama: 'quitar_cola([0.1, 0.6, 0.3], 0.5)', sale: '[0, 1, 0]' },
          { que: 'Con 1 entran todas', llama: 'quitar_cola([0.2, 0.5, 0.3], 1)', sale: '[0.2, 0.5, 0.3]' },
        ],
        pistas: ['<code>de_mas_a_menos</code> ya está hecha: da las posiciones, empezando por la más probable.', 'Antes del bucle, una lista llena de ceros y un total a cero.', 'Hay dos <code>return</code>. ¿Cuál de los dos deja la lista sumando 1?'],
        chuleta: ['for', 'if', 'comp'],
        luego: '«En Marte» ya no puede salir, por muy mala suerte que tengas.',
      },
      {
        id: 'tirar', tipo: 'rellena', titulo: 'Tirar el dado',
        pide: 'Ve sumando probabilidades. La primera opción cuya suma <b>supera</b> el azar es la que sale. Rellena los dos huecos.',
        maquina: { nombre: 'tirar', entra: [['probs', '[0.2, 0.5, 0.3]'], ['azar', '0.6', 'el dado']], sale: ['1', 'la posición que sale'], amano: 'la primera llega a 0,2 y no supera 0,6. Con la segunda ya son 0,7: sale la 1' },
        codigo: py`
def tirar(probs, azar):
    suma = 0
    for i in range(len(probs)):
        suma = suma + probs[i]
        if ___:
            return ___
    # Por si los decimales se quedan cortos.
    return len(probs) - 1
`,
        prueba: 'tirar([0.2, 0.5, 0.3], 0.6)',
        casos: [
          { que: 'Azar 0,6', llama: 'tirar([0.2, 0.5, 0.3], 0.6)', sale: '1' },
          { que: 'Azar 0,1', llama: 'tirar([0.2, 0.5, 0.3], 0.1)', sale: '0' },
          { que: 'Azar 0,95', llama: 'tirar([0.2, 0.5, 0.3], 0.95)', sale: '2' },
          { que: 'Una opción a 0 no puede salir nunca', llama: 'tirar([0, 1, 0], 0)', sale: '1' },
        ],
        pistas: ['La pregunta compara las dos cosas que cambian: lo que llevas sumado y el número del dado.', 'Se devuelve la posición, no la probabilidad.', 'Si falla la última fila, piensa en la diferencia entre «supera» e «iguala».'],
        chuleta: ['range', 'acumula'],
        luego: 'Un dado trucado con las probabilidades que tú le digas.',
      },
      {
        id: 'elegir', tipo: 'escribe', titulo: 'La siguiente palabra',
        pide: 'Encadena tus tres funciones: <b>reparte</b>, <b>corta la cola</b> y <b>tira el dado</b>. Lo que devuelve cada una es lo que necesita la siguiente.',
        maquina: { nombre: 'elegir', entra: [['notas', '[1, 3, 2]'], ['temperatura', '1'], ['top_p', '0.9'], ['azar', '0.5']], sale: ['1', 'la palabra elegida'] },
        codigo: py`
def elegir(notas, temperatura, top_p, azar):
    
`,
        prueba: 'elegir([1, 3, 2], 1, 0.9, 0.5)',
        tienes: ['repartir(notas, temperatura)', 'quitar_cola(probs, top_p)', 'tirar(probs, azar)'],
        casos: [
          { que: 'Lo normal es que salga la mejor', llama: 'elegir([1, 3, 2], 1, 0.9, 0.5)', sale: '1' },
          { que: 'Con mala suerte sale otra', llama: 'elegir([1, 3, 2], 1, 1, 0.05)', sale: '0' },
          { que: 'Top-p deja fuera a la peor', llama: 'elegir([1, 3, 2], 1, 0.9, 0.05)', sale: '1' },
          { que: 'Con temperatura 0 no hay sorpresas', llama: 'elegir([1, 3, 2], 0, 1, 0.99)', sale: '1' },
        ],
        pistas: ['Son tres líneas. La primera guarda en una variable lo que devuelve <code>repartir</code>.', 'No olvides devolver lo que da la última.'],
        chuleta: ['def'],
        luego: 'Un modelo de lenguaje es esto en bucle: da notas, elige una ficha, la añade al texto y vuelve a empezar.',
      },
    ],
    remate: { titulo: 'Doscientas tazas de café', texto: 'Las palabras del juego, tiradas 200 veces con tu dado.', codigo: '(lambda r: [sum(1 for x in r if x == i) for i in range(7)])([elegir([3.2, 2.1, 1.9, 1.2, 0.4, -0.8, -2], ENTRADA["temperatura"], ENTRADA["top_p"], __import__("random").random()) for _ in range(200)])', entrada: true },
  },
  campo: {
    pasos: [
      'Descarga un modelo pequeño en tu Ollama, el de la misión de los embeddings.',
      'En <code>azar.py</code>, lanza la misma pregunta 10 veces con <code>ollama.chat(…, options={"temperature": 0})</code> y otras 10 con 1.5.',
      'Cuenta cuántas respuestas distintas salen en cada caso.',
    ],
    cmd: 'docker exec ollama ollama pull qwen3:4b\nuv run --with ollama azar.py',
    hecho: 'Tienes una tabla con dos filas: temperatura y respuestas distintas de 10.',
    enlaces: [{ t: 'Ollama: API de chat', u: 'https://docs.ollama.com/api/chat' }],
  },
},
{
  id: 'prompt', acto: 'cerebro', corto: 'Prompt', min: 25,
  titulo: 'Órdenes que no se malinterpretan',
  objetivo: 'Sacar datos limpios de mensajes caóticos.',
  juega: {
    texto: 'Escribe la instrucción para que un modelo real convierta estos tres mensajes en datos. Cópiala, pégala en la IA que uses y trae aquí su respuesta. La respuesta debe ser <b>solo</b> un array JSON con tres objetos, en orden: <code>producto</code> (en singular y minúsculas), <code>cantidad</code> (número) y <code>urgente</code> (true o false).',
    metas: ['Los 3 mensajes pasan la validación'],
  },
  idea: [
    'Un buen prompt dice la tarea, el formato exacto y qué hacer en los casos raros. Un ejemplo bien elegido suele valer más que tres párrafos.',
    'Aun así, trata la respuesta como datos sin confianza: tu programa debe comprobarla antes de usarla.',
  ],
  busca: ['few-shot prompting', 'structured outputs', 'JSON Schema'],
  programa: {
    texto: 'Le pides JSON a un modelo y te contesta «¡Claro! Aquí tienes:» con el JSON en medio. Vas a rescatarlo.',
    puente: [
      ['Lo que contesta el modelo', 'un texto: \'Claro: {"a": 1}\''],
      ['Lo que necesita tu programa', 'un diccionario: {"a": 1}'],
      ['No hay nada que rescatar', 'None'],
    ],
    exporta: ['extraer_json'],
    pasos: [
      {
        id: 'leer1', tipo: 'adivina', titulo: 'De texto a datos',
        pide: 'JSON es solo un texto hasta que alguien lo convierte. <b>¿Qué imprime?</b>',
        codigo: py`
import json

texto = '{"producto": "casco", "cantidad": 3}'
datos = json.loads(texto)
print(datos["cantidad"] + 1)`,
        pistas: ['<code>json.loads</code> convierte el texto en un diccionario. Ahí, la cantidad ya es un número.'],
        chuleta: ['json', 'dic'],
        luego: 'Antes era texto y no se podía sumar. Ahora son datos.',
      },
      {
        id: 'leer', tipo: 'arregla', titulo: 'Que no explote',
        pide: 'Esta función va bien con un JSON correcto. Con cualquier otra cosa salta un error y tu programa se cae. Haz que entonces devuelva <code>None</code>.',
        maquina: { nombre: 'leer', entra: [['texto', '"no lo sé"', 'esto no es JSON']], sale: ['None', 'sin errores'] },
        codigo: py`
import json

def leer(texto):
    return json.loads(texto)
`,
        prueba: 'leer("no lo sé")',
        casos: [
          { que: 'Un JSON correcto', llama: 'leer(\'{"a": 1}\')', sale: '{"a": 1}' },
          { que: 'Charla', llama: 'leer("no lo sé")', sale: 'None' },
          { que: 'Un JSON a medias', llama: 'leer(\'{"a":\')', sale: 'None' },
          { que: 'Nada', llama: 'leer("")', sale: 'None' },
        ],
        pistas: ['En Python, «inténtalo y, si falla, haz esto otro» se escribe con <code>try</code> y <code>except</code>.', 'Lo que puede fallar va dentro del <code>try</code>. ¿Qué devuelves en el <code>except</code>?'],
        chuleta: ['try'],
        luego: 'Ahora tienes un detector perfecto de JSON: o te lo da leído, o te da <code>None</code>.',
      },
      {
        id: 'extraer', tipo: 'escribe', titulo: 'Rescatarlo del medio',
        pide: 'Devuelve el <b>primer objeto JSON</b> que haya dentro del texto. El bucle ya encuentra cada llave <code>{</code>, que es donde puede empezar. Te falta averiguar <b>dónde acaba</b>.',
        maquina: { nombre: 'extraer_json', entra: [['texto', '\'Claro: {"a": 1} ¡Suerte!\'']], sale: ['{"a": 1}', 'solo los datos'] },
        codigo: py`
def extraer_json(texto):
    for inicio in range(len(texto)):
        if texto[inicio] == "{":
            # Puede empezar aquí. Prueba cada final posible con leer.
            pass
    return None
`,
        prueba: 'extraer_json(\'Claro: {"a": 1} ¡Suerte!\')',
        tienes: ['leer(texto)'],
        casos: [
          { que: 'Con charla alrededor', llama: 'extraer_json(\'Claro: {"a": 1} ¡Suerte!\')', sale: '{"a": 1}' },
          { que: 'Un objeto dentro de otro', llama: 'extraer_json(\'Va: {"a": {"b": 2}} fin\')', sale: '{"a": {"b": 2}}' },
          { que: 'Llaves dentro de un texto', llama: 'extraer_json(\'{"t": "una } suelta"} y ya\')', sale: '{"t": "una } suelta"}' },
          { que: 'Las primeras llaves no eran JSON', llama: 'extraer_json(\'usa {llaves} así: {"ok": true}\')', sale: '{"ok": True}' },
          { que: 'Un objeto vacío también cuenta', llama: 'extraer_json("vale: {} y ya")', sale: '{}', mal: 'Un diccionario vacío cuenta como «falso» en un if. Pregunta con: is not None' },
          { que: 'Si no hay nada, None', llama: 'extraer_json("no lo sé")', sale: 'None' },
        ],
        pistas: ['Un trozo de texto se saca con <code>texto[inicio:fin]</code>. ¿Qué valores puede tomar <code>fin</code>?', 'Hace falta otro bucle dentro: prueba cada <code>fin</code> y pregunta a <code>leer</code> si ese trozo vale.', 'En cuanto <code>leer</code> no te dé <code>None</code>, ya lo tienes: devuélvelo.'],
        chuleta: ['corta', 'range', 'none'],
        luego: 'A lo bruto, pero no falla. Un modelo puede enrollarse lo que quiera: tu programa se queda con los datos.',
      },
    ],
    remate: { tipo: 'texto', titulo: 'Pruébalo con una IA de verdad', texto: 'Pídele datos en JSON a cualquier modelo, pega aquí su respuesta entera y mira qué rescata tu código.', codigo: 'extraer_json(ENTRADA)', entrada: '¡Claro! Aquí tienes el pedido que me has pedido:\n\n{"producto": "casco", "cantidad": 3, "urgente": true}\n\n¿Necesitas algo más?', etiqueta: 'La respuesta del modelo', nada: 'Ahí no hay ningún JSON.' },
  },
  campo: {
    pasos: [
      'Haz el mismo extractor con tu modelo local y el parámetro <code>format</code> de <code>ollama.chat</code>, que lo obliga a cumplir un esquema.',
      'Prepara 10 mensajes reales y escribe a mano el JSON correcto de cada uno.',
      'Mide cuántos acierta con <code>format</code> y cuántos sin él, usando tu <code>extraer_json</code>.',
    ],
    cmd: 'uv run --with ollama extractor.py',
    hecho: 'Tienes un script que imprime «8 de 10», o lo que salga, y sabes cuáles fallan.',
    enlaces: [{ t: 'Ollama: structured outputs', u: 'https://docs.ollama.com/capabilities/structured-outputs' }],
  },
},
);
