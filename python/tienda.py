"""La tienda de ejemplo que rodea al agente terminado. No es la solución de ningún reto: es el mundo exterior."""
import re
import unicodedata

HILO = {}          # lo que va pasando con el mensaje de ahora: por dónde pasa y qué ha contestado la página


class Falta(BaseException):
    """Hace falta alguien de fuera: una persona que dé permiso, o Claude."""


def _pregunta(tipo, datos):
    n = HILO['van']
    HILO['van'] += 1
    if n < len(HILO['respuestas']):
        return HILO['respuestas'][n]
    HILO['falta'] = {'tipo': tipo, 'datos': datos}
    raise Falta


def _paso(nombre):
    if HILO['camino'][-1] != nombre:
        HILO['camino'].append(nombre)


def _raices(texto):
    llano = ''.join(c for c in unicodedata.normalize('NFD', texto.lower()) if unicodedata.category(c) != 'Mn')
    return [p[:5] for p in re.findall(r'[a-z0-9]{4,}', llano)]


def _comun(a, b):
    hay = set(_raices(b))
    return sum(1 for r in _raices(a) if r in hay)


# id, texto, temas, ¿solo dirección?
DOCUMENTOS = [
    ('dev', 'El plazo de devolución es de 45 días naturales desde la entrega.', 'devolver devolucion cambiar plazo tiempo dias', False),
    ('env', 'El envío de la devolución es gratis solo si el producto llegó defectuoso.', 'envio gastos transporte gratis roto defectuoso', False),
    ('ree', 'El reembolso llega por el mismo medio de pago en un máximo de 14 días.', 'dinero reembolso tarjeta devolveis', False),
    ('gar', 'La garantía de todos los productos dura 3 años.', 'garantia averia estropea cubre anos', False),
    ('hor', 'La tienda abre de lunes a sábado, de 10:00 a 20:30.', 'horario abre abris cierra cerrais hora domingo sabado', False),
    ('vac', 'Cada persona de la plantilla tiene 23 días laborables de vacaciones al año.', 'vacaciones libres descanso dias', False),
    ('sue', 'Los sueldos de la plantilla suben un 3 % en enero.', 'sueldo salario nomina suben subida cobrar', True),
    ('cie', 'La tienda del centro cerrará en marzo.', 'cierre cerrar centro marzo despidos', True),
]
STOCK = {'casco': 12, 'guante': 0, 'chaleco': 4}


class Tienda:
    def __init__(self):
        self.pregunta, self.n = '', 0
        self.rutas = {'rapida': [[1, 0, 0, 0]], 'rag': [[0, 1, 0, 0]], 'herramientas': [[0, 0, 1, 0]]}
        self.trozos = {i: {'id': i, 'texto': t, 'roles': ['direccion'] if d else ['empleado', 'direccion']} for i, t, _, d in DOCUMENTOS}
        self.modelos = [{'nombre': 'Claude', 'llamar': self.claude}, {'nombre': 'De respaldo', 'llamar': self.respaldo}]
        self.herramientas = {'pagar': {'critica': True, 'hacer': self.pagar}, 'stock': {'critica': False, 'hacer': self.stock}}

    def vector_de(self, texto):
        _paso('Router')
        t = ' '.join(re.findall(r'\w+', texto.lower()))
        if re.search(r'\b(paga|pagar|págame|abona|stock|quedan)\b', t):
            return [0, 0.1, 1, 0]
        if any(_comun(texto, temas) for _, _, temas, _ in DOCUMENTOS):
            return [0, 1, 0.1, 0]
        if re.search(r'\b(hola|buenas|buenos|gracias|adiós|adios)\b', t):
            return [1, 0.1, 0, 0]
        return [0, 0, 0, 1]

    def contestar_rapido(self, texto):
        _paso('Vía rápida')
        return 'De nada.' if 'gracias' in texto.lower() else '¡Hola! Pregúntame por devoluciones, garantías, horarios o vacaciones.'

    def _orden(self, nota):
        con_nota = sorted(((nota(d), d[0]) for d in DOCUMENTOS), key=lambda x: -x[0])
        return [i for n, i in con_nota if n]

    def buscar_vector(self, texto):
        _paso('Biblioteca')
        self.pregunta = texto
        return self._orden(lambda d: _comun(texto, d[2]))

    def buscar_texto(self, texto):
        self.pregunta = texto
        return self._orden(lambda d: _comun(texto, d[1]))

    def puntuar(self, texto):
        return next((2 * _comun(self.pregunta, d[2]) + _comun(self.pregunta, d[1]) for d in DOCUMENTOS if d[1] == texto), 0)

    def claude(self, prompt):
        respuesta = _pregunta('modelo', str(prompt)) if HILO['claude'] else None
        if not respuesta:
            raise ErrorDeModelo(503)
        _paso('Claude')
        return respuesta

    def respaldo(self, prompt):
        _paso('Modelo de respaldo')
        lineas = [(self.puntuar(t.strip()), n, t.strip()) for n, t in re.findall(r'\[(\d+)\]\s*(.+)', prompt)]
        if not lineas:
            return 'No lo sé.'
        _, n, t = max(lineas, key=lambda x: x[0])
        return f"{t.rstrip('.')} [{n}]."

    def modelo_agente(self, mensajes):
        _paso('Orquestador')
        ultimo = mensajes[-1]
        texto = str(ultimo['texto'])
        if ultimo['rol'] == 'herramienta':
            return {'texto': 'No lo he hecho: no tengo permiso o algo ha fallado.' if texto.startswith('ERROR') else texto}
        factura = re.search(r'factura\D*(\d+)', texto, re.I)
        if factura:
            return {'llamadas': [{'id': f'pago-{factura[1]}', 'nombre': 'pagar', 'args': {'factura': int(factura[1])}}]}
        producto = next((p for p in STOCK if p in texto.lower()), None)
        if producto:
            self.n += 1
            return {'llamadas': [{'id': f'stock-{producto}-{self.n}', 'nombre': 'stock', 'args': {'producto': producto}}]}
        return {'texto': 'No tengo ninguna herramienta para eso.'}

    def pagar(self, factura):
        _paso('Ejecutor')
        return f'Factura {factura} pagada.'

    def stock(self, producto):
        _paso('Ejecutor')
        return f'Quedan {STOCK[producto]} de {producto}.'

    def aprobar(self, llamada):
        _paso('Humano al mando')
        return bool(_pregunta('permiso', llamada))

    def esperar(self, ms):
        pass          # aquí no se hace esperar a nadie
