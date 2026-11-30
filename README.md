# 🌐 Ferretería Online — FerroLab

## 🎓 Datos Académicos

- **Carrera:** Tecnicatura Universitaria en Programación de Sistemas
- **Materia:** Programación Web I
- **Profesor:** Lic. Matias Velasquez
- **Cuatrimestre / Año:** 2.º Cuatrimestre / 2026
## 📖 Descripción

Tienda online de una ferretería que en teoría es física, pero que también
cuenta con venta a través de internet. El sitio permite a los clientes
explorar el catálogo de productos organizados por categoría, agregarlos al
carrito de compras, elegir un método de pago y confirmar su pedido.

## 🎯 Objetivo del entregable

**Actividad Obligatoria N°1:** construir la estructura base en HTML5 de la
página web, con sus secciones principales (Inicio, Catálogo, Carrito y
Contacto).

**Actividad Obligatoria N°2:** incorporar los estilos visuales mediante CSS
a partir del mockup actualizado en Figma (paleta de colores, tipografías,
espaciados y estados de interacción), implementar el diseño responsive para
mobile, tablet y desktop con Flexbox, CSS Grid y media queries, y validar el
sitio con un proceso de QA asistido por Playwright MCP y GitHub MCP.

**Primer Parcial:** migrar el sitio a Bootstrap 5 (sistema de 12 columnas y
utilidades responsive) a partir del mockup actualizado en Figma, incorporar
al menos dos componentes avanzados de Bootstrap y dos componentes avanzados
de HTML, y validarlos con test cases automatizados con Playwright MCP y
GitHub MCP.

**Actividad Obligatoria N.º 3:** incorporar lógica de programación con
JavaScript mediante cuatro flujos funcionales que permitan procesar datos,
realizar validaciones y mostrar resultados. Los flujos utilizan estructuras
condicionales, ciclos, arreglos y objetos. Su funcionamiento se documentó
mediante diagramas de actividades realizados con PlantUML y se desarrollaron
pruebas automatizadas con Jasmine.

**Actividad Obligatoria N.º 4 (Cuarta Entrega):** transformar el proyecto
—que usaba `prompt()` y `alert()`— en una aplicación web interactiva
completa, aplicando cuatro pilares técnicos:

- Manipulación del DOM y eventos del usuario.
- Programación Orientada a Objetos, con clases en `js/models/`.
- Almacenamiento persistente con `localStorage` y `sessionStorage`, a través
  de una capa de abstracción en `js/utils/storage.js`, conectada al controlador
  mediante la fachada `js/services/FachadaStorage.js`.
- Testing automatizado con Jasmine.
Esta entrega se construye sobre las correcciones de la Actividad
Obligatoria N.º 3 y es la base técnica del Segundo Parcial Integrador.

**Segundo Parcial Integrador:** ampliar las funcionalidades de FerroLab
mediante la incorporación de programación asíncrona, consumo de datos
con Fetch API, integración de librerías externas y testing avanzado.

Esta entrega incorpora cuatro pilares técnicos:

- Consumo asíncrono de datos mediante Fetch API, promesas y async/await.
- Procesamiento de datos mediante funciones de orden superior:
  map(), filter() y reduce().
- Integración de SweetAlert2 mediante CDN para mejorar la experiencia
  del usuario.
- Testing avanzado con Jasmine y auditorías Lighthouse.

Se mantiene la separación de responsabilidades entre el controlador,
las clases del dominio, los servicios y la capa de persistencia.

## 🛠️ Tecnologías utilizadas

- HTML5
- CSS3 (`css/styles.css`, `css/components.css`, `css/responsive.css` y `css/bootstrap-overrides.css`)
- Bootstrap 5
- JavaScript (módulos ES6, DOM y eventos)
- Programación Orientada a Objetos (clases de dominio en `js/models/`)
- Web Storage API (`localStorage` y `sessionStorage`)
- PlantUML (diagramas de actividades y diagrama de clases)
- Jasmine (pruebas automatizadas de JavaScript)
- Git y GitHub (control de versiones, Pull Requests, Issues, Projects, Pages y Releases)
- GitHub Copilot Agent Mode y Claude (asistencia al desarrollo y code reviews del rol Coordinador / DevOps; en cada review se documenta la herramienta realmente usada)
- Playwright y Playwright MCP (validación y pruebas en un navegador real).
  Las herramientas y modalidades de ejecución utilizadas en cada entrega
  se detallan en la [documentación de testing](./js/test/testing-doc.md).
- Fetch API (consumo asíncrono de datos).
- Promesas y async/await.
- JSON (fuente de datos del catálogo de productos).
- Programación funcional (map, filter y reduce).
- SweetAlert2 (diálogos interactivos mediante CDN).
- Lighthouse y Lighthouse CLI (auditorías de Performance,
  Accessibility, Best Practices y SEO).
- Chrome DevTools (diagnóstico, mediciones y pruebas de optimización).

## ✅ Funcionalidades

- Visualización del catálogo de productos por categoría.
- Búsqueda y filtrado de productos.
- Carrito de compras con cantidad editable y cálculo de subtotales.
- Selección de método de pago y cálculo de cuotas.
- Resumen y confirmación de pedido.
- Los cuatro flujos funcionales operan desde la interfaz HTML, con
  formularios, inputs y botones, sin `prompt()` ni `alert()`.
- Validación de las entradas en tiempo real, con feedback visual.
- Resultados mostrados mediante manipulación del DOM.
- **Persistencia del carrito en Web Storage:** el carrito se guarda en `localStorage` (clave `app:carrito:items`) y se restaura al recargar la página. El controlador accede a través de la fachada `js/services/FachadaStorage.js` y no conoce claves ni detalles de `StorageUtil`. Si el navegador no permite guardar, la interfaz avisa y el carrito sigue funcionando en memoria.
- Catálogo, ofertas, tabla de precios, categorías, métodos de pago y cuotas se dibujan desde JavaScript (`index.html` no repite productos ni precios); las ofertas y las opciones de pago salen de `ServicioOfertas` y `ServicioOpcionesPago`.
- Pruebas automatizadas de modelos, servicios, storage y controlador con Jasmine.
- Carga asíncrona del catálogo de productos mediante Fetch API
  desde `api/productos.json`, única fuente estática de datos
  del catálogo.
- Centralización de los registros, imágenes y precios anteriores
  de los productos en el archivo JSON.
- Generación dinámica de ofertas a partir de los atributos
  de los productos del catálogo.
- Procesamiento, validación y sanitización de los datos recibidos.
- Estados visuales de carga, éxito y error.
- Manejo de errores HTTP y de red, con mecanismos de reintento.
- Recuperación del catálogo mediante una caché válida cuando
  falla la carga mediante Fetch.
- Estado de catálogo no disponible, con feedback visual y
  opción de reintentar, cuando no existe una caché válida.
- Integración dinámica de los datos obtenidos con el DOM y las
  clases del dominio.
- Confirmación de eliminación de productos del carrito mediante
  SweetAlert2.
- Confirmación y cancelación de pedidos mediante SweetAlert2.
- Feedback visual de éxito mediante SweetAlert2 después de confirmar correctamente un pedido, conservando el mensaje DOM existente y el número de pedido generado (RC10).
- Optimización de la estabilidad visual durante la carga asíncrona.
- Carga diferida de Google Maps mediante interacción del usuario.
## ▶️ Cómo ejecutar el proyecto

`index.html` carga el controlador como módulo ES6 (`<script type="module" src="js/script.js">`), por lo que **no funciona abriéndolo con `file://`**: hay que servirlo por HTTP. Desde la raíz del repositorio:

```bash
python -m http.server 8080
```

- Sitio: <http://localhost:8080/index.html>
- Pruebas: <http://localhost:8080/js/test/test-runner.html>

### Alternativa - Ejecución mediante Node.js

Desde la raíz del repositorio, ejecutar:

    npx http-server -p 8000

- Aplicación: http://127.0.0.1:8000/
- Pruebas Jasmine: http://127.0.0.1:8000/js/test/test-runner.html

La aplicación requiere un servidor HTTP para cargar los módulos ES6
y realizar las solicitudes mediante Fetch API.

SweetAlert2 se incorpora mediante CDN, por lo que requiere conexión
a Internet para descargar sus recursos.
## 🏗️ Arquitectura del proyecto

El código se organiza por responsabilidad:

| Archivo / carpeta | Responsabilidad |
|---|---|
| `api/productos.json` | Única fuente estática de datos del catálogo. Contiene los registros de productos, sus precios, categorías, descripciones, imágenes y precios anteriores. |
| `js/api/apiService.js` | Carga asíncrona del catálogo mediante Fetch API, manejo de errores, timeout, reintentos y recuperación mediante caché. |
| `js/script.js` | Controlador principal: manejo de eventos, manipulación del DOM y orquestación de las clases del dominio y los servicios. |
| `js/models/` | Clases del dominio (PascalCase, un archivo por clase) con la lógica de negocio, validaciones internas y serialización (`toJSON()` / `fromJSON()`). No manipulan el DOM ni los eventos. |
| `js/services/` | Servicios especializados que mantienen la separación de responsabilidades entre el controlador, el dominio y la persistencia. |
| `js/services/ProcesadorCatalogo.js` | Validación, normalización y procesamiento de los datos obtenidos mediante Fetch. |
| `js/services/ServicioOfertas.js` | Generación dinámica de ofertas a partir de los atributos de los productos del catálogo, sin datos estáticos duplicados. |
| `js/services/ServicioDialogos.js` | Wrapper de SweetAlert2 que encapsula los diálogos de confirmación y el feedback visual de éxito, incluyendo su configuración y manejo de errores. |
| `js/services/FachadaStorage.js` | Intermediario para las operaciones de persistencia del carrito, los pedidos, la secuencia de numeración y la caché del catálogo, entre otras operaciones de almacenamiento. |
| `js/utils/storage.js` | Capa de abstracción para `localStorage` y `sessionStorage`: operaciones CRUD, manejo de errores y serialización de JSON. |
| `js/test/` | Suites de Jasmine (`models.spec.js`, `storage.spec.js`, `services.spec.js`, `api.spec.js`, `library.spec.js` y `script.spec.js`), runner `test-runner.html` y documentación `testing-doc.md`. |

```
ProyectoFerreteria_GRP05/
├── .github/PULL_REQUEST_TEMPLATE/   # Plantillas de PR (feature y release)
├── README.md                       # Actualizado con información del Segundo Parcial
├── changelog.md                    # Registro de contribuciones y correcciones
├── index.html                      # Interfaz e integración de SweetAlert2 mediante CDN
├── css/
│   ├── styles.css
│   ├── components.css              # Estilos de componentes y correcciones de CLS
│   ├── responsive.css              # Diseño responsive para Mobile, Tablet y Desktop
│   └── bootstrap-overrides.css
├── api/
│   └── productos.json              # Única fuente estática de datos del catálogo
├── js/
│   ├── script.js                   # Controlador principal (eventos, DOM y orquestación)
│   ├── models/                     # Clases del dominio (POO)
│   ├── services/                   # Servicios y separación de responsabilidades
│   │   ├── ProcesadorCatalogo.js   # Validación y procesamiento de datos
│   │   ├── ServicioOfertas.js      # Generación dinámica de ofertas
│   │   ├── ServicioDialogos.js     # Wrapper de SweetAlert2: confirmaciones y feedback de éxito
│   │   └── ...                     # Storage, ofertas, categorías, pagos y formateo
│   ├── utils/
│   │   └── storage.js              # Utilidades de Web Storage
│   ├── api/
│   │   └── apiService.js           # Fetch API, errores, reintentos y fallback mediante caché
│   └── test/                       # Testing automatizado con Jasmine
│       ├── testing-doc.md          # Documentación y resultados de testing
│       ├── test-runner.html        # Runner de Jasmine
│       ├── script.spec.js          # Pruebas del controlador
│       ├── models.spec.js          # Pruebas de las clases POO
│       ├── services.spec.js        # Pruebas de los servicios
│       ├── storage.spec.js         # Pruebas de almacenamiento
│       ├── api.spec.js             # Pruebas de Fetch y procesamiento de datos
│       ├── library.spec.js         # Pruebas de la librería externa
│       ├── capturas/               # Evidencias de ejecución de Jasmine
│       └── herramientas/           # Herramientas de medición de cobertura
└── docs/
    ├── 01-mockup/                  # Mockups y estados visuales
    ├── 02-prompts/                 # IA y Prompt Engineering
    │   └── prompts.md
    ├── 03-specs/                   # Especificaciones por rol y actividad
    │   ├── actividad-obligatoria-1/
    │   ├── actividad-obligatoria-2/
    │   ├── primer-parcial/
    │   ├── actividad-obligatoria-3/
    │   ├── actividad-obligatoria-4/
    │   └── segundo-parcial/
    │       ├── spec-dev-async-fetch.md
    │       ├── spec-dev-libreria-externa.md
    │       ├── spec-tester-qa-segundo-parcial.md
    │       └── spec-coord-devops-segundo-parcial.md
    ├── 04-testing/                 # Documentación de testing y QA
    │   ├── testing-doc.md          # Índice de pruebas, hallazgos y correcciones
    │   ├── test-case-1.md
    │   ├── test-case-2.md
    │   ├── test-case-3.md
    │   ├── test-case-4.md
    │   ├── test-case-5.md
    │   ├── ...                     # Test cases de entregas anteriores
    │   ├── test-case-11-lighthouse-baseline.md
    │   ├── test-case-12-lighthouse-post-fetch.md
    │   ├── test-case-13-lighthouse-post-library.md
    │   └── screenshots/
    │       ├── tc-11/              # Evidencias Lighthouse Baseline
    │       ├── tc-12/              # Evidencias Lighthouse Post Fetch
    │       ├── tc-13/              # Evidencias Lighthouse Post Library
    │       └── Issue-213/          # Evidencias e informes de corrección de CLS
    ├── 05-diagramas/
    │   ├── 01-diagrama-de-actividades/
    │   └── 02-diagrama-de-clases/
    ├── 06-storage/                 # Documentación de almacenamiento
    │   └── storage-doc.md
    └── 07-librerias/               # Documentación de librerías externas
        ├── libreria-doc.md         # Integración y utilización de SweetAlert2
        └── screenshots/            # Capturas de los puntos de integración
```

## 🎨 Maqueta de diseño web

El producto final visual es una tienda online con identidad de marca propia (FerroLab), organizada en 4 pantallas principales: Inicio (con carrusel de destacados, ofertas y bloques de confianza), Catálogo (con búsqueda, filtros por categoría y precio, y grid de productos), Carrito de compras (panel lateral deslizable con resumen de costos) y una sección de Contacto/Ubicación integrada en el footer.

El diseño completo puede verse en el mockup de Figma enlazado abajo.

En el Primer Parcial el mockup se adaptó a la grilla de Bootstrap 5: desktop de 1280 px con container de 1140 px y 12 columnas, mobile de 390 px con las columnas apiladas (`col-12`) y la navbar colapsada, y los componentes señalados en cada pantalla (Navbar, Carousel, Offcanvas, Dropdown e iframe de Google Maps dentro de `.ratio.ratio-16x9`).

## 📁 Documentación

**Diseño y antecedentes visuales**

El Segundo Parcial mantiene como base visual el diseño desarrollado
en las entregas anteriores e incorpora nuevos estados de interacción
asociados a la carga asíncrona y SweetAlert2.


- [Mockup base en figma con Bootstrap](https://www.figma.com/design/jX7NrMUtt6Tg7oiYqock6s/Sin-t%C3%ADtulo?node-id=191-963&t=ouTMvmvpb279r7wJ-1)
- [Integración y estados de interacción de SweetAlert2 — Segundo Parcial](docs/07-librerias/libreria-doc.md).
- [Mockup incorporación de estados visuales del flujo de compra](https://www.figma.com/design/jX7NrMUtt6Tg7oiYqock6s/Sin-t%C3%ADtulo?node-id=13-162&p=f&t=yU37ueX5pAf3yZKM-0)

**Documentación histórica de diseño**

- [Mockup Bootstrap exportado (Primer Parcial)](docs/01-mockup/disenio-bootstrap.png)
- [Estados de interacción Bootstrap (Primer Parcial)](docs/01-mockup/estados-bootstrap.png)
- [Estados visuales de la cuarta entrega](docs/01-mockup/cuarta-entrega/README.md): capturas de la interfaz implementada (carrito vacío, método de pago y cuotas, formulario con errores, resumen, confirmación y cancelación). Son capturas de la aplicación real y complementan el mockup de Figma enlazado debajo.
- [Mockup con estilos exportado (Actividad Obligatoria N°2)](docs/01-mockup/actividad-obligatoria-2/dise%C3%B1o-con-estilos.png)

**Especificaciones vigentes — Segundo Parcial Integrador**
- [Specs del Segundo Parcial Integrador](./docs/03-specs/segundo-parcial/)
  - [Tester QA/JS](./docs/03-specs/segundo-parcial/spec-tester-qa-segundo-parcial.md)
  - [Desarrollador JS Asíncrono](./docs/03-specs/segundo-parcial/spec-dev-async-fetch.md)
  - [Coordinador/DevOps](./docs/03-specs/segundo-parcial/spec-coord-devops-segundo-parcial.md)
  - [Desarrollador JS Librerías Externas](./docs/03-specs/segundo-parcial/spec-dev-libreria-externa.md)

**Especificaciones históricas de entregas anteriores**

- [Specs del Primer Parcial](docs/03-specs/primer-parcial/)
- [Specs de la Actividad Obligatoria N.º 3](docs/03-specs/actividad-obligatoria-3/)
- [Specs de la Actividad Obligatoria N.º 4](docs/03-specs/actividad-obligatoria-4/)

**Diagramas**

- [Diagramas de actividades](docs/05-diagramas/01-diagrama-de-actividades/diagramas-doc.md)
- [Diagrama de clases](docs/05-diagramas/02-diagrama-de-clases/diagrama-clases-doc.md)
**Storage**

- [Estrategia de almacenamiento (localStorage vs sessionStorage)](docs/06-storage/storage-doc.md)

**Testing y QA — Segundo Parcial**

- [Documentación de testing con Jasmine](./js/test/testing-doc.md).
- [Pruebas automatizadas con Jasmine](./js/test/).
- [Evidencias de ejecución](./js/test/capturas/).
- [Herramienta de medición de cobertura V8](./js/test/herramientas/cobertura-v8.js).

**Auditorías Lighthouse — Segundo Parcial**

- [TC-11 — Lighthouse Baseline](./docs/04-testing/test-case-11-lighthouse-baseline.md).
- [TC-12 — Lighthouse Post Fetch](./docs/04-testing/test-case-12-lighthouse-post-fetch.md).
- [TC-13 — Lighthouse Post Library](./docs/04-testing/test-case-13-lighthouse-post-library.md).
- [Evidencias de las auditorías Lighthouse](./docs/04-testing/screenshots/).

**Documentación general de testing**

- [Índice de test cases y hallazgos de QA](./docs/04-testing/testing-doc.md).

**Librerías externas — Segundo Parcial**

- [Documentación de integración de SweetAlert2](./docs/07-librerias/libreria-doc.md).
- [Servicio de integración — ServicioDialogos](./js/services/ServicioDialogos.js).
- [Pruebas automatizadas de la librería](./js/test/library.spec.js).
- [Evidencias de integración](./docs/07-librerias/screenshots/).
- [Especificación del Desarrollador JS Librerías Externas](./docs/03-specs/segundo-parcial/spec-dev-libreria-externa.md).

**Gestión del proyecto**

- [Tablero Kanban Segundo Parcial](https://github.com/users/angelgc9107-lgtm/projects/6/views/1)
- [Índice de Prompts](docs/02-prompts/prompts.md)
- [Changelog](changelog.md)
- [Plantillas de Pull Request (feature y release)](.github/PULL_REQUEST_TEMPLATE/)

## 🧪 Pruebas automatizadas con Jasmine

Las pruebas verifican el comportamiento de las clases del dominio,
los servicios, la capa de storage, la carga asíncrona del catálogo,
la integración de SweetAlert2 y el controlador principal.

- **Directorio de pruebas:** `js/test/`
- **Runner:** `js/test/test-runner.html` (servido mediante HTTP).

### Suites de pruebas

| Archivo | Alcance | Specs |
|---|---|---:|
| `models.spec.js` | Clases del dominio, validaciones, serialización y nuevos atributos del catálogo. | 100 |
| `storage.spec.js` | Operaciones de almacenamiento, manejo de errores, persistencia y compatibilidad de datos. | 192 |
| `services.spec.js` | Servicios especializados, incluyendo la generación dinámica de ofertas. | 54 |
| `api.spec.js` | Fetch API, procesamiento de datos, errores, timeout, reintentos, fallback mediante caché y recuperación de la interfaz. | 26 |
| `library.spec.js` | Integración, configuración, confirmación, feedback visual de éxito, comportamiento asíncrono y manejo de errores de SweetAlert2. | 15 |
| `script.spec.js` | Eventos, manipulación del DOM, persistencia, feedback visual de confirmación y regresión de los cuatro flujos funcionales. | 146 |
| **Total** | | **533** |

### Resultado de la corrección RC1

- **Resultado:** 525 specs, 0 failures.
- **Pruebas anteriores:** 501 specs.
- **Nuevas pruebas incorporadas:** 24.
- **Fecha:** 29/11/2026.

Se adaptaron las pruebas existentes y se incorporaron nuevos casos
para verificar la centralización del catálogo, la generación dinámica
de ofertas, la persistencia de los atributos de los productos y
la recuperación ante errores de carga.

### Resultado de la corrección RC10

- **Resultado:** 533 specs, 0 failures.
- **Pruebas anteriores:** 525 specs.
- **Nuevas pruebas incorporadas:** 8.
- **Pruebas existentes adaptadas:** 4.
- **Fecha:** 29/11/2026.
- **Issue asociada:** [#236](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/236).

Se incorporaron seis nuevas pruebas en `library.spec.js` y dos en `script.spec.js` para verificar el diálogo visual de éxito mediante SweetAlert2, la conservación del mensaje DOM, el comportamiento asíncrono y el manejo de errores. También se adaptaron cuatro pruebas existentes del controlador.

**Evidencia:** [Regresión completa RC10 — 533 specs, 0 failures](js/test/capturas/captura-rc10-runner-completo.png).

### Cobertura de código

Las mediciones de cobertura V8 realizadas durante las etapas anteriores se conservan como evidencia histórica en la documentación de testing. No representan una nueva medición del código modificado durante RC1 y RC10.

La última regresión funcional automatizada corresponde a RC10, con 533 specs y 0 failures.

### Documentación y evidencias

- [Documentación de testing con Jasmine](js/test/testing-doc.md).
- [Suites de pruebas automatizadas](js/test/).
- [Capturas de resultados](js/test/capturas/).
- [Herramienta de medición de cobertura V8](js/test/herramientas/cobertura-v8.js).

## ⚠️ Limitaciones conocidas

- **Disponibilidad del catálogo:** si Fetch falla y no existe una
  caché válida, el catálogo no estará disponible. La aplicación
  informa esta situación y permite reintentar la carga.

- **Compatibilidad de la caché:** los productos almacenados antes
  de la RC1 que no contienen los atributos `imagen` y
  `precioAnterior` se recuperan con dichos atributos en `null`
  hasta realizar una carga exitosa mediante Fetch.

- **Persistencia:** el carrito, el historial de pedidos, la secuencia
  de numeración y la caché del catálogo se almacenan en localStorage.
  No se implementó la sincronización del carrito entre pestañas.

- **Datos de storage reservados:** las preferencias, el borrador
  del checkout, los filtros y el mensaje de bienvenida cuentan
  con soporte en la capa de almacenamiento, pero no están
  integrados en los flujos actuales de la aplicación.

- **Dependencias externas:** la disponibilidad de los recursos
  cargados mediante CDN depende de la conexión a Internet.

- **Feedback visual de éxito (RC10):** si SweetAlert2 no está disponible o falla durante la visualización del diálogo de éxito, se conserva el pedido confirmado y el mensaje DOM existente. Si falla el guardado del carrito vacío, se mantiene la advertencia correspondiente sin mostrar el diálogo de éxito.

- **Cobertura de código:** las mediciones de cobertura V8 de
  las entregas anteriores se conservan como evidencia histórica.

### Limitaciones históricas de la cuarta entrega

- **Playwright MCP:** los tests de la cuarta entrega se ejecutaron
  con Playwright (Chromium) por script, no mediante Playwright MCP.
  El criterio figura como no cumplido en
  [spec-tester-qa.md](docs/03-specs/actividad-obligatoria-4/spec-tester-qa.md).

- **Evidencia de prompts del Tester QA:** no se conservaron los
  prompts exactos utilizados para generar las suites originales
  de la cuarta entrega. Esta limitación se encuentra documentada
  en la especificación correspondiente.

## 🔍 Code Reviews

Los code reviews de las Pull Requests son responsabilidad del
rol Coordinador/DevOps.

Los prompts utilizados, los hallazgos identificados, las solicitudes
de cambios (`CHANGES_REQUESTED`), las aprobaciones y el seguimiento
de las revisiones del Segundo Parcial se documentan en la
[especificación del Coordinador/DevOps — Segundo Parcial](docs/03-specs/segundo-parcial/spec-coord-devops-segundo-parcial.md).

La decisión de aprobar e integrar cada cambio corresponde
al revisor humano.

 ### Historial de revisiones anteriores

Las revisiones correspondientes a la Cuarta Entrega se conservan
como antecedente en la
[especificación del Coordinador/DevOps — Cuarta Entrega](./docs/03-specs/actividad-obligatoria-4/spec-devops.md).

En dicha etapa se revisaron las PRs #140, #141, #144,
#150, #156 y #157.



## 🔀 Flujo de ramas y entrega

 ### Segundo Parcial Integrador

- Cada rol trabaja en una rama `feature/...`, con Pull Request
  hacia `develop` y revisión del Coordinador/DevOps.
- La integración de las funcionalidades se realiza en `develop`,
  respetando el orden de dependencias entre los roles.
- La entrega del Segundo Parcial se realiza mediante la rama
  `release/segundo-parcial`.
- GitHub Pages publica la versión correspondiente a la rama
  de release.
- Las correcciones derivadas de las observaciones del docente
  se realizan en ramas `fix/...`, creadas a partir de
  `release/segundo-parcial`, mediante Pull Requests hacia
  dicha rama.
- La integración definitiva a `master` se realiza mediante
  una Pull Request una vez que las correcciones sean aprobadas, sin modificaciones directas sobre esta rama.

 ### Historial de entregas anteriores

- Cada rol trabaja en una rama `feature/...` con Pull Request hacia `develop`, aprobada por otro integrante.
- Las correcciones de la tercera entrega se hicieron con PRs `fix/...` contra `release/tercera-entrega` y se sincronizaron con `develop` mediante un backport.
- La cuarta entrega sale de `release/cuarta-entrega`, con PR hacia `master`, y se publica como release `v1.2-cuarta-entrega`.
- Las correcciones de la cuarta entrega se hicieron con PRs `fix/...` contra `release/cuarta-entrega` y se sincronizaron con `develop` mediante un backport.

### Pruebas incorporadas en el Segundo Parcial

- **Consumo asíncrono de datos (`js/test/api.spec.js`):**
  26 pruebas que verifican respuestas exitosas, errores HTTP y
  de red, timeout, reintentos, validación de JSON, procesamiento
  mediante `map()`, `filter()` y `reduce()`, fallback mediante
  caché y recuperación de la interfaz ante errores de carga.

- **Librerías externas (SweetAlert2):** 15 pruebas específicas en `js/test/library.spec.js`, incluyendo las nueve pruebas originales y las seis incorporadas mediante RC10. Se conservan las pruebas de integración originales de `js/test/script.spec.js`, adaptando cuatro pruebas existentes e incorporando dos nuevas durante RC10.

  Se verifica la configuración de los diálogos, confirmación y cancelación de operaciones, accesibilidad, manejo del foco, tecla Escape, compatibilidad con Bootstrap, feedback visual de éxito, comportamiento asíncrono y manejo de errores.

- **Pruebas de regresión:** verificación del funcionamiento de los cuatro flujos principales después de incorporar Fetch API, SweetAlert2 y las correcciones RC1 y RC10.

#### Resultados de testing por etapa

| Etapa | Specs | Failures |
|---|---:|---:|
| Integración de Fetch API (27/11/2026) | 490 | 0 |
| Incorporación de `library.spec.js` (27/11/2026) | 501 | 0 |
| Corrección RC1 (29/11/2026) | 525 | 0 |
| Regresión posterior a RC9 (29/11/2026) | 525 | 0 |
| Corrección RC10 (29/11/2026) | 533 | 0 |

Las ejecuciones anteriores a la RC1 fueron documentadas por
el Tester QA/JS, incluyendo las verificaciones realizadas
mediante Playwright MCP y las mediciones independientes
de cobertura V8.

#### Corrección RC1 — Centralización del catálogo

La corrección RC1 centralizó los datos de los productos,
las imágenes y los precios anteriores en `api/productos.json`,
eliminando las fuentes estáticas duplicadas.

Se adaptaron las pruebas existentes y se incorporaron 24
nuevas pruebas relacionadas con:

- Validación y serialización de los atributos del catálogo.
- Generación dinámica de ofertas.
- Persistencia y compatibilidad de los datos almacenados.
- Recuperación del catálogo mediante caché.
- Estado de catálogo no disponible y reintento de carga.
- Renderizado dinámico de productos y ofertas.

**Resultado de regresión: 525 specs, 0 failures.**

#### Documentación y evidencias

- [Documentación de testing con Jasmine](js/test/testing-doc.md).
- [Pruebas automatizadas de API](js/test/api.spec.js).
- [Pruebas de la librería externa](js/test/library.spec.js).
- [Integración de SweetAlert2](docs/07-librerias/libreria-doc.md).
- [Evidencias de ejecución](js/test/capturas/).
- [Medición de cobertura con V8](js/test/herramientas/cobertura-v8.js).
- [Spec del Tester QA/JS](docs/03-specs/segundo-parcial/spec-tester-qa-segundo-parcial.md).

## 👥 Integrantes del Grupo

| Nombre y Apellido | Matrícula | Usuario de GitHub | Rol (Segundo Parcial) |
|-----| ----- | ------ | ------ |
| Luciano Barrionuevo | 156398 | @LuchoBarrionuevo13 | Tester QA/JS |
| Alan Diaz | 152841 | @alandox1 |Desarrollador JS Asíncrono |
| Angel Cuarteron | 159438 | @angelgc9107-lgtm | Coordinador/DevOps |
| Thiago Piastrellini | 158097 | @Piastrellini | Desarrollador JS Librerías Externas |
