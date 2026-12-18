SET @sql = IF(EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'products' AND column_name = 'cost_price'
), 'SELECT 1', 'ALTER TABLE products ADD COLUMN cost_price DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER physical_price');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'products' AND column_name = 'min_stock'
), 'SELECT 1', 'ALTER TABLE products ADD COLUMN min_stock INT NOT NULL DEFAULT 5 AFTER stock');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS stock_movements (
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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_stock_movements_product
    FOREIGN KEY (product_id)
    REFERENCES products(id)
    ON DELETE CASCADE,

  CONSTRAINT fk_stock_movements_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS finance_entries (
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_finance_entries_created_by
    FOREIGN KEY (created_by_user_id)
    REFERENCES users(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS pos_custom_orders (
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_pos_custom_orders_created_by
    FOREIGN KEY (created_by_user_id)
    REFERENCES users(id)
    ON DELETE SET NULL
);
