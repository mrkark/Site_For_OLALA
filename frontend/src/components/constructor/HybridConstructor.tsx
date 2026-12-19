import { useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Sparkles, X } from 'lucide-react';
import type { CustomOrderDraft } from '../../types';
import { craftSpring } from '../../motion/presets';

interface Props {
  draft: CustomOrderDraft | null;
  onSaveDraft: (draft: CustomOrderDraft) => void;
  onOpenCheckoutWithDraft: (draft: CustomOrderDraft) => void;
}

const KIND_OPTIONS: Array<{ value: CustomOrderDraft['productKind']; label: string }> = [
  { value: 'zephyr', label: 'Зефирный букет' },
  { value: 'gingerbread', label: 'Имбирные пряники' },
  { value: 'combo', label: 'Комбо-набор' },
];

const SIZE_OPTIONS = ['Мини (9–11 шт.)', 'Размер M (15–19 шт.)', 'Размер L (25+ шт.)', 'На усмотрение кондитера'];
const FLAVOR_OPTIONS = ['Яблоко-малина', 'Чёрная смородина', 'Ваниль-мята', 'Пряный имбирь и мёд'];
const PALETTE_OPTIONS = ['Нежно-розовая', 'Кремово-пудровая', 'Ягодный акцент', 'Подберёт кондитер'];

type DraftForm = Omit<CustomOrderDraft, 'productKind'> & {
  productKind: CustomOrderDraft['productKind'] | '';
};

function createInitialForm(draft: CustomOrderDraft | null): DraftForm {
  if (draft) return { ...draft };
  return {
    productKind: '',
    sizeOption: '',
    flavorProfile: '',
    colorPalette: '',
    gingerbreadText: '',
    occasion: '',
    budgetRange: '',
    wishes: '',
    referenceFile: null,
    referencePreviewUrl: null,
  };
}

export function HybridConstructor({ draft, onSaveDraft, onOpenCheckoutWithDraft }: Props) {
  const [form, setForm] = useState<DraftForm>(() => createInitialForm(draft));
  const canSubmit = form.productKind !== '';
  const buildDraft = (): CustomOrderDraft => ({
    ...form,
    productKind: form.productKind as CustomOrderDraft['productKind'],
  });

  const toggleChip = (field: 'sizeOption' | 'flavorProfile' | 'colorPalette', val: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field] === val ? '' : val,
    }));
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setForm((prev) => ({ ...prev, referenceFile: file, referencePreviewUrl: url }));
  };

  return (
    <section
      id="constructor"
      style={{
        paddingBlock: 'clamp(48px, 6vw, 84px)',
      }}
    >
      <div className="container">
        <div style={{ maxWidth: 740, marginBottom: 32 }}>
          <h2 className="display-h2">Гибридный конструктор индивидуального заказа</h2>
          <p style={{ margin: '12px 0 0', color: 'var(--text-secondary)', fontSize: '1.05rem' }}>
            Готовые наборы из каталога выше можно заказать отдельно. Этот конструктор нужен только для
            индивидуального заказа: отметьте подходящие параметры или опишите задумку своими словами —
            необязательные поля можно пропустить. Кондитер уточнит детали и итоговую стоимость лично.
          </p>
        </div>

        <div className="constructor-grid">
          {/* Left: Hybrid Form */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
              padding: 'clamp(20px, 3vw, 32px)',
              borderRadius: 24,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {/* Step 1: Required */}
            <div>
              <div style={{ fontWeight: 600, marginBottom: 10, fontSize: '0.95rem' }}>
                1. Что готовим? *
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {KIND_OPTIONS.map((opt) => {
                  const active = form.productKind === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, productKind: opt.value }))}
                      style={{
                        padding: '10px 18px',
                        borderRadius: 999,
                        border: `1px solid ${active ? 'var(--bg-dark)' : 'var(--border-strong)'}`,
                        backgroundColor: active ? 'var(--bg-dark)' : 'var(--bg-canvas)',
                        color: active ? 'var(--text-on-dark)' : 'var(--text-primary)',
                        fontWeight: 500,
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                        transition: 'background-color 160ms ease, color 160ms ease',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Optional Size */}
            <div>
              <div style={{ fontWeight: 600, marginBottom: 10, fontSize: '0.95rem' }}>
                2. Размер / объём{' '}
                <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>(необязательно)</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SIZE_OPTIONS.map((opt) => {
                  const active = form.sizeOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleChip('sizeOption', opt)}
                      style={{
                        padding: '8px 15px',
                        borderRadius: 999,
                        border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        color: 'var(--text-primary)',
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Optional Flavor & Palette */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: 10, fontSize: '0.95rem' }}>
                  3. Вкус{' '}
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>(необязательно)</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {FLAVOR_OPTIONS.map((opt) => {
                    const active = form.flavorProfile === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleChip('flavorProfile', opt)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 999,
                          border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={{ fontWeight: 600, marginBottom: 10, fontSize: '0.95rem' }}>
                  4. Цветовая палитра{' '}
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>(необязательно)</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {PALETTE_OPTIONS.map((opt) => {
                    const active = form.colorPalette === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleChip('colorPalette', opt)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 999,
                          border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 4: Free-form fields (all optional) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
              <label className="field-group">
                <span className="field-label">Надпись на прянике / открытке (опц.)</span>
                <input
                  className="field-input"
                  placeholder="Например: Любимой маме"
                  value={form.gingerbreadText || ''}
                  onChange={(e) => setForm((p) => ({ ...p, gingerbreadText: e.target.value }))}
                />
              </label>

              <label className="field-group">
                <span className="field-label">Повод и ориентир бюджета (опц.)</span>
                <input
                  className="field-input"
                  placeholder="Юбилей, до 100 BYN"
                  value={form.budgetRange || ''}
                  onChange={(e) => setForm((p) => ({ ...p, budgetRange: e.target.value }))}
                />
              </label>
            </div>

            <label className="field-group">
              <span className="field-label">Свободные пожелания (опц.)</span>
              <textarea
                className="field-input"
                rows={3}
                placeholder="Опишите идею, форму пряников, любимые цветы или ограничения по продуктам..."
                value={form.wishes || ''}
                onChange={(e) => setForm((p) => ({ ...p, wishes: e.target.value }))}
              />
            </label>

            {/* Reference photo upload */}
            <div>
              <span className="field-label" style={{ display: 'block', marginBottom: 8 }}>
                Фото-референс или пример палитры (необязательно)
              </span>
              {form.referencePreviewUrl ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <img
                    src={form.referencePreviewUrl}
                    alt="Прикреплённый референс"
                    style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1, fontSize: '0.875rem' }}>
                    <div style={{ fontWeight: 600 }}>{form.referenceFile?.name}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>Отправится вместе с заявкой кондитеру</div>
                  </div>
                  <button
                    type="button"
                    aria-label="Удалить референс"
                    onClick={() =>
                      setForm((p) => ({ ...p, referenceFile: null, referencePreviewUrl: null }))
                    }
                    className="btn btn-secondary"
                    style={{ padding: 8 }}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    padding: 16,
                    borderRadius: 14,
                    border: '1px dashed var(--accent-primary)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--accent-primary)',
                    fontWeight: 500,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                  }}
                >
                  <Upload size={18} />
                  <span>Прикрепить картинку-референс (JPG, PNG, WEBP)</span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Right: Live Spring Summary Card */}
          <motion.aside
            layout
            transition={craftSpring}
            className="constructor-summary"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Sparkles size={20} color="var(--accent-primary)" />
              <h3
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.75rem',
                  fontWeight: 700,
                }}
              >
                Ваш черновик индивидуального заказа
              </h3>
            </div>

            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: '0.9375rem',
                color: 'var(--text-primary)',
              }}
            >
              <li>
                <strong>Основа:</strong>{' '}
                {KIND_OPTIONS.find((k) => k.value === form.productKind)?.label || 'не выбрано'}
              </li>
              {form.sizeOption && (
                <li>
                  <strong>Размер:</strong> {form.sizeOption}
                </li>
              )}
              {form.flavorProfile && (
                <li>
                  <strong>Вкус:</strong> {form.flavorProfile}
                </li>
              )}
              {form.colorPalette && (
                <li>
                  <strong>Палитра:</strong> {form.colorPalette}
                </li>
              )}
              {form.gingerbreadText && (
                <li>
                  <strong>Надпись:</strong> «{form.gingerbreadText}»
                </li>
              )}
              {form.budgetRange && (
                <li>
                  <strong>Ориентир / повод:</strong> {form.budgetRange}
                </li>
              )}
              {form.referenceFile && <li>Референс прикреплён ({form.referenceFile.name})</li>}
            </ul>

            <div
              style={{
                padding: 14,
                borderRadius: 12,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
              }}
            >
              Изготовление занимает <strong>3–5 дней</strong>. Оплата и время встречи обсуждаются
              лично с кондитером после отправки заявки.
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {!canSubmit && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: 'var(--accent-soft)',
                    fontSize: '0.85rem',
                    color: 'var(--text-primary)',
                  }}
                >
                  Сначала выберите в шаге 1, что готовим (зефир, пряники или комбо), — тогда
                  индивидуальный заказ можно будет добавить в корзину.
                </div>
              )}
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canSubmit}
                onClick={() => {
                  if (canSubmit) onOpenCheckoutWithDraft(buildDraft());
                }}
              >
                Оформить индивидуальный заказ
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!canSubmit}
                onClick={() => {
                  if (canSubmit) onSaveDraft(buildDraft());
                }}
              >
                Добавить индивидуальный заказ к корзине
              </button>
            </div>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
