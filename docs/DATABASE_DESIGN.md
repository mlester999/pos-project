# Database Design — Basic Web POS

**Phase:** 0.5 — Scope-locked schema  
**Database:** Supabase PostgreSQL  
**Migrations:** `supabase/migrations/`  
**Money:** `numeric(12,2)`  
**Timestamps:** `timestamptz` UTC  

---

## 1. Design Goals

1. Support **V1 included features only** as product capabilities.  
2. Keep an **append-only inventory ledger** for stock integrity.  
3. **Exactly one payment** per V1 sale.  
4. Atomic, idempotent checkout; non-negative stock.  
5. Historical sale-item snapshots; no hard-delete of completed sales.  
6. Schema may allow **future evolution** without shipping deferred UI/API in V1.  
7. Manual inventory adjustment is **not** a V1 application path.

---

## 2. Enumerated Types

```sql
CREATE TYPE public.app_role AS ENUM ('admin', 'cashier');

CREATE TYPE public.sale_status AS ENUM ('completed', 'voided');

CREATE TYPE public.payment_method AS ENUM (
  'cash',
  'gcash',
  'maya',
  'bank_transfer',
  'other'
);

-- V1 application writers use: initial_stock, sale_out, void_in only.
-- adjustment_* may exist for future paid upgrade but MUST NOT be used by V1 APIs/UI.
CREATE TYPE public.inventory_movement_type AS ENUM (
  'initial_stock',
  'sale_out',
  'void_in',
  'adjustment_in',   -- reserved; no V1 writer
  'adjustment_out'   -- reserved; no V1 writer
);

-- Internal audit actions (no client audit UI required)
CREATE TYPE public.audit_action AS ENUM (
  'product.create',
  'product.update',
  'product.activate',
  'product.deactivate',
  'sale.void',
  'auth.bootstrap'   -- optional seed/bootstrap marker
);
```

**V1 note:** Do not add UI or server actions that insert `adjustment_in` / `adjustment_out`. Prefer omitting those enum values until the paid upgrade if the team wants a stricter schema; if reserved values exist, enforce “no V1 usage” in code review and tests.

**Recommendation for V1 migrations:** Include only `initial_stock`, `sale_out`, `void_in` in the enum for V1. Add adjustment types in a future migration when the paid upgrade is sold.

---

## 3. Entity Overview

| Entity | V1 role |
|--------|---------|
| `profiles` | Staff profile |
| `user_roles` | admin / cashier |
| `business_settings` | Seed/config row (not settings product UI) |
| `products` | Catalog + `quantity_on_hand` |
| `product_barcodes` | Barcodes for search/labels |
| `inventory_movements` | **Internal** append-only ledger |
| `sales` | Sale header |
| `sale_items` | Snapshotted lines |
| `payments` | **One row per sale** in V1 |
| `audit_logs` | **Internal** accountability |
| `idempotency_records` | Checkout dedupe |
| `transaction_counters` | Txn number generation |

**Not in V1 schema as product modules:** categories table (omit in V1), suppliers, customers, branches, etc.

---

## 4. Table Definitions

### 4.1 `profiles`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK, FK → `auth.users(id)` ON DELETE CASCADE | |
| `email` | `text` | NOT NULL | |
| `full_name` | `text` | NOT NULL | |
| `is_active` | `boolean` | NOT NULL DEFAULT true | Essential login gate |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT now() | |

### 4.2 `user_roles`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK DEFAULT gen_random_uuid() | |
| `user_id` | `uuid` | NOT NULL, FK → profiles, **UNIQUE** | One role per user |
| `role` | `app_role` | NOT NULL | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

### 4.3 `business_settings`

Seed/config only in V1 (no settings admin UI required).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | Singleton row |
| `business_name` | `text` | NOT NULL | |
| `address` | `text` | NULL | |
| `phone` | `text` | NULL | |
| `logo_url` | `text` | NULL | Optional |
| `receipt_footer` | `text` | NULL | Print summary |
| `currency_code` | `text` | NOT NULL DEFAULT 'PHP' | |
| `timezone` | `text` | NOT NULL DEFAULT 'Asia/Manila' | |
| `transaction_prefix` | `text` | NOT NULL DEFAULT 'TXN' | |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT now() | |

### 4.4 `products`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK DEFAULT gen_random_uuid() | |
| `sku` | `text` | NOT NULL | Unique via `lower(sku)` |
| `name` | `text` | NOT NULL | |
| `description` | `text` | NULL | Optional |
| `unit_price` | `numeric(12,2)` | NOT NULL, CHECK ≥ 0 | |
| `quantity_on_hand` | `integer` | NOT NULL DEFAULT 0, CHECK ≥ 0 | Current stock |
| `is_active` | `boolean` | NOT NULL DEFAULT true | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT now() | |
| `created_by` | `uuid` | NULL, FK → profiles | |
| `updated_by` | `uuid` | NULL, FK → profiles | |

**Indexes:** unique `lower(sku)`; `(is_active, name)`; optional name search.

**No** `category_id`, `cost_price`, or `reorder_level` in V1 schema (avoid unused columns unless a future migration adds them).

### 4.5 `product_barcodes`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | |
| `product_id` | `uuid` | NOT NULL, FK → products RESTRICT | |
| `barcode` | `text` | NOT NULL **UNIQUE** | Global uniqueness |
| `is_primary` | `boolean` | NOT NULL DEFAULT true | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

Partial unique: one primary per product if multiple barcodes allowed.

### 4.6 `inventory_movements` (internal ledger)

Append-only. No client movement-history product in V1.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | |
| `product_id` | `uuid` | NOT NULL, FK → products | |
| `movement_type` | `inventory_movement_type` | NOT NULL | V1: initial_stock, sale_out, void_in |
| `quantity_delta` | `integer` | NOT NULL, CHECK ≠ 0 | |
| `quantity_before` | `integer` | NOT NULL, CHECK ≥ 0 | |
| `quantity_after` | `integer` | NOT NULL, CHECK ≥ 0 | |
| `reason` | `text` | NULL | Void reason / create note |
| `reference_type` | `text` | NULL | `sale`, `product`, etc. |
| `reference_id` | `uuid` | NULL | |
| `performed_by` | `uuid` | NULL, FK → profiles | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

**Indexes:** `(product_id, created_at DESC)`, `(reference_type, reference_id)`.

**Rules:** `quantity_after = quantity_before + quantity_delta`; same transaction as product qty update; no UPDATE/DELETE in app.

### 4.7 `sales`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | |
| `transaction_number` | `text` | NOT NULL UNIQUE | Server-generated |
| `status` | `sale_status` | NOT NULL DEFAULT 'completed' | |
| `subtotal` | `numeric(12,2)` | NOT NULL, CHECK ≥ 0 | |
| `total` | `numeric(12,2)` | NOT NULL, CHECK ≥ 0 | = subtotal in V1 |
| `amount_paid` | `numeric(12,2)` | NOT NULL, CHECK ≥ 0 | From single payment |
| `change_amount` | `numeric(12,2)` | NOT NULL DEFAULT 0, CHECK ≥ 0 | Cash only typically |
| `sold_by` | `uuid` | NOT NULL, FK → profiles | |
| `sold_at` | `timestamptz` | NOT NULL DEFAULT now() | |
| `idempotency_key` | `text` | NOT NULL UNIQUE | |
| `notes` | `text` | NULL | |
| `voided_at` | `timestamptz` | NULL | |
| `voided_by` | `uuid` | NULL, FK → profiles | |
| `void_reason` | `text` | NULL | Required when voiding |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

**Indexes:** `(sold_at DESC)`, `(status, sold_at DESC)`, `(sold_by, sold_at DESC)`.

### 4.8 `sale_items` (immutable snapshots)

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | |
| `sale_id` | `uuid` | NOT NULL, FK → sales RESTRICT | |
| `product_id` | `uuid` | NOT NULL, FK → products RESTRICT | |
| `product_name` | `text` | NOT NULL | Snapshot |
| `product_sku` | `text` | NOT NULL | Snapshot |
| `unit_price` | `numeric(12,2)` | NOT NULL, CHECK ≥ 0 | Snapshot |
| `quantity` | `integer` | NOT NULL, CHECK > 0 | |
| `line_total` | `numeric(12,2)` | NOT NULL, CHECK ≥ 0 | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

No updates after insert. Product renames/price changes do not alter rows.

### 4.9 `payments` — **one per sale (V1)**

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | |
| `sale_id` | `uuid` | NOT NULL, FK → sales RESTRICT, **UNIQUE** | Enforces single payment |
| `method` | `payment_method` | NOT NULL | |
| `amount` | `numeric(12,2)` | NOT NULL, CHECK > 0 | |
| `reference_note` | `text` | NULL | Optional non-cash |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

**V1 constraints:**

- `UNIQUE (sale_id)` → cannot insert a second payment for the same sale.  
- Application rejects split-tender payloads before insert.  
- Future paid upgrade may drop unique constraint and allow multiple rows; **not V1**.

### 4.10 `audit_logs` (internal)

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | |
| `actor_id` | `uuid` | NULL, FK → profiles | |
| `action` | `audit_action` | NOT NULL | |
| `entity_type` | `text` | NOT NULL | |
| `entity_id` | `uuid` | NULL | |
| `summary` | `text` | NOT NULL | |
| `metadata` | `jsonb` | NOT NULL DEFAULT '{}' | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

No client management UI in V1. Writes from server/RPC (e.g. void).

### 4.11 `idempotency_records`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK | |
| `idempotency_key` | `text` | NOT NULL UNIQUE | |
| `operation` | `text` | NOT NULL | `checkout` |
| `request_hash` | `text` | NULL | |
| `response_body` | `jsonb` | NOT NULL | |
| `sale_id` | `uuid` | NULL, FK → sales | |
| `created_by` | `uuid` | NULL, FK → profiles | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | |

### 4.12 `transaction_counters`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `text` | PK | e.g. Manila date key |
| `last_value` | `bigint` | NOT NULL DEFAULT 0 | |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT now() | |

---

## 5. Primary Keys and Foreign Keys

| Table | PK | Notable FKs / uniqueness |
|-------|----|---------------------------|
| profiles | id | → auth.users |
| user_roles | id | user_id UNIQUE → profiles |
| business_settings | id | singleton |
| products | id | unique lower(sku) |
| product_barcodes | id | unique barcode; → products |
| inventory_movements | id | → products |
| sales | id | unique transaction_number, idempotency_key |
| sale_items | id | → sales, products |
| payments | id | **unique sale_id** → sales |
| audit_logs | id | → profiles |
| idempotency_records | id | unique key |
| transaction_counters | id | — |

**ON DELETE:** RESTRICT on sales/items/products for history; CASCADE profile from auth.

---

## 6. Constraints Checklist (V1)

| Concern | Mechanism |
|---------|-----------|
| One payment per sale | `UNIQUE(payments.sale_id)` + app validation |
| No split tender | No multi-payment API |
| Non-negative stock | CHECKs + locks |
| Unique SKU / barcode / txn / idempotency | Unique indexes |
| Append-only movements | No update/delete policies |
| Void restores stock | `void_in` movements |
| Snapshots immutable | No sale_item updates |
| No hard-delete sales | No DELETE policy; status voided |

---

## 7. Inventory Movement Model (V1)

| Event | movement_type | Delta | V1? |
|-------|---------------|-------|-----|
| Product created with initial stock | `initial_stock` | +N | Yes |
| Completed sale line | `sale_out` | −qty | Yes |
| Full sale void | `void_in` | +qty | Yes |
| Manual adjustment in/out | `adjustment_*` | ±N | **No** — deferred paid upgrade |
| Client import UI restock | — | — | **No** — developer script uses same as product create / `initial_stock` |

Every V1 change to `quantity_on_hand` must insert a ledger row in the same transaction.

---

## 8. Atomic Checkout (DB)

RPC `complete_checkout`:

1. AuthZ admin/cashier active  
2. Idempotency short-circuit  
3. Lock products ordered by id  
4. Recalculate prices/totals from DB  
5. Validate **exactly one** payment method payload  
6. Cash change or non-cash exact amount  
7. Allocate transaction number  
8. Insert sale, items, **one** payment  
9. `sale_out` movements + update quantities  
10. Idempotency record  
11. Commit or full rollback  

---

## 9. Void (DB)

RPC `void_sale`:

1. Admin only  
2. Sale completed → voided; reason required  
3. `void_in` per line; restore stock  
4. Internal audit_logs entry  
5. Never delete sale/items/payment  

---

## 10. Reporting (Asia/Manila)

Filter `sales.sold_at` with Manila day bounds in UTC; `status = 'completed'` for metrics.

---

## 11. Bootstrap

No public signup. Seed: profiles + roles for Admin and Cashier; singleton `business_settings`.

---

## 12. Migration Strategy

Version-controlled SQL; enable RLS on all app tables; regenerate TS types after migrations.

---

## 13. ER Summary

```
auth.users 1──1 profiles 1──1 user_roles
profiles ──< audit_logs (internal)
business_settings (singleton seed)

products 1──< product_barcodes
products 1──< inventory_movements (internal)
products 1──< sale_items

sales 1──< sale_items
sales 1──1 payments          -- V1: exactly one
sales 1──0..1 idempotency_records
transaction_counters
```

---

## 14. Out-of-Scope Tables (Do Not Create in V1)

- categories, branches, customers, suppliers, purchase_orders  
- expenses, loyalty, payroll, attendance  
- Online order / integration tables  

---

## 15. Confirmation Checklist (Phase 0.5)

| Requirement | Status |
|-------------|--------|
| One payment record per V1 sale | `UNIQUE(sale_id)` + rules |
| Split-tender not implemented in V1 | Documented + constrained |
| Inventory movements append-only | Yes |
| Manual adjustment functionality deferred | Yes |
| Void creates reversal movements | `void_in` |
| Sale-item snapshots immutable | Yes |
| No hard-delete completed sales | Yes |
| Product deactivation does not alter history | Yes |
| Checkout atomic + idempotent | Yes |

---

## 16. Related Documents

- `INVENTORY_AND_CHECKOUT.md`  
- `SECURITY_MODEL.md`  
- `PROJECT_SCOPE.md`  
- `DECISIONS.md`  
