ALTER TABLE orders
  MODIFY COLUMN payment_method ENUM('cash', 'card', 'pix', 'mercadopago', 'mixed') NULL;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'orders'
    AND column_name = 'payment_cash_amount'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN payment_cash_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER change_amount',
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
    AND column_name = 'payment_card_amount'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN payment_card_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER payment_cash_amount',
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
    AND column_name = 'payment_pix_amount'
);
SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE orders ADD COLUMN payment_pix_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER payment_card_amount',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE orders
SET payment_cash_amount = CASE WHEN payment_method = 'cash' THEN total ELSE payment_cash_amount END,
    payment_card_amount = CASE WHEN payment_method = 'card' THEN total ELSE payment_card_amount END,
    payment_pix_amount = CASE WHEN payment_method = 'pix' THEN total ELSE payment_pix_amount END
WHERE source = 'pos'
  AND payment_method IN ('cash', 'card', 'pix')
  AND payment_cash_amount = 0
  AND payment_card_amount = 0
  AND payment_pix_amount = 0;
