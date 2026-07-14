# Phase Plan and Acceptance Criteria

**Project:** J & J LIM Business Center — Basic Web POS  
**Developer:** AIvanza Solutions  
**Rule:** Complete **one approved phase at a time**. Do not start the next phase until the current phase is accepted.  
**Scope authority:** `docs/PROJECT_SCOPE.md` (Phase 0.5 lock)

---

## Official Phase Overview

| Phase | Name | Primary outcome |
|-------|------|-----------------|
| **0** | Architecture and technical blueprint | Design docs (completed) |
| **0.5** | Scope lock and documentation correction | V1 scope locked; creep removed |
| **1** | Project foundation, auth, roles, shell | Next.js + Supabase Auth + Admin/Cashier + protected routes + app shell |
| **2** | Product management and basic inventory foundation | Products + initial stock + stock monitoring + internal ledger on create |
| **3** | POS checkout and payment recording | Atomic single-payment checkout + stock deduction |
| **4** | Sales history, details, minimal full-sale void | History + admin void with inventory restore |
| **5** | Basic dashboard and reports | Daily sales, counts, top sellers, quick summary |
| **6** | Barcode generation and printable labels | Codes + browser labels |
| **7** | QA, UI polish, deployment prep, initial import process | Hardening + developer-assisted import (not client UI) |
| **8** | Production deployment, acceptance, training, turnover | Go-live handoff |

**Do not** schedule V1 work for: inventory adjustment UI, split tender, CSV import dashboard, advanced users/settings/audit UIs, categories module, discounts/taxes, etc.

---

## Phase 0 — Architecture and Technical Blueprint

**Status:** Complete (superseded in detail by 0.5 where corrected).

### Deliverables

Documentation set under `docs/` + `README.md`.

### Acceptance

- Design covered architecture, schema, security, checkout, testing, deployment.

---

## Phase 0.5 — Scope Lock and Documentation Correction

**Status:** Complete.

### Goals

- Align all docs to official V1 scope.
- Remove split-tender, adjustment UI, client import dashboard, advanced user/settings/audit modules from V1 plans.
- Keep internal ledger, single payment, minimal void, atomic checkout.
- Publish feature classification and revised phase plan.

### Acceptance criteria

- [x] Official V1 feature list documented
- [x] Split-tender removed from V1
- [x] Inventory adjustment module deferred (ledger retained internally)
- [x] Developer-assisted import only (no client import UI)
- [x] Minimal admin full-sale void only
- [x] No advanced user/settings/audit UI in V1
- [x] Official phases 0–8 (+0.5) documented with V1-only acceptance criteria
- [x] No deferred features in V1 UI/API/tests/acceptance/implementation plans
- [x] Documentation contradictions from Phase 0 corrected

### Out of scope

- Application code
- Phase 1 implementation

---

## Phase 1 — Project Foundation, Auth, Roles, Shell

**Status:** Complete (implementation). Requires owner-approved hosted Supabase apply for remote environments.

### Goals

- Scaffold Next.js (App Router), TypeScript strict, pnpm, Tailwind, shadcn/ui
- Vitest + RTL + Playwright scaffolding
- Supabase wiring, migrations for `profiles`, `user_roles`, RLS helpers, seed bootstrap
- Secure login/logout; Admin and Cashier roles; protected routes; application shell
- Initial Admin + Cashier via controlled CLI bootstrap (no user-management UI)
- No fake POS or product APIs / placeholder module navigation

### Acceptance criteria

- [x] `pnpm install`, `lint`, `typecheck`, `test`, `build` succeed
- [x] `.env.example` complete; service role not public
- [x] Real Supabase Auth login/logout integrated (hosted project apply still owner-gated)
- [x] Cashier denied admin-only permissions server-side
- [x] App shell shows name, email, role; no future-module placeholder nav
- [x] Public signup unavailable in app + Supabase config guidance
- [x] Bootstrap Admin + Cashier CLI documented (`docs/PHASE1_SETUP.md`)
- [x] No inventory adjustment, import, users, settings, or audit screens

### Exit

Authenticated shell ready for product features (Phase 2).

---

## Phase 2 — Product Management and Basic Inventory Foundation

### Goals

- Product add/edit/activate/deactivate
- SKU uniqueness, price, initial stock
- Current stock displayed; availability for selling (active + stock)
- On create (and controlled update of stock only via initial stock path): write `inventory_movements` with `initial_stock`
- **No** manual adjustment UI; **no** movement history product module for operators
- **No** categories module in V1

### Acceptance criteria

- [ ] Admin can add/edit products: name, SKU, price, initial stock, active flag
- [ ] SKU unique (DB + UI error)
- [ ] Deactivated products excluded from cashier POS search
- [ ] Cashier cannot mutate products
- [ ] Creating product with initial stock N creates ledger `initial_stock` + sets `quantity_on_hand = N` atomically
- [ ] Admin can see current stock on product list/detail
- [ ] No “Adjust stock” or “Movement history” client features
- [ ] Zod + RHF product forms; tests for SKU conflict and initial stock ledger
- [ ] `pnpm lint`, `typecheck`, `test`, `build` pass

### Exit

Catalog and stock baseline ready for checkout.

---

## Phase 3 — POS Checkout and Payment Recording

### Goals

- POS UI: search, select, qty, **single** payment method, cash received/change, optional non-cash reference
- Server-authoritative totals
- Atomic sale + `sale_out` deductions
- Idempotency; transaction numbers
- Exactly **one** payment row per sale

### Acceptance criteria

- [ ] Server recalculates all prices/totals from DB
- [ ] Exactly one payment method per completed transaction (reject multiple)
- [ ] Cash: cash received + change server-side; non-cash: amount equals total; optional reference
- [ ] Insufficient stock → no sale, no payment, no movement
- [ ] Concurrent last-unit: one success
- [ ] Idempotent retry does not double-sell
- [ ] Methods: cash, gcash, maya, bank_transfer, other
- [ ] Cashier and admin can checkout
- [ ] Integration tests for atomicity, single payment, idempotency
- [ ] No split-tender UI or API
- [ ] `pnpm lint`, `typecheck`, `test`, `build` pass

### Exit

Core selling path production-grade.

---

## Phase 4 — Sales History, Transaction Details, Minimal Full-Sale Void

### Goals

- Sales list and detail (Manila timestamps)
- Browser-printable transaction summary
- Admin full-sale void only: reason required, restore stock via `void_in`, internal audit entry
- Cashier: own sales only; cannot void
- No partial void, no refunds module, no item-level void

### Acceptance criteria

- [ ] Completed vs voided clearly shown
- [ ] Admin void restores stock; sale retained (not hard-deleted)
- [ ] Void requires reason; writes internal audit log
- [ ] Cashier cannot void; sees only own sales (default)
- [ ] Tests for void reversal and permission denial
- [ ] `pnpm lint`, `typecheck`, `test`, `build` pass

### Exit

History and controlled full void complete.

---

## Phase 5 — Basic Dashboard and Reports

### Goals

- Daily sales total (completed only)
- Transaction count
- Top-selling products
- Quick sales summary
- Asia/Manila business day bounds
- Admin only

### Acceptance criteria

- [ ] Dashboard filters by Manila calendar day
- [ ] Voided sales excluded from totals
- [ ] Top sellers by qty and/or revenue for the day
- [ ] Cashier cannot access dashboard
- [ ] Tests for date window and void exclusion
- [ ] `pnpm lint`, `typecheck`, `test`, `build` pass

### Exit

Basic operational reporting available.

---

## Phase 6 — Barcode Generation and Printable Labels

### Goals

- Generate/assign unique barcodes for products
- Browser-printable labels
- POS search by barcode value
- No hardware scanner SDK

### Acceptance criteria

- [ ] Barcodes unique globally
- [ ] Admin can generate and print labels via browser
- [ ] POS can resolve product by barcode string
- [ ] Tests for uniqueness
- [ ] `pnpm lint`, `typecheck`, `test`, `build` pass

### Exit

Labeling supported without hardware integration.

---

## Phase 7 — QA, UI Polish, Deployment Prep, Initial Import Process

### Goals

- UI polish on V1 screens only
- Expand automated tests; Playwright critical paths
- Deployment preparation (staging env, checklists)
- **Developer-assisted** initial product import: controlled script, seed, or one-time process  
  - **Not** a reusable client CSV import dashboard

### Acceptance criteria

- [ ] Critical paths covered by tests (login, product, sell, void, dashboard, permissions)
- [ ] Documented developer import process (script/seed) with sample format
- [ ] Import process writes products + `initial_stock` movements correctly
- [ ] No client-facing import dashboard shipped
- [ ] Staging deploy dry-run documented
- [ ] `pnpm lint`, `typecheck`, `test`, `build` pass; e2e documented

### Exit

Release candidate quality; catalog bootstrap process ready for developer use.

---

## Phase 8 — Production Deployment, Acceptance, Training, Turnover

### Goals

- Production Supabase + Vercel
- Client acceptance testing against V1 checklist
- Training for Admin and Cashier
- Turnover documentation

### Acceptance criteria

- [ ] Production deployed with secrets correctly scoped
- [ ] Initial Admin + Cashier accounts handed over securely
- [ ] Acceptance checklist: all V1 included features verified
- [ ] Exclusions and deferred upgrades confirmed not present in UI
- [ ] Training materials: sell flow; product manage; void; dashboard; barcodes
- [ ] `pnpm lint`, `typecheck`, `test`, `build` pass
- [ ] Project turnover complete

### Exit

Production live; client trained; V1 closed.

---

## Cross-Phase Rules

1. **No silent scope creep** — deferred/excluded stay out of V1 UI, API, tests, and AC.  
2. **No fake completion** — do not claim commands passed unless executed.  
3. **Migrations version-controlled.**  
4. **Each implementation phase** ends with lint + typecheck + test + build green.  
5. **Phase approval** required before starting the next phase.  
6. **Database may** reserve for future evolution only if it does not create V1 product surfaces.

---

## V1 Features → Phases

| V1 # | Feature | Phase |
|------|---------|-------|
| 1–2 | Login, RBAC, shell | 1 |
| 10, 12–13 | Products, stock monitor, availability | 2 |
| 3–9, 11 | POS, single payment, stock deduction | 3 |
| 14–15 + void | Sales history, details, admin full void | 4 |
| 16 | Basic dashboard | 5 |
| 17–18 | Barcodes & labels | 6 |
| 19 | Developer-assisted import process | 7 |
| 20 | Deploy, test, train, turnover | 7–8 |

---

## Related Documents

- `PROJECT_SCOPE.md` — classification and lock  
- `TESTING_STRATEGY.md`  
- `DEPLOYMENT.md`  
- `DECISIONS.md`  
