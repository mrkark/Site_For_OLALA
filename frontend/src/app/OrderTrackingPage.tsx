import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Search } from 'lucide-react';
import type { OrderRecord } from '../types';
import { getOrderStatus } from '../lib/api';
import { OrderStatusCard } from '../components/order/OrderStatusCard';

interface Props {
  orderNumber: string;
  token: string;
  onBack: () => void;
  onOpenTrack?: () => void;
}

type LiveStatus = 'connecting' | 'online' | 'offline';

export function OrderTrackingPage({ orderNumber, token, onBack, onOpenTrack }: Props) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting');

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getOrderStatus(orderNumber, token);
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Заказ не найден');
    } finally {
      setLoading(false);
    }
  }, [orderNumber, token]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const hasOrder = Boolean(order);
  useEffect(() => {
    if (!hasOrder || !token) return undefined;
    setLiveStatus('connecting');
    const es = new EventSource(
      `/api/orders/${encodeURIComponent(orderNumber)}/stream?token=${encodeURIComponent(token)}`,
    );
    const onOrderEvent = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (data?.order) setOrder(data.order);
      } catch {
        // ignore malformed SSE payload
      }
    };
    es.addEventListener('order', onOrderEvent as EventListener);
    es.onopen = () => setLiveStatus('online');
    es.onerror = () => setLiveStatus('offline');
    return () => {
      es.removeEventListener('order', onOrderEvent as EventListener);
      es.close();
    };
  }, [hasOrder, orderNumber, token]);

  return (
    <div className="container" style={{ paddingBlock: 56, maxWidth: 820 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} /> Вернуться на витрину
        </button>
        {order && (
          <button type="button" className="btn btn-secondary" onClick={loadOrder} disabled={loading}>
            <RefreshCw size={16} /> {loading ? 'Обновляем...' : 'Обновить статус'}
          </button>
        )}
        {onOpenTrack && (
          <button type="button" className="btn btn-secondary" onClick={onOpenTrack}>
            <Search size={16} /> Проверить статус по телефону
          </button>
        )}
      </div>

      {order && (
        <div
          className={`live-badge ${
            liveStatus === 'online' ? 'is-online' : liveStatus === 'offline' ? 'is-offline' : ''
          }`}
          style={{ marginBottom: 18 }}
          role="status"
          aria-live="polite"
        >
          <span className="live-dot" aria-hidden="true" />
          {liveStatus === 'online'
            ? 'Статус обновляется онлайн — без перезагрузки страницы'
            : liveStatus === 'offline'
              ? 'Онлайн-обновление переподключается...'
              : 'Подключаем онлайн-обновления...'}
        </div>
      )}

      {error ? (
        <div
          style={{
            padding: 28,
            borderRadius: 20,
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            alignItems: 'flex-start',
          }}
        >
          <span>{error}</span>
          {onOpenTrack && (
            <button type="button" className="btn btn-primary" onClick={onOpenTrack}>
              <Search size={16} /> Проверить статус по телефону
            </button>
          )}
        </div>
      ) : !order ? (
        <p>{loading ? 'Загружаем информацию о заказе...' : 'Заказ не найден'}</p>
      ) : (
        <OrderStatusCard order={order} />
      )}
    </div>
  );
}
