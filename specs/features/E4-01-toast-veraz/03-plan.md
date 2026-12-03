# E4-01 · Toast veraz — Plan

## Ficheros

### Nuevos
- `frontend/src/api/notifications.ts`: `getIncidentNotifications(id, role)`.
- `frontend/src/lib/finishToast.ts` (+ test): eventos, mensajes y resumen de SMS.
- `frontend/src/hooks/useFinishToast.test.tsx`.

### Modificados
- `frontend/src/hooks/useFinishToast.ts`: devuelve el mensaje veraz.
- `frontend/src/components/FinishToast.tsx` (+ test): recibe `message`.
- `frontend/src/pages/IncidentDetail.tsx` (+ test): usa el hook nuevo.
- `frontend/src/components/VisitControls.tsx` (+ test): sin aviso local de «No completada».

### Sin cambios
- Backend, `openapi.yaml`, `ManagerView` (ya tiene su toast de cierre, E3-03).

## Verificación
- `pnpm --filter frontend test`: 124/124 · `typecheck` · `lint` · `build`.
- Manual en el ensayo de la demo con SMS: completar → «se están enviando» → «enviadas».
