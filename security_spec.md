# Security Specification — El Sabor de la Vida

## 1. Data Invariants
1. **Menu Integrity**: Only verified administrators (`isAdmin()`) may create, update, or delete items in `/inventario_cafes/{coffeeId}`. Public visitors may read menu items without PII exposure.
2. **PII Isolation**: Customer full name, phone number, and street address are stored exclusively in `/pedidos/{orderId}`, which is strictly readable (`get`, `list`) only by verified administrators (`isAdmin()`).
3. **Atomic Tracking Sync**: Every customer order written to `/pedidos/{orderId}` must be accompanied atomically (`existsAfter`) by its non-PII mirror in `/order_tracking/{orderId}` and vice versa.
4. **Single-Record Tracking Lookup**: Public order tracking (`/order_tracking/{orderId}`) supports direct `get` by valid `orderId`, never unauthenticated `list` queries.
5. **Server Timestamps & Immortality**: `createdAt` and `updatedAt` must equal `request.time` on creation; `orderId` and `createdAt` are immutable after creation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: User token has `email: "aresbronte93@gmail.com"` with `email_verified: false` attempting to list `/pedidos` -> `PERMISSION_DENIED`.
2. **Ghost Field Shadow Write on Order**: Customer payload includes extra `{ isPaid: true, adminOverride: true }` on `/pedidos/ESLV-999999` -> `PERMISSION_DENIED`.
3. **Unauthenticated PII Read**: Unauthenticated user calls `getDoc(doc(db, 'pedidos', 'ESLV-842190'))` -> `PERMISSION_DENIED`.
4. **Unauthenticated List Scraping on Tracking**: Unauthenticated user calls `getDocs(collection(db, 'order_tracking'))` -> `PERMISSION_DENIED`.
5. **Orphaned Order Write (No Tracking Mirror)**: Writing to `/pedidos/ESLV-111111` outside a batch without `/order_tracking/ESLV-111111` -> `PERMISSION_DENIED`.
6. **Status Shortcutting on Create**: Customer creates `/pedidos/ESLV-222222` with `status: "Entregado"` instead of `"En preparación"` -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: Creating `/pedidos/ESLV-333333` with a forged integer `createdAt: 1700000000` instead of `request.time` -> `PERMISSION_DENIED`.
8. **1.5KB ID Poisoning**: Creating `/inventario_cafes/<2000-char-id>` -> `PERMISSION_DENIED`.
9. **Array Bombing**: Creating an order with `items` containing 50 items (> 20 limit) or invalid item element types -> `PERMISSION_DENIED`.
10. **Customer Non-Admin Status Mutation**: Unauthenticated or non-admin signed-in user attempting to update `/order_tracking/ESLV-842190` status -> `PERMISSION_DENIED`.
11. **Self-Assigned Admin Escalation**: Signed-in non-admin user attempting to write `/admins/{uid}` with `role: "admin"` -> `PERMISSION_DENIED`.
12. **Inventory Price Poisoning**: Non-admin attempting to update `/inventario_cafes/1` price to `-100` or string `"free"` -> `PERMISSION_DENIED`.
