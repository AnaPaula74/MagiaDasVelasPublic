import mysql from "../../backend/node_modules/mysql2/promise.js";
import argon from "../../backend/node_modules/argon2/argon2.cjs";
import assert from "node:assert/strict";
assert.equal(process.env.NODE_ENV, "development");
assert(process.env.DEMO_PASSWORD && process.env.DB_PASSWORD);
const db = await mysql.createConnection({
  host: "127.0.0.1",
  port: 33879,
  user: "root",
  password: process.env.DB_PASSWORD,
  database: "magia_tour",
});
const q = async (sql, ...args) => (await db.query(sql, args))[0];
try {
  if ((await q("select count(*) n from users"))[0].n) {
    assert.equal(
      (
        await q(
          "select count(*) n from users where email='tour.admin@example.com'",
        )
      )[0].n,
      1,
    );
    console.log("Existing demo preserved");
  } else {
    await db.beginTransaction();
    const hash = await argon.hash(process.env.DEMO_PASSWORD);
    for (const [
      i,
      name,
    ] of "Marina,Caio,Clara,Elisa,Lara,Luana,Rita,Olívia,João,Pedro,Rosa,Inês,Alice,Bia"
      .split(",")
      .entries()) {
      const role = ["admin", "cashier"][i] || "user";
      await q(
        "insert into users(id,name,email,password,role) values(?,?,?,?,?)",
        i + 1,
        name + " Jardim",
        "tour." + (i < 2 ? role : i) + "@example.com",
        hash,
        role,
      );
    }
    await q(
      "insert into addresses(user_id,street,number,neighborhood,city,state,zip) values(3,'Rua das Acácias','42','Centro','Araruama','RJ','28970000')",
    );
    await q(
      "insert into categories(id,name) values(1,'Velas Decorativas'),(2,'Velas Aromáticas'),(3,'Kits'),(4,'Sabonetes'),(5,'Banhos'),(6,'Óleos e essências')",
    );
    const products = [
      [
        "Vela Botânica Flor de Outono",
        "pillar",
        49.9,
        22,
        38,
        "Vela decorativa com acabamento artesanal e delicados detalhes botânicos em tons terrosos. Uma peça elegante para complementar ambientes acolhedores e momentos especiais.",
      ],
      [
        "Vela Aromática Jardim de Sálvia",
        "ceramic",
        59.9,
        32,
        24,
        "Vela aromática em recipiente de cerâmica verde com detalhes botânicos em relevo. Combina fragrância suave e acabamento sofisticado para momentos de tranquilidade.",
      ],
      [
        "Vela Aromática Âmbar e Baunilha",
        "amber",
        44.9,
        18.5,
        52,
        "Vela aromática em vidro âmbar com notas envolventes de baunilha. Ideal para criar uma atmosfera confortável e acolhedora.",
      ],
    ];
    for (const [i, [name, img, p, c, s, d]] of products.entries()) {
      await q(
        "insert into products(id,name,sku,price,physical_price,cost_price,stock,min_stock,image_url,category_id,description,active) values(?,?,?,?,?,?,?,?,?,?,?,1)",
        i + 1,
        name,
        "DEMO-VEL-00" + (i + 1),
        i === 1 ? 69.9 : p,
        p,
        c,
        s,
        8,
        "/products/product-ai-" + img + ".png",
        i ? 2 : 1,
        d,
      );
      await q(
        "insert into stock_movements(product_id,user_id,type,quantity_change,previous_stock,next_stock,reason,created_at) values(?,1,'entry',?,0,?,'Entrada do ateliê',now()-interval 30 day)",
        i + 1,
        s,
        s,
      );
    }
    for (let i = 0; i < 54; i++) {
      const pos = i % 5 < 2 && i < 50,
        id = (i % 3) + 1,
        [name, img, price, cost] = products[id - 1],
        total = !pos && id === 2 ? 69.9 : price;
      const date = new Date(Date.now() - ((53 - i) * 12.7 + 1) * 3600000);
      const status = pos
        ? "paid"
        : i >= 51
          ? "pending"
          : i >= 47
            ? "ready"
            : i % 4
              ? "delivered"
              : "paid";
      let session = null;
      if (pos)
        session = (
          await q(
            "insert into pos_cash_sessions(opened_by_user_id,closed_by_user_id,opening_amount,closing_amount,expected_amount,difference_amount,opened_at,closed_at) values(2,2,200,?,?,0,?,?)",
            200 + total,
            200 + total,
            new Date(+date - 3600000),
            new Date(+date + 3600000),
          )
        ).insertId;
      const order = (
        await q("insert into orders set ?", {
          user_id: pos ? null : 3 + (i % 12),
          source: pos ? "pos" : "online",
          customer_name: pos && i >= 45 ? "Encomenda" : null,
          total,
          subtotal: total,
          status,
          created_at: date,
          paid_at: status === "pending" ? null : date,
          fulfillment_type: "pickup",
          payment_method: pos ? "cash" : "pix",
          sold_by_user_id: pos ? 2 : null,
          pos_cash_session_id: session,
          payment_cash_amount: pos ? total : 0,
          cash_received: pos ? total : null,
          change_amount: 0,
        })
      ).insertId;
      await q("insert into order_items set ?", {
        order_id: order,
        product_id: id,
        quantity: 1,
        price: total,
        unit_cost: cost,
        product_name: name,
        product_image: "/products/product-ai-" + img + ".png",
        created_at: date,
      });
      if (!pos && status !== "pending")
        await q(
          "insert into payments(payment_id,order_id,method,amount,status,created_at) values(?,?,'pix',?,'approved',?)",
          "demo-" + order,
          order,
          total,
          date,
        );
      await q(
        "insert into stock_movements(product_id,user_id,type,quantity_change,previous_stock,next_stock,reason,reference_id,created_at) select id,1,?,-1,stock,stock-1,'Venda',?,? from products where id=?",
        pos ? "sale_pos" : "sale_online",
        order,
        date,
        id,
      );
      await q("update products set stock=stock-1 where id=?", id);
    }
    await q(
      "insert into pos_custom_orders(customer_name,order_date,expected_delivery_date,product_type,deposit_amount,product_amount,status,created_by_user_id) values('Clara Jardim',curdate(),curdate()+interval 7 day,'Velas para casamento',0,499,'pending',1)",
    );
    await q(
      "insert into finance_entries(type,category,description,amount,status,paid_at,due_date,created_by_user_id) values('expense','Embalagens','Caixas de presente',125,'paid',now(),curdate(),1),('income','Oficina','Oficina de velas',350,'paid',now(),curdate(),1),('payable','Ateliê','Energia',94,'pending',null,curdate()+interval 5 day,1)",
    );
    await q(
      "insert into cart_items(user_id,product_id,quantity) values(3,1,2),(3,2,1),(3,3,1)",
    );
    await db.commit();
  }
} finally {
  await db.end();
}
