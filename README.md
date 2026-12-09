# CRONOS — Selector de cuotas (módulo independiente)

**No es una actualización completa de CRONOS V12.1.** No fue posible recuperar los bytes del ZIP original; por tanto no se ha modificado ni integrado el código existente. Este paquete permite probar el módulo localmente e integrarlo después de revisar el código fuente original.

## Prueba local
Descomprimir y abrir `index.html`. Cargar el ejemplo de prueba o un JSON con datos ya calculados. Pulsar Abrir. Seleccionar 1–99% con la barra o 10–90% con botones. El módulo muestra el mercado más cercano por partido, la probabilidad y la cuota original. El cálculo de distancia no aparece. Amarillos excluidos; si falta el estado de color, no selecciona. En caso de empate de distancia conserva el primer mercado de la lista. No cambia las fórmulas, no hace conexiones de red ni coloca apuestas.

## Formato de entrada (adaptador pendiente)
`probabilidad` es el porcentaje (81.19, no 0.8119), `cuota` es la cuota decimal ya calculada y `color` es el estado final real del encuentro. No utilizar colores de una tabla intermedia ni omitir alertas amarillas. Alternativamente `amarillo: true` excluye y `amarillo: false` confirma que no está amarillo cuando no se proporciona color.

```json
[{"nombre":"Equipo A — Equipo B","color":"verde","mercados":[{"nombre":"Menos de 2,5 goles","probabilidad":81.19,"cuota":1.23}]},{"nombre":"Equipo C — Equipo D","color":"amarillo","mercados":[]}]
```

## Integración futura con V12.1
1. Incorporar `selector.js` y `selector.css` a la carpeta de CRONOS e incluirlos en su HTML. Añadir un contenedor vacío con id `selector-cuotas`.
2. Revisar las funciones reales de Poisson ajustado y del estado amarillo definitivo. Crear un adaptador de solo lectura que convierta los partidos activos al formato anterior, incluyendo todos sus mercados calculados.
3. Inicializar `const selector = CronosSelector.mount(document.getElementById('selector-cuotas'), adaptadorPartidos);` donde `adaptadorPartidos` es la función del paso anterior, no una función existente confirmada. Llamar `selector.refresh()` al registrar, borrar, actualizar o cambiar el color de un partido. Si hay service worker, actualizar su caché de archivos.
4. Verificar la aplicación completa antes de desplegar. Mantener el repositorio privado si contiene fórmulas confidenciales; no publicar el código en GitHub Pages público.

No se ha implementado un generador automático de 20 combinaciones: el selector permite analizar los resultados por porcentaje de forma independiente. Las probabilidades son estimaciones experimentales, no garantías de acierto.

## Nuevo filtro: victoria / no derrota < 1,72
Modo independiente del porcentaje. Examina los mercados originales de cada partido no amarillo y con color confirmado. Solo admite victoria A/B y doble oportunidad A o empate/B o empate, con cuota estrictamente inferior a 1.72; 1.72 exacto queda fuera. Muestra la cuota menor y las demás alternativas válidas. No selecciona goles, empate solo, ni A o B (sin empate). Si no hay coincidencia, lo indica. No convierte la cuota en una garantía de victoria.

En la integración, el adaptador debe incluir `tipo` en cada mercado relevante: `victoria_a`, `victoria_b`, `a_o_empate`, `b_o_empate` (o nombres reconocidos inequívocamente). Para nombres de equipos, incluir `equipoA` y `equipoB`. Es preferible el campo `tipo` del mercado original. Se usa el valor numérico de cuota que entrega el sistema, sin recalcularlo. El resto del selector permanece igual.
