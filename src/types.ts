export type CoffeeCategory = 'clasico' | 'dulce' | 'especiado';

export type OrderStatus =
  | 'Recibido'
  | 'En preparación'
  | 'Listo para entrega'
  | 'Entregado';

export type PaymentMethod =
  | 'Nequi'
  | 'Daviplata'
  | 'Tarjeta Crédito/Débito'
  | 'Efectivo';

export type AppView = 'storefront' | 'tracking' | 'admin';

export interface CoffeeProduct {
  id: string;
  name: string;
  category: CoffeeCategory;
  badge: string;
  description: string;
  price: number;
  stock: number;
  available: boolean;
  image: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  uid: string;
  id: string;
  name: string;
  size: string;
  notes: string;
  unitPrice: number;
  qty: number;
  image: string;
}

export interface OrderItem {
  id: string;
  name: string;
  size: string;
  notes: string;
  unitPrice: number;
  qty: number;
  image: string;
}

export interface OrderCustomer {
  name: string;
  address: string;
  phone: string;
}

export interface Order {
  id?: string;
  orderId: string;
  date: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  customer: OrderCustomer;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
}

export interface OrderTracking {
  orderId: string;
  date: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  customerDisplay: string;
  deliveryZone: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  eta: string;
}

export interface QuoteItem {
  text: string;
  author: string;
}
