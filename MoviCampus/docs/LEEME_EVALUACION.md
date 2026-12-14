# Guía de revisión de la Actividad 6

**Proyecto de software — Unidad III — Entrega final del proyecto**

MoviCampus continúa la formulación de la Actividad 2 y el prototipo de la Actividad 4.
Esta versión implementa sus reglas mediante clases y objetos en JavaScript.

## Recorrido para la docente

1. Abra el [documento final y manual técnico](Actividad_6_MoviCampus_documento_y_manual.pdf).
2. Pruebe el [sitio funcional](https://movicampus-felipe-2026.vercel.app/).
3. Revise las [clases del dominio y los servicios](../src/movicampus.js), la
   [clase de credenciales](../credentials.js) y su utilización en los [controladores](../app.js).
4. Consulte los documentos originales de [formulación](antecedentes/Actividad_2_Formulacion.pdf)
   y [prototipo](antecedentes/Actividad_4_Prototipo.pdf).

## Correspondencia con la actividad

| Solicitud | Material disponible |
| --- | --- |
| Documento final en PDF con portada, introducción, desarrollo, conclusiones y referencias | [Documento final](Actividad_6_MoviCampus_documento_y_manual.pdf) |
| Continuidad del documento de la Actividad 2 | Secciones 1 y 2 del informe; [formulación original](antecedentes/Actividad_2_Formulacion.pdf) |
| Implementación del prototipo de la Actividad 4 | Secciones 3 y 4; [prototipo original](antecedentes/Actividad_4_Prototipo.pdf); [aplicación](https://movicampus-felipe-2026.vercel.app/) |
| Lenguaje de programación orientada a objetos | JavaScript; doce clases utilizadas en el programa |
| Líneas de código y manual técnico | Sección 3 y apéndices A y B; [código completo](../) |
| Código ejecutable y documentos en el repositorio | Carpeta MoviCampus, docs, src, scripts y tests |
| Evidencia técnica del funcionamiento | [Resumen de 38 pruebas](../evidencias/resumen-pruebas.json), [JUnit de dominio](../evidencias/resultados-poo.xml) y [13 comprobaciones de interfaz](../evidencias/comprobaciones-navegador.json) |

## Ejecutar una copia

Descargue el repositorio mediante **Code → Download ZIP**, extraiga el archivo y abra la carpeta MoviCampus.
Con Node.js 22 o posterior, ejecute:

```sh
npm start
```

Abra http://localhost:8000/. Para ejecutar las pruebas:

```sh
npm test
```

No se necesitan dependencias externas. La [guía principal](../README.md) incluye
el recorrido de demostración y la organización de los archivos.

## Alcance registrado

Los recorridos y perfiles son ficticios; el almacenamiento permanece en el navegador.
Las pruebas del 13 de diciembre de 2026 son técnicas. No se presentan como una nueva
validación de usabilidad con estudiantes. El presupuesto y el cronograma son
estimaciones del documento de formulación, no gastos ni horas efectivamente registrados.

La [versión editable](Actividad_6_MoviCampus_documento_y_manual.docx) conserva el contenido del informe;
el PDF es la versión de presentación para la actividad.
