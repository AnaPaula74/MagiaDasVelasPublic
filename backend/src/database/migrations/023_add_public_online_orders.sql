ALTER TABLE orders
  MODIFY COLUMN user_id INT NULL,
  MODIFY COLUMN status ENUM(
    'pending',
    'confirmed',
    'paid',
    'preparing',
    'ready',
    'out_for_delivery',
    'cancelled',
    'shipped',
    'delivered'
  ) NOT NULL DEFAULT 'pending';

ALTER TABLE payments
  MODIFY COLUMN method ENUM('pix', 'mercadopago', 'infinitepay') NOT NULL;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'delivery_fee'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN delivery_fee DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER discount_amount',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'payment_fee'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN payment_fee DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER delivery_fee',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'fulfillment_type'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN fulfillment_type ENUM(''delivery'', ''pickup'') NULL AFTER payment_method',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'customer_email'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN customer_email VARCHAR(180) NULL AFTER customer_phone',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'delivery_address_text'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN delivery_address_text TEXT NULL AFTER customer_email',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'online_order_notes'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN online_order_notes TEXT NULL AFTER delivery_address_text',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'online_order_token'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN online_order_token VARCHAR(80) NULL AFTER online_order_notes',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'online_idempotency_key'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN online_idempotency_key VARCHAR(80) NULL AFTER online_order_token',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND index_name = 'idx_orders_online_order_token'
);
SET @sql := IF(
  @index_exists = 0,
  'CREATE INDEX idx_orders_online_order_token ON orders(online_order_token)',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND index_name = 'idx_orders_online_idempotency_key'
);
SET @sql := IF(
  @index_exists = 0,
  'CREATE UNIQUE INDEX idx_orders_online_idempotency_key ON orders(online_idempotency_key)',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
