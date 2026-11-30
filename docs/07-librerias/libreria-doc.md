# Librería externa: SweetAlert2

**Segundo Parcial — Programación Web I (UCES)** · Grupo GRP05 · Proyecto FerroLab
**Responsable:** Thiago Piastrellini (@Piastrellini) — Desarrollador JS Librerías Externas
**Spec:** [`docs/03-specs/segundo-parcial/spec-dev-libreria-externa.md`](../03-specs/segundo-parcial/spec-dev-libreria-externa.md) · **Issue:** [#209](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/209)

## 1. Datos de la librería

| Dato | Valor |
|---|---|
| Nombre | SweetAlert2 |
| Versión | **11.26.25** (fijada en la URL del CDN) |
| Licencia | MIT |
| Documentación oficial | https://sweetalert2.github.io/ |
| Repositorio | https://github.com/sweetalert2/sweetalert2 |
| Paquete | https://www.npmjs.com/package/sweetalert2 |
| Peso | `sweetalert2.min.js` ≈ 15,5 KB y `sweetalert2.min.css` ≈ 5,1 KB comprimidos con gzip; sin dependencias |

## 2. Propósito

Pedir confirmación antes de las acciones que tienen consecuencias que el usuario no puede deshacer desde la interfaz. Antes de esta integración, esas acciones se ejecutaban con un solo clic:

| Acción | Consecuencia sin confirmación |
|---|---|
| Eliminar un producto del carrito | Se pierde el ítem con su cantidad; hay que volver a buscarlo en el catálogo. |
| Confirmar el pedido | Es irreversible: consume un número de pedido, vacía el carrito y cierra el pago. |
| Cancelar el pedido | Se borran los datos del cliente cargados en el formulario. |

Como parte de la corrección RC10 del Segundo Parcial, se amplió la integración de SweetAlert2 para proporcionar feedback visual de éxito después de confirmar correctamente un pedido. El nuevo diálogo utiliza `icon: "success"` mediante `ServicioDialogos.mostrarExito()` y complementa el mensaje DOM existente, sin reemplazarlo ni modificar las reglas de negocio del proceso de compra.

## 3. Beneficios

- **Evita errores del usuario:** un clic accidental en «Eliminar» o «Confirmar pedido» ya no tiene efecto inmediato, y un doble clic no ejecuta la acción dos veces.
- **Decisión informada:** el diálogo de compra muestra el total financiado, el método de pago y las cuotas justo antes de confirmar.
- **Accesibilidad sin código propio:** SweetAlert2 proporciona diálogos con `role="dialog"`, `aria-modal="true"` y gestión del foco. En los diálogos de confirmación, `Esc` equivale a cancelar la acción. En el diálogo de éxito incorporado mediante RC10, `Esc` únicamente cierra el diálogo, sin revertir la operación realizada. El retorno del foco depende de que el elemento previamente enfocado permanezca disponible en el DOM.
- **Diseño consistente:** botones, colores y tipografía del sitio (sección 7).
- **Feedback visual de éxito (RC10):** al completar correctamente una compra, el usuario recibe un diálogo con el icono de éxito y el número de pedido generado, conservando el mensaje DOM y el resumen de la operación.

## 4. Justificación técnica

- **No duplica código propio:** antes de la integración original, la aplicación no tenía ningún paso de confirmación. `mostrarMensaje()` informa el resultado **después** de cada acción y los diálogos de confirmación piden conformidad **antes**. A partir de RC10, el diálogo visual de éxito complementa el mensaje DOM al finalizar correctamente la compra, sin sustituirlo.
- **`window.confirm()` no es una opción:** las consignas prohíben `prompt()`/`alert()`/`confirm()` y la suite verifica que la aplicación no los llama. Además, no se puede estilizar ni mostrar contenido con formato.
- **Bootstrap `Modal`** (ya cargado) necesita marcado HTML fijo para cada diálogo y conectar a mano sus eventos con una promesa. SweetAlert2 genera el diálogo con el contenido de cada caso y devuelve una promesa (`await Swal.fire(...)`), que encaja con el flujo asíncrono del controlador.
- **Rendimiento:** una sola librería liviana, con versión fija y `defer`; el diálogo solo se construye cuando el usuario hace clic.

## 5. Instalación e integración

### 5.1 CDN en `index.html`

Se carga desde jsDelivr con versión fija, integridad SRI y `crossorigin`, con el mismo criterio que Bootstrap. La hoja de estilos va **antes** del CSS propio, para que `css/components.css` pueda ajustar la estética. El script va con `defer`, antes de `js/script.js` (que es un módulo y se ejecuta después de los scripts diferidos):

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sweetalert2@11.26.25/dist/sweetalert2.min.css"
      integrity="sha384-dCW5imOdApH6OwpFau8cZNKjqVbJYnCA5q+8YsMYP3XwXKsV6Jfz1u6MZLnXaBsS" crossorigin="anonymous">
<link rel="stylesheet" href="css/styles.css">
<!-- ... -->
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11.26.25/dist/sweetalert2.min.js"
        integrity="sha384-hW8ZCQHtRH+nVOAkHZ4amZvYsAtKn1ZOvMV6dNag1Rb1thWmLZMBKTRxFV0cOxiK" crossorigin="anonymous" defer></script>
```

Los hashes SRI se calcularon sobre los archivos `dist/` del paquete `sweetalert2@11.26.25` de npm y se comprobaron contra lo que sirve jsDelivr (un spec de la suite lo verifica).

### 5.2 Módulo wrapper: `js/services/ServicioDialogos.js`

`script.js` **no usa `Swal` directamente**: solicita las confirmaciones y el feedback visual de éxito a `ServicioDialogos`, igual que usa `FachadaStorage` para el storage. Así la configuración de la librería queda encapsulada en un solo lugar y los tests pueden reemplazar `globalThis.Swal` por un doble.

| Función | Descripción | Retorno |
|---|---|---|
| `confirmar({ titulo, texto, textoConfirmar, textoCancelar, peligroso, origen })` | Muestra el diálogo. `peligroso` deja el foco inicial en «Cancelar» y usa el estilo de peligro. `origen` es el botón que abrió el diálogo: recibe el foco al cancelar y define dónde se inserta el diálogo. | `Promise<boolean>`: `true` si el usuario confirmó; `false` si canceló, cerró o apretó `Esc` |
| `disponible()` | Indica si SweetAlert2 está cargada. | `boolean` |
| `mostrarExito({ titulo, texto, textoConfirmar })` | Muestra un diálogo visual con `icon: "success"`, un botón de aceptación y sin botón de cancelación. Respeta los estilos propios y la preferencia de movimiento reducido. Si la librería falla, registra el error sin afectar la operación realizada. | `Promise<void>` |

Configuración aplicada a `Swal.fire()`, según la [documentación oficial de opciones](https://sweetalert2.github.io/#configuration):

| Opción | Valor | Motivo |
|---|---|---|
| `titleText` y `text` | Textos del diálogo | En SweetAlert2, `title` y `html` se interpretan como HTML. Los diálogos muestran nombres de productos, así que se pasan siempre como texto plano |
| `icon` | `warning`, `question` o `success` | Advertencia en acciones que pierden datos, pregunta antes de confirmar la compra y feedback visual de éxito después de completar correctamente el pedido. |
| `showCancelButton` | `true` en confirmaciones; `false` en el diálogo de éxito | Permite cancelar una acción antes de ejecutarla. El diálogo de éxito solo informa el resultado de una operación ya realizada. |
| `reverseButtons` | `true` en confirmaciones | «Cancelar» a la izquierda y la acción a la derecha. |
| `showConfirmButton` | `true` en el diálogo de éxito | Permite cerrar el diálogo mediante el botón de aceptación. |
| `confirmButtonText` | Personalizable; `Aceptar` por defecto en `mostrarExito()` | Identifica la acción disponible en cada diálogo. |
| `focusCancel` | `true` si es peligrosa | Un Enter apresurado no borra nada |
| `buttonsStyling: false` + `customClass` | Clases `dialogo-confirmacion*` | Botones y contenedor con el estilo del sitio |
| `target` | Offcanvas o `body` en confirmaciones; `body` en el diálogo de éxito | Evita conflictos con la gestión del foco de Bootstrap. El diálogo de éxito se muestra después de completar la compra, cuando el botón original de confirmación ya fue eliminado del DOM. |
| `stopKeydownPropagation` | `true` | `Esc` cierra solo el diálogo y no también el carrito |
| `returnFocus` | `true` | Habilita el retorno del foco al cerrar el diálogo, cuando el elemento previamente enfocado sigue disponible en el DOM. |
| `showClass` / `hideClass` | Sin animación del popup si hay `prefers-reduced-motion` | Respeta la preferencia de menos movimiento |

**Si la librería falla:** si SweetAlert2 no cargó (CDN caído o bloqueado), las tres acciones de confirmación mantienen el comportamiento anterior a la integración, sin confirmación visual, y se registra el error en consola. Si `Swal.fire()` rechaza o lanza una excepción durante la confirmación, también se registra el error y la acción continúa.

En el diálogo de éxito incorporado mediante RC10, si SweetAlert2 no está disponible o falla durante su ejecución, `mostrarExito()` registra el error sin afectar el pedido ya confirmado. El mensaje DOM, el número de pedido y el resultado de la operación se conservan.

### 5.3 Uso en `js/script.js`

```javascript
import { ServicioDialogos } from "./services/ServicioDialogos.js";

async function ejecutarConConfirmacion(opciones, accion) {
    if (confirmacionEnCurso) return false; // evita que un doble clic repita la acción
    confirmacionEnCurso = true;

    try {
        if (!(await ServicioDialogos.confirmar(opciones))) return false;
        await accion();
        return true;
    } finally {
        confirmacionEnCurso = false;
    }
}
```

Como parte de RC10, `ejecutarConConfirmacion()` espera la ejecución de la acción mediante `await accion()`, permitiendo utilizar tanto acciones síncronas como asíncronas. De esta manera, `confirmacionEnCurso` permanece activo hasta que finaliza la acción y, cuando corresponde, se cierra el diálogo visual de éxito, manteniendo la protección contra dobles clics.

## 6. Ejemplos de uso (puntos de integración)

### Punto 1 — Carrito: eliminar un producto

```javascript
const eliminado = await ejecutarConConfirmacion({
    titulo: `¿Eliminar ${item.nombre} del carrito?`,
    texto: `Tenés ${item.cantidad} unidad(es) en el carrito. Si lo eliminás, vas a tener que agregarlo de nuevo.`,
    textoConfirmar: "Eliminar",
    textoCancelar: "Cancelar",
    peligroso: true,
    origen: boton
}, eliminar);
```

![Confirmación al eliminar un producto del carrito](./screenshots/01-confirmar-eliminar-producto.png)
*El diálogo se inserta dentro del carrito y el foco arranca en «Cancelar».*

![Confirmación al eliminar, en pantalla de celular](./screenshots/05-confirmar-eliminar-movil.png)
*La misma confirmación en un ancho de 390 px.*

### Punto 2 — Confirmación del pedido: confirmar la compra

Sin resumen pendiente no se abre el diálogo y se mantiene el error de RC24.

```javascript
await ejecutarConConfirmacion({
    titulo: "¿Confirmar la compra?",
    texto: [
        `Total financiado: ${FormateadorMoneda.formatear(pago.totalFinanciado)}`,
        `Método de pago: ${metodo}`,
        `Cuotas: ${pago.cuotas} de ${FormateadorMoneda.formatear(pago.valorCuota)}`,
        "Al confirmar se genera el número de pedido y se vacía el carrito."
    ].join("\n"),
    textoConfirmar: "Confirmar compra",
    textoCancelar: "Seguir revisando",
    origen: boton
}, confirmarPedido);
```

![Confirmación de la compra con total, método y cuotas](./screenshots/02-confirmar-compra.png)
*Tarjeta en 3 cuotas: el diálogo muestra el total con recargo y el valor de cada cuota.*

![Pedido confirmado antes de la corrección RC10](./screenshots/04-pedido-confirmado.png)
*Evidencia de la implementación original, anterior a RC10: número de pedido, carrito vacío y pago cerrado, con feedback mediante el DOM.*

#### Ampliación del punto de integración 2 — RC10: feedback visual de éxito

Como resultado de la revisión docente del Segundo Parcial, se incorporó un diálogo visual de éxito después de completar correctamente la confirmación del pedido.

**Observación docente:** [RC10 — Feedback visual de confirmación](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/227#discussion_r4732786296).

La función `confirmarPedido()` del controlador se convirtió en asíncrona para esperar la finalización del diálogo de éxito. El mensaje DOM existente se mantiene y el nuevo diálogo se solicita mediante `ServicioDialogos.mostrarExito()`, sin utilizar directamente SweetAlert2 desde el controlador.

```javascript
if (carritoGuardado) {
    await ServicioDialogos.mostrarExito({
        titulo: "¡Pedido confirmado!",
        texto: `Tu pedido ${numero} se realizó correctamente.`
    });
}
```

El diálogo se muestra únicamente cuando la confirmación del pedido y el guardado del carrito vacío se completan correctamente.

- Si el usuario cancela la confirmación, el diálogo de éxito no se muestra y se conserva el resumen pendiente.
- Si ocurre un error durante la confirmación del pedido, se mantiene el mensaje DOM de error.
- Si el pedido se confirma, pero falla el guardado del carrito vacío, se conserva la advertencia existente sin mostrar el diálogo de éxito.
- Si SweetAlert2 no está disponible o falla al mostrar el diálogo de éxito, el pedido confirmado y su mensaje DOM se conservan.

##### Evidencias visuales de RC10

![RC10 - Diálogo visual de éxito](./screenshots/06-rc10-dialogo-exito.png)
*Diálogo de éxito con el número de pedido generado y el botón «Aceptar».*

![RC10 - Pedido confirmado después del diálogo de éxito](./screenshots/07-rc10-pedido-confirmado.png)
*Conservación del mensaje DOM y del resumen del pedido después de cerrar el diálogo de éxito.*

![RC10 - Diálogo visual de éxito en resolución móvil](./screenshots/08-rc10-dialogo-exito-movil.png)
*Evidencia complementaria del diálogo de éxito en dispositivos móviles.*

### Punto 3 — Confirmación del pedido: cancelar el pedido

Si el formulario está vacío y no hay resumen, no hay datos que perder y cancela sin preguntar.

```javascript
await ejecutarConConfirmacion({
    titulo: "¿Descartar los datos del pedido?",
    texto: "Se borran el nombre, el correo y la dirección cargados. El carrito y las condiciones de pago se conservan.",
    textoConfirmar: "Descartar datos",
    textoCancelar: "Seguir con el pedido",
    peligroso: true,
    origen: boton
}, cancelarPedido);
```

![Confirmación al cancelar el pedido con datos cargados](./screenshots/03-confirmar-cancelar-pedido.png)
*«Seguir con el pedido» conserva el formulario y el resumen.*

## 7. Consistencia visual

Los ajustes están en `css/components.css` (bloque «Diálogos de confirmación»), con las variables `--swal2-*` que expone la librería y las de `css/styles.css`, sin modificar el CSS de la librería:

- Tipografía `--font-family-base` (Inter), colores `--color-ink` y `--color-text-secondary`.
- Borde superior en `--color-red`, radio `--radius-md` y sombra `--shadow-card`, como las tarjetas del sitio.
- Botón de acción con el estilo de los botones del sitio (rojo, mayúsculas); en acciones que pierden datos, `--color-danger`. Botón de cancelar blanco con borde, como botón secundario.
- Íconos con los colores del sitio en lugar de los de la librería.
- El texto conserva los saltos de línea (`white-space: pre-line`) para listar total, método y cuotas.

- **Diálogo de éxito (RC10):** reutiliza las clases personalizadas del wrapper, incorpora el icono de éxito de SweetAlert2 y utiliza un único botón de aceptación, manteniendo la identidad visual de FerroLab sin modificar el CSS de la librería.

## 8. Pruebas

### 8.1 Pruebas de la integración original

En `js/test/script.spec.js`:

- **Flujos existentes:** en cada test se reemplaza `Swal` por un doble que confirma y registra cada llamada (`instalarDobleSwal()`), y las acciones con diálogo se esperan con `clicYEsperar()`. Así todos los flujos pasan por el diálogo, con las mismas comprobaciones de antes.
- **Suite nueva «Controlador - diálogos de confirmación (SweetAlert2)»** (27 specs):
  - Punto 1: contenido del diálogo, cancelar y `Esc` no cambian el carrito ni el storage, foco y estilo de peligro, doble clic, producto inexistente, inserción en el Offcanvas o en `body`.
  - Punto 2: total, método y cuotas; cancelar no consume número de pedido; foco en «Confirmar»; RC24 sin diálogo.
  - Punto 3: con datos pregunta y respeta la respuesta; con el formulario vacío cancela directo.
  - Seguridad, accesibilidad y fallas: texto plano en los tres diálogos, `prefers-reduced-motion`, librería ausente, `Swal.fire()` que rechaza o lanza, y que `script.js` no usa `Swal`.
  - Carga por CDN: versión fija, `integrity`, `crossorigin`, `defer`, orden de carga y hashes SRI.
  - Con la librería real: texto plano frente a HTML malicioso, clases y colores, y el recorrido con teclado desde el carrito.

Resultado histórico de la integración original de SweetAlert2 mediante `js/test/test-runner.html`: **468 specs, 0 failures**. Este resultado corresponde a una versión anterior a las correcciones del Segundo Parcial. Las pruebas con la librería real y la comprobación de los hashes SRI requieren conexión a internet para acceder al CDN.

### 8.2 Pruebas de la corrección RC10

Se amplió la cobertura de Jasmine para verificar el nuevo método `ServicioDialogos.mostrarExito()` y su integración con el flujo de confirmación del pedido.

#### Pruebas del wrapper — `js/test/library.spec.js`

Se incorporaron seis nuevas pruebas:

- Configuración del diálogo de éxito mediante `icon: "success"`, textos planos y estilos propios.
- Personalización del botón de aceptación.
- Espera asíncrona hasta el cierre del diálogo.
- Respeto de la preferencia de movimiento reducido.
- Manejo de la ausencia de SweetAlert2.
- Manejo del rechazo de `Swal.fire()` sin afectar la operación realizada.

#### Pruebas de integración — `js/test/script.spec.js`

Se actualizaron cuatro pruebas existentes:

- Protección contra doble confirmación y generación de un único número de pedido.
- Visualización de las condiciones de compra antes de confirmar y del diálogo de éxito después de completar la operación.
- Ausencia del diálogo de éxito cuando el usuario cancela la confirmación.
- Ausencia del diálogo de éxito cuando falla el guardado de la secuencia del pedido y visualización del diálogo después de un reintento exitoso.

Además, se incorporaron dos nuevas pruebas:

- Conservación de la advertencia DOM sin mostrar el diálogo de éxito cuando falla el guardado del carrito vacío.
- Conservación del pedido confirmado cuando falla la ejecución del diálogo de éxito.

#### Resultados de regresión

**Fecha:** 29/11/2026.

| Suite | Antes de RC10 | Pruebas nuevas | Después de RC10 |
|---|---:|---:|---:|
| `models.spec.js` | 100 | 0 | 100 |
| `storage.spec.js` | 192 | 0 | 192 |
| `services.spec.js` | 54 | 0 | 54 |
| `api.spec.js` | 26 | 0 | 26 |
| `library.spec.js` | 9 | 6 | 15 |
| `script.spec.js` | 144 | 2 | 146 |
| **Total** | **525** | **8** | **533** |

**Resultado de la regresión completa:** 533 specs, 0 failures.

![RC10 - Regresión completa de Jasmine](../../js/test/capturas/captura-rc10-runner-completo.png)

#### Validación funcional manual

| Caso de prueba | Resultado |
|---|---|
| Visualización del diálogo de éxito después de confirmar correctamente el pedido. | PASS |
| Visualización del número de pedido en el diálogo de éxito. | PASS |
| Conservación del mensaje DOM después de cerrar el diálogo. | PASS |
| Conservación del resumen y las condiciones de pago. | PASS |
| Ausencia del diálogo de éxito al cancelar la confirmación de compra. | PASS |
| Conservación del resumen al seleccionar «Seguir revisando». | PASS |

**Resultado:** la corrección RC10 cumple con el feedback visual solicitado por el docente, conserva el mensaje DOM existente y cuenta con cobertura automatizada y evidencias funcionales.

## 9. Enlaces

- Documentación oficial: https://sweetalert2.github.io/
- Opciones de configuración: https://sweetalert2.github.io/#configuration
- Repositorio y versiones: https://github.com/sweetalert2/sweetalert2/releases
- Archivos en el CDN: https://cdn.jsdelivr.net/npm/sweetalert2@11.26.25/dist/
