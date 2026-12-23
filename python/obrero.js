/* El Python de la página (Pyodide). Corre en un hilo aparte: si un programa se queda colgado, la página sigue viva. */
const CDN = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
let py = null;

async function arranca({ motor, biblioteca, arnes }) {
  /* El motor llega descargado y compilado desde la página: aquí solo se conecta. */
  const pide = self.fetch;
  self.fetch = (u, o) => String(u?.url || u).endsWith('pyodide.asm.wasm') ? Promise.resolve(new Response()) : pide(u, o);
  WebAssembly.instantiateStreaming = async (_, enlaces) => ({ module: motor, instance: await WebAssembly.instantiate(motor, enlaces) });
  const { loadPyodide } = await import(CDN + 'pyodide.mjs');
  /* La biblioteca estándar va como ficheros .py normales, así que el zip que espera Pyodide puede ir vacío. */
  const vacio = URL.createObjectURL(new Blob([Uint8Array.of(80, 75, 5, 6, ...new Array(18).fill(0))]));
  py = await loadPyodide({
    indexURL: CDN, packageBaseUrl: CDN, stdLibURL: vacio, env: { PYTHONPATH: '/lib/python3.14' },
    lockFileContents: { info: { abi_version: '2026_0', arch: 'wasm32', platform: 'emscripten_5_0_3', python: '3.14.2' }, packages: {} },
    fsInit: async FS => {
      const hechas = new Set();
      for (const ruta in biblioteca) {
        const destino = '/lib/python3.14/' + ruta, carpeta = destino.slice(0, destino.lastIndexOf('/'));
        if (!hechas.has(carpeta)) { FS.mkdirTree(carpeta); hechas.add(carpeta); }
        FS.writeFile(destino, biblioteca[ruta]);
      }
    },
  });
  if (arnes) py.runPython(arnes, { filename: 'arnes.py' });
}

onmessage = async ({ data: d }) => {
  try {
    if (d.tipo === 'arranca') { const t = performance.now(); await arranca(d); postMessage({ tipo: 'listo', ms: Math.round(performance.now() - t), version: py.runPython('import sys; sys.version.split()[0]') }); }
    if (d.tipo === 'pide') { const f = py.globals.get(d.que), valor = f(d.datos); f.destroy(); postMessage({ n: d.n, valor }); }
  } catch (e) { postMessage({ tipo: 'fallo', n: d.n, mal: String(e?.message || e), texto: String(e?.stack || e?.message || JSON.stringify(e)) }); }
};
