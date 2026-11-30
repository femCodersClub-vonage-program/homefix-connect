# E0-01 · Validación de la especificación

> Branch: `fix/E0-01-post-hangup-ux` · Issue: [#60](https://github.com/femCodersClub-vonage-program/homefix-connect/issues/60) · Validado el 2026-11-26.

## 1. Resultado global

| Comprobación | Resultado |
|---|---|
| Test nuevo en rojo antes del cambio | PASS (falló porque `VideoCall` seguía montado) |
| Test nuevo en verde después del cambio | PASS |
| `IncidentDetail.test.tsx` | PASS · 23/23 |
| `pnpm check` | PASS |
| `pnpm test` | PASS · backend 277/277 · frontend 70/70 |
| `pnpm build` | PASS con aviso conocido de chunks >500 kB |
| Smoke en navegador real | PASS · `VideoCall` desaparece y aparece `Visita realizada` |
| `openapi.yaml` / `schema.prisma` | No tocados |

## 2. Evidencia real de comandos

### Fase roja

```text
$ pnpm --filter frontend exec vitest run src/pages/IncidentDetail.test.tsx -t "desmonta la videollamada"
  × IncidentDetail · post-colgado > desmonta la videollamada y muestra "Visita realizada" al llegar a VIDEO_COMPLETED
  expected document not to contain element, found <div data-testid="video-call">
```

### Fase verde

```text
$ pnpm --filter frontend exec vitest run src/pages/IncidentDetail.test.tsx
  Test Files  1 passed (1)
       Tests  23 passed (23)

$ pnpm check
  $ eslint .                         → sin errores
  $ pnpm -r typecheck                → backend Done · frontend Done

$ pnpm test
  backend  Test Files  22 passed (22) · Tests  277 passed (277)
  frontend Test Files   8 passed (8) · Tests   70 passed (70)

$ pnpm build
  backend build  → Done
  frontend build → ✓ built in 8.92s
  chunks: index 483.80 kB · VideoCall 2,936.20 kB
  (!) Some chunks are larger than 500 kB after minification.
```

## 3. Trazabilidad de criterios de aceptación

| Criterio | Evidencia | Estado |
|---|---|---|
| Al pasar a `VIDEO_COMPLETED`, `VideoCall` se desmonta | `IncidentDetail.test.tsx` · test post-colgado | PASS |
| El botón muestra `Visita realizada` deshabilitado | mismo test + `JoinButton.test.tsx` | PASS |
| Sin recarga ni petición manual | mismo test con `queryClient.setQueryData` | PASS |
| Test de componente | `IncidentDetail.test.tsx` 23/23 | PASS |

## 4. Decisión aplicada

- D-01: solo se desmonta `VideoCall`; no se resetea el token. La cámara y la sesión se limpian con el unmount existente de `useVideoCall`. El selector de rol queda deshabilitado porque la mutación conserva `isSuccess`; aceptado como estado final de una visita completada.

## 5. Alcance real entregado

- `[MODIFY]` `frontend/src/pages/IncidentDetail.tsx`: token activo solo si la incidencia no está `VIDEO_COMPLETED`.
- `[MODIFY]` `frontend/src/pages/IncidentDetail.test.tsx`: test de transición post-colgado.
- `[NEW]` `specs/features/E0-01-post-hangup-ux/01-requirements.md`.
- `[NEW]` `specs/features/E0-01-post-hangup-ux/02-specification.md`.
- `[NEW]` `specs/features/E0-01-post-hangup-ux/issue-draft.md`.
- `[NEW]` `specs/features/E0-01-post-hangup-ux/03-plan.md`.
- `[NEW]` `specs/features/E0-01-post-hangup-ux/04-validation.md`.

No se modificaron backend, contrato, schema, configuración ni dependencias.

## 6. Smoke en navegador real

Entorno local levantado con `pnpm db:up`, `pnpm db:push`, `pnpm db:seed` y `pnpm dev` (backend `:3000`, frontend `:5173`). Navegador Chromium headless controlado por CDP contra la app real.

Secuencia:

1. Carga de `inc_demo` en `VISIT_ASSIGNED`; el botón muestra `Entrar a la videollamada`.
2. Clic en el botón: se pide token real y se monta `VideoCall`; el DOM muestra `VIDEOLLAMADA`, `Conectando…` y `Colgar`.
3. Para evitar disparar SMS reales, la transición a `VIDEO_COMPLETED` se fuerza directamente en Postgres, no vía `POST /visit-status`.
4. El polling de `useIncident` recoge el nuevo estado y la vista se actualiza sin recargar.

Resultado observado:

```text
Estado: Vídeo completado
Visita: 28 de noviembre de 2026, 23:27 · Completada
Visita realizada

{"videoCallVisible":false,"visitaRealizadaVisible":true}
```

Capturas locales: `/tmp/homefix-call.png` y `/tmp/homefix-completed.png` (no se commitean). La base se restauró a `VISIT_ASSIGNED` / `CONFIRMED` al terminar.

> El toast «Visita finalizada. Notificaciones enviadas…» es el existente de `FinishToast`; en este smoke no se enviaron SMS porque la transición se forzó en BD. No se usa como evidencia de entrega de notificaciones.

## 7. Pendiente para la entrega

- PR abierto: [#94](https://github.com/femCodersClub-vonage-program/homefix-connect/pull/94). CI en verde; pendiente de 1 approval.
- E2E pendiente con dos pestañas y webhook real: confirmar la transición completa sin forzar la BD.
