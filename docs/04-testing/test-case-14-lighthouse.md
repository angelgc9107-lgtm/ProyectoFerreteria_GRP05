# Test Case 14 — Lighthouse posterior a las correcciones de rendimiento (PR #224)

**Componente:** Página principal de FerroLab (`/`).
**Herramienta:** Chrome DevTools — Lighthouse; mediciones complementarias de CLS con Playwright documentadas en TC-15.
**Estado:** Ejecutado el 27/11/2026. Las tres corridas Desktop finales cumplen los umbrales establecidos.
**Responsables:** @alandox1 — Desarrollador JS Asíncrono (autor original y auditoría inicial); @Piastrellini — Desarrollador JS de Librerías Externas (continuación y auditoría final).

## Objetivo y versión

Verificar el rendimiento de las correcciones de la [Issue #212](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/212), implementadas mediante la [PR #224](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/224), y registrar su efecto observado junto con la corrección de CLS de la [PR #223](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/223) (Issue #213).

Se trata de una prueba adicional del Segundo Parcial que formaliza la auditoría existente de la PR #224 en respuesta a RC8 documental. No reemplaza las auditorías [TC-11](./test-case-11-lighthouse-baseline.md), [TC-12](./test-case-12-lighthouse-post-fetch.md) ni [TC-13](./test-case-13-lighthouse-post-library.md). Se conserva la auditoría inicial de Alan y la final de Thiago, sin realizar nuevas mediciones para esta reorganización. El alcance de este test case se limita a la evaluación Lighthouse Desktop, en concordancia con TC-11, TC-12 y TC-13. Las evidencias originales de las demás ejecuciones se conservan sin formar parte de esta comparación.

El commit auditado en la versión final es [`d2ca89d`](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/commit/d2ca89d), correspondiente a `fix/lighthouse-rendimiento-fetch` con `develop` integrado, que ya contiene la PR #223.

Los cambios registrados respecto de `develop` son:

- Conversión de las imágenes de bienvenida a WebP: `bienvenido1.webp` de 57 KB y `bienvenido2.webp` de 47 KB (antes, PNG de 404 KB y 365 KB, respectivamente).
- Incorporación de `fetchpriority="high"` y atributos `width` y `height` a dichas imágenes.
- Incorporación de `loading="lazy"` al listado.
- Eliminación de la reserva de altura de 600 px para Tablet de la PR #224, que sobrescribía la reserva de 615 px de la PR #223.

## Condiciones y trazabilidad

| Dato | Auditoría inicial | Auditoría final Desktop |
|---|---|---|
| Responsable | Alan Díaz (@alandox1) | Thiago Piastrellini (@Piastrellini) |
| Fecha y hora | 27/11/2026, aproximadamente 15:01 | 27/11/2026, 23:01, 23:03 y 23:04 (hora argentina) |
| Rama / versión | `fix/lighthouse-rendimiento-fetch` sin #223 | Rama de #224 con `develop` y #223 integrados |
| Commit | No registrado | `d2ca89d` |
| Herramienta | Chrome DevTools — Lighthouse | Chrome DevTools — Lighthouse |
| Versiones de Lighthouse y navegador | No registradas | Referenciadas en [Runtime settings](./screenshots/tc-14/09-runtime-settings.png); valores no transcritos en el documento original |
| Modo y dispositivo | No registrados | Navigation / Desktop |
| URL | No registrada | `http://127.0.0.1:8000/` |
| Servidor | No registrado | `npx http-server -p 8000`, caché por defecto de 3600 s |
| Ventana | No registrada | Incógnito, maximizada |
| Categorías | Performance, Accessibility, Best Practices y SEO | Performance, Accessibility, Best Practices y SEO |

## Procedimiento

Reconstrucción del procedimiento a partir de la documentación original:

1. Auditar la rama de la PR #224 sin la corrección de CLS de #223 y registrar las cuatro categorías de Lighthouse.
2. Integrar `develop` con la corrección #223 en la rama de #224 y considerar los cambios finales de imágenes y estilos registrados en `d2ca89d`.
3. Servir la versión final con `npx http-server -p 8000`.
4. Acceder a `http://127.0.0.1:8000/` desde Chrome en una ventana de incógnito maximizada.
5. Ejecutar Lighthouse en modo Navigation / Desktop tres veces y conservar los puntajes, métricas y condiciones disponibles.
6. Comparar los resultados Desktop con TC-11, TC-12 y la segunda ejecución de TC-13, dejando explícitas sus limitaciones de comparabilidad.

## Resultados y comparación

### Auditoría inicial — Rama de la PR #224 sin #223

| Categoría | Resultado |
|---|---:|
| Performance | 86 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |

Performance no alcanzó el umbral de 95. El commit, las versiones, el servidor, el tamaño de ventana y las métricas no fueron registrados. La auditoría se conserva como antecedente, no como una comparación controlada con la versión final. En esa versión no estaban presentes las imágenes WebP ni la reserva de altura de #223; el documento original informa un CLS de escritorio aproximado de 0,15 para dicha versión, no como métrica registrada de esta corrida.

### Auditoría final — Tres corridas Desktop

| Categoría | Corrida 1 | Corrida 2 | Corrida 3 | Umbral | Estado |
|---|---:|---:|---:|---:|---|
| Performance | 100 | 100 | 100 | ≥95 | Cumple |
| Accessibility | 100 | 100 | 100 | ≥95 | Cumple |
| Best Practices | 100 | 100 | 100 | ≥95 | Cumple |
| SEO | 100 | 100 | 100 | ≥95 | Cumple |

| Métrica | Corrida 1 | Corrida 2 | Corrida 3 |
|---|---:|---:|---:|
| FCP | 0,6 s | 0,5 s | 0,5 s |
| LCP | 0,7 s | 0,7 s | 0,7 s |
| TBT | 0 ms | 0 ms | 0 ms |
| CLS | 0 | 0 | 0 |
| Speed Index | 0,6 s | 0,5 s | 0,5 s |

Las tres corridas cumplen el umbral de 95 puntos en las cuatro categorías y registran CLS 0.

### Comparación con las auditorías anteriores

| Categoría o métrica | TC-11 | TC-12 | TC-13 (segunda ejecución) | TC-14 Desktop final | Diferencia TC-14 − TC-13 |
|---|---:|---:|---:|---:|---:|
| Performance | 92 | 86 | 96 | 100 | +4 puntos |
| Accessibility | 100 | 100 | 100 | 100 | 0 |
| Best Practices | 77 | 77 | 100 | 100 | 0 |
| SEO | 100 | 100 | 100 | 100 | 0 |
| FCP | 0,5 s | 0,5 s | 0,5 s | 0,5–0,6 s | 0 a +0,1 s |
| LCP | 1,1 s | 1,2 s | 1,2 s | 0,7 s | −0,5 s |
| TBT | 0 ms | 0 ms | 0 ms | 0 ms | 0 ms |
| CLS | 0,148 | 0,230 | 0,075 | 0 | −0,075 |
| Speed Index | 0,5 s | 0,5 s | 0,5 s | 0,5–0,6 s | 0 a +0,1 s |

Las diferencias son valores posteriores menos anteriores, calculados a partir de las mediciones originales. Respecto de TC-11, Performance aumenta 8 puntos y Best Practices aumenta 23; respecto de TC-12, Performance aumenta 14 puntos y Best Practices aumenta 23.

## Análisis de resultados

- **Performance:** se cumple el criterio de la Issue #212 (≥95) en las tres corridas Desktop finales.
- **CLS:** el resultado de 0 es consistente con la reserva de espacio de `#ofertas-productos` de la PR #223 (308 px en Desktop y 615 px en Tablet). Las mediciones complementarias históricas de CLS con Playwright se detallan en [TC-15](./test-case-15-lighthouse.md).
- **LCP:** la disminución observada de 1,2 s a 0,7 s es consistente con la conversión de las imágenes de bienvenida a WebP y la prioridad de descarga de la imagen LCP. No se aisló experimentalmente el aporte de cada modificación.
- **Best Practices:** la versión final incorpora la corrección de Google Maps a pedido de la PR #221 (Issue #214). Los 100 puntos observados no constituyen por sí solos una comprobación específica de cookies después de activar el mapa.

Se conservan como recomendaciones no implementadas en la PR #224 la minificación, la carga a pedido de SweetAlert2 y la revisión de la caché del servidor.

## Limitaciones

- TC-11 y TC-12 utilizaron Lighthouse 13.5.0 y Chromium 158; TC-13 utilizó Lighthouse 13.3.0 y Chromium 150, en otros equipos.
- Las condiciones de red y caché de las auditorías anteriores no quedaron registradas completamente.
- Las diferencias de hasta 0,1 s en FCP y Speed Index se consideran compatibles con la variación entre corridas; no prueban una mejora o regresión por sí solas.
- La comparación no permite atribuir los cambios exclusivamente a una PR.
- La auditoría inicial carece de datos completos de trazabilidad.
- No se realizó una nueva auditoría con motivo de RC8. La documentación original dejaba la verificación posterior al merge sobre `develop` a cargo de QA; aquí se acredita la auditoría sobre `d2ca89d`, no una ejecución posterior adicional.

## Evidencias originales

### Corridas Desktop finales

| Corrida | Puntajes | Métricas |
|---|---|---|
| 1 | [Puntajes](./screenshots/tc-14/01-desktop-corrida1-puntajes.png) | [Métricas](./screenshots/tc-14/02-desktop-corrida1-metricas.png) |
| 2 | [Puntajes](./screenshots/tc-14/03-desktop-corrida2-puntajes.png) | [Métricas](./screenshots/tc-14/04-desktop-corrida2-metricas.png) |
| 3 | [Puntajes](./screenshots/tc-14/05-desktop-corrida3-puntajes.png) | [Métricas](./screenshots/tc-14/06-desktop-corrida3-metricas.png) |

### Condiciones de ejecución

- [Runtime settings — condiciones y versiones de la corrida 1](./screenshots/tc-14/09-runtime-settings.png).

### Salidas complementarias de CLS (Playwright)

Las siguientes salidas pertenecen a las pruebas históricas de regresión de [TC-15](./test-case-15-lighthouse.md), no a las tres corridas Lighthouse finales:

- [develop](./screenshots/tc-14/cls-develop.txt).
- [develop + PR #223](./screenshots/tc-14/cls-angel.txt).
- [Rama de PR #224](./screenshots/tc-14/cls-rama.txt).
- [Versión combinada](./screenshots/tc-14/cls-combinada.txt).

## Seguimiento de Issues

| Issue | Responsable / contribución | PR y alcance |
|---|---|---|
| [#212](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/212) | @alandox1 — inicio; @Piastrellini — finalización | [#224](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/224) — rendimiento |
| [#213](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/213) | @angelgc9107-lgtm — Coordinador/DevOps | [#223](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/223) — CLS |
| [#214](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/issues/214) | @Piastrellini — Desarrollador JS de Librerías Externas | [#221](https://github.com/angelgc9107-lgtm/ProyectoFerreteria_GRP05/pull/221) — Google Maps |

La auditoría original responde al RC01 de la revisión técnica de la PR #224. El seguimiento de estados y responsables se centraliza en [testing-doc.md](./testing-doc.md), evitando duplicar estados susceptibles de quedar desactualizados.

## Conclusión

**PASS para Desktop en el commit auditado `d2ca89d`:** las tres ejecuciones registran 100 puntos en todas las categorías, LCP de 0,7 s y CLS 0.

La formalización como TC-14 conserva los resultados dentro del alcance Desktop, sus autores y sus limitaciones. Las demás evidencias originales se mantienen sin modificación. No reemplaza TC-11, TC-12 ni TC-13.
