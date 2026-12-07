import { Router } from 'express';
import { requireAdminAuth, signAdminToken, verifyPassword } from '../core/auth.js';
import { uploadMiddleware, toPublicUploadUrl } from '../services/uploadService.js';

export function createAdminRouter(repo) {
  const router = Router();

  router.post('/login', async (req, res, next) => {
    try {
      const login = String(req.body?.login || '').trim();
      const password = String(req.body?.password || '');
      if (!login || !password) {
        return res.status(400).json({ error: 'Введите логин и пароль' });
      }
      const admin = await repo.getAdminByLogin(login);
      if (!admin || !admin.isActive) {
        return res.status(401).json({ error: 'Неверный логин или пароль' });
      }
      const valid = await verifyPassword(password, admin.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Неверный логин или пароль' });
      }
      const token = signAdminToken(admin);
      return res.json({
        token,
        admin: { id: admin.id, login: admin.login, fullName: admin.fullName },
      });
    } catch (err) {
      next(err);
    }
  });

  router.use(requireAdminAuth);

  router.get('/me', (req, res) => {
    res.json({ admin: req.admin });
  });

  router.get('/products', async (_req, res, next) => {
    try {
      const [categories, products] = await Promise.all([
        repo.listCategories(),
        repo.listProducts({ includeInactive: true }),
      ]);
      res.json({ categories, products });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/products',
    uploadMiddleware.array('images', 10),
    async (req, res, next) => {
      try {
        const { title, price, categoryId, description, ingredients, leadDays, isActive } = req.body || {};
        if (!title || price === undefined || !categoryId) {
          return res.status(400).json({ error: 'Укажите название, категорию и стоимость товара' });
        }
        const uploaded = (req.files || []).map((f) => ({ filePath: toPublicUploadUrl(f.filename) }));
        const created = await repo.createProduct(
          {
            title: String(title).trim(),
            price: Number(price),
            categoryId: Number(categoryId),
            description: description ? String(description) : '',
            ingredients: ingredients ? String(ingredients) : '',
            leadDays: leadDays ? Number(leadDays) : 3,
            isActive: isActive === 'false' || isActive === false ? false : true,
          },
          req.admin.id,
          uploaded,
        );
        return res.status(201).json({ product: created });
      } catch (err) {
        next(err);
      }
    },
  );

  router.put('/products/:id', async (req, res, next) => {
    try {
      const updated = await repo.updateProduct(Number(req.params.id), req.body || {}, req.admin.id);
      if (!updated) {
        return res.status(404).json({ error: 'Товар не найден' });
      }
      return res.json({ product: updated });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/products/:id/images',
    uploadMiddleware.array('images', 10),
    async (req, res, next) => {
      try {
        const files = req.files || [];
        if (!files.length) {
          return res.status(400).json({ error: 'Выберите хотя бы одно изображение' });
        }
        const uploaded = files.map((f) => ({ filePath: toPublicUploadUrl(f.filename) }));
        const product = await repo.addProductImages(Number(req.params.id), uploaded);
        if (!product) {
          return res.status(404).json({ error: 'Товар не найден' });
        }
        return res.json({ product });
      } catch (err) {
        next(err);
      }
    },
  );

  router.patch('/products/:id/images/reorder', async (req, res, next) => {
    try {
      const orderedIds = req.body?.orderedImageIds;
      if (!Array.isArray(orderedIds)) {
        return res.status(400).json({ error: 'Ожидается массив orderedImageIds' });
      }
      const product = await repo.reorderProductImages(Number(req.params.id), orderedIds);
      return res.json({ product });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/products/:id/images/:imageId', async (req, res, next) => {
    try {
      const result = await repo.deleteProductImage(Number(req.params.id), Number(req.params.imageId));
      if (!result) {
        return res.status(404).json({ error: 'Изображение не найдено' });
      }
      return res.json({ product: result.product });
    } catch (err) {
      next(err);
    }
  });

  router.get('/orders', async (_req, res, next) => {
    try {
      const orders = await repo.listOrders();
      res.json({ orders });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/orders/:id/status', async (req, res, next) => {
    try {
      const allowed = new Set(['new', 'confirmed', 'in_work', 'ready', 'completed', 'cancelled']);
      const status = String(req.body?.status || '');
      if (!allowed.has(status)) {
        return res.status(400).json({ error: 'Недопустимый статус заказа' });
      }
      const order = await repo.updateOrderStatus(Number(req.params.id), status);
      if (!order) {
        return res.status(404).json({ error: 'Заказ не найден' });
      }
      return res.json({ order });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
