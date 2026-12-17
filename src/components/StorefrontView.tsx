import { useEffect, useState } from 'react';
import {
  ArrowDown,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  CreditCard,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  COFFEE_SIZES,
  CTA_BANNER_IMAGE_URL,
  HERO_IMAGE_URL,
  PARISIAN_QUOTES,
  PAYMENT_METHODS,
  formatCOP,
} from '../data/catalog';
import { FIELD_LIMITS, placeOrderAtomic } from '../lib/firebase';
import type {
  AppView,
  CartItem,
  CoffeeCategory,
  CoffeeProduct,
  Order,
  PaymentMethod,
} from '../types';
import { BrandLogo } from './BrandLogo';
import { CoffeeImage } from './CoffeeImage';

interface StorefrontViewProps {
  coffees: CoffeeProduct[];
  cart: CartItem[];
  ordersHistory: Order[];
  firebaseConnected: boolean;
  onAddToCart: (item: Omit<CartItem, 'uid'>) => void;
  onChangeQty: (uid: string, delta: number) => void;
  onOrderCreated: (order: Order) => void;
  onNavigate: (view: AppView, orderId?: string) => void;
  onShowToast: (msg: string) => void;
}

export function StorefrontView({
  coffees,
  cart,
  ordersHistory,
  firebaseConnected,
  onAddToCart,
  onChangeQty,
  onOrderCreated,
  onNavigate,
  onShowToast,
}: StorefrontViewProps) {
  const [scrolled, setScrolled] = useState(false);
  const [currentFilter, setCurrentFilter] = useState<'todos' | CoffeeCategory>('todos');
  const [quoteIdx, setQuoteIdx] = useState(0);

  // Coffee detail modal state
  const [selectedCoffee, setSelectedCoffee] = useState<CoffeeProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>(COFFEE_SIZES[1].label);
  const [selectedSizeExtra, setSelectedSizeExtra] = useState<number>(COFFEE_SIZES[1].extra);
  const [modalNotes, setModalNotes] = useState('');

  // Orders drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'cart' | 'history'>('cart');

  // Checkout form state
  const [custName, setCustName] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('Nequi');
  const [checkoutError, setCheckoutError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Confirmation modal state
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % PARISIAN_QUOTES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleCoffees = coffees.filter((c) => c.available);
  const filteredCoffees =
    currentFilter === 'todos'
      ? visibleCoffees
      : visibleCoffees.filter((c) => c.category === currentFilter);

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);

  const openCoffeeModal = (coffee: CoffeeProduct) => {
    setSelectedCoffee(coffee);
    setSelectedSize(COFFEE_SIZES[1].label);
    setSelectedSizeExtra(COFFEE_SIZES[1].extra);
    setModalNotes('');
  };

  const handleAddSelectedCoffee = () => {
    if (!selectedCoffee) return;
    onAddToCart({
      id: selectedCoffee.id,
      name: selectedCoffee.name,
      size: selectedSize,
      notes: modalNotes.trim().slice(0, FIELD_LIMITS.NOTES_MAX),
      unitPrice: selectedCoffee.price + selectedSizeExtra,
      qty: 1,
      image: selectedCoffee.image,
    });
    setSelectedCoffee(null);
  };

  const handleQuickAdd = (coffee: CoffeeProduct) => {
    onAddToCart({
      id: coffee.id,
      name: coffee.name,
      size: COFFEE_SIZES[0].label,
      notes: '',
      unitPrice: coffee.price,
      qty: 1,
      image: coffee.image,
    });
  };

  const openDrawer = (tab: 'cart' | 'history') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const handleConfirmOrder = async () => {
    const name = custName.trim();
    const address = custAddress.trim();
    const phone = custPhone.trim();

    if (name.length < FIELD_LIMITS.NAME_MIN) {
      setCheckoutError('Por favor ingresa tu nombre completo (mínimo 2 caracteres).');
      return;
    }
    if (address.length < FIELD_LIMITS.ADDRESS_MIN) {
      setCheckoutError('Por favor ingresa una dirección de entrega válida en Medellín.');
      return;
    }
    if (phone.length < FIELD_LIMITS.PHONE_MIN) {
      setCheckoutError('Por favor ingresa un número de teléfono o WhatsApp válido.');
      return;
    }
    if (cart.length === 0) {
      setCheckoutError('Tu carrito está vacío.');
      return;
    }

    setCheckoutError('');
    setSubmitting(true);

    const orderId = `ESLV-${Math.floor(100000 + Math.random() * 900000)}`;
    const dateStr = new Date().toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const sanitizedItems = cart.map((item) => ({
      id: String(item.id),
      name: item.name,
      size: item.size,
      notes: item.notes || '',
      unitPrice: item.unitPrice,
      qty: item.qty,
      image: item.image,
    }));

    try {
      const { order } = await placeOrderAtomic({
        orderId,
        date: dateStr,
        customer: { name, address, phone },
        paymentMethod: selectedPayment,
        items: sanitizedItems,
        total: cartTotal,
      });
      onOrderCreated(order);
      setConfirmedOrder(order);
      setCustName('');
      setCustAddress('');
      setCustPhone('');
      setDrawerOpen(false);
    } catch {
      setCheckoutError(
        'No se pudo registrar el pedido en Firestore. Verifica tu conexión e intenta nuevamente.'
      );
      onShowToast('Error al enviar pedido a Firestore');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ==================== HEADER / NAVEGACIÓN ==================== */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 border-b border-white/10 ${
          scrolled ? 'bg-espresso/95 shadow-xl backdrop-blur-md' : 'bg-espresso/45 backdrop-blur-md'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
          <a href="#inicio" className="focus:outline-none shrink-0">
            <BrandLogo subtitle="Café Americano · Parisino" />
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-xs uppercase tracking-[0.18em] text-ivory/90 font-medium">
            <a href="#inicio" className="hover:text-gold transition-colors whitespace-nowrap shrink-0">
              Inicio
            </a>
            <a href="#frases" className="hover:text-gold transition-colors whitespace-nowrap shrink-0">
              Filosofía
            </a>
            <a href="#carta" className="hover:text-gold transition-colors whitespace-nowrap shrink-0">
              Nuestra Carta
            </a>
            <a href="#contacto" className="hover:text-gold transition-colors whitespace-nowrap shrink-0">
              Boutiques
            </a>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="hover:text-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer uppercase tracking-[0.18em]"
            >
              Seguimiento
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer uppercase tracking-[0.18em]"
            >
              Admin
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-gold/40 text-ivory/90 hover:border-gold hover:text-gold text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <span>Rastrear</span>
            </button>
            <button
              type="button"
              onClick={() => openDrawer('history')}
              className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full border border-gold/40 text-ivory/90 hover:border-gold hover:text-gold text-xs uppercase tracking-wider transition-all duration-300 whitespace-nowrap"
            >
              <Receipt className="w-4 h-4" />
              <span>Mis Pedidos</span>
            </button>
            <button
              type="button"
              onClick={() => openDrawer('cart')}
              className="relative flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-gold text-espresso font-semibold text-xs uppercase tracking-wider hover:bg-goldLight transition-all duration-300 shadow-lg shadow-gold/20 whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Pedido</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-espresso text-gold text-[11px] font-bold tabular-nums">
                {totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== HERO SECTION ==================== */}
      <section
        id="inicio"
        className="relative min-h-screen flex items-center justify-center overflow-hidden bg-espresso text-ivory"
      >
        <div className="absolute inset-0">
          <CoffeeImage
            src={HERO_IMAGE_URL}
            alt="Café americano recién preparado"
            className="w-full h-full object-cover hero-bg-zoom opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-espresso/80 via-espresso/50 to-espresso" />
        </div>

        <div className="pointer-events-none absolute inset-4 sm:inset-8 border border-gold/20 rounded-sm" />

        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center pt-20">
          <div className="french-divider mb-6 animate-fade-up">
            <span className="text-gold text-xs uppercase tracking-[0.35em] font-medium">
              Maison de Café · Medellín
            </span>
          </div>
          <h1 className="font-editorial text-5xl sm:text-7xl lg:text-8xl font-semibold tracking-tight leading-[1.05] text-ivory animate-fade-up-delay-1 [text-wrap:balance]">
            El Sabor <span className="italic text-gold font-normal">de la Vida</span>
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-base sm:text-lg text-ivory/85 font-light leading-relaxed animate-fade-up-delay-2">
            Donde el arte del Café Americano colombiano se encuentra con la elegancia atemporal de
            los salones parisinos. Cada taza es un instante diseñado para despertar tus sentidos.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-up-delay-2">
            <a
              href="#carta"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-gold text-espresso font-semibold text-xs uppercase tracking-[0.22em] hover:bg-goldLight transition-all duration-300 shadow-xl shadow-gold/20 whitespace-nowrap"
            >
              <span>Descubrir nuestra carta</span>
              <ArrowDown className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => openDrawer('history')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full border border-ivory/40 text-ivory hover:border-gold hover:text-gold text-xs uppercase tracking-[0.22em] transition-all duration-300 backdrop-blur-sm whitespace-nowrap"
            >
              <CreditCard className="w-4 h-4" />
              <span>Mis Pedidos y Pagos</span>
            </button>
          </div>

          <div className="mt-16 pt-8 border-t border-white/10 grid grid-cols-3 gap-4 max-w-xl mx-auto text-center animate-fade-up-delay-2">
            <div>
              <p className="font-editorial text-2xl sm:text-3xl text-gold font-semibold tabular-nums">
                {visibleCoffees.length}
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ivory/70">
                Variedades de Autor
              </p>
            </div>
            <div>
              <p className="font-editorial text-2xl sm:text-3xl text-gold font-semibold tabular-nums">
                100%
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ivory/70">
                Origen Colombiano
              </p>
            </div>
            <div>
              <p className="font-editorial text-2xl sm:text-3xl text-gold font-semibold tabular-nums">
                0
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ivory/70">
                Registro Requerido
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== SECCIÓN DE FRASES INSPIRADORAS ==================== */}
      <section id="frases" className="py-20 sm:py-28 bg-cream relative overflow-hidden border-b border-warmBorder">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <span className="text-goldDark text-xs uppercase tracking-[0.35em] font-semibold">
            L&apos;Art de Vivre
          </span>

          <div className="relative mt-8 min-h-[140px] sm:min-h-[120px] flex items-center justify-center">
            <p className="font-editorial italic text-2xl sm:text-4xl text-espresso leading-snug transition-opacity duration-500">
              {PARISIAN_QUOTES[quoteIdx].text}
            </p>
          </div>
          <p className="mt-4 text-xs uppercase tracking-[0.28em] text-mocha/80 font-medium">
            {PARISIAN_QUOTES[quoteIdx].author}
          </p>

          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                setQuoteIdx((prev) => (prev - 1 + PARISIAN_QUOTES.length) % PARISIAN_QUOTES.length)
              }
              aria-label="Frase anterior"
              className="w-10 h-10 rounded-full border border-gold/50 flex items-center justify-center text-espresso hover:bg-gold hover:border-gold transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              {PARISIAN_QUOTES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setQuoteIdx(idx)}
                  aria-label={`Ir a frase ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === quoteIdx ? 'w-7 bg-gold' : 'w-2 bg-gold/30 hover:bg-gold/60'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setQuoteIdx((prev) => (prev + 1) % PARISIAN_QUOTES.length)}
              aria-label="Siguiente frase"
              className="w-10 h-10 rounded-full border border-gold/50 flex items-center justify-center text-espresso hover:bg-gold hover:border-gold transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ==================== CATÁLOGO DE VARIEDADES DE CAFÉ AMERICANO ==================== */}
      <section id="carta" className="py-24 sm:py-32 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="french-divider mb-4">
            <span className="text-goldDark text-xs uppercase tracking-[0.35em] font-semibold">
              La Carte
            </span>
          </div>
          <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold text-espresso [text-wrap:balance]">
            Nuestras Variedades de{' '}
            <span className="italic font-normal text-mocha">Café Americano</span>
          </h2>
          <p className="mt-4 text-mocha/80 text-sm sm:text-base leading-relaxed">
            Cada preparación es extraída al momento con granos de altura y notas aromáticas
            seleccionadas. Haz clic en cualquier variedad para personalizar tu tamaño o añadir
            notas especiales.
          </p>
        </div>

        {/* Filtros elegantes */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-12">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'clasico', label: 'Clásicos & Intensos' },
              { id: 'dulce', label: 'Aromas Dulces' },
              { id: 'especiado', label: 'Especiados & Fríos' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCurrentFilter(f.id)}
              className={`px-5 py-2 rounded-full text-xs uppercase tracking-[0.18em] transition-all whitespace-nowrap ${
                currentFilter === f.id
                  ? 'font-semibold bg-espresso text-gold border border-espresso'
                  : 'font-medium bg-transparent text-mocha border border-warmBorder hover:border-gold'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Grid de tarjetas de café */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {filteredCoffees.map((coffee) => {
            const outOfStock = coffee.stock <= 0;
            return (
              <article
                key={coffee.id}
                onClick={() => !outOfStock && openCoffeeModal(coffee)}
                className={`coffee-card group bg-white rounded-3xl overflow-hidden border border-warmBorder flex flex-col ${
                  outOfStock ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <div className="relative h-56 overflow-hidden bg-espresso">
                  <CoffeeImage
                    src={coffee.image}
                    alt={coffee.name}
                    className="card-img w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/65 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-espresso/85 backdrop-blur-sm text-gold text-[10px] uppercase tracking-[0.18em] border border-gold/30">
                    {outOfStock ? 'Agotado' : coffee.badge}
                  </span>
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-ivory/95 text-espresso font-bold text-xs shadow-md tabular-nums">
                    {formatCOP(coffee.price)}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-editorial text-2xl font-semibold text-espresso group-hover:text-goldDark transition-colors leading-tight">
                      {coffee.name}
                    </h3>
                    <p className="mt-2 text-xs text-mocha/80 leading-relaxed">
                      {coffee.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-warmBorder/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-goldDark font-semibold">
                      {outOfStock ? 'Sin stock' : 'Personalizar'}
                    </span>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickAdd(coffee);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-espresso text-gold hover:bg-gold hover:text-espresso disabled:opacity-40 disabled:pointer-events-none text-[11px] font-semibold transition-all whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Añadir</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ==================== SECCIÓN DE EXPERIENCIA / CTA INTERMEDIO ==================== */}
      <section className="relative py-24 bg-espresso text-ivory overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <CoffeeImage
            src={CTA_BANNER_IMAGE_URL}
            alt="Ambiente de café parisino"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <Sparkles className="w-8 h-8 text-gold mx-auto mb-5" />
          <h3 className="font-editorial text-3xl sm:text-5xl font-semibold leading-tight [text-wrap:balance]">
            “El aroma de un buen café americano no solo despierta el cuerpo,{' '}
            <span className="italic text-gold font-normal">abraza el alma</span>.”
          </h3>
          <p className="mt-5 text-ivory/75 max-w-xl mx-auto text-sm sm:text-base">
            Realiza tu pedido en segundos sin necesidad de crear cuenta. Tus órdenes se sincronizan
            automáticamente en Firebase Firestore y puedes seguirlas en tiempo real.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => openDrawer('cart')}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-gold text-espresso font-semibold text-xs uppercase tracking-[0.22em] hover:bg-goldLight transition-all shadow-xl whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Ver mi pedido y pagar</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-full border border-gold/50 text-gold hover:bg-gold hover:text-espresso font-semibold text-xs uppercase tracking-[0.22em] transition-all whitespace-nowrap"
            >
              <span>Seguimiento en Vivo</span>
            </button>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER / DIRECCIONES, CONTACTOS Y CREADORES ==================== */}
      <footer id="contacto" className="bg-[#14100E] text-ivory/90 pt-20 pb-12 border-t border-gold/25">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-16 border-b border-white/10">
            <div className="space-y-5">
              <BrandLogo subtitle="Café Americano de Autor" animated={false} />
              <p className="text-sm text-ivory/65 leading-relaxed">
                Un rincón de inspiración francesa en Medellín dedicado a exaltar la pureza, aroma
                y elegancia del Café Americano.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="text-xs text-gold hover:underline uppercase tracking-wider"
                >
                  Seguimiento de Pedido
                </button>
                <span className="text-ivory/30">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="text-xs text-gold hover:underline uppercase tracking-wider"
                >
                  Panel Admin
                </button>
              </div>
            </div>

            <div>
              <h5 className="font-editorial text-xl text-gold mb-5">Nuestras Boutiques</h5>
              <ul className="space-y-4 text-sm text-ivory/75">
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-gold shrink-0 mt-1" />
                  <div>
                    <p className="text-ivory font-medium">Sede El Poblado</p>
                    <p className="text-xs text-ivory/60">
                      Calle 10 # 37-28, Parque Lleras
                      <br />
                      Medellín, Antioquia, Colombia
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-gold shrink-0 mt-1" />
                  <div>
                    <p className="text-ivory font-medium">Sede Laureles</p>
                    <p className="text-xs text-ivory/60">
                      Circular 73B # 39-14, Segundo Parque
                      <br />
                      Medellín, Antioquia, Colombia
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div>
              <h5 className="font-editorial text-xl text-gold mb-5">Contacto &amp; Horarios</h5>
              <ul className="space-y-3 text-sm text-ivory/75">
                <li className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-gold shrink-0" />
                  <span>+57 300 458 9210</span>
                </li>
                <li className="flex items-center gap-3">
                  <MessageCircle className="w-4 h-4 text-gold shrink-0" />
                  <span>WhatsApp: +57 312 784 6532</span>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-gold shrink-0" />
                  <span>contacto@elsabordelavida.co</span>
                </li>
                <li className="flex items-start gap-3 pt-1">
                  <Clock className="w-4 h-4 text-gold mt-0.5 shrink-0" />
                  <span className="text-xs text-ivory/65">
                    Lun – Sáb: 7:00 a.m. – 9:00 p.m.
                    <br />
                    Dom y Festivos: 8:30 a.m. – 7:00 p.m.
                  </span>
                </li>
              </ul>
            </div>

            <div>
              <h5 className="font-editorial text-xl text-gold mb-5">Síguenos</h5>
              <div className="flex items-center gap-3 mb-8">
                <a
                  href="#contacto"
                  aria-label="Instagram"
                  className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center hover:border-gold hover:text-gold transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="#contacto"
                  aria-label="Facebook"
                  className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center hover:border-gold hover:text-gold transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href="#contacto"
                  aria-label="Correo"
                  className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center hover:border-gold hover:text-gold transition-colors"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-gold/25">
                <p className="text-[10px] uppercase tracking-[0.25em] text-gold mb-1">
                  Fundadores &amp; Creadores
                </p>
                <p className="font-editorial text-lg text-ivory leading-snug">
                  JhonEduar · Francisco Javier · Ares
                </p>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/50">
            <p>© 2026 El Sabor de la Vida. Todos los derechos reservados.</p>
            <p>
              Creado con pasión por{' '}
              <span className="text-gold font-medium">JhonEduar, Francisco Javier y Ares</span>.
            </p>
          </div>
        </div>
      </footer>

      {/* ==================== MODAL DE DETALLE DE CAFÉ ==================== */}
      {selectedCoffee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedCoffee(null)}
            className="absolute inset-0 bg-espresso/75 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-3xl bg-ivory rounded-3xl overflow-hidden shadow-2xl border border-gold/30 grid grid-cols-1 md:grid-cols-2 animate-fade-up">
            <button
              type="button"
              onClick={() => setSelectedCoffee(null)}
              aria-label="Cerrar detalle"
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-espresso/70 text-ivory hover:bg-gold hover:text-espresso flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative h-64 md:h-auto bg-espresso">
              <CoffeeImage
                src={selectedCoffee.image}
                alt={selectedCoffee.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4">
                <span className="px-3 py-1 rounded-full bg-espresso/80 backdrop-blur-sm text-gold text-[10px] uppercase tracking-[0.2em] border border-gold/40">
                  {selectedCoffee.badge}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <h3 className="font-editorial text-3xl font-semibold text-espresso">
                  {selectedCoffee.name}
                </h3>
                <p className="mt-1 text-xl font-semibold text-goldDark tabular-nums">
                  Desde {formatCOP(selectedCoffee.price)}
                </p>
                <p className="mt-3 text-sm text-mocha/85 leading-relaxed">
                  {selectedCoffee.description}
                </p>

                <div className="mt-6">
                  <label className="block text-[11px] uppercase tracking-[0.2em] font-semibold text-mocha mb-2">
                    Elige tu tamaño
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {COFFEE_SIZES.map((sz) => (
                      <button
                        key={sz.label}
                        type="button"
                        onClick={() => {
                          setSelectedSize(sz.label);
                          setSelectedSizeExtra(sz.extra);
                        }}
                        className={`py-2.5 px-2 rounded-xl border text-xs font-medium transition-all ${
                          selectedSize === sz.label
                            ? 'border-espresso bg-espresso text-gold'
                            : 'border-warmBorder text-mocha hover:border-gold'
                        }`}
                      >
                        {sz.shortLabel}{' '}
                        <span className="block text-[10px] opacity-80">{sz.subLabel}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="modalNotes"
                    className="block text-[11px] uppercase tracking-[0.2em] font-semibold text-mocha mb-2"
                  >
                    Notas especiales (opcional)
                  </label>
                  <input
                    id="modalNotes"
                    type="text"
                    maxLength={FIELD_LIMITS.NOTES_MAX}
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    placeholder="Ej: Poco azúcar, extra caliente, leche de almendras..."
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm text-espresso"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddSelectedCoffee}
                className="mt-6 w-full py-3.5 rounded-full bg-espresso text-gold hover:bg-mocha font-semibold text-xs uppercase tracking-[0.22em] transition-all flex items-center justify-center gap-2 shadow-lg"
              >
                <Plus className="w-4 h-4" />
                <span>
                  Añadir al pedido · {formatCOP(selectedCoffee.price + selectedSizeExtra)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DRAWER DE CARRITO, PAGOS E HISTORIAL (FIREBASE) ==================== */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          <div
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-espresso/70 backdrop-blur-sm transition-opacity"
          />
          <aside className="absolute top-0 right-0 h-full w-full max-w-md bg-ivory shadow-2xl border-l border-gold/30 flex flex-col">
            <div className="p-6 border-b border-warmBorder flex items-center justify-between bg-cream/60">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-espresso">
                  Mi Experiencia
                </h3>
                <p className="text-[11px] uppercase tracking-[0.18em] text-goldDark">
                  {firebaseConnected
                    ? 'Conectado a Firebase Firestore'
                    : 'Firebase Firestore · Sin registro'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar panel"
                className="w-9 h-9 rounded-full border border-warmBorder flex items-center justify-center text-espresso hover:bg-espresso hover:text-gold transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 border-b border-warmBorder bg-white/50">
              <button
                type="button"
                onClick={() => setDrawerTab('cart')}
                className={`py-3.5 text-xs uppercase tracking-[0.18em] border-b-2 transition-colors ${
                  drawerTab === 'cart'
                    ? 'font-semibold border-gold text-espresso'
                    : 'font-medium border-transparent text-mocha/70 hover:text-espresso'
                }`}
              >
                Mi Carrito ({totalQty})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('history')}
                className={`py-3.5 text-xs uppercase tracking-[0.18em] border-b-2 transition-colors ${
                  drawerTab === 'history'
                    ? 'font-semibold border-gold text-espresso'
                    : 'font-medium border-transparent text-mocha/70 hover:text-espresso'
                }`}
              >
                Mis Pedidos ({ordersHistory.length})
              </button>
            </div>

            {drawerTab === 'cart' ? (
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {cart.length === 0 ? (
                  <div className="text-center py-14 px-4">
                    <div className="w-16 h-16 rounded-full bg-cream border border-warmBorder flex items-center justify-center mx-auto mb-4 text-goldDark">
                      <Coffee className="w-7 h-7" />
                    </div>
                    <p className="font-editorial text-2xl text-espresso">Tu pedido está vacío</p>
                    <p className="mt-2 text-xs text-mocha/75">
                      Explora nuestra carta y déjate seducir por nuestros cafés americanos de
                      autor.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        document.getElementById('carta')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="mt-6 px-6 py-2.5 rounded-full bg-espresso text-gold text-xs uppercase tracking-widest font-semibold hover:bg-mocha transition-colors"
                    >
                      Ir a la Carta
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      {cart.map((item) => (
                        <div
                          key={item.uid}
                          className="flex gap-3 p-3 rounded-2xl bg-white border border-warmBorder"
                        >
                          <CoffeeImage
                            src={item.image}
                            alt={item.name}
                            className="w-16 h-16 rounded-xl object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h5 className="font-editorial text-lg font-semibold text-espresso truncate">
                              {item.name}
                            </h5>
                            <p className="text-[11px] text-mocha/75">{item.size}</p>
                            {item.notes && (
                              <p className="text-[10px] italic text-goldDark truncate">
                                “{item.notes}”
                              </p>
                            )}
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-xs font-bold text-espresso tabular-nums">
                                {formatCOP(item.unitPrice * item.qty)}
                              </span>
                              <div className="flex items-center gap-2 bg-cream rounded-full px-2 py-0.5 border border-warmBorder">
                                <button
                                  type="button"
                                  onClick={() => onChangeQty(item.uid, -1)}
                                  className="text-espresso hover:text-goldDark font-bold text-sm px-1"
                                >
                                  −
                                </button>
                                <span className="text-xs font-semibold min-w-[14px] text-center tabular-nums">
                                  {item.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onChangeQty(item.uid, 1)}
                                  className="text-espresso hover:text-goldDark font-bold text-sm px-1"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-6 border-t border-warmBorder space-y-5">
                      <div className="flex items-center justify-between text-espresso">
                        <span className="font-editorial text-2xl font-semibold">Total a pagar</span>
                        <span className="text-2xl font-bold text-goldDark tabular-nums">
                          {formatCOP(cartTotal)}
                        </span>
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-[11px] uppercase tracking-[0.22em] font-semibold text-mocha">
                          Datos de entrega
                        </h4>
                        <input
                          type="text"
                          maxLength={FIELD_LIMITS.NAME_MAX}
                          value={custName}
                          onChange={(e) => setCustName(e.target.value)}
                          placeholder="Tu nombre completo"
                          className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm"
                        />
                        <input
                          type="text"
                          maxLength={FIELD_LIMITS.ADDRESS_MAX}
                          value={custAddress}
                          onChange={(e) => setCustAddress(e.target.value)}
                          placeholder="Dirección de entrega en Medellín"
                          className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm"
                        />
                        <input
                          type="tel"
                          maxLength={FIELD_LIMITS.PHONE_MAX}
                          value={custPhone}
                          onChange={(e) => setCustPhone(e.target.value)}
                          placeholder="Teléfono / WhatsApp"
                          className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm"
                        />
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-[11px] uppercase tracking-[0.22em] font-semibold text-mocha">
                          Método de pago
                        </h4>
                        <div className="grid grid-cols-2 gap-2.5">
                          {PAYMENT_METHODS.map((pm) => (
                            <button
                              key={pm.value}
                              type="button"
                              onClick={() => setSelectedPayment(pm.value)}
                              className={`py-2.5 px-3 rounded-xl border text-xs transition-all ${
                                selectedPayment === pm.value
                                  ? 'font-semibold border-espresso bg-espresso text-gold'
                                  : 'font-medium border-warmBorder bg-white text-mocha hover:border-gold'
                              }`}
                            >
                              {pm.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {checkoutError && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                          {checkoutError}
                        </p>
                      )}

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleConfirmOrder}
                        className="w-full py-4 rounded-full bg-gold text-espresso font-bold text-xs uppercase tracking-[0.22em] hover:bg-goldLight disabled:opacity-60 transition-all shadow-lg flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{submitting ? 'Registrando pedido...' : 'Confirmar y Pagar'}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {ordersHistory.length === 0 ? (
                  <div className="text-center py-14 px-4">
                    <div className="w-16 h-16 rounded-full bg-cream border border-warmBorder flex items-center justify-center mx-auto mb-4 text-goldDark">
                      <Receipt className="w-7 h-7" />
                    </div>
                    <p className="font-editorial text-2xl text-espresso">Aún no tienes pedidos</p>
                    <p className="mt-2 text-xs text-mocha/75">
                      Todos los pedidos que realices aparecerán aquí automáticamente sin necesidad
                      de iniciar sesión.
                    </p>
                  </div>
                ) : (
                  ordersHistory.map((order) => (
                    <div
                      key={order.orderId}
                      className="p-4 rounded-2xl bg-white border border-warmBorder space-y-3 shadow-sm"
                    >
                      <div className="flex items-start justify-between border-b border-warmBorder/70 pb-2.5">
                        <div>
                          <p className="text-xs font-bold text-espresso tabular-nums">
                            {order.orderId}
                          </p>
                          <p className="text-[10px] text-mocha/70">{order.date}</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-gold/20 text-goldDark text-[10px] font-semibold uppercase tracking-wider">
                          {order.status}
                        </span>
                      </div>
                      <ul className="space-y-1 text-xs text-mocha">
                        {order.items.map((i, idx) => (
                          <li key={idx} className="flex justify-between gap-2">
                            <span>
                              {i.qty}× {i.name} ({i.size})
                            </span>
                            <span className="font-medium tabular-nums">
                              {formatCOP(i.unitPrice * i.qty)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-2.5 border-t border-warmBorder/70 flex items-center justify-between text-xs">
                        <span className="text-mocha/75">
                          Pago: <strong className="text-espresso">{order.paymentMethod}</strong>
                        </span>
                        <span className="text-sm font-bold text-goldDark tabular-nums">
                          {formatCOP(order.total)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onNavigate('tracking', order.orderId);
                        }}
                        className="w-full py-2 rounded-full bg-cream border border-warmBorder hover:border-gold text-[11px] uppercase tracking-wider font-semibold text-espresso transition-colors"
                      >
                        Rastrear en vivo
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ==================== MODAL DE CONFIRMACIÓN DE PAGO ==================== */}
      {confirmedOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-espresso/80 backdrop-blur-sm" />
          <div className="relative z-10 w-full max-w-md bg-ivory rounded-3xl p-8 text-center border border-gold/40 shadow-2xl animate-fade-up">
            <div className="w-16 h-16 rounded-full bg-gold/20 text-goldDark flex items-center justify-center mx-auto mb-5">
              <Check className="w-9 h-9" />
            </div>
            <h3 className="font-editorial text-3xl font-semibold text-espresso">
              ¡Pedido Confirmado!
            </h3>
            <p className="mt-2 text-sm text-mocha/85">
              Gracias por elegir <strong className="text-espresso">El Sabor de la Vida</strong>. Tu
              café americano ha quedado guardado en Firestore y está siendo preparado con el mayor
              esmero.
            </p>
            <div className="mt-5 p-4 rounded-2xl bg-cream border border-warmBorder text-xs text-left space-y-1.5 text-mocha">
              <p>
                <strong>Orden:</strong>{' '}
                <span className="tabular-nums">{confirmedOrder.orderId}</span>
              </p>
              <p>
                <strong>Cliente:</strong> {confirmedOrder.customer.name}
              </p>
              <p>
                <strong>Entrega:</strong> {confirmedOrder.customer.address}
              </p>
              <p>
                <strong>Método de pago:</strong> {confirmedOrder.paymentMethod}
              </p>
              <p className="pt-1 border-t border-warmBorder text-sm font-bold text-espresso tabular-nums">
                Total: {formatCOP(confirmedOrder.total)}
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const id = confirmedOrder.orderId;
                  setConfirmedOrder(null);
                  onNavigate('tracking', id);
                }}
                className="w-full py-3.5 rounded-full bg-espresso text-gold font-semibold text-xs uppercase tracking-[0.22em] hover:bg-mocha transition-all"
              >
                Seguir pedido en vivo
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  openDrawer('history');
                }}
                className="w-full py-3 rounded-full border border-warmBorder text-mocha hover:border-gold font-semibold text-xs uppercase tracking-[0.2em] transition-all"
              >
                Ver en Mis Pedidos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== BOTÓN FLOTANTE MÓVIL ==================== */}
      <button
        type="button"
        onClick={() => openDrawer('cart')}
        aria-label="Abrir carrito"
        className="fixed bottom-5 right-5 sm:hidden z-30 w-14 h-14 rounded-full bg-espresso text-gold border border-gold/50 shadow-2xl flex items-center justify-center"
      >
        <ShoppingBag className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-gold text-espresso text-[11px] font-bold flex items-center justify-center tabular-nums">
          {totalQty}
        </span>
      </button>
    </div>
  );
}
