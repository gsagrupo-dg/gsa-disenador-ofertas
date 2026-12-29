# GSA · Diseñador de Ofertas

**Versión de trabajo: V12 (persistencia comercial y recuperación de ofertas)** · Despliegue automático desde `main` en Vercel.

Aplicación web estática (HTML + CSS + JavaScript, sin dependencias ni backend) para que un técnico prepare
ofertas comerciales de instalaciones de almacenaje con una representación gráfica clara y documentación
generada automáticamente, **sin necesidad de AutoCAD** y sin dibujar planos de ejecución de instalaciones
que todavía no han sido aprobadas.

## Objetivo

- Reducir el tiempo dedicado a preparar ofertas técnicas.
- Trabajar con **dos niveles (estados) independientes**:

| Estado | Qué permite |
| --- | --- |
| **PRELIMINAR** | Distribución, medidas estimadas, módulos y materiales orientativos. Documento marcado como «OFERTA PRELIMINAR · no apta para fabricación ni ejecución». |
| **VALIDADO** | Configuración técnica revisada mediante comprobaciones y documentación definitiva («PROYECTO VALIDADO»). |

Una oferta VALIDADA que se modifica pasa automáticamente a **«VALIDADO · REVISAR»**: el documento vuelve a
emitirse como preliminar (sello «VALIDACIÓN CADUCADA») hasta que se revalida. Así una estimación comercial no
puede acabar usándose accidentalmente como plano de ejecución ni como justificación de cargas.

## Cómo se usa (flujo)

1. **Crear una oferta** (barra lateral «+ Nueva»).
2. **Datos de la nave**: largo X, ancho Y y altura libre (panel derecho).
3. **Seleccionar el sistema** de almacenaje y pulsar «+ Fila de estantería» en la pestaña **Planta**.
4. **Dibujar**: arrastrar las filas sobre la cuadrícula (imán a 100 mm y alineación automática con muros y otras
   filas; guías naranjas), arrastrar el fondo para desplazar, rueda o botones para zoom, flechas para mover
   100 mm (Mayús: 10 mm), Supr para eliminar, Ctrl+Z o «↶ Deshacer».
5. **Editar la fila seleccionada**: nombre, sistema, orientación, nº de módulos, largo de módulo, fondo, alto,
   niveles de carga y carga estimada por nivel. El panel muestra al instante longitud, capacidad, peso, huella,
   separación libre mínima y avisos.
6. **Alzado** (pestaña): alzado esquemático de la fila elegida con bastidores, niveles, bloques de carga y cotas.
   En Planta, selecciona una fila y usa «Duplicar con separación» para indicar una distancia libre exacta en mm y el lado; si la copia queda fuera de la nave o se solapa, se cancela sin recolocar filas.
7. **Materiales** (pestaña): medición por fila y agregado de materiales estimados (bastidores, vigas, carles…).
8. **Oferta** (pestaña): documento HTML con cabecera, sello de estado, datos de la nave, descripción editable,
   planta y alzados en SVG a escala, relación de filas, materiales y observaciones. Botón «Imprimir / Guardar PDF»
   (hoja de estilos `@media print` dedicada: solo se imprime el documento).
9. **Si el cliente acepta**: «Convertir en proyecto técnico». Se abren las comprobaciones; si todas son correctas
   se habilita «Validar proyecto» y la oferta pasa a VALIDADO. «Volver a preliminar» revierte con confirmación.

## Presentación documental de oferta (V10)

- La oferta incorpora un bloque de identificación con código, fecha, cliente y estado documental.
- Los alzados se presentan por fila, identificados con el nombre y la descripción del sistema.
- El despiece se organiza por sistema de almacenaje. Las partidas que afectan a varios sistemas y las líneas manuales quedan en un bloque común, sin duplicar cantidades.
- La impresión A4 mejora la repetición de encabezados de tablas y evita, cuando es posible, dividir fichas de alzado entre páginas.
- La exportación Word mantiene el mismo orden documental y las imágenes de planta y alzado.

## Presupuesto económico (V11)

- En la pestaña **Materiales**, cada línea del despiece admite precio unitario de venta y calcula su importe según cantidad.
- Las partidas manuales también admiten precio unitario y peso unitario.
- Se introducen por separado los importes globales de transporte, montaje y otras partidas.
- El resumen calcula subtotal, descuento porcentual, base imponible, IVA configurable y total de oferta.
- Los precios no se rellenan automáticamente: deben introducirse con tarifas comerciales confirmadas por GSA. El IVA parte del 21 % como valor inicial editable. Los cambios exclusivamente económicos (precios, transporte, montaje, descuento e IVA) no invalidan la revisión técnica del diseño; los cambios de geometría, cantidades o despiece sí pueden requerir revisión.
- El desglose económico se incorpora al documento de oferta y a la exportación Word/PDF cuando se han introducido precios o se activa expresamente la opción de incluirlos.

## Persistencia comercial y recuperación de ofertas (V12)

- La oferta se trata como un documento de trabajo vivo: la misma persona puede preparar el diseño, completar el presupuesto, guardar el archivo y recuperarlo más adelante para continuar.
- Guardado automático local mejorado: conserva precios, cantidades ajustadas, descripciones manuales y proveedor por línea del despiece. Al cambiar una medida o regenerar el despiece, intenta vincular cada partida con su referencia anterior para conservar sus datos comerciales. Si una partida deja de tener correspondencia inequívoca, debe revisarse manualmente.
- **Guardar en PC (.json)** exporta la oferta completa. En navegadores compatibles permite elegir carpeta y nombre; en los demás descarga el archivo.
- **Cargar oferta (.json)** importa una oferta desde archivo sin sobrescribir ninguna oferta local. Si el identificador ya existe, la añade como copia independiente con un nuevo identificador y código. El JSON conserva diseño, materiales, precios, datos fiscales y condiciones.
- El documento PDF/Word sale sin columnas de precios ni resumen económico cuando no se ha introducido ningún precio. Al introducir un precio (también cero de forma explícita) se muestran los importes; la casilla **Incluir precios en el documento** permite forzar su inclusión.
- El aviso de precios pendientes solo aparece cuando ya se ha introducido algún precio y quedan líneas con cantidad sin precio definido.
- El campo **Proveedor** por línea es interno: se conserva en la oferta, pero no se imprime ni se exporta al Word/PDF.
- El editor del despiece conserva el foco al confirmar una edición con Enter y permite continuar con Tab sin bloquear la navegación.
- **Datos fiscales y condiciones de venta** permite añadir identificación fiscal y condiciones aprobadas por GSA al documento PDF/Word.
- Los importes calculados se redondean a céntimos.

## Editor gráfico V13 · criterios del manual de dibujo

- Las ofertas nuevas arrancan con una primera fila de estantería editable, seleccionada automáticamente; al abrir una oferta existente se selecciona su primera fila para mostrar sus propiedades.
- La pestaña Planta incluye una guía breve: seleccionar la fila, editar propiedades y revisar las vistas.
- El panel de propiedades se divide en configuración, dimensiones principales y capacidad de referencia. Se aclaran las etiquetas de longitud de módulo, profundidad total y altura total.
- Se añade una vista de Perfil lateral, sincronizada con la fila seleccionada en planta y alzado. Se incorpora a la vista documental y a la exportación Word.
- El perfil es un esquema orientativo generado con los datos geométricos disponibles. No representa detalles reales de un fabricante ni sustituye planos constructivos, detalles de unión o cálculo estructural.
- El manual se utiliza como referencia de expresión gráfica: vistas ortogonales, cotas en mm, componentes y despiece. No se convierten sus valores genéricos en capacidades ni criterios de validación automática.

## Sistemas de almacenaje incluidos (valores orientativos)

| Clave | Sistema | Módulo por defecto L×F×H (mm) | Niveles | kg/nivel | Notas |
| --- | --- | --- | --- | --- | --- |
| `selectivo` | Pallet selectivo convencional | 2700×1100×6000 | 4 | 1000 | orientación horizontal por defecto |
| `compacto` | Pallet compacto (drive-in) | 2700×3300×6000 | 4 | 1000 | vertical por defecto |
| `dinamico` | Estantería dinámica por gravedad | 2700×1100×4000 | 5 | 500 | |
| `ligera` | Estantería ligera / picking metálico | 1000×500×2500 | 5 | 150 | |
| `cantilever` | Cantilever (voladizos) | 1500×1000×4500 | 4 | 800 | |

Cada sistema define en `js/app.js` (constante `SISTEMAS`) sus límites orientativos (largo, fondo, alto, niveles y
carga máximos) y su lista de componentes estimados. Los pesos son estimaciones para una oferta, **no** cálculos
estructurales.

## Comprobaciones para validar

- Datos de la nave completos (L, A ≥ 3000 mm; H ≥ 2000 mm) y al menos una fila.
- Todas las filas dentro de la nave.
- Altura de cada fila ≤ altura libre − 300 mm.
- Dimensiones y niveles dentro de los rangos orientativos del sistema.
- Carga por nivel ≤ máximo orientativo del sistema.
- Sin solapes entre filas y separación entre filas ≥ 1000 mm.

## Alzado a escala real

- El alzado (pantalla, PDF y Word) se dibuja en milímetros reales: la altura del bastidor, el número de niveles, el puntal y el larguero cambian de verdad el dibujo. Palet (selectivo/compacto): el nivel 1 apoya en el suelo y el resto en largueros (N niveles = suelo + N−1 largueros); la unidad de carga se ajusta al vano.
- «Detalle del dibujo (opcional)» en cada fila: puntal (mm), larguero (mm), alto y ancho de unidad de carga. En blanco usa valores por defecto (puntal 100, larguero 120, UC 1200 × 1500).
- Límites orientativos del selectivo ampliados: largo 1.200–4.500, fondo 600–2.400, alto hasta 12.000, hasta 12 niveles.

## Oferta: dibujo, despiece editable, PDF y Word

- La pestaña **Oferta** tiene dos salidas: «Imprimir / Guardar PDF» y «Descargar Word (.docx)». El Word es un .docx real, sin dependencias, con planta y alzados como imágenes, descripción de cada sistema, tablas de filas y despiece.
- **Despiece editable** (pestaña Materiales): se puede cambiar la descripción y la cantidad de cada línea, añadir líneas manuales (con peso unitario) y restaurar las cantidades calculadas. Los cambios salen en la pestaña Oferta, el PDF y el Word. Se guardan en `oferta.mat` (`ajustes` por clave referencia|descripción y `extras`).
- **Logo y datos de empresa** (botón en la pestaña Oferta): nombre, dirección, teléfono, email, web y logo, comunes a todas las ofertas y editables. Salen en la cabecera y el pie del documento, del PDF y del Word (logo arriba y pie en cada página). El logo se reduce a ≤600 px y se guarda como PNG en `store.empresa`.
- El logo de GSA viene incluido por defecto (constante `LOGO_GSA`); se puede cambiar o quitar en el mismo diálogo. En el despiece, al escribir en Descripción se sugieren 27 piezas del catálogo (constante `PIEZAS`: Mecalux/Esmena y Record). Son solo nombres y medidas de referencia, sin capacidades.
- La planta del documento incluye la cota total de cada fila (largo × fondo).

## Planos de ejecución y catálogo de capacidades (fase proyecto, desactivado)

Está apagado con `MODO_PROYECTO = false` en `js/app.js` para que la oferta sea rápida y sin campos extra. Ponlo a `true` cuando se trabaje un proyecto técnico.

- Pestaña **Ejecución** (`#ejecucion`): solo con el proyecto VALIDADO y vigente. Replanteo general, láminas por fila (ejes, alzado con cotas de viga, despiece, cargas por bastidor) y despiece general. Es un **borrador técnico**: pesos y reacciones son estimaciones.
- **Catálogo de capacidades** (constante `CAT` en `js/app.js`): solo datos con documento primario. Hoy: Estanterías Record, MCPP01 Paletización convencional (ed. 11-11-26), tablas de bastidor (p. 39) y par de largueros (p. 40). Son tablas preliminares de referencia del fabricante; prevalece su proyecto.
- Fase oferta: sin campos extra. Al pulsar «Convertir en proyecto técnico» la app asigna sola el puntal y el larguero más ligeros de la tabla que cubren la carga (se pueden cambiar en el panel de la fila). La validación exige que la carga pedida (por bastidor = carga×niveles; por par de largueros = carga por nivel) no supere la tabla. Se usa la primera fila tabulada ≥ al valor pedido, sin interpolar. Para H se asume la separación uniforme alto/niveles. Los otros sistemas muestran «capacidad no verificada».
- Regla de la base: no completar ninguna capacidad por analogía entre fabricantes, series o longitudes. La columna 140x50 de larguero tiene el espesor ilegible en el PDF origen.

## Rutas y parámetros

Sitio de una sola página (`index.html`). Hash opcional:

- `#demo` — si la oferta actual no tiene filas, carga una oferta de ejemplo (nave 40×24 m con 5 filas).
- `#planta` | `#alzado` | `#materiales` | `#oferta` — abre directamente esa pestaña.
- `#validado` — marca como VALIDADO la oferta mostrada (solo demostración del documento definitivo).
- Se combinan con `|`, p. ej. `index.html#demo|alzado`.

## Estructura

- `index.html` — estructura semántica (cabecera, barra lateral de ofertas, espacio de trabajo con pestañas, panel de propiedades, modal).
- `css/style.css` — estilos responsive (escritorio 3 columnas → móvil en columna) y estilos de impresión.
- `js/app.js` — estado, persistencia, cálculos, dibujo de planta y alzado en `<canvas>`, SVG para el documento, validación y exportación a PDF por impresión.

## Almacenamiento

- Ofertas guardadas en el navegador con `localStorage`, clave **`gsa-ofertas-v1`** (`{version, seq, ofertas, actualId}`).
- Cada oferta: `id, codigo, nombre, cliente, fecha, estado, revalidar, validadoEn, validaciones, nave{L,A,H}, descripcion, filas[]`.
- Cada fila: `id, nom, tipo, dir('H'|'V'), x, y (mm, esquina superior izquierda), n, largo, fondo, alto, niveles, carga`.
- No se usa base de datos ni backend: no hay sincronización entre navegadores. Los datos existentes se conservan y no se borran al actualizar la app.

## Hecho / pendiente

Hecho:
- Editor 2D de planta con filas y módulos, arrastre, imán, alineación, zoom/desplazamiento, deshacer y duplicación con separación libre exacta validada.
- Alzado esquemático, mediciones por fila y materiales agregados estimados.
- Documento de oferta con identificación documental, planta, alzados por fila/sistema, despiece agrupado y resumen económico; exportación a PDF y Word con dibujos incrustados.
- Estados PRELIMINAR / VALIDADO con comprobaciones, sello y caducidad de validación al modificar.
- Gestión de ofertas (nueva, duplicar, eliminar), varias ofertas en el mismo navegador.
- Guardado y recuperación de ofertas completas mediante JSON, persistencia comercial por línea y documentos sin bloque económico por defecto.

Pendiente / siguientes pasos:
- Cálculo estructural real y capacidades validadas por fabricante; asociar referencias de fabricante en VALIDADO.
- Despiece definitivo y planos técnicos de ejecución (cotas de detalle, anclajes, cargas por poste).
- Bibliotecas de imágenes/fotografías de producto para la oferta y plantilla PDF con datos fiscales.
- Sincronización multiusuario (tablas de plataforma / D1) e histórico de versiones de la oferta.
- Deshacer también para cambios de propiedades (ahora cubre mover, añadir, eliminar, duplicar y girar filas).
- Catálogo de tarifas comerciales GSA y plantillas de condiciones de venta aprobadas.
# Plantillas de oferta

En la pestaña **Oferta**, selecciona una plantilla o deja la selección automática. Hay portadas de rack paletizado, rack manual, estantería ligera, entreplanta y material vario.

**Datos de plantilla** permite añadir contacto, dirección, firmante y título para cada oferta. Para entreplanta y material vario también admite dimensiones, superficie, alturas, carga de uso y material. Estos datos se guardan con la oferta.

La descarga Word utiliza portadas, estilos, encabezados de sección e ilustraciones de referencia adaptados de las maquetas GSA. La aplicación incorpora los datos de la instalación, planos, materiales y presupuesto en las secciones correspondientes. La vista previa y la impresión usan una adaptación para el navegador. Los datos de clientes y proyectos de ejemplo no se incluyen.


## Diseño de portada GSA

En **Oferta → Logotipo del cliente** se puede cargar una imagen PNG, JPEG o WebP para esa oferta. Se conserva localmente y en la copia JSON. La portada incorpora la marca de agua GSA y la ilustraciones laterales sobre fondo blanco en Word y en la impresión PDF. La marca de agua se incluye en el encabezado del Word.
