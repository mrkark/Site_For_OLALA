import fs from 'node:fs';
import path from 'node:path';
import { Bot, InlineKeyboard, InputFile } from 'grammy';
import { config } from '../app/core/config.js';

export const KIND_LABELS = {
  zephyr: 'Зефирный букет',
  gingerbread: 'Имбирные пряники',
  combo: 'Комбо-набор',
};

export const STATUS_LABELS = {
  new: 'Новый',
  confirmed: 'Подтверждён кондитером',
  in_work: 'В работе',
  ready: 'Готов к встрече / выдаче',
  completed: 'Завершён',
  cancelled: 'Отменён',
};

const ORDER_TYPE_LABELS = {
  ready: 'Готовые позиции',
  custom: 'Индивидуальный',
  mixed: 'Готовые + Индивидуальный',
};

const CONTACTS = {
  phoneDisplay: '+375 (29) 639-97-89',
  instagramHandle: '@olala_vkusnaya_strana',
  instagramUrl: 'https://www.instagram.com/olala_vkusnaya_strana/',
};

const ADMIN_CALLBACK_PATTERN = /^(adm_orders|ord_view:\d+|ord_status:\d+:(confirmed|in_work|ready|completed|cancelled))$/;

export function parseAdminChatIds(raw) {
  return String(raw || '')
    .split(/[,\s;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString('ru-RU')} BYN`;
}

function formatDateRu(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export function formatTelegramOrderMessage(order, appBaseUrl = config.appBaseUrl) {
  const lines = [
    order.status === 'new' ? `🍯 Новый заказ #${order.orderNumber}` : `🍯 Заказ #${order.orderNumber}`,
    `Тип: ${ORDER_TYPE_LABELS[order.orderType] || order.orderType}`,
    `Статус: ${STATUS_LABELS[order.status] || order.status}`,
    '',
    `👤 Клиент: ${order.customer.fullName}`,
    `📞 Телефон: ${order.customer.phone}`,
  ];
  if (order.customer.telegramUsername) {
    const uname = order.customer.telegramUsername.startsWith('@')
      ? order.customer.telegramUsername
      : `@${order.customer.telegramUsername}`;
    lines.push(`✈️ Telegram: ${uname}`);
  }
  lines.push(`📅 Желаемая дата готовности: ${formatDateRu(order.desiredDate)}`);
  if (order.meetingNote) {
    lines.push(`🤝 Встреча / комментарий: ${order.meetingNote}`);
  }
  if (order.items?.length) {
    lines.push('', '🛍 Готовые позиции:');
    for (const item of order.items) {
      lines.push(`• ${item.title} × ${item.quantity} — ${formatPrice(item.unitPrice * item.quantity)}`);
    }
  }
  if (order.estimatedPrice) {
    lines.push(`💰 Предварительная сумма (оплата лично): ${formatPrice(order.estimatedPrice)}`);
  } else {
    lines.push('💰 Стоимость: рассчитывается индивидуально (оплата лично)');
  }

  if (order.customSpec) {
    const cs = order.customSpec;
    lines.push('', `🎨 Индивидуальный заказ (${KIND_LABELS[cs.productKind] || cs.productKind}):`);
    if (cs.sizeOption) lines.push(`• Размер: ${cs.sizeOption}`);
    if (cs.flavorProfile) lines.push(`• Вкус: ${cs.flavorProfile}`);
    if (cs.colorPalette) lines.push(`• Палитра: ${cs.colorPalette}`);
    if (cs.gingerbreadText) lines.push(`• Надпись на прянике: «${cs.gingerbreadText}»`);
    if (cs.occasion) lines.push(`• Повод: ${cs.occasion}`);
    if (cs.budgetRange) lines.push(`• Бюджет: ${cs.budgetRange}`);
    if (cs.wishes) lines.push(`• Пожелания: ${cs.wishes}`);
  }

  lines.push(
    '',
    `🔗 Страница статуса: ${appBaseUrl}/order/${order.orderNumber}?token=${order.accessToken}`,
  );
  return lines.join('\n');
}

export function buildAdminStatusKeyboard(orderId) {
  return new InlineKeyboard()
    .text('✅ Подтвердить', `ord_status:${orderId}:confirmed`)
    .text('👩‍🍳 В работу', `ord_status:${orderId}:in_work`)
    .row()
    .text('🎁 Готов к выдаче', `ord_status:${orderId}:ready`)
    .text('🏁 Завершён', `ord_status:${orderId}:completed`)
    .row()
    .text('❌ Отменить заказ', `ord_status:${orderId}:cancelled`);
}

function buildAdminMenuKeyboard() {
  return new InlineKeyboard().text('📋 Последние заказы', 'adm_orders');
}

function buildOrderActionsKeyboard(order) {
  if (order.status === 'completed' || order.status === 'cancelled') {
    return buildAdminMenuKeyboard();
  }
  return buildAdminStatusKeyboard(order.id);
}

function buildAccessDeniedText() {
  return [
    'Это служебный бот кондитерской OLALAВкусная страна.',
    'Доступ к нему есть только у кондитера.',
    '',
    'Чтобы оформить заказ, воспользуйтесь сайтом или свяжитесь с нами:',
    `📞 ${CONTACTS.phoneDisplay}`,
    `📸 Instagram: ${CONTACTS.instagramHandle}`,
  ].join('\n');
}

function buildAdminStartText(chatId) {
  return [
    '👩‍🍳 Панель кондитера OLALAВкусная страна',
    '',
    `Ваш Chat ID: ${chatId}`,
    'Новые заказы с сайта приходят сюда автоматически. Кнопки под заказом меняют статус.',
    '',
    'Команды: /orders — последние заказы.',
  ].join('\n');
}

function shortOrderLine(order) {
  const sum = order.estimatedPrice ? ` · ${formatPrice(order.estimatedPrice)}` : '';
  return `#${order.orderNumber} · ${STATUS_LABELS[order.status] || order.status} · ${order.customer.fullName} · ${formatDateRu(order.desiredDate)}${sum}`;
}

async function editOrSend(ctx, text, keyboard) {
  try {
    if (ctx.callbackQuery) {
      await ctx.editMessageText(text, { reply_markup: keyboard });
      return;
    }
  } catch (err) {
    const message = String(err?.message || '');
    if (message.includes('message is not modified')) return;
  }
  try {
    await ctx.reply(text, { reply_markup: keyboard });
  } catch (err) {
    console.error('[Telegram Bot] Не удалось отредактировать/отправить сообщение:', err.message);
  }
}

/**
 * Admin-only Telegram bot for the confectioner:
 *  - sends every new website order to the confectioner's admin chat(s);
 *  - shows recent orders and lets the admin move them through statuses.
 * Regular Telegram users have no access to order data or actions.
 */
export function createOrderBot({
  repo,
  token,
  adminChatIds = [],
  appBaseUrl = config.appBaseUrl,
  uploadsDir = config.paths.uploadsDir,
}) {
  const bot = new Bot(token);
  const adminSet = new Set(adminChatIds.map(String));
  const isAdmin = (chatId) => adminSet.has(String(chatId));

  bot.catch((err) => {
    console.error('[Telegram Bot] Ошибка обработчика:', err?.message || err);
  });

  async function notifyNewOrder(order) {
    const messageText = formatTelegramOrderMessage(order, appBaseUrl);
    if (!adminChatIds.length) {
      return { sent: false, reason: 'telegram_not_configured', preview: messageText };
    }
    const keyboard = buildOrderActionsKeyboard(order);
    let sentAny = false;
    let firstMessageId = null;
    const errors = [];

    for (const chatId of adminChatIds) {
      try {
        let sentMsg = null;
        const refPath = order.customSpec?.referenceImagePath;
        if (refPath) {
          const absFile = path.join(uploadsDir, path.basename(refPath));
          if (fs.existsSync(absFile)) {
            if (messageText.length <= 1024) {
              sentMsg = await bot.api.sendPhoto(chatId, new InputFile(absFile), {
                caption: messageText,
                reply_markup: keyboard,
              });
            } else {
              await bot.api.sendPhoto(chatId, new InputFile(absFile), {
                caption: `🖼 Референс к заказу #${order.orderNumber}`,
              });
            }
          }
        }
        if (!sentMsg) {
          sentMsg = await bot.api.sendMessage(chatId, messageText, { reply_markup: keyboard });
        }
        sentAny = true;
        if (!firstMessageId) firstMessageId = sentMsg.message_id;
      } catch (err) {
        errors.push(err.message);
        console.error(`[Telegram Bot] Ошибка отправки заказа в чат ${chatId}:`, err.message);
      }
    }

    if (!sentAny) {
      return { sent: false, reason: errors.join('; ') || 'send_failed' };
    }
    if (firstMessageId) {
      try {
        await repo.attachTelegramMessageId(order.id, firstMessageId);
      } catch (err) {
        console.warn('[Telegram Bot] Не удалось сохранить tg_message_id:', err.message);
      }
    }
    return { sent: true, messageId: firstMessageId };
  }

  async function buildOrdersListView() {
    const orders = await repo.listOrders();
    if (!orders.length) {
      return { text: '📋 Заказов пока нет.', keyboard: buildAdminMenuKeyboard() };
    }
    const recent = orders.slice(0, 10);
    const text = ['📋 Последние заказы:', '', ...recent.map(shortOrderLine)].join('\n');
    const keyboard = new InlineKeyboard();
    recent.forEach((order) => {
      keyboard
        .text(`#${order.orderNumber} · ${STATUS_LABELS[order.status] || order.status}`, `ord_view:${order.id}`)
        .row();
    });
    keyboard.text('🔄 Обновить', 'adm_orders');
    return { text, keyboard };
  }

  bot.command('start', async (ctx) => {
    const chatId = ctx.chat.id;
    if (!adminChatIds.length) {
      await ctx.reply(
        `Бот кондитерской OLALAВкусная страна ещё не настроен.\nВаш Chat ID: ${chatId}\nДобавьте его в TELEGRAM_ADMIN_CHAT_ID в backend/.env и перезапустите сервер.`,
      );
      return;
    }
    if (!isAdmin(chatId)) {
      await ctx.reply(buildAccessDeniedText());
      return;
    }
    await ctx.reply(buildAdminStartText(chatId), { reply_markup: buildAdminMenuKeyboard() });
  });

  bot.command('orders', async (ctx) => {
    if (!isAdmin(ctx.chat.id)) {
      await ctx.reply(buildAccessDeniedText());
      return;
    }
    const view = await buildOrdersListView();
    await ctx.reply(view.text, { reply_markup: view.keyboard });
  });

  bot.on('callback_query:data', async (ctx) => {
    const data = ctx.callbackQuery.data || '';
    const chatId = ctx.chat?.id ?? ctx.from?.id;

    if (!isAdmin(chatId)) {
      await ctx.answerCallbackQuery({ text: 'Доступ только для кондитера', show_alert: true });
      return;
    }

    if (!ADMIN_CALLBACK_PATTERN.test(data)) {
      await ctx.answerCallbackQuery();
      return;
    }

    try {
      if (data === 'adm_orders') {
        await ctx.answerCallbackQuery();
        const view = await buildOrdersListView();
        await editOrSend(ctx, view.text, view.keyboard);
        return;
      }

      const viewMatch = /^ord_view:(\d+)$/.exec(data);
      if (viewMatch) {
        await ctx.answerCallbackQuery();
        const order = await repo.getOrderById(Number(viewMatch[1]));
        if (!order) {
          await ctx.reply('Заказ не найден.');
          return;
        }
        await ctx.reply(formatTelegramOrderMessage(order, appBaseUrl), {
          reply_markup: buildOrderActionsKeyboard(order),
        });
        return;
      }

      const statusMatch = /^ord_status:(\d+):(confirmed|in_work|ready|completed|cancelled)$/.exec(data);
      if (!statusMatch) {
        await ctx.answerCallbackQuery();
        return;
      }
      const [, orderId, nextStatus] = statusMatch;
      const existing = await repo.getOrderById(Number(orderId));
      if (!existing) {
        await ctx.answerCallbackQuery({ text: 'Заказ не найден', show_alert: true });
        return;
      }
      if (existing.status === 'completed' || existing.status === 'cancelled') {
        const label = existing.status === 'completed' ? 'Заказ уже завершён и закрыт' : 'Заказ уже отменён';
        await ctx.answerCallbackQuery({ text: label, show_alert: true });
        return;
      }
      const updated = await repo.updateOrderStatus(Number(orderId), nextStatus);
      if (!updated) {
        await ctx.answerCallbackQuery({ text: 'Заказ не найден', show_alert: true });
        return;
      }
      await ctx.answerCallbackQuery({ text: `Статус обновлён: ${STATUS_LABELS[nextStatus]}` });
      const text = formatTelegramOrderMessage(updated, appBaseUrl);
      try {
        if (ctx.callbackQuery.message?.caption !== undefined) {
          await ctx.editMessageCaption({ caption: text, reply_markup: buildOrderActionsKeyboard(updated) });
        } else {
          await ctx.editMessageText(text, { reply_markup: buildOrderActionsKeyboard(updated) });
        }
      } catch {
        // Ignore "message is not modified" and similar Telegram errors
      }
    } catch (err) {
      console.error('[Telegram Bot] Ошибка callback:', err?.message || err);
      try {
        await ctx.answerCallbackQuery({ text: 'Произошла ошибка, попробуйте ещё раз', show_alert: true });
      } catch {
        // ignore
      }
    }
  });

  bot.on('message:text', async (ctx) => {
    if (!isAdmin(ctx.chat.id)) {
      await ctx.reply(buildAccessDeniedText());
      return;
    }
    await ctx.reply('Используйте /orders, чтобы посмотреть последние заказы, или /start — для панели кондитера.');
  });

  return { bot, notifyNewOrder, adminChatIds };
}

export function createTelegramService(repo, { disabled = false } = {}) {
  const token = config.telegram.botToken;
  const adminChatIds = parseAdminChatIds(config.telegram.adminChatId);
  let bot = null;
  let notifyImpl = null;

  if (token && !disabled) {
    const built = createOrderBot({
      repo,
      token,
      adminChatIds,
      appBaseUrl: config.appBaseUrl,
      uploadsDir: config.paths.uploadsDir,
    });
    bot = built.bot;
    notifyImpl = built.notifyNewOrder;

    bot.start().catch((err) => {
      console.warn('[Telegram Bot] Не удалось запустить long polling:', err.message);
    });
  }

  return {
    isConfigured: Boolean(!disabled && token && adminChatIds.length),
    get bot() {
      return bot;
    },
    async notifyNewOrder(order) {
      if (!bot) {
        return {
          sent: false,
          reason: disabled ? 'telegram_disabled' : 'telegram_not_configured',
          preview: formatTelegramOrderMessage(order, config.appBaseUrl),
        };
      }
      return notifyImpl(order);
    },
    async stop() {
      if (bot) {
        try {
          await bot.stop();
        } catch {
          // bot might not be running (e.g. failed to start)
        }
      }
    },
  };
}
