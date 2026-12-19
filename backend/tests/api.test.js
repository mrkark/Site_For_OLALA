import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app/server.js';
import { config } from '../app/core/config.js';

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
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

test('Catalog returns mediaMode=static for 1 image and mediaMode=slider for >1 images', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/catalog`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.products.length >= 2);
    const sliderProd = data.products.find((p) => p.images.length > 1);
    const staticProd = data.products.find((p) => p.images.length === 1);
    assert.equal(sliderProd.mediaMode, 'slider');
    assert.equal(staticProd.mediaMode, 'static');
  } finally {
    await srv.close();
  }
});

test('Order rejects lead time less than 3 days and accepts hybrid custom order with optional fields', async () => {
  const srv = await startTestServer();
  try {
    const badRes = await fetch(`${srv.baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Мария',
        phone: '+375291112233',
        desiredDate: futureDate(1),
        customSpec: { productKind: 'zephyr' },
      }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${srv.baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Анна Соколова',
        phone: '+375291234567',
        telegramUsername: '@anna_sweet',
        desiredDate: futureDate(4),
        meetingNote: 'Самовывоз, оплата лично',
        items: [{ productId: 1, quantity: 1 }],
        customSpec: {
          productKind: 'gingerbread',
          gingerbreadText: 'С днём рождения!',
        },
      }),
    });
    assert.equal(okRes.status, 201);
    const created = await okRes.json();
    assert.equal(created.order.orderType, 'mixed');
    assert.equal(created.order.status, 'new');
    assert.ok(created.telegram.preview.includes('OLALA-'));

    // Customer tracking with token works, without token returns 403
    const denied = await fetch(`${srv.baseUrl}/api/orders/${created.order.orderNumber}`);
    assert.equal(denied.status, 403);

    const tracked = await fetch(`${srv.baseUrl}/api/orders/${created.order.orderNumber}?token=${created.order.accessToken}`);
    assert.equal(tracked.status, 200);
    const trackedData = await tracked.json();
    assert.equal(trackedData.order.customer.fullName, 'Анна Соколова');
  } finally {
    await srv.close();
  }
});

test('Admin can login, edit product price/title, and deleting images reverts slider to static', async () => {
  const srv = await startTestServer();
  try {
    const loginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        login: config.adminDefaultLogin,
        password: config.adminDefaultPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const updateRes = await fetch(`${srv.baseUrl}/api/admin/products/1`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ title: 'Пионовый рассвет (XL)', price: 105 }),
    });
    assert.equal(updateRes.status, 200);
    const { product } = await updateRes.json();
    assert.equal(product.title, 'Пионовый рассвет (XL)');
    assert.equal(product.price, 105);
    assert.equal(product.mediaMode, 'slider');

    // Delete 2 of 3 images -> should automatically become mediaMode: 'static'
    await fetch(`${srv.baseUrl}/api/admin/products/1/images/${product.images[2].id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const delLast = await fetch(`${srv.baseUrl}/api/admin/products/1/images/${product.images[1].id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const afterDel = await delLast.json();
    assert.equal(afterDel.product.images.length, 1);
    assert.equal(afterDel.product.mediaMode, 'static');
  } finally {
    await srv.close();
  }
});
