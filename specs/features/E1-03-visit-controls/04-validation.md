# E1-03 · Validación — Controles de la técnica

> Issue: [#69](https://github.com/femCodersClub-vonage-program/homefix-connect/issues/69)
> Rama: `feat/E1-03-visit-controls`
> Fecha: 2026-12-02

## 1. Resultado

Implementado el cambio de estado de visita desde `IncidentDetail` para la
técnica, con etiquetas `Agendada` / `Completada` / `No completada`, confirmación
inline para correcciones y aviso local para la cancelación.

## 2. Comandos ejecutados

```text
$ pnpm check
$ eslint .
$ pnpm -r typecheck
backend typecheck: Done
frontend typecheck: Done

$ pnpm test
frontend: Test Files 10 passed (10) · Tests 107 passed (107)
backend:  Test Files 22 passed (22) · Tests 277 passed (277)

$ pnpm build
backend build: Done
frontend build: ✓ built in 3.68s
```

Tests nuevos relevantes:

```text
frontend/src/components/VisitControls.test.tsx  → 15 passed
frontend/src/pages/IncidentDetail.test.tsx      → 31 passed
```

### 2.1 Llamada obsoleta tras marcar No completada

`IncidentDetail` solo desmontaba `VideoCall` al llegar a `VIDEO_COMPLETED`.
Ahora también lo desmonta cuando la visita queda `CANCELLED`, para no dejar la
llamada anterior en pantalla. Test:
`desmonta la videollamada al marcar la visita como no completada`.

### 2.2 Bug detectado en prueba manual: la inquilina no veía la corrección

Causa: `useIncident` detenía el polling al llegar a `VIDEO_COMPLETED`. Si la
técnica corregía a `CANCELLED` (la incidencia vuelve a `VISIT_ASSIGNED`), la
vista de la inquilina se quedaba congelada en `Visita realizada`.

Corrección: el polling sigue cada 5 s hasta `CLOSED`. Test de regresión:
`detecta una corrección tras VIDEO_COMPLETED y muestra "No completada"`.


## 3. Smoke local real

Entorno:

```text
$ pnpm db:up && pnpm db:push && pnpm db:seed
$ pnpm dev
backend listening en :3000
Vite ready en :5173
```

Navegador Chromium headless contra
`http://localhost:5173/?incidentId=inc_demo`, sin SMS (solo cancelación).

Evidencia:

```text
beforeRole:
  finalize: false
  visit: "Visita: 28 de noviembre de 2026 a las 23:27 · Agendada"

afterRole (TECHNICIAN):
  buttons: ["Finalizar visita", "No completada", "Entrar a la videollamada"]

confirmation:
  text: "La visita pasará a No completada. No se enviarán notificaciones. ¿Quieres continuar?"
  buttons: ["Cancelar", "Confirmar"]

afterCancel:
  requests: 0
  status: null
  buttons: ["Finalizar visita", "No completada", "Entrar a la videollamada"]

afterConfirm:
  status: "Visita marcada como no completada."
  visit: "Visita: 28 de noviembre de 2026 a las 23:27 · No completada"
  buttons: ["Marcar como Completada", "Videollamada no disponible"]

POST observado:
  url: /api/incidents/inc_demo/visit-status
  X-User-Id: usr_technician_demo
  X-User-Role: TECHNICIAN
  body: {"status":"CANCELLED"}
```

Tras el smoke se restauró la semilla (`pnpm db:seed`) y se pararon backend,
frontend y Postgres (`pnpm db:down`).

### 3.1 Smoke del bug de polling

Con `inc_demo` forzada a `VIDEO_COMPLETED` / `COMPLETED` y la vista de la
inquilina abierta, se envió un `POST /visit-status {status:"CANCELLED"}` como
técnica. La vista se actualizó sola en menos de 5 s:

```text
ANTES:   Estado: Vídeo completado · Visita: ... · Completada · Visita realizada
POST:    200
DESPUÉS: Estado: Visita asignada · Visita: ... · No completada
         Videollamada no disponible
```

Al terminar se restauró `inc_demo` a `VISIT_ASSIGNED` / `CONFIRMED`.

## 4. Criterios de aceptación

| AC | Estado | Evidencia |
|---|---|---|
| AC-01 solo técnica | OK | Test de integración: sin controles como `TENANT`; con controles tras cambiar a `TECHNICIAN`. |
| AC-02 etiquetas y acciones `CONFIRMED` | OK | Test y smoke: `Agendada`, `Finalizar visita`, `No completada`. |
| AC-03 finalize | OK | Test de integración: POST `COMPLETED`, `VideoCall` desmontado, `Visita realizada` y toast. |
| AC-04 No completada con confirmación | OK | Tests + smoke: cancelar no llama; confirmar envía `CANCELLED` y muestra aviso. |
| AC-05 corrección `COMPLETED → CANCELLED` | OK | Test de `VisitControls` e integración con confirmación. |
| AC-06 corrección `CANCELLED → COMPLETED` | OK | Test de `VisitControls` e integración con confirmación. |
| AC-07 errores 403/404/409/500 | OK | Test parametrizado con mensajes definidos. |
| AC-08 `CLOSED` sin controles | OK | Test de `VisitControls`. |
| AC-09 `VideoCall` montado + finalize | OK | Test de integración: finaliza y desmonta `VideoCall`. |
| AC-10 corrección visible por la otra parte | OK | Test de regresión + smoke: la vista pasa de `Visita realizada` a `No completada` sin recargar. |
| AC-11 desmontar llamada al cancelar | OK | Test de integración: `VideoCall` desaparece y queda `Videollamada no disponible`. |

## 5. Pendiente / fuera de alcance

- Toast veraz con resumen de SMS: #76 / E4-01.
- Prueba E2E con Vonage real: no ejecutada para no enviar SMS.
- `ManagerView` mantiene sus etiquetas actuales.
