CREATE TABLE IF NOT EXISTS store_content (
  id INT PRIMARY KEY DEFAULT 1,
  hero_slides JSON NOT NULL,
  home_section_eyebrow VARCHAR(120) NOT NULL DEFAULT 'Seleção lunar',
  home_section_title VARCHAR(180) NOT NULL DEFAULT 'Ofertas em destaque',
  home_section_description TEXT NOT NULL,
  updated_by_user_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT chk_store_content_singleton CHECK (id = 1),
  CONSTRAINT fk_store_content_updated_by
    FOREIGN KEY (updated_by_user_id)
    REFERENCES users(id)
    ON DELETE SET NULL
);

INSERT INTO store_content (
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
    ),
    JSON_OBJECT(
      'eyebrow', 'Presentes com significado',
      'title', 'Composições especiais para acolher, proteger e encantar',
      'cta', 'Ver kits especiais',
      'imageUrl', '/banner-luxo-lunar-temporario.png',
      'imageAlt', 'Banner com velas, cristais e botânicos',
      'fullImage', true,
      'hideText', false
    ),
    JSON_OBJECT(
      'eyebrow', 'Magia para o dia a dia',
      'title', 'Escolhas delicadas para perfumar a casa e a alma',
      'cta', 'Explorar produtos',
      'imageUrl', '/banner-luxo-lunar-temporario.png',
      'imageAlt', 'Banner em tons vinho, bege e dourado',
      'fullImage', true,
      'hideText', false
    )
  ),
  'Seleção lunar',
  'Ofertas em destaque',
  'Velas, kits e cuidados artesanais escolhidos para momentos especiais.'
)
ON DUPLICATE KEY UPDATE id = id;
