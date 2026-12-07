-- Seed initial categories and sample products (BYN prices + processed pastry chef photos)
SET NAMES utf8mb4;

INSERT IGNORE INTO categories (id, slug, name, sort_order) VALUES
  (1, 'zephyr-bouquets', 'Зефирные букеты', 1),
  (2, 'gingerbread', 'Имбирные пряники', 2),
  (3, 'combo-sets', 'Комбо-наборы', 3);

-- Админ по умолчанию создаётся при старте Node.js из ADMIN_DEFAULT_LOGIN / ADMIN_DEFAULT_PASSWORD

INSERT IGNORE INTO products (id, category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order) VALUES
  (1, 1, NULL, 'Зефирная коробка «Роза и гортензия»', 'zephyr-roza-gortenzia',
   'Нежные зефирные розы, хризантемы и гортензии ручной отсадки в круглой подарочной коробке с прозрачной крышкой.',
   'Яблочное и ягодное пюре, агар-агар, белок, сахар, натуральные красители',
   95.00, 3, 1, 1),
  (2, 2, NULL, 'Набор пряников «Ботаника»', 'nabor-botanika',
   'Ароматные медово-имбирные пряники с тонкой ручной росписью королевской глазурью и сушёным апельсином.',
   'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, мускатный орех, айсинг',
   48.00, 3, 1, 2),
  (3, 1, NULL, 'Шляпная коробка «Солнечный сад»', 'shlyapnaya-korobka-sad',
   'Яркие зефирные подсолнухи, малина, гортензии и садовые розы в круглой коробке — эффектный подарок без повода и к празднику.',
   'Яблочное пюре, чёрная смородина, малина, агар-агар, сахар, лимонный сок',
   110.00, 4, 1, 3),
  (4, 3, NULL, 'Подарочный бокс-ассорти и сердце', 'podarochny-boks-assorti',
   'Авторский сладкий бокс с нежным зефиром, пирожными и зефирным сердцем на шпажке с атласной лентой.',
   'Фруктово-ягодное пюре, агар-агар, шоколад, бисквит, сливочный крем',
   85.00, 4, 1, 4);

-- Product 1: 3 images -> Slider mode
-- Product 2: 1 image -> Static mode
-- Product 3: 2 images -> Slider mode
-- Product 4: 2 images -> Slider mode
INSERT IGNORE INTO product_images (id, product_id, file_path, alt_text, sort_order, is_primary) VALUES
  (1, 1, '/uploads/olala-pink-peony-box.jpg', 'Зефирные розы и гортензии в розовой коробке', 0, 1),
  (2, 1, '/uploads/olala-hero-flowers.jpg', 'Открытая композиция зефирных цветов', 1, 0),
  (3, 1, '/uploads/olala-pink-butterfly.jpg', 'Вариант оформления с бабочкой', 2, 0),
  (4, 2, '/uploads/gingerbread-botanical-box.jpg', 'Набор имбирных пряников Ботаника', 0, 1),
  (5, 3, '/uploads/olala-mint-sunflower.jpg', 'Мятная коробка с зефирными подсолнухами и малиной', 0, 1),
  (6, 3, '/uploads/olala-blue-berry-box.jpg', 'Голубая коробка с зефирными розами и ягодами', 1, 0),
  (7, 4, '/uploads/olala-assorted-box.jpg', 'Подарочный бокс-ассорти сладостей', 0, 1),
  (8, 4, '/uploads/olala-zephyr-heart.jpg', 'Зефирное сердце на шпажке с лентой', 1, 0);
