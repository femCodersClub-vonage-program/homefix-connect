# E0-01 · Plan técnico — UX post-colgado

> **Estado:** propuesto. **Punto de parada obligatorio:** no crear rama ni tocar código hasta aprobación explícita del usuario.

## 1. Desglose de ficheros afectados

- `[MODIFY]` `frontend/src/pages/IncidentDetail.tsx`: derivar el token activo según `Incident.status` y no renderizar `VideoCall` cuando sea `VIDEO_COMPLETED`; `JoinButton` queda como estado final.
- `[MODIFY]` `frontend/src/pages/IncidentDetail.test.tsx`: nuevo test de transición post-colgado (RF-01..RF-03).
- `[NEW]` `specs/features/E0-01-post-hangup-ux/01-requirements.md`, `02-specification.md`, `issue-draft.md`, `03-plan.md`, `04-validation.md`.
- `[DELETE]` Ninguno.

## 2. Cambios en contratos y base de datos

- No se modifica `backend/openapi.yaml` ni `backend/prisma/schema.prisma`.
- No hay endpoints, payloads, migraciones ni scripts de datos.
- No se regeneran tipos ni se añaden dependencias.

## 3. Estrategia de pruebas (TDD)

- **Fase roja:** escribir primero el test en `IncidentDetail.test.tsx`:
  - Renderizar con `mockApi()` y entrar a la llamada.
  - Confirmar que aparece `data-testid="video-call"`.
  - Actualizar la caché de React Query a `VIDEO_COMPLETED`.
  - Esperar que desaparezca `video-call` y que aparezca `Visita realizada` deshabilitado.
  - Antes del cambio debe fallar porque `VideoCall` sigue montado.
- **Fase verde:** cambiar `IncidentDetail` para calcular el token activo:
  - Si `data.status === 'VIDEO_COMPLETED'`, el token activo es `undefined`.
  - En caso contrario, se usa `videoToken.data` como hasta ahora.
  - El render usa solo ese token activo para montar `VideoCall`.
- **Mocks y dobles:** se reutilizan `mockApi`, `renderPageWithClient`, `makeIncidentFixture` y `queryClient.setQueryData`. No se toca el mock del SDK de Vonage.
- **Limpieza:** `VideoCall` se desmonta; `useVideoCall` ejecuta su cleanup existente. No se añaden timers nuevos.

## 4. Orden secuencial de ejecución

1. Tras aprobación, actualizar `main` y crear rama `fix/E0-01-post-hangup-ux`.
2. Añadir el test de transición y ejecutarlo para confirmar la fase roja.
3. Implementar el token activo en `IncidentDetail.tsx`.
4. Ejecutar el test nuevo y los 22 tests actuales de `IncidentDetail`.
5. Ejecutar `pnpm check`, `pnpm test` y `pnpm build`.
6. Completar `04-validation.md` con la salida real y proponer el cambio. No hacer commit/push/PR sin autorización explícita.

## 5. Riesgos técnicos y mitigaciones

- **Regresión al entrar a la llamada:** el token activo solo cambia con `VIDEO_COMPLETED`; se ejecutan los tests actuales de entrada y token.
- **Test con `VideoCall` lazy:** usar `findByTestId` para esperar el Suspense y no asumir render síncrono.
- **Estado de rol deshabilitado:** consecuencia aceptada de D-01; se documenta en spec y validación.
- **Transición sin toast:** no se toca `useFinishToast`; se ejecutan sus tests actuales.
- **Cierre remoto:** el test usa el estado de incidencia, no el evento del SDK; cubre el flujo común.

## 6. Matriz de trazabilidad

| RF / AC | Archivo | Test |
|---|---|---|
| RF-01 · desmontar `VideoCall` | `frontend/src/pages/IncidentDetail.tsx` | nuevo test de transición en `IncidentDetail.test.tsx` |
| RF-02 · `Visita realizada` | `frontend/src/components/JoinButton.tsx` | mismo test + tests actuales de `JoinButton` |
| RF-03 · sin recarga | `frontend/src/pages/IncidentDetail.tsx` | mismo test con `queryClient.setQueryData` |
| AC · test de componente | `frontend/src/pages/IncidentDetail.test.tsx` | test nuevo |
| No regresión de entrada | `frontend/src/pages/IncidentDetail.test.tsx` | tests actuales de token/entrada |
| No regresión de toast | `frontend/src/pages/IncidentDetail.test.tsx` | tests actuales de `VIDEO_COMPLETED` |
