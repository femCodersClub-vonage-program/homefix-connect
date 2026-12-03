# E1-03 · Frontend: controles de la técnica y etiquetas de visita

## Caso de uso (fijo)

La técnica ve el estado de la visita (Agendada/Completada/No completada) y tiene botones para Finalizar o marcar No completada (con confirmación).

## Criterio de aceptación (fijo, conductual)

- [ ] Solo `TECHNICIAN` ve los controles.
- [ ] Etiquetas: Agendada (`CONFIRMED`), Completada (`COMPLETED`), No completada (`CANCELLED`).
- [ ] Botón `Finalizar visita` → `POST /visit-status` con `COMPLETED` → toast + desmonta `VideoCall`.
- [ ] Botón `No completada` (con confirmación) → `POST` con `CANCELLED` → aviso local.
- [ ] Corrección: si ya Completada, botón `Marcar como No completada`; si No completada, `Marcar como Completada`.
- [ ] Tests de componente.

## Qué hace / cómo lo hace

- **Qué:** la técnica puede completar, marcar como no completada y corregir el estado de la visita desde `IncidentDetail`, sin `curl`.
- **Cómo:** nuevo `VisitControls` dentro de la tarjeta «Incidencia»; mutation `useVisitStatus` con `postJson` y cabeceras de técnica; invalidación de `['incident', incidentId]`; toast local para cancelación/errores y toast existente para `VIDEO_COMPLETED`.
- **Decisiones:** confirmación para `No completada` y para corregir a `Completada`; etiquetas unificadas en `IncidentDetail`; `ManagerView` fuera de alcance.

## Especificación incompleta — definición mínima

- **Datos mínimos:** `Incident.status`, `Incident.visit.status`, `role` local. No se añaden campos.
- **Estados / enums:** `VisitStatus.CONFIRMED`, `COMPLETED`, `CANCELLED`; `IncidentStatus.CLOSED`; sin enums nuevos.
- **Payload / contrato:** `POST /api/incidents/{id}/visit-status` ya existe con `{ status: "COMPLETED" | "CANCELLED" }`. No se toca `openapi.yaml`.
- **Errores:** `403` → no eres la técnica; `404` → incidencia no encontrada; `409` → cerrada o sin sesión; `500`/red → error genérico. Todos como aviso, sin romper la vista.

## Reglas de negocio

- Solo la técnica asignada; el backend sigue validando permisos.
- `CLOSED` no muestra controles.
- `PENDING` no muestra acciones.
- «Colgar» y «Finalizar visita» son acciones distintas.
- Corregir a `COMPLETED` puede enviar SMS; corregir a `CANCELLED` no envía SMS nuevos ni retira los ya enviados.
- Sin sesión de vídeo, el backend responde `409` y la UI muestra el error.

## Dependencias

- **Hard:** E0-01 (#60, mergeado), E0-03 (#92, mergeado), E1-02 (mergeado).
- **Soft:** ninguna.

## Rama sugerida

`feat/E1-03-visit-controls`
