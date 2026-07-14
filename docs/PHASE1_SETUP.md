# Phase 1 Setup Guide

**Status:** Implemented  
**Scope:** Foundation, Supabase Auth, Admin/Cashier roles, protected shell only

---

## Requirements

| Tool | Version |
|------|---------|
| Node.js | ≥ 20 (developed with 22.x) |
| pnpm | 11.x (`packageManager` field: `pnpm@11.9.0`) |

---

## 1. Install

```bash
pnpm install
cp .env.example .env.local
# Fill values — never commit .env.local
```

### Environment variables

| Variable | Public? | Required |
|----------|---------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Yes |
| `NEXT_PUBLIC_APP_URL` | Yes | Yes (e.g. `http://localhost:3000`) |
| `SUPABASE_SERVICE_ROLE_KEY` | **No** | Yes for bootstrap scripts only |
| `BOOTSTRAP_SECRET` | **No** | Yes for bootstrap (≥ 16 chars) |
| `BOOTSTRAP_DISABLED` | **No** | Optional (`true` to disable scripts) |

---

## 2. Database migrations (local or hosted)

### Local Supabase (recommended for development)

```bash
# Requires Supabase CLI
supabase start
supabase db reset   # applies supabase/migrations/*
```

Migration file:

- `supabase/migrations/20260714000001_phase1_auth_foundation.sql`

Creates: `app_role`, `profiles`, `user_roles`, `business_settings`, `audit_logs`, RLS helpers and policies.  
Does **not** create products, sales, inventory, or payments tables.

### Hosted Supabase (requires owner approval)

**Do not run against production without explicit approval.**

When approved:

1. **Operation:** Apply Phase 1 SQL migration to the target Supabase project.  
2. **Files:** `supabase/migrations/20260714000001_phase1_auth_foundation.sql`  
3. **Expected changes:** New enums, tables, indexes, RLS policies, helper functions, one `business_settings` seed row.  
4. **Reversible?** Partially — requires a manual down migration (drops tables/policies). Prefer staging first.  
5. **Approval:** Project owner must confirm project ref and environment.

Example (after approval):

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Also disable public signup in Supabase Auth dashboard (`enable_signup = false`).

---

## 3. First Administrator bootstrap

CLI only — **not** a public web route.

```bash
pnpm bootstrap:admin -- \
  --email admin@example.com \
  --password 'use-a-long-random-password' \
  --full-name 'Store Administrator' \
  --secret "$BOOTSTRAP_SECRET"
```

Rules:

- Requires matching `BOOTSTRAP_SECRET`  
- Refuses if an `admin` role already exists  
- Creates Auth user + profile + `admin` role + internal audit entry  
- Set `BOOTSTRAP_DISABLED=true` after setup when appropriate  

---

## 4. Initial Cashier provisioning

```bash
pnpm bootstrap:cashier -- \
  --email cashier@example.com \
  --password 'use-a-long-random-password' \
  --full-name 'Store Cashier' \
  --secret "$BOOTSTRAP_SECRET"
```

No advanced user-management UI in Phase 1.

---

## 5. Run the app

```bash
pnpm dev
```

Open `http://localhost:3000` → redirects to `/login`.

Routes:

| Route | Purpose |
|-------|---------|
| `/login` | Email/password sign-in |
| `/app` | Authenticated shell (Admin or Cashier landing) |
| `/unauthorized` | Inactive / missing / unsupported role |

---

## 6. Quality commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e   # requires Playwright browsers: pnpm exec playwright install chromium
```

---

## 7. Security checklist

- [ ] Service role key never in `NEXT_PUBLIC_*`  
- [ ] Public signup disabled in Supabase Auth  
- [ ] Bootstrap secret rotated or disabled after setup  
- [ ] `.env.local` not committed  
- [ ] Cashier cannot read other profiles/roles via RLS  
- [ ] Deactivated accounts cannot use `/app`  

---

## 8. Out of scope (do not expect)

Products, inventory, POS checkout, payments, sales, dashboard, barcodes, import UI, settings UI, user admin UI, audit UI.
