import type { Category, CustomOrderDraft, OrderRecord, Product } from '../types';

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Ошибка запроса (${res.status})`);
  }
  return data as T;
}

export function getCatalog(categorySlug?: string | null) {
  const q = categorySlug ? `?category=${encodeURIComponent(categorySlug)}` : '';
  return requestJson<{ categories: Category[]; products: Product[] }>(`/api/catalog${q}`);
}

export async function submitOrder(payload: {
  fullName: string;
  phone: string;
  telegramUsername?: string;
  desiredDate: string;
  meetingNote?: string;
  items: Array<{ productId: number; quantity: number }>;
  customDraft?: CustomOrderDraft | null;
}) {
  const formData = new FormData();
  formData.append('fullName', payload.fullName);
  formData.append('phone', payload.phone);
  if (payload.telegramUsername) formData.append('telegramUsername', payload.telegramUsername);
  formData.append('desiredDate', payload.desiredDate);
  if (payload.meetingNote) formData.append('meetingNote', payload.meetingNote);
  if (payload.items.length) {
    formData.append('items', JSON.stringify(payload.items));
  }
  if (payload.customDraft) {
    const { referenceFile: _f, referencePreviewUrl: _p, ...spec } = payload.customDraft;
    formData.append('customSpec', JSON.stringify(spec));
    if (payload.customDraft.referenceFile) {
      formData.append('referenceImage', payload.customDraft.referenceFile);
    }
  }

  return requestJson<{
    order: OrderRecord;
    telegram: { sent: boolean; reason?: string; preview?: string };
    trackingUrl: string;
  }>('/api/orders', {
    method: 'POST',
    body: formData,
  });
}

export function getOrderStatus(orderNumber: string, token: string) {
  return requestJson<{ order: OrderRecord }>(
    `/api/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(token)}`,
  );
}

export function trackOrders(phone: string) {
  return requestJson<{ orders: OrderRecord[] }>('/api/orders/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
}

export function adminLogin(login: string, password: string) {
  return requestJson<{ token: string; admin: { id: number; login: string; fullName: string } }>(
    '/api/admin/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, password }),
    },
  );
}

export function adminFetchProducts(token: string) {
  return requestJson<{ categories: Category[]; products: Product[] }>('/api/admin/products', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function adminCreateProduct(token: string, formData: FormData) {
  return requestJson<{ product: Product }>('/api/admin/products', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
}

export function adminUpdateProduct(
  token: string,
  productId: number,
  body: Partial<{
    title: string;
    price: number;
    categoryId: number;
    description: string;
    ingredients: string;
    leadDays: number;
    isActive: boolean;
  }>,
) {
  return requestJson<{ product: Product }>(`/api/admin/products/${productId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

export function adminUploadProductImages(token: string, productId: number, files: FileList | File[]) {
  const formData = new FormData();
  Array.from(files).forEach((f) => formData.append('images', f));
  return requestJson<{ product: Product }>(`/api/admin/products/${productId}/images`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
}

export function adminDeleteProductImage(token: string, productId: number, imageId: number) {
  return requestJson<{ product: Product }>(`/api/admin/products/${productId}/images/${imageId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function adminReorderProductImages(
  token: string,
  productId: number,
  orderedImageIds: number[],
) {
  return requestJson<{ product: Product }>(`/api/admin/products/${productId}/images/reorder`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ orderedImageIds }),
  });
}

export function adminFetchOrders(token: string) {
  return requestJson<{ orders: OrderRecord[] }>('/api/admin/orders', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function adminUpdateOrderStatus(
  token: string,
  orderId: number,
  status: OrderRecord['status'],
) {
  return requestJson<{ order: OrderRecord }>(`/api/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });
}
