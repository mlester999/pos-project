# System Architecture — Basic Web POS

**Client:** J & J LIM Business Center  
**Developer:** AIvanza Solutions  
**Phase:** 0.5 — Scope-locked technical blueprint  
**Stack:** Next.js App Router · TypeScript strict · Supabase · Vercel

---

## 1. Architectural Principles

1. **Server is authoritative** for prices, totals, stock, transaction numbers, and permissions.  
2. **Defense in depth:** Server Actions + PostgreSQL RLS + Zod.  
3. **Ledger-first inventory (internal):** every stock change is an `inventory_movements` row. V1 writers: product create (`initial_stock`), sale (`sale_out`), void (`void_in`).  
4. **Atomic sales:** sale + stock deduction in one DB transaction.  
5. **Idempotent checkout:** client UUID; no double deduct.  
6. **Historical immutability:** sale-item snapshots; void via status + reverse movements, not hard delete.  
7. **Single payment per sale** in V1.  
8. **Single tenant / single branch.**  
9. **No service-role key in the browser.**  
10. **No deferred feature UI** in V1 (adjustments, import dashboard, advanced users/settings/audit, categories, split tender).

---

## 2. High-Level System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Browser (Cashier / Admin)                     │
│         Next.js · shadcn/ui · React Hook Form · Zod              │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                 Vercel · Next.js App Router                       │
│   Server Components · Server Actions · optional Route Handlers   │
│   User-scoped Supabase client · service-role (server-only)       │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│ Supabase: Auth · PostgreSQL · RLS · RPC (checkout / void)        │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Runtime Layers

### 3.1 Presentation (V1 screens only)

- Auth: login  
- Shell: role-based nav  
- POS, products, sales, dashboard (admin), barcodes (admin)  
- **Not in V1:** categories, inventory adjustments/movements UI, product import page, settings page, users page, audit page  

### 3.2 Application server

- Server Actions: products, checkout, void  
- Modules: session, permissions, money, timezone, barcodes, validators  
- Internal: audit log writer, inventory movement inserts (via RPC/transactions)  
- **No** public API for inventory adjust or multi-payment  

### 3.3 Data

- Version-controlled SQL migrations  
- RPC `complete_checkout` / `void_sale` with `auth.uid()` checks  

### 3.4 Auth

- Email/password; bootstrap initial Admin + Cashier  
- `auth.users` → `profiles` → `user_roles`  

---

## 4. Proposed Folder Structure (V1)

```
pos-project/
├── README.md
├── docs/
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── components.json
├── vitest.config.ts
├── playwright.config.ts
├── .env.example
├── .gitignore
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   └── seed.sql                 # bootstrap users + business config
├── scripts/                     # developer-assisted import (Phase 7)
│   └── import-products.ts       # not a client UI
├── public/
├── e2e/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── layout.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx
│   │   │   ├── pos/page.tsx
│   │   │   ├── products/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── sales/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── dashboard/page.tsx      # admin
│   │   │   └── barcodes/page.tsx       # admin labels
│   │   └── api/
│   │       └── health/route.ts         # optional
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── pos/
│   │   ├── products/
│   │   ├── sales/
│   │   ├── dashboard/
│   │   └── auth/
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── money.ts
│   │   ├── timezone.ts
│   │   ├── barcodes.ts
│   │   ├── constants.ts
│   │   └── validators/
│   │       ├── auth.ts
│   │       ├── product.ts
│   │       └── checkout.ts
│   ├── server/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── server.ts
│   │   │   ├── middleware.ts
│   │   │   └── admin.ts
│   │   ├── auth/
│   │   │   ├── session.ts
│   │   │   └── permissions.ts
│   │   ├── checkout/
│   │   │   └── complete-sale.ts
│   │   ├── sales/
│   │   │   └── void-sale.ts
│   │   └── audit/
│   │       └── log.ts                  # write-only helper
│   ├── types/
│   └── middleware.ts
└── tests/
```

**Explicitly omitted from V1 tree as product features:**

- `app/.../products/import`  
- `app/.../categories`  
- `app/.../inventory/movements`  
- `app/.../settings`  
- `app/.../users`  
- `app/.../audit`  
- `server/inventory/adjust.ts` (no adjust API)

---

## 5. Application Pages and Routes (V1)

| Route | Access | Purpose |
|-------|--------|---------|
| `/` | Public | Redirect by auth/role |
| `/login` | Guest | Email/password login |
| `/pos` | Admin, Cashier | Checkout |
| `/products` | Admin | List products, stock, active flag |
| `/products/new` | Admin | Add product (SKU, price, initial stock) |
| `/products/[id]` | Admin | Edit product; activate/deactivate |
| `/sales` | Admin (all); Cashier (own) | Sales history |
| `/sales/[id]` | Admin; Cashier (own) | Detail + print summary; void control (admin) |
| `/dashboard` | Admin | Daily sales, counts, top products, summary |
| `/barcodes` | Admin | Generate/print labels |

Unauthorized → 403 or redirect; no data leakage.

---

## 6. Request Flows (Summary)

### Login

Supabase Auth → session cookies → role load → redirect (admin → dashboard or products; cashier → POS).

### Checkout

Cart → single payment method + cash received or non-cash ref → idempotency key → Server Action → RPC `complete_checkout` → sale + one payment + `sale_out` movements.

### Product create

Admin form → validate → insert product + `initial_stock` movement in one transaction.

### Void

Admin + reason → RPC `void_sale` → status voided + `void_in` + audit_logs row.

### Developer import (Phase 7)

CLI/script with service role or controlled credentials → batch product create with `initial_stock` — **not** exposed as app route.

---

## 7. Money and Timezone

| Concern | Approach |
|---------|----------|
| Storage | `numeric(12,2)` PHP |
| Totals | Server only; `total = subtotal` (no tax/discount) |
| Payment | One method; cash change or exact non-cash |
| Timestamps | UTC storage |
| Reports | Asia/Manila day bounds and display |
| Library default | date-fns-tz |

---

## 8. External Services

Supabase Auth/DB, Vercel hosting, browser print. No other integrations in V1.

---

## 9. Quality Gates

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
# later:
pnpm test:e2e
```

---

## 10. Related Documents

- `PROJECT_SCOPE.md`  
- `DATABASE_DESIGN.md`  
- `SECURITY_MODEL.md`  
- `INVENTORY_AND_CHECKOUT.md`  
- `PHASE_PLAN.md`  
- `DECISIONS.md`  
