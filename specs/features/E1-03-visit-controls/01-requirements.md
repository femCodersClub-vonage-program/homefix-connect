# E1-03 · Controles de la técnica y etiquetas de visita

> Issue: [#69](https://github.com/femCodersClub-vonage-program/homefix-connect/issues/69)
> Rama sugerida: `feat/E1-03-visit-controls`
> Base: `main` @ `97baa4c`

## 1. Resumen del problema

La técnica ya puede cambiar el estado de la visita por API (`POST /api/incidents/{id}/visit-status`), pero en la interfaz no existen los botones para hacerlo. Sin esta tarea, la única forma de completar o corregir una visita es `curl` o la red de seguridad del webhook, y la inquilina no llega al estado final `Visita realizada` desde el flujo normal.

El valor de E1-03 es cerrar el ciclo de vida de la visita desde la UI: la técnica decide si la visita se completó o no, y puede corregirse mientras la incidencia no esté cerrada.

## 2. Casos de uso afectados

- `docs/MVP_EXTENDED.md` §3.1: camino principal `Técnica pulsa «Finalizar visita»`.
- `docs/MVP_EXTENDED.md` §3.2: marcar «No completada» con confirmación y corregir después.
- `docs/MVP_EXTENDED.md` §2, D1/D3/D5/D6: la técnica decide; corrección permitida; «Colgar» ≠ «Finalizar».
- `docs/MVP_DEFINITION.md`: la videollamada termina y se envían SMS al completar la visita.

## 3. Comportamiento actual vs esperado

### Actual

- `IncidentDetail` solo muestra datos y los controles de llamada (`Entrar a la videollamada` / `VideoCall`).
- Las etiquetas de visita son `Confirmada` y `Cancelada`.
- `useFinishToast` solo reacciona a la transición `VIDEO_COMPLETED` (`frontend/src/hooks/useFinishToast.ts:15`).
- El backend E1-02 ya acepta `COMPLETED` / `CANCELLED` con cabeceras de técnica.

### Esperado

- Solo con rol `TECHNICIAN` aparecen los controles de visita.
- Etiquetas de UI: `CONFIRMED` = **Agendada**, `COMPLETED` = **Completada**, `CANCELLED` = **No completada**.
- `Finalizar visita` → `POST /visit-status { status: "COMPLETED" }` → toast de fin + desmontaje de `VideoCall` si estaba montado.
- `No completada` pide confirmación → `POST /visit-status { status: "CANCELLED" }` → toast/aviso sin SMS.
- Corrección: si ya está `COMPLETED`, se ofrece `Marcar como No completada`; si está `CANCELLED`, se ofrece `Marcar como Completada`.
- Errores `403/404/409/500` se muestran como aviso de error sin romper la vista.
- Tests de componente para visibilidad, acciones, confirmación, corrección y errores.

## 4. Fuera de alcance

- Backend, `openapi.yaml`, `schema.prisma` o migraciones.
- Cambiar el significado de `Colgar` o hacer que colgar complete la visita.
- Toast veraz con resumen real de SMS (E4-01 / #76); aquí solo se usa el toast/aviso mínimo del issue.
- Vista de gestora (`ManagerView`) y sus etiquetas.
- Rediseño general de la página o de `VideoCall`.
- Login real; se mantiene el selector de rol simulado.

## 5. Dependencias

- **Hard:** E0-01 (#60, mergeado), E0-03 (#92, mergeado), E1-02 (backend `visit-status`, mergeado).
- **Soft:** ninguna pendiente. El contrato y los tipos generados ya incluyen `VisitStatusRequest` y `VisitStatusResponse`.

## 6. Requisitos clasificados

| ID | Tipo | Requisito | Fuente |
|---|---|---|---|
| R-01 | Explícito | Solo `TECHNICIAN` ve los controles | Issue #69 |
| R-02 | Explícito | Etiquetas Agendada / Completada / No completada | Issue #69 + D4/D5 |
| R-03 | Explícito | `Finalizar visita` → POST COMPLETED → toast + desmonta `VideoCall` | Issue #69 + §3.1 |
| R-04 | Explícito | `No completada` con confirmación → POST CANCELLED → toast | Issue #69 + §3.2 |
| R-05 | Explícito | Corrección Completada ↔ No completada | Issue #69 + D3 |
| R-06 | Explícito | Tests de componente | Issue #69 |
| R-07 | Derivado | Errores 403/404/409/500 como aviso de error | Issue #69 + patrón `ManagerView` |
| R-08 | Derivado | Botones deshabilitados y texto de progreso durante la mutation | Patrón del proyecto |
| R-09 | Derivado | No mostrar controles si la incidencia está `CLOSED` | Backend devuelve 409; no tiene sentido ofrecer acciones |
| R-10 | Derivado | Unificar etiquetas en `IncidentDetail` para inquilina y técnica | D4/D5; el componente es compartido |
| R-11 | Derivado | Invalidar/actualizar `['incident', id]` tras la mutation | React Query ya usado en el proyecto |

## 7. Preguntas de clarificación

1. **Toast de «No completada»**: `useFinishToast` actual solo se dispara con `VIDEO_COMPLETED`. ¿Añadimos ya un aviso local para CANCELLED en #69 (cumple el AC) y #76 lo unifica después? **Recomendado: sí, aviso local mínimo.**
2. **Confirmación de la corrección a Completada**: marcar desde `CANCELLED` a `COMPLETED` envía SMS. ¿También pedimos confirmación ahí, o solo para «No completada»? **Recomendado: confirmar también la corrección a Completada.**
3. **Visibilidad de controles**: ¿los mostramos solo si hay visita y la incidencia no está `CLOSED`, dentro de la tarjeta «Incidencia»? **Recomendado: sí; si no hay sesión de vídeo, dejar que el backend responda 409 y mostrar el error.**
4. **Alcance de etiquetas**: ¿cambiamos `Confirmada/Cancelada` a `Agendada/No completada` también para la inquilina en esta misma vista? **Recomendado: sí, unificar en `IncidentDetail`; `ManagerView` queda fuera.**

## 8. Decisiones de clarificación acordadas

| # | Decisión | Respuesta |
|---|---|---|
| Q1 | Toast de «No completada» | Se añade un aviso local mínimo en #69; #76 lo unificará después. |
| Q2 | Confirmación de corrección a Completada | Sí: también se confirma, porque dispara SMS. |
| Q3 | Ubicación de controles | Dentro de la tarjeta «Incidencia», debajo del estado de la visita. Solo si hay visita y la incidencia no está `CLOSED`. |
| Q4 | Etiquetas para la inquilina | Se unifican en `IncidentDetail`: Agendada / Completada / No completada. `ManagerView` queda fuera de #69. |

## 9. Archivos candidatos

- `frontend/src/pages/IncidentDetail.tsx`: etiquetas, visibilidad de controles, toast local de acción.
- `frontend/src/components/VisitControls.tsx` (nuevo): botones, confirmación y estados de progreso.
- `frontend/src/hooks/useVisitStatus.ts` (nuevo): mutation + invalidación de `['incident', id]`.
- `frontend/src/api/visits.ts` (nuevo) o ampliación de `api/incidents.ts`: `changeVisitStatus`.
- `frontend/src/pages/IncidentDetail.test.tsx`: tests de integración de la vista.
- `frontend/src/components/VisitControls.test.tsx` (nuevo, si se separa la lógica).
- `frontend/src/index.css`: estilos mínimos para el bloque de confirmación/acciones.
