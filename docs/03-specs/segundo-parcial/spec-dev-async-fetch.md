# Spec — Desarrollador JS Asíncrono (Fetch & APIs)

**Segundo Parcial — Programación Web I (UCES)**
**Grupo:** GRP05 · **Rol:** Desarrollador JS Asíncrono · **Integrante:** Alan Díaz (@alandox1)
**Rama de trabajo:** `feature/dev-async-fetch-api` → `develop`
**Issue asociada:** [#210](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/210)

**Entregables del rol:**
- `api/productos.json`: catálogo en JSON estático, servido por el propio sitio.
- `js/api/apiService.js`: módulo dedicado al consumo asíncrono (fetch, tiempo límite, reintentos, errores). No toca el DOM.
- `js/services/ProcesadorCatalogo.js`: funciones puras de orden superior (`map`, `filter`, `reduce`) que procesan lo recibido.
- `js/script.js`: carga inicial asíncrona del catálogo y manejo de los estados en pantalla.
- `index.html` y `css/components.css`: contenedores y estilos de los estados de carga (solo lo mínimo).
- Este archivo: `docs/03-specs/segundo-parcial/spec-dev-async-fetch.md`.

> Orden obligatorio de commits: este archivo (sección BEFORE) se commitea **antes** que cualquier cambio de código del rol.

> **Actualización — RC1 del Segundo Parcial (29/11/2026):**
> Las secciones BEFORE y AT CLOSE conservan la planificación,
> las decisiones técnicas y las evidencias de la implementación
> original del Desarrollador JS Asíncrono.
>
> La corrección RC1 modifica el contrato de datos, la estrategia
> de fallback y los estados de disponibilidad del catálogo.
> El comportamiento vigente se documenta en el apartado
> [Corrección RC1 — Centralización del catálogo](#corrección-rc1--centralización-del-catálogo),
> incorporado por el Coordinador/DevOps.

---

# BEFORE — Se completa antes de escribir código

## 1. Selección y justificación de la fuente de datos

Hoy el catálogo es un arreglo escrito en el código (`js/data/productosIniciales.js`) y se carga de forma síncrona al importar `script.js`. La consigna pide que la información se cargue y se use **de forma asíncrona**, desde una API o desde un JSON estático dentro de una carpeta `api/`.

| Opción | Ventajas | Riesgos |
|---|---|---|
| **A. JSON estático propio** (`api/productos.json`) | Los 9 productos son de ferretería y reales del proyecto. Mismo origen que el sitio: sin CORS, sin límites de uso, sin claves y sin depender de un tercero. Funciona en GitHub Pages. Es la opción que la consigna admite expresamente. | No hay servidor: no se puede probar un `POST`. Con `file://` el navegador bloquea `fetch` (hay que servir por HTTP, igual que ya se hace con el runner de Jasmine). |
| B. FakeStoreAPI | Es una API real, con productos y precios. | Sus productos son ropa, joyas y electrónica: no coinciden con una ferretería ni con las categorías del sitio. Servicio gratuito de terceros: puede caer o cambiar. Dependencia externa que se suma al rendimiento medido con Lighthouse. |
| C. JSONPlaceholder | Muy estable y muy usada en ejemplos. | Devuelve publicaciones y usuarios, no productos. Habría que traducir datos que no tienen sentido en este dominio. |
| D. MockAPI | Permite crear un recurso propio con el esquema que se quiera. | Exige cuenta y un proyecto externo; la URL pasa a depender de un tercero y de su plan gratuito. |

**Decisión: opción A.** Es la única que mantiene el dominio de la ferretería, no agrega puntos de falla fuera del repositorio y deja las pruebas del Tester QA/JS reproducibles (se simula `fetch` o se sirve el mismo archivo). El riesgo de que no sea una "API real" se compensa con que el consumo es un `fetch` HTTP verdadero (códigos de estado, JSON, errores de red), igual que con cualquier API.

**Contrato de datos** (`api/productos.json`): el mismo esquema que ya valida `Producto`, para no tocar el modelo del Desarrollador JS POO.

```json
{
  "version": 1,
  "productos": [
    { "codigo": "GUANTES-001", "nombre": "…", "categoria": "Herramientas manuales", "descripcion": "…", "precio": 4401 }
  ]
}
```

El contenido de los 9 productos se toma tal cual de `js/data/productosIniciales.js`, sin cambiar códigos, textos ni precios.

## 2. Diseño de los estados de carga

Se distinguen **dos cosas diferentes** que no deben confundirse:

- **Disponibilidad del catálogo** (el dato): si hay un catálogo usable para los cuatro flujos. Es `cargando` mientras se espera la respuesta y pasa a **`disponible` en cuanto `cargarCatalogo` devuelve un `ResultadoCarga`, sea cual sea su `origen`** (`red`, `cache` o `local`). Nunca queda «no disponible», porque el catálogo local siempre existe.
- **Estado visual del mensaje** (la interfaz): lo que muestra `#catalogo-mensaje`: `loading`, `success` o `error`. Depende de `origen`: `success` si los datos vinieron de la red; `error`, como **advertencia**, si hubo que usar la caché o el catálogo local.

Un mensaje de error por usar un fallback **no significa que el catálogo no esté disponible**: con `cache` o `local` el catálogo está disponible, los controles se habilitan y los cuatro flujos funcionan igual. Se reutilizan los elementos que ya existen en `index.html`: `#catalogo-mensaje` (`role="status"`, `aria-live="polite"`) y `#resultados-catalogo`.

| Situación | Disponibilidad del catálogo | Estado visual del mensaje | Controles y tarjetas | Dónde |
|---|---|---|---|---|
| **Cargando** | `cargando` | **loading**: «Cargando catálogo…» con el indicador que ya genera `mostrarMensaje()` con el tipo `loading` (spinner de Bootstrap) | Controles de búsqueda y filtros deshabilitados | `#catalogo-mensaje`; `#resultados-catalogo` con `aria-busy="true"` |
| **Datos de la red** (`origen: "red"`) | `disponible` | **success**: «N producto(s) cargado(s)» con el resumen del catálogo (sección 3) | Se quitan el indicador y `aria-busy`; se renderizan las tarjetas (flujo actual); controles habilitados | `#catalogo-mensaje`, `#resultados-catalogo` |
| **Respaldo** (`origen: "cache"` o `"local"`) | `disponible` | **error** (advertencia): mensaje amigable y sin detalles técnicos, según la matriz de 4.2 (por ejemplo «No pudimos actualizar el catálogo. Mostramos la última versión guardada.»), y botón **«Reintentar»** | Igual que en la fila anterior: tarjetas renderizadas, controles habilitados y los cuatro flujos operativos | `#catalogo-mensaje` (tipo `error`) |

Reglas:
- El detalle técnico (código HTTP, causa) va a `console.error`, no a la pantalla.
- Se reutiliza `mostrarMensaje()` y los tipos `info` / `success` / `error` / `loading` que ya existen, sin tocar su comportamiento.
- Tiempo máximo de espera por intento: 8 segundos (`AbortController`); pasado ese tiempo se considera error de red.
- Un solo pedido en vuelo: mientras hay una carga en curso, «Reintentar» no inicia otra.
- La búsqueda inicial (`buscarYMostrarCatalogo`) se ejecuta cuando el catálogo queda **disponible**, con cualquier `origen`; no espera al mensaje `success`.

## 3. Funciones de orden superior

Funciones puras en `js/services/ProcesadorCatalogo.js` (sin DOM, sin `fetch`, sin storage), por lo que se prueban fácil.

| Función | Usa | Colección que procesa | Para qué |
|---|---|---|---|
| `filtrarValidos(datos)` | `filter` + `map` | `productos` del JSON | Descarta registros que no cumplen las reglas de `Producto` (campos vacíos, tipos incorrectos, precio no numérico o negativo, código repetido sin distinguir mayúsculas ni espacios exteriores) y devuelve `{ validos, descartados }`. |
| `construirProductos(datos)` | `map` | Registros válidos | Convierte cada registro en una instancia de `Producto` (integración POO). |
| `resumirCatalogo(productos)` | `reduce` | Instancias de `Producto` | Calcula en una sola pasada: cantidad total, cantidad por categoría, precio mínimo y precio máximo. |
| `agruparPorCategoria(productos)` | `reduce` | Instancias de `Producto` | Devuelve un objeto categoría → productos, para el resumen. |

El resumen de `resumirCatalogo` se muestra en el mensaje de éxito («9 productos en 5 categorías. Precios de $4.401 a $79.999»). La búsqueda y los filtros que ya hace `Catalogo.buscar()` **no se tocan**.

## 4. Manejo de errores, validación y sanitización

### 4.1 Contrato público de `apiService.js`

`apiService.js` concentra todo el acceso a datos remotos. **No toca el DOM ni decide qué mostrar**: devuelve resultados o lanza `ErrorApi`, y `script.js` los traduce a pantalla. Los nombres y las firmas de esta sección son **decisiones de diseño** (los módulos todavía no existen); si cambian al implementar, se actualiza este spec.

**Exportaciones nombradas** (módulo ES, sin exportación por defecto):

| Nombre | Firma | Retorno | Errores que lanza |
|---|---|---|---|
| `ErrorApi` | `new ErrorApi(tipo, message, { estado, causa })` | Clase que extiende `Error` | — |
| `obtenerJson` | `obtenerJson(url, opciones?)` | `Promise<unknown>`: el JSON ya parseado | `ErrorApi` de tipo `red`, `http` o `formato` |
| `obtenerCatalogoRemoto` | `obtenerCatalogoRemoto(opciones?)` | `Promise<{ version: number, registros: object[] }>` | Los de `obtenerJson`, más `ErrorApi` de tipo `formato` si la estructura no es `{ productos: [] }` |
| `cargarCatalogo` | `cargarCatalogo(opciones?)` | `Promise<ResultadoCarga>` (nunca rechaza: siempre devuelve un catálogo usable) | Ninguno hacia afuera: captura los `ErrorApi` y aplica los fallbacks |

**`opciones`** (todas opcionales, con valor por defecto; permiten probar sin red):

| Opción | Por defecto | Uso |
|---|---|---|
| `tiempoLimiteMs` | `8000` | Tiempo máximo por intento (`AbortController`) |
| `reintentos` | `2` | Cantidad de reintentos (3 intentos en total) |
| `esperaBaseMs` | `500` | Espera antes del 1.º reintento; se duplica en cada uno (500 ms y 1000 ms) |
| `fetchFn` | `globalThis.fetch` | Reemplazable por un doble de prueba |
| `esperarFn` | `setTimeout` envuelto en promesa | Reemplazable para que los tests no esperen |
| `alReintentar` | — | `function(intento: number, error: ErrorApi): void`; la llama `cargarCatalogo` antes de cada reintento para que `script.js` pueda mostrar «Reintentando…» sin que el módulo toque el DOM |

**`ErrorApi`** (contrato):

| Campo | Tipo | Contenido |
|---|---|---|
| `tipo` | `"red"` \| `"http"` \| `"formato"` \| `"datos"` | Categoría que usa `script.js` para elegir el mensaje. El tiempo agotado es `red` (con `causa` = el `AbortError`). |
| `message` | `string` | Texto **técnico** para `console.error`. No se muestra al usuario. |
| `estado` | `number` \| `null` | Código HTTP (solo en `http`; `null` en el resto). |
| `causa` | `unknown` | Error original, si lo hay. |

El mensaje que ve el usuario **no** viaja en `ErrorApi`: lo elige `script.js` según `tipo` y `origen` (matriz de 4.2).

**`ResultadoCarga`** (retorno de `cargarCatalogo`):

| Campo | Tipo | Contenido |
|---|---|---|
| `catalogo` | `Catalogo` | Catálogo listo para usar, armado con instancias de `Producto` |
| `origen` | `"red"` \| `"cache"` \| `"local"` | De dónde salieron los datos |
| `descartados` | `Array<{ indice: number, motivo: string }>` | Registros inválidos que se descartaron (vacío si no hubo) |
| `resumen` | `{ total, porCategoria, precioMinimo, precioMaximo }` | Resultado de `resumirCatalogo` |
| `error` | `ErrorApi` \| `null` | El error que obligó a usar un fallback (`null` si `origen` es `"red"`) |

`cargarCatalogo` siempre devuelve un catálogo usable: **la disponibilidad no depende de `origen`**. Los campos `origen` y `error` solo informan de dónde salieron los datos, para que `script.js` elija el mensaje (sección 2).

**Exportaciones de `js/services/ProcesadorCatalogo.js`** (funciones puras: sin DOM, sin red y sin storage):

| Nombre | Parámetros | Retorno |
|---|---|---|
| `filtrarValidos` | `datos: object[]` | `{ validos: object[], descartados: Array<{ indice, motivo }> }` |
| `construirProductos` | `validos: object[]` | `Producto[]` |
| `resumirCatalogo` | `productos: Producto[]` | `{ total, porCategoria: Record<string, number>, precioMinimo: number \| null, precioMaximo: number \| null }` (con lista vacía: `total` 0 y precios `null`) |
| `agruparPorCategoria` | `productos: Producto[]` | `Record<string, Producto[]>` |

**Separación de responsabilidades**

| Responsabilidad | `apiService.js` | `ProcesadorCatalogo.js` | `script.js` |
|---|---|---|---|
| `fetch`, tiempo límite, reintentos y espera | ✅ | — | — |
| Validar la estructura de la respuesta (`{ productos: [] }`) | ✅ | — | — |
| Validar y descartar registros, construir `Producto`, resumir | — | ✅ | — |
| Elegir la fuente: red → caché → local, y guardar la caché | ✅ | — | — |
| Lanzar / capturar `ErrorApi` | ✅ | — | — |
| Mostrar el estado visual del mensaje (loading / success / error), los textos y el botón «Reintentar» | — | — | ✅ |
| Habilitar o deshabilitar controles, `aria-busy` | — | — | ✅ |
| Renderizar tarjetas y ejecutar la búsqueda inicial | — | — | ✅ |
| Escribir en el DOM | ❌ nunca | ❌ nunca | ✅ |
| Llamar a `fetch` directamente | ✅ (único lugar) | ❌ | ❌ |

`cargarCatalogo` usa `FachadaStorage` (caché) y `productosIniciales` (fallback local) importados desde sus módulos; no accede a `localStorage` directamente.

**Propagación de `ErrorApi`**

| Función | ¿Lanza `ErrorApi`? | ¿Quién lo captura? |
|---|---|---|
| `obtenerJson` | Sí: `red` (fallo de red o tiempo agotado), `http` (4xx / 5xx) o `formato` (el cuerpo no es JSON). Lo lanza recién cuando se agotan los reintentos aplicables | Quien la llama |
| `obtenerCatalogoRemoto` | Sí: propaga los de `obtenerJson` y agrega `formato` si la estructura no es `{ productos: [] }` | Quien la llama |
| `cargarCatalogo` | **No hacia afuera**: captura el `ErrorApi`, lo escribe en `console.error`, aplica el fallback y lo deja en `ResultadoCarga.error` | — (nunca rechaza) |
| `script.js` | No recibe excepciones de la carga: lee `resultado.origen` y `resultado.error?.tipo` para elegir el mensaje | — |

Los errores `ErrorApi` de tipo `datos` (lista vacía o sin registros válidos) los genera `cargarCatalogo` al revisar lo recibido; siguen el mismo camino: se capturan ahí mismo y se aplica el fallback.

**Caché y fallback local: quién hace qué**

| Acción | Módulo | Detalle |
|---|---|---|
| Descargar y validar la estructura | `apiService.js` (`obtenerCatalogoRemoto`) | No lee ni escribe la caché ni usa el catálogo local |
| Validar registros y construir `Producto` | `ProcesadorCatalogo.js` | Función pura, sin Storage |
| Leer la caché | `apiService.js` (`cargarCatalogo`) | Con `FachadaStorage.cargarCatalogo()`, solo cuando la carga remota falla. Devuelve `Catalogo` o `null` (sin datos, corruptos o rechazados por `fromJSON`); un `Catalogo` sin productos se trata como sin caché |
| Escribir la caché | `apiService.js` (`cargarCatalogo`) | Con `FachadaStorage.guardarCatalogo()`, solo cuando la carga remota termina bien (`origen: "red"`) y con los registros válidos. Si devuelve `false`, no es un error de la carga: se sigue sin caché y se registra en consola |
| Usar el catálogo local | `apiService.js` (`cargarCatalogo`) | Importa `productosIniciales` y construye los `Producto`; es el último recurso y no puede fallar con datos del proyecto |
| Mostrar qué fuente se usó | `script.js` | Según `origen` (`red`, `cache` o `local`) |

`apiService.js` no accede a `localStorage` directamente: todo pasa por `FachadaStorage`, el módulo del Desarrollador JS Storage.

### 4.2 Matriz de errores: reintento, caché, fallback local, `ErrorApi` y mensaje

Orden de respaldo cuando la carga remota falla: **caché** (`FachadaStorage.cargarCatalogo()`, solo si existe y tiene productos) → **catálogo local** (`productosIniciales`, siempre disponible). Los textos de la columna «Mensaje» son los que muestra `script.js` en `#catalogo-mensaje`; el detalle técnico va a `console.error`. Cuando `origen` no es `"red"`, `script.js` muestra el botón «Reintentar».

**El tipo `error` de la columna «Mensaje» es un aviso visual** (advertencia por usar un respaldo), no indica que el catálogo no esté disponible: con `cache` o `local` el catálogo está disponible y los cuatro flujos funcionan (sección 2).

| Escenario | `tipo` | ¿Reintenta? | ¿Usa la caché? | ¿Usa el catálogo local? | ¿`ErrorApi`? | Mensaje al usuario |
|---|---|---|---|---|---|---|
| **Error de red** (sin conexión, CORS, fetch rechazado) o **tiempo agotado** (8 s) | `red` | Sí: 2 reintentos (500 ms y 1000 ms) | Sí, si existe | Sí, si no hay caché | Se lanza al agotar los reintentos; la captura `cargarCatalogo` | Durante los reintentos: «No pudimos conectarnos. Reintentando…» (`loading`). Al agotarlos, con caché: «No pudimos actualizar el catálogo. Mostramos la última versión guardada.»; sin caché: «No pudimos conectarnos. Mostramos el catálogo local.» (`error`) |
| **HTTP 404** (y otros 4xx) | `http` | No | Sí, si existe | Sí, si no hay caché | Se lanza de inmediato; la captura `cargarCatalogo` | Con caché: «No encontramos el catálogo. Mostramos la última versión guardada.»; sin caché: «No encontramos el catálogo. Mostramos el catálogo local.» (`error`) |
| **HTTP 500** (y otros 5xx) | `http` | Sí: igual que el error de red | Sí, si existe | Sí, si no hay caché | Se lanza al agotar los reintentos; la captura `cargarCatalogo` | Igual que el error de red |
| **JSON inválido** (el cuerpo no se puede parsear) | `formato` | No | Sí, si existe | Sí, si no hay caché | Se lanza de inmediato; la captura `cargarCatalogo` | Con caché: «El catálogo recibido no es válido. Mostramos la última versión guardada.»; sin caché: «El catálogo recibido no es válido. Mostramos el catálogo local.» (`error`) |
| **Datos con formato incorrecto** (JSON válido, pero sin `productos` o que no es un arreglo) | `formato` | No | Sí, si existe | Sí, si no hay caché | Se lanza de inmediato; la captura `cargarCatalogo` | Igual que JSON inválido |
| **Datos vacíos** (lista vacía o todos los registros inválidos) | `datos` | No | Sí, si existe | Sí, si no hay caché | Lo genera `cargarCatalogo`; lo captura ahí mismo | Con caché: «El catálogo no tiene productos disponibles. Mostramos la última versión guardada.»; sin caché: «El catálogo no tiene productos disponibles. Mostramos el catálogo local.» (`error`) |
| **Algunos registros inválidos** (el resto es válido) | — (no es un error) | No | No: se usan los registros válidos y se guardan en la caché | No | No se lanza | «Se cargaron N productos (M descartados por datos inválidos).» (`success`, `origen: "red"`) |

**Justificación de cada decisión según la fuente elegida** (JSON estático propio, del mismo origen que el sitio, sección 1):
- **Reintentos solo en red y 5xx:** son fallas que pueden ser pasajeras (conexión inestable, hosting reiniciándose). Con un archivo propio servido por el mismo origen, un reintento tiene sentido; más de 2 solo demoraría al usuario.
- **Sin reintentos en 404 y 4xx:** el archivo no está donde se espera (ruta equivocada o archivo borrado). Repetir el pedido da el mismo resultado; se pasa directo al respaldo.
- **Sin reintentos en JSON inválido, formato incorrecto y datos vacíos:** el servidor respondió, pero el contenido es el problema. Volver a pedirlo trae el mismo archivo.
- **Caché antes que el catálogo local:** la caché es la última versión que el sitio sí pudo descargar y validar (precios al día); el catálogo local es el que viene con el código y puede estar desactualizado.
- **El catálogo local siempre disponible:** al ser una fuente propia, el sitio no depende de un tercero; si falla todo, el usuario sigue pudiendo ver productos y comprar, que es lo que el negocio necesita.
- **Registros inválidos parciales no son un error:** descartar solo lo dañado mantiene el resto del catálogo disponible y evita mostrar un error por un único producto mal cargado.
- La caché no tiene vencimiento propio en este rol: se usa si existe y tiene productos. Si el Coordinador/DevOps o Storage definen una antigüedad máxima, se aplica en `cargarCatalogo` sin cambiar el contrato.

### 4.3 Validación y sanitización de lo que llega de la API

Reglas que aplica `filtrarValidos` (y que `Producto` y `Catalogo` ya exigen). Cada registro descartado queda en `descartados` con su motivo, y `filtrarValidos` **nunca lanza**.

| Regla | Detalle | Motivo registrado |
|---|---|---|
| La respuesta es un objeto con un arreglo `productos` | Si no, `ErrorApi` de tipo `formato` (sección 4.2) | — |
| Cada registro es un objeto | `null`, números, textos y arreglos se descartan | «el registro no es un objeto» |
| Tipos correctos | `codigo`, `nombre`, `categoria` y `descripcion` deben ser texto; `precio` debe ser un número (un texto como `"4401"` **no** se convierte) | «campo inválido: *campo*» |
| Campos no vacíos | Un texto vacío o solo con espacios se descarta | «campo vacío: *campo*» |
| `trim()` en los textos | Se quitan los espacios al inicio y al final (lo hace `Producto`, que guarda los valores ya recortados) | — |
| Precio válido | Finito y mayor o igual a 0 (`NaN`, `Infinity`, `null`, `undefined` y negativos se descartan; el 0 es válido, como en el modelo) | «precio inválido» |
| Códigos únicos | Se comparan **sin distinguir mayúsculas y con `trim()`**, con la misma regla (`normalizarCodigo`) que usa `Catalogo`, que lanza `RangeError` si hay repetidos. Se conserva el primero y se descartan los siguientes | «código repetido» |

La validación de duplicados se hace **antes** de armar el `Catalogo`; así un archivo con códigos repetidos nunca llega a lanzar el `RangeError` del constructor.

**Renderizado seguro con `textContent`:**
- Todo texto que viene de la API (nombre, categoría, descripción, mensajes) se inserta en el DOM con `textContent`; no se usa `innerHTML` ni `insertAdjacentHTML` con datos de la API. Así, un texto como `<img src=x onerror=...>` o `<script>...</script>` se muestra como texto literal y no se ejecuta.
- Esta regla **ya se cumple** en el código actual: `renderizarCatalogo` arma las tarjetas con `textContent` (categoría, nombre y descripción) y `script.js` no usa `innerHTML`. El rol solo debe mantenerla en lo nuevo (estados de carga, resumen y mensajes de descarte).

## 5. Integración con la arquitectura existente

- **Clases POO (`js/models/`):** `construirProductos` crea instancias de `Producto` y se arma un `Catalogo` con ellas, igual que hoy; no se modifican `Producto.js` ni `Catalogo.js`.
- **Storage (`js/utils/storage.js` y `FachadaStorage`):** al cargar con éxito desde la red, el catálogo se guarda con `FachadaStorage.guardarCatalogo()`; si la red falla, se lee con `cargarCatalogo()`. No se agregan claves nuevas ni se cambia el módulo de Thiago.
- **`script.js` sigue siendo solo eventos y DOM:** el `fetch` vive únicamente en `js/api/apiService.js`. El cambio en `script.js` es que el catálogo deja de crearse al importar el módulo y pasa a cargarse al iniciar con `await`.
  - Riesgo conocido: hoy `catalogo` es una constante que existe desde el primer instante y la suite `script.spec.js` (que abre `index.html` en un iframe) asume eso. Con la carga asíncrona, los tests tendrán que esperar a que el catálogo esté **disponible** (con cualquier `origen`) antes de buscar. Se coordina con el Tester QA/JS.
- **SweetAlert2 (Desarrollador JS Librerías Externas):** el diálogo de «Eliminar del carrito» muestra el nombre del producto; con este rol ese nombre llega siempre ya validado por `Producto`, como se acordó en su spec.
- **Estructura de archivos:**

```
api/
└── productos.json
js/
├── api/
│   └── apiService.js
├── services/
│   └── ProcesadorCatalogo.js
└── models/            # sin cambios
```

## 6. Casos de test a coordinar con Tester QA/JS

### 6.1 Casos de la API y los módulos nuevos

Para `js/test/api.spec.js` (el Tester QA/JS los escribe; este rol deja los módulos listos para ser probados con un `fetch` simulado):

Cada caso indica la **función bajo prueba**, porque no todas se comportan igual ante un error: `obtenerJson` y `obtenerCatalogoRemoto` **lanzan** `ErrorApi`; `cargarCatalogo` **nunca lo lanza**: lo captura, aplica el respaldo y lo deja en `resultado.error` (sección 4.1). Los casos con `fetch` usan dobles de prueba (`fetchFn`, `esperarFn`).

**A. Capa de red — `obtenerJson` y `obtenerCatalogoRemoto` (rechazan con `ErrorApi`)**

| # | Función bajo prueba | Caso | Resultado esperado |
|---|---|---|---|
| A1 | `obtenerJson` | Respuesta 200 con JSON válido | Resuelve con el JSON ya parseado; 1 solo intento |
| A2 | `obtenerJson` | Error HTTP 404 | Rechaza con `ErrorApi` (`tipo: "http"`, `estado: 404`), sin reintentar |
| A3 | `obtenerJson` | Error HTTP 500 | Reintenta 2 veces (3 intentos en total) y rechaza con `ErrorApi` (`tipo: "http"`, `estado: 500`) |
| A4 | `obtenerJson` | Error de red (`fetch` rechazado) | Reintenta 2 veces y rechaza con `ErrorApi` (`tipo: "red"`) |
| A5 | `obtenerJson` | Tiempo agotado | Aborta el intento y se trata como error de red: `ErrorApi` (`tipo: "red"`) con `causa` = `AbortError` |
| A6 | `obtenerJson` | El cuerpo no es JSON | Rechaza con `ErrorApi` (`tipo: "formato"`), sin reintentar |
| A7 | `obtenerCatalogoRemoto` | JSON válido pero sin `productos` o que no es un arreglo | Rechaza con `ErrorApi` (`tipo: "formato"`) |
| A8 | `obtenerCatalogoRemoto` | JSON con la estructura esperada | Resuelve con `{ version, registros }` |

**B. Orquestación — `cargarCatalogo` (nunca rechaza; devuelve `ResultadoCarga`)**

| # | Función bajo prueba | Caso | Resultado esperado |
|---|---|---|---|
| B1 | `cargarCatalogo` | Red correcta | `origen: "red"`, `error: null`; llama a `guardarCatalogo` una vez |
| B2 | `cargarCatalogo` | HTTP 404 con caché disponible | No rechaza: `origen: "cache"` y `error.tipo: "http"` |
| B3 | `cargarCatalogo` | HTTP 500 o red caída, sin caché | No rechaza: reintenta 2 veces y devuelve `origen: "local"` con el catálogo de `productosIniciales` y `error.tipo` según el caso (`http` o `red`) |
| B4 | `cargarCatalogo` | JSON inválido o estructura incorrecta | No rechaza: `origen: "cache"` o `"local"` y `error.tipo: "formato"` |
| B5 | `cargarCatalogo` | Registros inválidos mezclados con válidos | `origen: "red"`; `descartados` con M elementos; en la caché solo quedan los válidos |
| B6 | `cargarCatalogo` | Lista vacía o todos los registros inválidos | No rechaza: `origen: "cache"` o `"local"` y `error.tipo: "datos"` |
| B7 | `cargarCatalogo` | Falla de red con `alReintentar` | Llama a `alReintentar` antes de cada reintento (2 veces) |

**C. Procesamiento y pantalla**

| # | Función bajo prueba | Caso | Resultado esperado |
|---|---|---|---|
| C1 | `filtrarValidos`, `construirProductos`, `resumirCatalogo`, `agruparPorCategoria` | `map` / `filter` / `reduce` con casos normales y de borde (lista vacía, un solo elemento, categorías repetidas) | Resultados correctos |
| C2 | `script.js` (DOM) | Carga con `origen: "red"` | Mensaje `success`; tarjetas renderizadas; controles habilitados |
| C3 | `script.js` (DOM) | Carga con `origen: "cache"` o `"local"` | Mensaje `error` como advertencia y botón «Reintentar»; **el catálogo está disponible**: tarjetas renderizadas, controles habilitados y los cuatro flujos operativos |
| C4 | `script.js` (DOM) | Mientras carga y al pulsar «Reintentar» | Estado `loading` con controles deshabilitados; «Reintentar» vuelve a cargar y no inicia un segundo pedido si ya hay uno en curso |

**D. Validación y sanitización (casos de QA ampliados)**

| # | Función bajo prueba | Caso | Resultado esperado |
|---|---|---|---|
| D1 | `filtrarValidos` | **Códigos duplicados**: dos registros con el mismo código | Conserva el primero; el segundo queda en `descartados` con el motivo «código repetido»; no lanza |
| D2 | `filtrarValidos` | Duplicado con otra capitalización o con espacios (`"GUANTES-001"` y `" guantes-001 "`) | Se trata como duplicado (misma regla que `Catalogo`); el catálogo armado con los válidos no lanza `RangeError` |
| D3 | `construirProductos` | **`trim()`**: espacios al inicio y al final en código, nombre, categoría y descripción | Los `Producto` guardan los valores sin espacios |
| D4 | `filtrarValidos` | Texto vacío o solo con espacios en cualquier campo | Se descarta, con motivo «campo vacío» |
| D5 | `filtrarValidos` | **Tipos incorrectos** en los textos: número, `null`, objeto o arreglo en `codigo`, `nombre`, `categoria` o `descripcion` | Se descarta, con motivo «campo inválido» |
| D6 | `filtrarValidos` | **Tipos incorrectos** en `precio`: `"4401"` (texto), `null`, `undefined`, `NaN`, `Infinity` y negativos | Se descartan, con motivo «precio inválido»; el precio `0` es válido |
| D7 | `filtrarValidos` | Elementos que no son objetos (`null`, números, textos, arreglos) | Se descartan, con motivo «el registro no es un objeto»; no lanza |
| D8 | `script.js` (DOM) | **Renderizado seguro**: nombre o descripción con `<img src=x onerror=...>` o `<script>...</script>` | En `#resultados-catalogo` se ve el texto literal; no aparece ningún `<img>` ni `<script>` creado desde los datos y no se ejecuta ningún código (se verifica con una bandera global que el contenido intentaría modificar) |
| D9 | `cargarCatalogo` | Archivo que mezcla los casos D1 a D7 con registros válidos | `origen: "red"`; `descartados` con un elemento por cada registro inválido y sus motivos; el catálogo se arma sin lanzar y solo con los válidos |

### 6.2 Matriz mínima de los cuatro flujos

Los cuatro flujos son los de `docs/05-diagramas/01-diagrama-de-actividades/diagramas-doc.md`. Cada fila indica qué debe seguir pasando **después** de pasar el catálogo a carga asíncrona. La columna final es el único comportamiento nuevo; el resto es el comportamiento actual de `script.js`, que no debe cambiar.

| Flujo | Precondición | Acción | Resultado esperado | Verificaciones posteriores | Efecto de la carga asíncrona |
|---|---|---|---|---|---|
| **1. Búsqueda y filtrado** | Catálogo **disponible** (con `origen` `red`, `cache` o `local`; el mensaje puede ser de éxito o de advertencia, sección 2) | Escribir un texto en el buscador, o cambiar categoría, orden o precio máximo | Se renderizan solo las tarjetas que coinciden y `#catalogo-mensaje` dice «N producto(s) encontrado(s).» (o «Sin coincidencias.») | La cantidad de tarjetas en `#resultados-catalogo` es igual a N; el carrito guardado no cambia; con un precio máximo inválido se marca el control y se muestra el error sin borrar las tarjetas | Mientras el catálogo está `cargando` los controles están deshabilitados y la búsqueda no corre. Cuando queda disponible, con cualquier `origen`, se ejecuta la búsqueda inicial (`buscarYMostrarCatalogo`) |
| **2. Carrito** | Catálogo **disponible** (con cualquier `origen`) | Agregar un producto desde su tarjeta, cambiar su cantidad y luego eliminarlo | Tras agregar, el panel del carrito muestra el ítem con su subtotal y el total; tras eliminar, el carrito queda vacío | El carrito se guarda con `FachadaStorage.guardarCarrito` después de cada operación válida; cualquier cambio descarta el pago y el pedido pendientes | No hay tarjetas, y por lo tanto nada que agregar, hasta que el catálogo está disponible. Los productos agregados provienen del catálogo cargado (red, caché o local) |
| **3. Pago y cuotas** | Carrito con al menos un ítem; se pulsó «Iniciar compra» | Elegir el método de pago y, para tarjeta, las cuotas | `#condiciones-pago` muestra total original, recargo, interés, total financiado y valor de cuota, calculados con los precios del carrito | El carrito no se modifica; no se guarda ningún pedido; con «Cancelar pago» se ocultan pago y confirmación y se conservan los productos | No depende del `fetch`. Los precios usados son los del catálogo cargado en ese momento |
| **4. Resumen y confirmación** | Condiciones de pago calculadas y datos del cliente válidos (nombre, correo, dirección) | Confirmar el pedido (y, en otro caso, cancelarlo) | Al confirmar: «Pedido confirmado: *número*» y «La operacion se realizo correctamente.»; al cancelar se conservan el carrito y las condiciones de pago | Al confirmar: el carrito queda vacío en pantalla y en el storage, se guarda el pedido en el historial, la secuencia de pedidos aumenta en 1 y la sección de pago se oculta | No hace ningún `fetch`: la confirmación no puede quedar bloqueada por la red ni por el estado del catálogo |

Verificaciones transversales de la matriz (para cada flujo):
- No se llama a `fetch` fuera de `apiService.js`.
- Con la red caída (respaldo `cache` o `local`), el mensaje es de advertencia pero el catálogo está disponible: los cuatro flujos se completan igual que con `origen: "red"`.
- La carga inicial no deja el catálogo vacío en ningún caso.

### 6.3 Comportamientos a preservar (verificaciones de regresión)

La integración de `fetch` no debe cambiar el comportamiento de los cuatro flujos existentes. Esta sección fija **qué se mantiene**, en términos generales; los casos de prueba específicos se definen después, en coordinación con el Tester QA/JS, a partir de la matriz 6.2.

| Flujo | Comportamiento general que debe mantenerse después de la integración de `fetch` |
|---|---|
| **1. Búsqueda y filtrado** | Los criterios de texto, categoría y precio máximo siguen filtrando; el orden sigue funcionando; un criterio inválido sigue mostrando su error; el mensaje con la cantidad de resultados (o «Sin coincidencias») se mantiene; la selección de categoría desde el menú sigue actualizando el catálogo. |
| **2. Carrito** | Siguen funcionando agregar, cambiar la cantidad (con su validación) y eliminar productos; subtotales y total se recalculan; el carrito se sigue guardando con `FachadaStorage`; cualquier cambio del carrito sigue descartando el pago y el pedido pendientes; «Iniciar compra» sigue exigiendo al menos un ítem. |
| **3. Pago y cuotas** | Siguen la selección del método de pago y de las cuotas para tarjeta; el cálculo de condiciones (total original, recargo, interés, total financiado y valor de cuota) no cambia; «Cancelar pago» sigue conservando el carrito. |
| **4. Resumen y confirmación** | Siguen la validación de los datos del cliente con errores junto a cada control; el resumen del pedido; la confirmación que genera el número de pedido y vacía el carrito y el pago; y la cancelación, que conserva el carrito y las condiciones de pago. |

Regla común: la carga asíncrona **solo cambia cuándo está disponible el catálogo** (y desde qué fuente), no las reglas de ningún flujo. Si algo de esta tabla deja de cumplirse, es una regresión y se reporta como issue al rol correspondiente.

Los tres Test Cases de Lighthouse (baseline, post-fetch y post-librería) son responsabilidad del Tester QA/JS. De este rol dependen dos cosas: el baseline debe medirse **antes** de integrar el fetch, y la carga asíncrona no debe empeorar el rendimiento (umbral ≥ 95).

## 7. Criterios de aceptación

- [X] `api/productos.json` con los 9 productos del proyecto, sin cambios de códigos ni precios.
- [X] `js/api/apiService.js` implementado con `fetch`, `async/await` y `try/catch`, documentado con JSDoc.
- [X] El `fetch` está solo en `apiService.js`; `script.js` no llama a `fetch` directamente.
- [X] Los tres estados visuales (loading / success / error) se ven en la interfaz, con `aria-busy` y mensajes en `#catalogo-mensaje`, y se distingue la disponibilidad del catálogo del mensaje: con un respaldo (`cache` o `local`) se muestra la advertencia y los cuatro flujos siguen funcionando.
- [X] Manejo de errores completo: red, HTTP 4xx/5xx, formato inválido y datos inválidos, con mensajes amigables (sin detalles técnicos en pantalla).
- [X] Reintentos con espera creciente (máx. 2) y tiempo límite de 8 s por intento.
- [X] Fallbacks funcionando: caché en `localStorage` y luego `productosIniciales`.
- [X] `map`, `filter` y `reduce` aplicados a la colección en `ProcesadorCatalogo.js`.
- [X] Datos validados y sanitizados; el contenido de la API se inserta con `textContent`.
- [X] Datos integrados al DOM dinámicamente y guardados con `FachadaStorage`.
- [X] Casos de test coordinados con el Tester QA/JS (sección 6).
- [X] Casos de QA de validación y sanitización (códigos duplicados, `trim()`, tipos incorrectos y renderizado seguro con `textContent`) definidos en 6.1 D y coordinados con el Tester QA/JS.
- [X] Comportamientos de los cuatro flujos preservados (sección 6.3), con sus casos específicos definidos junto al Tester QA/JS.
- [X] Issues respondidas, PR a `develop` revisada por el Coordinador/DevOps y línea en `changelog.md` con link a la PR y a la issue.

## 8. Herramientas y coordinación

**Herramienta de IA:** Claude (Anthropic), con este archivo, `js/script.js`, `js/models/`, `js/services/FachadaStorage.js` e `index.html` como contexto. Se registran el prompt exacto y los ajustes manuales en la sección AT CLOSE.

**Coordinación:**
- **Tester QA/JS:** `api.spec.js`, actualización de `script.spec.js` (carga asíncrona) y Lighthouse. Se le avisa cuándo está lista la rama para el Test Case 2.
- **Desarrollador JS Librerías Externas:** el nombre de producto que muestra su diálogo llega validado por `Producto`.
- **Coordinador/DevOps:** revisión de la PR, `changelog.md` y orden de integración a `develop`.

---

 AT CLOSE — Se completa al cerrar la tarea (evidencia)

**PR de implementación:** #217 (`feature/dev-async-fetch-api-implementacion` → `develop`, mergeada). **Issue del spec:** #210. **PR de rendimiento (issue de Lighthouse):** #224 (`fix/lighthouse-rendimiento-fetch` → `develop`), asociada a la issue #212.

## 1. Prompt exacto utilizado y ajustes manuales realizados

**Prompts exactos** (cada uno en su archivo de `docs/02-prompts/`):
- `prompts-9.md`, `prompts-10.md` y `prompts-11.md`: generación del spec y correcciones de su revisión.
- `prompts-12.md`: implementación del rol (código, pruebas y entrega).
- `prompts-14.md`: correcciones de la code review de la PR de implementación (RC01 y RC02).
- `prompts-15.md`: corrección RC03 de la code review (ofertas independientes con datos parciales).
- `prompts-16.md`: tarea de rendimiento de la issue de Lighthouse (CLS y recursos).
- `prompts-17.md`: correcciones de la revisión técnica de la PR #224 (auditoría de Lighthouse, trazabilidad y pruebas con evidencia).

**Ajustes manuales realizados:** _PENDIENTE (los completa Alan: lo que cambió a mano antes de commitear; si no hubo, "ninguna")._

## 2. Resumen de la integración con las clases POO y con Storage

- **Clases POO:** `construirProductos` crea instancias de `Producto` y `cargarCatalogo` arma un `Catalogo` con ellas, igual que antes. `Producto.js` y `Catalogo.js` no se modificaron. Los códigos repetidos se detectan antes de armar el `Catalogo` con `normalizarCodigo` (la misma regla que usa `Catalogo`), porque `Catalogo` lanza `RangeError` si recibe duplicados.
- **Storage:** con la red funcionando, el catálogo (solo los registros válidos) se guarda con `FachadaStorage.guardarCatalogo()`; si la red falla, se lee con `FachadaStorage.cargarCatalogo()` y, si no hay caché usable, se usa `productosIniciales`. No se agregaron claves ni se tocaron `storage.js` ni `FachadaStorage.js`. Si no se puede guardar la caché, se registra en `console.error` y la carga continúa.
- **Arquitectura:** `fetch` vive solo en `js/api/apiService.js`, que no toca el DOM. `ProcesadorCatalogo.js` son funciones puras (`map`, `filter`, `reduce`). `script.js` sigue siendo eventos y DOM: pide el catálogo con `await cargarCatalogo()`, muestra los estados con `mostrarMensaje()` y marca `#catalogo[data-catalogo]` (`cargando` / `disponible`) para distinguir la disponibilidad del mensaje. Con caché o catálogo local el catálogo queda disponible y los cuatro flujos funcionan. Todo texto de la API se inserta con `textContent`; `script.js` no usa `innerHTML`.
- **Reintentos:** solo para red, tiempo agotado y HTTP 500–599 (2 reintentos, espera de 500 y 1000 ms). Los 4xx, los formatos inválidos y los datos inválidos no se reintentan.
- **Desvíos respecto del spec:** opción extra `url` en `obtenerCatalogoRemoto`; `version` toma el valor 1 si el JSON no trae una versión numérica; atributos `data-catalogo` / `data-origen` en `#catalogo` y `aria-busy` en `#resultados-catalogo` como puntos de enganche para tests; el mensaje de carga se muestra después de la búsqueda inicial y reemplaza al «N producto(s) encontrado(s).» del primer renderizado; las advertencias de respaldo usan el tipo `error` de `mostrarMensaje()` (no existe un tipo «advertencia»); si las ofertas no se pueden calcular (falta un producto promocionado o su precio no es válido) se omiten y los productos promocionados que sí están se muestran sin imagen ni precio anterior, porque `ServicioOfertas` es «todo o nada» y no se modificó; un código HTTP fuera de 4xx y 5xx (por ejemplo 600) no se reintenta y muestra el mensaje de «No encontramos el catálogo», porque el spec solo define la matriz para 4xx y 5xx.

### Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Suites existentes (models, storage, services, script) en Chromium con Jasmine | 441 specs, 0 fallos (antes y después de las correcciones RC02 y RC03; el total actual de `develop` con las suites del Tester es 501) |
| Playwright (Chromium): éxito, 404, 500, red caída con y sin caché, JSON inválido, estructura incorrecta (3 variantes), registros inválidos parciales, todos inválidos, lista vacía, estado de carga, «Reintentar» con un solo pedido en vuelo, mensaje durante los reintentos, texto de la API sin ejecutarse como HTML, y búsqueda, carrito, pago y confirmación con origen red, caché y local | 35 comprobaciones, todas coinciden con lo esperado |
| Reintentos por código HTTP (corrección RC02), en la página real: 500, 503, 599 / 404, 600 | 500, 503 y 599: 3 pedidos; 404 y 600: 1 pedido |
| Reintentos por código HTTP con `fetchFn` de prueba: 301, 404, 499, 500, 599, 600 | 500 y 599: 3 pedidos; 301, 404, 499 y 600: 1 pedido |
| Catálogo parcial (corrección RC03), Playwright: `AMOLADORA-001` con precio inválido, falta cada código promocional, precios iguales o mayores al anterior de la oferta, tres ofertas presentes con otro producto inválido, origen caché con catálogo parcial, «Reintentar» de catálogo completo a parcial y control completo; con el catálogo parcial, búsqueda, carrito, pago y confirmación | 12 comprobaciones, todas coinciden (antes de la corrección, el caso de `AMOLADORA-001` fallaba: 0 tarjetas y «No pudimos mostrar el catálogo») |
| Rendimiento (issue de Lighthouse), Chromium con Playwright, red 1,6 Mbps / 150 ms y CPU 4× más lenta, 3 corridas por perfil: CLS en escritorio, tablet, móvil, ventana chica y maximizada, antes y después | `develop` sin cambios: 0,149 / **0,462** / 0,666 / 0,178 / 0,077. `develop` + rama de Angel (#213): 0 / 0,140 / 0 / 0 / 0. Solo la rama de esta tarea: 0,149 / 0,003 / 0,666 / 0,178 / 0,077. Combinada (#213 + esta tarea): 0 / 0,003 / 0 / 0 / 0. Salidas y evidencias documentadas en [TC-15](../../04-testing/test-case-15-lighthouse.md) (se corrigió el valor de tablet de `develop`, informado antes como 0,003) |
| Elemento LCP medido con `PerformanceObserver` | `bienvenido2.png` (escritorio) y `bienvenido1.png` (móvil) |
| Lighthouse en Chrome DevTools, ejecutado por Alan el 27/11/2026 (alrededor de las 15:01) sobre la rama de esta tarea **sola**, sin #213 | Performance 86, Accessibility 100, Best Practices 100, SEO 100. No alcanza el umbral de 95. Commit, versiones, Los resultados y las limitaciones se documentan en [TC-14](../../04-testing/test-case-14-lighthouse.md)._ |
| Suites completas en `develop` y en la rama de rendimiento (incluyen `api.spec.js` y `library.spec.js` del Tester QA/JS) | 501 specs, 1 fallo y 3 pendientes en `develop`, en la rama y en la combinación local con #213. El fallo es el mismo en las tres: la prueba con SweetAlert2 real necesita el CDN, que no es accesible desde el entorno de pruebas. commits probados y salidas completas documentados en [TC-15](../../04-testing/test-case-15-lighthouse.md) |
| Módulos en el navegador: tiempo límite (50 ms), reintentos con espera creciente, no reintento en 404, `ErrorApi` con tipo inválido, `cargarCatalogo` sin rechazos, reglas de `ProcesadorCatalogo` | Coincide con lo esperado |

### No verificado

- Cobertura de código (no se midió).
- Puntaje de Performance de Lighthouse de la versión combinada (rama + #213): no se midió. La auditoría de Alan (86) fue sobre la rama sola y Claude no puede ejecutar Lighthouse en su entorno de pruebas (sin acceso al CDN). La verificación final con Lighthouse sobre `develop` actualizado le corresponde al Tester QA/JS.
- Efecto en el puntaje de las propuestas de `PROPUESTAS-RENDIMIENTO.md` (no aplicadas).
- Origen local con catálogo parcial: no aplica, porque el catálogo local siempre trae los tres productos promocionados.
- Otros navegadores: solo se probó en Chromium.
- Tiempo límite real de 8 s: se probó con 50 ms. Los errores 4xx y 5xx se simularon interceptando el pedido; no se probó contra un servidor real caído.
- `api.spec.js` y `library.spec.js`: son del Tester QA/JS y no se crearon.

## 3. Issues respondidas y su resolución

- **Issue #210** (spec del rol): se resolvió con la PR #211 (spec, mergeada) y esta implementación se entregó en la PR #217. Respuesta registrada en la issue: _PENDIENTE (la completa Alan)._
- **Comentarios de revisión de la PR #211** (3 + 2 + 1 de Angel y 3 de la revisión con IA): resueltos en el spec antes del merge.
- **Code review de la PR de implementación** (decisión: REQUEST CHANGES; hallazgos RC01 y RC02, y después RC03):
  - **RC01 (AT CLOSE incompleto y con secciones duplicadas):** se reemplaza la sección completa por este único cierre, con las pruebas ejecutadas separadas de las no verificadas. Los dos datos que dependen de Alan (ajustes manuales y respuesta en la issue) figuran como pendientes hasta que los complete.
  - **RC02 (reintento de códigos fuera de 5xx):** corregido. La condición pasó de `estado >= 500` a `estado >= 500 && estado < 600` en `apiService.js` y en `describirCarga()` de `script.js`. Verificado en el navegador (ver «Pruebas ejecutadas»).
  - **RC03 (una respuesta parcialmente válida impedía renderizar todo el catálogo):** corregido solo en `js/script.js`. `ServicioOfertas.obtenerOfertas()` lanza una excepción si falta uno de sus tres productos promocionados o su precio no es válido, y se llamaba tanto en `renderizarOfertas()` como en `renderizarCatalogo()`. Ahora las ofertas se calculan una vez por carga en `actualizarOfertasVigentes()`: si fallan, se omiten (sección de ofertas vacía, detalle en `console.error`) y el catálogo principal se muestra igual. Verificado en el navegador (ver «Pruebas ejecutadas»). Limitación: cuando las ofertas fallan, los productos promocionados presentes se muestran sin imagen ni precio anterior; mostrarlos requeriría cambiar `ServicioOfertas` (de otro rol) y queda como propuesta.
- **Issue de Lighthouse (TC-11, TC-12 y TC-13), asignada al rol por indicación del coordinador:** se corrigió lo de bajo riesgo que corresponde a la carga asíncrona. (1) CLS: con la rama `fix/layout-shift-cls` de Angel (#213) el CLS queda en 0 en escritorio y móvil, pero en tablet queda en 0,140 (en `develop` es 0,462) porque la reserva de 308 px no alcanza para las 2 columnas (~600 px); se agregó una regla para tablet (600 px) que lo deja en 0,003. Se probó reservar espacio también para el listado del catálogo, la tabla y el mensaje de carga y la medición no mostró un beneficio, por lo que no se incluyó. (2) LCP: `fetchpriority="high"` y `width`/`height` en las dos imágenes de bienvenida (son el elemento LCP medido) y `loading="lazy"` en las imágenes del listado. (3) Propuestas sin aplicar, con estimaciones: pasar las imágenes usadas a WebP (de 925.602 a 113.466 bytes), minificar CSS y JS, carga a pedido de SweetAlert2 (rol de Librerías Externas) y revisar la caché (depende del servidor). La issue sigue abierta hasta que el Tester QA/JS verifique con una nueva auditoría sobre `develop` actualizado.
- **Revisión técnica de la PR #224 (issue #212):** RC01 (sin auditoría posterior a las correcciones): se documentó la auditoría sobre la rama sola (Performance 86, no alcanza el 95) y quedan pendientes la de la combinación con #213 y la verificación del Tester QA/JS; **Estado final de la Issue #212:** cerrada, con la corrección implementada y validada.. RC02 (trazabilidad): descripción de la PR vinculada a #212 y línea en `changelog.md`. RC03 (pruebas sin evidencia verificable): Commits probados y salidas completas documentados en [TC-15](../../04-testing/test-case-15-lighthouse.md); el único fallo es idéntico en `develop` sin cambios.
- **Continuación de la PR #224 (27/11/2026):** por una situación personal de Alan, la PR la continuó @Piastrellini, según lo registrado por el Coordinador/DevOps. Cambios: (1) se quitó la reserva de tablet de 600 px, porque la PR #223 ya reserva 615 px para el mismo rango y, combinadas, la de esta PR la pisaba (CLS 0,002–0,003 en tablet); (2) las imágenes de bienvenida pasaron a WebP (404 KB → 57 KB y 365 KB → 47 KB); (3) se completaron los datos pendientes de los prompts 14 a 17. Auditoría final sobre el commit `d2ca89d` (esta rama con `develop`, que incluye la #223), Lighthouse Navigation/Desktop, 3 corridas: **Performance 100**, Accessibility, Best Practices y SEO 100, FCP 0,5–0,6 s, **LCP 0,7 s**, TBT 0 ms, **CLS 0**. Suite completa en un equipo con internet: 501 specs, 0 failures. Detalle de las auditorías Lighthouse en [TC-14](../../04-testing/test-case-14-lighthouse.md) y de las pruebas de regresión en [TC-15](../../04-testing/test-case-15-lighthouse.md).
- **Pendiente de otros roles:** `api.spec.js` y `library.spec.js` (Tester QA/JS), a quien se le avisaron los cambios en `script.spec.js` descritos en la PR #217 (confirmar con el Tester QA/JS).


---

## Corrección RC1 — Centralización del catálogo

**Fecha:** 29/11/2026.

**Responsable:** Coordinador/DevOps — @angelgc9107-lgtm.

**Rama:** `fix/centralizacion-catalogo` → `release/segundo-parcial`.

### 1. Objetivo y justificación

La observación RC1 del docente identifica la existencia de
múltiples fuentes estáticas de datos de productos en el código
de producción:

- `api/productos.json`: fuente principal del catálogo.
- `js/data/productosIniciales.js`: catálogo local de respaldo.
- `js/data/imagenesCatalogo.js`: mapa de imágenes por código.
- `js/services/ServicioOfertas.js`: configuración estática
  de productos promocionados.

Para cumplir con la consigna del Segundo Parcial, se
centralizaron los registros y atributos de los productos
en `api/productos.json`, consumido de forma asíncrona
mediante Fetch API.

### 2. Alcance de la corrección

- Centralizar los datos de los productos en una única
  fuente estática.
- Incorporar los atributos `imagen` y `precioAnterior`
  al contrato de datos y al modelo `Producto`.
- Eliminar las fuentes estáticas duplicadas.
- Generar las ofertas dinámicamente desde el catálogo.
- Conservar el fallback mediante caché.
- Implementar el estado de catálogo no disponible cuando
  falla Fetch y no existe una caché válida.
- Mantener la política de reintentos y timeout.
- Preservar la separación de responsabilidades.
- Adaptar y ampliar las pruebas automatizadas.
- Verificar que no se produzcan regresiones en los cuatro
  flujos funcionales de la aplicación.

Esta corrección actualiza las decisiones técnicas de la
implementación original, sin modificar sus registros
históricos de planificación y ejecución.

### 3. Contrato de datos actualizado

El archivo `api/productos.json` constituye la única fuente
estática de registros y atributos del catálogo.

Se conserva la estructura general del JSON, incorporando
los atributos `imagen` y `precioAnterior`.

#### Estructura de los productos

| Atributo | Tipo | Validación |
|---|---|---|
| `codigo` | `string` | Obligatorio, no vacío y único dentro del catálogo. |
| `nombre` | `string` | Obligatorio y no vacío. |
| `categoria` | `string` | Obligatorio y no vacío. |
| `descripcion` | `string` | Obligatorio y no vacío. |
| `precio` | `number` | Número finito, mayor o igual a cero. |
| `precioAnterior` | `number` o `null` | Número finito, mayor o igual a cero, o `null` si no corresponde. |
| `imagen` | `string` o `null` | Ruta relativa válida dentro de `assets/images/` o `null` si no corresponde. |

#### Ejemplo ilustrativo de la estructura JSON

```json
{
  "version": 1,
  "productos": [
    {
      "codigo": "MARTILLO-001",
      "nombre": "Martillo galponero",
      "categoria": "Herramientas manuales",
      "descripcion": "Descripción del producto",
      "precio": 16000,
      "precioAnterior": 25000,
      "imagen": "assets/images/martillo-galponero.png"
    }
  ]
}
```

#### Reglas de integración

- Se conservan los nueve productos originales, sus códigos y precios.
- El modelo `Producto` valida los nuevos atributos.
- Los métodos `toJSON()` y `fromJSON()` permiten conservar
  los atributos durante las operaciones de persistencia.
- Los registros anteriores que no contienen `imagen` o
  `precioAnterior` se recuperan con dichos atributos en `null`.
- `ServicioOfertas` considera que un producto está en oferta
  cuando `precioAnterior` no es `null` y es mayor que `precio`.
- El controlador utiliza los atributos del catálogo para
  renderizar las imágenes y los precios correspondientes.

No se mantienen mapas de imágenes, listas de ofertas ni
catálogos estáticos de respaldo en el código de producción.

### 4. Contrato actualizado de `apiService.js`

Se conserva la función pública `cargarCatalogo(opciones?)`,
responsable de gestionar la carga asíncrona, el manejo de
errores, los reintentos y el fallback mediante caché.

#### ResultadoCarga

| Campo | Tipo | Descripción |
|---|---|---|
| `catalogo` | `Catalogo` o `null` | Catálogo disponible o ausencia de datos válidos. |
| `origen` | `"red"`, `"cache"` o `"ninguno"` | Origen de los datos del catálogo. |
| `descartados` | `Array<{ indice, motivo }>` | Registros inválidos descartados durante el procesamiento. |
| `resumen` | `{ total, porCategoria, precioMinimo, precioMaximo }` | Resumen de los productos disponibles. |
| `error` | `ErrorApi` o `null` | Error que impidió completar la carga remota, si corresponde. |

#### Orígenes posibles

| Origen | Catálogo | Descripción |
|---|---|---|
| `red` | Instancia de `Catalogo` | Datos obtenidos correctamente mediante Fetch. |
| `cache` | Instancia de `Catalogo` | Datos recuperados desde una carga exitosa anterior. |
| `ninguno` | `null` | Fetch falló y no existe una caché válida. |

Cuando el origen es `ninguno`, el resumen contiene:

- `total`: 0.
- `porCategoria`: objeto vacío.
- `precioMinimo`: `null`.
- `precioMaximo`: `null`.

#### Comportamiento del servicio

- Conserva las exportaciones públicas existentes.
- Conserva las opciones de configuración de Fetch.
- Gestiona los errores de carga mediante `ErrorApi`.
- Mantiene los reintentos y el timeout establecidos.
- Accede a la caché mediante `FachadaStorage`.
- No manipula el DOM ni accede directamente a `localStorage`.
- No importa registros estáticos de productos.

El controlador interpreta el resultado de `cargarCatalogo()`
para determinar la disponibilidad del catálogo y actualizar
los estados de la interfaz.

El origen `local` queda eliminado del contrato vigente.
El fallback mediante caché se conserva.

### 5. Estados de disponibilidad del catálogo

Se mantiene la separación entre la disponibilidad del catálogo
y el estado visual del mensaje mostrado al usuario.

| Situación | Disponibilidad | Estado visual | Comportamiento de la interfaz |
|---|---|---|---|
| Carga en curso | `cargando` | `loading` | Indicador de carga visible y controles de búsqueda y filtrado deshabilitados. |
| Carga exitosa mediante Fetch | `disponible` | `success` | Catálogo, ofertas y tabla de precios renderizados. Controles habilitados. |
| Recuperación mediante caché | `disponible` | `error` (advertencia) | Datos recuperados desde la caché, controles habilitados y opción de reintentar. |
| Error sin caché válida | `no-disponible` | `error` | Catálogo, ofertas y tabla de precios vacíos. Controles deshabilitados y opción de reintentar. |

#### Comportamiento del controlador

- `data-catalogo` representa el estado de disponibilidad.
- `data-origen` identifica el origen de los datos:
  `red`, `cache` o `ninguno`.
- `aria-busy` permanece activo mientras se realiza la carga.
- El botón «Reintentar» permite solicitar nuevamente el catálogo.
- Se conserva la restricción de una única solicitud en curso.
- La búsqueda inicial se ejecuta únicamente cuando existe
  un catálogo disponible.
- Ante la ausencia de un catálogo válido, se limpian los
  resultados, las ofertas, la tabla de precios y las categorías.
- La indisponibilidad del catálogo no elimina los productos
  previamente incorporados al carrito.

La recuperación exitosa mediante un reintento permite
restablecer el catálogo y habilitar nuevamente los controles
de búsqueda y filtrado.

La lógica de carga y recuperación permanece en `apiService.js`,
mientras que el controlador gestiona los estados visuales,
los eventos y la manipulación del DOM.

### 6. Matriz actualizada de errores y fallback

Ante un error de carga remota, `apiService.js` intenta
recuperar el catálogo mediante `FachadaStorage.cargarCatalogo()`.

Si no existe una caché válida con productos, devuelve
`catalogo: null` y `origen: "ninguno"`.

| Escenario | Tipo de error | Reintentos | Con caché válida | Sin caché válida |
|---|---|---|---|---|
| Error de red | `red` | 2 | `cache` | `ninguno` |
| Timeout | `red` | 2 | `cache` | `ninguno` |
| HTTP 4xx | `http` | No | `cache` | `ninguno` |
| HTTP 5xx | `http` | 2 | `cache` | `ninguno` |
| JSON inválido | `formato` | No | `cache` | `ninguno` |
| Estructura incorrecta | `formato` | No | `cache` | `ninguno` |
| Catálogo vacío o sin registros válidos | `datos` | No | `cache` | `ninguno` |
| Registros válidos e inválidos mezclados | Sin error de carga | No | `red` | `red` |

#### Política de reintentos

- Máximo de dos reintentos adicionales.
- Tres intentos en total para errores recuperables.
- Espera de 500 ms antes del primer reintento.
- Espera de 1000 ms antes del segundo reintento.
- Timeout de 8000 ms por intento.
- Los errores de formato, datos inválidos y respuestas HTTP
  4xx no generan reintentos.

#### Mensajes al usuario

| Escenario | Mensaje base |
|---|---|
| Error de red o HTTP 5xx con caché | No pudimos actualizar el catálogo. |
| Error de red o HTTP 5xx sin caché | No pudimos conectarnos. |
| Error HTTP 4xx | No encontramos el catálogo. |
| Error de formato | El catálogo recibido no es válido. |
| Error de datos | El catálogo no tiene productos disponibles. |

Según el resultado de la recuperación, se agrega:

- Con caché válida: «Mostramos la última versión guardada.»
- Sin caché válida: «No hay un catálogo disponible. Intentá nuevamente más tarde.»

#### Reglas del fallback mediante caché

- La caché se actualiza después de una carga remota exitosa.
- Se almacenan únicamente los registros válidos.
- Se conservan todos los atributos de los productos,
  incluyendo `imagen` y `precioAnterior`.
- Las cachés corruptas, inválidas o vacías se descartan.
- Si falla la escritura de la caché, el catálogo obtenido
  mediante Fetch continúa disponible.
- Se conserva la política original de caché sin vencimiento.
- No se utiliza ningún catálogo estático adicional.

#### Justificación de la modificación

La eliminación del fallback estático evita la duplicación
de registros y atributos de productos en el código de producción.

Se conserva la recuperación mediante caché como mecanismo
de respaldo, utilizando los datos obtenidos y validados
en una carga anterior.

Cuando no existe una caché válida, la aplicación informa
la indisponibilidad del catálogo y permite reintentar
la solicitud.

### 7. Separación de responsabilidades actualizada

La corrección RC1 conserva la arquitectura por capas
y centraliza los datos del catálogo sin trasladar lógica
de negocio al controlador.

| Archivo | Responsabilidad |
|---|---|
| `api/productos.json` | Única fuente estática de registros y atributos de los productos. |
| `js/api/apiService.js` | Carga asíncrona, manejo de errores, timeout, reintentos y fallback mediante caché. |
| `js/models/Producto.js` | Validación de los atributos del producto, incluyendo `imagen` y `precioAnterior`, y serialización de datos. |
| `js/models/Catalogo.js` | Administración de la colección de productos, búsqueda y filtrado. |
| `js/services/ProcesadorCatalogo.js` | Validación, normalización, construcción y procesamiento de los registros recibidos mediante `map`, `filter` y `reduce`. |
| `js/services/ServicioOfertas.js` | Generación dinámica de ofertas a partir de los atributos de los productos del catálogo. |
| `js/services/FachadaStorage.js` | Intermediario para las operaciones de persistencia y recuperación de datos. |
| `js/utils/storage.js` | Abstracción de Web Storage y operaciones de serialización y restauración. |
| `js/script.js` | Orquestación de modelos y servicios, manejo de eventos, estados visuales y manipulación del DOM. |

#### Reglas de arquitectura

- Los registros y atributos estáticos de los productos
  se mantienen exclusivamente en `api/productos.json`.
- `apiService.js` concentra las solicitudes Fetch del catálogo.
- Los modelos y servicios no manipulan el DOM.
- `ServicioOfertas` no contiene códigos, precios ni imágenes
  de productos predefinidos.
- El controlador no incorpora reglas de negocio ni accede
  directamente a Web Storage.
- La persistencia conserva todos los atributos del producto.
- Las funciones de procesamiento mediante `map`, `filter`
  y `reduce` mantienen su separación respecto del controlador.

#### Módulos de datos eliminados

- `js/data/productosIniciales.js`.
- `js/data/imagenesCatalogo.js`.

Las responsabilidades de estos módulos quedan cubiertas
por los datos centralizados en `api/productos.json`,
sin incorporar nuevas fuentes estáticas duplicadas.

### 8. Pruebas y criterios de aceptación de la RC1

Se adaptaron las pruebas automatizadas existentes y se
incorporaron nuevos casos para verificar el contrato
actualizado del catálogo.

#### Resultados de las pruebas automatizadas

| Suite | Specs | Failures |
|---|---:|---:|
| `models.spec.js` | 100 | 0 |
| `storage.spec.js` | 192 | 0 |
| `services.spec.js` | 54 | 0 |
| `api.spec.js` | 26 | 0 |
| `library.spec.js` | 9 | 0 |
| `script.spec.js` | 144 | 0 |
| **Total** | **525** | **0** |

- Resultado anterior: 501 specs, 0 failures.
- Nuevas pruebas incorporadas: 24.
- Resultado de regresión: 525 specs, 0 failures.

#### Verificación funcional de los cuatro flujos

| Flujo | Comportamiento verificado | Resultado |
|---|---|---|
| Búsqueda y filtrado | Búsqueda por texto, categoría y ordenamiento por precio. | PASS |
| Carrito | Incorporación de productos, actualización de cantidades y cálculo del total. | PASS |
| Pago y cuotas | Selección del método de pago, cálculo de recargos y cuotas. | PASS |
| Resumen y confirmación | Generación del resumen, confirmación, numeración y persistencia del pedido. | PASS |

La regresión funcional se realizó con el catálogo disponible.
Adicionalmente, se verificó la conservación del carrito
existente ante la indisponibilidad del catálogo.

#### Criterios de aceptación de la RC1

- [x] `api/productos.json` como única fuente estática de datos.
- [x] Conservación de los nueve productos y sus precios originales.
- [x] Incorporación de `imagen` y `precioAnterior`.
- [x] Validación y serialización de los nuevos atributos.
- [x] Generación dinámica de ofertas sin datos predefinidos.
- [x] Eliminación de fuentes estáticas duplicadas.
- [x] Carga asíncrona mediante Fetch API.
- [x] Fallback mediante caché válida.
- [x] Estado de catálogo no disponible ante ausencia de caché.
- [x] Recuperación de la interfaz mediante reintento.
- [x] Conservación de la política de reintentos y timeout.
- [x] Compatibilidad con registros almacenados anteriormente.
- [x] Conservación del carrito ante errores de carga.
- [x] Separación de responsabilidades entre las capas.
- [x] Adaptación y ampliación de las pruebas automatizadas.
- [x] Regresión de los cuatro flujos funcionales.
- [x] Suite completa sin pruebas fallidas.

#### Documentación y evidencias

- [Documentación de testing con Jasmine](../../../js/test/testing-doc.md).
- [Pruebas automatizadas](../../../js/test/).
- [Capturas de ejecución](../../../js/test/capturas/).
- [README del proyecto](../../../README.md).

Las métricas de cobertura V8 y las auditorías Lighthouse
anteriores se conservan como evidencia histórica y no
constituyen nuevas mediciones de la RC1.