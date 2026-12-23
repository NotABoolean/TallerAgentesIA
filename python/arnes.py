"""El corrector del taller.

Ejecuta el código de quien aprende, lo compara con lo esperado y explica
los errores de Python con palabras normales. No contiene soluciones.
"""
import ast
import builtins
import copy
import difflib
import io
import json
import keyword
import math
import re
import sys
import time
import tokenize

SUYO = 'tu_codigo.py'
VIGILADO = {SUYO, 'antes.py', 'pieza.py'}
LIMITE = 3.0           # segundos que puede tardar una ejecución
MAX_SALIDA = 6000      # letras que se enseñan de lo que imprime


class SeAcabo(BaseException):
    """El código lleva demasiado tiempo dando vueltas."""


class Aviso(Exception):
    """Un error nuestro, ya explicado con palabras normales."""


TODO = (Exception, SeAcabo, SystemExit, KeyboardInterrupt)


def _sin_teclado(*_):
    raise Aviso('Aquí no hay teclado. En vez de input(), guarda el valor en una variable.')


builtins.input = _sin_teclado


# ───────────── vigilante de bucles infinitos ─────────────

_vigia = sys.monitoring
_reloj = {'fin': None, 'saltos': 0}


def _mira_la_hora(codigo, *_):
    if codigo.co_filename not in VIGILADO:
        return _vigia.DISABLE
    _reloj['saltos'] += 1
    if not _reloj['saltos'] & 63 and _reloj['fin'] and time.perf_counter() > _reloj['fin']:
        raise SeAcabo


_vigia.use_tool_id(3, 'taller')
_vigia.register_callback(3, _vigia.events.JUMP, _mira_la_hora)
_vigia.register_callback(3, _vigia.events.PY_START, _mira_la_hora)


class _Cronometro:
    def __init__(self, segundos=LIMITE):
        self.segundos = segundos

    def __enter__(self):
        _reloj['fin'] = time.perf_counter() + self.segundos
        _vigia.set_events(3, _vigia.events.JUMP | _vigia.events.PY_START)

    def __exit__(self, *_):
        _vigia.set_events(3, 0)
        _reloj['fin'] = None


# ───────────── lo que imprime ─────────────

class _Pantalla(io.TextIOBase):
    def __init__(self):
        self.trozos, self.largo = [], 0

    def writable(self):
        return True

    def write(self, texto):
        if self.largo < MAX_SALIDA:
            self.trozos.append(texto[:MAX_SALIDA - self.largo])
            if self.largo + len(texto) >= MAX_SALIDA:
                self.trozos.append('\n… (hay más, pero lo corto aquí)')
        self.largo += len(texto)
        return len(texto)

    def texto(self):
        return ''.join(self.trozos)


class _Captura:
    """Con `with`, todo lo que imprima va a parar a una pantalla propia."""

    def __enter__(self):
        self.antes, self.pantalla = sys.stdout, _Pantalla()
        sys.stdout = self.pantalla
        return self.pantalla

    def __exit__(self, *_):
        sys.stdout = self.antes


# ───────────── enseñar y comparar valores ─────────────

def _redondea(v, hondo=0):
    if isinstance(v, bool) or v is None:
        return v
    if isinstance(v, float):
        return v if not math.isfinite(v) else round(v, 4) + 0.0
    if hondo < 6:
        if type(v) is list:
            return [_redondea(x, hondo + 1) for x in v]
        if type(v) is tuple:
            return tuple(_redondea(x, hondo + 1) for x in v)
        if type(v) is dict:
            return {k: _redondea(x, hondo + 1) for k, x in v.items()}
    return v


def ver(v, largo=170):
    if callable(v) and not isinstance(v, type):
        return 'una función'
    try:
        t = repr(_redondea(v))
    except Exception:
        t = f'un {type(v).__name__}'
    t = re.sub(r'<(?:__main__\.)?(\w+) object at 0x[0-9a-f]+>', r'un objeto \1', t)
    return t if len(t) <= largo else t[:largo - 1] + '…'


def igual(a, b, margen=5e-4):
    """Compara sin ponerse tiquismiquis: decimales con margen, listas y tuplas valen lo mismo."""
    numero = (int, float)
    if isinstance(a, numero) and isinstance(b, numero):
        if a == b or (a != a and b != b):
            return True
        return math.isfinite(a) and math.isfinite(b) and abs(a - b) <= max(margen, 1e-9 * abs(b))
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(igual(x, y, margen) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(igual(a[k], b[k], margen) for k in b)
    return type(a) is type(b) and a == b


TIPOS = {
    'int': 'un número', 'float': 'un número', 'str': 'un texto', 'list': 'una lista', 'dict': 'un diccionario',
    'tuple': 'una tupla', 'NoneType': 'None (nada)', 'bool': 'un True/False', 'function': 'una función', 'set': 'un conjunto',
    'builtin_function_or_method': 'una función', 'method': 'una función', 'range': 'un range', 'type': 'una clase',
    'zip': 'un zip', 'enumerate': 'un enumerate', 'generator': 'un generador', 'map': 'un map', 'filter': 'un filter',
    'dict_items': 'las parejas de un diccionario', 'dict_keys': 'las claves de un diccionario', 'dict_values': 'los valores de un diccionario',
    'reversed': 'un reversed', 'list_reverseiterator': 'un reversed',
}


def _tipo(nombre):
    return TIPOS.get(nombre, f'un {nombre}')


def _nota(sale, espera, impreso):
    """Una pista sobre la clase de despiste, nunca sobre la solución."""
    if sale is None and espera is not None:
        if impreso.strip():
            return 'Lo has impreso, pero no lo has devuelto. Para que otro código pueda usarlo hace falta return.'
        return 'None es «nada». ¿Falta un return, o hay algún camino que no llega a él?'
    if isinstance(espera, (int, float)) and isinstance(sale, str):
        return 'Es un texto, no un número. Mira las comillas.'
    if isinstance(espera, (list, tuple, dict, str)) and not isinstance(sale, type(espera)) and not (isinstance(espera, (list, tuple)) and isinstance(sale, (list, tuple))):
        return f'Se espera {_tipo(type(espera).__name__)} y has devuelto {_tipo(type(sale).__name__)}.'
    if isinstance(espera, (list, tuple)) and isinstance(sale, (list, tuple)) and len(sale) != len(espera):
        return f'Tiene {len(sale)} {"elemento" if len(sale) == 1 else "elementos"} y se {"espera" if len(espera) == 1 else "esperan"} {len(espera)}.'
    if isinstance(espera, dict) and isinstance(sale, dict):
        faltan = [k for k in espera if k not in sale]
        sobran = [k for k in sale if k not in espera]
        if faltan:
            return f'Falta la clave {ver(faltan[0])}.'
        if sobran:
            return f'Sobra la clave {ver(sobran[0])}.'
    return ''


# ───────────── explicar errores ─────────────

# Lo que se escribe de otra forma viniendo de Java o JavaScript.
OTRO_IDIOMA = {
    'null': 'En Python, «nada» se escribe None.', 'undefined': 'En Python, «nada» se escribe None.',
    'true': 'En Python se escribe True, con mayúscula.', 'false': 'En Python se escribe False, con mayúscula.',
    'this': 'En Python, this se llama self y hay que ponerlo como primer dato del método.',
    'Math': 'En Python: import math arriba del todo, y después math.sqrt(9).',
    'System': 'En Python, para escribir en pantalla basta con print(cosa).', 'console': 'En Python, para escribir en pantalla basta con print(cosa).',
    'String': 'En Python no se escribe el tipo. Para convertir en texto: str(cosa).', 'Integer': 'En Python, para convertir en entero: int(texto).',
    'JSON': 'En Python: import json arriba del todo, y después json.loads(texto).',
}
MODULOS = {'math', 'json', 're', 'random', 'time', 'collections', 'datetime', 'itertools', 'statistics', 'string', 'unicodedata'}
METODOS = {
    'length': 'El tamaño se pide así: len(cosa).', 'size': 'El tamaño se pide así: len(cosa).',
    'push': 'En Python, añadir al final de una lista es .append(cosa).', 'add': 'En Python, añadir al final de una lista es .append(cosa).',
    'charAt': 'En Python, una letra se pide por su posición: texto[0].', 'equals': 'En Python los textos se comparan con ==.',
    'contains': 'En Python se pregunta con in: if cosa in lista.', 'includes': 'En Python se pregunta con in: if cosa in lista.',
    'containsKey': 'En Python se pregunta con in: if clave in diccionario.', 'has': 'En Python se pregunta con in: if clave in diccionario.',
    'toLowerCase': 'En Python es .lower().', 'toUpperCase': 'En Python es .upper().', 'trim': 'En Python es .strip().',
    'substring': 'En Python se corta con corchetes: texto[2:5].', 'indexOf': 'En Python es .index(cosa) o, en textos, .find(cosa).',
    'forEach': 'En Python se recorre con for cosa in lista:', 'map': 'En Python: [algo(x) for x in lista].', 'filter': 'En Python: [x for x in lista if algo(x)].',
    'put': 'En Python, guardar en un diccionario es dic[clave] = valor.', 'set': 'En Python, guardar en un diccionario es dic[clave] = valor.',
}


def _linea(codigo, n):
    lineas = codigo.split('\n')
    return lineas[n - 1] if n and 0 < n <= len(lineas) else ''


def _sin_textos(linea):
    """La línea sin lo que va entre comillas ni comentarios, para no confundir."""
    return re.sub(r'#.*', '', re.sub(r'"[^"]*"|\'[^\']*\'', '""', linea))


def _explica_sintaxis(e, codigo):
    m, n = e.msg or '', e.lineno or 0
    cruda = _linea(codigo, n)
    l = _sin_textos(cruda)
    s = l.strip()

    # Costumbres de Java o JavaScript
    if '&&' in l:
        return n, 'En Python, && se escribe and.'
    if '||' in l:
        return n, 'En Python, || se escribe or.'
    if re.match(r'for\s*\(', s) and ';' in s:
        return n, 'El for de Python recorre cosas. Para contar de 0 a 4: for i in range(5):'
    if re.search(r'\+\+|--\s*(;|$|\))', l):
        return n, 'En Python no existe i++. Se escribe i = i + 1, o i += 1.'
    if re.match(r'(\}\s*)?else\s+if\b', s):
        return n, 'En Python, else if se escribe elif.'
    if '===' in l or '!==' in l:
        return n, 'En Python se compara con == y con !=.'
    if re.search(r'!(?!=)', l):
        return n, 'En Python, la negación se escribe not: if not listo:'
    if re.match(r'(function|void|public|private|static)\b', s):
        return n, 'En Python, una función empieza por def: def saludar(nombre):'
    if re.match(r'(var|let|const|int|double|float|boolean|String|auto)\s+\w+\s*(=|;|$)', s):
        return n, 'En Python no se declara el tipo. Basta con: x = 3'
    if re.match(r'(try|do|else|finally)\s*\{', s) or (s.endswith('{') and re.match(r'(if|for|while|def|class)\b', s)):
        return n, 'En Python no hay llaves. La línea acaba en : y lo de dentro va 4 espacios a la derecha.'
    if s in ('}', '};', '})'):
        return n, 'Sobra esta llave. En Python, los bloques se marcan con los espacios del principio.'
    if s.startswith('//') or s.startswith('/*'):
        return n, 'En Python, los comentarios empiezan por #.'
    if re.match(r'(catch|throw|switch)\b', s):
        return n, {'catch': 'En Python, catch se escribe except.', 'throw': 'En Python, throw se escribe raise.', 'switch': 'En Python, usa if y elif.'}[re.match(r'\w+', s)[0]]
    if re.search(r'\bnew\s+\w+\s*\(', l):
        return n, 'En Python no hace falta new: basta con Cosa().'

    # Frases a medias
    if re.match(r'for\b', s) and not re.search(r'\bin\s+\S', s.rstrip(':').rstrip() + ' '):
        return n, 'A este for le falta decir qué recorre. Por ejemplo: for cosa in lista:'
    if re.match(r'(if|while|elif)\s*:?$', s):
        return n, f'A este {s.rstrip(":").strip()} le falta la pregunta. Por ejemplo: {s.rstrip(":").strip()} x > 0:'
    if re.match(r'def\b', s) and '(' not in s:
        return n, 'Una función lleva paréntesis y dos puntos: def saludar(nombre):'
    if re.search(r'[=+\-*/]\s*$', s) and not s.endswith(('++', '--')) and not re.search(r'[(\[{][^)\]}]*$', s):
        return n, 'Esta línea se ha quedado a medias: falta algo al final.'

    primera = (re.match(r'[a-z]+', s) or [''])[0]
    if primera and not keyword.iskeyword(primera) and not re.match(r'\w+\s*[=(.\[]', s):
        c = difflib.get_close_matches(primera, keyword.kwlist, 1, 0.75)
        if c:
            return n, f'No conozco {primera}. ¿Querías escribir {c[0]}?'
    if m.startswith("expected ':'"):
        return n, 'Faltan los dos puntos : al final de esta línea.'
    if 'expected an indented block' in m:
        r = re.search(r"after (?:'(\w+)'|(\w+))[^\d]*(\d+)", m)
        que, donde = ((r[1] or r[2]), int(r[3])) if r else ('bloque', n - 1)
        nombre = {'function': 'esa función', 'class': 'esa clase'}.get(que, f'ese {que}')
        return donde, f'Falta lo que va dentro de {nombre}. Se escribe debajo, con 4 espacios al principio.'
    if 'unexpected indent' in m:
        return n, 'Esta línea empieza demasiado a la derecha. Ponla a la altura de sus compañeras.'
    if 'unindent does not match' in m:
        return n, 'Los espacios del principio no cuadran con ninguna línea de arriba. Usa siempre 4 por nivel.'
    if 'inconsistent use of tabs' in m:
        return n, 'Aquí se mezclan tabuladores y espacios. Borra el principio de la línea y pon 4 espacios.'
    if 'was never closed' in m:
        return n, f'Has abierto {m[1]} y no lo has cerrado.'
    if m.startswith('unmatched'):
        return n, f'Sobra {m.split()[1].strip(chr(39))}: no hay ninguno abierto.'
    if 'does not match opening' in m:
        r = re.findall(r"'(.)'", m)
        return n, f'Abres con {r[1]} y cierras con {r[0]}.' if len(r) > 1 else 'Un paréntesis se abre de una forma y se cierra de otra.'
    if 'unterminated' in m:
        return n, 'Falta cerrar las comillas de un texto.'
    if "instead of '='" in m or "':=' instead" in m:
        return n, 'Para comparar se usan dos iguales, ==. Uno solo sirve para guardar un valor.'
    if 'Perhaps you forgot a comma' in m:
        return n, 'Puede que falte una coma entre dos cosas.'
    if "expected 'except'" in m:
        return n, 'Todo try necesita debajo su except.'
    if "'return' outside" in m:
        return n, 'Este return está fuera de la función. Necesita 4 espacios al principio.'
    if "outside loop" in m or 'not properly in loop' in m:
        return n, 'break y continue solo valen dentro de un for o de un while.'
    if s.startswith(('else', 'elif')):
        return n, 'Este else no encaja con ningún if. Mira que estén a la misma altura.'
    if re.match(r'(if|for|while|def|class|elif|else|try|except|with)\b', s) and not s.endswith(':'):
        return n, 'Faltan los dos puntos : al final de esta línea.'
    return n, 'Python no entiende esta línea. Mira que no falten paréntesis, comas, comillas o dos puntos.'


def _parecido(nombre, hay):
    c = difflib.get_close_matches(nombre, [h for h in hay if not h.startswith('__')], 1, 0.72)
    return c[0] if c else None


def _explica_nombre(e, hay):
    nombre = getattr(e, 'name', None) or (re.search(r"'(.+?)'", str(e)) or ['', '?'])[1]
    if isinstance(e, UnboundLocalError) and callable(dict(hay).get(nombre)):
        return f'Has llamado {nombre} a una variable, y así tapas a la función {nombre}. Ponle otro nombre a la variable.'
    if isinstance(e, UnboundLocalError):
        return f'Usas {nombre} antes de darle un valor dentro de la función. Dale uno al principio.'
    if set(nombre) == {'_'}:
        return 'Queda un hueco ___ sin rellenar.'
    if nombre in OTRO_IDIOMA:
        return OTRO_IDIOMA[nombre]
    if nombre in MODULOS:
        return f'Falta una línea arriba del todo: import {nombre}'
    if nombre in ('sqrt', 'log', 'exp', 'ceil', 'floor'):
        return f'Falta una línea arriba del todo: from math import {nombre}'
    c = _parecido(nombre, hay)
    if c:
        return f'No existe nada que se llame {nombre}. ¿Querías decir {c}?'
    return f'No existe nada que se llame {nombre}. ¿Está bien escrito? Si es un texto, va entre comillas.'


def _explica_tipo(m):
    r = re.search(r"(\w+)\(\) missing (\d+) required positional arguments?: (.+)", m)
    if r:
        datos = r[3].replace(' and ', ' y ').replace("'", '')
        return f'A {r[1]} le {"falta un dato" if r[2] == "1" else "faltan datos"}: {datos}.'
    r = re.search(r'(\w+)\(\) takes (?:from \d+ to )?(\d+) positional arguments? but (\d+) (?:was|were) given', m)
    if r:
        return f'A {r[1]} le llegan {r[3]} datos y solo admite {r[2]}. Compara la llamada con la línea del def.'
    r = re.search(r'\.(\w+)\(\) takes exactly one argument \((\d+) given\)', m)
    if r:
        return f'A .{r[1]} le llegan {r[2]} datos y solo admite 1. Si querías meter una pareja, dale sus propios paréntesis: .{r[1]}((a, b)).'
    r = re.search(r"(\w+)\(\) got an unexpected keyword argument '(\w+)'", m)
    if r:
        return f'{r[1]} no tiene ningún dato que se llame {r[2]}. Mira los nombres en la línea del def.'
    r = re.search(r"unsupported operand type\(s\) for (.+?): '(\w+)' and '(\w+)'", m)
    if r:
        que = {'+': 'sumar', '+=': 'sumar', '-': 'restar', '-=': 'restar', '*': 'multiplicar', '*=': 'multiplicar', '/': 'dividir', '/=': 'dividir'}.get(r[1], 'operar con')
        t = f'Intentas {que} {_tipo(r[2])} y {_tipo(r[3])}, y no se puede.'
        return t + ' Alguna función no ha devuelto nada: busca un return que falte.' if 'NoneType' in (r[2], r[3]) else t
    r = re.search(r'can only concatenate (\w+) \(not "(\w+)"\) to \w+', m)
    if r:
        return 'No se puede pegar un texto con otra cosa. Conviértela antes: str(numero).' if r[1] == 'str' else f'A {_tipo(r[1])} solo se le puede sumar otra del mismo tipo. Para añadir una cosa suelta: .append(cosa).'
    r = re.search(r"'(\w+)' object is not (\w+)", m)
    if r:
        t = _tipo(r[1])
        if r[2] == 'iterable':
            return f'Intentas recorrer {t}. ' + ('Para repetir n veces: for i in range(n):' if r[1] == 'int' else 'Ahí se espera una lista o un texto.')
        if r[2] == 'subscriptable':
            return f'Pides una posición con [ ] a {t}, y no tiene posiciones.' + (' O falta un return, o un .get no ha encontrado lo que buscaba.' if r[1] == 'NoneType' else '')
        if r[2] == 'callable':
            return f'Has puesto ( ) detrás de {t}. Para pedir una posición o una clave se usan [ ]. Para multiplicar, *.'
    r = re.search(r"'(\w+)' object does not support item assignment", m)
    if r:
        return f'No se puede cambiar una parte de {_tipo(r[1])}. Hay que crear otro nuevo con el cambio.'
    r = re.search(r"cannot unpack non-iterable (\w+) object", m)
    if r:
        return f'Intentas repartir {_tipo(r[1])} entre varias variables, y solo hay una cosa.'
    if 'indices must be integers' in m:
        if 'float' in m:
            return 'Las posiciones son números enteros, y esa cuenta da decimales. El resto de una división se pide con %, y la división entera, con //.'
        return 'Las posiciones de una lista o de un texto son números enteros. Si querías una clave, eso es de los diccionarios.'
    r = re.search(r"not supported between instances of '(\w+)' and '(\w+)'", m)
    if r:
        return f'Comparas {_tipo(r[1])} con {_tipo(r[2])}, y Python no sabe cuál es mayor.'
    r = re.search(r"unhashable type: '(\w+)'", m)
    if r and r[1] == 'dict':
        return 'Usas un diccionario entero como clave. ¿No querías solo uno de sus datos, como cosa["id"]?'
    if r:
        return f'{_tipo(r[1]).capitalize()} no puede ser la clave de un diccionario. Conviértela en tupla: tuple(lista).'
    if 'isinstance() arg 2 must be a type' in m:
        return 'Los tipos van sin comillas: isinstance(valor, int).'
    if 'bad operand type for unary -' in m:
        return 'Has puesto un signo menos delante de algo que no es un número.'
    r = re.search(r"can't multiply sequence by non-int of type '(\w+)'", m)
    if r:
        return 'Una lista no se multiplica de golpe. Ve número a número, con un for.'
    if 'argument after ** must be a mapping' in m:
        return 'Detrás de ** tiene que ir un diccionario.'
    return None


def _explica(e, hay=()):
    m = str(e)
    if isinstance(e, NameError):
        return _explica_nombre(e, hay)
    if isinstance(e, TypeError):
        t = _explica_tipo(m)
        if t:
            return t
    if isinstance(e, IndexError):
        return 'Pides una posición que no existe. Una lista de 3 tiene las posiciones 0, 1 y 2.'
    if isinstance(e, KeyError):
        return f'El diccionario no tiene la clave {m}.'
    if isinstance(e, ZeroDivisionError):
        return 'Has dividido entre 0.'
    if isinstance(e, OverflowError):
        return 'El número se ha hecho tan grande que Python no puede con él.'
    if isinstance(e, RecursionError):
        return 'La función se llama a sí misma sin parar nunca.'
    if isinstance(e, MemoryError):
        return 'Te has quedado sin memoria. ¿Hay una lista que no deja de crecer?'
    if isinstance(e, AttributeError):
        r = re.search(r"'(\w+)' object has no attribute '(\w+)'", m)
        if r:
            if r[2] in METODOS:
                return METODOS[r[2]]
            if r[1] == 'NoneType':
                return f'Pides .{r[2]} a None (nada). Alguna función no ha devuelto nada: busca un return que falte.'
            if r[1] == 'dict':
                return f"Un diccionario se lee con corchetes: cosa['{r[2]}']."
            c = _parecido(r[2], dir(getattr(e, 'obj', None)))
            return f'{_tipo(r[1]).capitalize()} no tiene .{r[2]}.' + (f' ¿Querías decir .{c}?' if c else '')
        r = re.search(r"module '(\w+)' has no attribute '(\w+)'", m)
        if r:
            return f'El módulo {r[1]} no tiene {r[2]}.'
    if isinstance(e, json.JSONDecodeError):
        return 'Ese texto no es JSON válido.'
    if isinstance(e, ValueError):
        r = re.search(r'too many values to unpack \(expected (\d+)', m)
        if r:
            return f'Repartes en {r[1]} variables algo que trae más cosas.'
        r = re.search(r'not enough values to unpack \(expected (\d+), got (\d+)', m)
        if r:
            return f'Repartes en {r[1]} variables algo que solo trae {r[2]}.'
        if 'math domain error' in m or 'expected a positive input' in m or 'expected a nonnegative input' in m:
            return 'Esa cuenta no existe: raíz de un negativo, o logaritmo de 0 o de un negativo.'
        if 'is not in list' in m or 'substring not found' in m:
            return 'Buscas algo que no está. Pregunta antes con if cosa in lista:'
        r = re.search(r"(?:could not convert string to float|invalid literal for int\(\) with base 10): (.+)", m)
        if r:
            return f'No se puede convertir en número: {r[1]}.'
        if 'min()' in m or 'max()' in m or 'empty' in m:
            return 'Pides el mayor o el menor de una lista vacía.'
    if isinstance(e, ModuleNotFoundError):
        return f'El módulo {e.name} no está en esta página. Aquí tienes los que trae Python, como math, json o re.'
    if isinstance(e, ImportError):
        return 'Ese nombre no está en el módulo del que lo importas. Mira cómo se escribe.'
    if isinstance(e, re.error):
        return f'La expresión regular está mal escrita: {m}.'
    if isinstance(e, AssertionError):
        return f'No se cumple lo que afirmas en el assert{": " + m if m else ""}.'
    return f'Ha saltado un error: {m}' if m else 'Python se ha detenido aquí.'


def _donde(e):
    """La última línea del código propio por la que pasó el error."""
    n, t = 0, e.__traceback__
    while t:
        if t.tb_frame.f_code.co_filename == SUYO:
            n = t.tb_lineno
        t = t.tb_next
    return n


def _su_bucle(codigo, n):
    """La línea del bucle más pequeño que contiene la línea n."""
    try:
        b = [x for x in ast.walk(ast.parse(codigo)) if isinstance(x, (ast.While, ast.For)) and x.lineno <= n <= x.end_lineno]
        return max(b, key=lambda x: x.lineno).lineno if b else 0
    except SyntaxError:
        return 0


def _error(e, codigo, hay=()):
    if isinstance(e, SeAcabo):
        n = _donde(e)
        b = _su_bucle(codigo, n)
        if b:
            return {'linea': b, 'que': f'Este bucle no termina: lo he parado a los {LIMITE:.0f} segundos. ¿Qué tiene que cambiar dentro para que acabe?', 'python': ''}
        return {'linea': n, 'que': f'Tu código no ha terminado en {LIMITE:.0f} segundos. ¿Hay algo que se repite sin parar?', 'python': ''}
    if isinstance(e, SystemExit):
        return {'linea': _donde(e), 'que': 'Tu código ha pedido salir con exit(). Quítalo para que siga.', 'python': ''}
    if isinstance(e, Aviso):
        return {'linea': _donde(e), 'que': str(e), 'python': ''}
    if isinstance(e, SyntaxError):
        n, que = _explica_sintaxis(e, codigo)
        return {'linea': n, 'que': que, 'python': f'{type(e).__name__}: {e.msg}'}
    m = str(e)
    if isinstance(e, NameError) and f"self.{getattr(e, 'name', None)}" in codigo:
        return {'linea': _donde(e), 'que': f'Dentro de una clase, los datos del objeto llevan self. delante: self.{e.name}', 'python': f'NameError: {m}'}
    return {'linea': _donde(e), 'que': _explica(e, hay), 'python': f'{type(e).__name__}: {m}' if m else type(e).__name__}


# ───────────── preparar el código ─────────────

DEFINE = (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Import, ast.ImportFrom)


def _limpio(codigo, arbol):
    """El código sin los print de prueba: solo lo que hará falta en otras misiones."""
    usados = {n.id for d in arbol.body if isinstance(d, DEFINE) for n in ast.walk(d) if isinstance(n, ast.Name)}
    quita = set()
    for n in arbol.body:
        if isinstance(n, DEFINE) or (isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant)):
            continue
        if isinstance(n, (ast.Assign, ast.AnnAssign)) and any(isinstance(x, ast.Name) and x.id in usados for t in (n.targets if isinstance(n, ast.Assign) else [n.target]) for x in ast.walk(t)):
            continue
        quita.update(range(n.lineno, n.end_lineno + 1))
    texto = '\n'.join(l for i, l in enumerate(codigo.split('\n'), 1) if i not in quita)
    return re.sub(r'\n{4,}', '\n\n\n', texto).strip() + '\n'


def _hueco(codigo):
    return next((i for i, l in enumerate(codigo.split('\n'), 1) if '___' in l.split('#')[0]), 0)


def _sin_repetir(codigos):
    """Junta varios trozos. Si algo se define dos veces, se queda la última versión, que es la mejorada."""
    imports, resto = {}, {}
    for c in codigos:
        arbol = ast.parse(c)
        c = _limpio(c, arbol)
        lineas, fin = c.split('\n'), 0
        for n in ast.parse(c).body:
            ini = min([n.lineno, *(d.lineno for d in getattr(n, 'decorator_list', []))])
            while ini - 1 > fin and lineas[ini - 2].startswith('#'):
                ini -= 1
            sitio = imports if isinstance(n, (ast.Import, ast.ImportFrom)) else resto
            nombre = getattr(n, 'name', None) or ast.unparse(n)
            sitio.pop(nombre, None)
            sitio[nombre] = '\n'.join(lineas[ini - 1:n.end_lineno])
            fin = n.end_lineno
    return imports, resto


def _renombra(texto, viejo, nuevo):
    """Cambia un nombre sin tocar textos, comentarios ni atributos."""
    lineas, sitios, previo = texto.split('\n'), [], ''
    for t in tokenize.generate_tokens(io.StringIO(texto).readline):
        if t.type == tokenize.NAME and t.string == viejo and previo != '.':
            sitios.append(t.start)
        previo = t.string
    for f, c in reversed(sitios):
        lineas[f - 1] = lineas[f - 1][:c] + nuevo + lineas[f - 1][c + len(viejo):]
    return '\n'.join(lineas)


def exportar(peticion):
    """Todo el código resuelto, en un solo fichero que funciona fuera de aquí."""
    pedido = json.loads(peticion)
    piezas, imports, partes = pedido['piezas'], {}, []
    for p in piezas:
        i, p['trozos'] = _sin_repetir(p['codigos'])
        imports.update(i)
    for p in piezas:
        otros = {n for q in piezas if q is not p for n in q['trozos']}
        for n in [n for n in p['trozos'] if n in otros and n not in p['exporta']]:
            p['trozos'] = {(f"{n}_{p['id']}" if k == n else k): _renombra(t, n, f"{n}_{p['id']}") for k, t in p['trozos'].items()}
        titulo = f"# ---------- {p['titulo']} ----------\n\n" if len(piezas) > 1 else ''
        partes.append(titulo + '\n\n\n'.join(p['trozos'].values()))
    if pedido.get('final'):
        partes.append(pedido['final'].strip())
    cabeza = [f'"""{pedido["titulo"]}"""', *(['', *sorted(imports.values())] if imports else []), '', '', '']
    texto = '\n'.join(cabeza) + '\n\n\n'.join(partes) + '\n'
    compile(texto, 'mi_agente.py', 'exec')
    return json.dumps(texto)


def _mundo(previo, piezas):
    """Un espacio nuevo con lo que ya estaba hecho: pasos anteriores y piezas de otras misiones."""
    ns, comunes = {'__name__': '__main__', '__builtins__': builtins}, {}
    with _Captura():
        for p in piezas:      # cada pieza ve lo que exportan las anteriores
            suyo = {'__name__': 'pieza', '__builtins__': builtins, **comunes}
            for c in p['codigos']:
                exec(compile(c, 'pieza.py', 'exec'), suyo)
            comunes.update({n: suyo[n] for n in p['exporta'] if n in suyo})
        ns.update(comunes)
        for c in previo:
            exec(compile(c, 'antes.py', 'exec'), ns)
    return ns


# ───────────── comprobar ─────────────

def _visibles(ns):
    return {k: v for k, v in ns.items() if not k.startswith('_')}


def _un_caso(c, ns, codigo, ayuda):
    espacio = dict(ns)
    with _Captura() as pantalla:
        try:
            exec(ayuda, espacio)
            if c.get('antes'):
                exec(compile(c['antes'], 'comprobacion.py', 'exec'), espacio)
            sale = eval(compile(c['llama'], 'comprobacion.py', 'eval'), espacio)
        except TODO as e:
            if c.get('error') and isinstance(e, Exception) and not isinstance(e, (NameError, SyntaxError)):
                return {'ok': True, 'sale': f'un error: {e}' if str(e) else 'un error'}, pantalla.texto()
            err = _error(e, codigo, _visibles(ns))
            if not err['linea'] and isinstance(e, NameError) and getattr(e, 'name', '') in c['llama'] + c.get('antes', ''):
                err['que'] = f'No encuentro {e.name}. ¿Le has cambiado el nombre?'
            elif not err['linea'] and 'NoneType' in str(e):
                err['que'] = 'Tu función ha devuelto None, o sea, nada. ¿Falta un return?'
            elif not err['linea'] and isinstance(e, KeyError):
                err['que'] = f'Tu función ha devuelto un diccionario sin la clave {e}.'
            elif not err['linea'] and isinstance(e, TypeError) and 'argument' in str(e):
                err['que'] += ' No hace falta cambiar la línea del def.'
            return {'ok': False, 'error': err}, pantalla.texto()
    impreso = pantalla.texto()
    if c.get('error'):
        return {'ok': False, 'sale': ver(sale), 'nota': 'Aquí tenía que saltar un error, y no ha saltado.'}, impreso
    if 'sale' not in c:
        return ({'ok': True, 'sale': 'sí'} if sale else {'ok': False, 'sale': 'no', 'nota': c.get('mal', '')}), impreso
    espera = eval(compile(c['sale'], 'esperado.py', 'eval'), {'__builtins__': builtins})
    if igual(sale, espera, c.get('margen', 5e-4)):
        return {'ok': True, 'sale': ver(sale)}, impreso
    return {'ok': False, 'sale': ver(sale), 'nota': c.get('mal') or _nota(sale, espera, impreso)}, impreso


def correr(peticion):
    """Recibe y devuelve JSON. Con `casos`, comprueba. Sin ellos, solo ejecuta."""
    p = json.loads(peticion)
    codigo, casos = p['codigo'].replace('\t', '    ').replace('\r', ''), p.get('casos') or []
    r = {'salida': '', 'error': None, 'casos': []}
    hueco = _hueco(codigo)
    try:
        arbol = ast.parse(codigo if not hueco else 'pass', SUYO)
        if hueco:
            r['error'] = {'linea': hueco, 'que': 'Queda un hueco ___ sin rellenar en esta línea.', 'python': ''}
            return json.dumps(r)
        programa = compile(arbol, SUYO, 'exec')
    except SyntaxError as e:
        r['error'] = _error(e, codigo)
        return json.dumps(r)
    ns = _mundo(p.get('previo', []), p.get('piezas', []))
    with _Captura() as pantalla:
        try:
            with _Cronometro():
                exec(programa, ns)
        except TODO as e:
            r['error'] = _error(e, codigo, _visibles(ns))
    r['salida'] = pantalla.texto()
    if r['error']:
        return json.dumps(r)
    impresos = []
    ayuda = compile(p.get('ayuda') or '', 'comprobacion.py', 'exec')
    for i, c in enumerate(casos):
        with _Cronometro():
            hecho, impreso = _un_caso(c, ns, codigo, ayuda)
        r['casos'].append(hecho)
        if impreso.strip():
            impresos.append(f'Comprobación {i + 1}:\n{impreso.rstrip()}')
        if hecho.get('error') and not hecho['error']['python']:
            break      # un bucle infinito lo será también en las demás
    if impresos:
        r['salida'] = '\n'.join(filter(None, [r['salida'].rstrip(), *impresos]))[:MAX_SALIDA]
    if casos and len(r['casos']) == len(casos) and all(c['ok'] for c in r['casos']):
        limpio = _limpio(codigo, arbol)
        try:
            exec(compile(limpio, 'pieza.py', 'exec'), _mundo(p.get('previo', []), p.get('piezas', [])))
            r['limpio'] = limpio
        except Exception:
            r['limpio'] = codigo
    return json.dumps(r)


def _valor(texto):
    t = texto.strip()
    if re.fullmatch(r'-?\d+,\d+', t):
        t = t.replace(',', '.')
    if t.lower() in ('true', 'verdadero', 'false', 'falso'):
        return t.lower() in ('true', 'verdadero')
    try:
        return ast.literal_eval(t)
    except Exception:
        return re.sub(r'\s+', ' ', t.strip('\'"')).lower()


def adivinar(peticion):
    """¿Es eso lo que imprime el programa? Acepta coma decimal, comillas de más y espacios distintos."""
    p = json.loads(peticion)
    with _Captura() as pantalla, _Cronometro():
        exec(compile(p['codigo'], SUYO, 'exec'), _mundo(p.get('previo', []), p.get('piezas', [])))
    salida = pantalla.texto().rstrip()
    a, b = _valor(p['respuesta']), _valor(salida)
    return json.dumps({'ok': igual(a, b, 5e-3) or str(a) == str(b), 'salida': salida})


def calcular(peticion):
    """El valor de una expresión con el código ya resuelto, para dibujarlo en la página."""
    p = json.loads(peticion)
    try:
        with _Captura(), _Cronometro(8):
            ns = _mundo(p.get('previo', []), p.get('piezas', []))
            exec(p.get('ayuda') or '', ns)
            ns['ENTRADA'] = p.get('entrada')
            valor = eval(p['expresion'], ns)
        return json.dumps({'valor': valor}, default=str)
    except TODO as e:
        return json.dumps({'error': _error(e, '')})


# ───────────── hablar con el agente terminado ─────────────

_charla = {}


def charlar(peticion):
    """Un mensaje para el agente del alumno.

    Python no puede quedarse esperando a que alguien pulse un botón. Si el agente necesita un permiso o a Claude,
    la tienda se detiene (Falta), la página lo pregunta y se repite el mensaje con la respuesta ya sabida.
    Por eso se trabaja con una copia del agente: la buena solo cambia cuando el mensaje termina."""
    p = json.loads(peticion)
    try:
        if _charla.get('clave') != p['clave']:
            ns = _mundo([*p['previo'], p['tienda']], p['piezas'])
            _charla.update(clave=p['clave'], ns=ns, agente=ns['Agente'](ns['Tienda']()))
        hilo = _charla['ns']['HILO']
        hilo.update(respuestas=p['respuestas'], van=0, camino=['Gateway'], falta=None, claude=p['claude'])
        try:
            agente = copy.deepcopy(_charla['agente'])
        except Exception:
            agente = _charla['agente']
        try:
            with _Captura(), _Cronometro():
                r = agente.atender('tú', [p['rol']], p['texto'], p['ahora'])
        except _charla['ns']['Falta']:
            r = None
        if hilo['falta']:
            return json.dumps({'falta': hilo['falta']})
        _charla['agente'] = agente
        return json.dumps({'r': r, 'camino': hilo['camino']}, default=str)
    except TODO as e:
        return json.dumps({'error': _error(e, ''), 'camino': (_charla.get('ns') or {}).get('HILO', {}).get('camino', [])})
