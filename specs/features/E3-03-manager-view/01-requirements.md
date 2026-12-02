# E3-03 · Frontend: vista separada de gestora — Requisitos

> Issue: #75 · Asignada a Caro-it (acordado con Miranda en Slack, 30/11) · Rama: `feat/E3-03-manager-view` (desde `main` `c6d62be`)
> Depende de: E3-01 (#73, en main), E3-02 (#74, en main), E0-05 (#80, en main)
> Base: `docs/MVP_EXTENDED.md` D8, §7.1 y tabla E3 · contrato en `backend/openapi.yaml`

## 1. Requisitos (issue #75 + MVP_EXTENDED)

| ID | Requisito |
| -- | --------- |
| R-01 | Vista aparte con `?view=manager` (D8); la vista de inquilina/técnica no cambia |
| R-02 | Sin vídeo: la gestora no entra en la llamada |
| R-03 | Solo lectura: estado de la incidencia, técnica, visita (fecha, estado y, si existe, `completedAt`) |
| R-04 | Lista de notificaciones (`GET /api/incidents/{id}/notifications`): destinataria, rol, estado (`QUEUED`/`SUBMITTED`/`DELIVERED`/`FAILED`), fechas y error. Sin teléfonos (ya no vienen en la API) |
| R-05 | Botón «Cerrar incidencia» (`POST /api/incidents/{id}/close`) habilitado solo con visita `COMPLETED` e incidencia `VIDEO_COMPLETED` |
| R-06 | Cerrada (`closed` / `already_closed`) → se muestra «Cerrada» y el botón desaparece |
| R-07 | Errores: 403 (no es la gestora asignada), 404, 409 («El informe aún no está listo») con mensaje claro |
| R-08 | Tests (Vitest + Testing Library) de la vista, los estados del botón y los errores |

### Derivados

| ID | Requisito | Justificación |
| -- | --------- | ------------- |
| D-01 | Cabeceras `X-User-Id: usr_manager_demo` + `X-User-Role: MANAGER` | Usuaria de demo del seed; mismas cabeceras que en §16 de LOCAL_SETUP |
| D-02 | Tras cerrar, refrescar incidencia y notificaciones | Que la pantalla muestre el estado real del backend |
| D-03 | No tocar `IncidentDetail.tsx` | Lo está cambiando Miranda en la #60 (rama `fix/E0-01-post-hangup-ux`) |

## 2. Preguntas de clarificación

| # | Pregunta | Opciones | Propuesta |
| - | -------- | -------- | --------- |
| Q1 | ¿Dónde van las llamadas y tipos de la gestora? | A) Fichero nuevo `api/manager.ts` (sus propias cabeceras) · B) Ampliar `UserRole` y `userHeaders` en `api/incidents.ts` | **A**: no toca tipos compartidos; si más adelante se unifica, es un cambio pequeño y coordinado con Miranda |
| Q2 | ¿Cómo se refrescan los datos? | A) Polling cada 5 s mientras la incidencia no esté `CLOSED` · B) Solo botón «Actualizar» | **A**: en la demo se ve en directo cómo los SMS pasan de `QUEUED` a `DELIVERED` |
| Q3 | ¿Confirmación antes de cerrar? | A) Botón directo · B) Segundo paso en la página («¿Seguro?» + Confirmar/Cancelar), sin `window.confirm` | **B**: cerrar no tiene vuelta atrás y evita cierres por error en la demo |
| Q4 | ¿Enlace desde la vista de inquilina/técnica a la de gestora? | A) No, solo por URL `?view=manager` · B) Sí, un enlace | **A**: no toca `IncidentDetail.tsx` (D-03); en la demo se abre una tercera pestaña |
| Q5 | ¿Qué se muestra si la visita está `CANCELLED` («No completada»)? | A) Botón deshabilitado con el texto «La visita no se completó: no se puede cerrar» · B) Ocultar el botón | **A**: la gestora entiende por qué no puede cerrar (escenario 2 de MVP_EXTENDED) |

## 3. Decisiones de clarificación acordadas

Carolina, 02/12 (opciones recomendadas): **Q1 = A**, **Q2 = A**, **Q3 = B**, **Q4 = A**, **Q5 = A**.
