import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import sharp from "sharp";
import mysql from "../../backend/node_modules/mysql2/promise.js";

assert.equal(process.env.NODE_ENV, "development");
assert(process.env.DB_PASSWORD);
const db = await mysql.createConnection({
  host: "127.0.0.1",
  port: 33879,
  user: "root",
  database: "magia_tour",
  password: process.env.DB_PASSWORD,
});
const rows = async (sql) => (await db.query(sql))[0];
const before = process.argv[2] === "before";
try {
  assert.equal(
    (
      await rows(
        "select count(*) n from users where email='tour.admin@example.com'",
      )
    )[0].n,
    1,
  );
  const counts = await rows(
    "select source,count(*) n from orders group by source order by source",
  );
  assert.deepEqual(
    counts.map((r) => r.n),
    before ? [34, 20] : [35, 21],
  );
  const stock = await rows(
    "select stock,(select sum(quantity_change) from stock_movements where product_id=p.id) balance from products p order by id",
  );
  assert.deepEqual(
    stock.map((r) => r.stock),
    before ? [20, 6, 34] : [16, 4, 32],
  );
  assert(stock.every((r) => r.stock === Number(r.balance)));
  assert.equal(
    (
      await rows(
        "select count(*) n from orders o where total <> (select sum(price*quantity) from order_items where order_id=o.id)",
      )
    )[0].n,
    0,
  );
  if (!before) {
    const [sale] = await rows(
      "select total,cash_received,change_amount,opening_amount,closing_amount,expected_amount,difference_amount from orders o join pos_cash_sessions s on s.id=o.pos_cash_session_id where o.id=55 and s.closed_at is not null",
    );
    assert.deepEqual(
      Object.values(sale).map(Number),
      [204.6, 250, 45.4, 200, 404.6, 404.6, 0],
    );
    const [profit] = await rows(
      "select sum((price-unit_cost)*quantity) amount from order_items i join orders o on o.id=i.order_id where status not in ('pending','cancelled')",
    );
    assert.equal(Number(profit.amount), 1607.5);
  }
} finally {
  await db.end();
}
if (!before) {
  const readme = await readFile("README.md", "utf8");
  const files = new Set(
    [...readme.matchAll(/docs\/images\/[\w/-]+\.png/g)].map((m) => m[0]),
  );
  for (const dir of ["admin", "pos", "storefront", "finance", "inventory"]) {
    for (const name of await readdir("docs/images/" + dir)) {
      const file = "docs/images/" + dir + "/" + name;
      assert(files.has(file), file);
    }
  }
  for (const file of files) await sharp(file).stats();
  console.log(files.size, "screenshots decoded and linked");
}
