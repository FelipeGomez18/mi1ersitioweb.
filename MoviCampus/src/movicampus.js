'use strict';

// Dominio y servicios del MVP académico. Perfiles y recorridos de demostración.
(() => {
  const copiar = value => structuredClone(value);
  const esHora = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const minutos = value => {
    const [hora, minuto] = value.split(':').map(Number);
    return hora * 60 + minuto;
  };
  const fechaLocal = () => new Date().toLocaleString('es-CO', {
    timeZone: 'America/Bogota'
  });

  class ErrorValidacion extends Error {
    constructor(mensaje, campo = null) {
      super(mensaje);
      this.name = 'ErrorValidacion';
      this.campo = campo;
    }
  }

  class Ruta {
    #datos;
    constructor(datos) {
      const texto = campo => String(datos[campo] ?? '').trim();
      for (const campo of ['id', 'name', 'origin', 'destination']) {
        if (!texto(campo)) {
          throw new ErrorValidacion('Complete los datos de la ruta.', campo);
        }
      }
      if (texto('origin') === texto('destination')) {
        throw new ErrorValidacion('Origen y destino deben ser distintos.', 'destination');
      }
      const duracion = Number(datos.duration);
      if (!Number.isInteger(duracion) || duracion < 1 || duracion > 480) {
        throw new ErrorValidacion('Indique una duración entera entre 1 y 480 minutos.', 'duration');
      }
      const salidas = Array.isArray(datos.times)
        ? datos.times.map(hora => String(hora).trim()) : [];
      if (!salidas.length || !salidas.every(esHora)) {
        throw new ErrorValidacion('Use horas válidas en formato HH:MM de 24 horas.', 'times');
      }
      const paradas = Array.isArray(datos.stops)
        ? datos.stops.map(parada => String(parada).trim()).filter(Boolean) : [];
      if (paradas.length < 2 || paradas[0] !== texto('origin')
          || paradas.at(-1) !== texto('destination')) {
        throw new ErrorValidacion('Las paradas deben comenzar en el origen y terminar en el destino.', 'stops');
      }
      this.#datos = {
        id: texto('id'), name: texto('name'),
        origin: texto('origin'), destination: texto('destination'),
        stops: paradas, times: [...new Set(salidas)].sort(),
        duration: duracion, active: datos.active !== false,
        updated: String(datos.updated ?? '')
      };
    }
    get id() { return this.#datos.id; }
    get duracion() { return this.#datos.duration; }
    get activa() { return this.#datos.active; }
    coincide(origen, destino) {
      return this.activa && this.#datos.origin === origen
        && this.#datos.destination === destino;
    }
    salidaDesde(hora = '') {
      if (hora && !esHora(hora)) {
        throw new ErrorValidacion('Revise la hora de salida.', 'time');
      }
      return this.#datos.times.find(salida => !hora
        || minutos(salida) >= minutos(hora));
    }
    conEstado(activa) {
      return new Ruta({ ...this.toJSON(), active: Boolean(activa), updated: fechaLocal() });
    }
    toJSON() { return copiar(this.#datos); }
  }

  class Usuario {
    #datos;
    constructor(datos) {
      if (!datos?.id) throw new ErrorValidacion('Entre con un perfil de prueba.');
      this.#datos = {
        id: String(datos.id), name: String(datos.name ?? ''),
        role: datos.role === 'admin' ? 'admin' : 'student'
      };
    }
    get id() { return this.#datos.id; }
    puedeGestionarRutas() { return false; }
    toJSON() { return copiar(this.#datos); }
    static desde(datos) {
      if (!datos) return null;
      return datos.role === 'admin'
        ? new Administrador(datos) : new Estudiante(datos);
    }
  }
  class Estudiante extends Usuario {
    constructor(datos) { super({ ...datos, role: 'student' }); }
  }
  class Administrador extends Usuario {
    constructor(datos) { super({ ...datos, role: 'admin' }); }
    puedeGestionarRutas() { return true; }
  }

  class Observacion {
    #datos;
    constructor(datos) {
      const descripcion = String(datos.description ?? '').trim();
      if (!descripcion || descripcion.length > 500) {
        throw new ErrorValidacion('Escriba una descripción de 1 a 500 caracteres.', 'description');
      }
      if (!datos.owner || !datos.routeId) {
        throw new ErrorValidacion('La observación necesita un perfil y una ruta.');
      }
      this.#datos = {
        ...copiar(datos), description: descripcion,
        status: datos.status === 'Revisada' ? 'Revisada' : 'Pendiente'
      };
    }
    revisar() {
      return new Observacion({
        ...this.toJSON(), status: 'Revisada', reviewedAt: new Date().toISOString()
      });
    }
    toJSON() { return copiar(this.#datos); }
  }

  class RepositorioLocal {
    #almacenamiento;
    #clave;
    #ultimoEstado;
    constructor(almacenamiento, clave = 'movicampus-prototipo-v1') {
      this.#almacenamiento = almacenamiento;
      this.#clave = clave;
    }
    cargar(rutasIniciales) {
      let guardado = {};
      try {
        guardado = JSON.parse(this.#almacenamiento.getItem(this.#clave) || '{}') || {};
      } catch {
        // Una lectura bloqueada o un JSON inválido permite abrir la demostración.
      }
      const estado = {
        routes: Array.isArray(guardado.routes) ? guardado.routes : copiar(rutasIniciales),
        favorites: guardado.favorites && typeof guardado.favorites === 'object'
          && !Array.isArray(guardado.favorites) ? guardado.favorites : {},
        reports: Array.isArray(guardado.reports) ? guardado.reports : [],
        accounts: Array.isArray(guardado.accounts) ? guardado.accounts : [],
        audit: Array.isArray(guardado.audit) ? guardado.audit : [],
        user: guardado.user || null,
        filters: guardado.filters || {
          origin: 'Sector Norte', destination: 'Campus Central', time: ''
        },
        pending: null, lastReport: guardado.lastReport || null
      };
      this.#ultimoEstado = this.serializar(estado);
      return estado;
    }
    serializar(estado) {
      const campos = ['routes', 'favorites', 'reports', 'accounts',
        'audit', 'user', 'filters', 'lastReport'];
      return copiar(Object.fromEntries(campos.map(campo => [campo, estado[campo]])));
    }
    guardar(estado) {
      try {
        const datos = this.serializar(estado);
        this.#almacenamiento.setItem(this.#clave, JSON.stringify(datos));
        this.#ultimoEstado = copiar(datos);
        return true;
      } catch {
        Object.assign(estado, copiar(this.#ultimoEstado));
        return false;
      }
    }
  }

  class ServicioRutas {
    #estado;
    constructor(obtenerEstado) { this.#estado = obtenerEstado; }
    buscar({ origin, destination, time = '' }) {
      return this.#estado().routes.map(datos => new Ruta(datos))
        .filter(ruta => ruta.coincide(origin, destination)
          && ruta.salidaDesde(time) !== undefined)
        .sort((primera, segunda) => primera.duracion - segunda.duracion)
        .map(ruta => ruta.toJSON());
    }
    horaVisible(datos, hora = '') {
      const ruta = new Ruta(datos);
      return ruta.salidaDesde(hora) ?? ruta.toJSON().times[0];
    }
    #exigirAdministrador() {
      const perfil = Usuario.desde(this.#estado().user);
      if (!perfil?.puedeGestionarRutas()) {
        throw new ErrorValidacion('Esta acción requiere el administrador de demostración.');
      }
      return perfil;
    }
    #registrarCambio(accion, id, perfil) {
      this.#estado().audit.push({
        action: accion, routeId: id, actor: perfil.id, at: new Date().toISOString()
      });
    }
    guardar(datos, id = 'nueva') {
      const perfil = this.#exigirAdministrador();
      const estado = this.#estado();
      const existente = estado.routes.find(ruta => ruta.id === id);
      if (id !== 'nueva' && !existente) {
        throw new ErrorValidacion('No encontramos la ruta que desea editar.');
      }
      const siguiente = Math.max(0, ...estado.routes.map(ruta =>
        Number(ruta.id.split('-')[1]) || 0)) + 1;
      const ruta = new Ruta({
        ...datos,
        id: existente?.id || 'MC-' + String(siguiente).padStart(2, '0'),
        updated: fechaLocal()
      }).toJSON();
      if (existente) Object.assign(existente, ruta);
      else estado.routes.push(ruta);
      this.#registrarCambio(existente ? 'editar' : 'crear', ruta.id, perfil);
      return ruta;
    }
    cambiarEstado(id) {
      const perfil = this.#exigirAdministrador();
      const registro = this.#estado().routes.find(ruta => ruta.id === id);
      if (!registro) throw new ErrorValidacion('No encontramos esa ruta.');
      const ruta = new Ruta(registro).conEstado(!registro.active).toJSON();
      Object.assign(registro, ruta);
      this.#registrarCambio(ruta.active ? 'reactivar' : 'desactivar', id, perfil);
      return ruta;
    }
  }

  class ServicioFavoritos {
    #estado;
    constructor(obtenerEstado) { this.#estado = obtenerEstado; }
    listar() {
      const estado = this.#estado();
      return estado.user ? [...(estado.favorites[estado.user.id] || [])] : [];
    }
    establecer(ids) {
      const estado = this.#estado();
      if (!estado.user) throw new ErrorValidacion('Entre para guardar una ruta.');
      estado.favorites[estado.user.id] = [...new Set(ids)];
    }
    guardar(id) {
      const estado = this.#estado();
      if (!estado.routes.some(ruta => ruta.id === id && ruta.active)) {
        throw new ErrorValidacion('Esta ruta ya no está disponible.');
      }
      const favoritos = this.listar();
      if (favoritos.includes(id)) return false;
      this.establecer([...favoritos, id]);
      return true;
    }
    quitar(id) {
      this.establecer(this.listar().filter(actual => actual !== id));
    }
  }

  class ServicioObservaciones {
    #estado;
    constructor(obtenerEstado) { this.#estado = obtenerEstado; }
    registrar(idRuta, tipo, descripcion) {
      const estado = this.#estado();
      if (!estado.user) throw new ErrorValidacion('Entre para registrar una observación.');
      const ruta = estado.routes.find(actual => actual.id === idRuta && actual.active);
      if (!ruta) throw new ErrorValidacion('La ruta dejó de estar disponible.');
      const numero = Math.max(0, ...estado.reports.map(registro =>
        Number(registro.id.split('-')[1]) || 0)) + 1;
      const observacion = new Observacion({
        id: 'OBS-' + String(numero).padStart(3, '0'),
        owner: estado.user.id, routeId: ruta.id, routeName: ruta.name,
        type: String(tipo || 'Otro dato'), description: descripcion,
        status: 'Pendiente', date: fechaLocal()
      }).toJSON();
      estado.reports.push(observacion);
      estado.lastReport = observacion.id;
      return observacion;
    }
    revisar(id) {
      if (!Usuario.desde(this.#estado().user)?.puedeGestionarRutas()) {
        throw new ErrorValidacion('Esta acción requiere el administrador de demostración.');
      }
      const registro = this.#estado().reports.find(actual => actual.id === id);
      if (!registro) throw new ErrorValidacion('No encontramos esa observación.');
      Object.assign(registro, new Observacion(registro).revisar().toJSON());
      return copiar(registro);
    }
  }

  class AplicacionMoviCampus {
    #estado;
    #repositorio;
    rutas;
    favoritos;
    observaciones;
    constructor(obtenerEstado, repositorio) {
      this.#estado = obtenerEstado;
      this.#repositorio = repositorio;
      this.rutas = new ServicioRutas(obtenerEstado);
      this.favoritos = new ServicioFavoritos(obtenerEstado);
      this.observaciones = new ServicioObservaciones(obtenerEstado);
    }
    perfilActual() { return Usuario.desde(this.#estado().user); }
    guardar() { return this.#repositorio.guardar(this.#estado()); }
  }

  const API = Object.freeze({
    ErrorValidacion, Ruta, Usuario, Estudiante, Administrador, Observacion,
    RepositorioLocal, ServicioRutas, ServicioFavoritos,
    ServicioObservaciones, AplicacionMoviCampus
  });
  globalThis.MoviCampusPOO = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
