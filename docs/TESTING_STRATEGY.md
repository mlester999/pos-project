# Testing Strategy

**Phase:** 0.5 — Aligned to V1 scope lock  
**Unit/integration:** Vitest + React Testing Library  
**E2E:** Playwright  
**Principle:** Test money, stock, single payment, authz, idempotency, and full-sale void—not deferred features.

---

## 1. Goals

1. Lock checkout atomicity, single payment, stock, and permissions.  
2. Validate money/timezone/Zod helpers.  
3. Never require tests for deferred modules (adjust UI, split tender, import dashboard, advanced users/settings/audit UI, categories).  
4. Phase gates: `pnpm test` (and later `pnpm test:e2e`).

---

## 2. Test Pyramid

| Layer | Tool | Focus | Phases |
|-------|------|-------|--------|
| Unit | Vitest | Money, Manila bounds, permissions, Zod, barcodes | 1+ |
| Component | Vitest + RTL | Cart qty, single payment UI, product forms | 2–3 |
| Integration | Vitest + DB/RPC | Checkout, void, initial_stock ledger, RLS | 2–4 |
| E2E | Playwright | Login, sell, void, dashboard, cashier denied admin | 7–8 |

---

## 3. Must-Have Cases (V1)

### Auth & permissions

- Unauthenticated blocked from app routes  
- Cashier denied products write, void, dashboard, barcodes admin  
- Admin allowed those actions  
- Inactive profile rejected  

### Products & stock foundation

- SKU uniqueness  
- Product create with initial stock writes `initial_stock` and qty  
- Deactivated products excluded from cashier search  
- **Do not** test manual adjust UI (does not exist)  

### Checkout

- Server ignores client prices  
- **Exactly one** payment method accepted; multi-payment rejected  
- Cash change server-side; non-cash exact + optional ref  
- Insufficient stock → no sale  
- Idempotent retry → one sale  
- Concurrent last unit → one success  
- Snapshots survive product rename/price change  

### Void

- Admin full void restores stock via `void_in`  
- Reason required  
- Audit log written  
- Cashier cannot void  
- Second void rejected  

### Dashboard

- Manila day bounds  
- Excludes voided  
- Top sellers for completed sales  

### Barcodes

- Uniqueness  
- Resolve by barcode in search  

### Explicitly do not test as V1 product

- Split tender success paths  
- Inventory adjustment screen  
- CSV import dashboard  
- User invite UI  
- Settings UI  
- Audit log viewer  
- Categories CRUD  
- Discounts/taxes  

---

## 4. Environments

| Env | Use |
|-----|-----|
| Local unit | Pure functions |
| Integration | Supabase local or dev project |
| E2E | Staging + seed Admin/Cashier |
| Production | Manual smoke only |

---

## 5. Seed Data

- Admin + Cashier  
- Products with known stock/prices  
- Optional completed sale for void tests  

---

## 6. Commands (from Phase 1)

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:watch
pnpm test:e2e
pnpm build

# Quality gate
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

| Script | Illustrative |
|--------|----------------|
| `lint` | `eslint .` |
| `typecheck` | `tsc --noEmit` |
| `test` | `vitest run` |
| `test:e2e` | `playwright test` |
| `build` | `next build` |
| `dev` | `next dev` |

---

## 7. CI (Phase 1+)

`pnpm install --frozen-lockfile` → lint → typecheck → test → build.  
E2E on staging with secrets.

---

## 8. Manual UAT Checklist (Phase 8)

1. Admin login → create product with stock → barcode label print  
2. Cashier login → cash sale → change correct  
3. Non-cash sale with optional reference  
4. Oversell rejected  
5. Admin void with reason → stock restored  
6. Dashboard today matches completed sales  
7. Cashier cannot open products/dashboard  
8. Double complete → single transaction  
9. Confirm **no** adjust inventory / import / users / settings / audit screens  

---

## 9. Related Documents

- `PHASE_PLAN.md`  
- `INVENTORY_AND_CHECKOUT.md`  
- `SECURITY_MODEL.md`  
- `PROJECT_SCOPE.md`  
