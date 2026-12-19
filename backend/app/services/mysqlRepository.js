import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { config } from '../core/config.js';
import { hashPassword } from '../core/auth.js';
import { formatProductRow, generateOrderIdentifiers, slugify, validateLeadDate, phonesMatch } from './mappers.js';
import { emitOrderUpdated } from './orderEvents.js';

export class MysqlRepository {
  constructor() {
    this.pool = mysql.createPool({
      host: config.mysql.host,
      port: config.mysql.port,
      user: config.mysql.user,
      password: config.mysql.password,
      database: config.mysql.database,
      waitForConnections: true,
      connectionLimit: 10,
      multipleStatements: true,
      charset: 'utf8mb4',
      allowPublicKeyRetrieval: config.mysql.allowPublicKeyRetrieval,
    });
  }

  async init() {
    // Автоматически создаём базу данных, если её ещё нет в MySQL
    const bootstrapConn = await mysql.createConnection({
      host: config.mysql.host,
      port: config.mysql.port,
      user: config.mysql.user,
      password: config.mysql.password,
      allowPublicKeyRetrieval: config.mysql.allowPublicKeyRetrieval,
    });
    try {
      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${config.mysql.database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
      );
    } finally {
      await bootstrapConn.end();
    }

    const schemaSql = fs.readFileSync(config.paths.migrationsFile, 'utf8');
    await this.pool.query(schemaSql);

    // Ensure default categories exist
    const [catRows] = await this.pool.query('SELECT COUNT(*) AS cnt FROM categories');
    if (catRows[0].cnt === 0) {
      await this.pool.query(
        `INSERT INTO categories (slug, name, sort_order) VALUES
         ('zephyr-bouquets', 'Зефирные букеты', 1),
         ('gingerbread', 'Имбирные пряники', 2),
         ('combo-sets', 'Комбо-наборы', 3)`,
      );
    }

    // Ensure default admin exists with configured password hash
    const [adminRows] = await this.pool.query(
      'SELECT id, password_hash AS passwordHash FROM admins WHERE login = ?',
      [config.adminDefaultLogin],
    );
    if (adminRows.length === 0) {
      const passwordHash = await hashPassword(config.adminDefaultPassword);
      await this.pool.query(
        'INSERT INTO admins (login, password_hash, full_name) VALUES (?, ?, ?)',
        [config.adminDefaultLogin, passwordHash, 'OLALAВкусная страна'],
      );
    } else if (
      adminRows[0].passwordHash === '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'
    ) {
      const passwordHash = await hashPassword(config.adminDefaultPassword);
      await this.pool.query('UPDATE admins SET password_hash = ? WHERE id = ?', [
        passwordHash,
        adminRows[0].id,
      ]);
    }

    // Seed sample products if empty
    const seedsDir = path.join(config.paths.projectRoot, 'database', 'seeds');
    const [prodRows] = await this.pool.query('SELECT COUNT(*) AS cnt FROM products');
    if (prodRows[0].cnt === 0) {
      const seedFile = path.join(seedsDir, '001_seed.sql');
      if (fs.existsSync(seedFile)) {
        const seedSql = fs.readFileSync(seedFile, 'utf8');
        await this.pool.query(seedSql);
      }
    }

    // Idempotent catalog expansion from Instagram (safe to run on every start, never overrides admin edits)
    const expansionFile = path.join(seedsDir, '002_catalog_expansion.sql');
    if (fs.existsSync(expansionFile)) {
      const expansionSql = fs.readFileSync(expansionFile, 'utf8');
      await this.pool.query(expansionSql);
    }
  }

  async getAdminByLogin(login) {
    const [rows] = await this.pool.query(
      'SELECT id, login, password_hash AS passwordHash, full_name AS fullName, telegram_chat_id AS telegramChatId, is_active AS isActive FROM admins WHERE login = ? LIMIT 1',
      [login],
    );
    return rows[0] || null;
  }

  async listCategories() {
    const [rows] = await this.pool.query(
      'SELECT id, slug, name, sort_order AS sortOrder FROM categories ORDER BY sort_order ASC, id ASC',
    );
    return rows;
  }

  async listProducts({ includeInactive = false, categorySlug = null } = {}) {
    const conditions = [];
    const params = [];
    if (!includeInactive) conditions.push('p.is_active = 1');
    if (categorySlug) {
      conditions.push('c.slug = ?');
      params.push(categorySlug);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [products] = await this.pool.query(
      `SELECT p.*, c.slug AS categorySlug, c.name AS categoryName
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ORDER BY p.sort_order ASC, p.id ASC`,
      params,
    );
    if (!products.length) return [];

    const ids = products.map((p) => p.id);
    const [images] = await this.pool.query(
      `SELECT id, product_id AS productId, file_path AS filePath, alt_text AS altText, sort_order AS sortOrder, is_primary AS isPrimary
       FROM product_images
       WHERE product_id IN (?)
       ORDER BY sort_order ASC, id ASC`,
      [ids],
    );

    const byProduct = new Map();
    for (const img of images) {
      if (!byProduct.has(img.productId)) byProduct.set(img.productId, []);
      byProduct.get(img.productId).push(img);
    }
    return products.map((p) => formatProductRow(p, byProduct.get(p.id) || []));
  }

  async getProductById(id) {
    const [rows] = await this.pool.query(
      `SELECT p.*, c.slug AS categorySlug, c.name AS categoryName
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? LIMIT 1`,
      [id],
    );
    if (!rows.length) return null;
    const [images] = await this.pool.query(
      `SELECT id, product_id AS productId, file_path AS filePath, alt_text AS altText, sort_order AS sortOrder, is_primary AS isPrimary
       FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC`,
      [id],
    );
    return formatProductRow(rows[0], images);
  }

  async createProduct(data, adminId, uploadedImages = []) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      const slug = slugify(data.title);
      const [res] = await conn.query(
        `INSERT INTO products (category_id, updated_by_admin_id, title, slug, description, ingredients, price, lead_days, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(data.categoryId),
          adminId,
          data.title,
          slug,
          data.description || '',
          data.ingredients || '',
          Number(data.price),
          Number(data.leadDays || 3),
          data.isActive === false ? 0 : 1,
          Number(data.sortOrder || 0),
        ],
      );
      const productId = res.insertId;
      for (let i = 0; i < uploadedImages.length; i++) {
        await conn.query(
          `INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
           VALUES (?, ?, ?, ?, ?)`,
          [productId, uploadedImages[i].filePath, data.title, i, i === 0 ? 1 : 0],
        );
      }
      await conn.commit();
      return this.getProductById(productId);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async updateProduct(id, data, adminId) {
    const existing = await this.getProductById(id);
    if (!existing) return null;

    await this.pool.query(
      `UPDATE products
       SET category_id = ?, updated_by_admin_id = ?, title = ?, description = ?, ingredients = ?,
           price = ?, lead_days = ?, is_active = ?, sort_order = ?
       WHERE id = ?`,
      [
        Number(data.categoryId ?? existing.categoryId),
        adminId,
        data.title ?? existing.title,
        data.description ?? existing.description,
        data.ingredients ?? existing.ingredients,
        Number(data.price ?? existing.price),
        Number(data.leadDays ?? existing.leadDays),
        data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
        Number(data.sortOrder ?? existing.sortOrder),
        id,
      ],
    );
    return this.getProductById(id);
  }

  async addProductImages(productId, uploadedImages = []) {
    const existing = await this.getProductById(productId);
    if (!existing) return null;
    let nextOrder = existing.images.length
      ? Math.max(...existing.images.map((i) => i.sortOrder)) + 1
      : 0;
    const hasPrimary = existing.images.some((i) => i.isPrimary);

    for (let idx = 0; idx < uploadedImages.length; idx++) {
      await this.pool.query(
        `INSERT INTO product_images (product_id, file_path, alt_text, sort_order, is_primary)
         VALUES (?, ?, ?, ?, ?)`,
        [productId, uploadedImages[idx].filePath, existing.title, nextOrder++, !hasPrimary && idx === 0 ? 1 : 0],
      );
    }
    return this.getProductById(productId);
  }

  async deleteProductImage(productId, imageId) {
    const [rows] = await this.pool.query(
      'SELECT id, file_path AS filePath FROM product_images WHERE id = ? AND product_id = ?',
      [imageId, productId],
    );
    if (!rows.length) return null;
    await this.pool.query('DELETE FROM product_images WHERE id = ?', [imageId]);
    const updated = await this.getProductById(productId);
    if (updated && updated.images.length && !updated.images.some((i) => i.isPrimary)) {
      await this.pool.query('UPDATE product_images SET is_primary = 1 WHERE id = ?', [updated.images[0].id]);
    }
    return { removedFilePath: rows[0].filePath, product: await this.getProductById(productId) };
  }

  async reorderProductImages(productId, orderedImageIds) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      for (let i = 0; i < orderedImageIds.length; i++) {
        await conn.query(
          'UPDATE product_images SET sort_order = ?, is_primary = ? WHERE id = ? AND product_id = ?',
          [i, i === 0 ? 1 : 0, Number(orderedImageIds[i]), productId],
        );
      }
      await conn.commit();
      return this.getProductById(productId);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async createOrder({ customer, items = [], customSpec = null, desiredDate, meetingNote = '' }) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();

      // Upsert customer by phone (no registration friction)
      const telegramChatId = customer.telegramChatId ? String(customer.telegramChatId) : null;
      const [existingCustomers] = await conn.query(
        'SELECT id FROM customers WHERE phone = ? LIMIT 1',
        [customer.phone],
      );
      let customerId;
      if (existingCustomers.length) {
        customerId = existingCustomers[0].id;
        await conn.query(
          `UPDATE customers
           SET full_name = ?,
               telegram_username = COALESCE(?, telegram_username),
               telegram_chat_id = COALESCE(?, telegram_chat_id)
           WHERE id = ?`,
          [customer.fullName, customer.telegramUsername || null, telegramChatId, customerId],
        );
      } else {
        const [custRes] = await conn.query(
          'INSERT INTO customers (full_name, phone, telegram_username, telegram_chat_id) VALUES (?, ?, ?, ?)',
          [customer.fullName, customer.phone, customer.telegramUsername || null, telegramChatId],
        );
        customerId = custRes.insertId;
      }

      // Resolve item prices from authoritative catalog
      const resolvedItems = [];
      let estimatedPrice = 0;
      let requiredLeadDays = 3;
      for (const item of items) {
        const [prodRows] = await conn.query(
          'SELECT id, title, price, lead_days FROM products WHERE id = ? AND is_active = 1 LIMIT 1',
          [Number(item.productId)],
        );
        if (!prodRows.length) {
          throw new Error('Один или несколько выбранных товаров недоступны. Обновите корзину и попробуйте снова.');
        }
        const qty = Math.max(1, Math.trunc(Number(item.quantity || 1)));
        const unitPrice = Number(prodRows[0].price);
        requiredLeadDays = Math.max(requiredLeadDays, Number(prodRows[0].lead_days || 3));
        estimatedPrice += unitPrice * qty;
        resolvedItems.push({ productId: prodRows[0].id, title: prodRows[0].title, quantity: qty, unitPrice });
      }

      const dateCheck = validateLeadDate(desiredDate, requiredLeadDays);
      if (!dateCheck.valid) {
        throw new Error(dateCheck.message);
      }

      const orderType =
        resolvedItems.length && customSpec ? 'mixed' : customSpec ? 'custom' : 'ready';
      const { orderNumber, accessToken } = generateOrderIdentifiers();

      const [ordRes] = await conn.query(
        `INSERT INTO orders (order_number, access_token, customer_id, order_type, status, estimated_price, desired_date, meeting_note)
         VALUES (?, ?, ?, ?, 'new', ?, ?, ?)`,
        [
          orderNumber,
          accessToken,
          customerId,
          orderType,
          estimatedPrice > 0 ? estimatedPrice : null,
          desiredDate,
          meetingNote || null,
        ],
      );
      const orderId = ordRes.insertId;

      for (const item of resolvedItems) {
        await conn.query(
          'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
          [orderId, item.productId, item.quantity, item.unitPrice],
        );
      }

      if (customSpec) {
        await conn.query(
          `INSERT INTO custom_order_specs
           (order_id, product_kind, size_option, flavor_profile, color_palette, gingerbread_text, occasion, budget_range, reference_image_path, wishes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            customSpec.productKind || 'zephyr',
            customSpec.sizeOption || null,
            customSpec.flavorProfile || null,
            customSpec.colorPalette || null,
            customSpec.gingerbreadText || null,
            customSpec.occasion || null,
            customSpec.budgetRange || null,
            customSpec.referenceImagePath || null,
            customSpec.wishes || null,
          ],
        );
      }

      await conn.commit();
      const createdOrder = await this.getOrderByNumber(orderNumber, accessToken);
      if (createdOrder) emitOrderUpdated(createdOrder);
      return createdOrder;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async attachTelegramMessageId(orderId, tgMessageId) {
    await this.pool.query('UPDATE orders SET tg_message_id = ? WHERE id = ?', [tgMessageId, orderId]);
  }

  async getCustomerTelegramChatIdByOrderId(orderId) {
    const [rows] = await this.pool.query(
      `SELECT c.telegram_chat_id AS chatId
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ? LIMIT 1`,
      [orderId],
    );
    if (!rows.length || rows[0].chatId === null || rows[0].chatId === undefined) return null;
    return String(rows[0].chatId);
  }

  async getOrderById(orderId) {
    const [rows] = await this.pool.query('SELECT order_number AS orderNumber FROM orders WHERE id = ? LIMIT 1', [orderId]);
    if (!rows.length) return null;
    return this.getOrderByNumber(rows[0].orderNumber);
  }

  async getOrderByNumber(orderNumber, accessToken = null) {
    const [rows] = await this.pool.query(
      `SELECT o.*, c.full_name AS customerName, c.phone AS customerPhone, c.telegram_username AS customerTelegram
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       WHERE o.order_number = ? LIMIT 1`,
      [orderNumber],
    );
    if (!rows.length) return null;
    const ord = rows[0];
    if (accessToken && ord.access_token !== accessToken) return null;

    const [items] = await this.pool.query(
      `SELECT oi.id, oi.product_id AS productId, p.title, oi.quantity, oi.unit_price AS unitPrice
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?`,
      [ord.id],
    );
    const [customs] = await this.pool.query(
      `SELECT product_kind AS productKind, size_option AS sizeOption, flavor_profile AS flavorProfile,
              color_palette AS colorPalette, gingerbread_text AS gingerbreadText, occasion,
              budget_range AS budgetRange, reference_image_path AS referenceImagePath, wishes
       FROM custom_order_specs WHERE order_id = ? LIMIT 1`,
      [ord.id],
    );

    return {
      id: Number(ord.id),
      orderNumber: ord.order_number,
      accessToken: ord.access_token,
      orderType: ord.order_type,
      status: ord.status,
      estimatedPrice: ord.estimated_price !== null ? Number(ord.estimated_price) : null,
      desiredDate: ord.desired_date instanceof Date ? ord.desired_date.toISOString().slice(0, 10) : String(ord.desired_date).slice(0, 10),
      meetingNote: ord.meeting_note || '',
      tgMessageId: ord.tg_message_id,
      createdAt: ord.created_at,
      updatedAt: ord.updated_at,
      customer: {
        fullName: ord.customerName,
        phone: ord.customerPhone,
        telegramUsername: ord.customerTelegram || '',
      },
      items: items.map((it) => ({ ...it, unitPrice: Number(it.unitPrice) })),
      customSpec: customs[0] || null,
    };
  }

  async listOrders() {
    const [rows] = await this.pool.query(
      'SELECT order_number AS orderNumber FROM orders ORDER BY created_at DESC, id DESC',
    );
    const detailed = [];
    for (const r of rows) {
      const full = await this.getOrderByNumber(r.orderNumber);
      if (full) detailed.push(full);
    }
    return detailed;
  }

  async listActiveOrdersByPhone(phone) {
    const [rows] = await this.pool.query(
      `SELECT o.order_number AS orderNumber, c.phone AS customerPhone
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       WHERE o.status <> 'completed'
       ORDER BY o.created_at DESC, o.id DESC`,
    );
    const detailed = [];
    for (const r of rows) {
      if (!phonesMatch(r.customerPhone, phone)) continue;
      const full = await this.getOrderByNumber(r.orderNumber);
      if (full) detailed.push(full);
    }
    return detailed;
  }

  async updateOrderStatus(orderId, status) {
    await this.pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
    const [rows] = await this.pool.query('SELECT order_number AS orderNumber FROM orders WHERE id = ?', [orderId]);
    if (!rows.length) return null;
    const updated = await this.getOrderByNumber(rows[0].orderNumber);
    if (updated) emitOrderUpdated(updated);
    return updated;
  }
}
