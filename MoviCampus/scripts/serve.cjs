'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf'
};
const puerto = Number(process.env.PORT || 8000);
http.createServer(async (peticion, respuesta) => {
  try {
    const url = new URL(peticion.url, 'http://localhost');
    const ruta = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const archivo = path.resolve(raiz, '.' + ruta);
    if (!archivo.startsWith(raiz + path.sep) || ruta.split('/').some(p => p.startsWith('.'))) {
      respuesta.writeHead(403).end('Acceso no disponible');
      return;
    }
    const contenido = await fs.readFile(archivo);
    respuesta.writeHead(200, {
      'Content-Type': tipos[path.extname(archivo)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404).end('Archivo no encontrado');
  }
}).listen(puerto, '0.0.0.0', () => {
  console.log('MoviCampus disponible en http://localhost:' + puerto);
});
