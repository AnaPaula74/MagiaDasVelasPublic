CREATE TABLE IF NOT EXISTS registration_invites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(160) NOT NULL,
  role ENUM('user', 'admin', 'cashier') NOT NULL DEFAULT 'user',
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP NULL,
  created_by_user_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_registration_invites_created_by
    FOREIGN KEY (created_by_user_id)
    REFERENCES users(id)
    ON DELETE SET NULL
);

CREATE INDEX idx_registration_invites_email ON registration_invites(email);
CREATE INDEX idx_registration_invites_token_hash ON registration_invites(token_hash);
