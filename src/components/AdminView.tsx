import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Banknote,
  Coffee,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  PackageCheck,
  Plus,
  RefreshCw,
  Store,
  X,
} from 'lucide-react';
import { formatCOP } from '../data/catalog';
import {
  ADMIN_EMAIL,
  FIELD_LIMITS,
  createCoffeeProduct,
  isUserAdmin,
  seedDefaultInventoryToFirestore,
  signInAdminWithGoogle,
  signOutAdmin,
  subscribeAdminOrders,
  updateCoffeeInventory,
  updateOrderStatusAtomic,
} from '../lib/firebase';
import type {
  AppView,
  CoffeeCategory,
  CoffeeProduct,
  Order,
  OrderStatus,
} from '../types';
import { BrandLogo } from './BrandLogo';
import { CoffeeImage } from './CoffeeImage';

interface AdminViewProps {
  user: User | null;
  authReady: boolean;
  coffees: CoffeeProduct[];
  hasFirestoreMenu: boolean;
  firebaseConnected: boolean;
  onNavigate: (view: AppView, orderId?: string) => void;
  onShowToast: (msg: string) => void;
}

const CATEGORY_LABELS: Record<CoffeeCategory, string> = {
  clasico: 'Clásicos & Intensos',
  dulce: 'Aromas Dulces',
  especiado: 'Especiados & Fríos',
};

export function AdminView({
  user,
  authReady,
  coffees,
  hasFirestoreMenu,
  firebaseConnected,
  onNavigate,
  onShowToast,
}: AdminViewProps) {
  const isAdmin = isUserAdmin(user);

  const [activeTab, setActiveTab] = useState<'orders' | 'inventory'>('orders');
  const [orderFilter, setOrderFilter] = useState<'todos' | OrderStatus>('todos');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Add Coffee modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState(11500);
  const [newStock, setNewStock] = useState(25);
  const [newCategory, setNewCategory] = useState<CoffeeCategory>('clasico');
  const [creatingCoffee, setCreatingCoffee] = useState(false);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setOrders([]);
      return;
    }
    setOrdersLoading(true);
    const unsub = subscribeAdminOrders(
      (list) => {
        setOrders(list);
        setOrdersLoading(false);
      },
      () => {
        setOrdersLoading(false);
        onShowToast('Error al cargar pedidos desde Firestore');
      }
    );
    return () => unsub();
  }, [authReady, isAdmin, onShowToast]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInAdminWithGoogle();
      onShowToast('Sesión iniciada');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    onShowToast('Sesión cerrada');
  };

  const handleSeedMenu = async () => {
    setSeeding(true);
    try {
      const count = await seedDefaultInventoryToFirestore();
      if (count > 0) {
        onShowToast(`${count} variedades sincronizadas en Firestore`);
      } else {
        onShowToast('El catálogo ya está sincronizado');
      }
    } catch {
      onShowToast('No se pudo inicializar el catálogo');
    } finally {
      setSeeding(false);
    }
  };

  const handleUpdateOrderStatus = async (order: Order, newStatus: OrderStatus) => {
    const targetId = order.id || order.orderId;
    try {
      await updateOrderStatusAtomic(targetId, newStatus);
      onShowToast(`Orden ${order.orderId} actualizada a "${newStatus}"`);
    } catch {
      onShowToast('Error al actualizar el estado del pedido');
    }
  };

  const ensureSeededThenRun = async (fn: () => Promise<void>) => {
    if (!hasFirestoreMenu) {
      await seedDefaultInventoryToFirestore();
    }
    await fn();
  };

  const handleAdjustStock = async (item: CoffeeProduct, delta: number) => {
    const nextStock = Math.max(0, item.stock + delta);
    const nextAvailable = nextStock === 0 ? false : delta > 0 ? true : item.available;
    try {
      await ensureSeededThenRun(() =>
        updateCoffeeInventory(item.id, { stock: nextStock, available: nextAvailable })
      );
    } catch {
      onShowToast('Error al actualizar stock');
    }
  };

  const handleToggleAvailability = async (item: CoffeeProduct) => {
    const nextAvailable = !item.available;
    try {
      await ensureSeededThenRun(() =>
        updateCoffeeInventory(item.id, { available: nextAvailable })
      );
      onShowToast(`${item.name}: ${nextAvailable ? 'Visible en carta' : 'Oculto de la carta'}`);
    } catch {
      onShowToast('Error al actualizar visibilidad');
    }
  };

  const handleCreateCoffee = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (trimmedName.length < FIELD_LIMITS.COFFEE_NAME_MIN) {
      onShowToast('Ingresa un nombre válido (mínimo 2 caracteres)');
      return;
    }

    setCreatingCoffee(true);
    try {
      await ensureSeededThenRun(async () => {
        await createCoffeeProduct({
          name: trimmedName,
          price: newPrice,
          stock: newStock,
          category: newCategory,
        });
      });
      setAddModalOpen(false);
      setActiveTab('inventory');
      setNewName('');
      setNewPrice(11500);
      setNewStock(25);
      onShowToast(`${trimmedName} agregado al inventario`);
    } catch {
      onShowToast('No se pudo crear la variedad en Firestore');
    } finally {
      setCreatingCoffee(false);
    }
  };

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'Entregado').length,
    [orders]
  );
  const dailyRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.total || 0), 0),
    [orders]
  );
  const availableCount = useMemo(
    () => coffees.filter((c) => c.available).length,
    [coffees]
  );
  const lowStockCount = useMemo(
    () => coffees.filter((c) => c.stock <= 8).length,
    [coffees]
  );

  const filteredOrders = useMemo(
    () =>
      orderFilter === 'todos' ? orders : orders.filter((o) => o.status === orderFilter),
    [orders, orderFilter]
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* ==================== HEADER ADMIN ==================== */}
      <header className="sticky top-0 z-40 bg-espresso text-ivory border-b border-gold/25 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('storefront')}
            className="text-left focus:outline-none shrink-0"
          >
            <BrandLogo subtitle="Admin Dashboard · Firebase" />
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-gold/30 text-[11px] text-ivory/85 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  firebaseConnected && isAdmin ? 'bg-emerald-400' : 'bg-gold'
                }`}
              />
              <span>
                {isAdmin ? 'Conectado a Firebase Firestore' : 'Acceso Protegido · Admin'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 text-ivory/80 hover:border-gold hover:text-gold text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <span>Seguimiento</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gold/40 text-ivory/90 hover:border-gold hover:text-gold text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <Store className="w-4 h-4" />
              <span className="hidden sm:inline">Ver Tienda</span>
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-gold text-espresso font-semibold text-xs uppercase tracking-wider hover:bg-goldLight transition-colors shadow-lg shadow-gold/20 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nuevo Café</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Cerrar sesión"
                  className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center text-ivory/80 hover:border-gold hover:text-gold transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ==================== CONTENIDO PRINCIPAL ==================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {!authReady ? (
          <div className="py-24 text-center text-mocha/70 text-sm">
            Verificando sesión de administrador...
          </div>
        ) : !isAdmin ? (
          <section className="max-w-lg mx-auto my-12 bg-white border border-warmBorder rounded-3xl p-8 sm:p-10 text-center shadow-sm space-y-5 animate-fade-up">
            <div className="w-14 h-14 rounded-full bg-cream border border-warmBorder flex items-center justify-center mx-auto text-goldDark">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-goldDark text-xs uppercase tracking-[0.3em] font-semibold">
                Acceso Administrativo
              </span>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-espresso mt-1">
                Panel de Baristas &amp; Gerencia
              </h1>
              <p className="text-sm text-mocha/80 mt-2 leading-relaxed">
                Para proteger los datos de entrega de tus clientes y el inventario en Firestore,
                inicia sesión con la cuenta autorizada.
              </p>
            </div>

            {user && !isAdmin && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p>
                  Has iniciado sesión como <strong>{user.email}</strong>, que no tiene permisos de
                  administración ({ADMIN_EMAIL}).
                </p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="underline font-semibold"
                >
                  Cambiar de cuenta
                </button>
              </div>
            )}

            {authError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleLogin}
              className="w-full py-3.5 rounded-full bg-espresso text-gold font-semibold text-xs uppercase tracking-[0.2em] hover:bg-mocha disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
            >
              <LogIn className="w-4 h-4" />
              <span>{authLoading ? 'Conectando...' : 'Iniciar sesión con Google'}</span>
            </button>
          </section>
        ) : (
          <>
            {/* Encabezado y Pestañas */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-warmBorder pb-6 animate-fade-up">
              <div>
                <span className="text-goldDark text-xs uppercase tracking-[0.3em] font-semibold">
                  Panel de Control en Tiempo Real
                </span>
                <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-espresso mt-1">
                  Gestión de Pedidos e{' '}
                  <span className="italic font-normal text-mocha">Inventario</span>
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!hasFirestoreMenu && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedMenu}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gold bg-cream text-espresso text-xs font-semibold hover:bg-gold transition-colors whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${seeding ? 'animate-spin' : ''}`} />
                    <span>Sincronizar 8 cafés en Firestore</span>
                  </button>
                )}

                <div className="flex items-center gap-2 bg-cream p-1.5 rounded-full border border-warmBorder">
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className={`px-5 py-2 rounded-full text-xs uppercase tracking-[0.16em] transition-colors whitespace-nowrap ${
                      activeTab === 'orders'
                        ? 'font-semibold bg-espresso text-gold'
                        : 'font-medium text-mocha hover:text-espresso'
                    }`}
                  >
                    Pedidos Activos ({orders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inventory')}
                    className={`px-5 py-2 rounded-full text-xs uppercase tracking-[0.16em] transition-colors whitespace-nowrap ${
                      activeTab === 'inventory'
                        ? 'font-semibold bg-espresso text-gold'
                        : 'font-medium text-mocha hover:text-espresso'
                    }`}
                  >
                    Inventario ({coffees.length})
                  </button>
                </div>
              </div>
            </div>

            {/* Métricas Clave */}
            <section
              aria-label="Resumen operativo"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-up"
            >
              <article className="bg-white border border-warmBorder rounded-2xl p-5 flex items-start justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-mocha/70 font-semibold">
                    Pedidos Activos
                  </p>
                  <p className="font-editorial text-4xl font-semibold text-espresso mt-2 tabular-nums">
                    {activeOrdersCount}
                  </p>
                  <p className="text-xs text-goldDark mt-1">En barra y listos</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-cream border border-warmBorder flex items-center justify-center text-goldDark">
                  <Coffee className="w-5 h-5" />
                </div>
              </article>

              <article className="bg-white border border-warmBorder rounded-2xl p-5 flex items-start justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-mocha/70 font-semibold">
                    Ingresos del Día
                  </p>
                  <p className="font-editorial text-4xl font-semibold text-espresso mt-2 tabular-nums">
                    ${dailyRevenue.toLocaleString('es-CO')}
                  </p>
                  <p className="text-xs text-mocha/70 mt-1">Pesos Colombianos (COP)</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-cream border border-warmBorder flex items-center justify-center text-goldDark">
                  <Banknote className="w-5 h-5" />
                </div>
              </article>

              <article className="bg-white border border-warmBorder rounded-2xl p-5 flex items-start justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-mocha/70 font-semibold">
                    Carta Disponible
                  </p>
                  <p className="font-editorial text-4xl font-semibold text-espresso mt-2 tabular-nums">
                    {availableCount} / {coffees.length}
                  </p>
                  <p className="text-xs text-mocha/70 mt-1">Variedades de Americano</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-cream border border-warmBorder flex items-center justify-center text-goldDark">
                  <PackageCheck className="w-5 h-5" />
                </div>
              </article>

              <article className="bg-white border border-warmBorder rounded-2xl p-5 flex items-start justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-mocha/70 font-semibold">
                    Stock Crítico
                  </p>
                  <p className="font-editorial text-4xl font-semibold text-espresso mt-2 tabular-nums">
                    {lowStockCount}
                  </p>
                  <p className="text-xs text-mocha/70 mt-1">Requieren reposición</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-cream border border-warmBorder flex items-center justify-center text-goldDark">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </article>
            </section>

            {/* ==================== VISTA 1: PEDIDOS ACTIVOS ==================== */}
            {activeTab === 'orders' ? (
              <section className="space-y-6 animate-fade-up">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: 'todos', label: 'Todos' },
                        { id: 'En preparación', label: 'En preparación' },
                        { id: 'Listo para entrega', label: 'Listo para entrega' },
                        { id: 'Entregado', label: 'Entregado' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOrderFilter(f.id)}
                        className={`px-4 py-1.5 rounded-full text-xs uppercase tracking-[0.15em] border transition-colors whitespace-nowrap ${
                          orderFilter === f.id
                            ? 'font-semibold bg-espresso text-gold border-espresso'
                            : 'font-medium bg-white text-mocha border-warmBorder hover:border-gold'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <span className="text-xs text-mocha/75">
                    Colección Firestore:{' '}
                    <code className="px-2 py-0.5 rounded bg-cream border border-warmBorder text-espresso">
                      pedidos
                    </code>
                  </span>
                </div>

                {ordersLoading ? (
                  <div className="bg-white border border-warmBorder rounded-3xl p-12 text-center text-sm text-mocha/70">
                    Cargando pedidos en tiempo real...
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="bg-white border border-warmBorder rounded-3xl p-12 text-center space-y-3">
                    <Coffee className="w-8 h-8 text-goldDark mx-auto" />
                    <p className="font-editorial text-2xl text-espresso">
                      No hay pedidos en esta categoría todavía
                    </p>
                    <p className="text-xs text-mocha/75 max-w-md mx-auto">
                      Cuando los clientes confirmen una orden desde la carta parisina, aparecerá
                      aquí automáticamente en tiempo real.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('storefront')}
                      className="mt-2 px-5 py-2.5 rounded-full bg-espresso text-gold text-xs uppercase tracking-wider font-semibold hover:bg-mocha transition-colors"
                    >
                      Ir a la Tienda
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {filteredOrders.map((order) => {
                      const badgeClass =
                        order.status === 'Entregado'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : order.status === 'Listo para entrega'
                            ? 'bg-gold/25 text-espresso border-gold/50'
                            : 'bg-cream text-goldDark border-warmBorder';

                      return (
                        <article
                          key={order.id || order.orderId}
                          className="bg-white border border-warmBorder rounded-3xl p-6 flex flex-col justify-between gap-4 shadow-sm"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3 border-b border-warmBorder/70 pb-3">
                              <div>
                                <h3 className="font-editorial text-2xl font-semibold text-espresso tabular-nums">
                                  {order.orderId}
                                </h3>
                                <p className="text-xs text-mocha/70">
                                  {order.date} · Pago:{' '}
                                  <strong className="text-espresso">{order.paymentMethod}</strong>
                                </p>
                              </div>
                              <span
                                className={`px-3 py-1 rounded-full border text-[11px] font-semibold uppercase tracking-wider ${badgeClass}`}
                              >
                                {order.status}
                              </span>
                            </div>

                            <div className="mt-3 text-xs text-mocha space-y-1">
                              <p>
                                <strong className="text-espresso">{order.customer.name}</strong> ·{' '}
                                {order.customer.phone}
                              </p>
                              <p className="text-mocha/75">{order.customer.address}</p>
                            </div>

                            <ul className="mt-4 pt-3 border-t border-warmBorder/60 space-y-1.5 text-xs text-mocha">
                              {order.items.map((item, idx) => (
                                <li key={idx} className="flex justify-between gap-2">
                                  <span>
                                    {item.qty}× <strong className="text-espresso">{item.name}</strong>{' '}
                                    ({item.size})
                                  </span>
                                  <span className="font-semibold tabular-nums">
                                    {formatCOP(item.unitPrice * item.qty)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="pt-4 border-t border-warmBorder flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <span className="block text-[10px] uppercase tracking-widest text-mocha/70">
                                Total
                              </span>
                              <span className="font-editorial text-2xl font-bold text-goldDark tabular-nums">
                                {formatCOP(order.total)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onNavigate('tracking', order.orderId)}
                                className="px-3 py-1.5 rounded-full text-[11px] font-medium border border-warmBorder text-mocha hover:border-gold transition-colors"
                              >
                                Rastrear
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(order, 'En preparación')}
                                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                                  order.status === 'En preparación'
                                    ? 'bg-espresso text-gold border-espresso'
                                    : 'bg-white text-mocha border-warmBorder hover:border-gold'
                                }`}
                              >
                                Preparando
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(order, 'Listo para entrega')}
                                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                                  order.status === 'Listo para entrega'
                                    ? 'bg-espresso text-gold border-espresso'
                                    : 'bg-white text-mocha border-warmBorder hover:border-gold'
                                }`}
                              >
                                Listo
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(order, 'Entregado')}
                                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                                  order.status === 'Entregado'
                                    ? 'bg-espresso text-gold border-espresso'
                                    : 'bg-white text-mocha border-warmBorder hover:border-gold'
                                }`}
                              >
                                Entregado
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            ) : (
              /* ==================== VISTA 2: INVENTARIO DE CAFÉS ==================== */
              <section className="space-y-6 animate-fade-up">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-mocha/85">
                    Actualiza precios en COP, unidades disponibles y visibilidad en la tienda en
                    tiempo real.
                  </p>
                  <span className="text-xs text-mocha/75">
                    Colección Firestore:{' '}
                    <code className="px-2 py-0.5 rounded bg-cream border border-warmBorder text-espresso">
                      inventario_cafes
                    </code>
                  </span>
                </div>

                <div className="bg-white border border-warmBorder rounded-3xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-cream/80 border-b border-warmBorder text-[11px] uppercase tracking-[0.18em] text-mocha">
                          <th className="py-4 px-6 font-semibold">Variedad de Americano</th>
                          <th className="py-4 px-4 font-semibold">Categoría</th>
                          <th className="py-4 px-4 font-semibold">Precio (COP)</th>
                          <th className="py-4 px-4 font-semibold">Stock (Tazas)</th>
                          <th className="py-4 px-4 font-semibold">Estado</th>
                          <th className="py-4 px-6 font-semibold text-right">Visible en Carta</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-warmBorder/70 text-sm">
                        {coffees.map((item) => {
                          const stockBadge =
                            item.stock === 0 ? (
                              <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 text-[11px] font-semibold whitespace-nowrap">
                                Agotado
                              </span>
                            ) : item.stock <= 8 ? (
                              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-semibold whitespace-nowrap">
                                Stock bajo
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold whitespace-nowrap">
                                Óptimo
                              </span>
                            );

                          return (
                            <tr key={item.id} className="hover:bg-cream/40 transition-colors">
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-3">
                                  <CoffeeImage
                                    src={item.image}
                                    alt={item.name}
                                    className="w-11 h-11 rounded-xl object-cover border border-warmBorder shrink-0"
                                  />
                                  <span className="font-editorial text-xl font-semibold text-espresso">
                                    {item.name}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-xs text-mocha">
                                {CATEGORY_LABELS[item.category] || item.category}
                              </td>
                              <td className="py-4 px-4 font-semibold text-goldDark tabular-nums whitespace-nowrap">
                                {formatCOP(item.price)}
                              </td>
                              <td className="py-4 px-4">
                                <div className="inline-flex items-center gap-2 bg-cream rounded-full px-2.5 py-1 border border-warmBorder">
                                  <button
                                    type="button"
                                    onClick={() => handleAdjustStock(item, -1)}
                                    className="w-5 h-5 rounded-full hover:bg-white text-espresso font-bold"
                                  >
                                    −
                                  </button>
                                  <span className="min-w-[24px] text-center font-semibold text-espresso tabular-nums">
                                    {item.stock}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleAdjustStock(item, 1)}
                                    className="w-5 h-5 rounded-full hover:bg-white text-espresso font-bold"
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                              <td className="py-4 px-4">{stockBadge}</td>
                              <td className="py-4 px-6 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAvailability(item)}
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap ${
                                    item.available
                                      ? 'bg-espresso text-gold border-espresso'
                                      : 'bg-white text-mocha border-warmBorder'
                                  }`}
                                >
                                  {item.available ? (
                                    <Eye className="w-3.5 h-3.5" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  )}
                                  <span>{item.available ? 'Activo' : 'Oculto'}</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-[#14100E] text-ivory/80 py-8 border-t border-gold/25 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© 2026 El Sabor de la Vida · Sedes El Poblado y Laureles, Medellín.</p>
          <p>
            Creado por{' '}
            <span className="text-gold font-medium">JhonEduar, Francisco Javier y Ares</span>
          </p>
        </div>
      </footer>

      {/* ==================== MODAL NUEVO CAFÉ ==================== */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setAddModalOpen(false)}
            className="absolute inset-0 bg-espresso/75 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-md bg-ivory rounded-3xl p-6 sm:p-8 border border-gold/30 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-editorial text-3xl font-semibold text-espresso">Nueva Variedad</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded-full border border-warmBorder flex items-center justify-center text-espresso hover:bg-espresso hover:text-gold"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCoffee} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] font-semibold text-mocha mb-1.5">
                  Nombre del Café Americano
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.COFFEE_NAME_MAX}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Americano Cardamomo Real"
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.18em] font-semibold text-mocha mb-1.5">
                    Precio (COP)
                  </label>
                  <input
                    type="number"
                    required
                    min={5000}
                    max={500000}
                    step={500}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.18em] font-semibold text-mocha mb-1.5">
                    Stock inicial
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={10000}
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] font-semibold text-mocha mb-1.5">
                  Categoría
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as CoffeeCategory)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-warmBorder focus:border-gold focus:outline-none text-sm"
                >
                  <option value="clasico">Clásicos &amp; Intensos</option>
                  <option value="dulce">Aromas Dulces</option>
                  <option value="especiado">Especiados &amp; Fríos</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={creatingCoffee}
                className="w-full py-3.5 rounded-full bg-espresso text-gold font-semibold text-xs uppercase tracking-[0.2em] hover:bg-mocha disabled:opacity-60 transition-colors"
              >
                {creatingCoffee ? 'Guardando...' : 'Guardar en Firebase'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
