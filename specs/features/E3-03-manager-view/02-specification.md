# E3-03 · Vista separada de gestora — Especificación

> Issue: #75 · Requisitos y decisiones: `01-requirements.md` (Q1=A, Q2=A, Q3=B, Q4=A, Q5=A)

## 1. Entrada

- `http://localhost:5173/?view=manager&incidentId=inc_demo` (sin `incidentId` → `inc_demo`).
- Cualquier otro valor de `view` (o ninguno) → la vista actual de inquilina/técnica, sin cambios.

## 2. Datos y llamadas (`frontend/src/api/manager.ts`)

Todas con `X-User-Id: usr_manager_demo` y `X-User-Role: MANAGER`.

| Función | Llamada | Respuesta |
| ------- | ------- | --------- |
| `getManagerIncident(id)` | `GET /api/incidents/{id}` | `Incident` |
| `getNotifications(id)` | `GET /api/incidents/{id}/notifications` | `NotificationList` |
| `closeIncident(id)` | `POST /api/incidents/{id}/close` (cuerpo `{}`) | `CloseIncidentResponse` |

Tipos sacados de `api/generated/openapi.d.ts`. No se toca `api/incidents.ts`.

## 3. Refresco (Q2)

- Incidencia y notificaciones: cada 5 s mientras la incidencia no esté `CLOSED`; después se para.
- Claves de caché propias (`manager-incident`, `manager-notifications`) para no mezclar con la vista de inquilina/técnica, que usa otras cabeceras.
- Tras cerrar (éxito o error) se invalidan las dos.

## 4. Pantalla (`frontend/src/pages/ManagerView.tsx`)

1. Título de la incidencia + «Vista de gestora».
2. **Incidencia**: estado, técnica, visita (fecha · estado), «Completada el …» si `visit.completedAt` y estado de la sesión de vídeo (`PENDING` Pendiente · `ACTIVE` En curso · `ENDED` Finalizada · sin sesión «Sin sesión»).
3. **Notificaciones (SMS)**: tabla con destinataria, rol, estado, enviado, entregado y error. Vacía → «Todavía no se ha enviado ningún SMS.». Error → «No se pudieron cargar las notificaciones.».
4. **Cierre**:

| Situación | Se muestra |
| --------- | ---------- |
| Incidencia `CLOSED` (o cierre correcto) | «Incidencia cerrada», sin botón |
| `VIDEO_COMPLETED` + visita `COMPLETED` | Botón «Cerrar incidencia» habilitado |
| Visita `CANCELLED` (Q5) | Botón deshabilitado + «La visita no se completó: no se puede cerrar.» |
| Otro caso | Botón deshabilitado + «Se podrá cerrar cuando la técnica marque la visita como completada.» |

Confirmación en la página (Q3): al pulsar «Cerrar incidencia» aparece «¿Seguro que quieres cerrar la incidencia? No se puede deshacer.» con «Confirmar cierre» y «Cancelar». Sin `window.confirm`.

## 5. Toast y errores

Al cerrar (criterio de la issue: «POST close → toast + estado actualizado»; «403/409 → toast»): toast arriba a la derecha 5 s, reutilizando la clase `.toast`. Éxito → «Incidencia cerrada correctamente.» (`role="status"`); error → mensaje de la tabla (`role="alert"`, fondo rojo).


| Dónde | Código | Mensaje |
| ----- | ------ | ------- |
| Cargar incidencia | 403 | No tienes permiso para ver esta incidencia. |
| Cargar incidencia | 404 | Incidencia no encontrada |
| Cargar incidencia | otro | No se pudo cargar la incidencia |
| Cerrar | 409 | El informe aún no está listo: la visita no está completada. |
| Cerrar | 403 | No eres la gestora asignada a esta incidencia. |
| Cerrar | otro | No se pudo cerrar la incidencia. |

## 6. Textos de estado

- Notificación: `QUEUED` En cola · `SUBMITTED` Enviado · `DELIVERED` Entregado · `FAILED` Fallido.
- Rol: `TENANT` Inquilina · `TECHNICIAN` Técnica · `MANAGER` Gestora.
- Incidencia y visita: los mismos textos que `IncidentDetail` (copiados en la vista para no tocar ese fichero; D-03).

## 7. Tests

`ManagerView.test.tsx`: datos + cabeceras de gestora, lista vacía, botón deshabilitado (visita confirmada y visita cancelada), flujo de cierre con confirmación, cancelar sin llamada, 409 al cerrar, 403 y 404 al cargar, ya cerrada. `App.test.tsx`: `getViewFromUrl` y render de la vista con `?view=manager`.
