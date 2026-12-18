# Magia das Velas

> Plataforma digital full-stack para uma marca de velas artesanais: menu institucional, catálogo, páginas de produto (PDP), e-commerce e gestão da operação.

[![CI](https://github.com/AnaPaula74/MagiaDasVelasPublic/actions/workflows/ci.yml/badge.svg)](https://github.com/AnaPaula74/MagiaDasVelasPublic/actions/workflows/ci.yml)

## Experiência visual

As imagens abaixo são capturas reais do sistema durante a validação. Elas mostram a experiência desktop e mobile, sem mockups ou imagens genéricas.

### Home e menu

| Desktop | Mobile |
| --- | --- |
| ![Home desktop](docs/images/home-desktop.png) | ![Home mobile](docs/images/home-mobile.png) |

### Catálogo e e-commerce

| Catálogo desktop | Catálogo mobile |
| --- | --- |
| ![Catálogo desktop](docs/images/catalog-desktop.png) | ![Catálogo mobile](docs/images/catalog-mobile.png) |

### Página de produto (PDP)

![Página de detalhe do produto](docs/images/pdp-desktop.png)

### Carrinho e conversão

| Carrinho desktop | Carrinho mobile |
| --- | --- |
| ![Carrinho desktop](docs/images/cart-desktop.png) | ![Carrinho mobile](docs/images/cart-mobile.png) |

### Gestão administrativa

| Dashboard | Produtos | Categorias |
| --- | --- | --- |
| ![Dashboard administrativo](docs/images/admin-dashboard-mobile.png) | ![Gestão de produtos](docs/images/admin-products-mobile.png) | ![Gestão de categorias](docs/images/admin-categories-mobile.png) |

| Pedidos | Estoque baixo | Precificação |
| --- | --- | --- |
| ![Pedidos administrativos](docs/images/admin-orders-mobile.png) | ![Alertas de estoque](docs/images/admin-stock-mobile.png) | ![Simulador de preços](docs/images/admin-pricing-mobile.png) |

### Produtos ilustrativos para o portfólio

As imagens abaixo foram geradas por IA para apresentar a interface do catálogo quando não há fotos comerciais autorizadas disponíveis. Elas são ilustrativas e não representam estoque, preço ou produto real.

| Vela âmbar | Cerâmica botânica | Pilar artesanal |
| --- | --- | --- |
| ![Vela âmbar ilustrativa](docs/images/product-ai-amber.png) | ![Vela cerâmica ilustrativa](docs/images/product-ai-ceramic.png) | ![Vela pilar ilustrativa](docs/images/product-ai-pillar.png) |

## O que o projeto resolve

A plataforma conecta descoberta de produtos, compra e operação interna em uma única solução. O cliente navega pelas categorias, consulta detalhes, monta o carrinho e confirma pedidos para retirada; a equipe administra catálogo, estoque, pedidos, financeiro e PDV.

## Funcionalidades

- menu institucional e navegação responsiva;
- catálogo com categorias, busca e PDP;
- carrinho, checkout e acompanhamento de pedidos;
- retirada na loja e cotação de entrega via WhatsApp;
- autenticação, endereços, favoritos e avaliações;
- painel administrativo, estoque, relatórios, financeiro e PDV;
- integração preparada para Mercado Pago;
- API Node.js/TypeScript com migrations MySQL e testes automatizados.

## Arquitetura

```mermaid
flowchart LR
  Browser[React + Vite] -->|HTTPS JSON| API[Express + TypeScript]
  API --> DB[(MySQL)]
  API --> MP[Mercado Pago]
  Browser --> WA[WhatsApp]
```

```text
frontend/       React, TypeScript, Vite, Tailwind e React Router
backend/        Express, TypeScript, MySQL, Jest e Swagger
docs/images/    Capturas reais da interface
.github/        CI para build, lint e testes
```

## Como executar

Requisitos: Node.js 20+, npm e MySQL 8+.

```bash
git clone https://github.com/AnaPaula74/MagiaDasVelasPublic.git
cd MagiaDasVelasPublic/backend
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

## Validação

```bash
cd frontend && npm run build && npm run lint
cd ../backend && npm run build && npm test -- --runInBand
```

O GitHub Actions executa esses checks em Pull Requests e na `main`.

## Deploy

O frontend está preparado para Vercel em `frontend/`. O backend deve rodar como serviço Node persistente em Render ou Railway, conectado a MySQL gerenciado. Configure `VITE_API_URL`, URLs públicas, CORS, segredos JWT e Mercado Pago no painel do provedor. Nunca publique `.env`, logs, uploads ou credenciais.

## Engenharia em destaque

- totais, estoque e transições de pedido são validados no backend;
- checkout utiliza idempotência para suportar retries;
- migrations tornam a evolução do banco reproduzível;
- rotas protegidas aplicam autenticação e autorização por papel;
- lazy loading, fallback de imagens e layout responsivo melhoram a experiência em dispositivos menores.

Consulte [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) e [README.pt-BR.md](README.pt-BR.md).
