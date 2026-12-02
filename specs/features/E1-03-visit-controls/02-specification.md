# E1-03 · Especificación técnica — Controles de la técnica y etiquetas de visita

> Issue: [#69](https://github.com/femCodersClub-vonage-program/homefix-connect/issues/69)
> Rama: `feat/E1-03-visit-controls`
> Base: `main` @ `97baa4c`
> Dependencias mergeadas: E0-01 (#94), E0-03 (#92), E1-02.

## 1. Resumen y contexto

La técnica necesita cerrar el ciclo de la visita desde la interfaz: marcar **Completada**, marcar **No completada** o corregir el estado mientras la incidencia no esté cerrada. Hoy solo existe el backend (`POST /api/incidents/{id}/visit-status`) y la UI no ofrece ninguna acción.

El resultado observable es que la técnica puede cambiar el estado de la visita sin `curl`; al completar, la vista muestra el estado final y el toast existente, y `VideoCall` se desmonta gracias a E0-01.

## 2. Alcance

### Dentro

- Etiquetas de visita en `IncidentDetail`: `CONFIRMED` → **Agendada**, `COMPLETED` → **Completada**, `CANCELLED` → **No completada**, `PENDING` → **Pendiente**.
- Controles visibles solo para `TECHNICIAN`, dentro de la tarjeta «Incidencia», debajo del estado de la visita.
- Acciones:
  - `Finalizar visita` → `COMPLETED`.
  - `No completada` → `CANCELLED`, con confirmación.
  - Corrección `COMPLETED → CANCELLED` con confirmación.
  - Corrección `CANCELLED → COMPLETED` con confirmación.
- Mutation `useVisitStatus`, invalidación de `['incident', incidentId]`.
- Toast local de 5 s para cancelación y errores.
- Tests de componente.

### Fuera

- Backend, OpenAPI, Prisma o migraciones.
- Cambiar «Colgar» o hacer que colgar complete la visita.
- Toast veraz con resumen de SMS (E4-01 / #76).
- `ManagerView` y sus etiquetas.
- Login real, nuevo estado de visita o cambios de enum.
- Rediseño de `VideoCall` o de la página.

## 3. Casos de uso

1. Técnica en una visita `CONFIRMED`: pulsa `Finalizar visita` → visita `COMPLETED`, incidencia `VIDEO_COMPLETED`, toast de fin y `VideoCall` se desmonta si estaba montado.
2. Técnica en una visita `CONFIRMED`: pulsa `No completada`, confirma → visita `CANCELLED`, incidencia `VISIT_ASSIGNED`, aviso local, sin SMS.
3. Técnica en una visita `COMPLETED`: pulsa `Marcar como No completada`, confirma → corrección a `CANCELLED`; los SMS ya enviados no se retiran.
4. Técnica en una visita `CANCELLED`: pulsa `Marcar como Completada`, confirma → corrección a `COMPLETED`; se envían SMS.
5. Cualquier error de API: se muestra un toast de error y la vista sigue operativa.

## 4. Requisitos funcionales

- **RF-01** Solo se renderizan controles si `role === 'TECHNICIAN'`.
- **RF-02** Los controles solo se renderizan si `data.visit` existe y `data.status !== 'CLOSED'`.
- **RF-03** Si la visita está `PENDING`, no se muestran acciones.
- **RF-04** Con visita `CONFIRMED`: botones `Finalizar visita` y `No completada`.
- **RF-05** Con visita `COMPLETED`: botón `Marcar como No completada`.
- **RF-06** Con visita `CANCELLED`: botón `Marcar como Completada`.
- **RF-07** `Finalizar visita` ejecuta la mutation `COMPLETED` sin confirmación previa.
- **RF-08** `No completada` abre confirmación inline; solo al confirmar ejecuta `CANCELLED`.
- **RF-09** Corregir a `COMPLETED` desde `CANCELLED` abre confirmación y ejecuta `COMPLETED` al confirmar.
- **RF-10** Corregir a `CANCELLED` desde `COMPLETED` abre confirmación y ejecuta `CANCELLED` al confirmar.
- **RF-11** Cancelar la confirmación no hace ninguna petición y vuelve a los botones.
- **RF-12** Durante la mutation los botones quedan deshabilitados y la acción muestra `Guardando…`.
- **RF-13** Al completar con éxito, se invalida `['incident', incidentId]`; el toast existente y el desmontaje de `VideoCall` se encargan del resto.
- **RF-14** Al cancelar con éxito, se muestra un aviso local de 5 s.
- **RF-15** Cualquier error muestra un toast de error de 5 s.
- **RF-16** El aviso local usa `role="status"` y `aria-live="polite"`; el error usa `role="alert"` y `aria-live="assertive"`.
- **RF-17** `useIncident` mantiene el polling cada 5 s hasta `CLOSED`, no solo hasta `VIDEO_COMPLETED`, para que la otra parte vea una corrección a `CANCELLED`.
- **RF-18** Al pasar la visita a `CANCELLED`, se desmonta `VideoCall` aunque ya estuviera abierto; no debe quedar una llamada obsoleta en pantalla.

## 5. Reglas de negocio

- **RN-01** Solo la técnica asignada puede cambiar la visita; la UI usa las cabeceras de `TECHNICIAN` y el backend sigue siendo la autoridad.
- **RN-02** La incidencia `CLOSED` no admite cambios de visita; no se muestran controles.
- **RN-03** `CONFIRMED` es «Agendada»; `COMPLETED` es «Completada»; `CANCELLED` es «No completada».
- **RN-04** «Colgar» y «Finalizar visita» son acciones distintas (D6).
- **RN-05** Completar una visita puede enviar SMS; corregir a `COMPLETED` desde `CANCELLED` también.
- **RN-06** Corregir a `CANCELLED` no envía SMS nuevos y no retira los ya enviados.
- **RN-07** Si la visita no tiene sesión de vídeo, el backend responde `409`; la UI muestra el error y no inventa estados.

## 6. Contrato de entrada

La tarea consume un contrato ya existente; **no se modifica OpenAPI**.

```http
POST /api/incidents/{id}/visit-status
Headers:
  X-User-Id: usr_technician_demo
  X-User-Role: TECHNICIAN
Body:
  { "status": "COMPLETED" | "CANCELLED" }
```

- `id`: string requerido, ID de la incidencia.
- `status`: enum requerido con `COMPLETED` o `CANCELLED`.
- La función de API usará `userHeaders('TECHNICIAN')` y `postJson`.

## 7. Contrato de salida

```ts
type VisitStatusResponse = {
  status: 'completed' | 'not_completed' | 'unchanged';
  notifications?: {
    sent: number;
    failed: number;
    skipped: number;
  };
};
```

- `completed`: visita completada.
- `not_completed`: visita marcada como no completada.
- `unchanged`: la visita ya estaba en ese estado.
- La UI invalida la incidencia tras cualquier respuesta `2xx`.

## 8. Manejo de errores

| HTTP | Mensaje UI | Comportamiento |
|---|---|---|
| `403` | `No eres la técnica asignada a esta incidencia.` | Toast de error; no se cambia la vista. |
| `404` | `Incidencia no encontrada.` | Toast de error. |
| `409` | `No se pudo cambiar la visita: la incidencia está cerrada o no hay sesión de vídeo.` | Toast de error; se mantiene el estado actual. |
| `500` / red | `No se pudo actualizar la visita.` | Toast de error. |
| `400` | `No se pudo actualizar la visita.` | No debería ocurrir con el payload fijo; fallback genérico. |

No se muestran detalles internos del backend.

## 9. Casos límite

- **Doble clic**: los botones se deshabilitan mientras la mutation está pendiente.
- **Respuesta `unchanged`**: se invalida la incidencia, pero no se fuerza un toast de cancelación.
- **Incidencia `CLOSED`**: sin controles.
- **Sin visita**: sin controles.
- **Visita `PENDING`**: sin acciones; se muestra la etiqueta `Pendiente`.
- **Sin sesión de vídeo**: se permite pulsar y el backend devuelve `409`; se muestra el error.
- **Cambio de rol mientras la mutation está pendiente**: los controles se ocultan si se pasa a `TENANT`; la mutation ya lanzada termina y se ignora visualmente.
- **`VideoCall` montado**: los controles siguen visibles; al completar, E0-01 desmonta la llamada.
- **Toast de finalización + aviso local**: al iniciar una nueva acción se limpia el aviso local anterior para no duplicar mensajes.

## 10. Criterios de aceptación

- **AC-01** Dado un usuario con rol `TENANT`, cuando abre la incidencia, entonces no ve los controles de visita.
- **AC-02** Dado un usuario con rol `TECHNICIAN` y visita `CONFIRMED`, cuando abre la incidencia, entonces ve `Agendada`, `Finalizar visita` y `No completada`.
- **AC-03** Dado ese estado, cuando pulsa `Finalizar visita`, entonces se hace `POST /visit-status` con `{ status: 'COMPLETED' }`, cabeceras de técnica, y la vista pasa a `Completada`/`Vídeo completado` con `Visita realizada`.
- **AC-04** Dado ese estado, cuando pulsa `No completada`, entonces aparece una confirmación; si cancela, no hay petición; si confirma, se hace `POST` con `CANCELLED` y aparece el aviso local.
- **AC-05** Dada una visita `COMPLETED`, cuando la técnica la abre, entonces ve `Marcar como No completada`; al confirmar se envía `CANCELLED`.
- **AC-06** Dada una visita `CANCELLED`, cuando la técnica la abre, entonces ve `Marcar como Completada`; al confirmar se envía `COMPLETED`.
- **AC-07** Dado un error `403`, `404`, `409` o `500`, cuando la mutation falla, entonces aparece el mensaje de error correspondiente y la vista sigue usable.
- **AC-08** Dada una incidencia `CLOSED`, cuando la técnica la abre, entonces no ve controles de visita.
- **AC-09** Dado un `VideoCall` montado, cuando la técnica finaliza la visita, entonces la llamada se desmonta y aparece `Visita realizada`.
- **AC-10** Dada una vista ya cargada en `VIDEO_COMPLETED`, cuando la técnica la corrige a `CANCELLED`, entonces el polling la actualiza a `VISIT_ASSIGNED` y muestra `No completada`.
- **AC-11** Dado un `VideoCall` montado, cuando la técnica marca la visita como `CANCELLED`, entonces la llamada se desmonta y queda `Videollamada no disponible`.

## 11. Diseño técnico

- `frontend/src/api/incidents.ts`: añadir `changeVisitStatus` y tipos `VisitStatusChange`, `VisitStatusResponse`.
- `frontend/src/hooks/useVisitStatus.ts` (nuevo): `useMutation`, `retry: false`, invalidación de `['incident', incidentId]`.
- `frontend/src/components/VisitControls.tsx` (nuevo): etiquetas/acciones, confirmación inline, aviso local.
- `frontend/src/pages/IncidentDetail.tsx`: etiquetas nuevas y render de `VisitControls` dentro de la tarjeta «Incidencia» si `role === 'TECHNICIAN'`.
- `frontend/src/index.css`: estilos mínimos para las acciones y la confirmación, reutilizando `.toast`, `.toast--error`, `.confirm` y `.muted`.
- No se toca `backend/openapi.yaml`, `schema.prisma`, backend ni `ManagerView`.

## 12. Estrategia de pruebas

- `VisitControls.test.tsx`:
  - No renderiza nada para `TENANT` (o se prueba desde `IncidentDetail`).
  - `CONFIRMED` muestra las dos acciones.
  - `COMPLETED` muestra la corrección a No completada.
  - `CANCELLED` muestra la corrección a Completada.
  - Confirmación: cancelar no llama a `fetch`; confirmar llama con el body correcto.
  - Mutation pendiente deshabilita y muestra `Guardando…`.
  - Errores `403/404/409/500` muestran los mensajes definidos.
  - `CLOSED` y `PENDING` no muestran acciones.
- `IncidentDetail.test.tsx`:
  - Etiquetas `Agendada` / `No completada`.
  - Controles solo con rol técnica.
  - Polling tras `VIDEO_COMPLETED` que detecta la corrección a `CANCELLED`.
  - Finalizar visita: POST correcto, query invalidada, `VideoCall` desmontado y `Visita realizada`.
  - No completada desde una llamada activa: `VideoCall` desmontado y botón deshabilitado.
  - No completada: confirmación y aviso local.
  - Corrección en ambos sentidos.
- No se añaden tests de contrato ni de integración: no cambia backend.

## 13. Dependencias

- E0-01 (#94), E0-03 (#92), E1-02: mergeados.
- React Query y Vitest ya presentes.
- Sin dependencias nuevas.

## 14. Preguntas abiertas y suposiciones

No quedan preguntas bloqueantes. Decisiones acordadas en `01-requirements.md` §8:

1. Aviso local mínimo para CANCELLED; #76 lo unificará.
2. Confirmación también al corregir a COMPLETED.
3. Controles dentro de la tarjeta «Incidencia», si hay visita y no está `CLOSED`.
4. Etiquetas unificadas en `IncidentDetail`; `ManagerView` fuera de alcance.
