# Architecture & Decisions — Receipt Box Fork

## 1. Project Purpose
Personal-first grocery receipt tracker forked from `davidski/receipt-box` (MIT license) to connect itemized Australian supermarket receipts (Woolworths, Coles, ALDI) to both budgeting and nutrition tracking without reinventing authentication, unit-price normalization, or database infrastructure.

## 2. Environment Baseline (2026-12-25)
- **OS / IDE / Shell:** Windows 11 Home, VS Code, Windows PowerShell
- **Local Repo:** `C:\laragon\www\receipt-box`
- **Remotes:**
  - `origin`: `https://github.com/ReubenJFraser/receipt-box.git`
  - `upstream`: `https://github.com/davidski/receipt-box.git`
- **Runtime Strategy:** Docker Compose (keeps global Node v24.14.0 / pnpm 9.15.0 / Laragon MySQL untouched)
  - App container: `receipt-box-receiptbox-1` (`http://127.0.0.1:3000`)
  - Database container: `receipt-box-postgres-1` (`postgres:18-alpine`, `127.0.0.1:5432`)
- **DB Management:** DBeaver connected to `127.0.0.1:5432`, DB `receiptbox`, user `receiptbox`
- **Hosting Constraint:** Currently on Namecheap shared hosting (PostgreSQL capped at 10.23). Kept strictly local-first until external hosting is revisited.

## 3. Upstream Conventions to Preserve
- Idempotent migrations in `server/utils/db.ts` inside `migrate()` using `pg_advisory_xact_lock`.
- Completion gate per `AGENTS.md`: `just test`, `just codecov` (95% lines / 85% branches / 100% functions), `pnpm typecheck`, `pnpm build`.
- Nuxt UI components and Tailwind utility classes over custom CSS.
- MIT license and copyright notices preserved.

## 4. Planned Schema Extension: `shelf_life_type`
- **Goal:** Separate weekly fresh turnover from multi-week pantry/bulk stocking and non-food items so weekly nutrition snapshots are not skewed.
- **Change to `grocery_entries`:**
  - Add column `shelf_life_type TEXT` with `CHECK (shelf_life_type IS NULL OR shelf_life_type IN ('perishable', 'pantry_bulk', 'non_food'))`.
  - Nullable initially so existing upstream records remain valid without destructive backfills.
  - Expose `entries.shelf_life_type` in the `grocery_entry_details` view.
  - Update `GroceryEntry` TypeScript type in `server/utils/db.ts` (`shelfLifeType: 'perishable' | 'pantry_bulk' | 'non_food' | null`).
- **Next Milestones:**
  1. Implement `shelf_life_type` migration + unit test (following `test/db-notes-migration.test.mjs` pattern).
  2. Add structured JSON ingestion endpoint for Woolworths/Coles/ALDI e-receipts with automatic `shelf_life_type` tagging.
  3. Add Weekly Fresh Turnover view filtered to `shelf_life_type = 'perishable'`.
