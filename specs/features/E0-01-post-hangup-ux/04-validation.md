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

## 6. Pendiente para la entrega

- No se ha hecho commit, push ni PR: se espera autorización explícita.
- Si se abre PR, debe ser 1 issue = 1 rama = 1 PR con `Closes #60` y la plantilla `.github/pull_request_template.md`.
- Verificación manual pendiente: con dos pestañas y webhook real, confirmar que al completar la visita desaparece la llamada y se ve `Visita realizada` sin recargar.
