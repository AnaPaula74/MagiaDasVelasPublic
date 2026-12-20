# Local portfolio capture

Use a clean copy of this public repository, Node 24, npm, Docker, Bash, curl and OpenSSL on Linux x64. Run from the repository root with ports 33879–33881 free. Do not load any external credentials or application environment files. Use an isolated machine or container network. The API uses its usual listening interface.

## Create a disposable database

```bash
npm ci --prefix backend
npm ci --prefix frontend
npm ci --prefix docs/demo
npm run build --prefix backend

export NODE_ENV=development TZ=UTC
export DB_HOST=127.0.0.1 DB_PORT=33879 DB_USER=root DB_NAME=magia_tour
export DB_PASSWORD="$(openssl rand -hex 24)"
export DEMO_PASSWORD="Tour!9$(openssl rand -hex 12)"
export MYSQL_ROOT_PASSWORD="$DB_PASSWORD"
docker run --rm -d --name magia-tour-demo -p 127.0.0.1:33879:3306 \
  -e MYSQL_DATABASE=magia_tour -e MYSQL_ROOT_PASSWORD mysql:8.4
until docker exec magia-tour-demo mysqladmin ping -h 127.0.0.1 --silent; do sleep 2; done
npm run db:migrate --prefix backend
npm run db:seed:demo --prefix docs/demo
npm run screenshots --prefix docs/demo
```

The seed requires development mode and connects only to the named loopback database. It writes fictional history in one transaction and preserves an existing demo. Start with an empty migrated schema and skip the standard seed. The supplied AI illustrations already ship under `frontend/public/products/`. Each product points to its corresponding local asset. The catalogue has separate online and counter prices. Weight, promotion periods and a featured flag are not part of this fixture.

The capture command starts Vite and a fresh API process for each browser journey to stay within local request limits. Chromium uses pt-BR and America/Sao_Paulo. The database and API share UTC. Screenshots use 1440 × 900, 1600 × 1000, 768 × 1024 and 390 × 844 viewports. Long forms use full-page captures. Product screenshots focus on the purchase section because the review summary can display NaN.

## Verify or repeat

The seed contains 34 online orders and 20 counter sales. Playwright records a cash sale, closes the register, submits a pending pickup order and adds another item to the customer's cart. It previews payment methods without contacting a payment provider. It also previews a discount and an inventory adjustment without saving them. The check compares order totals, register amounts, stock movements and estimated profit, then decodes every linked screenshot.

Run `node docs/demo/check.mjs after` with the same environment to verify the result. A second full capture requires a fresh disposable database because checkout changes stock and consumes the cart. The guard rejects a previously completed run. Keep the generated credentials in the current shell only. When the disposable data is no longer needed, stopping the container created above removes its temporary database.

The scripts are independent of the production install and CI. The portfolio uses the public branch's actual category navigation. The POS renders text product cards. Pix and card images show method selection only.
