import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import type { OrderRecord } from '../types';
import { getOrderStatus } from '../lib/api';

interface Props {
  orderNumber: string;
  token: string;
  onBack: () => void;
}

const STATUS_TEXT: Record<OrderRecord['status'], string> = {
  new: 'Заявка получена и передана кондитеру',
  confirmed: 'Кондитер подтвердил заказ и детали встречи',
  in_work: 'Кондитер готовит ваш заказ',
  ready: 'Заказ готов — можно встречаться и забирать',
  completed: 'Заказ вручён, спасибо!',
  cancelled: 'Заказ отменён',
};

export function OrderTrackingPage({ orderNumber, token, onBack }: Props) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOrderStatus(orderNumber, token)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err instanceof Error ? err.message : 'Заказ не найден'));
  }, [orderNumber, token]);

  return (
    <div className="container" style={{ paddingBlock: 56, maxWidth: 720 }}>
      <button type="button" className="btn btn-secondary" onClick={onBack} style={{ marginBottom: 24 }}>
        <ArrowLeft size={16} /> Вернуться на витрину
      </button>

      {error ? (
        <div
          style={{
            padding: 28,
            borderRadius: 20,
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {error}
        </div>
      ) : !order ? (
        <p>Загружаем информацию о заказе...</p>
      ) : (
        <div
          style={{
            padding: 32,
            borderRadius: 24,
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--accent-sage)' }}>
            {order.status === 'completed' || order.status === 'ready' ? (
              <CheckCircle2 size={24} />
            ) : (
              <Clock size={24} />
            )}
            <span style={{ fontWeight: 600 }}>{STATUS_TEXT[order.status]}</span>
          </div>

          <h1 className="display-h2">Заказ {order.orderNumber}</h1>

          <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
            Имя: <strong style={{ color: 'var(--text-primary)' }}>{order.customer.fullName}</strong> ·
            Желаемая дата: <strong style={{ color: 'var(--text-primary)' }}>{order.desiredDate}</strong>
          </div>

          {order.items.length > 0 && (
            <div>
              <strong>Готовые наборы:</strong>
              <ul>
                {order.items.map((it) => (
                  <li key={it.productId}>
                    {it.title} × {it.quantity} — {(it.unitPrice * it.quantity).toLocaleString('ru-RU')} BYN
                  </li>
                ))}
              </ul>
            </div>
          )}

          {order.customSpec && (
            <div style={{ padding: 14, borderRadius: 14, backgroundColor: 'var(--bg-surface)' }}>
              <strong>Индивидуальные пожелания:</strong>
              <div style={{ marginTop: 6, fontSize: '0.92rem' }}>
                {order.customSpec.sizeOption && <div>Размер: {order.customSpec.sizeOption}</div>}
                {order.customSpec.flavorProfile && <div>Вкус: {order.customSpec.flavorProfile}</div>}
                {order.customSpec.colorPalette && <div>Палитра: {order.customSpec.colorPalette}</div>}
                {order.customSpec.gingerbreadText && (
                  <div>Надпись: «{order.customSpec.gingerbreadText}»</div>
                )}
                {order.customSpec.wishes && <div>Пожелания: {order.customSpec.wishes}</div>}
              </div>
            </div>
          )}

          <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Оплата и место передачи заказа согласовываются лично с кондитером.
          </div>
        </div>
      )}
    </div>
  );
}
