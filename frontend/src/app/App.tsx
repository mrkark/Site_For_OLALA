import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ShoppingBag,
  CalendarClock,
  MessageCircle,
  Menu,
  X,
  Phone,
  Instagram,
  MapPin,
  ExternalLink,
  Search,
  KeyRound,
} from 'lucide-react';
import type { CartItem, Category, CustomOrderDraft, Product } from '../types';
import { getCatalog } from '../lib/api';
import { CONTACTS } from '../lib/contacts';
import { ProductCard } from '../components/catalog/ProductCard';
import { HybridConstructor } from '../components/constructor/HybridConstructor';
import { CartDrawer } from '../components/cart/CartDrawer';
import { AdminPanel } from '../components/admin/AdminPanel';
import { OrderTrackingPage } from './OrderTrackingPage';
import { TrackOrderPage } from './TrackOrderPage';
import { craftSpring } from '../motion/presets';

const HERO_IMAGE_PATH = '/uploads/olala-hero-flowers.jpg';

export function App() {
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customDraft, setCustomDraft] = useState<CustomOrderDraft | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const heroDecorY = useTransform(scrollYProgress, [0, 1], [0, -32]);

  const navigate = (to: string) => {
    window.history.pushState({}, '', to);
    setRoute(to);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadCatalog = async (catSlug: string | null = activeCategory) => {
    try {
      const data = await getCatalog(catSlug);
      setCategories(data.categories);
      setProducts(data.products);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadCatalog(activeCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory]);

  // Скрытый вход в админку: доступен только по прямому URL /admin
  const cleanPath = route.split('?')[0];
  if (cleanPath === '/admin') {
    return (
      <AdminPanel
        onBackToSite={() => navigate('/')}
        onCatalogMutated={() => loadCatalog(activeCategory)}
      />
    );
  }

  if (cleanPath === '/track') {
    return <TrackOrderPage onBack={() => navigate('/')} />;
  }

  const orderMatch = /^\/order\/([^/?]+)$/.exec(cleanPath);
  if (orderMatch) {
    const query = new URLSearchParams(route.split('?')[1] || '');
    return (
      <OrderTrackingPage
        orderNumber={decodeURIComponent(orderMatch[1])}
        token={query.get('token') || ''}
        onBack={() => navigate('/')}
        onOpenTrack={() => navigate('/track')}
      />
    );
  }

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((it) => it.product.id === product.id);
      if (existing) {
        return prev.map((it) =>
          it.product.id === product.id ? { ...it, quantity: it.quantity + 1 } : it,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) =>
          it.product.id === productId ? { ...it, quantity: it.quantity + delta } : it,
        )
        .filter((it) => it.quantity > 0),
    );
  };

  const totalItemsCount =
    cart.reduce((sum, it) => sum + it.quantity, 0) + (customDraft ? 1 : 0);

  return (
    <div>
      {/* Responsive Sticky Header (без видимой кнопки входа в админку) */}
      <header className="site-header">
        <div className="container site-header-inner">
          <a
            href="/"
            className="site-brand"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
          >
            OLALAВкусная страна
          </a>

          <nav className="nav-desktop" aria-label="Основная навигация">
            <a href="#catalog" className="nav-link">
              Готовые наборы
            </a>
            <a href="#constructor" className="nav-link">
              Собрать свой заказ
            </a>
            <a href="#process" className="nav-link">
              Сроки и встреча
            </a>
            <a
              href="/track"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                navigate('/track');
              }}
            >
              Статус заказа
            </a>
            <a href="#contacts" className="nav-link">
              Контакты
            </a>
          </nav>

          <div className="nav-actions">
            <div className="nav-contact-icons">
              <a
                href={CONTACTS.phoneHref}
                className="nav-icon-link"
                aria-label={`Позвонить: ${CONTACTS.phoneDisplay}`}
                title={CONTACTS.phoneDisplay}
              >
                <Phone size={17} />
              </a>
              <a
                href={CONTACTS.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-icon-link"
                aria-label={`Instagram ${CONTACTS.instagramHandle}`}
                title={`Instagram ${CONTACTS.instagramHandle}`}
              >
                <Instagram size={17} />
              </a>
            </div>

            <button
              type="button"
              className="btn btn-dark nav-order-btn"
              onClick={() => setDrawerOpen(true)}
              style={{ padding: '10px 16px', fontSize: '0.875rem', whiteSpace: 'nowrap' }}
            >
              <ShoppingBag size={16} />
              Мой заказ {totalItemsCount > 0 ? `(${totalItemsCount})` : ''}
            </button>

            <button
              type="button"
              className="nav-mobile-toggle"
              aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <div className={`nav-mobile-panel ${mobileMenuOpen ? 'is-open' : ''}`}>
          <a href="#catalog" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
            Готовые наборы
          </a>
          <a href="#constructor" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
            Собрать свой заказ
          </a>
          <a href="#process" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
            Сроки и встреча
          </a>
          <a
            href="/track"
            className="nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigate('/track');
            }}
          >
            Статус заказа
          </a>
          <a href="#contacts" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
            Контакты
          </a>
          <div className="nav-mobile-contacts">
            <a href={CONTACTS.phoneHref} className="nav-link">
              <Phone size={15} /> {CONTACTS.phoneDisplay}
            </a>
            <a
              href={CONTACTS.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Instagram size={15} /> {CONTACTS.instagramHandle}
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section (фиксированная фотография, фильтры каталога на неё не влияют) */}
      <section ref={heroRef} style={{ paddingBlock: 'clamp(32px, 5vw, 68px)' }}>
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 'clamp(28px, 5vw, 56px)',
            alignItems: 'center',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={craftSpring}
            style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}
          >
            <h1 className="display-h1">Зефирные букеты и имбирные пряники ручной работы</h1>
            <p style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-secondary)', maxWidth: 520 }}>
              Готовые подарочные наборы и индивидуальные заказы под ваш повод. Изготовление за 3–5
              дней, встреча и оплата — лично с кондитером.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <a href="#catalog" className="btn btn-primary">
                Выбрать готовый вариант
              </a>
              <a href="#constructor" className="btn btn-secondary">
                Собрать свой заказ
              </a>
            </div>
            <div className="hero-contacts">
              <a href={CONTACTS.phoneHref} className="hero-contact-link">
                <Phone size={15} /> {CONTACTS.phoneDisplay}
              </a>
              <a
                href={CONTACTS.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hero-contact-link"
              >
                <Instagram size={15} /> {CONTACTS.instagramHandle}
              </a>
              <span className="hero-contact-link">
                <MapPin size={15} /> {CONTACTS.pickup}
              </span>
            </div>
          </motion.div>

          <div style={{ position: 'relative' }}>
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              style={{
                position: 'absolute',
                top: -22,
                right: -14,
                width: 96,
                height: 96,
                y: heroDecorY,
                zIndex: 2,
                pointerEvents: 'none',
              }}
            >
              <path
                d="M60 12 C74 36, 102 44, 108 60 C84 68, 74 96, 60 108 C48 84, 24 74, 12 60 C34 50, 48 32, 60 12 Z"
                fill="none"
                stroke="#B45E38"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
            </motion.svg>

            <motion.div
              style={{
                y: heroImageY,
                padding: 14,
                borderRadius: 28,
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <img
                src={HERO_IMAGE_PATH}
                alt="Зефирный букет ручной работы"
                style={{
                  width: '100%',
                  height: 'clamp(340px, 46vw, 520px)',
                  objectFit: 'cover',
                  borderRadius: 20,
                }}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog" className="craft-band" style={{ paddingBlock: 'clamp(44px, 6vw, 76px)' }}>
        <div className="container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              marginBottom: 32,
            }}
          >
            <h2 className="display-h2">Готовые варианты на витрине</h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                style={{
                  padding: '9px 18px',
                  borderRadius: 999,
                  border: `1px solid ${activeCategory === null ? 'var(--bg-dark)' : 'var(--border-strong)'}`,
                  backgroundColor: activeCategory === null ? 'var(--bg-dark)' : 'var(--bg-card)',
                  color: activeCategory === null ? 'var(--text-on-dark)' : 'var(--text-primary)',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Все
              </button>
              {categories.map((cat) => {
                const active = activeCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.slug)}
                    style={{
                      padding: '9px 18px',
                      borderRadius: 999,
                      border: `1px solid ${active ? 'var(--bg-dark)' : 'var(--border-strong)'}`,
                      backgroundColor: active ? 'var(--bg-dark)' : 'var(--bg-card)',
                      color: active ? 'var(--text-on-dark)' : 'var(--text-primary)',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: 24,
            }}
          >
            {products.map((product) => {
              const found = cart.find((it) => it.product.id === product.id);
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  inCartQty={found?.quantity || 0}
                  onAdd={addToCart}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Hybrid Custom Order Constructor */}
      <HybridConstructor
        draft={customDraft}
        onSaveDraft={(d) => {
          setCustomDraft(d);
          setDrawerOpen(true);
        }}
        onOpenCheckoutWithDraft={(d) => {
          setCustomDraft(d);
          setDrawerOpen(true);
        }}
      />

      {/* Lead time & personal meeting info */}
      <section id="process" className="craft-band" style={{ paddingBlock: 'clamp(40px, 5vw, 68px)' }}>
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 24,
          }}
        >
          <div
            style={{
              padding: 24,
              borderRadius: 20,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <CalendarClock size={22} color="var(--accent-primary)" />
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Срок изготовления 3–5 дней</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Зефиру и пряничной глазури нужно время на созревание и стабилизацию, чтобы букет
              доехал идеальным.
            </p>
          </div>

          <div
            style={{
              padding: 24,
              borderRadius: 20,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <MessageCircle size={22} color="var(--accent-primary)" />
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Встреча и оплата лично</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Никаких онлайн-платежей на сайте: заявка сразу поступает к кондитеру, после чего вы
              договариваетесь о передаче заказа.
            </p>
          </div>
        </div>
      </section>

      {/* Contacts */}
      <section id="contacts" style={{ paddingBlock: 'clamp(40px, 5vw, 68px)' }}>
        <div className="container">
          <div style={{ maxWidth: 720, marginBottom: 28 }}>
            <h2 className="display-h2">Связаться с кондитером</h2>
            <p style={{ margin: '12px 0 0', color: 'var(--text-secondary)', fontSize: '1.05rem' }}>
              Оформить заказ можно прямо на сайте, а если удобнее — позвонить, написать в Viber или
              Instagram Direct. Кондитер Ольга подскажет по вкусам, срокам и самовывозу.
            </p>
          </div>

          <div className="contacts-grid">
            <article className="contact-card">
              <div className="contact-card-icon">
                <Phone size={22} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Телефон и Viber</h3>
              <a href={CONTACTS.phoneHref} className="contact-big-link">
                {CONTACTS.phoneDisplay}
              </a>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                Позвоните или напишите в Viber — поможем выбрать зефирный букет или имбирные пряники
                и согласуем дату.
              </p>
              <div className="contact-actions">
                <a href={CONTACTS.phoneHref} className="btn btn-primary">
                  <Phone size={16} /> Позвонить
                </a>
                <a href={CONTACTS.viberHref} className="btn btn-secondary">
                  <MessageCircle size={16} /> Viber
                </a>
              </div>
              <span className="contact-note">
                <MapPin size={14} /> {CONTACTS.city} · самовывоз, оплата при встрече
              </span>
            </article>

            <article className="contact-card">
              <div className="contact-card-icon">
                <Instagram size={22} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Instagram</h3>
              <a
                href={CONTACTS.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-big-link"
              >
                {CONTACTS.instagramHandle}
              </a>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                Новинки, фотографии работ и идеи для подарков. Заказать можно в Direct или прямо на
                сайте.
              </p>
              <div className="contact-actions">
                <a
                  href={CONTACTS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  <Instagram size={16} /> Открыть Instagram
                </a>
                <a
                  href={CONTACTS.instagramDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <ExternalLink size={16} /> Написать в Direct
                </a>
              </div>
              <span className="contact-note">
                <MapPin size={14} /> {CONTACTS.pickup} · заказы за 3–5 дней
              </span>
            </article>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand-block">
              <a
                href="/"
                className="footer-brand"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
              >
                OLALAВкусная страна
              </a>
              <p className="footer-tagline">
                Зефирные букеты и имбирные пряники ручной работы. Минск, самовывоз · оплата при
                встрече с кондитером.
              </p>
              <div className="footer-socials">
                <a href={CONTACTS.phoneHref} className="footer-contact-link">
                  <Phone size={15} /> {CONTACTS.phoneDisplay}
                </a>
                <a
                  href={CONTACTS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-contact-link"
                >
                  <Instagram size={15} /> {CONTACTS.instagramHandle}
                </a>
              </div>
            </div>

            <div className="footer-col">
              <span className="footer-heading">Навигация</span>
              <nav className="footer-nav" aria-label="Навигация в подвале">
                <a href="#catalog" className="footer-nav-link">
                  Готовые наборы
                </a>
                <a href="#constructor" className="footer-nav-link">
                  Собрать свой заказ
                </a>
                <a href="#process" className="footer-nav-link">
                  Сроки и встреча
                </a>
                <a
                  href="/track"
                  className="footer-nav-link"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/track');
                  }}
                >
                  Статус заказа
                </a>
                <a href="#contacts" className="footer-nav-link">
                  Контакты
                </a>
              </nav>
            </div>

            <div className="footer-col">
              <span className="footer-heading">Как заказать</span>
              <p className="footer-info-text">
                Выберите готовый набор или соберите индивидуальный заказ. Изготовление — 3–5 дней,
                оплата и встреча — лично с кондитером.
              </p>
              <a
                href="/track"
                className="footer-track-link"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/track');
                }}
              >
                <Search size={15} /> Проверить статус
              </a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © 2026 OLALAВкусная страна · Заказы за 3–5 дней · Личная встреча и оплата по
              договорённости
            </span>
            {/* Невидимая кнопка входа в админ-панель для кондитера: правый нижний угол подвала */}
            <button
              type="button"
              className="admin-secret-button"
              onClick={() => navigate('/admin')}
              aria-label="Вход для кондитера"
            >
              <KeyRound size={15} />
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={cart}
        customDraft={customDraft}
        onUpdateQty={updateCartQty}
        onClearCustomDraft={() => setCustomDraft(null)}
        onOrderSuccess={() => {
          setCart([]);
          setCustomDraft(null);
        }}
        onNavigateTracking={(url) => navigate(url)}
      />
    </div>
  );
}
