# E0-01 · Especificación técnica — UX post-colgado

> **Estado:** spec cerrada; pendiente de aprobación del plan. Issue [#60](https://github.com/femCodersClub-vonage-program/homefix-connect/issues/60). **No tocar código hasta aprobación explícita.**

## 1. Contexto

Tras finalizar la visita, `IncidentDetail` sigue mostrando `VideoCall` porque decide el render solo por `videoToken.data`. La incidencia ya está en `VIDEO_COMPLETED`, el polling se ha detenido y el toast aparece, pero la llamada permanece montada y no se ve “Visita realizada” sin recargar.

## 2. Alcance

- Incluye:
  - Dejar de renderizar `VideoCall` cuando `Incident.status === 'VIDEO_COMPLETED'`.
  - Mostrar el `JoinButton` con `Visita realizada` deshabilitado en ese estado.
  - Test de componente que reproduce la transición completa.
- Fuera de alcance:
  - Resetear el token o reactivar el selector de rol (D-01).
  - Desmontar la llamada al pulsar “Colgar” antes de que el backend confirme el estado.
  - Controles de visita, toast veraz, vista de gestora, `CLOSED`, reconexión o rate limit.
  - Backend, contrato, schema o dependencias.

## 3. Decisión de refinamiento

| ID | Decisión | Consecuencia |
|---|---|---|
| D-01 | Solo desmontar `VideoCall`; no resetear token | La cámara/sesión se limpian por el unmount de `useVideoCall`. El selector de rol queda deshabilitado porque la mutación conserva `isSuccess`; es aceptable en una visita completada. |

## 4. Caso de uso y criterio de aceptación

**Caso de uso:** al completarse la visita, la inquilina ve el final de la llamada y el estado final sin recargar.

- [ ] Al pasar a `VIDEO_COMPLETED`, `VideoCall` se desmonta.
- [ ] El botón muestra `Visita realizada` y está deshabilitado.
- [ ] No hay recarga ni petición manual adicional.
- [ ] Test de componente del flujo post-colgado.

## 5. Contrato de entrada

- Sin cambios de API. La fuente de verdad es `GET /api/incidents/{id}`, ya consumido por `useIncident`.
- `IncidentDetail` recibe el estado actualizado por React Query; no se añaden props ni endpoints.
- El test usa los helpers existentes `mockApi`, `renderPageWithClient` y `makeIncidentFixture`.

## 6. Contrato de salida

- Con `VIDEO_COMPLETED`, el DOM deja de contener la sección de videollamada y muestra el botón final.
- El toast actual sigue funcionando con `useFinishToast`.
- `backend/openapi.yaml` y `backend/prisma/schema.prisma` no se tocan.

## 7. Reglas de negocio

- La visibilidad de `VideoCall` depende de `videoToken.data` **y** de que el estado no sea `VIDEO_COMPLETED`.
- `JoinButton` ya traduce `VIDEO_COMPLETED` a `Visita realizada` deshabilitado; no se duplica esa lógica.
- La transición vale para cualquier origen del cierre (técnica, webhook o desconexión remota) porque solo se mira `Incident.status`.
- El estado `CLOSED` no se modifica en esta tarea.

## 8. Errores

No aplica. No hay nuevas peticiones, validaciones ni códigos HTTP. Los errores existentes de carga/token no cambian.

## 9. Casos límite

- `VIDEO_COMPLETED` ya presente en la primera carga: no hay `VideoCall` montado y el botón final se muestra.
- `VIDEO_COMPLETED` llega mientras el token está en vuelo: al resolverse el token, el render sigue bloqueando `VideoCall` por el estado completado.
- `VIDEO_COMPLETED` llega tras una desconexión remota: se desmonta la llamada local y se muestra el estado final.
- Cambio de rol después de completar: el selector sigue deshabilitado por D-01; no se reabre la llamada.

## 10. Escenarios

### RF-01 · Transición a visita completada

**Given** una incidencia en `VISIT_ASSIGNED` con visita `CONFIRMED` y una `VideoCall` montada; **When** React Query actualiza la incidencia a `VIDEO_COMPLETED`; **Then** la videollamada se desmonta.

### RF-02 · Estado final visible

**Given** la misma transición; **When** se renderiza el estado final; **Then** se muestra el botón `Visita realizada` deshabilitado y no aparece `Colgar`.

### RF-03 · Sin recarga

**Given** la transición anterior; **When** se inspecciona la vista; **Then** el cambio ocurre en la misma sesión de React, sin recargar ni pedir un token nuevo.

## 11. Requisitos no funcionales

- TypeScript estricto; sin `any`.
- Sin dependencias nuevas ni cambios en `vite.config.ts`.
- Test determinista con Testing Library, sin snapshots ni `container.querySelector`.
- Mantener el cleanup de `VideoCall`/`useVideoCall` sin modificarlo.

## 12. Datos de prueba

- Fixture `makeIncidentFixture({ status: 'VIDEO_COMPLETED' })`.
- IDs simulados: `inc_demo`, `sess_demo`, `app_demo`, `token_demo`.
- Roles: `TENANT` por defecto.
- Sin teléfonos, tokens ni secretos reales.

## 13. Matriz de trazabilidad

| AC | Archivo | Test |
|---|---|---|
| Desmontar `VideoCall` | `frontend/src/pages/IncidentDetail.tsx` | `IncidentDetail.test.tsx` · transición post-colgado |
| Mostrar `Visita realizada` | `frontend/src/components/JoinButton.tsx` | mismo test de `IncidentDetail.test.tsx` |
| Sin recarga | `frontend/src/pages/IncidentDetail.tsx` | mismo test, sin remount manual |
| Test de componente | `frontend/src/pages/IncidentDetail.test.tsx` | nuevo test RF-01..RF-03 |

## 14. Fuera de alcance y riesgos

- El selector de rol queda deshabilitado tras completar (D-01). No es un defecto del AC; se documenta como estado final.
- No se resetea el token; si en el futuro se quiere reutilizar la pantalla para otra visita, se abordará en otra tarea.
- Riesgo de regresión en el flujo de entrada: se mitiga ejecutando los 22 tests actuales de `IncidentDetail` y la suite completa.
