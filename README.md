# Magia das Velas

> Full-stack digital platform for a handcrafted candle business: institutional menu, catalogue, product detail pages (PDP), e-commerce checkout and operational management.

[![CI](https://github.com/AnaPaula74/MagiaDasVelasPublic/actions/workflows/ci.yml/badge.svg)](https://github.com/AnaPaula74/MagiaDasVelasPublic/actions/workflows/ci.yml)

## Executive summary

Magia das Velas connects the customer journey and the store operation in one system. The public experience covers navigation, categories, product discovery, PDP, cart and pickup checkout. The protected operation area covers catalogue, categories, inventory, low-stock alerts, orders, reports, finance, store content and point of sale (POS).

This repository is a public portfolio presentation. It contains source code and fictitious examples only; production credentials, customer data, logs and uploaded files are intentionally excluded.

## Product Tour

A customer can reserve candles for pickup while a cashier sells from the same inventory. The dashboard combines both channels and separates revenue from estimated profit. Jump to the [live sale walkthrough](#4-point-of-sale-pos), [dashboard](#6-administrative-dashboard) or [financial reports](#8-financial-management).

> All screenshots come from the running application with fictional customers and transactions. No real payments were made. [Reproduce the tour locally](docs/demo/README.md).

### 1. Storefront Experience

The storefront keeps the original burgundy brand bar and groups the catalogue into five dropdowns: candles, incense, herbs, incense burners and tarot decks. Each menu uses live catalogue categories, with matching products shown when no subcategories are configured. The mobile drawer keeps the full category list accessible on smaller screens.

<a href="docs/images/storefront/home.png"><img src="docs/images/storefront/home.png" width="77%" alt="Desktop storefront with grouped category navigation and product catalogue"></a>
<a href="docs/images/storefront/mobile.png"><img src="docs/images/storefront/mobile.png" width="21%" alt="Mobile home page and search bar"></a>

[Category filter dropdown](docs/images/storefront/category-filter.png) · [Navigation dropdown](docs/images/storefront/category-menu.png) · [All products](docs/images/storefront/all-products.png) · [Mobile category drawer](docs/images/storefront/menu.png) · [Store footer](docs/images/storefront/footer.png)

<details>
<summary>Explore storefront experience</summary>

- [Tablet homepage](docs/images/storefront/tablet.png)
- [All products and remaining categories dropdown](docs/images/storefront/all-products.png)
- [Full catalogue](docs/images/storefront/catalog.png)
- [Mobile catalogue](docs/images/storefront/mobile-catalog.png)
- [Sign in](docs/images/storefront/login.png)
- [Create an account](docs/images/storefront/register.png)

</details>

### 2. Product Discovery

Shoppers can browse categories, search by name and check availability before adding a candle to the cart.

<a href="docs/images/storefront/pdp.png"><img src="docs/images/storefront/pdp.png" width="100%" alt="Botanical candle with description, online price and available stock"></a>

<details>
<summary>Explore product discovery</summary>

- [Mobile category menu](docs/images/storefront/menu.png)
- [Aromatic candles filter](docs/images/storefront/category.png)
- [Search suggestions](docs/images/storefront/search.png)
- [Search results](docs/images/storefront/results.png)
- [Item added to the cart](docs/images/storefront/added-pdp.png)
- [Mobile purchase controls](docs/images/storefront/mobile-pdp.png)

</details>

### 3. Shopping Cart & Checkout

Four candles total **R$ 214,60** online. Pickup creates a pending order. Customers can also request a delivery quote before ordering.

<a href="docs/images/storefront/checkout.png"><img src="docs/images/storefront/checkout.png" width="100%" alt="Three products and four units ready for pickup checkout"></a>

<details>
<summary>Explore shopping cart & checkout</summary>

- [Cart before fulfilment selection](docs/images/storefront/cart.png)
- [Mobile cart and pickup](docs/images/storefront/mobile-cart.png)
- [Delivery quote option](docs/images/storefront/delivery.png)
- [Pix and Mercado Pago payment options](docs/images/storefront/payment.png)
- [Pending order and line items](docs/images/storefront/confirmation.png)
- [Customer profile](docs/images/storefront/profile.png)
- [Saved address](docs/images/storefront/addresses.png)
- [Customer order history](docs/images/storefront/orders.png)

</details>

### 4. Point of Sale (POS)

The same basket costs **R$ 204,60** in store. Jardim de Sálvia sells for R$ 59,90 at the counter and R$ 69,90 online. The cashier receives **R$ 250,00** and returns **R$ 45,40**.

<a href="docs/images/pos/sale.png"><img src="docs/images/pos/sale.png" width="100%" alt="Register with four candles, channel prices, cash received and calculated change"></a>

<details>
<summary>Explore point of sale (pos)</summary>

- [Product lookup](docs/images/pos/search.png)
- [First item](docs/images/pos/first-item.png)
- [Basket before quantity change](docs/images/pos/basket.png)
- [Discount with a reason, preview only](docs/images/pos/discount.png)
- [Pix selection](docs/images/pos/pix.png)
- [Card selection](docs/images/pos/card.png)
- [Cash and change](docs/images/pos/change.png)
- [Completed sale and receipt](docs/images/pos/receipt.png)
- [In-store sales history](docs/images/pos/history.png)

</details>

### 5. Cash Register Management

The shift opened with R$ 200,00. The sale increased the expected balance to **R$ 404,60**, matching the recorded closing balance.

<a href="docs/images/pos/closing.png"><img src="docs/images/pos/closing.png" width="100%" alt="Register totals and end-of-shift closing form"></a>

<details>
<summary>Explore cash register management</summary>

- [Closed register](docs/images/pos/closed.png)
- [Opening float](docs/images/pos/opening.png)
- [Active shift](docs/images/pos/open.png)

</details>

### 6. Administrative Dashboard

Role-based access gives managers a view of both sales channels, recent orders, stock alerts and estimated profit.

<a href="docs/images/admin/dashboard.png"><img src="docs/images/admin/dashboard.png" width="100%" alt="Management shortcuts, combined sales metrics and recent orders"></a>

<details>
<summary>Explore administrative dashboard</summary>

- [Order management](docs/images/admin/orders.png)
- [Pending orders filter](docs/images/admin/pending.png)
- [Order contents and status controls](docs/images/admin/order-details.png)
- [Custom orders](docs/images/admin/custom.png)
- [Product creation and catalogue](docs/images/admin/products.png)
- [Product image, costs and channel prices](docs/images/admin/edit.png)
- [Category management](docs/images/admin/categories.png)
- [Homepage banners and content](docs/images/admin/content.png)

</details>

### 7. Inventory Management

The cashier sold one Jardim de Sálvia and the pickup order reserved another. Stock fell from six units to four, below the eight-unit threshold. The movement history shows each change.

<a href="docs/images/inventory/stock.png"><img src="docs/images/inventory/stock.png" width="100%" alt="Low-stock warning and recent inventory movements"></a>

<details>
<summary>Explore inventory management</summary>

- [Stock adjustment with a reason, preview only](docs/images/inventory/adjustment.png)
- [Mobile movement history](docs/images/inventory/stock-mobile.png)

</details>

### 8. Financial Management

Completed sales contributed **R$ 948,40** in estimated online profit and **R$ 659,10** in store. The report uses item costs. Operating expenses appear separately in the finance module.

<a href="docs/images/finance/profit.png"><img src="docs/images/finance/profit.png" width="100%" alt="Estimated profit by channel and product"></a>

<details>
<summary>Explore financial management</summary>

- [Revenue, expenses and upcoming bills](docs/images/finance/overview.png)
- [Sales reports and operational indicators](docs/images/finance/sales.png)
- [Pricing simulation by channel](docs/images/finance/pricing.png)
- [Mobile financial overview](docs/images/finance/overview-mobile.png)
- [Mobile reports](docs/images/finance/sales-mobile.png)
- [Mobile pricing inputs](docs/images/finance/pricing-mobile.png)

</details>

### 9. Responsive Experience

Managers can check performance, inspect an order and review profitability on a phone.

<a href="docs/images/admin/dashboard-mobile.png"><img src="docs/images/admin/dashboard-mobile.png" width="32%" alt="Mobile management dashboard"></a>
<a href="docs/images/admin/order-details-mobile.png"><img src="docs/images/admin/order-details-mobile.png" width="32%" alt="Mobile order and fulfilment status"></a>
<a href="docs/images/finance/profit-mobile.png"><img src="docs/images/finance/profit-mobile.png" width="32%" alt="Mobile profit breakdown"></a>

<details>
<summary>Explore responsive experience</summary>

- [Product form](docs/images/admin/products-mobile.png)
- [Categories](docs/images/admin/categories-mobile.png)
- [Store content](docs/images/admin/content-mobile.png)
- [Orders](docs/images/admin/orders-mobile.png)
- [Custom orders](docs/images/admin/custom-mobile.png)
- [Physical sales](docs/images/pos/history-mobile.png)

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
