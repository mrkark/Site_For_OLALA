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

export function OrderTrackingPage({ orderNumber, token, onBack, onOpenTrack }: Props) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="container" style={{ paddingBlock: 56, maxWidth: 820 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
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
