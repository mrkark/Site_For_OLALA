import fs from 'node:fs';
import path from 'node:path';
import { Bot, InlineKeyboard, InputFile } from 'grammy';
import { config } from '../app/core/config.js';

const KIND_LABELS = {
  zephyr: 'Зефирный букет',
  gingerbread: 'Имбирные пряники',
  combo: 'Комбо-набор',
};

const STATUS_LABELS = {
  new: 'Новый',
  confirmed: 'Подтверждён кондитером',
  in_work: 'В работе',
  ready: 'Готов к встрече / выдаче',
  completed: 'Завершён',
  cancelled: 'Отменён',
};

export function formatTelegramOrderMessage(order) {
  const lines = [
    `🍯 Новый заказ #${order.orderNumber}`,
    `Тип: ${order.orderType === 'custom' ? 'Индивидуальный' : order.orderType === 'mixed' ? 'Готовые + Индивидуальный' : 'Готовые позиции'}`,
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
  lines.push(`📅 Желаемая дата готовности: ${order.desiredDate}`);
  if (order.meetingNote) {
    lines.push(`🤝 Встреча / комментарий: ${order.meetingNote}`);
  }
  if (order.items?.length) {
    lines.push('', '🛍 Готовые позиции:');
    for (const item of order.items) {
      lines.push(`• ${item.title} × ${item.quantity} — ${item.unitPrice * item.quantity} BYN`);
    }
  }
  if (order.estimatedPrice) {
    lines.push(`💰 Предварительная сумма (оплата лично): ${order.estimatedPrice} BYN`);
  } else {
    lines.push('💰 Стоимость: рассчитывается индивидуально (оплата лично)');
  }

  if (order.customSpec) {
    const cs = order.customSpec;
    lines.push('', `🎨 Индивидуальный запрос (${KIND_LABELS[cs.productKind] || cs.productKind}):`);
    if (cs.sizeOption) lines.push(`• Размер: ${cs.sizeOption}`);
    if (cs.flavorProfile) lines.push(`• Вкус: ${cs.flavorProfile}`);
    if (cs.colorPalette) lines.push(`• Палитра: ${cs.colorPalette}`);
    if (cs.gingerbreadText) lines.push(`• Надпись на прянике: «${cs.gingerbreadText}»`);
    if (cs.occasion) lines.push(`• Повод: ${cs.occasion}`);
    if (cs.budgetRange) lines.push(`• Бюджет: ${cs.budgetRange}`);
    if (cs.wishes) lines.push(`• Пожелания: ${cs.wishes}`);
  }

  lines.push('', `🔗 Страница статуса: ${config.appBaseUrl}/order/${order.orderNumber}?token=${order.accessToken}`);
  return lines.join('\n');
}

export function createTelegramService(repo) {
  const token = config.telegram.botToken;
  const adminChatId = config.telegram.adminChatId;
  let bot = null;

  if (token) {
    bot = new Bot(token);

    bot.command('start', async (ctx) => {
      await ctx.reply(
        `Здравствуйте! Это бот кондитерской OLALAВкусная страна.\nВаш Chat ID: ${ctx.chat.id}\nДобавьте его в TELEGRAM_ADMIN_CHAT_ID, чтобы получать заказы с сайта.`,
      );
    });

    bot.on('callback_query:data', async (ctx) => {
      const data = ctx.callbackQuery.data || '';
      const match = /^ord_status:(\d+):(confirmed|in_work|ready|completed|cancelled)$/.exec(data);
      if (!match) return ctx.answerCallbackQuery();

      const [, orderId, nextStatus] = match;
      const updated = await repo.updateOrderStatus(Number(orderId), nextStatus);
      if (!updated) {
        return ctx.answerCallbackQuery({ text: 'Заказ не найден' });
      }
      await ctx.answerCallbackQuery({ text: `Статус обновлён: ${STATUS_LABELS[nextStatus]}` });
      const text = formatTelegramOrderMessage(updated);
      try {
        if (ctx.callbackQuery.message?.caption !== undefined) {
          await ctx.editMessageCaption({ caption: text });
        } else {
          await ctx.editMessageText(text);
        }
      } catch {
        // Ignore if message text unchanged
      }
    });

    bot.start().catch((err) => {
      console.warn('[Telegram Bot] Не удалось запустить long polling:', err.message);
    });
  }

  return {
    isConfigured: Boolean(token && adminChatId),
    async notifyNewOrder(order) {
      const messageText = formatTelegramOrderMessage(order);
      if (!bot || !adminChatId) {
        return { sent: false, reason: 'telegram_not_configured', preview: messageText };
      }

      const keyboard = new InlineKeyboard()
        .text('Принять в работу', `ord_status:${order.id}:in_work`)
        .text('Готов к встрече', `ord_status:${order.id}:ready`)
        .row()
        .text('Завершён', `ord_status:${order.id}:completed`);

      try {
        let sentMsg;
        const refPath = order.customSpec?.referenceImagePath;
        if (refPath) {
          const absFile = path.join(config.paths.uploadsDir, path.basename(refPath));
          if (fs.existsSync(absFile)) {
            sentMsg = await bot.api.sendPhoto(adminChatId, new InputFile(absFile), {
              caption: messageText.slice(0, 1020),
              reply_markup: keyboard,
            });
          }
        }
        if (!sentMsg) {
          sentMsg = await bot.api.sendMessage(adminChatId, messageText, {
            reply_markup: keyboard,
          });
        }
        await repo.attachTelegramMessageId(order.id, sentMsg.message_id);
        return { sent: true, messageId: sentMsg.message_id };
      } catch (err) {
        console.error('[Telegram Bot] Ошибка отправки заказа:', err.message);
        return { sent: false, reason: err.message };
      }
    },
    async stop() {
      if (bot) await bot.stop();
    },
  };
}
