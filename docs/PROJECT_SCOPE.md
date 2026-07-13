# Project Scope — J & J LIM Business Center POS

**Client:** J & J LIM Business Center  
**Developer:** AIvanza Solutions  
**System:** Basic Web-Based Point of Sale System  
**Release model:** One business, one branch  
**Document status:** Phase 0.5 — **V1 scope lock**

---

## 1. Purpose

Deliver a production-ready, web-based Point of Sale (POS) for a single location: secure Admin/Cashier login, product management with stock, checkout with **one** payment method per sale, sales history, minimal full-sale voiding, a basic daily dashboard, barcode labels, and deployment/training/turnover.

---

## 2. Feature Classification

Every discussed capability is classified as one of:

- **Included in V1** — ship in the product UI/API for this release  
- **Internal implementation detail** — required for correctness/security; not a client feature surface  
- **Deferred paid upgrade** — deliberately out of V1; may be sold later  
- **Explicitly excluded** — not planned for this product line without a new contract  

### 2.1 Included in V1

| # | Feature | Notes |
|---|---------|--------|
| 1 | Secure Administrator and Cashier login | Supabase Auth; login + logout |
| 2 | Role-based access | `admin` and `cashier` only; server + RLS |
| 3 | POS checkout | Cart-based selling |
| 4 | Product search and selection | Name, SKU, barcode |
| 5 | Quantity modification | Cart line qty before complete |
| 6 | Server-authoritative subtotal/total | Browser estimates only; server recalculates |
| 7 | **Exactly one** payment method per sale | Cash, GCash, Maya, Bank Transfer, or Other |
| 8 | Cash received and change (cash only) | Server-computed change |
| 9 | Optional payment reference (non-cash) | Free-text ref for GCash/Maya/Bank/Other |
| 10 | Product management | Add, edit, activate, deactivate, SKU, price, initial stock |
| 11 | Automatic stock deduction on completed sale | Atomic with sale |
| 12 | Current stock monitoring | Stock visible on product screens / POS availability |
| 13 | Product availability tracking | Active + stock for sellability |
| 14 | Sales history | List completed/voided sales |
| 15 | Transaction details | Lines, single payment, totals, void status |
| 16 | Basic dashboard | Daily sales, transaction count, top-selling products, quick summary |
| 17 | Barcode generation | System or assigned codes |
| 18 | Printable barcode labels | Browser print only |
| 19 | Developer-assisted initial product import | Controlled script/seed/one-time process — **not** a client import UI |
| 20 | Deployment, testing, training, turnover | Ops + UAT + handoff |

### 2.2 Internal implementation details (not client product modules)

| Item | Why internal |
|------|----------------|
| Inventory movement ledger (`inventory_movements`) | Stock integrity; append-only |
| Movement types used in V1: `initial_stock`, `sale_out`, `void_in` | Only paths that create stock changes in V1 |
| Idempotency records | Prevent duplicate checkout |
| Transaction number generation (server) | Secure sequential/readable IDs |
| Sale-item historical snapshots | Protect history when products change |
| Atomic checkout / void RPCs | Correctness under concurrency |
| `audit_logs` table writes | Accountability (e.g. void reason); **no** full client audit UI |
| `business_settings` / config seed | Business name, logo path, prefix via seed/deploy config |
| Bootstrap Admin + Cashier accounts | Seed/script at setup; not advanced user admin |
| RLS policies and permission helpers | Security |
| Browser-printable transaction summary | Allowed document; not BIR/hardware receipt |

### 2.3 Deferred paid upgrades

| Feature | Notes |
|---------|--------|
| Manual inventory adjustment module | Client “adjust stock” screen + general adjustment history UI |
| Movement types `adjustment_in` / `adjustment_out` in product flows | Reserved for upgrade; not V1 API/UI |
| Split-tender / multiple payments per sale | Explicitly not V1 |
| Product categories module | Optional org feature later |
| Client-facing CSV/product import dashboard | Reusable import UI |
| Advanced user management | Invite flows, multi-user admin console, extra roles |
| Advanced settings module | Full settings UI for all business fields |
| Client-facing audit-log management UI | Full log browser for operators |
| Cost/margin reporting, reorder automation | Beyond current stock display |
| Same-day cashier void, partial void, refunds module | Beyond minimal admin full-sale void |

### 2.4 Explicitly excluded

| Exclusion | Notes |
|-----------|--------|
| Discounts / promotions | — |
| Taxes (line or total) | — |
| Customer management | — |
| Supplier management | — |
| Purchase orders | — |
| Expense tracking | — |
| Loyalty | — |
| Payroll | — |
| Attendance | — |
| Accounting integration | — |
| Multi-branch support | Single business, one branch |
| Online ordering | — |
| Pancake / Botcake / third-party inventory sync | — |
| BIR-accredited receipt issuance | — |
| Hardware-specific scanner/printer SDKs | Keyboard-wedge into search may work as plain input only |
| Native mobile applications | Responsive web only |
| Offline mode | Online required |

**Allowed (not hardware integration):** browser-printable transaction summaries and barcode labels.

---

## 3. Roles (V1)

| Role | Intent |
|------|--------|
| **Administrator** | Products (add/edit/activate/deactivate), stock visibility, POS, all sales, full-sale void with reason, dashboard, barcodes/labels |
| **Cashier** | POS checkout, search active products, own sales history/detail, print summary; no product master edits, no void, no dashboard (store-wide) |

**Not in V1 UI:** user invite console, settings console, audit console, inventory adjustment console, import dashboard.

Accounts: **initial Administrator** and **initial Cashier** via developer/bootstrap process. Account activation/deactivation only if essential for security (e.g. `is_active` flag enforced at login); no advanced user administration UI.

---

## 4. Non-Functional Requirements

| Area | Requirement |
|------|-------------|
| Timestamps | Stored in **UTC** |
| Reports | Displayed in **Asia/Manila** |
| Money | PostgreSQL `numeric(12,2)`; server recalculates totals |
| Payments | **Exactly one** `payments` row per completed sale in V1 |
| Auth | Supabase Authentication |
| Authorization | Server-side + RLS; UI hide ≠ authz |
| Secrets | Service-role key never in the browser |
| Integrity | Sale + stock atomic; no negative stock; idempotent checkout |
| History | Sale-item snapshots; no hard-delete of completed sales |
| Products | Deactivate instead of delete when referenced |
| Audit | Internal writes for critical actions (especially voids); no full audit UI |
| Quality | No fake APIs, placeholder buttons, or mocked auth in production paths |
| Scope discipline | Deferred upgrades must not appear in V1 UI, API, tests, acceptance criteria, or phase plans |

---

## 5. Technology Stack (Mandatory)

| Layer | Choice |
|-------|--------|
| Framework | Next.js (App Router) |
| Language | TypeScript (strict) |
| Package manager | pnpm |
| Styling | Tailwind CSS + shadcn/ui |
| Database / Auth | Supabase PostgreSQL, Auth, RLS |
| Validation / Forms | Zod + React Hook Form |
| Unit tests | Vitest + React Testing Library |
| E2E | Playwright |
| Hosting | Vercel |

---

## 6. Single-Tenant / Single-Branch

- One business: J & J LIM Business Center  
- No branches table or multi-location inventory  
- Config/seed for business name (and optional logo/receipt footer) — not a full settings product  

---

## 7. Success Definition (V1)

1. Cashier completes single-payment sales with correct server totals and stock deduction.  
2. Admin manages products (including initial stock), voids full sales when needed, and uses the basic dashboard.  
3. Money, stock, and history stay consistent under concurrency and retries.  
4. Security does not rely on client-only checks.  
5. Deployment and training are documented; developer-assisted import seeds the catalog when needed.  
6. Scope matches this document; deferred and excluded items are not shipped as V1 features.

---

## 8. Related Documents

| Document | Purpose |
|----------|---------|
| `ARCHITECTURE.md` | Architecture, routes, folders |
| `DATABASE_DESIGN.md` | Schema (V1 + safe evolution notes) |
| `SECURITY_MODEL.md` | Roles, RLS, secrets |
| `INVENTORY_AND_CHECKOUT.md` | Checkout, ledger, void, payments |
| `PHASE_PLAN.md` | Official phases 0–8 + 0.5 |
| `TESTING_STRATEGY.md` | Test strategy aligned to V1 |
| `DEPLOYMENT.md` | Environments and bootstrap |
| `DECISIONS.md` | Locked defaults and open questions |
| `README.md` | Entry point |
