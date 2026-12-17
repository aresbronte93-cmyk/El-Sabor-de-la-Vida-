/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Sparkles } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StorefrontView } from './components/StorefrontView';
import { TrackingView } from './components/TrackingView';
import { DEFAULT_COFFEES, safeGetStorage, safeSetStorage } from './data/catalog';
import { auth, subscribeMenu, testConnection } from './lib/firebase';
import type { AppView, CartItem, CoffeeProduct, Order } from './types';

function MainApp() {
  const [view, setView] = useState<AppView>('storefront');
  const [trackingOrderId, setTrackingOrderId] = useState<string | undefined>(undefined);

  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [coffees, setCoffees] = useState<CoffeeProduct[]>(DEFAULT_COFFEES);
  const [hasFirestoreMenu, setHasFirestoreMenu] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() =>
    safeGetStorage<CartItem[]>('esdlv_cart', [])
  );
  const [ordersHistory, setOrdersHistory] = useState<Order[]>(() =>
    safeGetStorage<Order[]>('esdlv_orders', [])
  );

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  useEffect(() => {
    testConnection().then((ok) => setFirebaseConnected(ok));

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });

    const unsubMenu = subscribeMenu((items) => {
      setCoffees(items);
      setHasFirestoreMenu(items.some((i) => Boolean(i.createdAt)));
    });

    return () => {
      unsubAuth();
      unsubMenu();
    };
  }, []);

  const handleAddToCart = (newItem: Omit<CartItem, 'uid'>) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.id === newItem.id && i.size === newItem.size && i.notes === newItem.notes
      );
      let next: CartItem[];
      if (existingIdx >= 0) {
        next = prev.map((item, idx) =>
          idx === existingIdx ? { ...item, qty: item.qty + 1 } : item
        );
      } else {
        next = [...prev, { ...newItem, uid: `${Date.now()}-${Math.random()}` }];
      }
      safeSetStorage('esdlv_cart', next);
      return next;
    });
    showToast(`${newItem.name} añadido a tu pedido`);
  };

  const handleChangeQty = (uid: string, delta: number) => {
    setCart((prev) => {
      const next = prev
        .map((item) => (item.uid === uid ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0);
      safeSetStorage('esdlv_cart', next);
      return next;
    });
  };

  const handleOrderCreated = (order: Order) => {
    setCart([]);
    safeSetStorage('esdlv_cart', []);
    setOrdersHistory((prev) => {
      const next = [order, ...prev].slice(0, 20);
      safeSetStorage('esdlv_orders', next);
      return next;
    });
  };

  const handleNavigate = (nextView: AppView, orderId?: string) => {
    if (orderId) {
      setTrackingOrderId(orderId);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {view === 'storefront' && (
        <StorefrontView
          coffees={coffees}
          cart={cart}
          ordersHistory={ordersHistory}
          firebaseConnected={firebaseConnected}
          onAddToCart={handleAddToCart}
          onChangeQty={handleChangeQty}
          onOrderCreated={handleOrderCreated}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {view === 'tracking' && (
        <TrackingView
          initialOrderId={trackingOrderId}
          localOrders={ordersHistory}
          firebaseConnected={firebaseConnected}
          onNavigate={handleNavigate}
        />
      )}

      {view === 'admin' && (
        <AdminView
          user={user}
          authReady={authReady}
          coffees={coffees}
          hasFirestoreMenu={hasFirestoreMenu}
          firebaseConnected={firebaseConnected}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {/* ==================== TOAST GLOBAL ==================== */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] pointer-events-none transition-all duration-300 ${
          toastMsg ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-espresso text-ivory border border-gold/50 shadow-2xl text-xs font-medium whitespace-nowrap">
          <Sparkles className="w-4 h-4 text-gold" />
          <span>{toastMsg || ''}</span>
        </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
