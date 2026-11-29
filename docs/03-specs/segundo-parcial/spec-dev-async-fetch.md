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

> **Actualización — RC1 y RC9 del Segundo Parcial:** mediante RC1 se centralizaron los datos del catálogo y se actualizaron el contrato de datos, la estrategia de fallback y los estados de disponibilidad.
>
> Mediante RC9 se actualizaron las secciones BEFORE y AT CLOSE para asegurar su consistencia con el contrato vigente, conservando los prompts originales, la trazabilidad de las decisiones técnicas y las evidencias históricas de las pruebas ejecutadas.
>
> El alcance de la corrección funcional y sus resultados se documentan en el apartado [Corrección RC1 — Centralización del catálogo](#corrección-rc1--centralización-del-catálogo).

---

# BEFORE — Se completa antes de escribir código

## 1. Selección y justificación de la fuente de datos

El catálogo utiliza `api/productos.json` como única fuente
estática de datos de los productos. La información se obtiene
de forma asíncrona mediante Fetch API. Como resultado de la corrección RC1, se eliminaron las fuentes
estáticas duplicadas del código de producción. Ante un error
de carga remota, se utiliza una caché válida de una carga
anterior. Si no existe una caché válida, el catálogo queda
en estado no disponible y se permite reintentar la solicitud.

| Opción | Ventajas | Riesgos |
|---|---|---|
| **A. JSON estático propio** (`api/productos.json`) | Los 9 productos son de ferretería y reales del proyecto. Mismo origen que el sitio: sin CORS, sin límites de uso, sin claves y sin depender de un tercero. Funciona en GitHub Pages. Es la opción que la consigna admite expresamente. | No hay servidor: no se puede probar un `POST`. Con `file://` el navegador bloquea `fetch` (hay que servir por HTTP, igual que ya se hace con el runner de Jasmine). |
| B. FakeStoreAPI | Es una API real, con productos y precios. | Sus productos son ropa, joyas y electrónica: no coinciden con una ferretería ni con las categorías del sitio. Servicio gratuito de terceros: puede caer o cambiar. Dependencia externa que se suma al rendimiento medido con Lighthouse. |
| C. JSONPlaceholder | Muy estable y muy usada en ejemplos. | Devuelve publicaciones y usuarios, no productos. Habría que traducir datos que no tienen sentido en este dominio. |
| D. MockAPI | Permite crear un recurso propio con el esquema que se quiera. | Exige cuenta y un proyecto externo; la URL pasa a depender de un tercero y de su plan gratuito. |

**Decisión: opción A.** Es la única que mantiene el dominio de la ferretería, no agrega puntos de falla fuera del repositorio y deja las pruebas del Tester QA/JS reproducibles (se simula `fetch` o se sirve el mismo archivo). El riesgo de que no sea una "API real" se compensa con que el consumo es un `fetch` HTTP verdadero (códigos de estado, JSON, errores de red), igual que con cualquier API.

**Contrato de datos** (`api/productos.json`): esquema validado
por el modelo `Producto`, actualizado mediante RC1 para
incorporar los atributos `imagen` y `precioAnterior`.

Ejemplo ilustrativo:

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

Se conservan los nueve productos originales, sus códigos y
precios. Todos los registros y atributos del catálogo se
centralizan exclusivamente en `api/productos.json`.

Los atributos `imagen` y `precioAnterior` admiten `null`
cuando no corresponden al producto.

## 2. Diseño de los estados de carga

Se distinguen dos conceptos diferentes:

- **Disponibilidad del catálogo:** indica si existen datos válidos
  para operar con el catálogo. Los estados posibles son `cargando`,
  `disponible` y `no-disponible`.
- **Estado visual del mensaje:** indica el tipo de mensaje mostrado
  en `#catalogo-mensaje`: `loading`, `success` o `error`.

El catálogo queda disponible cuando los datos se obtienen mediante
Fetch (`red`) o se recuperan desde una caché válida (`cache`).
Si ambas alternativas fallan, el origen es `ninguno` y el catálogo
queda en estado `no-disponible`.

| Situación | Disponibilidad | Estado visual del mensaje | Controles y tarjetas |
|---|---|---|---|
| Cargando | `cargando` | `loading`: «Cargando catálogo…» | Controles de búsqueda y filtrado deshabilitados. |
| Datos de la red (`origen: "red"`) | `disponible` | `success`: mensaje de carga exitosa y resumen del catálogo. | Tarjetas renderizadas y controles habilitados. |
| Datos de la caché (`origen: "cache"`) | `disponible` | `error` como advertencia, indicando que se utiliza la última versión guardada. | Tarjetas renderizadas, controles habilitados y botón «Reintentar». |
| Error sin caché válida (`origen: "ninguno"`) | `no-disponible` | `error`: mensaje de indisponibilidad del catálogo. | Catálogo, ofertas, tabla de precios y categorías vacíos. Controles deshabilitados y botón «Reintentar». |

Se reutilizan los elementos existentes en `index.html`:
`#catalogo-mensaje` (`role="status"`, `aria-live="polite"`)
y `#resultados-catalogo`.

### Reglas de funcionamiento

- El detalle técnico del error se registra en `console.error`,
  sin mostrarlo al usuario.
- Se reutiliza `mostrarMensaje()` y los tipos `info`, `success`,
  `error` y `loading`.
- El tiempo máximo de espera por intento es de 8 segundos
  mediante `AbortController`.
- Se mantiene una única solicitud en curso.
- El botón «Reintentar» permite solicitar nuevamente el catálogo.
- `aria-busy` permanece activo mientras se realiza la carga.
- `data-catalogo` identifica el estado de disponibilidad.
- `data-origen` identifica el origen: `red`, `cache` o `ninguno`.
- La búsqueda inicial (`buscarYMostrarCatalogo`) se ejecuta
  únicamente cuando el catálogo queda disponible.
- La indisponibilidad del catálogo no elimina los productos
  previamente incorporados al carrito.
- Una recuperación exitosa mediante un reintento permite
  restablecer el catálogo y habilitar nuevamente los controles.

## 3. Funciones de orden superior

Funciones puras en `js/services/ProcesadorCatalogo.js` (sin DOM, sin `fetch`, sin storage), por lo que se prueban fácil.

| Función | Usa | Colección que procesa | Para qué |
|---|---|---|---|
| `filtrarValidos(datos)` | `filter` + `map` | `productos` del JSON | Descarta registros que no cumplen las reglas de validación de `Producto`, incluyendo los atributos `imagen` y `precioAnterior`, y verifica códigos duplicados sin distinguir mayúsculas ni espacios exteriores. Devuelve `{ validos, descartados }`. |
| `construirProductos(datos)` | `map` | Registros válidos | Convierte cada registro en una instancia de `Producto` (integración POO). |
| `resumirCatalogo(productos)` | `reduce` | Instancias de `Producto` | Calcula en una sola pasada: cantidad total, cantidad por categoría, precio mínimo y precio máximo. |
| `agruparPorCategoria(productos)` | `reduce` | Instancias de `Producto` | Devuelve un objeto categoría → productos, para el resumen. |

El resumen de `resumirCatalogo` se muestra en el mensaje de éxito («9 productos en 5 categorías. Precios de $4.401 a $79.999»). La búsqueda y los filtros que ya hace `Catalogo.buscar()` **no se tocan**.

## 4. Manejo de errores, validación y sanitización

### 4.1 Contrato público de `apiService.js`

`apiService.js` concentra todo el acceso a datos remotos. **No toca el DOM ni decide qué mostrar**: devuelve resultados o lanza `ErrorApi`, y `script.js` los traduce a pantalla. Los nombres y las firmas de esta sección reflejan el contrato
actualizado de la implementación después de RC1.

**Exportaciones nombradas** (módulo ES, sin exportación por defecto):

| Nombre | Firma | Retorno | Errores que lanza |
|---|---|---|---|
| `ErrorApi` | `new ErrorApi(tipo, message, { estado, causa })` | Clase que extiende `Error` | — |
| `obtenerJson` | `obtenerJson(url, opciones?)` | `Promise<unknown>`: el JSON ya parseado | `ErrorApi` de tipo `red`, `http` o `formato` |
| `obtenerCatalogoRemoto` | `obtenerCatalogoRemoto(opciones?)` | `Promise<{ version: number, registros: object[] }>` | Los de `obtenerJson`, más `ErrorApi` de tipo `formato` si la estructura no es `{ productos: [] }` |
| `cargarCatalogo` | `cargarCatalogo(opciones?)` | `Promise<ResultadoCarga>`: devuelve un objeto cuyo campo `catalogo` contiene una instancia de `Catalogo` o `null` cuando no existen datos disponibles. | Captura los errores de carga remota, intenta recuperar una caché válida y devuelve el resultado correspondiente con origen `red`, `cache` o `ninguno`. |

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
| `catalogo` | `Catalogo` o `null` | Catálogo construido con instancias de `Producto`, o ausencia de datos válidos. |
| `origen` | `"red"` \| `"cache"` \| `"ninguno"` | Origen de los datos del catálogo. |
| `descartados` | `Array<{ indice: number, motivo: string }>` | Registros inválidos descartados durante el procesamiento. |
| `resumen` | `{ total, porCategoria, precioMinimo, precioMaximo }` | Resultado de `resumirCatalogo`. |
| `error` | `ErrorApi` \| `null` | Error que impidió completar la carga remota. Es `null` cuando el origen es `red`. |

La disponibilidad del catálogo depende del origen de los datos:

- `red`: catálogo disponible mediante Fetch.
- `cache`: catálogo disponible mediante una caché válida.
- `ninguno`: catálogo no disponible (`catalogo: null`).

Cuando el origen es `ninguno`, el resumen contiene:

- `total`: 0.
- `porCategoria`: objeto vacío.
- `precioMinimo`: `null`.
- `precioMaximo`: `null`.

El controlador interpreta el resultado para actualizar los
estados de disponibilidad y los mensajes de la interfaz.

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
| Gestionar la carga: red → caché → ninguno, y guardar la caché | ✅ | — | — |
| Lanzar / capturar `ErrorApi` | ✅ | — | — |
| Mostrar el estado visual del mensaje (loading / success / error), los textos y el botón «Reintentar» | — | — | ✅ |
| Habilitar o deshabilitar controles, `aria-busy` | — | — | ✅ |
| Renderizar tarjetas y ejecutar la búsqueda inicial | — | — | ✅ |
| Escribir en el DOM | ❌ nunca | ❌ nunca | ✅ |
| Llamar a `fetch` directamente | ✅ (único lugar) | ❌ | ❌ |



**Propagación de `ErrorApi`**

| Función | ¿Lanza `ErrorApi`? | ¿Quién lo captura? |
|---|---|---|
| `obtenerJson` | Sí: `red` (fallo de red o tiempo agotado), `http` (4xx / 5xx) o `formato` (el cuerpo no es JSON). Lo lanza recién cuando se agotan los reintentos aplicables | Quien la llama |
| `obtenerCatalogoRemoto` | Sí: propaga los de `obtenerJson` y agrega `formato` si la estructura no es `{ productos: [] }` | Quien la llama |
| `cargarCatalogo` | **No hacia afuera**: captura el `ErrorApi`, lo escribe en `console.error`, aplica el fallback y lo deja en `ResultadoCarga.error` | — (nunca rechaza) |
| `script.js` | No recibe excepciones de la carga: lee `resultado.origen` y `resultado.error?.tipo` para elegir el mensaje | — |

Los errores `ErrorApi` de tipo `datos` (lista vacía o sin registros válidos) los genera `cargarCatalogo` al revisar lo recibido; siguen el mismo camino: se capturan ahí mismo y se aplica el fallback.

**Caché y disponibilidad del catálogo: quién hace qué**

| Acción | Módulo | Detalle |
|---|---|---|
| Descargar y validar la estructura | `apiService.js` (`obtenerCatalogoRemoto`) | Obtiene los datos de `api/productos.json` mediante Fetch. No lee ni escribe la caché. |
| Validar registros y construir `Producto` | `ProcesadorCatalogo.js` | Funciones puras, sin acceso a Storage. |
| Leer la caché | `apiService.js` (`cargarCatalogo`) | Utiliza `FachadaStorage.cargarCatalogo()` cuando falla la carga remota. Las cachés vacías, corruptas o inválidas se consideran no disponibles. |
| Escribir la caché | `apiService.js` (`cargarCatalogo`) | Utiliza `FachadaStorage.guardarCatalogo()` cuando la carga remota es exitosa. Guarda los registros válidos, incluyendo `imagen` y `precioAnterior`. Si falla la escritura, el catálogo obtenido mediante Fetch sigue disponible. |
| Gestionar la ausencia de datos | `apiService.js` (`cargarCatalogo`) | Si falla Fetch y no existe una caché válida, devuelve `catalogo: null` y `origen: "ninguno"`. |
| Interpretar el origen y actualizar la interfaz | `script.js` | Gestiona los estados de disponibilidad y los mensajes correspondientes a los orígenes `red`, `cache` y `ninguno`. |

`apiService.js` no accede directamente a `localStorage`.
Las operaciones de persistencia se realizan mediante
`FachadaStorage`.

La caché constituye el único mecanismo de respaldo.
No se utilizan catálogos estáticos adicionales.

### 4.2 Matriz de errores: reintento, caché, disponibilidad, `ErrorApi` y mensaje

Cuando falla la carga remota, `apiService.js` intenta recuperar
una caché válida mediante `FachadaStorage.cargarCatalogo()`.

Si existe una caché válida con productos, devuelve
`origen: "cache"` y el catálogo queda disponible.

Si no existe una caché válida, devuelve `catalogo: null`
y `origen: "ninguno"`. El catálogo queda en estado
`no-disponible`.

El controlador muestra los mensajes correspondientes en
`#catalogo-mensaje`. El detalle técnico se registra en
`console.error`.

Cuando el origen es `cache` o `ninguno`, se muestra
el botón «Reintentar».

| Escenario | Tipo de error | Reintentos | Con caché válida | Sin caché válida |
|---|---|---|---|---|
| Error de red | `red` | 2 | `cache` | `ninguno` |
| Tiempo agotado (8 s) | `red` | 2 | `cache` | `ninguno` |
| HTTP 4xx | `http` | No | `cache` | `ninguno` |
| HTTP 5xx | `http` | 2 | `cache` | `ninguno` |
| JSON inválido | `formato` | No | `cache` | `ninguno` |
| Estructura incorrecta | `formato` | No | `cache` | `ninguno` |
| Lista vacía o todos los registros inválidos | `datos` | No | `cache` | `ninguno` |
| Registros válidos e inválidos mezclados | Sin error de carga | No | `red` | `red` |

#### Mensajes al usuario

| Escenario | Mensaje base |
|---|---|
| Error de red o HTTP 5xx con caché | No pudimos actualizar el catálogo. |
| Error de red o HTTP 5xx sin caché | No pudimos conectarnos. |
| Error HTTP 4xx | No encontramos el catálogo. |
| JSON inválido o estructura incorrecta | El catálogo recibido no es válido. |
| Lista vacía o sin registros válidos | El catálogo no tiene productos disponibles. |

Según el resultado de la recuperación, se agrega:

- Con caché válida: «Mostramos la última versión guardada.»
- Sin caché válida: «No hay un catálogo disponible. Intentá nuevamente más tarde.»

Durante los reintentos se muestra un mensaje de carga
que informa al usuario que se está intentando recuperar
el catálogo.

#### Justificación de las decisiones

- **Reintentos en errores de red y HTTP 5xx (500–599):**
  son fallas potencialmente transitorias. Se realizan hasta
  dos reintentos adicionales, con esperas de 500 y 1000 ms.
- **Sin reintentos en HTTP 4xx:** repetir la solicitud
  no garantiza la recuperación del recurso.
- **Sin reintentos en errores de formato o datos:** el
  servidor respondió, pero el contenido recibido no es válido.
- **Caché como único respaldo:** permite recuperar los datos
  obtenidos y validados durante una carga anterior.
- **Sin caché válida:** se informa la indisponibilidad del
  catálogo y se permite reintentar la solicitud.
- **Registros inválidos parciales:** se descartan únicamente
  los registros incorrectos y se conserva el catálogo válido.
- **Persistencia:** la caché no tiene vencimiento propio y
  se utiliza únicamente cuando contiene un catálogo válido.
- **Fuente única:** no se utilizan catálogos estáticos
  adicionales ni registros de productos duplicados
  en el código de producción.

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
| Precio anterior válido | `precioAnterior` es opcional y debe ser un número finito, mayor o igual a 0, o `null` cuando no corresponda. | «registro inválido: El precio anterior debe ser un numero.» o «registro inválido: El precio anterior debe ser finito y no negativo.» |
| Imagen válida | `imagen` es opcional y debe contener una ruta relativa dentro de `assets/images/`, con un nombre de archivo y extensión admitidos por el modelo `Producto`, o `null` cuando no corresponda. | «registro inválido: La imagen debe ser una cadena.» o «registro inválido: La ruta de la imagen no es valida.» |
| Códigos únicos | Se comparan **sin distinguir mayúsculas y con `trim()`**, con la misma regla (`normalizarCodigo`) que usa `Catalogo`, que lanza `RangeError` si hay repetidos. Se conserva el primero y se descartan los siguientes | «código repetido» |

La validación de duplicados se hace **antes** de armar el `Catalogo`; así un archivo con códigos repetidos nunca llega a lanzar el `RangeError` del constructor.

**Compatibilidad con registros anteriores:**

- Los registros que no contienen los atributos `imagen` o
  `precioAnterior` se recuperan con dichos atributos en `null`.
- Los métodos `toJSON()` y `fromJSON()` conservan los nuevos
  atributos durante las operaciones de persistencia.
- Las ofertas se generan dinámicamente mediante `ServicioOfertas`
  cuando `precioAnterior` no es `null` y es mayor que `precio`.
- Las imágenes y los precios anteriores se obtienen de los
  atributos del catálogo, sin utilizar fuentes estáticas adicionales.

**Renderizado seguro con `textContent`:**
- Todo texto que viene de la API (nombre, categoría, descripción, mensajes) se inserta en el DOM con `textContent`; no se usa `innerHTML` ni `insertAdjacentHTML` con datos de la API. Así, un texto como `<img src=x onerror=...>` o `<script>...</script>` se muestra como texto literal y no se ejecuta.
- Esta regla **ya se cumple** en el código actual: `renderizarCatalogo` arma las tarjetas con `textContent` (categoría, nombre y descripción) y `script.js` no usa `innerHTML`. El rol solo debe mantenerla en lo nuevo (estados de carga, resumen y mensajes de descarte).

## 5. Integración con la arquitectura existente

- **Clases POO (`js/models/`):** `construirProductos` crea
  instancias de `Producto` y se arma un `Catalogo` con los
  registros válidos. El modelo `Producto` incorpora los
  atributos `imagen` y `precioAnterior`, incluyendo su
  validación y serialización.

- **Storage (`js/utils/storage.js` y `FachadaStorage`):**
  al cargar correctamente desde la red, el catálogo se
  guarda mediante `FachadaStorage.guardarCatalogo()`.
  Si la red falla, se intenta recuperar una caché válida
  mediante `FachadaStorage.cargarCatalogo()`.
  Si no existe una caché válida, se devuelve
  `catalogo: null` y `origen: "ninguno"`.

- **Procesamiento (`ProcesadorCatalogo.js`):** mantiene
  las funciones de validación, construcción y procesamiento
  de los productos mediante `map`, `filter` y `reduce`,
  sin acceder al DOM ni a Storage.

- **Ofertas (`ServicioOfertas.js`):** las ofertas se generan
  dinámicamente a partir de los atributos de los productos
  del catálogo, sin códigos, precios ni imágenes predefinidos.

- **Controlador (`js/script.js`):** conserva exclusivamente
  las responsabilidades de orquestación de modelos y servicios,
  manejo de eventos y manipulación del DOM. Las solicitudes
  Fetch del catálogo se realizan únicamente en `apiService.js`.

- **Disponibilidad del catálogo:** la búsqueda y el filtrado
  se habilitan únicamente cuando el catálogo está disponible
  mediante los orígenes `red` o `cache`. Cuando el origen es
  `ninguno`, se deshabilitan los controles correspondientes
  y se permite reintentar la carga. Se conserva el carrito
  previamente existente.

- **Pruebas de integración (`script.spec.js`):** deben
  contemplar la carga asíncrona, los estados de disponibilidad,
  la recuperación mediante caché y el comportamiento ante
  la ausencia de un catálogo válido.

- **SweetAlert2 (Desarrollador JS Librerías Externas):**
  el nombre del producto utilizado en el diálogo de
  eliminación del carrito continúa siendo validado por
  el modelo `Producto`.

### Estructura de archivos involucrados

```text
api/
└── productos.json
js/
├── api/
│   └── apiService.js
├── models/
│   ├── Producto.js
│   └── Catalogo.js
├── services/
│   ├── ProcesadorCatalogo.js
│   ├── ServicioOfertas.js
│   └── FachadaStorage.js
├── utils/
│   └── storage.js
└── script.js
```

`api/productos.json` constituye la única fuente estática
de registros y atributos de los productos. No se mantienen
módulos de datos adicionales como respaldo.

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

**B. Orquestación — `cargarCatalogo` (devuelve `ResultadoCarga`)**

| # | Función bajo prueba | Caso | Resultado esperado |
|---|---|---|---|
| B1 | `cargarCatalogo` | Red correcta | `origen: "red"`, catálogo disponible y `error: null`; llama a `guardarCatalogo` una vez. |
| B2 | `cargarCatalogo` | HTTP 404 con caché disponible | `origen: "cache"`, catálogo disponible y `error.tipo: "http"`. |
| B3 | `cargarCatalogo` | HTTP 500 o red caída, sin caché | Realiza dos reintentos y devuelve `origen: "ninguno"`, `catalogo: null` y `error.tipo` según corresponda (`http` o `red`). |
| B4 | `cargarCatalogo` | JSON inválido o estructura incorrecta | Devuelve `origen: "cache"` si existe una caché válida o `origen: "ninguno"` y `catalogo: null` si no existe. `error.tipo: "formato"`. |
| B5 | `cargarCatalogo` | Registros inválidos mezclados con válidos | `origen: "red"`; registra los descartados y guarda únicamente los productos válidos en la caché. |
| B6 | `cargarCatalogo` | Lista vacía o todos los registros inválidos | Devuelve `origen: "cache"` si existe una caché válida o `origen: "ninguno"` y `catalogo: null` si no existe. `error.tipo: "datos"`. |
| B7 | `cargarCatalogo` | Falla de red con `alReintentar` | Llama a `alReintentar` antes de cada reintento (dos veces). |
| B8 | `cargarCatalogo` | Error remoto con caché vacía, corrupta o inválida | `origen: "ninguno"`, `catalogo: null` y resumen sin productos. |
| B9 | `cargarCatalogo` | Carga remota exitosa con error al guardar la caché | `origen: "red"`; el catálogo obtenido mediante Fetch permanece disponible. |

**C. Procesamiento y pantalla**

| # | Función bajo prueba | Caso | Resultado esperado |
|---|---|---|---|
| C1 | `filtrarValidos`, `construirProductos`, `resumirCatalogo`, `agruparPorCategoria` | Procesamiento mediante `map`, `filter` y `reduce`, incluyendo casos normales y de borde | Resultados correctos. |
| C2 | `script.js` (DOM) | Carga con `origen: "red"` | Mensaje `success`, catálogo disponible, tarjetas renderizadas y controles habilitados. |
| C3 | `script.js` (DOM) | Carga con `origen: "cache"` | Mensaje `error` como advertencia, catálogo disponible, controles habilitados y botón «Reintentar». |
| C4 | `script.js` (DOM) | Mientras carga y al pulsar «Reintentar» | Estado `loading`, controles de búsqueda y filtrado deshabilitados y una única solicitud en curso. |
| C5 | `script.js` (DOM) | Carga con `origen: "ninguno"` | Estado `no-disponible`, mensaje de error, catálogo, ofertas, tabla de precios y categorías vacíos, controles de búsqueda y filtrado deshabilitados y botón «Reintentar». |
| C6 | `script.js` (DOM) | Reintento exitoso después de una carga sin catálogo disponible | Se restablece el catálogo, se renderizan los productos y se habilitan los controles. |
| C7 | `script.js` (DOM) | Catálogo no disponible con productos previamente incorporados al carrito | Se conservan los productos existentes en el carrito. |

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
| D10 | `filtrarValidos` | Registro con `precioAnterior` inválido | El registro se descarta según las reglas de validación de `Producto`. |
| D11 | `filtrarValidos` | Registro con una ruta de `imagen` inválida | El registro se descarta según las reglas de validación de `Producto`. |
| D12 | `construirProductos` | Registro sin los atributos `imagen` y `precioAnterior` | Se construye el producto con ambos atributos en `null`. |

### 6.2 Matriz mínima de los cuatro flujos

Los cuatro flujos corresponden a los definidos en
`docs/05-diagramas/01-diagrama-de-actividades/diagramas-doc.md`.

La integración de la carga asíncrona conserva las reglas
de negocio de los flujos existentes, contemplando los
estados de disponibilidad del catálogo establecidos en RC1.

| Flujo | Precondición | Acción | Resultado esperado | Verificaciones posteriores | Efecto de la carga asíncrona |
|---|---|---|---|---|---|
| **1. Búsqueda y filtrado** | Catálogo disponible (`red` o `cache`). | Buscar por texto, categoría, orden o precio máximo. | Se renderizan los productos que cumplen los criterios de búsqueda. | La cantidad de tarjetas coincide con los resultados. El carrito no se modifica. Los criterios inválidos muestran el error correspondiente. | Los controles permanecen deshabilitados mientras el catálogo está cargando o no disponible. La búsqueda inicial se ejecuta únicamente cuando existen datos válidos. |
| **2. Carrito** | Catálogo disponible para incorporar nuevos productos. | Agregar un producto, modificar su cantidad o eliminarlo. | Se actualizan los productos, subtotales y total del carrito. | Se conserva la persistencia mediante `FachadaStorage.guardarCarrito`. Los cambios descartan el pago y el pedido pendientes. | Los productos nuevos provienen del catálogo obtenido mediante Fetch o caché. La indisponibilidad del catálogo no elimina los productos existentes en el carrito. |
| **3. Pago y cuotas** | Carrito con al menos un producto e inicio de compra. | Seleccionar el método de pago y las cuotas correspondientes. | Se calculan el total original, los recargos, los intereses, el total financiado y el valor de la cuota. | El carrito no se modifica. Cancelar el pago conserva los productos existentes. | El cálculo utiliza los productos y precios del carrito, sin realizar nuevas solicitudes Fetch. |
| **4. Resumen y confirmación** | Condiciones de pago calculadas y datos del cliente válidos. | Confirmar o cancelar el pedido. | Se genera el número de pedido al confirmar. Al cancelar, se conservan el carrito y las condiciones de pago. | La confirmación guarda el pedido, actualiza la secuencia y vacía el carrito. | La confirmación no realiza solicitudes Fetch y utiliza los datos del pedido y del carrito. |

#### Verificaciones transversales

- Las solicitudes Fetch del catálogo se realizan únicamente
  mediante `apiService.js`.
- Con origen `red`, el catálogo está disponible y los cuatro
  flujos pueden ejecutarse.
- Con origen `cache`, se muestra una advertencia y se mantiene
  disponible el catálogo recuperado.
- Con origen `ninguno`, se informa la indisponibilidad del
  catálogo y se deshabilitan los controles de búsqueda y filtrado.
- Ante la indisponibilidad del catálogo, no se eliminan
  los productos previamente incorporados al carrito.
- El botón «Reintentar» permite recuperar el catálogo.
- Una recuperación exitosa restablece los productos y
  habilita nuevamente los controles.
- Se conservan las reglas de negocio y la separación
  de responsabilidades de los cuatro flujos.

### 6.3 Comportamientos a preservar (verificaciones de regresión)

La integración de `fetch` y la centralización del catálogo
realizada mediante RC1 deben preservar las reglas de negocio
de los cuatro flujos existentes.

Las verificaciones de regresión contemplan tanto el catálogo
disponible mediante los orígenes `red` y `cache` como el
estado `no-disponible` correspondiente al origen `ninguno`.

Los casos de prueba se definen en coordinación con el
Tester QA/JS, a partir de la matriz 6.2.

| Flujo | Comportamiento general que debe mantenerse después de la integración de `fetch` |
|---|---|
| **1. Búsqueda y filtrado** | Los criterios de texto, categoría y precio máximo siguen filtrando; el orden sigue funcionando; un criterio inválido sigue mostrando su error; el mensaje con la cantidad de resultados (o «Sin coincidencias») se mantiene; la selección de categoría desde el menú sigue actualizando el catálogo. |
| **2. Carrito** | Siguen funcionando agregar, cambiar la cantidad (con su validación) y eliminar productos; subtotales y total se recalculan; el carrito se sigue guardando con `FachadaStorage`; cualquier cambio del carrito sigue descartando el pago y el pedido pendientes; «Iniciar compra» sigue exigiendo al menos un ítem. |
| **3. Pago y cuotas** | Siguen la selección del método de pago y de las cuotas para tarjeta; el cálculo de condiciones (total original, recargo, interés, total financiado y valor de cuota) no cambia; «Cancelar pago» sigue conservando el carrito. |
| **4. Resumen y confirmación** | Siguen la validación de los datos del cliente con errores junto a cada control; el resumen del pedido; la confirmación que genera el número de pedido y vacía el carrito y el pago; y la cancelación, que conserva el carrito y las condiciones de pago. |

**Regla común:** la carga asíncrona modifica la disponibilidad
y el origen de los datos del catálogo, sin alterar las reglas
de negocio de los cuatro flujos.

#### Verificaciones adicionales incorporadas mediante RC1

- Carga exitosa del catálogo mediante Fetch.
- Recuperación del catálogo mediante una caché válida.
- Estado `no-disponible` cuando falla Fetch y no existe
  una caché válida.
- Deshabilitación de los controles de búsqueda y filtrado
  ante la indisponibilidad del catálogo.
- Conservación de los productos previamente incorporados
  al carrito.
- Recuperación del catálogo mediante un reintento exitoso.
- Generación dinámica de ofertas a partir de los datos
  del catálogo.
- Conservación de `imagen` y `precioAnterior` durante
  las operaciones de persistencia.

Cualquier incumplimiento de los comportamientos esperados
se considera una regresión y debe reportarse mediante una
issue al rol correspondiente.

Los tres Test Cases de Lighthouse (baseline, post-fetch y post-librería) son responsabilidad del Tester QA/JS. De este rol dependen dos cosas: el baseline debe medirse **antes** de integrar el fetch, y la carga asíncrona no debe empeorar el rendimiento (umbral ≥ 95).

## 7. Criterios de aceptación

- [X] `api/productos.json` como única fuente estática de datos, conservando los nueve productos originales, sus códigos y precios.
- [X] Eliminación de las fuentes estáticas duplicadas del código de producción.
- [X] Incorporación, validación y serialización de los atributos `imagen` y `precioAnterior`.
- [X] Generación dinámica de ofertas a partir de los atributos del catálogo.
- [X] `js/api/apiService.js` implementado con `fetch`, `async/await` y `try/catch`, documentado con JSDoc.
- [X] El `fetch` está solo en `apiService.js`; `script.js` no llama a `fetch` directamente.
- [X] Los tres estados visuales (`loading`, `success` y `error`) se muestran en la interfaz mediante `aria-busy` y `#catalogo-mensaje`, diferenciando los estados de disponibilidad del catálogo (`cargando`, `disponible` y `no-disponible`).
- [X] Manejo de errores completo: red, HTTP 4xx/5xx, formato inválido y datos inválidos, con mensajes amigables (sin detalles técnicos en pantalla).
- [X] Reintentos con espera creciente (máx. 2) y tiempo límite de 8 s por intento.
- [X] Recuperación del catálogo mediante una caché válida gestionada por `FachadaStorage`.
- [X] Estado `no-disponible` cuando falla Fetch y no existe una caché válida (`origen: "ninguno"` y `catalogo: null`).
- [X] Deshabilitación de los controles de búsqueda y filtrado ante la indisponibilidad del catálogo.
- [X] Recuperación del catálogo mediante un reintento exitoso.
- [X] Conservación de los productos previamente incorporados al carrito ante errores de carga.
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

# AT CLOSE — Se completa al cerrar la tarea (evidencia)

> **Alcance histórico:** esta sección conserva las evidencias
> y los resultados obtenidos durante la implementación original
> del Desarrollador JS Asíncrono.
>
> El contrato de datos, la estrategia de recuperación del
> catálogo y la generación de ofertas fueron posteriormente
> actualizados mediante RC1.
>
> El comportamiento vigente y los resultados de las pruebas
> posteriores se documentan en el apartado
> [Corrección RC1 — Centralización del catálogo](#corrección-rc1--centralización-del-catálogo).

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

La siguiente descripción integra las decisiones técnicas de la implementación original del rol y las modificaciones posteriores realizadas mediante RC1. A través de RC9 se actualiza su documentación para reflejar el contrato vigente, incluyendo la eliminación del fallback estático, la incorporación de los atributos `imagen` y `precioAnterior` al modelo `Producto` y los estados de disponibilidad del catálogo.

- **Clases POO:** `construirProductos` crea instancias de `Producto` y `cargarCatalogo` construye un `Catalogo` cuando existen registros válidos. Mediante RC1 se actualizó `Producto.js` para incorporar, validar y serializar los atributos `imagen` y `precioAnterior`. Se conserva la validación de códigos duplicados mediante `normalizarCodigo`.
- **Storage:** cuando la carga remota es exitosa, los registros válidos se guardan mediante `FachadaStorage.guardarCatalogo()`. Si falla la carga remota, se intenta recuperar una caché válida mediante `FachadaStorage.cargarCatalogo()`. Después de RC1, si no existe una caché válida, se devuelve `catalogo: null` y `origen: "ninguno"`. Si falla la escritura de la caché, se registra el error en consola y el catálogo obtenido mediante Fetch continúa disponible.
- **Arquitectura:** las solicitudes Fetch del catálogo se realizan únicamente en `js/api/apiService.js`, sin manipular el DOM. `ProcesadorCatalogo.js` mantiene las funciones puras de procesamiento mediante `map`, `filter` y `reduce`. `ServicioOfertas.js` genera las ofertas dinámicamente desde los atributos del catálogo. `script.js` conserva sus responsabilidades de controlador y gestiona los estados `cargando`, `disponible` y `no-disponible`. Los orígenes posibles son `red`, `cache` y `ninguno`. Se conserva el renderizado seguro mediante `textContent`.
- **Reintentos:** solo para red, tiempo agotado y HTTP 500–599 (2 reintentos, espera de 500 y 1000 ms). Los 4xx, los formatos inválidos y los datos inválidos no se reintentan.
- **Desvíos respecto del spec:** opción extra `url` en `obtenerCatalogoRemoto`; `version` toma el valor 1 si el JSON no trae una versión numérica; atributos `data-catalogo` / `data-origen` en `#catalogo` y `aria-busy` en `#resultados-catalogo` como puntos de enganche para tests; el mensaje de carga se muestra después de la búsqueda inicial y reemplaza al «N producto(s) encontrado(s).» del primer renderizado; las advertencias de respaldo usan el tipo `error` de `mostrarMensaje()` (no existe un tipo «advertencia»); la limitación original de `ServicioOfertas` respecto de los catálogos parciales fue resuelta posteriormente mediante RC1, incorporando la generación dinámica e independiente de ofertas a partir de los atributos de cada producto; un código HTTP fuera de 4xx y 5xx (por ejemplo 600) no se reintenta y muestra el mensaje de «No encontramos el catálogo», porque el spec solo define la matriz para 4xx y 5xx.

### Pruebas ejecutadas

Los siguientes resultados corresponden a la implementación original del rol, anterior a la corrección RC1. Las pruebas que contemplan el origen `local` se conservan únicamente como evidencia histórica y no representan el contrato vigente del catálogo.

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

#### Resultados de regresión posteriores a RC1

| Prueba | Resultado |
|---|---|
| `models.spec.js` | 100 specs, 0 failures |
| `storage.spec.js` | 192 specs, 0 failures |
| `services.spec.js` | 54 specs, 0 failures |
| `api.spec.js` | 26 specs, 0 failures |
| `library.spec.js` | 9 specs, 0 failures |
| `script.spec.js` | 144 specs, 0 failures |
| **Suite completa de Jasmine** | **525 specs, 0 failures** |

Las pruebas actualizadas contemplan los orígenes `red`, `cache` y `ninguno`, la ausencia de una caché válida, la recuperación mediante reintentos, la conservación del carrito y la centralización de los atributos de los productos.

Los resultados y las evidencias correspondientes al contrato vigente se encuentran documentados en el apartado [Corrección RC1 — Centralización del catálogo](#corrección-rc1--centralización-del-catálogo) y en la [documentación de testing con Jasmine](../../../js/test/testing-doc.md).

### No verificado

Las siguientes limitaciones corresponden a las pruebas realizadas durante la implementación original del rol y deben interpretarse según las condiciones de ejecución de ese momento.

- Cobertura de código (no se midió).
- Puntaje de Performance de Lighthouse de la versión combinada (rama + #213): no se midió. La auditoría de Alan (86) fue sobre la rama sola y Claude no puede ejecutar Lighthouse en su entorno de pruebas (sin acceso al CDN). La verificación final con Lighthouse sobre `develop` actualizado le corresponde al Tester QA/JS.
- Efecto en el puntaje de las propuestas de `PROPUESTAS-RENDIMIENTO.md` (no aplicadas).
- El escenario de catálogo parcial mediante respaldo estático dejó de aplicar después de RC1, debido a la eliminación del origen `local`. El contrato vigente contempla catálogos parciales obtenidos mediante Fetch o recuperados desde una caché válida.
- Otros navegadores: solo se probó en Chromium.
- Tiempo límite real de 8 s: se probó con 50 ms. Los errores 4xx y 5xx se simularon interceptando el pedido; no se probó contra un servidor real caído.
- `api.spec.js` y `library.spec.js`: no fueron creados durante la implementación original de este rol, por corresponder al Tester QA/JS. Ambas suites fueron incorporadas posteriormente y forman parte de las pruebas de regresión ejecutadas durante RC1.

## 3. Issues respondidas y su resolución

- **Issue #210** (spec del rol): se resolvió con la PR #211 (spec, mergeada) y esta implementación se entregó en la PR #217. Respuesta registrada en la issue: _PENDIENTE (la completa Alan)._
- **Comentarios de revisión de la PR #211** (3 + 2 + 1 de Angel y 3 de la revisión con IA): resueltos en el spec antes del merge.
- **Code review de la PR de implementación** (decisión: REQUEST CHANGES; hallazgos RC01 y RC02, y después RC03):
  - **RC01 (AT CLOSE incompleto y con secciones duplicadas):** se reemplaza la sección completa por este único cierre, con las pruebas ejecutadas separadas de las no verificadas. Los dos datos que dependen de Alan (ajustes manuales y respuesta en la issue) figuran como pendientes hasta que los complete.
  - **RC02 (reintento de códigos fuera de 5xx):** corregido. La condición pasó de `estado >= 500` a `estado >= 500 && estado < 600` en `apiService.js` y en `describirCarga()` de `script.js`. Verificado en el navegador (ver «Pruebas ejecutadas»).
  - **RC03 (una respuesta parcialmente válida impedía renderizar todo el catálogo):** durante la implementación original, `ServicioOfertas.obtenerOfertas()` lanzaba una excepción si faltaba uno de sus tres productos promocionados o su precio no era válido. La corrección se realizó únicamente en `js/script.js`, calculando las ofertas una vez por carga mediante `actualizarOfertasVigentes()`. Si el cálculo fallaba, se omitían las ofertas, se registraba el error en `console.error` y se mantenía disponible el catálogo principal. Este comportamiento fue verificado en el navegador (ver «Pruebas ejecutadas»). La limitación original consistía en que los productos promocionados presentes se mostraban sin imagen ni precio anterior cuando fallaba el cálculo de ofertas. Posteriormente, mediante RC1 del Segundo Parcial, se resolvió esta limitación incorporando los atributos `imagen` y `precioAnterior` al catálogo y modificando `ServicioOfertas` para generar las ofertas dinámicamente, sin depender de productos promocionados predefinidos.
- **Issue de Lighthouse (TC-11, TC-12 y TC-13), asignada al rol por indicación del coordinador:** se corrigió lo de bajo riesgo que corresponde a la carga asíncrona. (1) CLS: con la rama `fix/layout-shift-cls` de Angel (#213) el CLS queda en 0 en escritorio y móvil, pero en tablet queda en 0,140 (en `develop` es 0,462) porque la reserva de 308 px no alcanza para las 2 columnas (~600 px); se agregó una regla para tablet (600 px) que lo deja en 0,003. Se probó reservar espacio también para el listado del catálogo, la tabla y el mensaje de carga y la medición no mostró un beneficio, por lo que no se incluyó. (2) LCP: `fetchpriority="high"` y `width`/`height` en las dos imágenes de bienvenida (son el elemento LCP medido) y `loading="lazy"` en las imágenes del listado. (3) Propuestas sin aplicar, con estimaciones: pasar las imágenes usadas a WebP (de 925.602 a 113.466 bytes), minificar CSS y JS, carga a pedido de SweetAlert2 (rol de Librerías Externas) y revisar la caché (depende del servidor). La issue sigue abierta hasta que el Tester QA/JS verifique con una nueva auditoría sobre `develop` actualizado.
- **Revisión técnica de la PR #224 (issue #212):** RC01 (sin auditoría posterior a las correcciones): se documentó la auditoría sobre la rama sola (Performance 86, no alcanza el 95) y quedan pendientes la de la combinación con #213 y la verificación del Tester QA/JS; **Estado final de la Issue #212:** cerrada, con la corrección implementada y validada.. RC02 (trazabilidad): descripción de la PR vinculada a #212 y línea en `changelog.md`. RC03 (pruebas sin evidencia verificable): Commits probados y salidas completas documentados en [TC-15](../../04-testing/test-case-15-lighthouse.md); el único fallo es idéntico en `develop` sin cambios.
- **Continuación de la PR #224 (27/11/2026):** por una situación personal de Alan, la PR la continuó @Piastrellini, según lo registrado por el Coordinador/DevOps. Cambios: (1) se quitó la reserva de tablet de 600 px, porque la PR #223 ya reserva 615 px para el mismo rango y, combinadas, la de esta PR la pisaba (CLS 0,002–0,003 en tablet); (2) las imágenes de bienvenida pasaron a WebP (404 KB → 57 KB y 365 KB → 47 KB); (3) se completaron los datos pendientes de los prompts 14 a 17. Auditoría final sobre el commit `d2ca89d` (esta rama con `develop`, que incluye la #223), Lighthouse Navigation/Desktop, 3 corridas: **Performance 100**, Accessibility, Best Practices y SEO 100, FCP 0,5–0,6 s, **LCP 0,7 s**, TBT 0 ms, **CLS 0**. Suite completa en un equipo con internet: 501 specs, 0 failures. Detalle de las auditorías Lighthouse en [TC-14](../../04-testing/test-case-14-lighthouse.md) y de las pruebas de regresión en [TC-15](../../04-testing/test-case-15-lighthouse.md).
- **Coordinación con otros roles:** las suites `api.spec.js` y `library.spec.js`, correspondientes al Tester QA/JS, fueron incorporadas posteriormente. Ambas forman parte de la suite completa de regresión ejecutada durante RC1, con un resultado de 525 specs y 0 failures.

- **RC1 del Segundo Parcial (centralización del catálogo):** se eliminaron las fuentes estáticas duplicadas `js/data/productosIniciales.js` y `js/data/imagenesCatalogo.js`, se centralizaron los datos en `api/productos.json`, se actualizó el modelo `Producto` y se implementó la generación dinámica de ofertas. El contrato de carga contempla únicamente los orígenes `red`, `cache` y `ninguno`. La corrección y sus evidencias se documentan en el apartado [Corrección RC1 — Centralización del catálogo](#corrección-rc1--centralización-del-catálogo).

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

RC1 actualiza las decisiones técnicas de la implementación original. Posteriormente, RC9 adecua la documentación del SPEC al contrato vigente, eliminando las inconsistencias relacionadas con las fuentes de datos, el fallback, los estados de disponibilidad y los casos de prueba, sin alterar los resultados históricos de ejecución.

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