import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Trash2, Send, CheckCircle2, ExternalLink, Phone, Instagram } from 'lucide-react';
import type { CartItem, CustomOrderDraft } from '../../types';
import { submitOrder } from '../../lib/api';
import { CONTACTS } from '../../lib/contacts';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  customDraft: CustomOrderDraft | null;
  onUpdateQty: (productId: number, delta: number) => void;
  onClearCustomDraft: () => void;
  onOrderSuccess: () => void;
  onNavigateTracking: (url: string) => void;
}

function formatLocalDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMinDateIso(daysAhead = 3) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysAhead);
  return formatLocalDate(d);
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  customDraft,
  onUpdateQty,
  onClearCustomDraft,
  onOrderSuccess,
  onNavigateTracking,
}: Props) {
  const minLeadDays = Math.max(3, ...items.map((it) => it.product.leadDays || 3));
  const minDate = getMinDateIso(minLeadDays);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [telegramUsername, setTelegramUsername] = useState('');
  const [desiredDate, setDesiredDate] = useState(getMinDateIso(Math.max(4, minLeadDays)));
  const [meetingNote, setMeetingNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    orderNumber: string;
    trackingUrl: string;
    tgSent: boolean;
  } | null>(null);

  useEffect(() => {
    if (desiredDate && desiredDate < minDate) {
      setDesiredDate(minDate);
    }
  }, [minDate, desiredDate]);

  const totalReady = items.reduce((sum, it) => sum + it.product.price * it.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await submitOrder({
        fullName,
        phone,
        telegramUsername,
        desiredDate,
        meetingNote,
        items: items.map((it) => ({ productId: it.product.id, quantity: it.quantity })),
        customDraft,
      });
      setSuccessData({
        orderNumber: res.order.orderNumber,
        trackingUrl: res.trackingUrl,
        tgSent: res.telegram.sent,
      });
      onOrderSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить заказ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(44, 27, 18, 0.45)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(520px, 100vw)',
              height: '100%',
              backgroundColor: 'var(--bg-card)',
              borderLeft: '1px solid var(--border-subtle)',
              padding: '24px 28px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-display)',
                  fontSize: '2rem',
                  fontWeight: 700,
                }}
              >
                Оформление заказа
              </h2>
              <button
                type="button"
                aria-label="Закрыть панель заказа"
                onClick={() => {
                  setSuccessData(null);
                  onClose();
                }}
                className="btn btn-secondary"
                style={{ padding: 8 }}
              >
                <X size={18} />
              </button>
            </div>

            {successData ? (
              <div
                style={{
                  padding: 24,
                  borderRadius: 20,
                  backgroundColor: 'var(--accent-sage-bg)',
                  border: '1px solid #b5c7b0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--accent-sage)' }}>
                  <CheckCircle2 size={24} />
                  <strong>Заявка {successData.orderNumber} принята!</strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                  Ваша заявка принята и передана кондитеру.
                </p>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Кондитер свяжется с вами для подтверждения деталей и времени встречи. Оплата —
                  лично при передаче заказа.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', fontSize: '0.875rem' }}>
                  <a
                    href={CONTACTS.phoneHref}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent-primary)', fontWeight: 600 }}
                  >
                    <Phone size={15} /> {CONTACTS.phoneDisplay}
                  </a>
                  <a
                    href={CONTACTS.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent-primary)', fontWeight: 600 }}
                  >
                    <Instagram size={15} /> {CONTACTS.instagramHandle}
                  </a>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const url = successData.trackingUrl;
                    setSuccessData(null);
                    onClose();
                    onNavigateTracking(url);
                  }}
                >
                  <ExternalLink size={16} /> Открыть страницу статуса заказа
                </button>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Статус также можно проверить позже в разделе «Статус заказа» по номеру телефона,
                  указанному при оформлении.
                </p>
              </div>
            ) : (
              <>
                {!items.length && !customDraft ? (
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Пока ничего не выбрано. Добавьте готовый набор из витрины или соберите
                    индивидуальный заказ в конструкторе ниже.
                  </p>
                ) : (
                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    {/* Selected Ready Products */}
                    {items.map((it) => (
                      <div
                        key={it.product.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          padding: 12,
                          borderRadius: 14,
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600 }}>{it.product.title}</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {it.product.price.toLocaleString('ru-RU')} BYN / шт.
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px' }}
                            onClick={() => onUpdateQty(it.product.id, -1)}
                          >
                            −
                          </button>
                          <span style={{ fontWeight: 600 }}>{it.quantity}</span>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px' }}
                            onClick={() => onUpdateQty(it.product.id, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Custom Draft */}
                    {customDraft && (
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 14,
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-strong)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 12,
                        }}
                      >
                        <div style={{ fontSize: '0.875rem' }}>
                          <div style={{ fontWeight: 600 }}>Индивидуальный заказ (отдельная заявка)</div>
                          <div style={{ color: 'var(--text-secondary)' }}>
                            {customDraft.productKind === 'zephyr'
                              ? 'Зефирный букет'
                              : customDraft.productKind === 'gingerbread'
                              ? 'Имбирные пряники'
                              : 'Комбо-набор'}
                            {customDraft.sizeOption ? ` · ${customDraft.sizeOption}` : ''}
                            {customDraft.flavorProfile ? ` · ${customDraft.flavorProfile}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Убрать индивидуальный заказ"
                          onClick={onClearCustomDraft}
                          className="btn btn-secondary"
                          style={{ padding: 6 }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}

                    {totalReady > 0 && (
                      <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>
                        Готовые позиции: {totalReady.toLocaleString('ru-RU')} BYN{' '}
                        {customDraft ? '+ индивидуальный расчёт' : ''}
                      </div>
                    )}

                    <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

                    <label className="field-group">
                      <span className="field-label">Ваше имя *</span>
                      <input
                        className="field-input"
                        required
                        placeholder="Анна"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </label>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <label className="field-group">
                        <span className="field-label">Телефон *</span>
                        <input
                          className="field-input"
                          required
                          placeholder="+375 (29) 000-00-00"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </label>
                      <label className="field-group">
                        <span className="field-label">Ник в мессенджере (опц.)</span>
                        <input
                          className="field-input"
                          placeholder="@username"
                          value={telegramUsername}
                          onChange={(e) => setTelegramUsername(e.target.value)}
                        />
                      </label>
                    </div>

                    <label className="field-group">
                      <span className="field-label">Желаемая дата готовности * (от {minLeadDays} дн.)</span>
                      <input
                        type="date"
                        className="field-input"
                        required
                        min={minDate}
                        value={desiredDate}
                        onChange={(e) => setDesiredDate(e.target.value)}
                      />
                    </label>

                    <label className="field-group">
                      <span className="field-label">Пожелания по встрече (необязательно)</span>
                      <input
                        className="field-input"
                        placeholder="Удобный район, время или день для передачи"
                        value={meetingNote}
                        onChange={(e) => setMeetingNote(e.target.value)}
                      />
                    </label>

                    <div
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: 'var(--bg-surface)',
                        fontSize: '0.84rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Оплата на сайте не производится — вы рассчитываетесь с кондитером лично
                      после согласования деталей.
                    </div>

                    {error && (
                      <div style={{ color: '#a12a2a', fontSize: '0.875rem', fontWeight: 500 }}>
                        {error}
                      </div>
                    )}

                    <button type="submit" className="btn btn-primary" disabled={loading}>
                      <Send size={16} />
                      {loading ? 'Отправляем заявку...' : 'Отправить заявку кондитеру'}
                    </button>
                  </form>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
