import crypto from 'node:crypto';

export function slugify(text) {
  const cyrillicMap = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh',
    з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
    п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  const base = String(text || 'product')
    .toLowerCase()
    .split('')
    .map((ch) => (ch in cyrillicMap ? cyrillicMap[ch] : ch))
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'product';
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

export function formatProductRow(row, images = []) {
  const sortedImages = [...images].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  return {
    id: Number(row.id),
    categoryId: Number(row.categoryId ?? row.category_id),
    categorySlug: row.categorySlug ?? row.category_slug ?? null,
    categoryName: row.categoryName ?? row.category_name ?? null,
    title: row.title,
    slug: row.slug,
    description: row.description || '',
    ingredients: row.ingredients || '',
    price: Number(row.price),
    leadDays: Number(row.leadDays ?? row.lead_days ?? 3),
    isActive: Boolean(row.isActive ?? row.is_active ?? true),
    sortOrder: Number(row.sortOrder ?? row.sort_order ?? 0),
    images: sortedImages.map((img) => ({
      id: Number(img.id),
      filePath: img.filePath ?? img.file_path,
      altText: img.altText ?? img.alt_text ?? row.title,
      sortOrder: Number(img.sortOrder ?? img.sort_order ?? 0),
      isPrimary: Boolean(img.isPrimary ?? img.is_primary),
    })),
    // Ключевое правило: 1 фото -> статичная картинка, >1 фото -> слайдер
    mediaMode: sortedImages.length > 1 ? 'slider' : 'static',
  };
}

export function generateOrderIdentifiers() {
  const suffix = crypto.randomInt(1000, 9999);
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return {
    orderNumber: `OLALA-${datePart}-${suffix}`,
    accessToken: crypto.randomBytes(24).toString('hex'),
  };
}

export function validateLeadDate(desiredDateStr, minDays = 3) {
  if (!desiredDateStr) {
    return { valid: false, message: 'Укажите желаемую дату готовности заказа' };
  }
  const parsed = new Date(`${desiredDateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, message: 'Некорректный формат даты готовности' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const minDate = new Date(today);
  minDate.setDate(minDate.getDate() + minDays);

  if (parsed < minDate) {
    const isoMin = minDate.toISOString().slice(0, 10);
    return {
      valid: false,
      message: `Минимальный срок изготовления — ${minDays} дня(ей). Ближайшая доступная дата: ${isoMin}`,
    };
  }
  return { valid: true, date: desiredDateStr };
}
