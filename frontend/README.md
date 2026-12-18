# 🕯️ Magia das Velas — E-commerce Full Stack

Aplicação full stack de e-commerce para venda de velas, artigos espirituais e produtos artesanais.

O projeto conta com autenticação, catálogo de produtos, carrinho, checkout, pedidos, pagamentos, wishlist, avaliações, painel administrativo, PDV para loja física, estoque, financeiro, relatórios de lucro, dashboard, upload de imagens, Swagger e integração completa entre frontend e backend.

---

## 🚀 Tecnologias

### Backend

* Node.js
* Express
* TypeScript
* MySQL
* JWT
* Refresh Token
* Zod
* Multer
* Swagger
* Winston
* Mercado Pago
* Jest

### Frontend

* React
* TypeScript
* Vite
* React Router DOM
* Axios
* Tailwind CSS
* Context API

### Infraestrutura

* Docker
* Docker Compose
* MySQL

---

## ✅ Funcionalidades

### Usuário

* Cadastro
* Login
* Logout
* Refresh token automático
* Recuperação de senha
* Redefinição de senha
* Perfil do usuário
* Endereços
* Carrinho
* Checkout
* Histórico de pedidos
* Detalhes do pedido
* Wishlist
* Avaliações de produtos

### Produtos

* Listagem de produtos
* Detalhes do produto
* Busca
* Paginação
* Filtro por categoria
* Controle de estoque

### Carrinho

* Adicionar produto
* Atualizar quantidade
* Remover produto
* Limpar carrinho
* Validação visual de estoque
* Checkout com baixa de estoque

### Pagamentos

* Pagamento Pix
* Checkout Mercado Pago
* Consulta de status
* Cancelamento de pagamento
* Webhook Mercado Pago no backend

### Administração

* Dashboard administrativo
* Métricas de vendas
* Produtos mais vendidos
* Últimos pedidos
* Admin de produtos
* Admin de categorias
* Admin de pedidos
* Alteração de status do pedido
* Busca e filtros no painel admin
* Upload de imagem de produto
* Edição dos banners e textos da página principal
* Atalhos administrativos centralizados no dashboard

### PDV e loja física

* Abertura e fechamento de caixa
* Venda presencial com busca automática de produtos
* Pagamento por dinheiro, cartão ou Pix
* Cálculo de troco
* Desconto com autorização de admin
* Recibo de venda para impressão
* Histórico de vendas da loja física
* Cancelamento de venda com retorno ao estoque

### Estoque

* Produtos em alerta quando estoque é menor ou igual a 5
* Ajuste manual de estoque pelo admin
* Histórico de movimentações de estoque
* Baixa automática por venda online e loja física
* Reposição automática em cancelamento de venda física

### Relatórios e lucro

* Relatório de vendas online
* Relatório de vendas da loja física
* Página de relatório de lucro
* Lucro estimado total, online e loja física
* Ranking de produtos mais lucrativos
* Produtos com maior e menor saída
* Produtos parados há 30, 60 e 90 dias
* Indicadores diários e mensais

### Financeiro

* Resumo de entradas, saídas, saldo e lucro líquido estimado
* Cadastro de despesas
* Contas a pagar
* Contas a receber
* Alertas de vencimento por status/data

### Encomendas

* Encomendas da loja virtual
* Cadastro de encomendas da loja física
* Nome do cliente, data do pedido, previsão de entrega, tipo de produto, sinal e valor total

---

## 📁 Estrutura do projeto

```txt
magia-das-velas/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── dtos/
│   │   ├── entities/
│   │   ├── enums/
│   │   ├── errors/
│   │   ├── middlewares/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── server.ts
│   └── migrations/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── main.tsx
│
└── docker-compose.yml
```

---

## ⚙️ Como rodar o backend

Entre na pasta do backend:

```bash
cd backend
```

Instale as dependências:

```bash
npm install
```

Configure o arquivo `.env`:

```env
PORT=3000

DB_HOST=localhost
DB_PORT=3307
DB_USER=root
DB_PASSWORD=change_me
DB_NAME=magia_das_velas

JWT_SECRET=change_me
JWT_REFRESH_SECRET=change_me

SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_USER=
SMTP_PASS=

MERCADO_PAGO_ACCESS_TOKEN=change_me
MERCADO_PAGO_WEBHOOK_SECRET=change_me

FRONTEND_URL=http://localhost:5173
APP_URL=http://localhost:5173
```

Suba o banco com Docker:

```bash
docker compose up -d
```

Rode as migrations:

```bash
npm run db:migrate
```

Inicie o backend:

```bash
npm run dev
```

Backend disponível em:

```txt
http://localhost:3000
```

Swagger disponível em:

```txt
http://localhost:3000/api-docs
```

---

## ⚛️ Como rodar o frontend

Entre na pasta do frontend:

```bash
cd frontend
```

Instale as dependências:

```bash
npm install
```

Configure o `.env`:

```env
VITE_API_URL=http://localhost:3000/api/v1
```

Inicie o frontend:

```bash
npm run dev
```

Frontend disponível em:

```txt
http://localhost:5173
```

---

## 🔐 Rotas principais da API

### Auth

```txt
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
```

### Produtos

```txt
GET    /api/v1/products
GET    /api/v1/products/:id
POST   /api/v1/products
PUT    /api/v1/products/:id
DELETE /api/v1/products/:id
```

### Categorias

```txt
GET    /api/v1/categories
GET    /api/v1/categories/:id
POST   /api/v1/categories
PUT    /api/v1/categories/:id
DELETE /api/v1/categories/:id
```

### Carrinho

```txt
GET    /api/v1/cart
POST   /api/v1/cart
PUT    /api/v1/cart/:id
DELETE /api/v1/cart/:id
DELETE /api/v1/cart/clear
```

### Pedidos

```txt
POST  /api/v1/orders/checkout
GET   /api/v1/orders
GET   /api/v1/orders/:id
GET   /api/v1/orders/admin/all
GET   /api/v1/orders/admin/:id
PATCH /api/v1/orders/:id/status
```

### Pagamentos

```txt
POST  /api/v1/payments/pix
POST  /api/v1/payments/checkout
GET   /api/v1/payments/:id/status
PATCH /api/v1/payments/:id/cancel
POST  /api/v1/payments/webhook
```

### Wishlist

```txt
GET    /api/v1/wishlist
POST   /api/v1/wishlist
GET    /api/v1/wishlist/:productId/exists
DELETE /api/v1/wishlist/:productId
```

### Reviews

```txt
GET    /api/v1/reviews/:productId
POST   /api/v1/reviews
PUT    /api/v1/reviews/:id
DELETE /api/v1/reviews/:id
```

### Usuário

```txt
GET /api/v1/users/profile
PUT /api/v1/users/profile
```

### Endereços

```txt
GET    /api/v1/addresses
POST   /api/v1/addresses
PUT    /api/v1/addresses/:id
DELETE /api/v1/addresses/:id
```

### Dashboard

```txt
GET /api/v1/dashboard/stats
GET /api/v1/dashboard/top-products
GET /api/v1/dashboard/sales-report
GET /api/v1/dashboard/user-metrics
GET /api/v1/dashboard/executive
GET /api/v1/dashboard/product-performance
POST /api/v1/dashboard/pricing-simulator
```

### POS

```txt
GET   /api/v1/pos/products
GET   /api/v1/pos/cash-session/current
POST  /api/v1/pos/cash-session/open
PATCH /api/v1/pos/cash-session/close
POST  /api/v1/pos/sales
GET   /api/v1/pos/sales
GET   /api/v1/pos/sales/:id
PATCH /api/v1/pos/sales/:id/cancel
GET   /api/v1/pos/custom-orders
POST  /api/v1/pos/custom-orders
```

### Estoque

```txt
GET  /api/v1/stock/movements
POST /api/v1/stock/adjustments
```

### Financeiro

```txt
GET  /api/v1/finance/summary
GET  /api/v1/finance/entries
POST /api/v1/finance/entries
```

### Conteúdo da loja

```txt
GET /api/v1/store-content
PUT /api/v1/store-content
```

---

## 🧪 Testes

Para rodar os testes do backend:

```bash
cd backend
npm test
```

Para validar build do backend:

```bash
npm run build
```

Para validar build do frontend:

```bash
cd frontend
npm run build
```

Para validar lint do frontend:

```bash
cd frontend
npm run lint
```

---

## 🖼️ Screenshots

Adicione aqui prints das principais telas:

```txt
docs/screenshots/home.png
docs/screenshots/product-details.png
docs/screenshots/cart.png
docs/screenshots/orders.png
docs/screenshots/admin-dashboard.png
docs/screenshots/admin-pos.png
docs/screenshots/admin-profit-report.png
docs/screenshots/admin-stock.png
docs/screenshots/admin-finance.png
docs/screenshots/admin-products.png
```

Sugestão de seções:

### Home

Imagem da listagem com busca e filtro.

### Produto

Imagem da página de detalhes com avaliações e wishlist.

### Carrinho

Imagem do carrinho com resumo do pedido.

### Dashboard Admin

Imagem dos cards, últimos pedidos e produtos mais vendidos.

### PDV

Imagem da abertura de caixa, busca de produtos, pedido e recibo.

### Relatórios

Imagem dos relatórios de lucro, vendas, estoque e indicadores.

---

## 📌 Status do projeto

Projeto em fase avançada de desenvolvimento para portfólio full stack.

Principais fluxos já implementados:

* autenticação completa;
* e-commerce funcional;
* checkout;
* pagamentos;
* painel administrativo;
* PDV de loja física;
* controle financeiro;
* controle de estoque;
* relatórios de lucro;
* edição da página principal;
* dashboard;
* integração frontend/backend;
* documentação Swagger;
* validação de dados;
* arquitetura em camadas.

---

## 👩‍💻 Desenvolvedora

Ana Paula Mendonça Lima

* GitHub: AnaPaula74
* LinkedIn: Ana Paula Mendonça Lima
* E-mail: [anapaulamendoncalimadeveloper@gmail.com](mailto:anapaulamendoncalimadeveloper@gmail.com)
