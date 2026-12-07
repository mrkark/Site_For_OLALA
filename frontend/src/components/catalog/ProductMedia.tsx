import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProductImage } from '../../types';
import { craftSpring } from '../../motion/presets';

interface Props {
  images: ProductImage[];
  title: string;
}

export function ProductMedia({ images, title }: Props) {
  const [index, setIndex] = useState(0);

  // Сброс индекса при смене количества изображений
  useEffect(() => {
    setIndex(0);
  }, [images.length]);

  if (!images.length) {
    return (
      <div
        style={{
          height: 280,
          borderRadius: 16,
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-secondary)',
          fontSize: '0.875rem',
        }}
      >
        Фото готовится
      </div>
    );
  }

  // Ровно 1 изображение — статичный рендер с мягким hover-приближением
  if (images.length === 1) {
    const img = images[0];
    return (
      <div
        style={{
          position: 'relative',
          height: 280,
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <motion.img
          src={img.filePath}
          alt={img.altText || title}
          whileHover={{ scale: 1.035 }}
          transition={craftSpring}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    );
  }

  // Несколько изображений — автоматически активируется слайдер
  const safeIdx = index % images.length;
  const current = images[safeIdx];

  const step = (delta: number) => {
    setIndex((prev) => (prev + delta + images.length) % images.length);
  };

  return (
    <div
      style={{
        position: 'relative',
        height: 280,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={current.id}
          src={current.filePath}
          alt={current.altText || `${title} — фото ${safeIdx + 1}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      </AnimatePresence>

      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 2,
          padding: '4px 10px',
          borderRadius: 999,
          backgroundColor: 'rgba(44, 27, 18, 0.72)',
          color: '#ffffff',
          fontSize: '0.75rem',
          fontWeight: 500,
        }}
      >
        {safeIdx + 1} / {images.length}
      </div>

      <button
        type="button"
        aria-label="Предыдущее фото"
        onClick={() => step(-1)}
        style={{
          position: 'absolute',
          top: '50%',
          left: 10,
          zIndex: 2,
          transform: 'translateY(-50%)',
          width: 34,
          height: 34,
          borderRadius: 999,
          border: 'none',
          backgroundColor: 'rgba(255, 253, 249, 0.92)',
          color: 'var(--text-primary)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <ChevronLeft size={18} />
      </button>

      <button
        type="button"
        aria-label="Следующее фото"
        onClick={() => step(1)}
        style={{
          position: 'absolute',
          top: '50%',
          right: 10,
          zIndex: 2,
          transform: 'translateY(-50%)',
          width: 34,
          height: 34,
          borderRadius: 999,
          border: 'none',
          backgroundColor: 'rgba(255, 253, 249, 0.92)',
          color: 'var(--text-primary)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <ChevronRight size={18} />
      </button>

      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: '50%',
          zIndex: 2,
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 6,
          padding: '5px 10px',
          borderRadius: 999,
          backgroundColor: 'rgba(44, 27, 18, 0.45)',
        }}
      >
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            aria-label={`Показать фото ${i + 1}`}
            onClick={() => setIndex(i)}
            style={{
              width: i === safeIdx ? 16 : 7,
              height: 7,
              padding: 0,
              border: 'none',
              borderRadius: 999,
              backgroundColor: i === safeIdx ? '#ffffff' : 'rgba(255, 255, 255, 0.55)',
              cursor: 'pointer',
              transition: 'width 180ms ease, opacity 180ms ease',
            }}
          />
        ))}
      </div>
    </div>
  );
}
