# E1-03 · Plan técnico — Controles de la técnica

> Issue: [#69](https://github.com/femCodersClub-vonage-program/homefix-connect/issues/69)
> Rama: `feat/E1-03-visit-controls`
> Spec: `02-specification.md`

## 1. Desglose de ficheros afectados

- `[MODIFY]` `frontend/src/api/incidents.ts`: añadir `VisitStatusChange`, `VisitStatusResponse` y `changeVisitStatus(incidentId, status)` usando `postJson` + `userHeaders('TECHNICIAN')`.
- `[NEW]` `frontend/src/hooks/useVisitStatus.ts`: mutation con `retry: false`; invalida `['incident', incidentId]` al terminar.
- `[NEW]` `frontend/src/components/VisitControls.tsx`: etiquetas de acción, confirmación inline, mutation, aviso local y errores.
- `[MODIFY]` `frontend/src/pages/IncidentDetail.tsx`: etiquetas Agendada/No completada; render de `VisitControls` dentro de la tarjeta «Incidencia» solo para técnica, con visita y sin `CLOSED`.
- `[MODIFY]` `frontend/src/index.css`: estilos mínimos para acciones y confirmación; reutilizar `.confirm`, `.toast`, `.toast--error`, `.muted`.
- `[MODIFY]` `frontend/src/pages/IncidentDetail.test.tsx`: actualizar etiqueta `Confirmada` → `Agendada`; tests de visibilidad, finalize, cancelación, corrección y errores.
- `[NEW]` `frontend/src/components/VisitControls.test.tsx`: tests de la matriz de acciones/confirmación/errores.
- `[NEW]` `specs/features/E1-03-visit-controls/01-requirements.md`, `02-specification.md`, `03-plan.md`, `04-validation.md` y `issue-draft.md`.

## 2. Contratos y base de datos

- No se toca `backend/openapi.yaml` ni `backend/prisma/schema.prisma`.
- No hay migraciones ni `pnpm db:push`/`pnpm db:seed` obligatorios para esta tarea.
- Se reutiliza el contrato existente `POST /api/incidents/{id}/visit-status` y los tipos generados.

## 3. Estrategia TDD

### Fase roja

1. `VisitControls.test.tsx`: visibilidad de acciones por estado (`CONFIRMED`, `COMPLETED`, `CANCELLED`, `PENDING`, `CLOSED`), confirmación, cancelación y errores.
2. `IncidentDetail.test.tsx`: etiquetas nuevas; controles solo técnica; finalize con `VideoCall` montado; cancelación con aviso local.

### Fase verde

1. Tipos y función `changeVisitStatus`.
2. `useVisitStatus` con invalidación.
3. `VisitControls` mínimo.
4. Integración en `IncidentDetail`.
5. Estilos.

### Mocks / dobles

- `fetch` mockeado con `vi.stubGlobal`.
- `VideoCall` ya está mockeado en `IncidentDetail.test.tsx`.
- No se toca Postgres, Vonage ni red real.
- `QueryClient` por test con `retry: false`.

## 4. Orden de ejecución

1. Actualizar `01-requirements.md` con decisiones (hecho).
2. Escribir `02-specification.md` (hecho) y `issue-draft.md` (hecho).
3. Aprobación del plan y actualización de #69.
4. Crear rama `feat/E1-03-visit-controls`.
5. Añadir tipos/API y test rojo de `VisitControls`.
6. Implementar `useVisitStatus` y `VisitControls` hasta verde.
7. Integrar en `IncidentDetail`, actualizar etiquetas y tests.
8. Estilos mínimos.
9. `pnpm check`, `pnpm test`, `pnpm build`.
10. Smoke local con navegador; documentar `04-validation.md`.
11. Commit, push y PR con `Closes #69`.

## 5. Riesgos y mitigaciones

- **Regresión de etiquetas**: tests existentes esperan `Confirmada`; se actualizan a `Agendada`. `ManagerView` no se toca.
- **Toast duplicado**: al completar se usa `FinishToast`; el aviso local solo para CANCELLED/errores y se limpia al iniciar otra acción.
- **Mutation con rol cambiado**: los controles se ocultan al pasar a `TENANT`; la mutation ya lanzada no altera la vista si el componente se desmonta.
- **Sin sesión de vídeo**: no se inventa estado; se muestra el error 409 del backend.
- **Doble clic**: botones deshabilitados mientras `isPending`.
- **Query key compartida por rol**: se invalida `['incident', id]`; no se cambia la key en esta tarea para no ampliar alcance.

## 6. Matriz de trazabilidad

| AC | Archivo | Test |
|---|---|---|
| AC-01 solo técnica | `IncidentDetail.tsx` | `IncidentDetail.test.tsx` |
| AC-02 etiquetas y acciones CONFIRMED | `IncidentDetail.tsx`, `VisitControls.tsx` | `IncidentDetail.test.tsx`, `VisitControls.test.tsx` |
| AC-03 finalize + VideoCall | `VisitControls.tsx`, `useVisitStatus.ts` | `IncidentDetail.test.tsx` |
| AC-04 No completada con confirmación | `VisitControls.tsx` | `VisitControls.test.tsx` |
| AC-05 corrección COMPLETED→CANCELLED | `VisitControls.tsx` | `VisitControls.test.tsx` |
| AC-06 corrección CANCELLED→COMPLETED | `VisitControls.tsx` | `VisitControls.test.tsx` |
| AC-07 errores 403/404/409/500 | `VisitControls.tsx` | `VisitControls.test.tsx` |
| AC-08 CLOSED sin controles | `IncidentDetail.tsx`, `VisitControls.tsx` | `IncidentDetail.test.tsx` |
| AC-09 VideoCall montado + finalize | `IncidentDetail.tsx` | `IncidentDetail.test.tsx` |
