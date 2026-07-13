# Inventory and Checkout Design

**Phase:** 0.5 — Scope-locked  
**Goals:** Atomic single-payment sales, internal ledger, non-negative stock, idempotent checkout, minimal full-sale void

---

## 1. Core Invariants

1. Never trust browser totals; server loads prices from `products`.  
2. Sale + stock deduction are atomic.  
3. Never save a sale if inventory deduction fails.  
4. Stock cannot go negative.  
5. Every stock change has an append-only `inventory_movements` row.  
6. Duplicate checkouts are safe (idempotency key).  
7. Transaction numbers are server-generated.  
8. Sale items snapshot name, SKU, unit price, quantity, line total.  
9. Completed sales are not hard-deleted.  
10. Products referenced by sales are deactivated, not deleted.  
11. **Exactly one payment method and one payment row per completed sale.**  
12. **No client manual inventory adjustment** in V1.

---

## 2. Inventory Movement Model (Internal)

### 2.1 Purpose

Ledger ensures stock integrity and supports void reversals. It is **not** a client-facing inventory adjustment product in V1.

### 2.2 V1 movement types

| Type | Delta | When | Client UI? |
|------|-------|------|------------|
| `initial_stock` | +N | Product create (and developer import creating products) | No separate history UI |
| `sale_out` | −qty | Completed checkout line | No |
| `void_in` | +qty | Admin full-sale void | No |

**Deferred (paid upgrade):** `adjustment_in`, `adjustment_out`, adjustment screens, general movement history UI.

### 2.3 Updating quantity

Same transaction:

```
lock product
new_qty = quantity_on_hand + delta
IF new_qty < 0 THEN RAISE
UPDATE products SET quantity_on_hand = new_qty
INSERT inventory_movements (...)
```

### 2.4 Manual adjustment

**Not implemented in V1.** No server action, no route, no acceptance tests for general adjust.

### 2.5 Initial stock

Set at product creation. Writes `initial_stock` movement with `quantity_before = 0`, `quantity_after = N`.  
Post-create stock changes in V1 only via sales and voids (see DECISIONS D-030).

---

## 3. Atomic Checkout

### 3.1 Client responsibilities

1. Cart: `{ productId, quantity }[]`  
2. **One** payment method from: cash | gcash | maya | bank_transfer | other  
3. If cash: `cashReceived` (≥ total estimate; server authoritative)  
4. If non-cash: optional `referenceNote`; amount = total (server)  
5. One UUID `idempotencyKey` per intended sale  
6. Disable double-submit (not sufficient alone)

### 3.2 Server Action

1. Auth: admin or cashier  
2. Zod validate; **reject** if multiple payment methods or payment array length ≠ 1  
3. Call `complete_checkout` RPC  
4. Return transaction number, total, changeAmount, saleId  

### 3.3 RPC steps

```
1. Assert active admin/cashier
2. Idempotency hit → return cached response
3. Validate lines (qty > 0, merge duplicate product ids)
4. SELECT products ... ORDER BY id FOR UPDATE
5. For each line: active, stock >= qty; unit_price from DB; snapshot fields
6. subtotal = sum(line_total); total = subtotal
7. Validate single payment:
   - method in enum
   - if cash:
       cash_received >= total
       amount_paid = cash_received (or payment.amount = cash_received)
       change_amount = amount_paid - total
   - if non-cash:
       amount_paid = total
       change_amount = 0
       optional reference_note
8. transaction_number = next_txn_number()
9. INSERT sales
10. INSERT sale_items
11. INSERT exactly one payments row
12. For each line: sale_out movement + update qty
13. INSERT idempotency_records
14. RETURN payload
-- any failure: full rollback
```

### 3.4 Concurrency

Sorted product locks; last unit sold once.

### 3.5 Failure modes

| Condition | Result |
|-----------|--------|
| Insufficient stock | Error; no sale |
| Inactive product | Error |
| Multiple payments / split tender | 400 |
| Non-cash amount ≠ total | 400 |
| Cash received &lt; total | 400 |
| Idempotent retry | Original success |
| Unauthenticated / forbidden | 401 / 403 |

---

## 4. Idempotency Strategy

| Aspect | Design |
|--------|--------|
| Key | Client UUID v4 |
| Storage | `sales.idempotency_key` UNIQUE + `idempotency_records` |
| Retry | Same key → same response |
| New sale | New key |
| Payload mismatch | Optional hash → 409 |

---

## 5. Transaction Numbers

| Aspect | Default |
|--------|---------|
| Source | Database only |
| Format | `{prefix}-{ManilaYYYYMMDD}-{seq}` |
| Counter | Row lock per Manila date key |
| Prefix | Seed/config (`TXN`) |
| Client supply | Forbidden |

---

## 6. Payment-Recording Rules (V1)

### 6.1 Allowed methods (choose exactly one)

- cash  
- gcash  
- maya  
- bank_transfer  
- other  

### 6.2 Rules

1. Manual recording only (no gateway).  
2. **Exactly one** payment row per sale (`UNIQUE(sale_id)`).  
3. **No split-tender.**  
4. Cash: change = cash_received − total (server).  
5. Non-cash: amount equals total; change = 0; optional reference.  
6. `sales.amount_paid` and `sales.change_amount` match payment rules.  

### 6.3 UI mapping

- Method selector (single)  
- Cash: “Cash received” + displayed change  
- Non-cash: optional reference field  

---

## 7. Barcodes

- Unique barcode strings; generate or assign  
- Browser-printable labels  
- POS search by exact barcode  
- No physical scanner SDK (keyboard wedge into search OK as plain input)  

---

## 8. Transaction Voiding (Minimal Full-Sale)

### 8.1 Who

Administrator only.

### 8.2 Rules

- Full sale only  
- No partial returns, no item-level void, no refunds module  
- Reason **required**  
- Restore all deducted inventory via `void_in`  
- Internal `audit_logs` entry (`sale.void`)  
- Retain sale, items, payment rows; set `status = voided`  

### 8.3 Steps

1. Lock sale; must be `completed`  
2. Lock products for items  
3. For each item: `void_in` + increase `quantity_on_hand`  
4. Set void metadata + status  
5. Write audit log  
6. Commit  

### 8.4 Reporting

Dashboard counts only `completed`. Voided remain in history with badge.

---

## 9. Historical Integrity

| Rule | Implementation |
|------|----------------|
| Snapshots | sale_items columns |
| Product edit | Does not rewrite sale_items |
| Deactivate | Blocks new carts; history intact |
| Delete product | RESTRICT if sale_items exist |

---

## 10. Asia/Manila Reporting

Store UTC; filter dashboard with Manila day bounds; display Manila times.

---

## 11. Client vs Server Totals

Server wins. Optional toast if client estimate differed; still complete at server total when stock OK.

---

## 12. Developer-Assisted Import

- Not a checkout concern for cashiers  
- Phase 7 script/seed creates products with `initial_stock` movements  
- No app import dashboard  

---

## 13. Related Documents

- `DATABASE_DESIGN.md`  
- `SECURITY_MODEL.md`  
- `PROJECT_SCOPE.md`  
- `DECISIONS.md`  
