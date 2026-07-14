# J & J LIM Business Center — Basic Web POS

**Client:** J & J LIM Business Center  
**Developer:** AIvanza Solutions  
**System:** Basic Web-Based Point of Sale (single business, single branch)

Development proceeds **one approved phase at a time**.

## Current status: Phase 1 complete (foundation & auth)

| Phase | Status |
|-------|--------|
| **0** Architecture & technical blueprint | Complete |
| **0.5** Scope lock & documentation correction | Complete |
| **1** Foundation, auth, roles, shell | **Complete** |
| **2** Products & inventory foundation | Not started |

Do **not** begin Phase 2 until explicitly approved.

---

## Documentation

| Document | Description |
|----------|-------------|
| [docs/PROJECT_SCOPE.md](docs/PROJECT_SCOPE.md) | V1 features, classification, exclusions |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, routes, folders |
| [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Schema design |
| [docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md) | Roles, RLS, secrets |
| [docs/INVENTORY_AND_CHECKOUT.md](docs/INVENTORY_AND_CHECKOUT.md) | Checkout design (later phases) |
| [docs/PHASE_PLAN.md](docs/PHASE_PLAN.md) | Official phases |
| [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) | Test strategy |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Environments |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Locked decisions |
| [docs/PHASE1_SETUP.md](docs/PHASE1_SETUP.md) | **Phase 1 setup, bootstrap, migrations** |

---

## Requirements

- **Node.js** ≥ 20  
- **pnpm** 11.x (see `packageManager` in `package.json`)

---

## Quick start (Phase 1)

```bash
pnpm install
cp .env.example .env.local
# Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_APP_URL
# For bootstrap scripts also set SUPABASE_SERVICE_ROLE_KEY and BOOTSTRAP_SECRET

# Apply migrations (local Supabase recommended — see docs/PHASE1_SETUP.md)
# supabase start && supabase db reset

# Create first Administrator (CLI only)
pnpm bootstrap:admin -- \
  --email admin@example.com \
  --password 'long-secure-password' \
  --full-name 'Store Administrator' \
  --secret "$BOOTSTRAP_SECRET"

# Create initial Cashier (CLI only)
pnpm bootstrap:cashier -- \
  --email cashier@example.com \
  --password 'long-secure-password' \
  --full-name 'Store Cashier' \
  --secret "$BOOTSTRAP_SECRET"

pnpm dev
```

### Routes (Phase 1)

| Route | Description |
|-------|-------------|
| `/login` | Secure email/password login |
| `/app` | Authenticated shell + role landing |
| `/unauthorized` | Inactive / missing / unsupported role |

There is **no public signup**. Accounts are created only via controlled CLI bootstrap/provision scripts.

---

## Scripts

```bash
pnpm dev            # Development server
pnpm lint           # ESLint
pnpm typecheck      # TypeScript strict
pnpm test           # Vitest unit tests
pnpm test:e2e       # Playwright (install browsers first)
pnpm build          # Production build
pnpm bootstrap:admin
pnpm bootstrap:cashier
```

Quality gate:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

---

## Technology stack

Next.js App Router · TypeScript strict · pnpm · Tailwind CSS · shadcn/ui-style components · Supabase (PostgreSQL, Auth, RLS) · `@supabase/ssr` · Zod · React Hook Form · Vitest · React Testing Library · Playwright · Vercel-ready

---

## Phase 1 what is included

- Application scaffold and tooling  
- Real Supabase email/password authentication  
- Logout and session handling  
- Administrator and Cashier roles (server + RLS)  
- Active/deactivated account enforcement  
- Protected `/app` routes  
- Authenticated shell (name, email, role badge, logout)  
- First-admin bootstrap CLI  
- Initial cashier provision CLI  
- SQL migration for auth foundation  

## Phase 1 what is **not** included

Products, inventory, checkout, payments, sales, dashboard, barcodes, import UI, settings UI, advanced user admin, audit UI, fake feature cards, or placeholder navigation to later modules.

---

## Environment variables

See `.env.example` and [docs/PHASE1_SETUP.md](docs/PHASE1_SETUP.md).

**Never** put `SUPABASE_SERVICE_ROLE_KEY` or `BOOTSTRAP_SECRET` in `NEXT_PUBLIC_*` variables.

---

## Remote Supabase safety

Hosted migrations and remote user creation require **explicit owner approval** and valid environment variables.  
Document the operation, migration files, expected changes, reversibility, and approval before running against a hosted project.  
See [docs/PHASE1_SETUP.md](docs/PHASE1_SETUP.md).

---

## Official phase roadmap

| Phase | Focus |
|-------|--------|
| 0 | Architecture & docs |
| 0.5 | Scope lock |
| 1 | Foundation, auth, roles, shell ← **done** |
| 2 | Products & basic inventory foundation |
| 3 | POS checkout & single payment |
| 4 | Sales history & minimal full-sale void |
| 5 | Basic dashboard |
| 6 | Barcodes & labels |
| 7 | QA, polish, developer import process |
| 8 | Production, acceptance, training, turnover |
