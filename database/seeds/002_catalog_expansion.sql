-- Idempotent catalog expansion based on OLALAВкусная страна Instagram (@olala_vkusnaya_strana)
-- Prices marked "Instagram" are taken from the account's public posts/highlights; others are base prices
-- that the confectioner can adjust in the admin panel (/admin).
SET NAMES utf8mb4;

-- =========================
-- Зефирные букеты и коробки
-- =========================

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Зефирный букет в крафтовой бумаге', 'zephyr-craft-bouquet',
  'Нежные зефирные розы и бутоны в фактурной крафтовой бумаге, перевязанные льняной лентой. Готовый подарок к любому поводу.',
  'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители', 70.00, 3, 1, 5
FROM categories c WHERE c.slug = 'zephyr-bouquets';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Зефирный букет «Тюльпаны в вазе»', 'zephyr-tulips-vase',
  'Объёмный букет зефирных тюльпанов, роз и ягод в керамической вазе — самостоятельный подарок или украшение праздничного стола.',
  'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители', 85.00, 4, 1, 6
FROM categories c WHERE c.slug = 'zephyr-bouquets';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Зефирная коробка «Нежный микс»', 'zephyr-nezhny-miks',
  'Воздушный зефир двух нежных оттенков в белой круглой коробке: классические зефирки и розы ручной отсадки. Как в Instagram: «Был бы зефир, а повод всегда найдётся!»',
  'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители', 55.00, 3, 1, 7
FROM categories c WHERE c.slug = 'zephyr-bouquets';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Зефирная коробка «Сирень»', 'zephyr-siren',
  'Голубая круглая коробка с зефирными цветами в сиренево-пудровой гамме — нежный весенний подарок, который возможен в любой сезон.',
  'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители', 55.00, 3, 1, 8
FROM categories c WHERE c.slug = 'zephyr-bouquets';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Зефирная коробка «Клубника»', 'zephyr-klubnika',
  'Воздушный ароматный клубничный зефир, зефирная малина и нежные розы в светлой круглой коробке — вкусные эмоции для родных и близких.',
  'Клубничное и яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители', 55.00, 3, 1, 9
FROM categories c WHERE c.slug = 'zephyr-bouquets';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Зефирная коробка «Мандариновое настроение»', 'zephyr-mandarin',
  'Праздничная красная коробка с зефирными розами, мандаринами и яблоками — зимний сладкий подарок с настроением.',
  'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители', 60.00, 3, 1, 10
FROM categories c WHERE c.slug = 'zephyr-bouquets';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Зефирный букет «Красные цветы» с открыткой', 'zephyr-red-bouquet',
  'Яркий зефирный букет в белой коробке с открыткой «Горячих эмоций!» — для тех, кому хочется подарить максимум эмоций.',
  'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители', 65.00, 3, 1, 11
FROM categories c WHERE c.slug = 'zephyr-bouquets';

-- =========================
-- Имбирные пряники
-- =========================

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Пряничная ёлочка ручной работы', 'gingerbread-tree',
  'Объёмная пряничная ёлочка в прозрачном подарочном боксе с лентой. Высота около 17 см, диаметр основания 15 см. Доступны белая и зелёная глазурь (стоимость 50 руб. — из Instagram).',
  'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, мускатный орех, гвоздика, сахарная глазурь', 50.00, 4, 1, 12
FROM categories c WHERE c.slug = 'gingerbread';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Ассорти мини-пряников, 20 шт.', 'gingerbread-mini-assorti',
  'Набор из 20 мини-пряников размером 3–7 см в подарочной упаковке. Цветовая гамма и наполнение могут отличаться от фото. Стоимость 25 руб. — из Instagram.',
  'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, мускатный орех, сахарная глазурь', 25.00, 3, 1, 13
FROM categories c WHERE c.slug = 'gingerbread';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Пряники-смайлики', 'gingerbread-smileys',
  'Весёлые медово-имбирные пряники с яркой глазурью-смайликом. Порадуют в любое время года и поднимут настроение.',
  'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, сахарная глазурь', 30.00, 3, 1, 14
FROM categories c WHERE c.slug = 'gingerbread';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Пряничный домик в подарочной упаковке', 'gingerbread-house',
  'Ароматный пряничный домик с ручной росписью в праздничной упаковке — уютный подарок и украшение новогоднего стола.',
  'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, мускатный орех, сахарная глазурь', 45.00, 4, 1, 15
FROM categories c WHERE c.slug = 'gingerbread';

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Пряники в индивидуальной упаковке', 'gingerbread-bags',
  'Пряники ручной работы (мишка, снеговик, варежка, снежинка и другие фигурки) в прозрачных пакетиках с лентой — удобно дарить и угощать.',
  'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, сахарная глазурь', 35.00, 3, 1, 16
FROM categories c WHERE c.slug = 'gingerbread';

-- =========================
-- Комбо-наборы
-- =========================

INSERT IGNORE INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
SELECT c.id, NULL, 'Набор к чаю «Ты просто крут»', 'tea-set-cool',
  'Набор сладостей к чаю: зефир, шоколадные конфеты, маршмеллоу и пряники в полосатой подарочной коробке с карточкой «Ты просто крут».',
  'Яблочное пюре, сахар, агар-агар, яичный белок, шоколад, мука пшеничная, мёд, сливочное масло, имбирь, корица', 65.00, 3, 1, 17
FROM categories c WHERE c.slug = 'combo-sets';

-- =========================
-- Изображения товаров
-- =========================

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/zephyr-craft-bouquet.jpg', 'Зефирный букет в крафтовой бумаге', 0, 1
FROM products p
WHERE p.slug = 'zephyr-craft-bouquet'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/zephyr-craft-bouquet.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/zephyr-tulips-vase.jpg', 'Зефирный букет Тюльпаны в вазе', 0, 1
FROM products p
WHERE p.slug = 'zephyr-tulips-vase'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/zephyr-tulips-vase.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-zephyr-nezhny-miks.jpg', 'Зефирная коробка Нежный микс', 0, 1
FROM products p
WHERE p.slug = 'zephyr-nezhny-miks'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-zephyr-nezhny-miks.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-zephyr-siren.jpg', 'Зефирная коробка Сирень', 0, 1
FROM products p
WHERE p.slug = 'zephyr-siren'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-zephyr-siren.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-zephyr-klubnika.jpg', 'Зефирная коробка Клубника', 0, 1
FROM products p
WHERE p.slug = 'zephyr-klubnika'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-zephyr-klubnika.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-zephyr-mandarin.jpg', 'Зефирная коробка Мандариновое настроение', 0, 1
FROM products p
WHERE p.slug = 'zephyr-mandarin'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-zephyr-mandarin.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-zephyr-red-bouquet.jpg', 'Зефирный букет Красные цветы с открыткой', 0, 1
FROM products p
WHERE p.slug = 'zephyr-red-bouquet'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-zephyr-red-bouquet.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-gingerbread-tree-white.jpg', 'Пряничная ёлочка с белой глазурью', 0, 1
FROM products p
WHERE p.slug = 'gingerbread-tree'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-gingerbread-tree-white.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-gingerbread-tree-green.jpg', 'Пряничная ёлочка с зелёной глазурью', 1, 0
FROM products p
WHERE p.slug = 'gingerbread-tree'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-gingerbread-tree-green.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-gingerbread-mini-assorti.jpg', 'Ассорти мини-пряников 20 штук', 0, 1
FROM products p
WHERE p.slug = 'gingerbread-mini-assorti'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-gingerbread-mini-assorti.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-gingerbread-smileys.jpg', 'Пряники-смайлики', 0, 1
FROM products p
WHERE p.slug = 'gingerbread-smileys'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-gingerbread-smileys.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-gingerbread-house.jpg', 'Пряничный домик в подарочной упаковке', 0, 1
FROM products p
WHERE p.slug = 'gingerbread-house'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-gingerbread-house.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-gingerbread-bags.jpg', 'Пряники в индивидуальной упаковке', 0, 1
FROM products p
WHERE p.slug = 'gingerbread-bags'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-gingerbread-bags.jpg');

INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
SELECT p.id, '/uploads/olala-tea-set-cool.jpg', 'Набор к чаю Ты просто крут', 0, 1
FROM products p
WHERE p.slug = 'tea-set-cool'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.file_path = '/uploads/olala-tea-set-cool.jpg');
