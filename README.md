# Magia das Velas

> Full-stack digital platform for a handcrafted candle business: institutional menu, catalogue, product detail pages (PDP), e-commerce checkout and operational management.

[![CI](https://github.com/AnaPaula74/MagiaDasVelasPublic/actions/workflows/ci.yml/badge.svg)](https://github.com/AnaPaula74/MagiaDasVelasPublic/actions/workflows/ci.yml)

## Executive summary

Magia das Velas connects the customer journey and the store operation in one system. The public experience covers navigation, categories, product discovery, PDP, cart and pickup checkout. The protected operation area covers catalogue, categories, inventory, low-stock alerts, orders, reports, finance, store content and point of sale (POS).

This repository is a public portfolio presentation. It contains source code and fictitious examples only; production credentials, customer data, logs and uploaded files are intentionally excluded.

## Product tour

These are real captures from the running interface used during validation. The gallery is grouped by journey so the project can be evaluated quickly.

### Header redesign · creme clássico

The customer header follows the Creme Clássico prototype: a cream top bar with the original logo, centred gold-bordered search, wine-coloured favourites/account/cart icons and a second category bar. Desktop uses elegant hover submenus; mobile keeps the accessible side drawer with Escape-to-close, focus return and real API categories.

![Magia das Velas cream header prototype with category submenu](docs/images/header-creme-prototype.png)

<details open>
<summary><strong>01 · Customer journey</strong></summary>

<p align="center"><strong>Home and menu</strong></p>
<p align="center">
  <img src="docs/images/home-desktop.png" alt="Magia das Velas home on desktop" width="70%" />
  <img src="docs/images/home-mobile.png" alt="Magia das Velas home on mobile" width="20%" />
</p>

<p align="center"><strong>Catalogue and PDP</strong></p>
<p align="center">
  <img src="docs/images/catalog-desktop.png" alt="Product catalogue on desktop" width="48%" />
  <img src="docs/images/pdp-desktop.png" alt="Product detail page on desktop" width="48%" />
</p>

<p align="center"><strong>Cart and checkout</strong></p>
<p align="center">
  <img src="docs/images/cart-desktop.png" alt="Cart on desktop" width="70%" />
  <img src="docs/images/cart-mobile.png" alt="Cart on mobile" width="20%" />
</p>
</details>

<details>
<summary><strong>02 · Admin operation</strong></summary>

<p align="center">
  <img src="docs/images/admin-dashboard-mobile.png" alt="Admin dashboard" width="23%" />
  <img src="docs/images/admin-products-mobile.png" alt="Admin product management" width="23%" />
  <img src="docs/images/admin-categories-mobile.png" alt="Admin category management" width="23%" />
  <img src="docs/images/admin-orders-mobile.png" alt="Admin orders" width="23%" />
</p>
<p align="center">
  <img src="docs/images/admin-stock-mobile.png" alt="Low stock alerts" width="23%" />
  <img src="docs/images/admin-pricing-mobile.png" alt="Pricing simulator" width="23%" />
</p>

<p align="center"><strong>Dashboard completo</strong></p>
<p align="center">
  <img src="docs/images/admin-dashboard-full.png" alt="Admin dashboard showing store management, reports, stock and cash opening" width="92%" />
</p>

<p align="center"><strong>PDV e abertura de caixa</strong></p>
<p align="center">
  <img src="docs/images/admin-pos-full.png" alt="Physical store point of sale with product search, order panel and payment methods" width="92%" />
</p>

The admin area also includes homepage/content editing, product costs and images, categories, online orders, physical-store orders, stock movements, financial control, profit reports, pricing simulation, customer encomendas and POS sales. The thumbnails above are entry points; the full screenshots document the operational context.
</details>

<details>
<summary><strong>03 · Illustrative catalogue assets</strong></summary>

These three product images were generated with AI for portfolio presentation when commercial photography is unavailable. They are illustrative only and do not represent real inventory, prices or customer data. The site-ready copies live in `frontend/public/products/`.

<p align="center">
  <img src="docs/images/product-ai-amber.png" alt="Illustrative amber candle" width="30%" />
  <img src="docs/images/product-ai-ceramic.png" alt="Illustrative botanical ceramic candle" width="30%" />
  <img src="docs/images/product-ai-pillar.png" alt="Illustrative hand-painted pillar candle" width="30%" />
</p>
</details>

## Functional scope

### Customer experience

- institutional menu with home, about and contact content;
- category browsing, search, pagination and product fallback images;
- PDP with pricing, stock state, reviews and structured metadata;
- registration, login, password reset and session expiration handling;
- saved addresses and wishlist;
- cart quantity changes, stock validation and removal recovery;
- pickup checkout at the store and delivery quotation through WhatsApp;
- order details, payment status and public order lookup;
- responsive layouts for desktop, tablet and mobile.

### Store operation

- authenticated admin and cashier access using role checks;
- product and category CRUD with image upload validation;
- stock levels, low-stock alerts and stock movement history;
- order status management and order details;
- dashboard, sales reports, profit simulation and finance views;
- point-of-sale sales, custom orders and split payments;
- editable store content and customer reviews moderation.

### Integrations

- Mercado Pago payment and webhook flows;
- InfinitePay checkout/webhook support where configured;
- SMTP integration for transactional messages;
- WhatsApp handoff for delivery and support;
- MySQL as the source of truth for users, catalogue, cart, orders, payments and audit data.

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite frontend] -->|HTTPS JSON /api/v1| API[Express + TypeScript API]
  API --> DB[(MySQL)]
  API --> MP[Mercado Pago]
  API --> SMTP[SMTP provider]
  Browser --> WA[WhatsApp support]
```

```text
MagiaDasVelasPublic/
├── frontend/              React + TypeScript + Vite application
│   ├── src/components/    reusable UI and SEO components
│   ├── src/pages/         customer, authentication and admin screens
│   ├── src/services/      typed API service modules
│   ├── src/context/       auth, cart and toast state
│   └── public/            static assets and SPA fallbacks
├── backend/               Express + TypeScript API
│   ├── src/controllers/   HTTP orchestration
│   ├── src/services/      business rules and transactions
│   ├── src/repositories/  SQL persistence layer
│   ├── src/routes/        versioned route composition
│   ├── src/validators/    Zod input schemas
│   ├── src/middlewares/   auth, roles, validation, upload and errors
│   ├── src/database/      migrations, seeds and transaction helpers
│   └── src/tests/         controller, service, route, middleware and validator tests
├── docs/images/           organized UI captures and labelled portfolio assets
└── .github/workflows/     pull-request CI
```

### Request and checkout flow

```mermaid
sequenceDiagram
  participant C as Customer
  participant F as Frontend
  participant A as API
  participant D as MySQL
  participant P as Payment provider
  C->>F: Browse category and PDP
  F->>A: Fetch products and stock
  A->>D: Read catalogue
  C->>F: Confirm pickup checkout
  F->>A: Submit expected items, total and checkout key
  A->>D: Revalidate stock and total in a transaction
  A->>P: Create or resume payment idempotently
  P-->>A: Payment status/webhook
  A-->>F: Order and payment state
```

## Backend API

The API is versioned under `/api/v1`. Swagger documentation is served at `/api-docs` when the backend is running.

| Domain | Prefix | Responsibility |
| --- | --- | --- |
| Authentication | `/auth` | register, login, refresh, logout and password reset |
| Users and addresses | `/users`, `/addresses` | profile and saved delivery data |
| Catalogue | `/products`, `/categories`, `/reviews` | browsing, administration and reviews |
| Shopping | `/cart`, `/wishlist` | authenticated cart and saved products |
| Orders | `/orders`, `/public-orders` | checkout, status and public lookup |
| Payments | `/payments` | Pix, checkout links, status and webhooks |
| Store operation | `/dashboard`, `/finance`, `/stock`, `/pos` | metrics, inventory and sales |
| Content | `/store-content` | editable public store content |

The root endpoint returns service metadata and `/health` is available for provider health checks.

## Security and data protection

- Helmet security headers and a restrictive content-security policy baseline.
- CORS allow-list with explicit frontend URLs and controlled Vercel previews.
- Global rate limiting plus a stricter login limiter.
- JWT access tokens with refresh-token rotation and server-side token hashes.
- Role-based authorization for admin and cashier capabilities.
- Zod validation at request boundaries.
- Server-side price, stock and total validation; client values are never trusted for checkout.
- Transactional order creation and idempotency keys to prevent duplicate checkout attempts.
- Row locking for payment resume/concurrency protection.
- Mercado Pago webhook signature validation.
- Parameterized MySQL queries through repositories.
- Upload size/type validation and static upload isolation.
- Audit events for authentication, role denial, payments and webhooks.
- `.env`, logs, uploads, build artefacts and dependencies excluded from Git.

Production requirements: use long random JWT secrets, managed secret storage, HTTPS, restricted database access, sandbox payment credentials first, backups and a documented migration/rollback procedure.

## Data model and migrations

The schema evolves through ordered SQL migrations for users, categories, products, addresses, cart items, orders, order items, payments, reviews, wishlist, audit logs, password resets, refresh tokens, POS, store content, inventory, finance, public orders and preserved sales. Migration execution is recorded in `schema_migrations`.

```bash
cd backend
npm run db:migrate
npm run db:seed       # only for a new development database
```

## Local development

Requirements: Node.js 20+, npm and MySQL 8+ (or a compatible managed instance).

```bash
git clone https://github.com/AnaPaula74/MagiaDasVelasPublic.git
cd MagiaDasVelasPublic/backend
cp .env.example .env
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

In another terminal:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

Frontend defaults to Vite's local server. Set `VITE_API_URL` to the backend API prefix, for example `http://localhost:3000/api/v1`.

## Environment variables

The complete templates live in `backend/.env.example` and `frontend/.env.example`.

Backend groups:

- server: `PORT`;
- database: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`;
- mail: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`;
- authentication: `JWT_SECRET`, `JWT_REFRESH_SECRET`;
- payments: `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET`, `INFINITEPAY_HANDLE`;
- public URLs/CORS: `FRONTEND_URL`, `FRONTEND_URLS`, `APP_URL`, `API_PUBLIC_URL`.

Frontend variables:

- `VITE_API_URL` — API base URL including `/api/v1`;
- `VITE_SITE_URL` — canonical public site URL.

Do not place production values in Markdown, source code, commits or frontend variables unless they are explicitly public.

## Tests and CI

```bash
cd frontend
npm run build
npm run lint

cd ../backend
npm run build
npm test -- --runInBand
```

The workflow in `.github/workflows/ci.yml` installs from lockfiles and runs frontend build/lint plus backend build/tests on pull requests and pushes to `main`.

## Deployment model

- Frontend: Vercel, root directory `frontend`, build `npm run build`, output `dist`.
- Backend: Render/Railway Web Service, root directory `backend`, build `npm ci && npm run build`, start `npm start`.
- Database: managed MySQL with private credentials and backups.
- Payments: Mercado Pago sandbox first, then production credentials and signed webhook URL.

Deploy the backend and database first, run migrations once, configure the frontend `VITE_API_URL`, then validate authentication, catalogue, cart, checkout, webhook, admin and mobile flows.

## Engineering decisions and trade-offs

- Separate packages permit independent frontend/backend deploys while keeping contracts reviewable together.
- Repository/service/controller layers keep HTTP concerns separate from business rules and persistence.
- Explicit migrations favour reproducibility over automatic schema mutation.
- Client-side lazy loading and image fallbacks favour perceived performance and resilience.
- Pickup is deterministic; delivery remains a WhatsApp quote because regional pricing/coverage is negotiated.

## Known limitations and roadmap

- Production dependency audit still needs a dedicated major-upgrade PR for the remaining React Router/Vite and runtime advisories.
- No production URL or live payment credentials are included in this portfolio repository.
- End-to-end tests against disposable MySQL and payment sandbox are a future improvement.
- Observability dashboards, backup drills and rollback runbooks should be added before production approval.

## Contribution workflow

Use `feat/*`, `fix/*`, `docs/*`, `test/*`, `chore/*` or `security/*` branches. Use Conventional Commits, run the local checks, and open a Pull Request to `main`. Direct pushes and force pushes to `main` are blocked by repository protection.

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [README.pt-BR.md](README.pt-BR.md).

## Author and licence

Built by Ana Paula as a portfolio project. See [LICENSE](LICENSE) for licensing terms.
