// Security rules specification verification suite for El Sabor de la Vida
// Maps each of the Dirty Dozen adversarial payloads to expected PERMISSION_DENIED outcomes.

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified Admin Email Spoof',
    collection: 'pedidos',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Ghost Field Shadow Write on Order',
    collection: 'pedidos/ESLV-999999',
    operation: 'create',
    payload: { orderId: 'ESLV-999999', isPaid: true, adminOverride: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unauthenticated PII Read',
    collection: 'pedidos/ESLV-842190',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unauthenticated List Scraping on Tracking',
    collection: 'order_tracking',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned Order Write (No Tracking Mirror)',
    collection: 'pedidos/ESLV-111111',
    operation: 'create',
    payload: { orderId: 'ESLV-111111', status: 'En preparación' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Status Shortcutting on Create',
    collection: 'pedidos/ESLV-222222',
    operation: 'create',
    payload: { orderId: 'ESLV-222222', status: 'Entregado' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client Timestamp Forgery',
    collection: 'pedidos/ESLV-333333',
    operation: 'create',
    payload: { orderId: 'ESLV-333333', createdAt: 1700000000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized Document ID Poisoning',
    collection: `inventario_cafes/${'a'.repeat(200)}`,
    operation: 'create',
    payload: { name: 'Poison' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Order Items Array Bombing (>20 items)',
    collection: 'pedidos/ESLV-444444',
    operation: 'create',
    payload: { orderId: 'ESLV-444444', items: Array.from({ length: 25 }, () => ({ name: 'x' })) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-Admin Tracking Status Mutation',
    collection: 'order_tracking/ESLV-842190',
    operation: 'update',
    payload: { status: 'Entregado' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Self-Assigned Admin Escalation',
    collection: 'admins/attacker_uid',
    operation: 'create',
    payload: { uid: 'attacker_uid', email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Inventory Price Poisoning by Non-Admin',
    collection: 'inventario_cafes/1',
    operation: 'update',
    payload: { price: -100 },
    expected: 'PERMISSION_DENIED',
  },
];
