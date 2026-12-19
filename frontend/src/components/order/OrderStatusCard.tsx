import { CheckCircle2, Clock, XCircle, Phone, Instagram } from 'lucide-react';
import type { OrderRecord } from '../../types';
import { CONTACTS } from '../../lib/contacts';

const KIND_LABEL: Record<NonNullable<OrderRecord['customSpec']>['productKind'], string> = {
  zephyr: 'Зефирный букет',
  gingerbread: 'Имбирные пряники',
  combo: 'Комбо-набор',
};

const STATUS_BANNER: Record<OrderRecord['status'], string> = {
  new: 'Заявка получена и передана кондитеру',
  confirmed: 'Кондитер подтвердил заказ и детали встречи',
  in_work: 'Кондитер готовит ваш заказ',
  ready: 'Заказ готов — можно встречаться и забирать',
  completed: 'Заказ вручён, спасибо!',
  cancelled: 'Заказ отменён',
};

const STATUS_STEPS: Array<{ status: OrderRecord['status']; title: string; description: string }> = [
  { status: 'new', title: 'Заявка получена', description: 'Передана кондитеру' },
  { status: 'confirmed', title: 'Подтверждён', description: 'Детали и встреча согласованы' },
  { status: 'in_work', title: 'В работе', description: 'Кондитер готовит заказ' },
  { status: 'ready', title: 'Готов к выдаче', description: 'Можно забирать' },
  { status: 'completed', title: 'Завершён', description: 'Заказ вручён' },
];

function formatDateRu(iso?: string | null) {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

function formatDateTime(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderStatusCard({ order }: { order: OrderRecord }) {
  const isCancelled = order.status === 'cancelled';
  const currentStepIndex = STATUS_STEPS.findIndex((step) => step.status === order.status);
  const updatedAtText = formatDateTime(order.updatedAt || order.createdAt);
  const BannerIcon = isCancelled
    ? XCircle
    : order.status === 'ready' || order.status === 'completed'
      ? CheckCircle2
      : Clock;

  const bannerStyles = isCancelled
    ? { backgroundColor: '#fbe9e7', borderColor: '#e3b5af', color: '#8f2c22' }
    : order.status === 'ready' || order.status === 'completed'
      ? { backgroundColor: 'var(--accent-sage-bg)', borderColor: '#b5c7b0', color: 'var(--accent-sage)' }
      : { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        style={{
          padding: '18px 20px',
          borderRadius: 18,
          border: '1px solid',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontWeight: 600,
          ...bannerStyles,
        }}
      >
        <BannerIcon size={24} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: '1.05rem' }}>{STATUS_BANNER[order.status]}</span>
          {updatedAtText && (
            <span style={{ fontSize: '0.8rem', fontWeight: 400, opacity: 0.85 }}>
              Обновлено: {updatedAtText}
            </span>
          )}
        </div>
      </div>

      <section aria-label="Этапы заказа">
        <div className="order-steps">
          {STATUS_STEPS.map((step, idx) => {
            const state = isCancelled
              ? 'cancelled'
              : order.status === 'completed'
                ? 'done'
                : idx < currentStepIndex
                  ? 'done'
                  : idx === currentStepIndex
                    ? 'current'
                    : 'upcoming';
            return (
              <div key={step.status} className={`order-step is-${state}`}>
                <div className="order-step-dot" aria-hidden="true">
                  {state === 'done' ? '✓' : idx + 1}
                </div>
                <div className="order-step-title">{step.title}</div>
                <div className="order-step-desc">{step.description}</div>
              </div>
            );
          })}
        </div>
      </section>

      <div
        style={{
          padding: 28,
          borderRadius: 24,
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <h2 className="display-h2" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)' }}>
          Заказ {order.orderNumber}
        </h2>

        <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
          Имя: <strong style={{ color: 'var(--text-primary)' }}>{order.customer.fullName}</strong> ·
          Желаемая дата: <strong style={{ color: 'var(--text-primary)' }}>{formatDateRu(order.desiredDate)}</strong>
        </div>

        {order.items.length > 0 && (
          <div>
            <strong>Готовые наборы:</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
              {order.items.map((it) => (
                <li key={it.productId}>
                  {it.title} × {it.quantity} — {(it.unitPrice * it.quantity).toLocaleString('ru-RU')} BYN
                </li>
              ))}
            </ul>
          </div>
        )}

        {order.estimatedPrice !== null && (
          <div style={{ fontSize: '0.95rem' }}>
            Предварительная сумма готовых позиций:{' '}
            <strong>{order.estimatedPrice.toLocaleString('ru-RU')} BYN</strong>
          </div>
        )}

        {order.customSpec && (
          <div style={{ padding: 14, borderRadius: 14, backgroundColor: 'var(--bg-surface)' }}>
            <strong>
              Индивидуальный заказ · {KIND_LABEL[order.customSpec.productKind] || order.customSpec.productKind}
            </strong>
            <div style={{ marginTop: 6, fontSize: '0.92rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {order.customSpec.sizeOption && <div>Размер: {order.customSpec.sizeOption}</div>}
              {order.customSpec.flavorProfile && <div>Вкус: {order.customSpec.flavorProfile}</div>}
              {order.customSpec.colorPalette && <div>Палитра: {order.customSpec.colorPalette}</div>}
              {order.customSpec.gingerbreadText && (
                <div>Надпись: «{order.customSpec.gingerbreadText}»</div>
              )}
              {order.customSpec.occasion && <div>Повод: {order.customSpec.occasion}</div>}
              {order.customSpec.budgetRange && <div>Ориентир: {order.customSpec.budgetRange}</div>}
              {order.customSpec.wishes && <div>Пожелания: {order.customSpec.wishes}</div>}
              {order.customSpec.referenceImagePath && (
                <a
                  href={order.customSpec.referenceImagePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
                >
                  Открыть прикреплённый референс
                </a>
              )}
            </div>
          </div>
        )}

        <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Оплата и место передачи заказа согласовываются лично с кондитером. Статус обновляет
          кондитер — нажмите «Обновить статус», чтобы увидеть актуальные изменения.
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 20px', fontSize: '0.9rem' }}>
          <a
            href={CONTACTS.phoneHref}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--accent-primary)',
              fontWeight: 600,
            }}
          >
            <Phone size={15} /> {CONTACTS.phoneDisplay}
          </a>
          <a
            href={CONTACTS.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--accent-primary)',
              fontWeight: 600,
            }}
          >
            <Instagram size={15} /> {CONTACTS.instagramHandle}
          </a>
        </div>
      </div>
    </div>
  );
}
