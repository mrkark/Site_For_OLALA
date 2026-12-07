import { config } from '../core/config.js';
import { hashPassword } from '../core/auth.js';
import { formatProductRow, generateOrderIdentifiers, slugify } from './mappers.js';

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
    ];
    this.customers = [];
    this.orders = [];
    this.nextIds = { product: 5, image: 9, customer: 1, order: 1 };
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
      };
      this.customers.push(cust);
    } else {
      cust.fullName = customer.fullName;
      if (customer.telegramUsername) cust.telegramUsername = customer.telegramUsername;
    }

    const resolvedItems = [];
    let estimatedPrice = 0;
    for (const it of items) {
      const p = this.products.find((pr) => pr.id === Number(it.productId) && pr.isActive);
      if (!p) continue;
      const qty = Math.max(1, Number(it.quantity || 1));
      estimatedPrice += p.price * qty;
      resolvedItems.push({ productId: p.id, title: p.title, quantity: qty, unitPrice: p.price });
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
      customer: { ...cust },
      items: resolvedItems,
      customSpec: customSpec ? { ...customSpec } : null,
    };
    this.orders.unshift(order);
    return order;
  }

  async attachTelegramMessageId(orderId, tgMessageId) {
    const ord = this.orders.find((o) => o.id === Number(orderId));
    if (ord) ord.tgMessageId = tgMessageId;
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

  async updateOrderStatus(orderId, status) {
    const ord = this.orders.find((o) => o.id === Number(orderId));
    if (!ord) return null;
    ord.status = status;
    return ord;
  }
}
