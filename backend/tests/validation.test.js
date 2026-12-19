import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app/server.js';
import { config } from '../app/core/config.js';

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function startTestServer() {
  const { app, telegramService } = await createApp({ dbMode: 'demo', disableTelegram: true });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      await telegramService.stop();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

test('Catalog is expanded with Instagram items, prices and slider/static media modes', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/catalog`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.products.length >= 15, 'catalog should contain expanded products');
    const bySlug = new Map(data.products.map((p) => [p.slug, p]));

    const tree = bySlug.get('gingerbread-tree');
    assert.ok(tree, 'gingerbread-tree should exist');
    assert.equal(tree.price, 50);
    assert.equal(tree.mediaMode, 'slider');
    assert.equal(tree.images.length, 2);

    const mini = bySlug.get('gingerbread-mini-assorti');
    assert.ok(mini);
    assert.equal(mini.price, 25);
    assert.equal(mini.mediaMode, 'static');

    assert.ok(bySlug.get('zephyr-nezhny-miks'));
    assert.ok(bySlug.get('tea-set-cool'));
    for (const product of data.products) {
      assert.ok(product.images.length >= 1, `${product.slug} should have an image`);
    }

    const gingerbreadRes = await fetch(`${srv.baseUrl}/api/catalog?category=gingerbread`);
    const gingerbreadData = await gingerbreadRes.json();
    assert.ok(gingerbreadData.products.length >= 6);
    assert.ok(gingerbreadData.products.every((p) => p.categorySlug === 'gingerbread'));
  } finally {
    await srv.close();
  }
});

test('Customer can find all non-completed orders by phone only, including status updates', async () => {
  const srv = await startTestServer();
  try {
    const postJson = (url, body, headers = {}) =>
      fetch(`${srv.baseUrl}${url}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
      });

    const phone = '+375 (29) 994-54-06';
    const firstRes = await postJson('/api/orders', {
      fullName: 'Валера',
      phone,
      desiredDate: futureDate(4),
      items: [{ productId: 1, quantity: 1 }],
    });
    assert.equal(firstRes.status, 201);
    const first = (await firstRes.json()).order;

    const secondRes = await postJson('/api/orders', {
      fullName: 'Валера',
      phone,
      desiredDate: futureDate(5),
      items: [{ productId: 2, quantity: 1 }],
    });
    assert.equal(secondRes.status, 201);
    const second = (await secondRes.json()).order;

    const otherRes = await postJson('/api/orders', {
      fullName: 'Другой клиент',
      phone: '+375 (29) 111-22-33',
      desiredDate: futureDate(4),
      items: [{ productId: 1, quantity: 1 }],
    });
    assert.equal(otherRes.status, 201);

    const missingRes = await postJson('/api/orders/track', {});
    assert.equal(missingRes.status, 400);

    const invalidRes = await postJson('/api/orders/track', { phone: 'не телефон' });
    assert.equal(invalidRes.status, 400);

    const unknownRes = await postJson('/api/orders/track', { phone: '+375 (29) 000-00-00' });
    assert.equal(unknownRes.status, 404);

    // Lookup needs only phone; accepts local format without country code
    const okRes = await postJson('/api/orders/track', { phone: '29 994-54-06' });
    assert.equal(okRes.status, 200);
    const tracked = await okRes.json();
    assert.equal(tracked.orders.length, 2);
    assert.deepEqual(
      tracked.orders.map((o) => o.orderNumber).sort(),
      [first.orderNumber, second.orderNumber].sort(),
    );
    assert.ok(tracked.orders.every((o) => o.status === 'new'));
    assert.ok(tracked.orders.every((o) => o.customSpec === null));
    assert.ok(tracked.orders.every((o) => o.updatedAt));
    assert.ok(tracked.orders.every((o) => !('accessToken' in o)));

    // Admin changes statuses -> completed orders disappear from lookup, others stay
    const loginRes = await postJson('/api/admin/login', {
      login: config.adminDefaultLogin,
      password: config.adminDefaultPassword,
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();
    const auth = { Authorization: `Bearer ${token}` };

    const confirmRes = await fetch(`${srv.baseUrl}/api/admin/orders/${second.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...auth },
      body: JSON.stringify({ status: 'confirmed' }),
    });
    assert.equal(confirmRes.status, 200);

    const completeRes = await fetch(`${srv.baseUrl}/api/admin/orders/${first.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...auth },
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(completeRes.status, 200);

    const afterRes = await postJson('/api/orders/track', { phone: '+375299945406' });
    assert.equal(afterRes.status, 200);
    const after = await afterRes.json();
    assert.equal(after.orders.length, 1);
    assert.equal(after.orders[0].orderNumber, second.orderNumber);
    assert.equal(after.orders[0].status, 'confirmed');

    // Cancelled orders are not "completed", so they remain visible
    const cancelRes = await fetch(`${srv.baseUrl}/api/admin/orders/${second.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...auth },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    assert.equal(cancelRes.status, 200);
    const cancelledLookup = await (await postJson('/api/orders/track', { phone })).json();
    assert.equal(cancelledLookup.orders.length, 1);
    assert.equal(cancelledLookup.orders[0].status, 'cancelled');
  } finally {
    await srv.close();
  }
});

async function readSseEvent(reader, state = { buffer: '' }) {
  const decoder = new TextDecoder();
  while (true) {
    const idx = state.buffer.indexOf('\n\n');
    if (idx !== -1) {
      const block = state.buffer.slice(0, idx);
      state.buffer = state.buffer.slice(idx + 2);
      const eventLine = block.split('\n').find((line) => line.startsWith('event:'));
      const dataLine = block.split('\n').find((line) => line.startsWith('data:'));
      if (eventLine && dataLine) {
        return {
          event: eventLine.slice(6).trim(),
          data: JSON.parse(dataLine.slice(5).trim()),
          state,
        };
      }
      continue;
    }
    const { value, done } = await reader.read();
    if (done) throw new Error('SSE stream closed');
    state.buffer += decoder.decode(value, { stream: true });
  }
}

test('SSE streams push order status updates instantly for token link and phone lookup', async () => {
  const srv = await startTestServer();
  const controllers = [];
  try {
    const postJson = (url, body, headers = {}) =>
      fetch(`${srv.baseUrl}${url}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
      });

    const phone = '+375 (29) 994-54-06';
    const createdRes = await postJson('/api/orders', {
      fullName: 'Валера',
      phone,
      desiredDate: futureDate(4),
      items: [{ productId: 1, quantity: 1 }],
    });
    assert.equal(createdRes.status, 201);
    const created = (await createdRes.json()).order;

    const phoneCtrl = new AbortController();
    controllers.push(phoneCtrl);
    const phoneStreamRes = await fetch(
      `${srv.baseUrl}/api/orders/stream?phone=${encodeURIComponent(phone)}`,
      { signal: phoneCtrl.signal },
    );
    assert.equal(phoneStreamRes.status, 200);
    assert.match(phoneStreamRes.headers.get('content-type') || '', /text\/event-stream/);
    const phoneReader = phoneStreamRes.body.getReader();
    const phoneInitial = await readSseEvent(phoneReader);
    assert.equal(phoneInitial.event, 'orders');
    assert.equal(phoneInitial.data.orders.length, 1);
    assert.equal(phoneInitial.data.orders[0].status, 'new');
    assert.ok(!('accessToken' in phoneInitial.data.orders[0]));
    let phoneState = phoneInitial.state;

    const tokenCtrl = new AbortController();
    controllers.push(tokenCtrl);
    const tokenStreamRes = await fetch(
      `${srv.baseUrl}/api/orders/${created.orderNumber}/stream?token=${created.accessToken}`,
      { signal: tokenCtrl.signal },
    );
    assert.equal(tokenStreamRes.status, 200);
    const tokenReader = tokenStreamRes.body.getReader();
    const tokenInitial = await readSseEvent(tokenReader);
    assert.equal(tokenInitial.event, 'order');
    assert.equal(tokenInitial.data.order.status, 'new');
    assert.ok(!('accessToken' in tokenInitial.data.order));
    let tokenState = tokenInitial.state;

    const loginRes = await postJson('/api/admin/login', {
      login: config.adminDefaultLogin,
      password: config.adminDefaultPassword,
    });
    const { token } = await loginRes.json();
    const updateStatus = (status) =>
      fetch(`${srv.baseUrl}/api/admin/orders/${created.id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

    assert.equal((await updateStatus('confirmed')).status, 200);

    const phoneUpdate = await readSseEvent(phoneReader, phoneState);
    assert.equal(phoneUpdate.event, 'orders');
    assert.equal(phoneUpdate.data.orders[0].status, 'confirmed');
    phoneState = phoneUpdate.state;

    const tokenUpdate = await readSseEvent(tokenReader, tokenState);
    assert.equal(tokenUpdate.event, 'order');
    assert.equal(tokenUpdate.data.order.status, 'confirmed');
    assert.ok(tokenUpdate.data.order.updatedAt);
    tokenState = tokenUpdate.state;

    // Completed orders disappear from the phone stream immediately
    assert.equal((await updateStatus('completed')).status, 200);
    const phoneAfterComplete = await readSseEvent(phoneReader, phoneState);
    assert.equal(phoneAfterComplete.event, 'orders');
    assert.equal(phoneAfterComplete.data.orders.length, 0);

    const tokenAfterComplete = await readSseEvent(tokenReader, tokenState);
    assert.equal(tokenAfterComplete.event, 'order');
    assert.equal(tokenAfterComplete.data.order.status, 'completed');

    phoneReader.cancel().catch(() => {});
    tokenReader.cancel().catch(() => {});
  } finally {
    for (const ctrl of controllers) ctrl.abort();
    await srv.close();
  }
});

test('Order endpoint validates phone, product availability and product lead time', async () => {
  const srv = await startTestServer();
  try {
    const postOrder = (body) =>
      fetch(`${srv.baseUrl}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

    const badPhone = await postOrder({
      fullName: 'Анна',
      phone: 'не телефон',
      desiredDate: futureDate(4),
      items: [{ productId: 1, quantity: 1 }],
    });
    assert.equal(badPhone.status, 400);
    assert.match((await badPhone.json()).error, /телефон/i);

    const unknownProduct = await postOrder({
      fullName: 'Анна',
      phone: '+375291112233',
      desiredDate: futureDate(4),
      items: [{ productId: 99999, quantity: 1 }],
    });
    assert.equal(unknownProduct.status, 400);
    assert.match((await unknownProduct.json()).error, /недоступн/i);

    // Product 12 (gingerbread-tree) requires 4 days of lead time
    const tooEarlyForTree = await postOrder({
      fullName: 'Анна',
      phone: '+375291112233',
      desiredDate: futureDate(3),
      items: [{ productId: 12, quantity: 1 }],
    });
    assert.equal(tooEarlyForTree.status, 400);
    assert.match((await tooEarlyForTree.json()).error, /Минимальный срок/);

    const goodTree = await postOrder({
      fullName: 'Анна',
      phone: '+375291112233',
      desiredDate: futureDate(4),
      items: [{ productId: 12, quantity: 1 }],
    });
    assert.equal(goodTree.status, 201);
    const created = await goodTree.json();
    assert.equal(created.order.estimatedPrice, 50);
    assert.equal(created.order.items[0].title, 'Пряничная ёлочка ручной работы');

    const badQuantity = await postOrder({
      fullName: 'Анна',
      phone: '+375291112233',
      desiredDate: futureDate(4),
      items: [{ productId: 1, quantity: 0 }],
    });
    assert.equal(badQuantity.status, 400);
  } finally {
    await srv.close();
  }
});
