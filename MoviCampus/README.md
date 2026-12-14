# MoviCampus: entrega final del proyecto

Proyecto de software, Unidad III, Actividad 6.
Estudiante: Felipe Gómez Molina. Docente: Ana Mosquera.
Corporación Universitaria Iberoamericana, Ingeniería de Software.

## Accesos

- Guía para la docente: [Revisar la entrega y sus requisitos](docs/LEEME_EVALUACION.md).
- Aplicación funcional: https://movicampus-felipe-2026.vercel.app/
- Documento principal: [Documento final y manual técnico](docs/Actividad_6_MoviCampus_documento_y_manual.pdf).
- Formulación anterior: [Actividad 2](docs/antecedentes/Actividad_2_Formulacion.pdf).
- Prototipo anterior: [Actividad 4](docs/antecedentes/Actividad_4_Prototipo.pdf).
- Versión editable: [Documento en Word](docs/Actividad_6_MoviCampus_documento_y_manual.docx).

## Continuidad del proyecto

Esta entrega implementa en JavaScript orientado a objetos el prototipo de MoviCampus.
Conserva la interfaz, los recorridos y la clave local de almacenamiento del proyecto anterior.
La lógica principal se organiza en doce clases: once en src/movicampus.js y una en credentials.js.
Los servicios se utilizan desde los controladores de app.js.

## Ejecutar

Se necesita Node.js 22 o posterior únicamente para el servidor local y las pruebas.
No hay dependencias externas que instalar.

Desde la carpeta MoviCampus:

    npm start

Abra http://localhost:8000/ en un navegador moderno.
También puede ejecutar:

    node scripts/serve.cjs

El sitio publicado funciona mediante HTTPS. Para registrar cuentas ficticias se utiliza Web Crypto.

## Pruebas

    npm test

O bien:

    node tests/run.cjs

El conjunto reúne 27 pruebas POO y 11 comprobaciones de integración.
Los resultados se regeneran en evidencias/; se incluyen JSON y JUnit XML.
La carpeta también contiene trece comprobaciones técnicas asistidas en Chrome.
Estas comprobaciones no representan pruebas de usabilidad con estudiantes.

## Recorrido de demostración

1. Consulte Sector Norte hacia Campus Central sin horario: aparecen tres alternativas.
2. Escriba 18:25: queda MC-03 con salida 18:30 y llegada estimada 19:02.
3. Abra el detalle, guarde y elija Como estudiante cuando el sistema lo solicite.
4. Recargue Mis rutas para comprobar que el favorito permanece.
5. Registre una observación y consulte su estado en Mis observaciones.
6. Salga del perfil y elija Como administrador para crear, editar o desactivar rutas.

## Estructura

- src/movicampus.js: modelos, repositorio local, servicios y fachada de aplicación.
- credentials.js: clase GestorCredencialesLocales.
- app.js: controladores de eventos, navegación y presentación.
- index.html y styles.css: estructura y guía visual del prototipo.
- tests/: pruebas de dominio e integración.
- scripts/serve.cjs: servidor local de archivos estáticos.
- docs/: informe, manual, diagramas y antecedentes.
- evidencias/: resultados verificables de esta implementación.

## Alcance

Las rutas, horarios, perfiles y reportes son ficticios. Los datos permanecen en el navegador.
El administrador es de demostración; no hay autorización segura en servidor,
conexión con operadores, GPS, pagos ni sincronización entre dispositivos.
Las cuentas utilizan una sal aleatoria y una derivación PBKDF2, sin guardar la contraseña en texto.
Esto no convierte el almacenamiento local en un sistema de autenticación institucional.

## Planificación

La formulación planteó doce semanas y un presupuesto académico de $12.925.000 COP.
Son estimaciones del documento anterior, no horas ejecutadas ni gastos acreditados.
El informe distingue funciones implementadas, comprobaciones técnicas y aspectos no medidos,
incluida la meta original de usabilidad con participantes.

## Control de versiones

Se conserva en evidencias/historial/ el bundle de la base recuperada y su registro Git.
Los commits anteriores corresponden al 30 de noviembre de 2026.
La implementación POO y sus pruebas corresponden al 13 de diciembre de 2026.
