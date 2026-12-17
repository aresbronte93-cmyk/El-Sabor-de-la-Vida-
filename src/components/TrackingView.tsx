import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Coffee,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  SAMPLE_TRACKING_ORDERS,
  formatCOP,
  getEtaForStatus,
} from '../data/catalog';
import {
  extractDeliveryZone,
  maskCustomerDisplay,
  subscribeOrderTracking,
} from '../lib/firebase';
import type { AppView, Order, OrderStatus, OrderTracking } from '../types';
import { BrandLogo } from './BrandLogo';
import { CoffeeImage } from './CoffeeImage';

interface TrackingViewProps {
  initialOrderId?: string;
  localOrders: Order[];
  firebaseConnected: boolean;
  onNavigate: (view: AppView, orderId?: string) => void;
}

const STAGES: OrderStatus[] = [
  'Recibido',
  'En preparación',
  'Listo para entrega',
  'Entregado',
];

function orderToTracking(order: Order): OrderTracking {
  return {
    orderId: order.orderId,
    date: order.date,
    customerDisplay: maskCustomerDisplay(order.customer.name),
    deliveryZone: extractDeliveryZone(order.customer.address),
    paymentMethod: order.paymentMethod,
    items: order.items,
    total: order.total,
    status: order.status,
    eta: getEtaForStatus(order.status),
  };
}

export function TrackingView({
  initialOrderId,
  localOrders,
  firebaseConnected,
  onNavigate,
}: TrackingViewProps) {
  const defaultCode = useMemo(() => {
    if (initialOrderId) return initialOrderId;
    if (localOrders.length > 0) return localOrders[0].orderId;
    return 'ESLV-842190';
  }, [initialOrderId, localOrders]);

  const [searchInput, setSearchInput] = useState(defaultCode);
  const [activeCode, setActiveCode] = useState(defaultCode);
  const [liveFirestoreOrder, setLiveFirestoreOrder] = useState<OrderTracking | null>(null);
  const [previewStatusOverride, setPreviewStatusOverride] = useState<OrderStatus | null>(null);
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null);
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  useEffect(() => {
    if (initialOrderId) {
      setSearchInput(initialOrderId);
      setActiveCode(initialOrderId);
      setPreviewStatusOverride(null);
    }
  }, [initialOrderId]);

  useEffect(() => {
    setLiveFirestoreOrder(null);
    setNotFoundCode(null);
    const unsub = subscribeOrderTracking(
      activeCode,
      (found) => {
        if (found) {
          setLiveFirestoreOrder(found);
          setPreviewStatusOverride(null);
          setNotFoundCode(null);
        } else {
          setLiveFirestoreOrder(null);
          const localMatch = localOrders.find(
            (o) => o.orderId.toUpperCase() === activeCode.toUpperCase()
          );
          if (!localMatch && !SAMPLE_TRACKING_ORDERS[activeCode.toUpperCase()]) {
            setNotFoundCode(activeCode);
          }
        }
      },
      () => {
        // Handled by fallback to local/sample
      }
    );
    return () => unsub();
  }, [activeCode, localOrders]);

  const baseOrder: OrderTracking = useMemo(() => {
    if (liveFirestoreOrder) return liveFirestoreOrder;
    const upper = activeCode.toUpperCase();
    const localMatch = localOrders.find((o) => o.orderId.toUpperCase() === upper);
    if (localMatch) return orderToTracking(localMatch);
    if (SAMPLE_TRACKING_ORDERS[upper]) return SAMPLE_TRACKING_ORDERS[upper];
    return {
      ...SAMPLE_TRACKING_ORDERS['ESLV-842190'],
      orderId: activeCode,
    };
  }, [activeCode, liveFirestoreOrder, localOrders]);

  const currentOrder: OrderTracking = useMemo(() => {
    if (!previewStatusOverride) return baseOrder;
    return {
      ...baseOrder,
      status: previewStatusOverride,
      eta: getEtaForStatus(previewStatusOverride),
    };
  }, [baseOrder, previewStatusOverride]);

  const quickChips = useMemo(() => {
    const codes = new Set<string>();
    localOrders.slice(0, 3).forEach((o) => codes.add(o.orderId));
    Object.keys(SAMPLE_TRACKING_ORDERS).forEach((c) => codes.add(c));
    return Array.from(codes).slice(0, 5);
  }, [localOrders]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const raw = searchInput.trim().replace(/^#/, '');
    if (!raw) return;

    // Allow searching by phone number against local orders
    const byPhone = localOrders.find(
      (o) =>
        o.customer.phone.replace(/\s+/g, '') === raw.replace(/\s+/g, '') ||
        o.orderId.toUpperCase() === raw.toUpperCase()
    );

    const targetCode = byPhone ? byPhone.orderId : raw.toUpperCase();
    setPreviewStatusOverride(null);
    setActiveCode(targetCode);
    setSearchInput(targetCode);
  };

  const handleSelectOrder = (code: string) => {
    setPreviewStatusOverride(null);
    setSearchInput(code);
    setActiveCode(code);
  };

  const handleSimulateNextStage = () => {
    const idx = STAGES.indexOf(currentOrder.status);
    const next = STAGES[(idx + 1) % STAGES.length];
    setPreviewStatusOverride(next);
  };

  const stageIndex = Math.max(0, STAGES.indexOf(currentOrder.status));

  const timelineSteps = [
    {
      title: '1. Pedido Confirmado',
      desc: 'Orden recibida sin registro y pago verificado.',
      icon: CheckCircle2,
      time: currentOrder.date,
    },
    {
      title: '2. Molienda & Extracción',
      desc: 'Grano colombiano recién molido por nuestro barista.',
      icon: Coffee,
      time: stageIndex >= 1 ? 'En barra' : 'En espera',
    },
    {
      title: '3. Listo para Entrega',
      desc: 'Empaque térmico sellado para conservar el aroma.',
      icon: PackageCheck,
      time: stageIndex >= 2 ? 'Listo' : 'Estimado 5 min',
    },
    {
      title: '4. Entregado',
      desc: '¡A disfrutar cada sorbo de El Sabor de la Vida!',
      icon: Sparkles,
      time: stageIndex >= 3 ? 'Completado' : 'Pendiente',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* ==================== HEADER ==================== */}
      <header className="sticky top-0 z-40 bg-espresso text-ivory border-b border-gold/25 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('storefront')}
            className="text-left focus:outline-none shrink-0"
          >
            <BrandLogo subtitle="Seguimiento en Vivo · Sin Cuenta" />
          </button>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-gold/30 text-[11px] text-ivory/85 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  liveFirestoreOrder || firebaseConnected ? 'bg-emerald-400' : 'bg-gold'
                }`}
              />
              <span>
                {liveFirestoreOrder
                  ? 'Sincronizado en Tiempo Real'
                  : firebaseConnected
                    ? 'Firestore · Tiempo Real'
                    : 'Modo Consulta Local'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 text-ivory/80 hover:border-gold hover:text-gold text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <span>Panel Admin</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gold/40 text-ivory/90 hover:border-gold hover:text-gold text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <Coffee className="w-4 h-4" />
              <span className="hidden sm:inline">Volver a la Carta</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== CONTENIDO PRINCIPAL ==================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Buscador sin registro */}
        <section className="bg-white border border-warmBorder rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-sm animate-fade-up">
          <div>
            <span className="text-goldDark text-xs uppercase tracking-[0.3em] font-semibold">
              Rastreo Instantáneo
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-espresso mt-1 [text-wrap:balance]">
              Sigue tu Café Americano{' '}
              <span className="italic font-normal text-mocha">en tiempo real</span>
            </h1>
            <p className="text-xs sm:text-sm text-mocha/80 mt-1">
              Ingresa tu código de orden o teléfono. No necesitas iniciar sesión.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-4 h-4 text-mocha/60 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Ej. ESLV-842190 o 314 552 8910"
                  className="w-full pl-10 pr-4 py-3 rounded-full bg-ivory border border-warmBorder focus:border-gold focus:outline-none text-sm text-espresso"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-full bg-espresso text-gold font-semibold text-xs uppercase tracking-[0.18em] hover:bg-mocha transition-colors whitespace-nowrap"
              >
                Rastrear
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-mocha/70">Órdenes recientes:</span>
              {quickChips.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectOrder(code)}
                  className={`px-3 py-1 rounded-full border tabular-nums transition-colors ${
                    activeCode.toUpperCase() === code.toUpperCase()
                      ? 'bg-cream border-gold text-espresso font-semibold'
                      : 'bg-white border-warmBorder text-mocha hover:border-gold'
                  }`}
                >
                  #{code}
                </button>
              ))}
            </div>
          </div>
        </section>

        {notFoundCode && (
          <div className="bg-cream border border-gold/40 rounded-2xl px-5 py-3 text-xs text-mocha flex items-center justify-between gap-4">
            <span>
              No encontramos una orden activa en Firestore con el código{' '}
              <strong className="text-espresso">{notFoundCode}</strong>. Mostrando vista previa de
              referencia.
            </span>
            <button
              type="button"
              onClick={() => handleSelectOrder('ESLV-842190')}
              className="text-goldDark font-semibold hover:underline whitespace-nowrap"
            >
              Ver demo #ESLV-842190
            </button>
          </div>
        )}

        {/* Panel Principal de Seguimiento */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-up">
          {/* Columna Izquierda: Estado en Vivo + Timeline */}
          <div className="lg:col-span-7 space-y-6">
            <article className="bg-white border border-warmBorder rounded-3xl p-6 sm:p-8 shadow-sm space-y-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-warmBorder pb-6">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/20 text-goldDark text-[11px] font-semibold uppercase tracking-wider">
                      <span>{currentOrder.status}</span>
                    </span>
                    <span className="text-xs text-mocha/70">{currentOrder.date}</span>
                    {liveFirestoreOrder && !previewStatusOverride && (
                      <span className="text-[11px] text-emerald-700 font-medium">
                        · En vivo desde Firestore
                      </span>
                    )}
                  </div>
                  <h2 className="font-editorial text-4xl font-semibold text-espresso mt-2 tabular-nums">
                    Orden #{currentOrder.orderId}
                  </h2>
                  <p className="text-sm text-mocha/85 mt-1">{currentOrder.eta}</p>
                </div>

                <button
                  type="button"
                  onClick={handleSimulateNextStage}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-warmBorder bg-cream/60 hover:border-gold text-xs font-semibold text-espresso transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-goldDark" />
                  <span>Simular avance</span>
                </button>
              </div>

              {/* Línea de Tiempo de 4 Pasos */}
              <div className="space-y-5">
                {timelineSteps.map((step, i) => {
                  const done = i < stageIndex;
                  const active = i === stageIndex;
                  const IconComponent = done ? Check : step.icon;
                  const circleClass = done
                    ? 'bg-espresso text-gold border-espresso'
                    : active
                      ? 'bg-gold text-espresso border-gold ring-4 ring-gold/25'
                      : 'bg-cream text-mocha/50 border-warmBorder';

                  return (
                    <div key={step.title} className="flex items-start gap-4">
                      <div
                        className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 transition-all ${circleClass}`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div
                        className={`flex-1 pb-4 ${
                          i < timelineSteps.length - 1 ? 'border-b border-warmBorder/60' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4
                            className={`font-editorial text-xl font-semibold ${
                              active || done ? 'text-espresso' : 'text-mocha/55'
                            }`}
                          >
                            {step.title}
                          </h4>
                          <span
                            className={`text-[11px] font-medium tabular-nums ${
                              active ? 'text-goldDark font-semibold' : 'text-mocha/60'
                            }`}
                          >
                            {step.time}
                          </span>
                        </div>
                        <p
                          className={`text-xs mt-0.5 ${
                            active || done ? 'text-mocha/80' : 'text-mocha/50'
                          }`}
                        >
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Nota del Barista */}
              <div className="p-5 rounded-2xl bg-cream/70 border border-warmBorder flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-espresso text-gold flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-goldDark font-semibold">
                    Nota de la Casa
                  </p>
                  <p className="font-editorial italic text-xl text-espresso mt-0.5">
                    “Cada taza se muele y extrae justo antes de salir, para que llegue a tus manos
                    con el alma intacta.”
                  </p>
                </div>
              </div>
            </article>
          </div>

          {/* Columna Derecha: Detalle del Pedido y Pago */}
          <aside className="lg:col-span-5 space-y-6">
            <article className="bg-white border border-warmBorder rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-warmBorder pb-4">
                <h3 className="font-editorial text-2xl font-semibold text-espresso">
                  Detalle de tu Pedido
                </h3>
                <span className="px-3 py-1 rounded-full bg-espresso text-gold text-[11px] font-semibold">
                  {currentOrder.paymentMethod}
                </span>
              </div>

              <div className="divide-y divide-warmBorder/70">
                {currentOrder.items.map((item, idx) => (
                  <div key={idx} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CoffeeImage
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl object-cover border border-warmBorder shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-editorial text-lg font-semibold text-espresso leading-tight truncate">
                          {item.qty}× {item.name}
                        </p>
                        <p className="text-xs text-mocha/70">{item.size}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-espresso tabular-nums shrink-0">
                      {formatCOP(item.unitPrice * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-warmBorder space-y-2 text-sm">
                <div className="flex justify-between text-mocha/80 gap-4">
                  <span>Cliente</span>
                  <strong className="text-espresso">{currentOrder.customerDisplay}</strong>
                </div>
                <div className="flex justify-between text-mocha/80 gap-4">
                  <span>Entrega</span>
                  <span className="text-right text-espresso">{currentOrder.deliveryZone}</span>
                </div>
                <div className="flex justify-between items-baseline pt-3 border-t border-warmBorder">
                  <span className="font-editorial text-xl font-semibold text-espresso">
                    Total Pagado
                  </span>
                  <span className="font-editorial text-3xl font-bold text-goldDark tabular-nums">
                    {formatCOP(currentOrder.total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWhatsappOpen((prev) => !prev)}
                className="w-full py-3.5 rounded-full border border-warmBorder hover:border-gold bg-ivory text-espresso font-semibold text-xs uppercase tracking-[0.18em] transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-goldDark" />
                <span>Contactar Boutique por WhatsApp</span>
              </button>

              {whatsappOpen && (
                <div className="p-4 rounded-2xl bg-cream border border-gold/40 text-xs text-mocha space-y-1">
                  <p className="font-semibold text-espresso">Atención Directa Medellín</p>
                  <p>WhatsApp Boutiques: +57 312 784 6532</p>
                  <p>Referencia de tu orden: #{currentOrder.orderId}</p>
                </div>
              )}
            </article>
          </aside>
        </section>
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-[#14100E] text-ivory/80 py-8 border-t border-gold/25 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© 2026 El Sabor de la Vida · Sedes El Poblado y Laureles · WhatsApp +57 312 784 6532</p>
          <p>
            Creado por{' '}
            <span className="text-gold font-medium">JhonEduar, Francisco Javier y Ares</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
