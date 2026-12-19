import { motion } from 'framer-motion';
import { Plus, Check } from 'lucide-react';
import type { Product } from '../../types';
import { ProductMedia } from './ProductMedia';

interface Props {
  product: Product;
  inCartQty: number;
  onAdd: (product: Product) => void;
}

export function ProductCard({ product, inCartQty, onAdd }: Props) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        padding: 14,
        paddingBottom: 20,
        borderRadius: 22,
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-card)',
        minWidth: 0,
      }}
    >
      <ProductMedia images={product.images} title={product.title} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingInline: 4, flex: 1 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.8125rem',
            color: 'var(--accent-primary)',
            fontWeight: 500,
          }}
        >
          <span>{product.categoryName || 'Авторский набор'}</span>
          <span style={{ color: 'var(--text-secondary)' }}>Срок от {product.leadDays} дн.</span>
        </div>

        <h3
          style={{
            margin: 0,
            fontSize: '1.2rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            lineHeight: 1.28,
          }}
        >
          {product.title}
        </h3>

        <p
          style={{
            margin: 0,
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.48,
            flex: 1,
          }}
        >
          {product.description}
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginTop: 8,
            paddingTop: 12,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {product.price.toLocaleString('ru-RU')} BYN
          </span>

          <button
            type="button"
            className={inCartQty > 0 ? 'btn btn-secondary' : 'btn btn-primary'}
            onClick={() => onAdd(product)}
            style={{ padding: '10px 18px', fontSize: '0.875rem' }}
          >
            {inCartQty > 0 ? (
              <>
                <Check size={16} /> В заказе ({inCartQty})
              </>
            ) : (
              <>
                <Plus size={16} /> Выбрать
              </>
            )}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
