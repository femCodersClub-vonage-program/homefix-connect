# E0-01 · UX post-colgado — Análisis inicial

> **Issue:** [#60](https://github.com/femCodersClub-vonage-program/homefix-connect/issues/60) · **Estado:** análisis y D-01 cerrada; pendiente de aprobación del plan. **No tocar código hasta aprobación explícita.**

## 1. Resumen del problema

Cuando la visita termina, el frontend sigue mostrando la videollamada aunque la incidencia ya esté en `VIDEO_COMPLETED`. La persona usuaria no ve el estado final (“Visita realizada”) sin recargar la página. El valor de la tarea es cerrar ese gap de UX en el flujo post-colgado.

## 2. Casos de uso afectados

- `docs/MVP_DEFINITION.md`: escenario 4, aviso visual de fin de visita.
- `docs/MVP_EXTENDED.md`: E0-01, UX post-colgado.
- Issue #60: al pasar a `VIDEO_COMPLETED`, desmontar o resetear la llamada y mostrar “Visita realizada” sin recargar.

## 3. Comportamiento actual vs esperado

### Actual

- `frontend/src/pages/IncidentDetail.tsx:147` renderiza `VideoCall` siempre que exista `videoToken.data`, sin mirar el estado de la incidencia.
- `frontend/src/hooks/useIncident.ts:8-10` deja de hacer polling al llegar a `VIDEO_COMPLETED`, pero la vista no reacciona al nuevo estado.
- El toast de `useFinishToast` sí detecta la transición a `VIDEO_COMPLETED`; la llamada sigue montada.
- Al desmontar `VideoCall`, `useVideoCall` limpia publisher, suscripción y sesión; la cámara se apaga.

### Esperado

- Al recibir `VIDEO_COMPLETED` por polling, `VideoCall` desaparece o se resetea el token.
- La zona de acción muestra el botón `Visita realizada`, deshabilitado.
- No hace falta recargar ni volver a pedir el token manualmente.
- El toast actual se mantiene.
- Funciona igual si el cierre lo provoca la técnica, el webhook o una desconexión remota, porque la fuente de verdad es `Incident.status`.

## 4. Requisitos

| ID | Tipo | Requisito |
|---|---|---|
| R-01 | Explícito | Al pasar a `VIDEO_COMPLETED`, dejar de renderizar `VideoCall` o resetear el token. |
| R-02 | Explícito | Mostrar `Visita realizada` en el botón, deshabilitado. |
| R-03 | Explícito | No exigir recarga de página. |
| R-04 | Explícito | Añadir test de componente del flujo post-colgado. |
| R-05 | Derivado | Mantener el toast de fin de visita y no tocar su mensaje en esta tarea. |
| R-06 | Derivado | No añadir endpoints, payloads ni cambios de contrato; `GET /incidents/{id}` ya informa del estado. |
| R-07 | Derivado | El desmontaje de `VideoCall` debe conservar la limpieza de cámara/sesión ya implementada. |
| R-08 | Derivado | La transición debe cubrir tanto el cierre local como el remoto, sin lógica específica por rol. |

## 5. Fuera de alcance

- Desmontar la llamada justo al pulsar “Colgar” antes de que el backend confirme `VIDEO_COMPLETED`.
- Controles de la técnica y cambio de estado de visita (E1-03 / #69).
- Toast veraz según notificaciones (E4-01 / #76).
- Vista de gestora y cierre de incidencia (E3-03 / #75).
- Reaccionar a `CLOSED`, reconexión o rate limit (I2).
- Cambios en `openapi.yaml`, `schema.prisma`, backend o dependencias.

## 6. Dependencias

- **Hard:** ninguna.
- **Soft:** E1-02 (`POST /incidents/:id/visit-status`) ya está mergeado; E0-03 (colgar remoto) ya está mergeado.
- **Relacionadas:** #69 depende de esta tarea.

## 7. Mapa de código

- `frontend/src/pages/IncidentDetail.tsx:147`: decisión de render de `VideoCall` basada solo en `videoToken.data`.
- `frontend/src/pages/IncidentDetail.tsx:70`: `useFinishToast` sobre `incident.data?.status`.
- `frontend/src/hooks/useIncident.ts:8-10`: polling cada 5 s y parada en `VIDEO_COMPLETED`.
- `frontend/src/hooks/useFinishToast.ts:11-32`: transición y temporizador del toast.
- `frontend/src/components/VideoCall.tsx`: UI de llamada y botón “Colgar”.
- `frontend/src/hooks/useVideoCall.ts`: cleanup de sesión, publisher y subscriber al desmontar.
- `frontend/src/pages/IncidentDetail.test.tsx`: helpers `mockApi`, `renderPageWithClient`, `mockIncidentSequence` y tests de toast.
- `frontend/src/components/JoinButton.tsx:16-27`: `VIDEO_COMPLETED` ya produce `Visita realizada` deshabilitado.

## 8. Decisiones de clarificación acordadas

| ID | Decisión | Consecuencia |
|---|---|---|
| D-01 | Solo desmontar `VideoCall` al ver `VIDEO_COMPLETED`; no resetear el token | Cambio mínimo y sin efectos sobre la mutación. El selector de rol queda deshabilitado porque `videoToken.isSuccess` sigue siendo `true`; se acepta como estado final de una visita ya completada. |
