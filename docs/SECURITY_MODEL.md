# Security Model — Roles, RLS, and Secrets

**Phase:** 0.5 — Scope-locked  
**Auth:** Supabase Authentication  
**Authorization:** Next.js server checks + PostgreSQL RLS  
**Principle:** Hiding a UI control is not authorization.

---

## 1. Threat Model (Abbreviated)

| Threat | Mitigation |
|--------|------------|
| Unauthorized login | Supabase Auth; no public registration |
| Privilege escalation | Roles in DB; server + RLS |
| Tampered totals | Server recalculates prices |
| Double checkout | Idempotency + unique keys |
| Negative stock | Locks + CHECK + atomic RPC |
| Service role leak | Server-only env |
| Historical rewrite | Snapshots; void-only |
| Split-tender abuse | One payment per sale enforced |

---

## 2. Authentication (V1)

| Topic | Decision |
|-------|----------|
| Methods | Email + password |
| Signup | **Disabled** |
| Accounts | Initial **Administrator** + initial **Cashier** via seed/bootstrap only |
| Advanced user admin UI | **Not in V1** |
| Session | Cookie SSR (`@supabase/ssr`) |
| MFA | Not required in V1 |
| Inactive users | `profiles.is_active = false` rejected at middleware/server |

---

## 3. Roles

### 3.1 Administrator (`admin`)

| Capability | V1 |
|------------|-----|
| Login / logout | Yes |
| POS checkout | Yes |
| Product add/edit/activate/deactivate | Yes |
| View current stock | Yes |
| Barcodes / printable labels | Yes |
| View all sales & details | Yes |
| Full-sale void (reason required) | Yes |
| Basic dashboard | Yes |
| Manual inventory adjustment UI | **No** (deferred) |
| Inventory movement history UI | **No** |
| Client product import UI | **No** |
| User invite / multi-user admin UI | **No** |
| Settings module UI | **No** |
| Audit log browser UI | **No** |

### 3.2 Cashier (`cashier`)

| Capability | V1 |
|------------|-----|
| Login / logout | Yes |
| POS checkout | Yes |
| Search/select **active** products | Yes |
| Cart quantity changes | Yes |
| Single payment recording | Yes |
| Own sales history/detail | Yes |
| Print transaction summary | Yes |
| Product mutations | **No** |
| Void | **No** |
| Dashboard | **No** |
| Barcode admin | **No** |
| Adjust inventory / import / users / settings / audit | **No** |

---

## 4. Server-Side Permissions (V1)

```ts
type Permission =
  | 'pos.checkout'
  | 'products.write'
  | 'products.read_all'      // admin catalog
  | 'sales.read_own'
  | 'sales.read_all'
  | 'sales.void'
  | 'dashboard.read'
  | 'barcodes.manage';
```

| Permission | admin | cashier |
|------------|-------|---------|
| pos.checkout | ✓ | ✓ |
| products.write | ✓ | |
| products.read_all | ✓ | |
| sales.read_own | ✓ | ✓ |
| sales.read_all | ✓ | |
| sales.void | ✓ | |
| dashboard.read | ✓ | |
| barcodes.manage | ✓ | |

**Not V1 permissions (do not implement handlers):**  
`inventory.adjust`, `users.manage`, `settings.write`, `audit.read` (UI), `import.run` (app route).

Developer import scripts use service role outside the app permission matrix.

---

## 5. Secrets and Environment

| Variable | Client? | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Anon key (RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Never** | Bootstrap, migrations, import scripts |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical URL |

Checkout and normal CRUD use **user-scoped** clients. RPC definer functions must check `auth.uid()` and role; lock `search_path`.

---

## 6. Row Level Security

Enable RLS on all app tables. Deny by default for `anon`.

Helpers: `is_active_user()`, `is_admin()`, `is_cashier()`, `has_role(...)`.

### 6.1 Policy Matrix (V1 intent)

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| profiles | Self; admin all | Trigger/service | Limited self / service | No app delete |
| user_roles | Self; admin all | Service/bootstrap only | Service only | No app |
| business_settings | Authenticated active | Seed/service | Service/seed only | No |
| products | Admin all; cashier active only | Admin | Admin | No |
| product_barcodes | Per product visibility | Admin | Admin | Admin careful |
| inventory_movements | **No client product UI**; optional admin SELECT for support debugging only—default **deny client SELECT** or admin-only without UI | Via RPC only | No | No |
| sales | Admin all; cashier own | Checkout RPC | Void RPC fields | No |
| sale_items | Per parent sale | Checkout RPC | No | No |
| payments | Per parent sale | Checkout RPC (one row) | No | No |
| audit_logs | **No V1 UI**; service/admin SELECT optional without UI | Server/RPC write | No | No |
| idempotency_records | Own/admin optional | Checkout RPC | No | No |
| transaction_counters | No | RPC only | RPC only | No |

**inventory_movements / audit_logs:** Internal mechanisms. Prefer write via SECURITY DEFINER RPCs; do not build client browsers for them in V1.

---

## 7. Route Protection

| Layer | Behavior |
|-------|----------|
| Middleware | Session refresh; guard `(app)` |
| Layout | Role-based nav and redirects |
| Server Action | Assert permission |
| RLS | Data gate |

**Admin routes:** `/products/*`, `/dashboard`, `/barcodes`  
**Shared:** `/pos`, `/sales`, `/sales/[id]`  
**Not built in V1:** `/inventory/*`, `/categories`, `/settings`, `/users`, `/audit`, `/products/import`

---

## 8. Audit Log Requirements (Internal)

| Action | When |
|--------|------|
| `sale.void` | **Always** (reason in metadata/summary) |
| `product.create` / `update` / `activate` / `deactivate` | Recommended for accountability |
| Manual inventory.adjust | N/A in V1 |
| settings.update / user.invite / import.run (app) | N/A as client features |

No full audit management interface in V1.

---

## 9. Input Validation

- Zod on every Server Action  
- Single payment method enum per checkout  
- Max cart lines / qty limits  
- Ignore client totals as authoritative  

---

## 10. Idempotency

Checkout UUID from client; see `INVENTORY_AND_CHECKOUT.md`.

---

## 11. Secure Development Practices

Strict TypeScript; no service role in client bundle; e2e against non-prod; least privilege grants.

---

## 12. Related Documents

- `PROJECT_SCOPE.md`  
- `DATABASE_DESIGN.md`  
- `INVENTORY_AND_CHECKOUT.md`  
- `DEPLOYMENT.md`  
- `DECISIONS.md`  
