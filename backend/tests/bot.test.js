import test from 'node:test';
import assert from 'node:assert/strict';
import { DemoRepository } from '../app/services/demoRepository.js';
import { createOrderBot, parseAdminChatIds, formatTelegramOrderMessage } from '../bot/telegramBot.js';
import { formatLocalDate } from '../app/services/mappers.js';

const ADMIN_USER = { id: 900, is_bot: false, first_name: 'Ольга' };
const ADMIN_CHAT = { id: 900, type: 'private', first_name: 'Ольга' };
const STRANGER_USER = { id: 555, is_bot: false, first_name: 'Гость', username: 'guest_user' };
const STRANGER_CHAT = { id: 555, type: 'private', first_name: 'Гость' };

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return formatLocalDate(d);
}

function createMockBotEnv(repo) {
  const { bot, notifyNewOrder, adminChatIds } = createOrderBot({
    repo,
    token: '123456:TEST_TOKEN',
    adminChatIds: ['900'],
    appBaseUrl: 'http://localhost:3001',
    uploadsDir: './storage/uploads',
  });
  bot.botInfo = {
    id: 1,
    is_bot: true,
    first_name: 'Test',
    username: 'olala_test_bot',
    can_join_groups: true,
    can_read_all_group_messages: false,
    supports_inline_queries: false,
  };

  const calls = [];
  let msgId = 1000;
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload });
    if (method === 'sendMessage' || method === 'editMessageText') {
      msgId += 1;
      const chatId = Number(payload.chat_id ?? payload.chat?.id ?? 0);
      return {
        ok: true,
        result: {
          message_id: msgId,
          date: Math.floor(Date.now() / 1000),
          chat: { id: chatId, type: 'private' },
          text: payload.text || '',
        },
      };
    }
    if (method === 'answerCallbackQuery') return { ok: true, result: true };
    if (method === 'getMe') return { ok: true, result: bot.botInfo };
    return { ok: true, result: true };
  });

  let updateId = 1;
  const sendMessage = (text, user = ADMIN_USER, chat = ADMIN_CHAT) =>
    bot.handleUpdate({
      update_id: updateId++,
      message: {
        message_id: updateId,
        date: Math.floor(Date.now() / 1000),
        chat,
        from: user,
        text,
        ...(text.startsWith('/')
          ? { entities: [{ type: 'bot_command', offset: 0, length: text.length }] }
          : {}),
      },
    });

  const clickCallback = (data, { user = ADMIN_USER, chat = ADMIN_CHAT, messageId = 1 } = {}) =>
    bot.handleUpdate({
      update_id: updateId++,
      callback_query: {
        id: `cb-${updateId}`,
        from: user,
        chat_instance: 'test-instance',
        data,
        message: {
          message_id: messageId,
          date: Math.floor(Date.now() / 1000),
          chat,
          text: 'Сообщение бота',
        },
      },
    });

  return { bot, notifyNewOrder, adminChatIds, calls, sendMessage, clickCallback };
}

test('parseAdminChatIds supports comma/space separated ids and order message formatting', () => {
  assert.deepEqual(parseAdminChatIds('123, -100456; 789'), ['123', '-100456', '789']);
  assert.deepEqual(parseAdminChatIds(''), []);

  const readyOrder = {
    id: 1,
    orderNumber: 'OLALA-261219-1234',
    accessToken: 'token',
    orderType: 'ready',
    status: 'new',
    desiredDate: '2026-12-25',
    meetingNote: 'Самовывоз',
    estimatedPrice: 95,
    customer: { fullName: 'Валера', phone: '+375299945406', telegramUsername: '' },
    items: [{ productId: 1, title: 'Зефирная коробка «Роза и гортензия»', quantity: 1, unitPrice: 95 }],
    customSpec: null,
  };
  const readyText = formatTelegramOrderMessage(readyOrder, 'http://localhost:3001');
  assert.match(readyText, /Новый заказ #OLALA-261219-1234/);
  assert.match(readyText, /Тип: Готовые позиции/);
  assert.match(readyText, /Валера/);
  assert.match(readyText, /95 BYN/);
  assert.doesNotMatch(readyText, /Индивидуальный/);
  assert.match(readyText, /http:\/\/localhost:3001\/order\/OLALA-261219-1234\?token=token/);

  const customText = formatTelegramOrderMessage(
    {
      ...readyOrder,
      orderType: 'custom',
      estimatedPrice: null,
      items: [],
      customSpec: { productKind: 'gingerbread', gingerbreadText: 'С Новым годом!', wishes: 'Домик' },
    },
    'http://localhost:3001',
  );
  assert.match(customText, /Индивидуальный заказ \(Имбирные пряники\)/);
  assert.match(customText, /С Новым годом!/);
});

test('Bot is admin-only: regular users cannot see orders or change statuses', async () => {
  const repo = new DemoRepository();
  await repo.init();
  const order = await repo.createOrder({
    customer: { fullName: 'Валера', phone: '+375299945406', telegramUsername: '' },
    items: [{ productId: 1, quantity: 1 }],
    customSpec: null,
    desiredDate: futureDate(4),
    meetingNote: '',
  });
  const env = createMockBotEnv(repo);

  // Regular user /start gets a restricted reply without any action buttons
  await env.sendMessage('/start', STRANGER_USER, STRANGER_CHAT);
  const startReply = env.calls.find((c) => c.method === 'sendMessage' && String(c.payload.chat_id) === '555');
  assert.ok(startReply);
  assert.match(startReply.payload.text, /только у кондитера/);
  assert.equal(startReply.payload.reply_markup, undefined);

  // Regular user /orders gets no order data
  env.calls.length = 0;
  await env.sendMessage('/orders', STRANGER_USER, STRANGER_CHAT);
  const ordersReply = env.calls.find((c) => c.method === 'sendMessage');
  assert.match(ordersReply.payload.text, /только у кондитера/);
  assert.ok(!ordersReply.payload.text.includes(order.orderNumber));

  // Regular user cannot open order cards or change statuses via callbacks
  env.calls.length = 0;
  await env.clickCallback('ord_view:1', { user: STRANGER_USER, chat: STRANGER_CHAT });
  const viewAnswer = env.calls.find((c) => c.method === 'answerCallbackQuery');
  assert.match(viewAnswer.payload.text, /Доступ только для кондитера/);
  assert.ok(!env.calls.some((c) => c.method === 'sendMessage' || c.method === 'editMessageText'));

  env.calls.length = 0;
  await env.clickCallback('ord_status:1:completed', { user: STRANGER_USER, chat: STRANGER_CHAT });
  const statusAnswer = env.calls.find((c) => c.method === 'answerCallbackQuery');
  assert.match(statusAnswer.payload.text, /Доступ только для кондитера/);
  assert.equal(repo.orders[0].status, 'new');

  // Unknown customer-flow callbacks are also rejected
  env.calls.length = 0;
  await env.clickCallback('cust_catalog', { user: STRANGER_USER, chat: STRANGER_CHAT });
  assert.ok(!env.calls.some((c) => c.method === 'editMessageText'));
});

test('Admin receives new ready-set orders and can view/update them in the bot', async () => {
  const repo = new DemoRepository();
  await repo.init();
  const env = createMockBotEnv(repo);

  // Simulate a website order: only a ready-made set, no custom request
  const order = await repo.createOrder({
    customer: { fullName: 'Валера', phone: '+375299945406', telegramUsername: '' },
    items: [{ productId: 1, quantity: 1 }],
    customSpec: null,
    desiredDate: futureDate(4),
    meetingNote: 'Самовывоз',
  });
  assert.equal(order.orderType, 'ready');
  assert.equal(order.customSpec, null);

  // New order notification is sent to admin with status buttons and no custom block
  const notifyResult = await env.notifyNewOrder(order);
  assert.equal(notifyResult.sent, true);
  const newOrderMsg = env.calls.find(
    (c) => c.method === 'sendMessage' && String(c.payload.chat_id) === '900' && /Новый заказ/.test(c.payload.text),
  );
  assert.ok(newOrderMsg);
  assert.match(newOrderMsg.payload.text, /Готовые позиции/);
  assert.doesNotMatch(newOrderMsg.payload.text, /Индивидуальный заказ/);
  const notifyButtons = newOrderMsg.payload.reply_markup.inline_keyboard.flat();
  assert.ok(notifyButtons.some((b) => b.callback_data === 'ord_status:1:in_work'));

  // Admin /start shows the admin panel only
  env.calls.length = 0;
  await env.sendMessage('/start');
  const startReply = env.calls.find((c) => c.method === 'sendMessage');
  assert.match(startReply.payload.text, /Панель кондитера/);
  const startButtons = startReply.payload.reply_markup.inline_keyboard.flat();
  assert.deepEqual(
    startButtons.map((b) => b.callback_data),
    ['adm_orders'],
  );

  // Admin /orders lists the order with a view button
  env.calls.length = 0;
  await env.sendMessage('/orders');
  const listReply = env.calls.find((c) => c.method === 'sendMessage');
  assert.ok(listReply.payload.text.includes(order.orderNumber));
  assert.ok(listReply.payload.text.includes('Валера'));
  const listButtons = listReply.payload.reply_markup.inline_keyboard.flat();
  assert.ok(listButtons.some((b) => b.callback_data === 'ord_view:1'));

  // Opening order card
  env.calls.length = 0;
  await env.clickCallback('ord_view:1');
  const card = env.calls.find((c) => c.method === 'sendMessage' && /заказ #OLALA-/.test(c.payload.text));
  assert.ok(card);
  assert.doesNotMatch(card.payload.text, /Индивидуальный заказ/);
  assert.ok(
    card.payload.reply_markup.inline_keyboard.flat().some((b) => b.callback_data === 'ord_status:1:confirmed'),
  );

  // Changing status updates the order and edits the message
  env.calls.length = 0;
  await env.clickCallback('ord_status:1:in_work');
  assert.equal(repo.orders[0].status, 'in_work');
  const statusToast = env.calls.find((c) => c.method === 'answerCallbackQuery');
  assert.match(statusToast.payload.text, /В работе/);
  const edited = env.calls.find((c) => c.method === 'editMessageText');
  assert.ok(edited);
  assert.match(edited.payload.text, /Статус: В работе/);
  // Admin-only bot does not send customer-facing messages
  assert.ok(!env.calls.some((c) => c.method === 'sendMessage' && String(c.payload.chat_id) === '555'));

  // Completing closes the order: status buttons are removed, reopening is rejected
  env.calls.length = 0;
  await env.clickCallback('ord_status:1:completed');
  assert.equal(repo.orders[0].status, 'completed');
  const completedEdit = env.calls.find((c) => c.method === 'editMessageText');
  assert.match(completedEdit.payload.text, /Статус: Завершён/);
  assert.deepEqual(
    completedEdit.payload.reply_markup.inline_keyboard.flat().map((b) => b.callback_data),
    ['adm_orders'],
  );

  env.calls.length = 0;
  await env.clickCallback('ord_status:1:confirmed');
  assert.equal(repo.orders[0].status, 'completed');
  const reopenAnswer = env.calls.find((c) => c.method === 'answerCallbackQuery');
  assert.match(reopenAnswer.payload.text, /уже завершён/);
});
