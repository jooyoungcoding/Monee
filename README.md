# Personal Finance — project foundation

**Zero Manual Expense Entry — One-Tap Categorization.**

A mobile-first personal finance project. This repository is a starter, not a working finance product. The web app is a landing/download website only; it neither stores nor manages user finances.

## Architecture

One Git repository, three independently managed applications. No workspace runner, shared package, message broker or distributed services. PostgreSQL is the only database. Mobile uses HTTP to contact the backend; the landing page has no dependency on it.

```text
personal-finance/
├── apps/
│   ├── mobile/                       # React Native + Expo + TypeScript
│   │   ├── src/
│   │   │   ├── app/                  # Expo Router route files and providers
│   │   │   ├── api/                  # Shared API calls and URL validation
│   │   │   ├── components/           # Reusable UI, when needed
│   │   │   ├── features/             # Feature-specific UI, hooks, types
│   │   │   ├── integrations/         # Future native / notification adapters
│   │   │   └── store/                # Future shared Zustand client state
│   │   ├── tests/                    # Small dependency-free unit tests
│   │   ├── app.config.ts
│   │   └── package.json
│   ├── web/                          # Next.js App Router + Tailwind CSS
│   │   ├── src/app/                  # Landing, download, privacy, health
│   │   ├── src/components/           # Shared landing-page components
│   │   ├── public/                   # Product images and static assets
│   │   └── package.json
│   └── backend/                      # Java 21 + Spring Boot + Maven
│       ├── src/main/java/com/example/finance/
│       │   ├── config/               # Cross-cutting configuration
│       │   ├── auth/
│       │   ├── user/
│       │   ├── bankaccount/
│       │   ├── transaction/
│       │   ├── category/
│       │   ├── budget/
│       │   ├── mcc/
│       │   ├── notification/
│       │   └── analytics/
│       ├── src/main/resources/       # application.yml and Flyway SQL
│       ├── src/test/                 # Spring context smoke test
│       └── pom.xml
├── scripts/smoke.mjs                 # HTTP checks against running apps
├── compose.yaml                      # Local PostgreSQL only
├── .env.example                      # PostgreSQL environment template
├── .gitignore
└── README.md
```

All empty feature directories are deliberate. Add files only when implementing a real feature. Java modules are package-by-feature (modular monolith), not separate Maven modules. Keep controllers, services, repositories, DTOs and entities inside the feature that owns them, and only add layers when needed. Keep provider adapters inside the owning module. Zustand is installed but no empty store is invented; TanStack Query is configured in the mobile root layout.

## Prerequisites

- Node.js 24 LTS recommended, npm, Git.
- JDK 21 and Maven 3.9+ (`java -version`, `mvn -version`).
- Docker Engine/Desktop with Docker Compose v2 (`docker compose version`).
- Android Studio, Android SDK, emulator or physical device for Android. On Fedora, use KVM for the emulator. See [Expo development environment](https://docs.expo.dev/get-started/set-up-your-environment/).
- macOS with compatible Xcode for a local iOS native build; otherwise use a compatible Expo Go app or an EAS cloud development build (requires its own account/signing setup). Fedora cannot locally run the iOS Simulator.

Versions: Expo SDK 58 / React Native 0.88 / React 19.3, Next.js 16.5, Spring Boot 4.1.3 / springdoc 3.2.1, PostgreSQL 17. These are stable release lines selected for this starter, not a promise that every patch is the newest. Review security updates before production. Consult the [Expo SDK 58 release](https://expo.dev/changelog/sdk-58), [SDK dependency matrix](https://github.com/expo/expo/blob/sdk-58/packages/expo/bundledNativeModules.json), [Next.js support policy](https://nextjs.org/support-policy) and [springdoc compatibility matrix](https://springdoc.org/#what-is-the-compatibility-matrix-of-springdoc-openapi-with-spring-boot).

## 1. Start PostgreSQL (terminal 1, repository root)

```sh
cp .env.example .env
# Edit .env and replace the sample password with a local password.
docker compose up -d --wait postgres
docker compose ps
```

Port 5432 is published on loopback only. PostgreSQL persists in the `postgres_data` named volume. If the port is already in use, change `POSTGRES_PORT` in root `.env` and adjust the backend `DB_URL` accordingly. Changing the password in Compose does not reset a database that already has a volume; change the database role password instead. `docker compose down` stops services without deleting the volume. `docker compose down -v` deletes all local database data; only use it for a deliberate reset.

## 2. Start backend (terminal 2, from repository root)

```sh
cd apps/backend
cp .env.example .env
# Set DB_PASSWORD (and DB_URL / DB_USERNAME if changed) to match root .env.
mvn spring-boot:run
```

The backend reads `.env` from its own working directory (Spring property-file syntax: no shell quotes or export). Process environment variables take precedence. The root Compose `.env` is separate. Run Maven from `apps/backend` so that local config is found. For production use securely injected environment variables, not committed `.env` files.

- Health: http://localhost:8080/actuator/health (expected `{"status":"UP"}`)
- Swagger: http://localhost:8080/swagger-ui.html
- OpenAPI: http://localhost:8080/v3/api-docs

Swagger is enabled in the local template and disabled by default. Spring Security permits only health and documentation; all other routes are denied. JWT support is a dependency only, not an implemented login system. There are no users, secrets, token issuers or business endpoints yet. JPA validates the schema; Flyway owns migrations. The initial SQL is a no-op foundation migration and does not create business tables.

## 3. Start landing website (terminal 3, from repository root)

```sh
cd apps/web
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000. The `/download` page uses real HTTPS URLs only if configured; otherwise it says the app is unavailable. `/privacy` is a development placeholder, not a legally reviewed policy. `/api/health` returns `{"status":"ok"}`. No financial dashboard or backend connection is implemented.

## 4. Start mobile (terminal 4, from repository root)

```sh
cd apps/mobile
cp .env.example .env
npm install
npx expo install --check
npm run doctor
# Start Android emulator first, then compile/install development build:
npm run android
```

For subsequent JS-only edits, run `npm start` and open the installed development build. Rebuild after changing native modules or app config. If Expo reports mismatched SDK package versions, run `npx expo install --fix`, review changes, and re-run the checks. For a quick test with a compatible Expo Go version, use `npm run start:go` (may require Expo sign-in). Expo Go cannot load arbitrary native modules.

API URL setup (`apps/mobile/.env`):

| Target | EXPO_PUBLIC_API_URL |
|---|---|
| Android Studio emulator | `http://10.0.2.2:8080` |
| iOS Simulator (macOS) | `http://localhost:8080` |
| Physical phone on same LAN | `http://<computer-LAN-IP>:8080` |
| Production | Real HTTPS API origin |

For physical devices, set backend `SERVER_ADDRESS=0.0.0.0` **only on a trusted development LAN**, restart it, and allow the port through your local firewall if needed. Do not expose the database. If local HTTP is blocked on iOS or your network, use a trusted HTTPS development endpoint. Android cleartext and iOS local-network ATS settings are enabled only if `ALLOW_INSECURE_LOCAL_HTTP=true` at native build time; disable that flag and rebuild for production. EXPO_PUBLIC variables are visible to clients; never put credentials in them.

The starter opens independently of the backend. Tap **Check backend** to verify connectivity; this does not retrieve financial data. On macOS, use `npm run ios` for a local native iOS build. `com.example.personalfinance` is a placeholder application identifier; choose your unique Android package / iOS bundle identifier before publishing.

## 5. Run tests

With PostgreSQL running, in separate terminals (each command starts from repo root unless noted):

```sh
cd apps/backend
mvn test
```

```sh
cd apps/mobile
npm run test
npm run typecheck
npm run smoke
```

```sh
cd apps/web
npm run typecheck
npm run build
```

With backend and web running, from repository root:

```sh
node scripts/smoke.mjs
# Or check one service independently:
node scripts/smoke.mjs backend
node scripts/smoke.mjs web
```

The backend test starts a real Spring context against the configured local database and runs Flyway; use a dedicated test database if you already have valuable development data. The mobile unit tests check API URL handling; the mobile smoke script exports Android and iOS JS bundles (not native binaries). Verify the native screens on real devices/emulators separately. The HTTP smoke tests check the backend health, default-deny boundary, website health and landing page. Set `BACKEND_URL` or `WEB_URL` in the process environment to override ports.

## 6. Git and GitHub

From the root, after verifying your dependencies and setup:

```sh
git init -b main
git status --short
git add .
git commit -m "chore: initialize personal finance monorepo"
```

Create an empty private GitHub repository, then use the remote URL GitHub gives you to add `origin` and push `main`. `.gitignore` excludes actual environment files, credentials, generated native directories, caches and build artifacts. `package-lock.json` files are intentionally not fabricated; generate them via `npm install` in each JS app and commit both. Use `npm ci` after the lockfiles exist. Maven is required locally; no downloaded wrapper binary is included. Native Android/iOS folders are initially Expo-generated; use config plugins or an Expo local native module for persistent custom native changes, or intentionally commit native projects later if adopting a bare workflow.

## 7. Future business boundaries (not implemented)

- Auth/user: authentication and account ownership, password hashing, short-lived JWT access tokens and secure refresh handling, secure mobile token storage.
- Bank account/transaction: verify provider capabilities first (outgoing transaction data, MCC, stable IDs, webhook verification, consent and revocation). Use a provider-specific adapter only when selected. Use a DB unique constraint on the appropriate provider/account/external transaction key, and transaction boundaries for deduplication and category/budget changes. Never store banking passwords or OTP codes.
- Category/MCC/budget: category mappings are user-specific; unknown or unmapped MCC stays uncategorized and does not affect a category's budget until assigned. Reclassification must adjust old and new budget totals atomically or derive totals from authoritative transactions. Define time zone and period boundaries before implementing weekly/monthly/yearly budgets.
- Notification: request explicit consent, use minimal payloads, verify authorization of category actions, and keep push provider details replaceable. FCM/APNs credentials are not included. Android notification listener is a possible opt-in native integration; iOS does not expose a general listener for other apps' notifications. Do not build the product around unverified data access.
- Analytics: query recorded transactions; treat refunds, transfers and pending/settled status explicitly when the model is implemented.
- Persistence: UUID primary keys, PostgreSQL BIGINT / Java long for integer VND values, optional JSONB for minimized provider metadata; use Flyway versioned migrations. Handle BIGINT safely at JSON boundaries (decimal strings where needed); do not use floating point for money. No business schema exists yet.

Before any public release: verify banking integration and privacy requirements, build real auth and ownership checks, configure TLS, secrets, backups, secure logs, and review the actual privacy policy. No microservices, Redis, queues, Kubernetes or other unnecessary infrastructure are required for this foundation.

## Verification status at handoff

This archive was generated from source files rather than online scaffolding CLIs. Static JSON/XML/YAML and Git-ignore checks plus the dependency-free mobile unit tests were performed in the creation environment. The npm registry was inaccessible, and Maven, Docker, Android SDK and Xcode were not available there. Dependency installation, full compilation, PostgreSQL startup, native builds, and real endpoint tests still need to be run locally using the instructions above. No real banking data or accounts are used.
