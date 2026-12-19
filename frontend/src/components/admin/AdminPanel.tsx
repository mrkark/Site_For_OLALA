import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ImagePlus,
  LogOut,
  Plus,
  Save,
  Trash2,
  ArrowUp,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';
import type { Category, OrderRecord, Product } from '../../types';
import {
  adminCreateProduct,
  adminDeleteProductImage,
  adminFetchOrders,
  adminFetchProducts,
  adminLogin,
  adminReorderProductImages,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  adminUploadProductImages,
} from '../../lib/api';

interface Props {
  onBackToSite: () => void;
  onCatalogMutated: () => void;
}

const ORDER_STATUS_LABEL: Record<OrderRecord['status'], string> = {
  new: 'Новый',
  confirmed: 'Подтверждён',
  in_work: 'В работе',
  ready: 'Готов к встрече',
  completed: 'Завершён',
  cancelled: 'Отменён',
};

export function AdminPanel({ onBackToSite, onCatalogMutated }: Props) {
  const [token, setToken] = useState<string>(() => localStorage.getItem('olala_admin_token') || '');
  const [login, setLogin] = useState('olala_admin');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<'products' | 'orders'>('products');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Edit / Create Form State
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('1');
  const [leadDays, setLeadDays] = useState('3');
  const [description, setDescription] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [newFiles, setNewFiles] = useState<FileList | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedProduct = products.find((p) => p.id === selectedId) || null;

  const loadData = async (authToken: string) => {
    try {
      const [prodRes, ordRes] = await Promise.all([
        adminFetchProducts(authToken),
        adminFetchOrders(authToken),
      ]);
      setCategories(prodRes.categories);
      setProducts(prodRes.products);
      setOrders(ordRes.orders);
      if (prodRes.products.length && !selectedId && !isCreating) {
        selectProduct(prodRes.products[0]);
      }
    } catch {
      setToken('');
      localStorage.removeItem('olala_admin_token');
    }
  };

  useEffect(() => {
    if (token) {
      loadData(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const selectProduct = (p: Product) => {
    setIsCreating(false);
    setSelectedId(p.id);
    setTitle(p.title);
    setPrice(String(p.price));
    setCategoryId(String(p.categoryId));
    setLeadDays(String(p.leadDays));
    setDescription(p.description);
    setIngredients(p.ingredients);
    setIsActive(p.isActive);
    setStatusMessage(null);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setPrice('85');
    setCategoryId(String(categories[0]?.id || 1));
    setLeadDays('3');
    setDescription('');
    setIngredients('');
    setIsActive(true);
    setNewFiles(null);
    setStatusMessage(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await adminLogin(login, password);
      localStorage.setItem('olala_admin_token', res.token);
      setToken(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Ошибка входа');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      if (isCreating) {
        const fd = new FormData();
        fd.append('title', title);
        fd.append('price', price);
        fd.append('categoryId', categoryId);
        fd.append('leadDays', leadDays);
        fd.append('description', description);
        fd.append('ingredients', ingredients);
        fd.append('isActive', String(isActive));
        if (newFiles) {
          Array.from(newFiles).forEach((f) => fd.append('images', f));
        }
        const res = await adminCreateProduct(token, fd);
        await loadData(token);
        selectProduct(res.product);
        setStatusMessage('Товар добавлен на витрину');
      } else if (selectedProduct) {
        const res = await adminUpdateProduct(token, selectedProduct.id, {
          title,
          price: Number(price),
          categoryId: Number(categoryId),
          leadDays: Number(leadDays),
          description,
          ingredients,
          isActive,
        });
        setProducts((prev) => prev.map((p) => (p.id === res.product.id ? res.product : p)));
        setStatusMessage('Изменения сохранены');
      }
      onCatalogMutated();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally {
      setBusy(false);
    }
  };

  const handleAddImages = async (files: FileList | null) => {
    if (!token || !selectedProduct || !files?.length) return;
    setBusy(true);
    try {
      const res = await adminUploadProductImages(token, selectedProduct.id, files);
      setProducts((prev) => prev.map((p) => (p.id === res.product.id ? res.product : p)));
      onCatalogMutated();
      setStatusMessage(
        res.product.images.length > 1
          ? `Фото добавлены (${res.product.images.length} шт.) — на сайте включён слайдер`
          : 'Фото добавлено',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    if (!token || !selectedProduct) return;
    setBusy(true);
    try {
      const res = await adminDeleteProductImage(token, selectedProduct.id, imageId);
      setProducts((prev) => prev.map((p) => (p.id === res.product.id ? res.product : p)));
      onCatalogMutated();
      setStatusMessage(
        res.product.images.length <= 1
          ? 'Осталось ≤1 фото — карточка переключена на статичное изображение'
          : 'Фото удалено',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleMakePrimary = async (imageId: number) => {
    if (!token || !selectedProduct) return;
    const reordered = [
      imageId,
      ...selectedProduct.images.filter((i) => i.id !== imageId).map((i) => i.id),
    ];
    const res = await adminReorderProductImages(token, selectedProduct.id, reordered);
    setProducts((prev) => prev.map((p) => (p.id === res.product.id ? res.product : p)));
    onCatalogMutated();
  };

  if (!token) {
    return (
      <div className="container" style={{ paddingBlock: 72, maxWidth: 460 }}>
        <button type="button" className="btn btn-secondary" onClick={onBackToSite} style={{ marginBottom: 24 }}>
          <ArrowLeft size={16} /> Вернуться на витрину
        </button>

        <form
          onSubmit={handleLogin}
          style={{
            padding: 32,
            borderRadius: 24,
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <h1 className="display-h2" style={{ fontSize: '2rem' }}>
            Вход в админ-панель
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            OLALAВкусная страна · управление товарами, ценами, слайдерами и заказами.
          </p>

          <label className="field-group">
            <span className="field-label">Логин</span>
            <input
              className="field-input"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
            />
          </label>
          <label className="field-group">
            <span className="field-label">Пароль</span>
            <input
              type="password"
              className="field-input"
              placeholder="По умолчанию: olala2026"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {authError && <div style={{ color: '#a12a2a', fontSize: '0.875rem' }}>{authError}</div>}

          <button type="submit" className="btn btn-primary">
            Войти
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-canvas)' }}>
      {/* Top Admin Bar */}
      <header
        style={{
          backgroundColor: 'var(--bg-dark)',
          color: 'var(--text-on-dark)',
          padding: '16px 28px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700 }}>
            OLALAВкусная страна · Admin
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setTab('products')}
              className="btn"
              style={{
                padding: '8px 16px',
                backgroundColor: tab === 'products' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)',
                color: '#fff',
              }}
            >
              Товары ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="btn"
              style={{
                padding: '8px 16px',
                backgroundColor: tab === 'orders' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)',
                color: '#fff',
              }}
            >
              Заказы ({orders.length})
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={onBackToSite}>
            <ArrowLeft size={16} /> На сайт
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              localStorage.removeItem('olala_admin_token');
              setToken('');
              onBackToSite();
            }}
          >
            <LogOut size={16} /> Выйти
          </button>
        </div>
      </header>

      <main className="container" style={{ paddingBlock: 32 }}>
        {tab === 'products' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(260px, 340px) minmax(0, 1fr)',
              gap: 24,
              alignItems: 'start',
            }}
          >
            {/* Left Product List */}
            <aside
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                padding: 16,
                borderRadius: 20,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button type="button" className="btn btn-primary" onClick={startCreate}>
                <Plus size={16} /> Добавить товар
              </button>

              {products.map((p) => {
                const active = !isCreating && p.id === selectedId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectProduct(p)}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 14,
                      border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                      backgroundColor: active ? 'var(--bg-surface)' : 'var(--bg-canvas)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{p.title}</div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{p.price.toLocaleString('ru-RU')} BYN</span>
                      <span>
                        {p.images.length > 1
                          ? `Слайдер (${p.images.length})`
                          : `Статика (${p.images.length})`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right Editor */}
            <div
              style={{
                padding: 28,
                borderRadius: 24,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 24,
              }}
            >
              <h2 className="display-h2" style={{ fontSize: '1.9rem' }}>
                {isCreating ? 'Новый товар' : `Редактирование: ${selectedProduct?.title || ''}`}
              </h2>

              <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label className="field-group">
                  <span className="field-label">Название товара *</span>
                  <input
                    className="field-input"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                  <label className="field-group">
                    <span className="field-label">Стоимость (BYN) *</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="field-input"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </label>
                  <label className="field-group">
                    <span className="field-label">Категория *</span>
                    <select
                      className="field-input"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field-group">
                    <span className="field-label">Мин. срок (дней)</span>
                    <input
                      type="number"
                      min="1"
                      max="14"
                      className="field-input"
                      value={leadDays}
                      onChange={(e) => setLeadDays(e.target.value)}
                    />
                  </label>
                </div>

                <label className="field-group">
                  <span className="field-label">Описание для витрины</span>
                  <textarea
                    className="field-input"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>

                <label className="field-group">
                  <span className="field-label">Состав</span>
                  <input
                    className="field-input"
                    value={ingredients}
                    onChange={(e) => setIngredients(e.target.value)}
                  />
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Показывать товар на витрине сайта</span>
                </label>

                {isCreating && (
                  <label className="field-group">
                    <span className="field-label">
                      Фотографии (при выборе 2+ фото карточка автоматически станет слайдером)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => setNewFiles(e.target.files)}
                    />
                  </label>
                )}

                {statusMessage && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: 'var(--accent-sage-bg)',
                      color: 'var(--accent-sage)',
                      fontSize: '0.9rem',
                      fontWeight: 500,
                    }}
                  >
                    {statusMessage}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={busy}>
                  <Save size={16} /> {isCreating ? 'Создать товар' : 'Сохранить изменения'}
                </button>
              </form>

              {/* Multi-image Slider Manager for existing product */}
              {!isCreating && selectedProduct && (
                <div
                  style={{
                    paddingTop: 20,
                    borderTop: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Фотографии товара</h3>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        borderRadius: 999,
                        backgroundColor:
                          selectedProduct.images.length > 1
                            ? 'var(--accent-sage-bg)'
                            : 'var(--bg-surface)',
                        color:
                          selectedProduct.images.length > 1
                            ? 'var(--accent-sage)'
                            : 'var(--text-secondary)',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                      }}
                    >
                      {selectedProduct.images.length > 1 ? (
                        <>
                          <Layers size={15} /> Режим на сайте: СЛАЙДЕР ({selectedProduct.images.length} фото)
                        </>
                      ) : (
                        <>
                          <ImageIcon size={15} /> Режим на сайте: СТАТИЧНОЕ ФОТО ({selectedProduct.images.length})
                        </>
                      )}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
                    {selectedProduct.images.map((img, idx) => (
                      <div
                        key={img.id}
                        style={{
                          padding: 8,
                          borderRadius: 14,
                          backgroundColor: 'var(--bg-canvas)',
                          border: `1px solid ${idx === 0 ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <img
                          src={img.filePath}
                          alt={img.altText}
                          style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 10 }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                            {idx === 0 ? 'Обложка' : `Слайд #${idx + 1}`}
                          </span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {idx > 0 && (
                              <button
                                type="button"
                                title="Сделать обложкой"
                                onClick={() => handleMakePrimary(img.id)}
                                className="btn btn-secondary"
                                style={{ padding: 5 }}
                              >
                                <ArrowUp size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Удалить фото"
                              onClick={() => handleDeleteImage(img.id)}
                              className="btn btn-secondary"
                              style={{ padding: 5, color: '#a12a2a' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      padding: 14,
                      borderRadius: 14,
                      border: '1px dashed var(--accent-primary)',
                      color: 'var(--accent-primary)',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    <ImagePlus size={18} />
                    <span>Добавить фото (если станет &gt;1 — автоматически включится слайдер)</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleAddImages(e.target.files)}
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="display-h2" style={{ fontSize: '1.9rem' }}>
              Входящие заказы
            </h2>
            {!orders.length ? (
              <p style={{ color: 'var(--text-secondary)' }}>Заказов пока нет.</p>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  style={{
                    padding: 20,
                    borderRadius: 18,
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    gap: 16,
                    alignItems: 'start',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                      {ord.orderNumber} · {ord.customer.fullName} ({ord.customer.phone})
                      {ord.customer.telegramUsername ? ` · ${ord.customer.telegramUsername}` : ''}
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      Дата готовности: <strong>{ord.desiredDate}</strong> · Статус:{' '}
                      <strong>{ORDER_STATUS_LABEL[ord.status]}</strong>
                      {ord.meetingNote ? ` · Встреча: ${ord.meetingNote}` : ''}
                    </div>
                    {ord.items.length > 0 && (
                      <div style={{ fontSize: '0.9rem' }}>
                        Готовые позиции:{' '}
                        {ord.items.map((it) => `${it.title} × ${it.quantity}`).join(', ')}
                      </div>
                    )}
                    {ord.customSpec && (
                      <div style={{ fontSize: '0.9rem', color: 'var(--accent-primary)' }}>
                        Индивидуально: {ord.customSpec.productKind}{' '}
                        {ord.customSpec.sizeOption || ''} {ord.customSpec.flavorProfile || ''}{' '}
                        {ord.customSpec.gingerbreadText ? `«${ord.customSpec.gingerbreadText}»` : ''}{' '}
                        {ord.customSpec.wishes ? `— ${ord.customSpec.wishes}` : ''}
                      </div>
                    )}
                    {ord.customSpec?.referenceImagePath && (
                      <img
                        src={ord.customSpec.referenceImagePath}
                        alt="Референс клиента"
                        style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 10, marginTop: 4 }}
                      />
                    )}
                  </div>

                  <select
                    className="field-input"
                    value={ord.status}
                    onChange={async (e) => {
                      const next = e.target.value as OrderRecord['status'];
                      const res = await adminUpdateOrderStatus(token, ord.id, next);
                      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
                    }}
                  >
                    {Object.entries(ORDER_STATUS_LABEL).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
