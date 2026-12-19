import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, RefreshCw, Search, X } from 'lucide-react';
import type { OrderRecord } from '../types';
import { trackOrders } from '../lib/api';
import { OrderStatusCard } from '../components/order/OrderStatusCard';

interface Props {
  onBack: () => void;
}

type LiveStatus = 'connecting' | 'online' | 'offline';

export function TrackOrderPage({ onBack }: Props) {
  const [phone, setPhone] = useState('');
  const [orders, setOrders] = useState<OrderRecord[] | null>(null);
  const [trackedPhone, setTrackedPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting');
  const [completedNotice, setCompletedNotice] = useState<string[] | null>(null);
  const previousOrdersRef = useRef<OrderRecord[] | null>(null);

  const applyOrders = (nextOrders: OrderRecord[]) => {
    const prev = previousOrdersRef.current;
    if (prev && prev.length > 0) {
      const nextIds = new Set(nextOrders.map((order) => order.id));
      const removed = prev.filter((order) => !nextIds.has(order.id));
      if (removed.length > 0) {
        setCompletedNotice(removed.map((order) => order.orderNumber));
      }
    }
    previousOrdersRef.current = nextOrders;
    setOrders(nextOrders);
  };

  const lookup = async (phoneValue = phone) => {
    setLoading(true);
    setError(null);
    try {
      const res = await trackOrders(phoneValue.trim());
      setTrackedPhone(phoneValue.trim());
      applyOrders(res.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось найти заказы');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookup();
  };

  const reset = () => {
    previousOrdersRef.current = null;
    setCompletedNotice(null);
    setOrders(null);
    setTrackedPhone(null);
    setError(null);
    setPhone('');
    setLiveStatus('connecting');
  };

  useEffect(() => {
    if (!trackedPhone) return undefined;
    setLiveStatus('connecting');
    const es = new EventSource(`/api/orders/stream?phone=${encodeURIComponent(trackedPhone)}`);
    const onOrdersEvent = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (Array.isArray(data?.orders)) applyOrders(data.orders);
      } catch {
        // ignore malformed SSE payload
      }
    };
    es.addEventListener('orders', onOrdersEvent as EventListener);
    es.onopen = () => setLiveStatus('online');
    es.onerror = () => setLiveStatus('offline');
    return () => {
      es.removeEventListener('orders', onOrdersEvent as EventListener);
      es.close();
    };
  }, [trackedPhone]);

  return (
    <div className="container" style={{ paddingBlock: 56, maxWidth: 860 }}>
      <button type="button" className="btn btn-secondary" onClick={onBack} style={{ marginBottom: 24 }}>
        <ArrowLeft size={16} /> Вернуться на витрину
      </button>

      {orders ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => lookup()}
              disabled={loading}
            >
              <RefreshCw size={16} /> {loading ? 'Обновляем...' : 'Обновить статус'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={reset}>
              <Search size={16} /> Проверить другой номер
            </button>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Активных заказов: {orders.length}
            </span>
          </div>
          <div
            className={`live-badge ${
              liveStatus === 'online' ? 'is-online' : liveStatus === 'offline' ? 'is-offline' : ''
            }`}
            role="status"
            aria-live="polite"
          >
            <span className="live-dot" aria-hidden="true" />
            {liveStatus === 'online'
              ? 'Статусы обновляются онлайн — без перезагрузки страницы'
              : liveStatus === 'offline'
                ? 'Онлайн-обновление переподключается...'
                : 'Подключаем онлайн-обновления...'}
          </div>
          {completedNotice && completedNotice.length > 0 && (
            <div className="order-completed-notice" role="status" aria-live="polite">
              <CheckCircle2 size={22} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>
                  {completedNotice.length === 1
                    ? `Заказ ${completedNotice[0]} завершён!`
                    : `Завершены заказы: ${completedNotice.join(', ')}`}
                </strong>
                <div style={{ fontSize: '0.88rem', marginTop: 2 }}>
                  Спасибо, что выбирали OLALAВкусная страна. Завершённые заказы больше не
                  отображаются среди активных.
                </div>
              </div>
              <button
                type="button"
                className="order-completed-close"
                onClick={() => setCompletedNotice(null)}
                aria-label="Скрыть уведомление о завершении заказа"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {error && (
            <div style={{ color: '#a12a2a', fontSize: '0.9rem', fontWeight: 500 }}>{error}</div>
          )}
          {orders.length === 0 && !completedNotice ? (
            <div
              style={{
                padding: 24,
                borderRadius: 18,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Активных заказов с этим номером телефона сейчас нет. Возможно, заказ уже завершён —
              свяжитесь с кондитером, если нужна дополнительная информация.
            </div>
          ) : (
            orders.map((order) => <OrderStatusCard key={order.id} order={order} />)
          )}
        </div>
      ) : (
        <>
          <div style={{ maxWidth: 640, marginBottom: 24 }}>
            <h1 className="display-h2">Статус заказа</h1>
            <p style={{ margin: '12px 0 0', color: 'var(--text-secondary)', fontSize: '1.02rem' }}>
              Введите номер телефона, который указывали при оформлении, — покажем все ваши активные
              заказы (кроме завершённых): подтверждён ли заказ, находится ли в работе и готов ли к
              выдаче.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              padding: 'clamp(20px, 3vw, 30px)',
              borderRadius: 24,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              maxWidth: 640,
            }}
          >
            <label className="field-group">
              <span className="field-label">Номер телефона из заявки *</span>
              <input
                className="field-input"
                required
                placeholder="+375 (29) 000-00-00"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
              />
            </label>

            {error && (
              <div style={{ color: '#a12a2a', fontSize: '0.9rem', fontWeight: 500 }}>{error}</div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Search size={16} /> {loading ? 'Ищем заказы...' : 'Проверить статус'}
            </button>

            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Показываем все заказы с этим номером телефона, кроме уже завершённых. Статусы
              обновляются на странице автоматически, как только кондитер меняет статус заказа.
            </p>
          </form>
        </>
      )}
    </div>
  );
}
