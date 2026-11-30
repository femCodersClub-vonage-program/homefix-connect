# E0-01 · UX post-colgado — borrador de issue

> Borrador local generado desde `specs/features/E0-01-post-hangup-ux/02-specification.md`. No publicado en GitHub.

## Caso de uso (fijo)

La técnica finaliza la visita o la red de seguridad la completa. La inquilina ve la videollamada terminar y debe ver el estado final sin recargar la página.

## Criterio de aceptación (fijo, conductual)

- [x] Al pasar a `VIDEO_COMPLETED`, `VideoCall` se desmonta o se resetea el token.
- [x] El botón muestra “Visita realizada” (no “Colgar”).
- [x] Test de componente del flujo post-colgado.

## Qué hace / cómo lo hace (completar antes de empezar)

- **Qué:** al completarse la visita, la videollamada desaparece y la vista muestra el botón final “Visita realizada” sin recargar.
- **Cómo:** `IncidentDetail` deja de renderizar `VideoCall` cuando `Incident.status === 'VIDEO_COMPLETED'` y deja que `JoinButton` muestre el estado final. No se resetea el token (D-01); el unmount de `VideoCall` conserva la limpieza de cámara/sesión ya existente. Se añade un test de componente con React Query.
- **Decisión D-01:** solo desmontar `VideoCall`; no resetear el token. El selector de rol queda deshabilitado porque la mutación conserva `isSuccess`; se acepta como estado final de una visita completada.

## Especificación incompleta — definición mínima

- **Datos mínimos:** `Incident.status` y `videoToken.data` existentes. No se añaden campos.
- **Estados / enums:** `IncidentStatus.VIDEO_COMPLETED`; sin estados nuevos.
- **Payload / contrato:** no hay payload ni endpoint nuevos. `GET /api/incidents/{id}` ya devuelve el estado. `backend/openapi.yaml` no se toca.
- **Errores:** N/A. No hay nuevas peticiones, validaciones ni códigos HTTP.

## Dependencias

- **Hard:** ninguna.
- **Soft (mock hasta que exista):** E1-02 (`POST /incidents/:id/visit-status`) y E0-03 (colgar remoto) ya están mergeados; no hay mocks pendientes.

## Rama sugerida

`fix/E0-01-post-hangup-ux`
