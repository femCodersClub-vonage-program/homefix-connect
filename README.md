# Homefix Connect

Aplicación web para coordinar la **visita virtual de una avería** en una vivienda de alquiler. El MVP parte de una **incidencia ya reportada con visita asignada**: la inquilina y la técnica entran a una videollamada 1-a-1, y al finalizar se envían SMS automáticos a la gestora y a la inquilina notificando que la visita se realizó.

> **¿Primera vez en el repo?** Guía paso a paso para instalar, levantar, comprobar y apagar el proyecto: [`docs/LOCAL_SETUP.md`](docs/LOCAL_SETUP.md).

## 🎯 Problema que resuelve

La coordinación de una reparación puede requerir varios intercambios entre la persona que reporta la avería y la técnica. La información puede quedar dispersa y las personas implicadas pueden no conocer el estado de la incidencia o la fecha de la visita.

## 👥 Perfiles de usuario

| Rol | Descripción |
|-----|-------------|
| **Inquilina** (`TENANT`) | Reporta y consulta la incidencia, participa en la videollamada y recibe notificaciones |
| **Técnica** (`TECHNICIAN`) | Participa en la visita virtual evaluando la avería |
| **Gestora** (`MANAGER`) | Consulta el estado y recibe avisos relevantes |

## 🚀 Flujo principal del MVP

> El MVP **no** cubre la creación de incidencias ni la propuesta de visitas: arranca cuando la incidencia ya existe con una visita asignada.

1. **Entrar a la videollamada** — La inquilina y la técnica acceden a una sala de vídeo 1-a-1 desde el navegador.
2. **Videollamada** — Ambas se ven y oyen para evaluar la avería.
3. **Fin de la visita → SMS** — Al terminar la sesión de vídeo, se envían dos SMS automáticos (gestora e inquilina), una sola vez por destinataria: *"Visita realizada para la incidencia «{título}» por {técnica}. Cuando el informe esté listo te notificaremos."*

**MVP Extended** ([`docs/MVP_EXTENDED.md`](docs/MVP_EXTENDED.md)) — backend en `main`:

4. **Estado de la visita** — La técnica la marca *Completada* o *No completada*; si el webhook llega antes, la visita se completa sola.
5. **Estado de los SMS** — El webhook de Vonage Messages actualiza cada notificación (`SUBMITTED` / `DELIVERED` / `FAILED`).
6. **Cierre** — La gestora cierra la incidencia cuando la visita está completada.

> Todos estos pasos tienen ya UI: botones de la técnica, «Visita realizada» sin recargar, toast según el estado real de los SMS y vista de la gestora en `?view=manager`. Guion completo en [LOCAL_SETUP §15](docs/LOCAL_SETUP.md#15-guion-de-demo).

## 🛠 Stack tecnológico

| Componente | Tecnología |
|------------|------------|
| **Monorepo** | pnpm workspaces (`backend/` + `frontend/`) |
| **Backend** | Node 24 + TypeScript + Express + Prisma ORM |
| **Frontend** | React + TypeScript + Vite + TanStack Query |
| **Base de datos** | PostgreSQL 16 (docker-compose local) |
| **Mensajería** | Vonage Messages API (SMS + webhooks de estado) |
| **Videollamada** | Vonage Video API (Server SDK + Web SDK) |
| **Testing** | Vitest (unit y contrato), Supertest, PostgreSQL real en integración; E2E manual (I1) |
| **Webhooks local** | ngrok |
| **CI/CD** | GitHub Actions |
| **Observabilidad** | `pino` → logging a archivo (JSONL) |

## 📋 Requisitos previos

| Requisito | Versión | Cómo comprobarlo |
|-----------|---------|------------------|
| Node.js | **24** (`.nvmrc`) | `node -v` |
| pnpm | **12** (vía `corepack`) | `corepack enable pnpm && pnpm -v` |
| Docker + Compose | cualquiera reciente | `docker compose version` |
| Cuenta Vonage | Video + Messages | solo para la integración real (semana 3) |
| ngrok | cualquiera reciente | solo para webhooks locales |

> ⚠️ Este proyecto usa **pnpm**, no `npm` ni `yarn`. `npm install` rompe el
> monorepo.
> ℹ️ **Docker solo se usa para PostgreSQL.** Backend y frontend corren nativos.

## ⚙️ Configuración del entorno

```bash
# 1. Clonar
git clone git@github.com:femCodersClub-vonage-program/homefix-connect.git
cd homefix-connect

# 2. Instalar todo el monorepo (backend + frontend + raíz)
pnpm install

# 3. Configuración local (un único .env en la raíz)
cp -n .env.example .env

# 4. Base de datos
pnpm db:up       # arranca PostgreSQL en Docker
pnpm db:push     # crea/actualiza las tablas
pnpm db:seed     # datos de demo (incidencia, visita, sesión)
```

`db:push` y `db:seed` solo hacen falta la primera vez, o cuando cambie
`backend/prisma/schema.prisma`. `db:seed` **no** restaura la demo después de una
llamada: para volver a empezar usa `pnpm db:reset` (borra los datos).

### Variables de entorno

Un solo archivo `.env` en la raíz (plantilla: [`.env.example`](.env.example)).
Las claves de Vonage pueden quedarse vacías hasta la integración real: solo
fallan los endpoints que las usan.

```env
NODE_ENV=development
PORT=3000
LOG_LEVEL=info

DATABASE_URL=postgresql://homefix:homefix@localhost:5432/homefix?schema=public

# Vonage Video (applicationId + clave privada; no hace falta API key/secret)
VONAGE_APPLICATION_ID=
VONAGE_PRIVATE_KEY_PATH=./private.key

# Vonage Messages / SMS
VONAGE_MESSAGES_FROM=
# Los teléfonos de destino salen de User.phone en la BD, no de aquí.
# Ver «Probar los SMS con tu móvil» más abajo.

# Webhooks (ngrok en local: la URL https va en el dashboard de Vonage)
VONAGE_SIGNATURE_SECRET=

# Rate limit de POST /api/video-tokens por usuario (E0-04)
VIDEO_TOKENS_RATE_LIMIT_MAX=10
VIDEO_TOKENS_RATE_LIMIT_WINDOW_MS=60000

# Frontend (solo se exponen las VITE_*)
VITE_API_BASE_URL=
```

> ⚠️ **Seguridad**: nunca subas `.env`, `private.key` ni credenciales a Git. Usa
> `.env.example` como plantilla.

### 📱 Probar los SMS con tu móvil

El seed trae teléfonos **falsos** (`+3460000000X`): sirven para arrancar, pero no
para recibir SMS reales. El número de destino **no** se pone en el `.env` ni en
el seed: se cambia en la base de datos, en `User.phone`.

1. **Verifica el móvil en Vonage.** Con cuenta trial solo se envía a números
   verificados: *Numbers → Test numbers* en el dashboard.
2. **Actualiza `User.phone`** de la inquilina y de la gestora. La técnica no
   recibe SMS:

   ```bash
   docker exec -it homefix-db psql -U homefix -d homefix -c \
   "UPDATE \"User\" SET phone = '+34XXXXXXXXX' WHERE id = 'usr_tenant_demo';
    UPDATE \"User\" SET phone = '+34XXXXXXXXX' WHERE id = 'usr_manager_demo';"
   ```

   O con `pnpm db:studio` (`http://localhost:5555`) → **User** → editar
   `phone`. Formato obligatorio **E.164 con `+`** (`+34612345678`). Pueden ser
   el mismo número para las dos.
3. **Configura el remitente** en `.env` y reinicia `pnpm dev`:

   ```env
   VONAGE_MESSAGES_FROM=HomeFix
   ```

> ⚠️ **No pongas teléfonos reales en `backend/src/db/seed.ts`**: es código
> versionado y acabarían en Git. Además el seed no sobrescribe usuarios que ya
> existen (`upsert` con `update: {}`), así que tampoco tendría efecto sin un
> reset.
>
> ⚠️ **`pnpm db:reset` devuelve los teléfonos falsos** porque borra el volumen.
> Vuelve a ejecutar el `UPDATE` después de cada reset. `pnpm db:down` +
> `pnpm db:up` sí conservan los datos.

## 🏃‍♂️ Ejecución en desarrollo

```bash
pnpm dev              # backend :3000 + frontend :5173 en paralelo

# o por separado
pnpm dev:backend
pnpm dev:frontend
```

Abre **http://localhost:5173**. Deberías ver la incidencia de demo (`Fuga de agua
en el baño`), su estado y el botón **Entrar a la videollamada**.

Webhooks locales (con Vonage real, paso a paso en [LOCAL_SETUP §14](docs/LOCAL_SETUP.md#14-prueba-e2e-con-vonage-real-i1)):

```bash
ngrok http 3000
# copia la URL https en el dashboard de Vonage (callbacks de Video y Messages)
```

Comprobar que la base de datos responde:

```bash
curl http://localhost:3000/api/incidents/inc_demo \
  -H "X-User-Id: usr_tenant_demo" -H "X-User-Role: TENANT"
```

Sin las cabeceras del login simulado responde `401`. El resto de endpoints y el
guion de la demo están en [LOCAL_SETUP §15–16](docs/LOCAL_SETUP.md#15-guion-de-demo).

## 🧪 Testing

```bash
pnpm check                        # lint + typecheck (ambos workspaces)
pnpm test                         # Vitest (backend + frontend)
pnpm build                        # compila ambos workspaces

# por workspace
pnpm --filter backend test
pnpm --filter frontend test

# integración contra PostgreSQL real (en local necesita pnpm db:up)
pnpm --filter backend test:integration
```

`pnpm test` incluye los unitarios y los de contrato (Vitest + Supertest contra
`openapi.yaml`). La CI ejecuta además la integración con un Postgres de servicio.
No hay Pact ni Playwright: el E2E con Vonage real (I1) es una prueba manual
([LOCAL_SETUP §14](docs/LOCAL_SETUP.md#14-prueba-e2e-con-vonage-real-i1)).

## 📁 Estructura del proyecto

```
homefix-connect/
├── AGENTS.md                      # Guía de trabajo (ramas, commits, IA, tests)
├── docs/                          # Documentación cross-cutting
│   ├── ARCHITECTURE.md            # v0: ADRs + diagramas
│   ├── LOCAL_SETUP.md             # Cómo levantar, probar, hacer la demo y apagar
│   ├── MVP_DEFINITION.md          # Alcance canónico y escenarios Gherkin
│   ├── MVP_EXTENDED.md            # Alcance del MVP Extended (E0–E4)
│   ├── PROJECT_STATUS.md          # Estado del proyecto (snapshot)
│   ├── SDD_PLAN.md                # Metodología SDD
│   ├── SDD_FRAMEWORK.md           # Guía operativa del framework de skills SDD
│   └── TASKS.md                   # Plan de tareas y orden de toma
├── skills/                        # Skills locales para asistentes de IA y desarrollo
│   ├── frontend-* / react-*       # Skills técnicas de frontend
│   ├── nodejs-* / architecture-*  # Skills técnicas de backend
│   └── sdd-*                      # 9 skills del flujo SDD
├── specs/                         # Artefactos de especificación generados por SDD
│   └── features/                  # Especificaciones por tarea/issue (requisitos → spec → plan → validación)
├── backend/
│   ├── AGENTS.md                  # Reglas específicas del backend
│   ├── openapi.yaml               # Contrato de la API (fuente de verdad)
│   ├── prisma/schema.prisma       # Modelo de datos
│   ├── src/
│   │   ├── index.ts               # Arranque (:3000)
│   │   ├── app.ts                 # Express: middlewares y rutas
│   │   ├── config/env.ts          # Validación de entorno (zod)
│   │   ├── lib/                   # logger (pino → logs/app.jsonl), firma de Vonage, raw body
│   │   ├── middleware/            # verifyVonageSignature, rateLimitByUser
│   │   ├── routes/                # Un archivo por recurso (incidencias, vídeo, webhooks…)
│   │   ├── services/              # Lógica de negocio y clientes de Vonage
│   │   ├── repositories/          # Acceso a datos (Prisma) e interfaces
│   │   └── db/                    # PrismaClient + seed
│   ├── tests/                     # contract/ e integration/
│   └── logs/app.jsonl             # Generado al ejecutar (ignorado por git)
├── frontend/
│   ├── AGENTS.md                  # Reglas específicas del frontend
│   ├── index.html
│   ├── vite.config.ts             # Proxy /api → :3000 · envDir raíz
│   └── src/
│       ├── main.tsx               # QueryClientProvider
│       ├── App.tsx                # Monta la pantalla de la incidencia
│       ├── pages/                 # IncidentDetail
│       ├── components/            # JoinButton, VideoCall, FinishToast
│       ├── hooks/                 # useIncident, useVideoToken, useVideoCall, useFinishToast
│       ├── api/                   # Cliente fetch + generated/ (tipos de openapi-typescript)
│       └── test/setup.ts
├── .github/workflows/ci.yml       # Lint + typecheck + test + build
├── docker-compose.yml             # Solo PostgreSQL
├── package.json                   # Scripts raíz
├── pnpm-workspace.yaml            # Workspaces + allowBuilds
├── tsconfig.base.json             # Configuración TS compartida
└── .env.example
```

> No añadas carpetas vacías «por si acaso»: se crean con la tarea que las necesita.

## 📚 Documentación

- [Guía de puesta en marcha](./docs/LOCAL_SETUP.md) — Instalar, levantar, comprobar y apagar, paso a paso
- [AGENTS.md](./AGENTS.md) — Ramas, commits, testing, entorno y constraints para IA
- [Definición del MVP](./docs/MVP_DEFINITION.md) — Alcance canónico, escenarios Gherkin, APIs Vonage y criterios de aceptación
- [MVP Extended](./docs/MVP_EXTENDED.md) — Ciclo de la visita, estados de SMS y cierre por la gestora
- [Estado del proyecto](./docs/PROJECT_STATUS.md) — Snapshot de lo entregado y lo pendiente
- [Arquitectura v0](./docs/ARCHITECTURE.md) — ADRs, diagramas, seguridad y observabilidad
- [Framework SDD](./docs/SDD_FRAMEWORK.md) — Flujo operativo de 9 fases y uso de skills asistidas por IA
- [Plan SDD](./docs/SDD_PLAN.md) — Metodología Specification-Driven Development
- [Plan de tareas](./docs/TASKS.md) — Oleadas, dependencias y orden de toma

## 🔐 Seguridad

- Las credenciales y claves privadas de Vonage se guardan en variables de entorno y **nunca** se suben a Git
- Los tokens de vídeo se generan en el backend y solo se entregan a participantes autorizados
- Los webhooks de Vonage se validan por firma antes de procesarse
- La autenticación es **simulada** con `X-User-Id` / `X-User-Role` (fuera de alcance el login real)
- Los datos personales y teléfonos se limitan a lo necesario para la demo
- No se grabarán videollamadas en el alcance inicial

## 🤝 Contribuir

1. Toma un issue de [`docs/TASKS.md`](./docs/TASKS.md) y **sigue el flujo SDD** ([`docs/SDD_FRAMEWORK.md`](./docs/SDD_FRAMEWORK.md))
2. Refina el issue completando la plantilla [`.github/ISSUE_TEMPLATE/tarea.md`](./.github/ISSUE_TEMPLATE/tarea.md)
3. Crea la rama desde `main`: `<prefijo>/<ID>-<slug>` (ej. `feat/A3-video-tokens`)
4. Commit siguiendo [Conventional Commits](https://www.conventionalcommits.org/)
   (`feat:`, `fix:`, `spec:`, `test:`, `docs:`, `chore:`…)
5. `pnpm check && pnpm test` en verde
6. Abre un Pull Request usando la plantilla: **CI verde + 1 approval** → **squash merge**

Detalle completo en [`AGENTS.md`](./AGENTS.md).

---

**Mentora**: Mariellys Soto
**Plazo**: piloto FemCoders Club × Vonage, hasta el 18/12/2026
**Equipo**: 1 mentora + 3 desarrolladoras
