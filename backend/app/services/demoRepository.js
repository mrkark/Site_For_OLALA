import { config } from '../core/config.js';
import { hashPassword } from '../core/auth.js';
import { formatProductRow, generateOrderIdentifiers, slugify, validateLeadDate, phonesMatch } from './mappers.js';
import { emitOrderUpdated } from './orderEvents.js';

export class DemoRepository {
  constructor() {
    this.admins = [];
    this.categories = [
      { id: 1, slug: 'zephyr-bouquets', name: 'Зефирные букеты', sortOrder: 1 },
      { id: 2, slug: 'gingerbread', name: 'Имбирные пряники', sortOrder: 2 },
      { id: 3, slug: 'combo-sets', name: 'Комбо-наборы', sortOrder: 3 },
    ];
    this.products = [
      {
        id: 1,
        categoryId: 1,
        title: 'Зефирная коробка «Роза и гортензия»',
        slug: 'zephyr-roza-gortenzia',
        description: 'Нежные зефирные розы, хризантемы и гортензии ручной отсадки в круглой подарочной коробке.',
        ingredients: 'Яблочное и ягодное пюре, агар-агар, белок, сахар',
        price: 95,
        leadDays: 3,
        isActive: true,
        sortOrder: 1,
      },
      {
        id: 2,
        categoryId: 2,
        title: 'Набор пряников «Ботаника»',
        slug: 'nabor-botanika',
        description: 'Ароматные медово-имбирные пряники с тонкой ручной росписью и сушёным апельсином.',
        ingredients: 'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, айсинг',
        price: 48,
        leadDays: 3,
        isActive: true,
        sortOrder: 2,
      },
      {
        id: 3,
        categoryId: 1,
        title: 'Шляпная коробка «Солнечный сад»',
        slug: 'shlyapnaya-korobka-sad',
        description: 'Яркие зефирные подсолнухи, малина, гортензии и садовые розы в круглой коробке.',
        ingredients: 'Яблочное пюре, чёрная смородина, малина, агар-агар, сахар, лимонный сок',
        price: 110,
        leadDays: 4,
        isActive: true,
        sortOrder: 3,
      },
      {
        id: 4,
        categoryId: 3,
        title: 'Подарочный бокс-ассорти и сердце',
        slug: 'podarochny-boks-assorti',
        description: 'Авторский сладкий бокс с нежным зефиром, пирожными и зефирным сердцем на шпажке.',
        ingredients: 'Фруктово-ягодное пюре, агар-агар, шоколад, бисквит, сливочный крем',
        price: 85,
        leadDays: 4,
        isActive: true,
        sortOrder: 4,
      },
      {
        id: 5,
        categoryId: 1,
        title: 'Зефирный букет в крафтовой бумаге',
        slug: 'zephyr-craft-bouquet',
        description: 'Нежные зефирные розы и бутоны в фактурной крафтовой бумаге, перевязанные льняной лентой.',
        ingredients: 'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители',
        price: 70,
        leadDays: 3,
        isActive: true,
        sortOrder: 5,
      },
      {
        id: 6,
        categoryId: 1,
        title: 'Зефирный букет «Тюльпаны в вазе»',
        slug: 'zephyr-tulips-vase',
        description: 'Объёмный букет зефирных тюльпанов, роз и ягод в керамической вазе — самостоятельный подарок или украшение стола.',
        ingredients: 'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители',
        price: 85,
        leadDays: 4,
        isActive: true,
        sortOrder: 6,
      },
      {
        id: 7,
        categoryId: 1,
        title: 'Зефирная коробка «Нежный микс»',
        slug: 'zephyr-nezhny-miks',
        description: 'Воздушный зефир двух нежных оттенков в белой круглой коробке: классические зефирки и розы ручной отсадки.',
        ingredients: 'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители',
        price: 55,
        leadDays: 3,
        isActive: true,
        sortOrder: 7,
      },
      {
        id: 8,
        categoryId: 1,
        title: 'Зефирная коробка «Сирень»',
        slug: 'zephyr-siren',
        description: 'Голубая круглая коробка с зефирными цветами в сиренево-пудровой гамме — нежный весенний подарок.',
        ingredients: 'Яблочное пюре, агар-агар, сахар, яичный белок, натуральные красители',
        price: 55,
        leadDays: 3,
        isActive: true,
        sortOrder: 8,
      },
      {
        id: 9,
        categoryId: 1,
        title: 'Зефирная коробка «Клубника»',
        slug: 'zephyr-klubnika',
        description: 'Воздушный ароматный клубничный зефир, зефирная малина и нежные розы в светлой круглой коробке.',
        ingredients: 'Клубничное и яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители',
        price: 55,
        leadDays: 3,
        isActive: true,
        sortOrder: 9,
      },
      {
        id: 10,
        categoryId: 1,
        title: 'Зефирная коробка «Мандариновое настроение»',
        slug: 'zephyr-mandarin',
        description: 'Праздничная красная коробка с зефирными розами, мандаринами и яблоками — зимний сладкий подарок.',
        ingredients: 'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители',
        price: 60,
        leadDays: 3,
        isActive: true,
        sortOrder: 10,
      },
      {
        id: 11,
        categoryId: 1,
        title: 'Зефирный букет «Красные цветы» с открыткой',
        slug: 'zephyr-red-bouquet',
        description: 'Яркий зефирный букет в белой коробке с открыткой «Горячих эмоций!».',
        ingredients: 'Яблочное пюре, сахар, агар-агар, яичный белок, натуральные красители',
        price: 65,
        leadDays: 3,
        isActive: true,
        sortOrder: 11,
      },
      {
        id: 12,
        categoryId: 2,
        title: 'Пряничная ёлочка ручной работы',
        slug: 'gingerbread-tree',
        description: 'Объёмная пряничная ёлочка в прозрачном подарочном боксе с лентой. Высота около 17 см, диаметр основания 15 см. Белая и зелёная глазурь.',
        ingredients: 'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, мускатный орех, гвоздика, сахарная глазурь',
        price: 50,
        leadDays: 4,
        isActive: true,
        sortOrder: 12,
      },
      {
        id: 13,
        categoryId: 2,
        title: 'Ассорти мини-пряников, 20 шт.',
        slug: 'gingerbread-mini-assorti',
        description: 'Набор из 20 мини-пряников размером 3–7 см в подарочной упаковке. Цветовая гамма и наполнение могут отличаться от фото.',
        ingredients: 'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, мускатный орех, сахарная глазурь',
        price: 25,
        leadDays: 3,
        isActive: true,
        sortOrder: 13,
      },
      {
        id: 14,
        categoryId: 2,
        title: 'Пряники-смайлики',
        slug: 'gingerbread-smileys',
        description: 'Весёлые медово-имбирные пряники с яркой глазурью-смайликом. Порадуют в любое время года.',
        ingredients: 'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, сахарная глазурь',
        price: 30,
        leadDays: 3,
        isActive: true,
        sortOrder: 14,
      },
      {
        id: 15,
        categoryId: 2,
        title: 'Пряничный домик в подарочной упаковке',
        slug: 'gingerbread-house',
        description: 'Ароматный пряничный домик с ручной росписью в праздничной упаковке — уютный подарок и украшение стола.',
        ingredients: 'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, мускатный орех, сахарная глазурь',
        price: 45,
        leadDays: 4,
        isActive: true,
        sortOrder: 15,
      },
      {
        id: 16,
        categoryId: 2,
        title: 'Пряники в индивидуальной упаковке',
        slug: 'gingerbread-bags',
        description: 'Пряники ручной работы (мишка, снеговик, варежка, снежинка и другие фигурки) в прозрачных пакетиках с лентой.',
        ingredients: 'Мука пшеничная, натуральный мёд, сливочное масло, имбирь, корица, сахарная глазурь',
        price: 35,
        leadDays: 3,
        isActive: true,
        sortOrder: 16,
      },
      {
        id: 17,
        categoryId: 3,
        title: 'Набор к чаю «Ты просто крут»',
        slug: 'tea-set-cool',
        description: 'Набор сладостей к чаю: зефир, шоколадные конфеты, маршмеллоу и пряники в полосатой подарочной коробке с карточкой «Ты просто крут».',
        ingredients: 'Яблочное пюре, сахар, агар-агар, яичный белок, шоколад, мука пшеничная, мёд, сливочное масло, имбирь, корица',
        price: 65,
        leadDays: 3,
        isActive: true,
        sortOrder: 17,
      },
    ];
    this.productImages = [
      { id: 1, productId: 1, filePath: '/uploads/olala-pink-peony-box.jpg', altText: 'Зефирные розы и гортензии в розовой коробке', sortOrder: 0, isPrimary: true },
      { id: 2, productId: 1, filePath: '/uploads/olala-hero-flowers.jpg', altText: 'Открытая композиция зефирных цветов', sortOrder: 1, isPrimary: false },
      { id: 3, productId: 1, filePath: '/uploads/olala-pink-butterfly.jpg', altText: 'Вариант оформления с бабочкой', sortOrder: 2, isPrimary: false },
      { id: 4, productId: 2, filePath: '/uploads/gingerbread-botanical-box.jpg', altText: 'Набор пряников Ботаника', sortOrder: 0, isPrimary: true },
      { id: 5, productId: 3, filePath: '/uploads/olala-mint-sunflower.jpg', altText: 'Мятная коробка с подсолнухами', sortOrder: 0, isPrimary: true },
      { id: 6, productId: 3, filePath: '/uploads/olala-blue-berry-box.jpg', altText: 'Голубая коробка с зефирными розами', sortOrder: 1, isPrimary: false },
      { id: 7, productId: 4, filePath: '/uploads/olala-assorted-box.jpg', altText: 'Подарочный бокс-ассорти', sortOrder: 0, isPrimary: true },
      { id: 8, productId: 4, filePath: '/uploads/olala-zephyr-heart.jpg', altText: 'Зефирное сердце на шпажке', sortOrder: 1, isPrimary: false },
      { id: 9, productId: 5, filePath: '/uploads/zephyr-craft-bouquet.jpg', altText: 'Зефирный букет в крафтовой бумаге', sortOrder: 0, isPrimary: true },
      { id: 10, productId: 6, filePath: '/uploads/zephyr-tulips-vase.jpg', altText: 'Зефирный букет Тюльпаны в вазе', sortOrder: 0, isPrimary: true },
      { id: 11, productId: 7, filePath: '/uploads/olala-zephyr-nezhny-miks.jpg', altText: 'Зефирная коробка Нежный микс', sortOrder: 0, isPrimary: true },
      { id: 12, productId: 8, filePath: '/uploads/olala-zephyr-siren.jpg', altText: 'Зефирная коробка Сирень', sortOrder: 0, isPrimary: true },
      { id: 13, productId: 9, filePath: '/uploads/olala-zephyr-klubnika.jpg', altText: 'Зефирная коробка Клубника', sortOrder: 0, isPrimary: true },
      { id: 14, productId: 10, filePath: '/uploads/olala-zephyr-mandarin.jpg', altText: 'Зефирная коробка Мандариновое настроение', sortOrder: 0, isPrimary: true },
      { id: 15, productId: 11, filePath: '/uploads/olala-zephyr-red-bouquet.jpg', altText: 'Зефирный букет Красные цветы с открыткой', sortOrder: 0, isPrimary: true },
      { id: 16, productId: 12, filePath: '/uploads/olala-gingerbread-tree-white.jpg', altText: 'Пряничная ёлочка с белой глазурью', sortOrder: 0, isPrimary: true },
      { id: 17, productId: 12, filePath: '/uploads/olala-gingerbread-tree-green.jpg', altText: 'Пряничная ёлочка с зелёной глазурью', sortOrder: 1, isPrimary: false },
      { id: 18, productId: 13, filePath: '/uploads/olala-gingerbread-mini-assorti.jpg', altText: 'Ассорти мини-пряников 20 штук', sortOrder: 0, isPrimary: true },
      { id: 19, productId: 14, filePath: '/uploads/olala-gingerbread-smileys.jpg', altText: 'Пряники-смайлики', sortOrder: 0, isPrimary: true },
      { id: 20, productId: 15, filePath: '/uploads/olala-gingerbread-house.jpg', altText: 'Пряничный домик в подарочной упаковке', sortOrder: 0, isPrimary: true },
      { id: 21, productId: 16, filePath: '/uploads/olala-gingerbread-bags.jpg', altText: 'Пряники в индивидуальной упаковке', sortOrder: 0, isPrimary: true },
      { id: 22, productId: 17, filePath: '/uploads/olala-tea-set-cool.jpg', altText: 'Набор к чаю Ты просто крут', sortOrder: 0, isPrimary: true },
    ];
    this.customers = [];
    this.orders = [];
    this.nextIds = { product: 18, image: 23, customer: 1, order: 1 };
  }

  async init() {
    if (!this.admins.length) {
      this.admins.push({
        id: 1,
        login: config.adminDefaultLogin,
        passwordHash: await hashPassword(config.adminDefaultPassword),
        fullName: 'OLALAВкусная страна',
        telegramChatId: null,
        isActive: true,
      });
    }
  }

  async getAdminByLogin(login) {
    return this.admins.find((a) => a.login === login) || null;
  }

  async listCategories() {
    return [...this.categories];
  }

  async listProducts({ includeInactive = false, categorySlug = null } = {}) {
    return this.products
      .filter((p) => (includeInactive ? true : p.isActive))
      .filter((p) => {
        if (!categorySlug) return true;
        const cat = this.categories.find((c) => c.id === p.categoryId);
        return cat?.slug === categorySlug;
      })
      .map((p) => {
        const cat = this.categories.find((c) => c.id === p.categoryId);
        const imgs = this.productImages.filter((i) => i.productId === p.id);
        return formatProductRow({ ...p, categorySlug: cat?.slug, categoryName: cat?.name }, imgs);
      });
  }

  async getProductById(id) {
    const p = this.products.find((pr) => pr.id === Number(id));
    if (!p) return null;
    const cat = this.categories.find((c) => c.id === p.categoryId);
    const imgs = this.productImages.filter((i) => i.productId === p.id);
    return formatProductRow({ ...p, categorySlug: cat?.slug, categoryName: cat?.name }, imgs);
  }

  async createProduct(data, _adminId, uploadedImages = []) {
    const id = this.nextIds.product++;
    const prod = {
      id,
      categoryId: Number(data.categoryId),
      title: data.title,
      slug: slugify(data.title),
      description: data.description || '',
      ingredients: data.ingredients || '',
      price: Number(data.price),
      leadDays: Number(data.leadDays || 3),
      isActive: data.isActive === false ? false : true,
      sortOrder: Number(data.sortOrder || id),
    };
    this.products.push(prod);
    uploadedImages.forEach((img, i) => {
      this.productImages.push({
        id: this.nextIds.image++,
        productId: id,
        filePath: img.filePath,
        altText: prod.title,
        sortOrder: i,
        isPrimary: i === 0,
      });
    });
    return this.getProductById(id);
  }

  async updateProduct(id, data) {
    const p = this.products.find((pr) => pr.id === Number(id));
    if (!p) return null;
    if (data.categoryId !== undefined) p.categoryId = Number(data.categoryId);
    if (data.title !== undefined) p.title = data.title;
    if (data.description !== undefined) p.description = data.description;
    if (data.ingredients !== undefined) p.ingredients = data.ingredients;
    if (data.price !== undefined) p.price = Number(data.price);
    if (data.leadDays !== undefined) p.leadDays = Number(data.leadDays);
    if (data.isActive !== undefined) p.isActive = Boolean(data.isActive);
    if (data.sortOrder !== undefined) p.sortOrder = Number(data.sortOrder);
    return this.getProductById(id);
  }

  async addProductImages(productId, uploadedImages = []) {
    const p = await this.getProductById(productId);
    if (!p) return null;
    let nextOrder = p.images.length ? Math.max(...p.images.map((i) => i.sortOrder)) + 1 : 0;
    const hasPrimary = p.images.some((i) => i.isPrimary);
    uploadedImages.forEach((img, idx) => {
      this.productImages.push({
        id: this.nextIds.image++,
        productId: Number(productId),
        filePath: img.filePath,
        altText: p.title,
        sortOrder: nextOrder++,
        isPrimary: !hasPrimary && idx === 0,
      });
    });
    return this.getProductById(productId);
  }

  async deleteProductImage(productId, imageId) {
    const idx = this.productImages.findIndex(
      (i) => i.id === Number(imageId) && i.productId === Number(productId),
    );
    if (idx === -1) return null;
    const [removed] = this.productImages.splice(idx, 1);
    const remaining = this.productImages.filter((i) => i.productId === Number(productId));
    if (remaining.length && !remaining.some((i) => i.isPrimary)) {
      remaining[0].isPrimary = true;
    }
    return { removedFilePath: removed.filePath, product: await this.getProductById(productId) };
  }

  async reorderProductImages(productId, orderedImageIds) {
    orderedImageIds.forEach((imgId, i) => {
      const img = this.productImages.find(
        (im) => im.id === Number(imgId) && im.productId === Number(productId),
      );
      if (img) {
        img.sortOrder = i;
        img.isPrimary = i === 0;
      }
    });
    return this.getProductById(productId);
  }

  async createOrder({ customer, items = [], customSpec = null, desiredDate, meetingNote = '' }) {
    let cust = this.customers.find((c) => c.phone === customer.phone);
    if (!cust) {
      cust = {
        id: this.nextIds.customer++,
        fullName: customer.fullName,
        phone: customer.phone,
        telegramUsername: customer.telegramUsername || '',
        telegramChatId: customer.telegramChatId ? String(customer.telegramChatId) : null,
      };
      this.customers.push(cust);
    } else {
      cust.fullName = customer.fullName;
      if (customer.telegramUsername) cust.telegramUsername = customer.telegramUsername;
      if (customer.telegramChatId) cust.telegramChatId = String(customer.telegramChatId);
    }

    const resolvedItems = [];
    let estimatedPrice = 0;
    let requiredLeadDays = 3;
    for (const it of items) {
      const p = this.products.find((pr) => pr.id === Number(it.productId) && pr.isActive);
      if (!p) {
        throw new Error('Один или несколько выбранных товаров недоступны. Обновите корзину и попробуйте снова.');
      }
      const qty = Math.max(1, Math.trunc(Number(it.quantity || 1)));
      requiredLeadDays = Math.max(requiredLeadDays, Number(p.leadDays || 3));
      estimatedPrice += p.price * qty;
      resolvedItems.push({ productId: p.id, title: p.title, quantity: qty, unitPrice: p.price });
    }

    const dateCheck = validateLeadDate(desiredDate, requiredLeadDays);
    if (!dateCheck.valid) {
      throw new Error(dateCheck.message);
    }

    const { orderNumber, accessToken } = generateOrderIdentifiers();
    const orderType =
      resolvedItems.length && customSpec ? 'mixed' : customSpec ? 'custom' : 'ready';
    const order = {
      id: this.nextIds.order++,
      orderNumber,
      accessToken,
      orderType,
      status: 'new',
      estimatedPrice: estimatedPrice > 0 ? estimatedPrice : null,
      desiredDate,
      meetingNote: meetingNote || '',
      tgMessageId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      customer: { ...cust },
      items: resolvedItems,
      customSpec: customSpec ? { ...customSpec } : null,
    };
    this.orders.unshift(order);
    emitOrderUpdated(order);
    return order;
  }

  async attachTelegramMessageId(orderId, tgMessageId) {
    const ord = this.orders.find((o) => o.id === Number(orderId));
    if (ord) ord.tgMessageId = tgMessageId;
  }

  async getCustomerTelegramChatIdByOrderId(orderId) {
    const ord = this.orders.find((o) => o.id === Number(orderId));
    if (!ord) return null;
    const cust = this.customers.find((c) => c.phone === ord.customer.phone);
    return cust?.telegramChatId ? String(cust.telegramChatId) : null;
  }

  async getOrderById(orderId) {
    return this.orders.find((o) => o.id === Number(orderId)) || null;
  }

  async getOrderByNumber(orderNumber, accessToken = null) {
    const ord = this.orders.find((o) => o.orderNumber === orderNumber);
    if (!ord) return null;
    if (accessToken && ord.accessToken !== accessToken) return null;
    return ord;
  }

  async listOrders() {
    return [...this.orders];
  }

  async listActiveOrdersByPhone(phone) {
    return this.orders.filter(
      (order) => order.status !== 'completed' && phonesMatch(order.customer.phone, phone),
    );
  }

  async updateOrderStatus(orderId, status) {
    const ord = this.orders.find((o) => o.id === Number(orderId));
    if (!ord) return null;
    ord.status = status;
    ord.updatedAt = new Date().toISOString();
    emitOrderUpdated(ord);
    return ord;
  }
}
