# E3-03 · Vista separada de gestora — Plan

> Issue: #75 · Rama: `feat/E3-03-manager-view` · Spec: `02-specification.md`

## Ficheros

### Nuevos
- `frontend/src/api/manager.ts`: cabeceras de gestora, `getManagerIncident`, `getNotifications`, `closeIncident` y tipos.
- `frontend/src/hooks/useManager.ts`: `useManagerIncident`, `useNotifications`, `useCloseIncident`.
- `frontend/src/pages/ManagerView.tsx`: la pantalla.
- `frontend/src/pages/ManagerView.test.tsx`: tests de la spec §7.
- `frontend/src/test/fixtures/notification.ts`: `makeNotificationFixture(overrides)`.

### Modificados
- `frontend/src/App.tsx`: `getViewFromUrl(search)` y render de `ManagerView` con `?view=manager`.
- `frontend/src/App.test.tsx`: tests de `getViewFromUrl` y de la vista de gestora.
- `frontend/src/index.css`: estilos de la tabla y de la confirmación.

### Sin cambios
- `IncidentDetail.tsx` (#60, Miranda), `api/incidents.ts`, `backend/*`, `openapi.yaml`.

## Pasos
1. API + hooks.
2. Pantalla.
3. Enrutado en `App.tsx`.
4. Tests + `pnpm test`, `pnpm typecheck`, `pnpm lint`.
5. Prueba manual con la demo de SMS: tercera pestaña con `?view=manager`.
