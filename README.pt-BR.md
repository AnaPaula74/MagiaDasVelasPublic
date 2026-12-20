# Magia das Velas

Plataforma full-stack para uma marca de velas artesanais, reunindo menu institucional, catálogo, PDP, e-commerce e operação administrativa.

## Visão de produto

O cliente navega por categorias, pesquisa produtos, consulta a PDP, gerencia carrinho, confirma retirada na loja e acompanha pedidos. A operação conta com autenticação, catálogo, estoque, alertas de baixo estoque, pedidos, relatórios, financeiro, conteúdo da loja e PDV.

## Galeria

As imagens são capturas reais da interface e estão em [`docs/images`](docs/images/):

| Home | Catálogo | PDP |
| --- | --- | --- |
| ![Home](docs/images/home-desktop.png) | ![Catálogo](docs/images/catalog-desktop.png) | ![PDP](docs/images/pdp-desktop.png) |

| Dashboard | Pedidos | Estoque |
| --- | --- | --- |
| ![Dashboard](docs/images/admin-dashboard-mobile.png) | ![Pedidos](docs/images/admin-orders-mobile.png) | ![Estoque](docs/images/admin-stock-mobile.png) |

As imagens de produtos `product-ai-*` são ilustrativas, geradas por IA para apresentação do portfólio; não representam estoque, preço ou produto real.

## Arquitetura

```text
frontend/       React, TypeScript, Vite, Tailwind e React Router
backend/        Express, TypeScript, MySQL, Jest e Swagger
docs/images/    Capturas reais e assets ilustrativos identificados
.github/        CI de build, lint e testes
```

O frontend conversa com a API versionada em `/api/v1`. O backend usa camadas de controllers, services, repositories, validators e migrations SQL.

## Segurança

- Helmet, CORS com allow-list e rate limiting;
- JWT com refresh-token rotation e hashes no banco;
- autorização por papel para admin e cashier;
- validação de entrada com Zod;
- preço, estoque e total recalculados no servidor;
- transações, locks e idempotência no checkout;
- validação de assinatura dos webhooks;
- queries parametrizadas e validação de upload;
- eventos de auditoria para autenticação, acesso e pagamentos;
- `.env`, logs, uploads e dependências fora do Git.

## Como executar

Requisitos: Node.js 20+, npm e MySQL 8+.

```bash
cd backend
cp .env.example .env
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Em outro terminal:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

## Validação e deploy

```bash
cd frontend && npm run build && npm run lint
cd ../backend && npm run build && npm test -- --runInBand
```

O frontend pode ser hospedado na Vercel e o backend em Render/Railway com MySQL gerenciado. Configure URLs, CORS, segredos JWT e credenciais de pagamento no painel do provedor, nunca no repositório.

Para detalhes de API, migrations, variáveis, decisões técnicas, limitações e fluxo de contribuição, consulte o [README principal em inglês](README.md), [CONTRIBUTING.md](CONTRIBUTING.md) e [SECURITY.md](SECURITY.md).
