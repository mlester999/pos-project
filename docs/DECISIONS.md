# Decisions Log — Defaults and Open Questions

**Phase:** 0.5 — Scope lock  
**Purpose:** Locked V1 business/technical decisions and remaining open questions.  
**Authority:** `PROJECT_SCOPE.md` wins for in/out; this file wins for defaults; schema/checkout docs win for mechanics.

---

## 1. Decision Record Format

| Field | Meaning |
|-------|---------|
| Status | `Locked` (V1) · `Default` · `Open` · `Deferred` |
| Decision | What we will do |
| Rationale | Why |

---

## 2. Locked V1 Decisions (Phase 0.5)

### D-001 — Single role per user

| | |
|--|--|
| **Status** | Locked |
| **Decision** | A user is either `admin` or `cashier` (`UNIQUE(user_id)` on `user_roles`). |
| **Rationale** | Two-role V1 product. |

### D-002 — Cashier sales visibility

| | |
|--|--|
| **Status** | Locked (default) |
| **Decision** | Cashiers see only sales they created. Admins see all. |
| **Rationale** | Least privilege. |

### D-003 — Full-sale void only (admin)

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Administrator only; full sale void; reason required; restore inventory; internal audit entry. No partial/item void, no refunds module. |
| **Rationale** | Official V1 scope. |

### D-004 — Money storage

| | |
|--|--|
| **Status** | Locked |
| **Decision** | PostgreSQL `numeric(12,2)`; TS may use integer centavos intermediately. |
| **Rationale** | Exact PHP money. |

### D-005 — No tax / discounts / promotions

| | |
|--|--|
| **Status** | Locked |
| **Decision** | `total = subtotal`. No tax, discount, or promotion features. |
| **Rationale** | Explicit exclusions. |

### D-006 — Single payment method per sale

| | |
|--|--|
| **Status** | Locked |
| **Decision** | **Exactly one** payment method and **exactly one** `payments` row per completed sale. No split-tender. |
| **Rationale** | Official V1 scope correction. |

### D-007 — Cash change and non-cash rules

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Cash: record cash received; `change_amount = cash_received - total` (require cash_received ≥ total). Non-cash: payment amount equals total exactly; no change; optional `reference_note`. |
| **Rationale** | Single tender; clear cash UX. |

### D-008 — Payment reference

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Optional reference for non-cash methods. Not required unless client later mandates. |
| **Rationale** | Official V1 optional reference. |

### D-009 — Transaction number format

| | |
|--|--|
| **Status** | Locked |
| **Decision** | `{prefix}-{ManilaYYYYMMDD}-{seq}` via DB counter. Prefix from seed/config (default `TXN`). |
| **Rationale** | Server-generated, race-safe. |

### D-010 — Idempotency

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Client UUID per checkout attempt; unique constraint + response cache. |
| **Rationale** | Duplicate submit protection. |

### D-011 — Checkout via DB transaction/RPC

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Atomic `complete_checkout` / `void_sale` in PostgreSQL with auth checks. |
| **Rationale** | Atomic sale + stock. |

### D-012 — No public registration; bootstrap accounts

| | |
|--|--|
| **Status** | Locked |
| **Decision** | No public signup. V1: initial Admin + initial Cashier via developer seed/script. No advanced user-management UI. |
| **Rationale** | Scope lock. |

### D-013 — Product deactivate, not delete

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Soft-deactivate; hard delete restricted if referenced by sales. |
| **Rationale** | Historical integrity. |

### D-014 — Cost price

| | |
|--|--|
| **Status** | Locked (out of V1 product) |
| **Decision** | Do **not** implement cost price field or UI in V1. |
| **Rationale** | Not in official V1 product list; avoid unused surfaces. |

### D-015 — Manual inventory adjustment

| | |
|--|--|
| **Status** | Deferred paid upgrade |
| **Decision** | No client inventory adjustment module in V1. Ledger remains for `initial_stock`, `sale_out`, `void_in` only in V1 paths. |
| **Rationale** | Scope lock. |

### D-016 — Barcodes

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Unique barcode text; generate + browser-print labels; keyboard input into search allowed without hardware SDK. |
| **Rationale** | Official V1 features 17–18. |

### D-017 — Receipts

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Browser-printable transaction summary only. Not BIR-accredited. No printer SDK. |
| **Rationale** | Exclusions. |

### D-018 — Import

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Developer-assisted one-time/script/seed import only. No client CSV import dashboard. |
| **Rationale** | Scope lock. |

### D-019 — Settings and business config

| | |
|--|--|
| **Status** | Locked |
| **Decision** | No advanced settings module. Business name, logo, prefix via seed or controlled deploy config. |
| **Rationale** | Scope lock. |

### D-020 — Audit logs

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Internal writes (especially void + critical admin product actions). **No** full client-facing audit management UI in V1. |
| **Rationale** | Scope lock. |

### D-021 — Categories

| | |
|--|--|
| **Status** | Deferred |
| **Decision** | No product categories module in V1 UI/API/tests/plan. |
| **Rationale** | Not in official V1 list. |

### D-022 — Timezone library

| | |
|--|--|
| **Status** | Default |
| **Decision** | `date-fns` + `date-fns-tz`. |
| **Rationale** | Practical default. |

### D-023 — Folder layout

| | |
|--|--|
| **Status** | Default |
| **Decision** | Next.js `src/` directory. |
| **Rationale** | Clarity. |

### D-024 — Auth methods

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Email/password only. |
| **Rationale** | Simple staff login. |

### D-025 — Currency / offline

| | |
|--|--|
| **Status** | Locked |
| **Decision** | PHP only; online required. |
| **Rationale** | Single PH store. |

### D-026 — Supabase region

| | |
|--|--|
| **Status** | Default |
| **Decision** | Recommend `ap-southeast-1`. |
| **Rationale** | Latency. |

### D-027 — Reorder level / low-stock module

| | |
|--|--|
| **Status** | Deferred |
| **Decision** | Not a V1 feature. Stock quantity display only. |
| **Rationale** | Avoid extra product surfaces. |

### D-028 — Language

| | |
|--|--|
| **Status** | Default |
| **Decision** | English UI v1; PH currency formatting. |
| **Rationale** | Delivery speed. |

### D-029 — Payments table cardinality (V1)

| | |
|--|--|
| **Status** | Locked |
| **Decision** | Enforce one payment per sale in V1 application logic and DB constraint (unique on `payments.sale_id` or equivalent). Schema may evolve later for split tender as a paid upgrade without shipping split logic in V1. |
| **Rationale** | Prevent split-tender by construction in V1. |

### D-030 — Stock changes after product create (V1)

| | |
|--|--|
| **Status** | Locked |
| **Decision** | After initial stock at create, stock changes only via completed sales (`sale_out`) and voids (`void_in`). Editing product does not arbitrarily rewrite stock in V1 (no adjust UI). If product edit must correct a mistaken initial stock before any sales, prefer controlled admin correction only if essential—**default: initial stock set at create; further stock correction deferred to paid adjustment upgrade.** |
| **Rationale** | Aligns with no adjustment module. |

---

## 3. Open Questions (Non-Blocking)

| ID | Question | Default if unanswered | Impact |
|----|----------|----------------------|--------|
| O-001 | Exact legal business name, address, phone for summaries? | “J & J LIM Business Center”; blanks OK | Seed |
| O-002 | Transaction number prefix? | `TXN` | Numbers |
| O-003 | Logo file for printable summary/labels? | Text name only | Print CSS |
| O-004 | Mandatory non-cash reference? | Optional | Validation |
| O-005 | Max cart lines / qty per line? | 100 lines; qty max 9999 | Validation |
| O-006 | Custom production domain? | Vercel subdomain until provided | Deploy |
| O-007 | Who holds production Admin credentials? | Client owner + AIvanza deploy lead | Ops |
| O-008 | Training format? | Written guide + checklist | Phase 8 |
| O-009 | Existing SKU/barcode scheme? | Generate if blank | Phase 6–7 |
| O-010 | Business day definition? | Asia/Manila calendar midnight–midnight | Dashboard |
| O-011 | Cashier may view all sales later? | Own only in V1 | RLS |

---

## 4. Explicit Non-Decisions / Non-Scope

Do not implement without a new approved scope or paid upgrade:

- Manual inventory adjustment UI  
- Split tender  
- Categories, discounts, taxes, promotions  
- Customer/supplier/PO/expense/loyalty/payroll/attendance  
- Accounting, multi-branch, online ordering, third-party sync  
- BIR receipts, hardware SDKs, native apps  
- Advanced user admin, settings module, audit UI, client import dashboard  

---

## 5. Contradiction Resolution

1. `PROJECT_SCOPE.md` — in/out features  
2. `DECISIONS.md` — locked defaults  
3. `DATABASE_DESIGN.md` + `INVENTORY_AND_CHECKOUT.md` — data/transaction mechanics  
4. Update all affected docs in the same change set  

---

## 6. Change Log

| Date | Change |
|------|--------|
| 2026-07-14 | Phase 0 initial decisions |
| 2026-07-14 | **Phase 0.5:** lock single payment; defer inventory adjust UI; developer-only import; no advanced users/settings/audit UI; no categories/cost in V1; revise void/import/settings decisions |
