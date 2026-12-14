'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  Ruta, Usuario, Estudiante, Administrador, Observacion,
  RepositorioLocal, AplicacionMoviCampus
} = require('../src/movicampus.js');

function datosRuta(cambios = {}) {
  return {
    id: 'MC-01', name: 'Ruta Norte', origin: 'Sector Norte',
    destination: 'Campus Central',
    stops: ['Sector Norte', 'Estación Central', 'Campus Central'],
    times: ['06:10', '06:40', '18:10'], duration: 35,
    active: true, updated: '28 oct 2026', ...cambios
  };
}
function escenario(inicial = null) {
  const memoria = new Map();
  let bloquear = false;
  const almacenamiento = {
    getItem: clave => memoria.get(clave) ?? null,
    setItem(clave, valor) {
      if (bloquear) throw new Error('Cuota agotada');
      memoria.set(clave, valor);
    }
  };
  if (inicial !== null) memoria.set('movicampus-prototipo-v1', inicial);
  const rutas = [
    datosRuta(),
    datosRuta({ id: 'MC-02', duration: 40, times: ['06:20', '18:20'] }),
    datosRuta({ id: 'MC-03', duration: 32, times: ['06:00', '18:30'] })
  ];
  const repositorio = new RepositorioLocal(almacenamiento);
  let estado = repositorio.cargar(rutas);
  const app = new AplicacionMoviCampus(() => estado, repositorio);
  return {
    app, repositorio, memoria, almacenamiento,
    get estado() { return estado; },
    perfil(role = 'student', id = 'perfil-uno') { estado.user = { id, role }; },
    bloquear() { bloquear = true; },
    reemplazar(nuevo) { estado = nuevo; }
  };
}

test('POO01 - Ruta conserva copias independientes de los datos recibidos', () => {
  const original = datosRuta();
  const ruta = new Ruta(original);
  original.stops[0] = 'Alterado';
  const copia = ruta.toJSON();
  copia.times.push('23:59');
  assert.equal(ruta.toJSON().stops[0], 'Sector Norte');
  assert.equal(ruta.toJSON().times.includes('23:59'), false);
});
test('POO02 - Origen y destino iguales se rechazan en el dominio', () => {
  assert.throws(() => new Ruta(datosRuta({ destination: 'Sector Norte' })), /distintos/);
});
test('POO03 - La duración rechaza cero, fracciones y valores superiores a 480', () => {
  for (const duration of [0, 1.5, 481]) {
    assert.throws(() => new Ruta(datosRuta({ duration })), /duración entera/);
  }
});
test('POO04 - Una salida 24:00 no es una hora admitida', () => {
  assert.throws(() => new Ruta(datosRuta({ times: ['24:00'] })), /HH:MM/);
});
test('POO05 - Las paradas deben respetar los extremos del recorrido', () => {
  assert.throws(() => new Ruta(datosRuta({ stops: ['Otro sector', 'Campus Central'] })), /paradas/);
});
test('POO06 - Las salidas se ordenan y se eliminan duplicados', () => {
  const ruta = new Ruta(datosRuta({ times: ['18:10', '06:10', '18:10'] }));
  assert.deepEqual(ruta.toJSON().times, ['06:10', '18:10']);
});
test('POO07 - Estudiante y Administrador heredan de Usuario', () => {
  assert.ok(new Estudiante({ id: 'e' }) instanceof Usuario);
  assert.ok(new Administrador({ id: 'a' }) instanceof Usuario);
});
test('POO08 - El mismo método de permisos responde según el tipo de usuario', () => {
  const perfiles = [
    Usuario.desde({ id: 'e', role: 'student' }),
    Usuario.desde({ id: 'a', role: 'admin' })
  ];
  assert.deepEqual(perfiles.map(perfil => perfil.puedeGestionarRutas()), [false, true]);
});
test('POO09 - La búsqueda sin hora devuelve alternativas ordenadas por duración', () => {
  const e = escenario();
  assert.deepEqual(e.app.rutas.buscar(e.estado.filters).map(ruta => ruta.id),
    ['MC-03', 'MC-01', 'MC-02']);
});
test('POO10 - El límite horario es inclusivo para la salida 18:30', () => {
  const e = escenario();
  const encontrados = e.app.rutas.buscar({ ...e.estado.filters, time: '18:30' });
  assert.deepEqual(encontrados.map(ruta => ruta.id), ['MC-03']);
});
test('POO11 - Un horario sin alternativas produce una lista vacía', () => {
  const e = escenario();
  assert.deepEqual(e.app.rutas.buscar({ ...e.estado.filters, time: '23:59' }), []);
});
test('POO12 - Desactivar conserva el registro y lo retira de la consulta', () => {
  const e = escenario();
  e.perfil('admin');
  e.app.rutas.cambiarEstado('MC-03');
  assert.equal(e.estado.routes.length, 3);
  assert.equal(e.estado.routes.find(ruta => ruta.id === 'MC-03').active, false);
  assert.equal(e.app.rutas.buscar(e.estado.filters).some(ruta => ruta.id === 'MC-03'), false);
  assert.equal(e.estado.audit[0].action, 'desactivar');
});
test('POO13 - El favorito no se duplica al guardar dos veces', () => {
  const e = escenario();
  e.perfil();
  assert.equal(e.app.favoritos.guardar('MC-03'), true);
  assert.equal(e.app.favoritos.guardar('MC-03'), false);
  assert.deepEqual(e.app.favoritos.listar(), ['MC-03']);
});
test('POO14 - Dos perfiles conservan conjuntos separados de favoritos', () => {
  const e = escenario();
  e.perfil('student', 'uno');
  e.app.favoritos.guardar('MC-01');
  e.perfil('student', 'dos');
  assert.deepEqual(e.app.favoritos.listar(), []);
  e.app.favoritos.guardar('MC-03');
  e.perfil('student', 'uno');
  assert.deepEqual(e.app.favoritos.listar(), ['MC-01']);
});
test('POO15 - Un invitado no puede registrar un favorito', () => {
  assert.throws(() => escenario().app.favoritos.guardar('MC-03'), /Entre/);
});
test('POO16 - La observación conserva perfil, ruta y estado Pendiente', () => {
  const e = escenario();
  e.perfil();
  const reporte = e.app.observaciones.registrar('MC-01', 'Horario', ' Confirmar salida. ');
  assert.equal(reporte.owner, 'perfil-uno');
  assert.equal(reporte.routeId, 'MC-01');
  assert.equal(reporte.status, 'Pendiente');
  assert.equal(reporte.description, 'Confirmar salida.');
  assert.equal(e.estado.lastReport, reporte.id);
});
test('POO17 - Una descripción vacía o de más de 500 caracteres se rechaza', () => {
  for (const description of [' ', 'a'.repeat(501)]) {
    assert.throws(() => new Observacion({
      owner: 'e', routeId: 'MC-01', description
    }), /descripción/);
  }
});
test('POO18 - Revisar una observación no cambia el horario de la ruta', () => {
  const e = escenario();
  e.perfil();
  const antes = structuredClone(e.estado.routes);
  const reporte = e.app.observaciones.registrar('MC-01', 'Horario', 'Revisar.');
  e.perfil('admin');
  const revisado = e.app.observaciones.revisar(reporte.id);
  assert.equal(revisado.status, 'Revisada');
  assert.ok(revisado.reviewedAt);
  assert.deepEqual(e.estado.routes, antes);
});
test('POO19 - El perfil estudiante no puede revisar reportes', () => {
  const e = escenario();
  e.perfil();
  const reporte = e.app.observaciones.registrar('MC-01', 'Horario', 'Revisar.');
  assert.throws(() => e.app.observaciones.revisar(reporte.id), /administrador/);
});
test('POO20 - Crear y editar conservan el identificador y dejan historial', () => {
  const e = escenario();
  e.perfil('admin');
  const nueva = e.app.rutas.guardar(datosRuta({ name: 'Ruta de validación' }));
  assert.equal(nueva.id, 'MC-04');
  e.app.rutas.guardar({ ...nueva, duration: 30 }, nueva.id);
  assert.equal(e.estado.routes.length, 4);
  assert.equal(e.estado.routes.at(-1).duration, 30);
  assert.deepEqual(e.estado.audit.map(cambio => cambio.action), ['crear', 'editar']);
});
test('POO21 - Un estudiante no puede crear rutas mediante el servicio', () => {
  const e = escenario();
  e.perfil();
  assert.throws(() => e.app.rutas.guardar(datosRuta()), /administrador/);
  assert.equal(e.estado.routes.length, 3);
});
test('POO22 - Editar un identificador inexistente no crea una ruta', () => {
  const e = escenario();
  e.perfil('admin');
  assert.throws(() => e.app.rutas.guardar(datosRuta(), 'MC-99'), /No encontramos/);
});
test('POO23 - La persistencia permite recuperar favoritos en otra instancia', () => {
  const e = escenario();
  e.perfil();
  e.app.favoritos.guardar('MC-03');
  assert.equal(e.app.guardar(), true);
  const nuevo = new RepositorioLocal(e.almacenamiento).cargar([]);
  assert.deepEqual(nuevo.favorites['perfil-uno'], ['MC-03']);
});
test('POO24 - Una cuota agotada revierte rutas, historial y favoritos', () => {
  const e = escenario();
  e.perfil('admin');
  e.app.favoritos.guardar('MC-01');
  e.app.guardar();
  const antes = e.repositorio.serializar(e.estado);
  e.bloquear();
  e.app.rutas.cambiarEstado('MC-01');
  e.app.favoritos.quitar('MC-01');
  assert.equal(e.app.guardar(), false);
  assert.deepEqual(e.repositorio.serializar(e.estado), antes);
});
test('POO25 - Los datos anteriores se recuperan bajo la misma clave', () => {
  const e = escenario(JSON.stringify({
    routes: [datosRuta()], favorites: { antiguo: ['MC-01'] },
    user: { id: 'antiguo', role: 'student' },
    filters: { origin: 'Sector Norte', destination: 'Campus Central', time: '06:10' }
  }));
  assert.deepEqual(e.app.favoritos.listar(), ['MC-01']);
  assert.equal(e.estado.filters.time, '06:10');
  assert.deepEqual(e.estado.accounts, []);
});
test('POO26 - Un JSON inválido permite iniciar con las rutas originales', () => {
  const e = escenario('{incompleto');
  assert.equal(e.estado.routes.length, 3);
  assert.equal(e.estado.user, null);
});
test('POO27 - Los servicios siguen el estado actual después de reiniciar', () => {
  const e = escenario();
  e.perfil();
  e.app.favoritos.guardar('MC-03');
  e.reemplazar(new RepositorioLocal({
    getItem() { return null; }, setItem() {}
  }).cargar([datosRuta()]));
  assert.deepEqual(e.app.favoritos.listar(), []);
  assert.equal(e.app.rutas.buscar(e.estado.filters).length, 1);
});
