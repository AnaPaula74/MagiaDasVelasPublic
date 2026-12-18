-- Campos nulos preservam os registros anteriores à migração.
SET @sql = IF(EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'order_items' AND column_name = 'product_name'
), 'SELECT 1', 'ALTER TABLE order_items ADD COLUMN product_name VARCHAR(160) NULL');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'order_items' AND column_name = 'product_image'
), 'SELECT 1', 'ALTER TABLE order_items ADD COLUMN product_image VARCHAR(255) NULL');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'order_items' AND column_name = 'unit_cost'
), 'SELECT 1', 'ALTER TABLE order_items ADD COLUMN unit_cost DECIMAL(10,2) NULL');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'products' AND column_name = 'archived_at'
), 'SELECT 1', 'ALTER TABLE products ADD COLUMN archived_at DATETIME NULL');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'provider_payment_id'
), 'SELECT 1', 'ALTER TABLE payments ADD COLUMN provider_payment_id VARCHAR(255) NULL UNIQUE');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
