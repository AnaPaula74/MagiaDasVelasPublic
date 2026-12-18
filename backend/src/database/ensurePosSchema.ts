import { connection } from "../config/database.js";
import { logger } from "../utils/logger.js";

async function tableExists(tableName: string) {
  const [rows] = await connection.query(
    `SELECT 1
     FROM information_schema.tables
     WHERE table_schema = DATABASE()
       AND table_name = ?
     LIMIT 1`,
    [tableName]
  );

  return Array.isArray(rows) && rows.length > 0;
}

async function columnExists(tableName: string, columnName: string) {
  const [rows] = await connection.query(
    `SELECT 1
     FROM information_schema.columns
     WHERE table_schema = DATABASE()
       AND table_name = ?
       AND column_name = ?
     LIMIT 1`,
    [tableName, columnName]
  );

  return Array.isArray(rows) && rows.length > 0;
}

async function indexExists(tableName: string, indexName: string) {
  const [rows] = await connection.query(
    `SELECT 1
     FROM information_schema.statistics
     WHERE table_schema = DATABASE()
       AND table_name = ?
       AND index_name = ?
     LIMIT 1`,
    [tableName, indexName]
  );

  return Array.isArray(rows) && rows.length > 0;
}

async function constraintExists(constraintName: string) {
  const [rows] = await connection.query(
    `SELECT 1
     FROM information_schema.table_constraints
     WHERE constraint_schema = DATABASE()
       AND constraint_name = ?
     LIMIT 1`,
    [constraintName]
  );

  return Array.isArray(rows) && rows.length > 0;
}

async function addColumnIfMissing(
  tableName: string,
  columnName: string,
  definition: string
) {
  if (await columnExists(tableName, columnName)) {
    return;
  }

  await connection.query(`ALTER TABLE ${tableName} ADD COLUMN ${definition}`);
}

async function createIndexIfMissing(
  tableName: string,
  indexName: string,
  definition: string
) {
  if (await indexExists(tableName, indexName)) {
    return;
  }

  await connection.query(`CREATE INDEX ${indexName} ON ${tableName} ${definition}`);
}

async function addConstraintIfMissing(
  tableName: string,
  constraintName: string,
  definition: string
) {
  if (await constraintExists(constraintName)) {
    return;
  }

  await connection.query(
    `ALTER TABLE ${tableName} ADD CONSTRAINT ${constraintName} ${definition}`
  );
}

export async function ensurePosSchema() {
  logger.info("Verificando estrutura do PDV no banco");

  await connection.query(
    "ALTER TABLE users MODIFY COLUMN role ENUM('user', 'admin', 'cashier') NOT NULL DEFAULT 'user'"
  );

  await addColumnIfMissing("products", "physical_price", "physical_price DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER price");
  await addColumnIfMissing("products", "cost_price", "cost_price DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER physical_price");
  await addColumnIfMissing("products", "min_stock", "min_stock INT NOT NULL DEFAULT 5 AFTER stock");
  await connection.query(
    "UPDATE products SET physical_price = price WHERE physical_price = 0 OR physical_price IS NULL"
  );
  await addColumnIfMissing("products", "sku", "sku VARCHAR(80) NULL AFTER name");
  await addColumnIfMissing("products", "barcode", "barcode VARCHAR(80) NULL AFTER sku");
  await createIndexIfMissing("products", "idx_products_physical_price", "(physical_price)");
  await createIndexIfMissing("products", "idx_products_cost_price", "(cost_price)");
  await createIndexIfMissing("products", "idx_products_min_stock", "(min_stock)");
  await createIndexIfMissing("products", "idx_products_sku", "(sku)");
  await createIndexIfMissing("products", "idx_products_barcode", "(barcode)");

  await addColumnIfMissing("orders", "source", "source ENUM('online', 'pos') NOT NULL DEFAULT 'online' AFTER status");
  await addColumnIfMissing("orders", "payment_method", "payment_method ENUM('cash', 'card', 'pix', 'mercadopago', 'mixed') NULL AFTER source");
  await connection.query(
    "ALTER TABLE orders MODIFY COLUMN payment_method ENUM('cash', 'card', 'pix', 'mercadopago', 'mixed') NULL"
  );
  await addColumnIfMissing("orders", "sold_by_user_id", "sold_by_user_id INT NULL AFTER payment_method");
  await addColumnIfMissing("orders", "customer_name", "customer_name VARCHAR(160) NULL AFTER sold_by_user_id");
  await addColumnIfMissing("orders", "customer_phone", "customer_phone VARCHAR(30) NULL AFTER customer_name");
  await addColumnIfMissing("orders", "paid_at", "paid_at TIMESTAMP NULL AFTER customer_phone");
  await addColumnIfMissing("orders", "cancelled_at", "cancelled_at TIMESTAMP NULL AFTER paid_at");

  await connection.query(`CREATE TABLE IF NOT EXISTS pos_cash_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    opened_by_user_id INT NOT NULL,
    closed_by_user_id INT NULL,
    opening_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    closing_amount DECIMAL(10,2) NULL,
    expected_amount DECIMAL(10,2) NULL,
    difference_amount DECIMAL(10,2) NULL,
    notes TEXT NULL,
    opened_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS pos_cash_movements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_id INT NOT NULL,
    user_id INT NOT NULL,
    type ENUM('supply', 'withdrawal') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    reason VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await addColumnIfMissing("orders", "pos_cash_session_id", "pos_cash_session_id INT NULL AFTER sold_by_user_id");
  await addColumnIfMissing("orders", "subtotal", "subtotal DECIMAL(10,2) NULL AFTER total");
  await addColumnIfMissing("orders", "discount_amount", "discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER subtotal");
  await addColumnIfMissing("orders", "discount_reason", "discount_reason VARCHAR(255) NULL AFTER discount_amount");
  await addColumnIfMissing("orders", "discount_authorized_by_user_id", "discount_authorized_by_user_id INT NULL AFTER discount_reason");
  await addColumnIfMissing("orders", "cash_received", "cash_received DECIMAL(10,2) NULL AFTER paid_at");
  await addColumnIfMissing("orders", "change_amount", "change_amount DECIMAL(10,2) NULL AFTER cash_received");
  await addColumnIfMissing("orders", "payment_cash_amount", "payment_cash_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER change_amount");
  await addColumnIfMissing("orders", "payment_card_amount", "payment_card_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER payment_cash_amount");
  await addColumnIfMissing("orders", "payment_pix_amount", "payment_pix_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER payment_card_amount");
  await connection.query(`
    UPDATE orders
    SET payment_cash_amount = CASE WHEN payment_method = 'cash' THEN total ELSE payment_cash_amount END,
        payment_card_amount = CASE WHEN payment_method = 'card' THEN total ELSE payment_card_amount END,
        payment_pix_amount = CASE WHEN payment_method = 'pix' THEN total ELSE payment_pix_amount END
    WHERE source = 'pos'
      AND payment_method IN ('cash', 'card', 'pix')
      AND payment_cash_amount = 0
      AND payment_card_amount = 0
      AND payment_pix_amount = 0
  `);

  await addConstraintIfMissing("orders", "fk_orders_sold_by_user", "FOREIGN KEY (sold_by_user_id) REFERENCES users(id) ON DELETE SET NULL");
  await addConstraintIfMissing("pos_cash_sessions", "fk_pos_cash_sessions_opened_by", "FOREIGN KEY (opened_by_user_id) REFERENCES users(id) ON DELETE RESTRICT");
  await addConstraintIfMissing("pos_cash_sessions", "fk_pos_cash_sessions_closed_by", "FOREIGN KEY (closed_by_user_id) REFERENCES users(id) ON DELETE SET NULL");
  await addConstraintIfMissing("pos_cash_movements", "fk_pos_cash_movements_session", "FOREIGN KEY (session_id) REFERENCES pos_cash_sessions(id) ON DELETE CASCADE");
  await addConstraintIfMissing("pos_cash_movements", "fk_pos_cash_movements_user", "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT");
  await addConstraintIfMissing("orders", "fk_orders_pos_cash_session", "FOREIGN KEY (pos_cash_session_id) REFERENCES pos_cash_sessions(id) ON DELETE SET NULL");
  await addConstraintIfMissing("orders", "fk_orders_discount_authorized_by", "FOREIGN KEY (discount_authorized_by_user_id) REFERENCES users(id) ON DELETE SET NULL");

  await createIndexIfMissing("orders", "idx_orders_source", "(source)");
  await createIndexIfMissing("orders", "idx_orders_payment_method", "(payment_method)");
  await createIndexIfMissing("orders", "idx_orders_sold_by_user_id", "(sold_by_user_id)");
  await createIndexIfMissing("orders", "idx_orders_pos_cash_session_id", "(pos_cash_session_id)");
  await createIndexIfMissing("pos_cash_sessions", "idx_pos_cash_sessions_opened_by", "(opened_by_user_id)");
  await createIndexIfMissing("pos_cash_sessions", "idx_pos_cash_sessions_closed_at", "(closed_at)");
  await createIndexIfMissing("pos_cash_movements", "idx_pos_cash_movements_session", "(session_id)");
  await createIndexIfMissing("pos_cash_movements", "idx_pos_cash_movements_type", "(type)");

  await connection.query(`CREATE TABLE IF NOT EXISTS stock_movements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    user_id INT NULL,
    type ENUM('entry', 'sale_online', 'sale_pos', 'sale_cancelled', 'adjustment', 'loss', 'inventory') NOT NULL,
    quantity_change INT NOT NULL,
    previous_stock INT NOT NULL,
    next_stock INT NOT NULL,
    reason VARCHAR(255) NULL,
    reference_type VARCHAR(40) NULL,
    reference_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await addConstraintIfMissing("stock_movements", "fk_stock_movements_product", "FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE");
  await addConstraintIfMissing("stock_movements", "fk_stock_movements_user", "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL");
  await createIndexIfMissing("stock_movements", "idx_stock_movements_product", "(product_id)");
  await createIndexIfMissing("stock_movements", "idx_stock_movements_type", "(type)");
  await createIndexIfMissing("stock_movements", "idx_stock_movements_created_at", "(created_at)");

  await connection.query(`CREATE TABLE IF NOT EXISTS finance_entries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('income', 'expense', 'payable', 'receivable') NOT NULL,
    category VARCHAR(120) NOT NULL,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    due_date DATE NULL,
    paid_at TIMESTAMP NULL,
    status ENUM('pending', 'paid', 'cancelled') NOT NULL DEFAULT 'pending',
    created_by_user_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);

  await addConstraintIfMissing("finance_entries", "fk_finance_entries_created_by", "FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL");
  await createIndexIfMissing("finance_entries", "idx_finance_entries_type", "(type)");
  await createIndexIfMissing("finance_entries", "idx_finance_entries_status", "(status)");
  await createIndexIfMissing("finance_entries", "idx_finance_entries_due_date", "(due_date)");

  await connection.query(`CREATE TABLE IF NOT EXISTS pos_custom_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(160) NOT NULL,
    order_date DATE NOT NULL,
    expected_delivery_date DATE NOT NULL,
    product_type VARCHAR(180) NOT NULL,
    deposit_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    product_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    status ENUM('pending', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
    created_by_user_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);

  await addConstraintIfMissing("pos_custom_orders", "fk_pos_custom_orders_created_by", "FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL");
  await createIndexIfMissing("pos_custom_orders", "idx_pos_custom_orders_status", "(status)");
  await createIndexIfMissing("pos_custom_orders", "idx_pos_custom_orders_expected_delivery", "(expected_delivery_date)");

  await connection.query(`CREATE TABLE IF NOT EXISTS store_content (
    id INT PRIMARY KEY DEFAULT 1,
    hero_slides JSON NOT NULL,
    home_section_eyebrow VARCHAR(120) NOT NULL DEFAULT 'Seleção lunar',
    home_section_title VARCHAR(180) NOT NULL DEFAULT 'Ofertas em destaque',
    home_section_description TEXT NOT NULL,
    updated_by_user_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);

  await addConstraintIfMissing("store_content", "fk_store_content_updated_by", "FOREIGN KEY (updated_by_user_id) REFERENCES users(id) ON DELETE SET NULL");

  await connection.query(`INSERT INTO store_content (
    id,
    hero_slides,
    home_section_eyebrow,
    home_section_title,
    home_section_description
  )
  VALUES (
    1,
    JSON_ARRAY(
      JSON_OBJECT(
        'eyebrow', 'Feito à mão com intenção',
        'title', 'Velas, banhos e kits para iluminar seus rituais',
        'cta', 'Conhecer a seleção',
        'imageUrl', '/banner-luxo-lunar-temporario.png',
        'imageAlt', 'Banner com velas artesanais e elementos lunares',
        'fullImage', true,
        'hideText', false
      )
    ),
    'Seleção lunar',
    'Ofertas em destaque',
    'Velas, kits e cuidados artesanais escolhidos para momentos especiais.'
  )
  ON DUPLICATE KEY UPDATE id = id`);

  logger.info("Estrutura do PDV verificada com sucesso");
}
