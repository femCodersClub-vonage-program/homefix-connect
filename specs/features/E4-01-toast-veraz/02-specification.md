# E4-01 · Toast veraz — Especificación

## 1. Eventos (`lib/finishToast.ts` · `detectFinishEvent(previo, actual)`)

Se compara la incidencia leída antes y ahora (`incident.status` + `visit.status`). Primera lectura → nada.

| Prioridad | Evento | Condición |
| --------- | ------ | --------- |
| 1 | `closed` | pasa a `CLOSED` |
| 2 | `not_completed` | la visita pasa a `CANCELLED` (también corrección desde Completada) |
| 3 | `completed` | pasa a «hecha»: visita `COMPLETED`, o incidencia `VIDEO_COMPLETED` con visita no cancelada; incluye la corrección No completada → Completada |

## 2. Mensajes (`FINISH_TOAST_MESSAGES`)

| Caso | Texto |
| ---- | ----- |
| `completed` + todas `DELIVERED` | Visita finalizada. Notificaciones enviadas. |
| `completed` + alguna `FAILED` | Visita finalizada. Algunas notificaciones no se pudieron enviar. |
| `completed` + en cola/enviadas o lista vacía | Visita finalizada. Las notificaciones se están enviando. |
| `completed` + error al consultar o respuesta inválida | Visita finalizada. |
| `not_completed` | Visita marcada como no completada. No se enviaron notificaciones. |
| `closed` | Incidencia cerrada. |

## 3. Hook `useFinishToast(incidentId, role, incident)`

- Devuelve el texto o `null`. Se oculta a los 5 s; si el texto cambia (de «se están enviando» a «enviadas»), cuenta otros 5 s.
- En `completed` llama a `GET /api/incidents/{id}/notifications` con las cabeceras del rol actual (`api/notifications.ts`). Si no están asentadas, repite cada 2 s hasta 5 veces.
- `FinishToast` pasa a recibir `message` en lugar de `open`.

## 4. Cambios en E1-03 (#96)

- `VisitControls`: se quita el aviso local «Visita marcada como no completada.» (lo da el toast). Los toasts de error se mantienen.
- Tests de Miranda ajustados: el mock devuelve notificaciones y se espera el texto nuevo.

## 5. Tests

- `lib/finishToast.test.ts`: detección de eventos y resumen de notificaciones.
- `hooks/useFinishToast.test.tsx`: los 6 casos de la issue + actualización tras polling + ocultado a los 5 s.
- `FinishToast.test.tsx`, `IncidentDetail.test.tsx`, `VisitControls.test.tsx` adaptados.
