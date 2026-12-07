import { Router } from 'express';
import { uploadMiddleware, toPublicUploadUrl } from '../services/uploadService.js';
import { validateLeadDate } from '../services/mappers.js';

export function createPublicRouter(repo, telegramService, dbMode) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      brand: 'OLALAВкусная страна',
      dbMode,
      telegramConfigured: telegramService.isConfigured,
    });
  });

  router.get('/catalog', async (req, res, next) => {
    try {
      const category = req.query.category ? String(req.query.category) : null;
      const [categories, products] = await Promise.all([
        repo.listCategories(),
        repo.listProducts({ includeInactive: false, categorySlug: category }),
      ]);
      res.json({ categories, products });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/orders',
    uploadMiddleware.single('referenceImage'),
    async (req, res, next) => {
      try {
        const body = req.body || {};
        const fullName = String(body.fullName || '').trim();
        const phone = String(body.phone || '').trim();
        const telegramUsername = String(body.telegramUsername || '').trim();
        const desiredDate = String(body.desiredDate || '').trim();
        const meetingNote = String(body.meetingNote || '').trim();

        if (!fullName || !phone) {
          return res.status(400).json({ error: 'Укажите ваше имя и номер телефона для связи' });
        }

        const dateCheck = validateLeadDate(desiredDate, 3);
        if (!dateCheck.valid) {
          return res.status(400).json({ error: dateCheck.message });
        }

        let items = [];
        if (body.items) {
          items = typeof body.items === 'string' ? JSON.parse(body.items) : body.items;
          if (!Array.isArray(items)) items = [];
        }

        let customSpec = null;
        if (body.customSpec) {
          customSpec = typeof body.customSpec === 'string' ? JSON.parse(body.customSpec) : body.customSpec;
        }
        if (req.file) {
          customSpec = customSpec || { productKind: 'zephyr' };
          customSpec.referenceImagePath = toPublicUploadUrl(req.file.filename);
        }

        if (!items.length && !customSpec) {
          return res.status(400).json({
            error: 'Выберите готовый набор из каталога или заполните заявку на индивидуальный заказ',
          });
        }

        const order = await repo.createOrder({
          customer: { fullName, phone, telegramUsername },
          items,
          customSpec,
          desiredDate,
          meetingNote,
        });

        const tgResult = await telegramService.notifyNewOrder(order);

        return res.status(201).json({
          order,
          telegram: tgResult,
          trackingUrl: `/order/${order.orderNumber}?token=${order.accessToken}`,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/orders/:orderNumber', async (req, res, next) => {
    try {
      const token = String(req.query.token || '');
      if (!token) {
        return res.status(403).json({ error: 'Требуется токен доступа к заказу' });
      }
      const order = await repo.getOrderByNumber(req.params.orderNumber, token);
      if (!order) {
        return res.status(404).json({ error: 'Заказ не найден или неверный токен' });
      }
      return res.json({ order });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
