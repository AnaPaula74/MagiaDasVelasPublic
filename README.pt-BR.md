# Magia das Velas

Versão em português da documentação principal. A plataforma reúne menu institucional, catálogo, PDP, e-commerce e gestão administrativa.

## Galeria

As imagens são capturas reais da aplicação:

| Home desktop | Home mobile |
| --- | --- |
| ![Home desktop](docs/images/home-desktop.png) | ![Home mobile](docs/images/home-mobile.png) |

| Catálogo | PDP |
| --- | --- |
| ![Catálogo](docs/images/catalog-desktop.png) | ![Página de produto](docs/images/pdp-desktop.png) |

| Carrinho mobile | Gestão administrativa |
| --- | --- |
| ![Carrinho](docs/images/cart-mobile.png) | ![Produtos](docs/images/admin-products-mobile.png) |

### Operação administrativa

| Dashboard | Pedidos | Estoque | Relatórios/preços |
| --- | --- | --- | --- |
| ![Dashboard](docs/images/admin-dashboard-mobile.png) | ![Pedidos](docs/images/admin-orders-mobile.png) | ![Estoque](docs/images/admin-stock-mobile.png) | ![Precificação](docs/images/admin-pricing-mobile.png) |

### Produtos ilustrativos gerados por IA

Estas imagens foram geradas por IA apenas para apresentação visual do catálogo no portfólio. Não representam produtos, estoque ou preços reais.

| Vela âmbar | Cerâmica | Pilar |
| --- | --- | --- |
| ![Vela âmbar](docs/images/product-ai-amber.png) | ![Vela cerâmica](docs/images/product-ai-ceramic.png) | ![Vela pilar](docs/images/product-ai-pillar.png) |

## Funcionalidades

- menu institucional e navegação responsiva;
- catálogo, categorias, busca e página de produto;
- carrinho, checkout e pedidos;
- retirada na loja e entrega combinada por WhatsApp;
- autenticação, favoritos, avaliações e endereços;
- estoque, relatórios, financeiro e PDV administrativos;
- API TypeScript, MySQL, migrations e testes automatizados.

## Execução local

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

Nunca versionamos `.env` ou credenciais. Para arquitetura, deploy e comandos de validação, consulte o [README principal](README.md).
