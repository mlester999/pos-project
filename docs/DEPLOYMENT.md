# Deployment and Environment Architecture

**Phase:** 1 — Foundation implemented; hosted apply still owner-gated  
**App host:** Vercel  
**Backend:** Supabase (Auth + PostgreSQL + RLS)  
**Client:** J & J LIM Business Center (single business)

**Operational setup for Phase 1:** see `docs/PHASE1_SETUP.md` (env vars, migrations, bootstrap CLI).

---

## 1. Environment Topology

```
Local (pnpm dev)  →  Supabase local or dev project
Staging (Vercel)  →  Supabase staging
Production        →  Supabase production
```

Do not share production service-role keys broadly. Separate projects for staging/production recommended.

---

## 2. Environment Variables

### Required

| Name | Public? | Purpose |
|------|---------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Anon key (RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **No** | Bootstrap, migrations tooling, developer import scripts |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical app URL |

### Optional (E2E / ops)

| Name | Public? | Purpose |
|------|---------|---------|
| `PLAYWRIGHT_BASE_URL` | No | E2E base |
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | No | Staging only |
| `E2E_CASHIER_EMAIL` / `E2E_CASHIER_PASSWORD` | No | Staging only |

### Rules

1. Never prefix service role with `NEXT_PUBLIC_`.  
2. Never commit secrets.  
3. Provide `.env.example` with placeholders.  
4. Vercel: separate Production / Preview env.  

### `.env.example` (target)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

---

## 3. Local Development

### Prerequisites

- Node.js LTS (document exact version in Phase 1; recommend 20+)  
- pnpm  
- Supabase CLI  
- Git  

### Steps (target)

```bash
pnpm install
cp .env.example .env.local
# configure keys

supabase start          # or use hosted dev project
supabase db reset       # migrations + seed

pnpm dev
```

### Bootstrap accounts (V1 — no user admin UI)

Create **initial Administrator** and **initial Cashier** via:

1. `supabase/seed.sql` and/or  
2. One-time script `scripts/bootstrap-users.ts` using service role  

Document passwords handoff securely. Public signup remains disabled.

### Business configuration (V1 — no settings UI)

Seed `business_settings` (business name, optional logo URL, transaction prefix, receipt footer). Change via re-seed or controlled SQL/script, not a client settings module.

### Developer-assisted product import (Phase 7)

```bash
# illustrative — implemented in Phase 7
pnpm tsx scripts/import-products.ts --file ./data/products.csv
```

- Not exposed as an app route  
- Creates products + `initial_stock` movements  
- Used at setup/turnover, not daily cashier workflow  

### Quality commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

---

## 4. Production Deployment

### Supabase

1. Create project (prefer `ap-southeast-1`)  
2. Apply migrations (`supabase db push` or CI)  
3. Verify RLS  
4. Disable public signup  
5. Set Auth site URL / redirects to production domain  
6. Bootstrap Admin + Cashier  
7. Seed business_settings  
8. Optional: run developer product import  

### Vercel

1. Import repo; Next.js; `pnpm install` / `pnpm build`  
2. Set production env vars  
3. Deploy; attach custom domain when provided  
4. Confirm auth redirects  

### Migrations

Applied via CLI/CI — not at Next.js boot.

---

## 5. Staging

Separate Supabase project recommended. Seed test Admin/Cashier. E2E targets staging only.

---

## 6. Backup and Continuity

Supabase plan backups/PITR as available. Bad sales corrected via **void**, not undeploy. App rollback via previous Vercel deployment.

---

## 7. Observability (Minimal)

Vercel logs, Supabase logs, internal `audit_logs` for voids (no client audit UI). Optional `/api/health`.

---

## 8. Go-Live Checklist

- [ ] Service role only on server  
- [ ] Public signup disabled  
- [ ] RLS verified for Admin and Cashier  
- [ ] HTTPS only  
- [ ] Initial accounts handed over  
- [ ] Business name seeded  
- [ ] No deferred feature screens present (adjust, import UI, users, settings, audit)  
- [ ] Training completed  

---

## 9. Training Context (Phase 8)

- Cashier: login, sell (single payment), view own sales  
- Admin: products, void with reason, dashboard, barcodes  
- Staging preferred for practice  

Training doc created in Phase 8 (`docs/TRAINING.md`).

---

## 10. Related Documents

- `ARCHITECTURE.md`  
- `SECURITY_MODEL.md`  
- `PHASE_PLAN.md`  
- `PROJECT_SCOPE.md`  
- `README.md`  
