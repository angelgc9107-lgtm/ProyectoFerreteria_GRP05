# Test Case 15 — Pruebas de regresión posteriores a las correcciones de rendimiento (PR #224)

**Componente:** Carga asíncrona del catálogo, reintentos HTTP, catálogo parcial, integración funcional y estabilidad visual de FerroLab.
**Herramientas:** Jasmine, Playwright (Chromium) y Chrome con acceso al CDN.
**Estado:** Ejecutado el 27/11/2026; resultados iniciales con una falla y tres pendientes de entorno; ejecución posterior con 501 specs y 0 failures.
**Responsables:** @alandox1 — Desarrollador JS Asíncrono (trabajo inicial); @Piastrellini — Desarrollador JS de Librerías Externas (continuación y ejecución con acceso a internet).

## Objetivo y versión

Verificar si los cambios de rendimiento de la [PR #224](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/224), correspondiente a la [Issue #212](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/212), introdujeron regresiones respecto de `develop` y evaluar su combinación con la corrección de CLS de la [PR #223](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/223).

Se formaliza como TC-15 la evidencia existente que respondió al RC03 de la revisión técnica de la PR #224, como prueba adicional del Segundo Parcial en cumplimiento de RC8 documental. No se realizaron nuevas ejecuciones para esta reorganización. La auditoría Lighthouse complementaria se documenta en [TC-14](./test-case-14-lighthouse.md), sin reemplazar TC-11, TC-12 ni TC-13.

## Condiciones y trazabilidad

### Versiones probadas inicialmente

| Versión | Contenido | Commit |
|---|---|---|
| `develop` | Sin cambios, merge de la PR #222 | `5d578a9` |
| Rama de PR #224 | `develop` más cambios de CLS en Tablet, imágenes y documentación | `193614f` (entorno de pruebas) |
| `develop` + PR #223 | `fix/layout-shift-cls` integrada localmente | `71a7d0f` (rama de #223); merge local `da209e1` |
| Combinada | Rama de #224 más `fix/layout-shift-cls`, merge local sin publicar | `9c94a8a` |

Según la documentación original, `193614f` contiene el mismo código que `41c557c` después de aplicar los parches; el código de esa etapa no cambió desde `05c0970`. Los commits posteriores de esa etapa correspondían a documentación.

Los merges locales se realizaron sin conflictos para evaluar el orden de integración previsto, primero #223 y después #224. No se publicaron dichos merges.

### Entorno de ejecución

| Dato | Configuración registrada |
|---|---|
| Fecha | 27/11/2026 |
| Navegador inicial | Chromium mediante Playwright |
| Suites | Jasmine, incluidas las pruebas del Tester QA/JS |
| Bootstrap | Copia local de la versión 5.3.8 |
| Otros recursos del CDN | Sustituidos por archivos vacíos en el entorno inicial sin acceso al CDN |
| CLS | Red de 1,6 Mbps / 150 ms; CPU 4× más lenta; tres corridas por perfil, mediana |
| Versiones exactas de Chromium, Playwright y Jasmine | No especificadas en el documento original |
| Ejecución posterior | Chrome con acceso a internet y al CDN, realizada por Thiago Piastrellini |

## Procedimiento

Reconstrucción a partir del registro original de las pruebas:

1. Preparar `develop`, la rama de #224 y la versión combinada con #223. Preparar también `develop` + #223 para las mediciones de CLS.
2. Verificar antes de las corridas que el servidor entrega el contenido correspondiente a cada versión, mediante la presencia de `fetchpriority="high"` en `index.html` y de la regla de las ofertas en `components.css`.
3. Ejecutar las suites Jasmine en las tres versiones principales y registrar el total de specs, fallos y pendientes.
4. Ejecutar los escenarios de carga asíncrona mediante Playwright.
5. Evaluar catálogo parcial y reintentos por códigos HTTP interceptando las solicitudes.
6. Medir CLS en los perfiles de pantalla bajo las condiciones indicadas y registrar la mediana de tres corridas por perfil.
7. Repetir la suite Jasmine en un equipo con acceso al CDN, sobre el código del commit `ccd5026` de la continuación de la PR #224.

Los resultados iniciales y posteriores se mantienen separados, dado que corresponden a distintos entornos y versiones.

## Resultados y comparación

### Suites automatizadas — Jasmine

| Versión | Specs | Fallos | Pendientes | Evidencia |
|---|---:|---:|---:|---|
| `develop` | 501 | 1 | 3 | [Salida](./screenshots/tc-15/suites-develop.txt) |
| Rama de PR #224 | 501 | 1 | 3 | [Salida](./screenshots/tc-15/suites-rama.txt) |
| Combinada | 501 | 1 | 3 | [Salida](./screenshots/tc-15/suites-combinada.txt) |

La única falla es idéntica en las tres versiones, incluida `develop` sin cambios:

`ServicioDialogos - librería externa > ServicioDialogos - SweetAlert2 real > mantiene Tab dentro del diálogo y Escape cancela y devuelve el foco`.

El mensaje registrado es «SweetAlert2 no cargó desde el CDN para la prueba real.» (`library.spec.js`, línea 39 en la versión evaluada). Las tres pruebas pendientes de `script.spec.js` utilizan `pending(...)` cuando SweetAlert2 no se encuentra disponible.

No se detectó una falla nueva atribuible a la PR #224 en estas ejecuciones. La falla inicial y las tres pruebas pendientes se conservan como limitaciones del entorno, no como pruebas aprobadas.

### Escenarios de carga asíncrona — Playwright

| Versión | Comprobaciones | Coinciden con lo esperado | Evidencia |
|---|---:|---:|---|
| `develop` | 35 | 34 | [Salida](./screenshots/tc-15/escenarios-develop.txt) |
| Rama de PR #224 | 35 | 34 | [Salida](./screenshots/tc-15/escenarios-rama.txt) |
| Combinada | 35 | 34 | [Salida](./screenshots/tc-15/escenarios-combinada.txt) |

La comprobación que no coincide es «ÉXITO» en las tres versiones: se verifican origen `red`, nueve tarjetas, mensaje de éxito, ausencia del botón de reintento, caché guardada y una solicitud. Sin embargo, aparecen dos mensajes de consola asociados con la verificación de integridad de los archivos de SweetAlert2, sustituidos por archivos vacíos en el entorno.

El registro original atribuye esa diferencia al entorno de pruebas; no se presenta como un escenario completamente aprobado.

### Catálogo parcial y reintentos HTTP

Los identificadores RC02 y RC03 de este apartado corresponden a las revisiones de la implementación original, no a la RC8 documental.

| Prueba | `develop` | Rama de PR #224 | Combinada |
|---|---|---|---|
| Catálogo parcial (RC03) | 12/12 | 12/12 | 12/12 |
| Reintentos por HTTP (RC02) | Según lo esperado | Según lo esperado | Según lo esperado |

Comportamiento observado de reintentos:

| Código HTTP simulado | Solicitudes totales |
|---|---:|
| 500, 503 y 599 | 3 |
| 404 y 600 | 1 |

### Estabilidad visual — CLS con Playwright

Se presentan los perfiles de escritorio, Tablet y las variantes de ventana. Mediana de tres corridas por perfil, con red de 1,6 Mbps / 150 ms y CPU 4× más lenta.

| Perfil | `develop` | `develop` + #223 | Rama de PR #224 | Combinada |
|---|---:|---:|---:|---:|
| Escritorio 1350 × 940 | 0,149 | 0 | 0,149 | 0 |
| Tablet 800 × 1024 | 0,462 | 0,140 | 0,003 | 0,003 |
| Ventana chica 1000 × 560 | 0,178 | 0 | 0,178 | 0 |
| Maximizada 1920 × 1080 | 0,077 | 0 | 0,077 | 0 |

En esta etapa histórica, la rama de #224 corrige Tablet, mientras #223 mejora los demás perfiles aquí presentados. La combinación local registra CLS 0 en Escritorio, Ventana chica y Maximizada, y 0,003 en Tablet. La tabla se limita a los perfiles incluidos en el alcance documental; las salidas completas de las pruebas originales se conservan sin alteraciones.

Estos resultados corresponden a las versiones iniciales probadas, anteriores a la eliminación de la reserva de 600 px de #224 en la continuación de la tarea. No representan una nueva medición de la versión final ni sustituyen Lighthouse. Véase [TC-14](./test-case-14-lighthouse.md).

## Corrección de datos informados anteriormente

- El valor original de CLS de Tablet en `develop` es 0,462, no 0,003. La rama de #223 lo reduce a 0,140 en esa etapa de las pruebas.
- Una primera repetición produjo resultados idénticos porque el servidor de la primera versión continuaba respondiendo en las demás. Se repitieron las pruebas verificando el contenido servido mediante los indicadores señalados en el procedimiento.

Se conservan los resultados corregidos y el motivo de la rectificación para mantener la trazabilidad.

## Ejecución posterior con acceso a internet

**Fecha:** 27/11/2026.
**Responsable:** Thiago Piastrellini (@Piastrellini).
**Navegador:** Chrome con acceso al CDN.

| Versión probada | Resultado | Evidencia |
|---|---|---|
| Código del commit `ccd5026`, con eliminación de la reserva de Tablet de 600 px e imágenes WebP | **501 specs, 0 failures** | [Captura de Jasmine](./screenshots/tc-15/suite-thiago-501-0.png) |

La prueba de SweetAlert2 real que fallaba en el entorno inicial pasa en el equipo con internet. Esto respalda la explicación del fallo por falta de acceso al CDN.

La ejecución con 501 specs y 0 failures corresponde al código de `ccd5026`. La versión auditada posteriormente con Lighthouse es `d2ca89d`, con `develop` y #223 integrados. No se afirma que se haya ejecutado Jasmine sobre este último SHA a partir de esta evidencia.

## Limitaciones

- Las pruebas iniciales se realizaron únicamente con Chromium; no se evaluaron otros navegadores.
- El entorno inicial no tenía acceso al CDN; salvo Bootstrap 5.3.8 local, los recursos externos se sustituyeron por archivos vacíos.
- Las condiciones de red y CPU de Playwright aproximan una medición de rendimiento, pero no reemplazan una auditoría Lighthouse.
- No se midió cobertura de código.
- Los errores HTTP 4xx y 5xx se simularon interceptando las solicitudes. No se probó contra un servidor real caído ni se comprobó el timeout real de 8 segundos.
- No se registraron nuevas ejecuciones para RC8 ni se extrapolan las pruebas iniciales a todos los commits posteriores.

## Evidencias originales

### Suites Jasmine

- [develop](./screenshots/tc-15/suites-develop.txt).
- [Rama de #224](./screenshots/tc-15/suites-rama.txt).
- [Combinada](./screenshots/tc-15/suites-combinada.txt).
- [Ejecución posterior: 501 specs, 0 failures](./screenshots/tc-15/suite-thiago-501-0.png).

### Escenarios de carga asíncrona

- [develop](./screenshots/tc-15/escenarios-develop.txt).
- [Rama de #224](./screenshots/tc-15/escenarios-rama.txt).
- [Combinada](./screenshots/tc-15/escenarios-combinada.txt).

### Reintentos HTTP — RC02

- [develop](./screenshots/tc-15/rc02-develop.txt).
- [Rama de #224](./screenshots/tc-15/rc02-rama.txt).
- [Combinada](./screenshots/tc-15/rc02-combinada.txt).

### Catálogo parcial — RC03

- [develop](./screenshots/tc-15/rc03-develop.txt).
- [Rama de #224](./screenshots/tc-15/rc03-rama.txt).
- [Combinada](./screenshots/tc-15/rc03-combinada.txt).

### Mediciones de CLS con Playwright

Se vinculan con TC-14 y se conservan en una sola ubicación para no duplicar archivos:

- [develop](./screenshots/tc-14/cls-develop.txt).
- [develop + #223](./screenshots/tc-14/cls-angel.txt).
- [Rama de #224](./screenshots/tc-14/cls-rama.txt).
- [Combinada](./screenshots/tc-14/cls-combinada.txt).

## Seguimiento de Issues

- [Issue #212](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/212) y [PR #224](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/224): corrección de rendimiento iniciada por @alandox1 y finalizada por @Piastrellini.
- [Issue #213](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/213) y [PR #223](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/223): corrección de CLS realizada por @angelgc9107-lgtm.
- El estado de las issues y sus responsables se mantiene en [testing-doc.md](./testing-doc.md).
- Los resultados de la auditoría Lighthouse final se documentan en [TC-14](./test-case-14-lighthouse.md).

## Conclusión

Las pruebas iniciales no detectaron regresiones nuevas respecto de `develop` en las versiones comparadas. Se conservaron una falla y tres pruebas pendientes en Jasmine, además de una comprobación Playwright no coincidente, asociadas a las limitaciones del entorno original.

**Regresión posterior con acceso al CDN: PASS — 501 specs, 0 failures**, sobre el código del commit `ccd5026`.

Los resultados pertenecen a la PR #224 y a las versiones indicadas; no corresponden a una ejecución nueva del Segundo Parcial ni a la regresión posterior de RC1.
