# J & J LIM Business Center — Basic Web POS

**Client:** J & J LIM Business Center  
**Developer:** AIvanza Solutions  
**System:** Basic Web-Based Point of Sale (single business, single branch)

Development proceeds **one approved phase at a time**.

## Current status: Phase 0.5 complete (scope lock)

| Phase | Status |
|-------|--------|
| **0** Architecture & technical blueprint | Complete |
| **0.5** Scope lock & documentation correction | **Complete** |
| **1** Foundation, auth, roles, shell | Not started |

Do **not** begin Phase 1 until explicitly approved.

---

## Documentation

| Document | Description |
|----------|-------------|
| [docs/PROJECT_SCOPE.md](docs/PROJECT_SCOPE.md) | V1 features, classification, exclusions |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, routes, folders |
| [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Schema (single payment, internal ledger) |
| [docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md) | Roles, RLS, secrets |
| [docs/INVENTORY_AND_CHECKOUT.md](docs/INVENTORY_AND_CHECKOUT.md) | Checkout, ledger, void |
| [docs/PHASE_PLAN.md](docs/PHASE_PLAN.md) | Official phases 0–8 + 0.5 |
| [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) | Test strategy |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Environments, bootstrap, import script |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Locked decisions & open questions |

---

## V1 at a glance

**Included:** Admin/Cashier login, RBAC, POS, product CRUD (SKU, price, initial stock, activate/deactivate), single payment method per sale (Cash/GCash/Maya/Bank Transfer/Other), cash change, optional non-cash reference, stock deduction, stock monitoring, sales history/detail, admin full-sale void, basic dashboard, barcodes/labels, developer-assisted import, deploy/train/turnover.

**Internal only:** Inventory movement ledger, idempotency, txn numbers, audit log writes, seed config.

**Deferred paid upgrades:** Manual inventory adjustment UI, split tender, categories module, client import dashboard, advanced user/settings/audit UIs, and related.

**Excluded:** Taxes, discounts, multi-branch, online ordering, BIR receipts, hardware SDKs, loyalty, suppliers, POs, expenses, payroll, attendance, accounting sync, native apps, offline mode.

Full classification: [docs/PROJECT_SCOPE.md](docs/PROJECT_SCOPE.md).

---

## Technology stack (target)

Next.js App Router · TypeScript strict · pnpm · Tailwind · shadcn/ui · Supabase (PostgreSQL, Auth, RLS) · Zod · React Hook Form · Vitest · React Testing Library · Playwright · Vercel

---

## Repository status

| Item | Status |
|------|--------|
| Application source | Not scaffolded (Phase 1) |
| SQL migrations | Not created yet |
| Phase 0 / 0.5 documentation | Present |
| Prior legacy code | None (greenfield) |

---

## Commands (from Phase 1 onward)

```bash
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build

# Quality gate each implementation phase
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

**Phase 0.5 note:** There is still no application package. Lint/typecheck/test/build are **documented targets**, not yet executable.

---

## Architecture snapshot

- Server-authoritative pricing and totals  
- **One payment method** per completed sale  
- Atomic checkout + inventory ledger (`initial_stock`, `sale_out`, `void_in`)  
- Idempotent checkout; server transaction numbers  
- Sale-item snapshots; admin full-sale void with stock restore  
- UTC storage; Asia/Manila reporting  
- Service role never exposed to the browser  

---

## Roles (V1)

| Role | Capabilities |
|------|----------------|
| **Administrator** | Products, stock visibility, POS, all sales, full-sale void, dashboard, barcodes |
| **Cashier** | POS, own sales, print summary |

No advanced user admin, settings, audit browser, inventory adjust, or import dashboard in V1.

---

## Official phase roadmap

| Phase | Focus |
|-------|--------|
| 0 | Architecture & docs |
| 0.5 | Scope lock ← **done** |
| 1 | Foundation, auth, roles, shell |
| 2 | Products & basic inventory foundation |
| 3 | POS checkout & single payment |
| 4 | Sales history & minimal full-sale void |
| 5 | Basic dashboard |
| 6 | Barcodes & labels |
| 7 | QA, polish, deploy prep, developer import process |
| 8 | Production, acceptance, training, turnover |

Details: [docs/PHASE_PLAN.md](docs/PHASE_PLAN.md).

---

## Next step

After Phase 0.5 acceptance, begin **Phase 1 only** (scaffold + auth + roles + protected shell)—not the full POS.
