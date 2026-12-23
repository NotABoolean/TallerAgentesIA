# TallerAgentesIA

Curso interactivo para aprender IA construyendo un agente, pieza a pieza. Son 23 misiones que encienden los bloques de un plano: neuronas, tokens, embeddings, atención, RAG, herramientas, guardrails, trazas… Cada misión trae un juego, un reto de Python en pasos cortos y una tarea para tu ordenador. Al final, tu propio código forma un agente con el que puedes hablar.

Es una página web en JavaScript, sin nada que instalar ni compilar. Los retos se corrigen en el navegador con Python de verdad ([Pyodide](https://pyodide.org)).

## Usarlo

**En línea:** <https://notaboolean.github.io/TallerAgentesIA/>. No hace falta cuenta, y también funciona en el móvil.

**En local**, desde esta carpeta:

```powershell
uv run --no-project python -m http.server 8000 --bind 127.0.0.1
```

Después abre <http://127.0.0.1:8000>. Abrir `index.html` con doble clic no sirve: el navegador no deja cargar Python desde un archivo suelto.

Hace falta conexión, porque el editor, las fuentes y parte de Pyodide vienen de internet.

## Tu progreso

Se guarda en el `localStorage` de tu navegador y no sale de él. Se pierde si borras los datos del sitio y no pasa solo de un dispositivo a otro: para eso están **Exportar progreso** e **Importar progreso**, al final del mapa.

## Qué hay en cada archivo

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `estilo.css` | La página y su aspecto, en claro y en oscuro |
| `app.js` | El mapa, las pantallas y el progreso |
| `misiones.js`, `misiones/` | Los textos, retos y pistas; un fichero por acto |
| `juguetes.js` | Los 23 juegos |
| `programa.js` | El editor, los pasos de cada reto y la conexión con Python |
| `charla.js` | La conversación con el agente terminado |
| `python/` | El motor de Python, su biblioteca y el corrector (`arnes.py`) |

## Cambiarlo

- Lo que se sube a `main` se publica solo en GitHub Pages.
- No cambies los `id` de las misiones ni de los pasos: el progreso guardado depende de ellos.

## Software de terceros

`python/motor.wasm` viene de [Pyodide](https://github.com/pyodide/pyodide) (licencia MPL 2.0) y `python/biblioteca.json` contiene la biblioteca estándar de [Python](https://docs.python.org/3/license.html) (licencia PSF).
