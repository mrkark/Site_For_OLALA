import { Router } from 'express';
import { uploadMiddleware, toPublicUploadUrl } from '../services/uploadService.js';
import { validateLeadDate, phonesMatch } from '../services/mappers.js';
import { orderEvents } from '../services/orderEvents.js';

function isValidPhone(phone) {
  if (!/^[+\d\s()\-]+$/.test(phone)) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function sanitizePublicOrder(order) {
  const { accessToken: _accessToken, ...publicOrder } = order;
  return publicOrder;
}

function createSseSession(req, res) {
  res.status(200);
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  res.write(': connected\n\n');

  const heartbeat = setInterval(() => {
    if (!res.writableEnded) {
      try {
        res.write(': ping\n\n');
      } catch {
        // ignore write errors on closing connections
      }
    }
  }, 25000);
  heartbeat.unref?.();

  const cleanups = [];
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    for (const fn of cleanups) {
      try {
        fn();
      } catch {
        // ignore cleanup errors
      }
    }
    cleanups.length = 0;
    try {
      if (!res.writableEnded) res.end();
    } catch {
      // ignore
    }
  };
  req.on('close', close);
  res.on('close', close);

  return {
    send(event, payload) {
      if (closed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    },
    onCleanup(fn) {
      if (closed) fn();
      else cleanups.push(fn);
    },
  };
}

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
        if (fullName.length > 120) {
          return res.status(400).json({ error: 'Имя слишком длинное (максимум 120 символов)' });
        }
        if (!isValidPhone(phone)) {
          return res.status(400).json({ error: 'Укажите корректный номер телефона, например +375 (29) 639-97-89' });
        }

        const dateCheck = validateLeadDate(desiredDate, 3);
        if (!dateCheck.valid) {
          return res.status(400).json({ error: dateCheck.message });
        }

        let items = [];
        if (body.items) {
          try {
            items = typeof body.items === 'string' ? JSON.parse(body.items) : body.items;
          } catch {
            return res.status(400).json({ error: 'Некорректный формат списка товаров' });
          }
          if (!Array.isArray(items)) items = [];
        }

        items = items.map((item) => ({
          productId: Number(item?.productId),
          quantity: Math.trunc(Number(item?.quantity ?? 1)),
        }));
        if (items.some((it) => !Number.isInteger(it.productId) || it.productId <= 0)) {
          return res.status(400).json({ error: 'Некорректный товар в корзине' });
        }
        if (items.some((it) => !Number.isInteger(it.quantity) || it.quantity < 1 || it.quantity > 99)) {
          return res.status(400).json({ error: 'Количество товара должно быть от 1 до 99 шт.' });
        }

        let customSpec = null;
        if (body.customSpec) {
          try {
            customSpec = typeof body.customSpec === 'string' ? JSON.parse(body.customSpec) : body.customSpec;
          } catch {
            return res.status(400).json({ error: 'Некорректный формат индивидуального заказа' });
          }
          if (!customSpec || typeof customSpec !== 'object') customSpec = null;
        }
        if (customSpec) {
          const allowedKinds = new Set(['zephyr', 'gingerbread', 'combo']);
          if (!customSpec.productKind) customSpec.productKind = 'zephyr';
          if (!allowedKinds.has(customSpec.productKind)) {
            return res.status(400).json({ error: 'Недопустимый тип индивидуального заказа' });
          }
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

  // Публичная проверка статуса по телефону клиента: возвращает все его заказы, кроме завершённых
  router.post('/orders/track', async (req, res, next) => {
    try {
      const phone = String(req.body?.phone || '').trim();
      if (!phone) {
        return res.status(400).json({ error: 'Укажите номер телефона, который вы указывали при оформлении' });
      }
      if (!isValidPhone(phone)) {
        return res.status(400).json({ error: 'Укажите корректный номер телефона, например +375 (29) 639-97-89' });
      }

      const orders = await repo.listActiveOrdersByPhone(phone);
      if (!orders.length) {
        return res.status(404).json({
          error: 'Активных заказов с таким номером телефона не найдено. Возможно, заказ уже завершён или номер указан другой.',
        });
      }
      // Не отдаём секретные токены доступа при поиске только по телефону
      return res.json({ orders: orders.map(sanitizePublicOrder) });
    } catch (err) {
      next(err);
    }
  });

  // SSE-поток для страницы «Статус заказа»: мгновенные обновления всех активных заказов по телефону
  router.get('/orders/stream', async (req, res, next) => {
    try {
      const phone = String(req.query.phone || '').trim();
      if (!phone || !isValidPhone(phone)) {
        return res.status(400).json({ error: 'Укажите корректный номер телефона' });
      }

      const sse = createSseSession(req, res);
      const sendOrders = async () => {
        const orders = await repo.listActiveOrdersByPhone(phone);
        sse.send('orders', { orders: orders.map(sanitizePublicOrder) });
      };
      const handler = async (updatedOrder) => {
        if (!phonesMatch(updatedOrder?.customer?.phone, phone)) return;
        try {
          await sendOrders();
        } catch (err) {
          console.error('[SSE] Ошибка обновления заказов по телефону:', err.message);
        }
      };

      orderEvents.on('order:updated', handler);
      sse.onCleanup(() => orderEvents.off('order:updated', handler));

      await sendOrders();
      return undefined;
    } catch (err) {
      next(err);
    }
  });

  // SSE-поток для прямой ссылки на заказ (по номеру и токену)
  router.get('/orders/:orderNumber/stream', async (req, res, next) => {
    try {
      const token = String(req.query.token || '');
      if (!token) {
        return res.status(403).json({ error: 'Требуется токен доступа к заказу' });
      }
      const initialOrder = await repo.getOrderByNumber(req.params.orderNumber, token);
      if (!initialOrder) {
        return res.status(404).json({ error: 'Заказ не найден или неверный токен' });
      }

      const sse = createSseSession(req, res);
      sse.send('order', { order: sanitizePublicOrder(initialOrder) });

      const channel = `order:${initialOrder.orderNumber}`;
      const handler = (updatedOrder) => {
        if (updatedOrder.orderNumber === initialOrder.orderNumber) {
          sse.send('order', { order: sanitizePublicOrder(updatedOrder) });
        }
      };
      orderEvents.on(channel, handler);
      sse.onCleanup(() => orderEvents.off(channel, handler));
      return undefined;
    } catch (err) {
      next(err);
    }
  });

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
