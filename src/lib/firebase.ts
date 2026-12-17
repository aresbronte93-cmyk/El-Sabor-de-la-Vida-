import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_COFFEES, getEtaForStatus } from '../data/catalog';
import type {
  CoffeeCategory,
  CoffeeProduct,
  Order,
  OrderStatus,
  OrderTracking,
} from '../types';

export const ADMIN_EMAIL = 'aresbronte93@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export function isUserAdmin(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email === ADMIN_EMAIL);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

// Validation & clamping helpers synchronized with firebase-blueprint.json
export const FIELD_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 100,
  ADDRESS_MIN: 4,
  ADDRESS_MAX: 200,
  PHONE_MIN: 6,
  PHONE_MAX: 30,
  COFFEE_NAME_MIN: 2,
  COFFEE_NAME_MAX: 120,
  NOTES_MAX: 200,
  ORDER_ID_REGEX: /^ESLV-[0-9]{4,10}$/,
  DOC_ID_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const;

export function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function maskCustomerDisplay(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'Cliente';
  if (parts.length === 1) return parts[0].slice(0, 40);
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`.slice(0, 60);
}

export function extractDeliveryZone(address: string): string {
  const lower = address.toLowerCase();
  if (lower.includes('recoger') || lower.includes('sede') || lower.includes('barra')) {
    return 'Recoger en Sede · Medellín';
  }
  if (lower.includes('poblado')) return 'El Poblado, Medellín';
  if (lower.includes('laureles')) return 'Laureles, Medellín';
  return 'Medellín, Colombia';
}

export function subscribeMenu(
  onData: (items: CoffeeProduct[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'inventario_cafes';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_COFFEES);
        return;
      }
      const list: CoffeeProduct[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          category: (data.category as CoffeeCategory) || 'clasico',
          badge: String(data.badge || 'De Autor'),
          description: String(data.description || ''),
          price: Number(data.price || 8500),
          stock: Number(data.stock ?? 0),
          available: Boolean(data.available ?? true),
          image: String(data.image || DEFAULT_COFFEES[0].image),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      list.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      onData(DEFAULT_COFFEES);
    }
  );
}

export async function placeOrderAtomic(orderInput: {
  orderId: string;
  date: string;
  customer: { name: string; address: string; phone: string };
  paymentMethod: Order['paymentMethod'];
  items: Order['items'];
  total: number;
}): Promise<{ order: Order; tracking: OrderTracking }> {
  const orderId = sanitizeString(orderInput.orderId, 32);
  if (!FIELD_LIMITS.ORDER_ID_REGEX.test(orderId)) {
    throw new Error('Código de orden inválido.');
  }

  const sanitizedItems = orderInput.items.slice(0, 20).map((item) => ({
    id: sanitizeString(String(item.id), 64),
    name: sanitizeString(item.name, 120),
    size: sanitizeString(item.size, 40),
    notes: sanitizeString(item.notes || '', 200),
    unitPrice: Math.max(1000, Math.min(500000, Number(item.unitPrice))),
    qty: Math.max(1, Math.min(50, Math.round(Number(item.qty)))),
    image: sanitizeString(item.image || '', 1000),
  }));

  const customer = {
    name: sanitizeString(orderInput.customer.name, FIELD_LIMITS.NAME_MAX),
    address: sanitizeString(orderInput.customer.address, FIELD_LIMITS.ADDRESS_MAX),
    phone: sanitizeString(orderInput.customer.phone, FIELD_LIMITS.PHONE_MAX),
  };

  const status: OrderStatus = 'En preparación';
  const eta = getEtaForStatus(status);
  const dateStr = sanitizeString(orderInput.date, 64);

  const orderDoc: Order = {
    orderId,
    date: dateStr,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    customer,
    paymentMethod: orderInput.paymentMethod,
    items: sanitizedItems,
    total: Math.max(1000, Number(orderInput.total)),
    status,
  };

  const trackingDoc: OrderTracking = {
    orderId,
    date: dateStr,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    customerDisplay: maskCustomerDisplay(customer.name),
    deliveryZone: extractDeliveryZone(customer.address),
    paymentMethod: orderInput.paymentMethod,
    items: sanitizedItems,
    total: Math.max(1000, Number(orderInput.total)),
    status,
    eta,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'pedidos', orderId), orderDoc);
  batch.set(doc(db, 'order_tracking', orderId), trackingDoc);

  try {
    await batch.commit();
    return {
      order: { ...orderDoc, id: orderId },
      tracking: trackingDoc,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pedidos/${orderId}`);
  }
}

export function subscribeOrderTracking(
  orderId: string,
  onFound: (tracking: OrderTracking | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const cleanId = orderId.trim().replace(/^#/, '').toUpperCase();
  if (!FIELD_LIMITS.DOC_ID_REGEX.test(cleanId)) {
    onFound(null);
    return () => {};
  }
  const path = `order_tracking/${cleanId}`;
  return onSnapshot(
    doc(db, 'order_tracking', cleanId),
    (snap) => {
      if (!snap.exists()) {
        onFound(null);
        return;
      }
      onFound(snap.data() as OrderTracking);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Error already logged with structured info
      }
    }
  );
}

export function subscribeAdminOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'pedidos';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Order[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateOrderStatusAtomic(
  orderId: string,
  newStatus: OrderStatus
): Promise<void> {
  const eta = getEtaForStatus(newStatus);
  const batch = writeBatch(db);
  batch.update(doc(db, 'pedidos', orderId), {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'order_tracking', orderId), {
    status: newStatus,
    eta,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pedidos/${orderId}`);
  }
}

export async function seedDefaultInventoryToFirestore(): Promise<number> {
  const path = 'inventario_cafes';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(1)));
    if (!existingSnap.empty) {
      return 0;
    }
    const batch = writeBatch(db);
    DEFAULT_COFFEES.forEach((coffee) => {
      batch.set(doc(db, path, coffee.id), {
        id: coffee.id,
        name: sanitizeString(coffee.name, 120),
        category: coffee.category,
        badge: sanitizeString(coffee.badge, 60),
        description: sanitizeString(coffee.description, 500),
        price: Number(coffee.price),
        stock: Math.round(Number(coffee.stock)),
        available: Boolean(coffee.available),
        image: sanitizeString(coffee.image, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return DEFAULT_COFFEES.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCoffeeInventory(
  coffeeId: string,
  patch: { stock?: number; available?: boolean }
): Promise<void> {
  const path = `inventario_cafes/${coffeeId}`;
  try {
    await updateDoc(doc(db, 'inventario_cafes', coffeeId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCoffeeProduct(input: {
  name: string;
  price: number;
  stock: number;
  category: CoffeeCategory;
  badge?: string;
  description?: string;
  image?: string;
}): Promise<CoffeeProduct> {
  const id = String(Date.now());
  const path = `inventario_cafes/${id}`;
  const product: CoffeeProduct = {
    id,
    name: sanitizeString(input.name, FIELD_LIMITS.COFFEE_NAME_MAX),
    category: input.category,
    badge: sanitizeString(input.badge || 'Edición Especial', 60),
    description: sanitizeString(
      input.description ||
        'Variedad artesanal de Café Americano preparada al momento con granos colombianos de altura.',
      500
    ),
    price: Math.max(1000, Math.min(500000, Math.round(Number(input.price)))),
    stock: Math.max(0, Math.min(10000, Math.round(Number(input.stock)))),
    available: Math.round(Number(input.stock)) > 0,
    image: sanitizeString(input.image || DEFAULT_COFFEES[2].image, 1000),
  };

  try {
    await setDoc(doc(db, 'inventario_cafes', id), {
      ...product,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return product;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
