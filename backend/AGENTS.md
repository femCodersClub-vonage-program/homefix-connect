# backend/AGENTS.md — Reglas de la capa backend

> **Deltas sobre [`AGENTS.md`](../AGENTS.md).** Si algo no está aquí,
> aplica la guía raíz. Este archivo no repite reglas globales.

---

## 1. Stack

Express 5 · TypeScript (ESM) · Prisma + PostgreSQL · `zod` · `pino` · Vitest +
Supertest · Vonage Server SDK.

## 2. Mapa de carpetas (estado actual)

```
backend/
├── prisma/schema.prisma      # modelo de datos v0 (cambios: PR aprobado)
├── src/
│   ├── index.ts              # arranque del servidor (:3000) + shutdown
│   ├── app.ts                # createApp(): middlewares, rutas, 404 y errores
│   ├── config/env.ts         # validación de entorno con zod
│   ├── lib/
│   │   ├── logger.ts         # pino → logs/app.jsonl
│   │   ├── rawBody.ts        # guarda el cuerpo original (firma de webhooks)
│   │   ├── vonageSignature.ts # verifica el JWT firmado de Vonage
│   │   └── vonage-errors.ts  # errores tipados de Vonage Messages (B1)
│   ├── middleware/
│   │   ├── verifyVonageSignature.ts # 401 si el webhook no viene de Vonage (X3)
│   │   └── rateLimitByUser.ts       # 429 por X-User-Id en POST /video-tokens (E0-04)
│   ├── db/
│   │   ├── client.ts         # instancia única de PrismaClient
│   │   └── seed.ts           # datos de demo (IDs fijos)
│   ├── services/             # lógica de negocio
│   │   ├── video.service.ts             # interfaz VideoService (X1)
│   │   ├── vonage-video.service.ts      # implementación con Vonage Video (A2)
│   │   ├── messaging.service.ts         # SMS post-visita (B1/B2/B3, E4-02)
│   │   ├── visit-status.service.ts      # estado de la visita (E1-02, E1-04)
│   │   ├── notification-status.service.ts # estados de SMS (E2-02)
│   │   └── close-incident.service.ts    # cierre por la gestora (E3-02)
│   ├── repositories/         # interfaz + implementación Prisma
│   │   ├── incident.repo.ts / prisma-incident.repo.ts
│   │   ├── notification.repo.ts / prisma-notification.repo.ts
│   │   └── video-session.repo.ts / prisma-video-session.repo.ts
│   └── routes/               # un archivo por recurso (todo bajo /api)
│       ├── health.ts         # GET /health
│       ├── incidents.ts      # GET /incidents/:id (401/403: E0-05)
│       ├── video-tokens.ts   # POST /video-tokens (A3, rate limit E0-04)
│       ├── video-events.ts   # POST /webhooks/video-events (A4, E0-02, E1-04)
│       ├── message-status.ts # POST /webhooks/message-status (E2-01)
│       ├── visit-status.ts   # POST /incidents/:id/visit-status (E1-02)
│       ├── notifications.ts  # GET /incidents/:id/notifications (E3-01)
│       └── close-incident.ts # POST /incidents/:id/close (E3-02)
└── logs/app.jsonl            # generado al ejecutar (ignorado por git)
```

Las interfaces de X1 siguen en `services/` y `repositories/`; las implementaciones
reales (Vonage, Prisma) se inyectan en `createApp()` (`app.ts`). Los webhooks son
rutas normales en `routes/`, protegidas con `verifyVonageSignature()`.

## 3. Reglas de capas

| Capa | Puede | No puede |
|---|---|---|
| `routes/` | Leer `req`, validar con `zod`, llamar a un service o a Prisma, devolver JSON | Contener lógica de negocio, llamar a Vonage directamente |
| `services/` | Lógica de negocio pura, orquestación, llamadas a SDKs | Importar `express`, `req`/`res`, o saber de HTTP |
| `repositories/` | Interfaces de acceso a datos y stubs en memoria | Lógica de negocio, `express`, llamadas a SDKs |
| `db/` | Prisma | Reglas de negocio |
| `lib/` | Utilidades transversales (logger, firmas, helpers) | Depender de `routes/` |

**Regla de oro:** un service debe poder testearse sin arrancar Express y sin
Postgres.

## 4. Cómo añadir un endpoint

1. Comprueba que el contrato ya lo define `openapi.yaml` (si no, es T1: no lo
   inventes en el código).
2. Valida la entrada con `zod` (body, params, query).
3. Implementa en `routes/<recurso>.ts`, o extrae a `services/` si hay lógica.
4. Devuelve el JSON del contrato y el status correcto:
   `400` entrada inválida · `401` sin cabeceras de usuario (o firma inválida) ·
   `403` rol no autorizado · `404` no existe ·
   `409` estado no válido · `500` error inesperado.
5. Errores: `res.status(x).json({ error: 'mensaje' })`. Para lo inesperado,
   lanza y deja que lo capture el `errorHandler` de `app.ts`.
6. Añade el test (Supertest sobre `createApp()`, mockeando Prisma o el SDK).

## 5. Prisma

- Usa **siempre** el singleton `src/db/client.ts`. Nunca `new PrismaClient()` en
  una ruta.
- `select` o `include` explícitos: no devuelvas la fila entera por comodidad.
- Nada de SQL crudo salvo justificación en el PR.
- **`schema.prisma` es v0 y provisional.** Se refina en el PR de la tarea que lo
  necesita, con revisión.
- **No se usan migraciones en las 4 semanas**: `pnpm db:push`. No crees
  `prisma/migrations/`.
- Si cambias el schema, actualiza `src/db/seed.ts` en el mismo PR y comprueba que
  `docker compose down -v && pnpm db:up && pnpm db:push && pnpm db:seed` funciona.

### IDs fijos del seed

`inc_demo`, `visit_demo`, `vs_demo`, `usr_tenant_demo`, `usr_technician_demo`,
`usr_manager_demo`. **No los cambies** sin actualizar el seed, los tests y el
frontend que los referencien.

## 6. Vonage

- Los SDKs de servidor viven **solo** en el backend. El frontend nunca ve el API
  secret.
- Las credenciales son opcionales en el arranque (`config/env.ts`) y se validan
  **en el punto de uso**: si falta una clave, el endpoint responde con un error
  claro, no revienta el proceso entero.
- **Nunca** loguees secretos, tokens ni cabeceras de autorización.
- Toda llamada a Vonage se hace detrás de un service testeable con mocks. En los
  tests **no** se llama a la API real.
- Los webhooks se validan por firma **antes** de procesar el payload
  (`X3`: JWT HS256 de Vonage + `payload_hash`; no es HMAC plano).
- La sesión de Vonage Video se crea en el **primer acceso** a
  `POST /video-tokens` y se persiste en `VideoSession.vonageSessionId`; no se
  precrea a mano. Si dos peticiones llegan a la vez, solo una puede crearla.
- `VONAGE_PRIVATE_KEY_PATH` apunta al PEM local (ignorado por git). En
  producción la clave se inyecta como secreto; **nunca** se commitea.

## 7. Logging

- Usa `logger` de `src/lib/logger.ts`. Prohibido `console.log`.
- Logs estructurados: `logger.info({ incidentId, sessionId }, 'session ended')`.
- Un log por evento de negocio relevante (sesión creada, token emitido, SMS
  encolado, webhook recibido, error).
- No loguees datos personales más allá de IDs; los teléfonos, nunca completos.

## 8. Tests en esta capa

| Qué | Cómo |
|---|---|
| Ruta | Supertest contra `createApp()` |
| Service | Vitest puro, con dobles de Prisma y del SDK |
| Prisma | `vi.mock('../db/client.js', ...)`; **no** Postgres real en unitarios |
| Integración | Solo en `tests/integration/` (tarea B5) con BD levantada |

- Los tests viven en `src/**/*.test.ts` o en `tests/` según el tipo.
- El test no debe depender del orden de ejecución ni de datos previos.

## 9. Comandos de esta capa

```bash
pnpm --filter backend dev
pnpm --filter backend test
pnpm --filter backend typecheck
pnpm --filter backend build
pnpm db:push && pnpm db:seed
```

## 10. No hagas

- ❌ Añadir `express.Router()` en `app.ts` para todo: usa un archivo por recurso.
- ❌ Devolver `res.send()` con HTML o texto: siempre JSON.
- ❌ Meter lógica de negocio en un middleware.
- ❌ Añadir `cors({ origin: '*' })` en producción (en local ya está y es suficiente).
- ❌ Instalar un ORM alternativo, un framework de validación distinto o un
  cliente HTTP extra.

## 11. Skills disponibles para esta capa

Están instaladas localmente en `skills/` dentro del repositorio y se usan durante el desarrollo del backend:

- **`nodejs-backend-patterns`** (`skills/nodejs-backend-patterns/SKILL.md`): Buenas prácticas en Express y Node.js, arquitectura de capas (`routes/` ligeras, `services/` aislados, `db/`), validación con Zod y observabilidad con Pino.
- **`architecture-patterns`** (`skills/architecture-patterns/SKILL.md`): Clean Architecture y Hexagonal para desacoplar lógica de negocio de adaptadores externos (Prisma, SDK de Vonage) y facilitar tests unitarios sin levantar servidores ni base de datos.
- **`error-handling-patterns`** (`skills/error-handling-patterns/SKILL.md`): Manejo de excepciones por capas, captura centralizada en `errorHandler` y respuestas estandarizadas `{ "error": "mensaje" }` con códigos HTTP adecuados.

