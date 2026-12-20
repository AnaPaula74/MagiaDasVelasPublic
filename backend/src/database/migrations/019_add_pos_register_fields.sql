ALTER TABLE products
  ADD COLUMN sku VARCHAR(80) NULL AFTER name,
  ADD COLUMN barcode VARCHAR(80) NULL AFTER sku;

CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_barcode ON products(barcode);

CREATE TABLE IF NOT EXISTS pos_cash_sessions (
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_pos_cash_sessions_opened_by
    FOREIGN KEY (opened_by_user_id)
    REFERENCES users(id)
    ON DELETE RESTRICT,

  CONSTRAINT fk_pos_cash_sessions_closed_by
    FOREIGN KEY (closed_by_user_id)
    REFERENCES users(id)
    ON DELETE SET NULL
);

CREATE INDEX idx_pos_cash_sessions_opened_by ON pos_cash_sessions(opened_by_user_id);
CREATE INDEX idx_pos_cash_sessions_closed_at ON pos_cash_sessions(closed_at);

CREATE TABLE IF NOT EXISTS pos_cash_movements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  user_id INT NOT NULL,
  type ENUM('supply', 'withdrawal') NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  reason VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_pos_cash_movements_session
    FOREIGN KEY (session_id)
    REFERENCES pos_cash_sessions(id)
    ON DELETE CASCADE,

  CONSTRAINT fk_pos_cash_movements_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE RESTRICT
);

CREATE INDEX idx_pos_cash_movements_session ON pos_cash_movements(session_id);
CREATE INDEX idx_pos_cash_movements_type ON pos_cash_movements(type);

ALTER TABLE orders
  ADD COLUMN pos_cash_session_id INT NULL AFTER sold_by_user_id,
  ADD COLUMN subtotal DECIMAL(10,2) NULL AFTER total,
  ADD COLUMN discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER subtotal,
  ADD COLUMN discount_reason VARCHAR(255) NULL AFTER discount_amount,
  ADD COLUMN discount_authorized_by_user_id INT NULL AFTER discount_reason,
  ADD COLUMN cash_received DECIMAL(10,2) NULL AFTER paid_at,
  ADD COLUMN change_amount DECIMAL(10,2) NULL AFTER cash_received;

ALTER TABLE orders
  ADD CONSTRAINT fk_orders_pos_cash_session
    FOREIGN KEY (pos_cash_session_id)
    REFERENCES pos_cash_sessions(id)
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_orders_discount_authorized_by
    FOREIGN KEY (discount_authorized_by_user_id)
    REFERENCES users(id)
    ON DELETE SET NULL;

CREATE INDEX idx_orders_pos_cash_session_id ON orders(pos_cash_session_id);
