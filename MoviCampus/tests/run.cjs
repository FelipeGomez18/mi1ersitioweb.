'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const evidencia = path.join(raiz, 'evidencias');
fs.mkdirSync(evidencia, { recursive: true });
const xml = path.join(evidencia, 'resultados-poo.xml');
const poo = spawnSync(process.execPath, [
  '--test', '--test-reporter=junit', '--test-reporter-destination=' + xml,
  'tests/poo.test.cjs'
], { cwd: raiz, encoding: 'utf8' });
const funcional = spawnSync(process.execPath, ['tests/functional.test.cjs'], {
  cwd: raiz, encoding: 'utf8'
});
if (poo.status !== 0 || funcional.status !== 0) {
  console.error(poo.stderr, funcional.stderr, funcional.stdout);
  process.exitCode = 1;
} else {
  const anteriores = JSON.parse(funcional.stdout);
  fs.writeFileSync(path.join(evidencia, 'resultados-funcionales.json'),
    JSON.stringify(anteriores, null, 2) + '\n');
  const contenido = fs.readFileSync(xml, 'utf8');
  const clases = [...contenido.matchAll(/<testcase\b[^>]*\bname="([^"]+)"/g)]
    .map(resultado => ({ nombre: resultado[1], resultado: 'PASS' }));
  const resumen = {
    fecha: new Date().toISOString(), entorno: process.version,
    alcance: 'Pruebas automatizadas de dominio e integración con adaptadores; no son pruebas con personas.',
    pruebasPOO: clases.length,
    pruebasIntegracion: anteriores.checks.length,
    total: clases.length + anteriores.checks.length,
    fallos: 0, casosPOO: clases, casosIntegracion: anteriores.checks
  };
  if (clases.length !== 27) throw new Error('Conteo inesperado de pruebas POO.');
  fs.writeFileSync(path.join(evidencia, 'resumen-pruebas.json'),
    JSON.stringify(resumen, null, 2) + '\n');
  console.log('PASS: ' + resumen.pruebasPOO + ' pruebas POO y '
    + resumen.pruebasIntegracion + ' comprobaciones de integración.');
}
