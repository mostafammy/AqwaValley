# Districts V2 & Vercel Flags Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a versionized, Apple-grade `/districts` V2 operational command surface gated behind a Vercel Feature Flag (`districts-v2`) with zero-redeploy instant rollback to V1.

**Architecture:** Keep all V1 components untouched under `src/app/(gov)/districts/_components/`. Isolate V2 under `src/app/(gov)/districts/_v2/` and evaluate `districtsV2Flag()` server-side in `src/app/(gov)/districts/page.tsx` via the Next.js Flags SDK (`flags` + `@flags-sdk/vercel`) so V1 and V2 have zero layout shift and instant rollback per environment (Development / Preview / Production). Enrich the existing two-table Drizzle query with columns already present on `district` and `well` (zero extra DB round trips).

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4 (semantic tokens from `src/styles/globals.css`), Framer Motion (`MotionConfig reducedMotion="user"`), Recharts (`ReadingsChart`), Lucide Icons, Drizzle ORM, `flags`, `@flags-sdk/vercel`, Vitest.

**Spec:** Derived from the Principal Frontend SWE UI/UX audit in this conversation (`ui-ux-pro-max` + `design-taste-frontend`).

---

## Global Constraints

- **V1 Preservation:** Do NOT delete or break any file in `src/app/(gov)/districts/_components/`; V1 must remain 100% functional when `districts-v2` is `false`.
- **Zero Fake Data:** No `seededRandom()` or synthetic sparklines. Every visual must reflect real columns from `src/server/db/schema/core.ts` and `src/server/db/schema/telemetry.ts`.
- **Anti-Slop Motion (`design-taste-frontend` Rule 5 & `ui-ux-pro-max`):** No 3D card tilt (`rotateX`/`rotateY`), no shimmer sweeps, no sibling opacity dimming. Quiet hover (`translateY(-2px)`, `180ms ease-out`) and `<MotionConfig reducedMotion="user">`.
- **Accessibility (WCAG AA):** Color is never the sole status indicator; every interactive control has `focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2` and minimum 44px touch target on mobile; `tabular-nums` on every numeric KPI.
- **Semantic Tokens Only:** Use CSS variables from `src/styles/globals.css` (`--color-text`, `--color-muted`, `--color-blue`, `--color-teal`, `--color-ok`, `--color-warn`, `--color-danger`, `--color-border`, `--shadow-card-hover`) — no ad-hoc hex colors (`#1C1C1E`, `#8E8E93`, etc.).
- **RTL-First Arabic UI (`dir="rtl"`):** Left-edge slide-over inspector drawer, proper RTL spacing and Arabic unit labels (`م³/س`, `م/سنة`, `م`).
- **Vercel Account Prerequisite:** As verified via Vercel MCP (`get_git_deployment_context`), team `mostafa-yaser-s-projects` (`team_PvooSCpqlbNWd7jXbmcidwep`) does not yet have a project linked to `mostafammy/AqwaValley`. Task 1 creates/links the project (upon user confirmation) and creates the `districts-v2` flag, while keeping a safe `defaultValue: false` fallback so local dev and CI never fail without OIDC credentials.

## Review Focus

- **Missing/expired Vercel OIDC token or offline CI environment:** `isDistrictsV2Enabled()` catches evaluation errors and safely falls back to `false` (or `process.env.DISTRICTS_V2_DEFAULT === "true"` in local development) without crashing `/districts`.
- **Null/zero DB numerics (`safeYieldM3Yr = null`, `targetFlowRateM3Hr = null`, `warningThresholdPct = null`, `criticalThresholdPct = null`, `totalWells = 0`):** Helpers never emit `NaN` or `Infinity` and fall back to safe default thresholds (`warning: 40`, `critical: 20`).
- **Deep-link hash (`#dakhla`) or query (`?district=dakhla&well=<id>`) with unknown slug or non-existent well ID:** Resolves cleanly to the first district (`all` or first district `dbId`) and keeps the inspector drawer closed.
- **Keyboard shortcuts (`/`, `Escape`, `ArrowLeft`, `ArrowRight`) while focused inside `<input>`, `<textarea>`, or `<select>`:** Shortcuts are ignored so user typing is never hijacked.
- **Reduced-motion preference (`prefers-reduced-motion: reduce` or `<html data-reduce-motion="true">`):** Animations degrade cleanly with no hidden content or stuck opacity (`0`).

---

## File Structure Map

### Files to Create
- `src/flags.ts` — Flags SDK declarations (`districtsV2Flag`) + safe server evaluator `isDistrictsV2Enabled()`
- `src/app/.well-known/vercel/flags/route.ts` — Flags Explorer discovery endpoint
- `src/app/(gov)/districts/_v2/types.ts` — `WellWithTelemetryV2`, `DistrictWithWellsV2`, `DistrictFilterState`, `WellSortKey`, `WellViewMode`, `GovernorateSummary`, `BulletGaugeMetrics`
- `src/app/(gov)/districts/_v2/districts-v2-helpers.ts` — Pure functions (governorate KPI aggregation, filtering, critical-first sorting, safe-yield utilization, bullet-gauge zone clamping, URL/hash resolution, keyboard prev/next stepping, input-focus shortcut guard)
- `src/app/(gov)/districts/_v2/governorate-command-strip.tsx` — 4-KPI governorate telemetry ribbon with 1-click alert triage
- `src/app/(gov)/districts/_v2/center-list-v2.tsx` — Master district rail with pinned "كل المراكز" option, health %, depletion rate, `role="tablist"`
- `src/app/(gov)/districts/_v2/well-tile-v2.tsx` — Honest Aquifer Bullet Gauge tile (status badge, valve chip, IoT sensor indicator, flow/target, quiet hover)
- `src/app/(gov)/districts/_v2/wells-table-v2.tsx` — Compact operational precision table view
- `src/app/(gov)/districts/_v2/wells-canvas-v2.tsx` — District safe-yield header + sticky search/filter/sort/view command bar + Grid/Table switcher
- `src/app/(gov)/districts/_v2/well-inspector-drawer-v2.tsx` — RTL left-edge slide-over sheet (`role="dialog"`, `Esc`, `←`/`→` triage, real `depthM` + thresholds passed to `ReadingsChart`, quick links to `/wells/[id]`, `/map`, `/alerts`)
- `src/app/(gov)/districts/_v2/mobile-district-accordion-v2.tsx` — Mobile accordion aligned with V2 tokens, filter bar, and `aria-expanded`
- `src/app/(gov)/districts/_v2/districts-v2-client.tsx` — Top-level V2 orchestrator wrapped in `<MotionConfig reducedMotion="user">` with URL `?district=&well=` + `#hash` sync
- `src/__tests__/districts/districts-flag.test.ts` — Flag evaluation & fallback tests
- `src/__tests__/districts/districts-v2-helpers.test.ts` — Helper & edge-case tests

### Files to Modify
- `package.json` — Add `flags` and `@flags-sdk/vercel`
- `src/app/(gov)/districts/page.tsx` — Enrich query with existing DB columns + branch on `await isDistrictsV2Enabled()` to render `<DistrictsV2Client />` vs V1 `<DistrictsClient />`
- `src/app/(gov)/districts/loading.tsx` — Zero-CLS skeleton matching KPI ribbon + 30/70 master-detail layout

---

## Tasks

### Task 1: Vercel Project & `districts-v2` Flag Provisioning + Flags SDK Setup

**Files:**
- Modify: `package.json`
- Create: `src/flags.ts`
- Create: `src/app/.well-known/vercel/flags/route.ts`
- Test: `src/__tests__/districts/districts-flag.test.ts`

**Interfaces:**
- Consumes: `@flags-sdk/vercel` (`vercelAdapter`, `getProviderData`), `flags/next` (`flag`, `createFlagsDiscoveryEndpoint`)
- Produces:
  - `export const districtsV2Flag` in `src/flags.ts`
  - `export async function isDistrictsV2Enabled(): Promise<boolean>` in `src/flags.ts`

- [ ] **Step 1: Confirm Vercel project link & provision `districts-v2` flag**

Run Vercel MCP `create_git_project` (once user confirms creating `aqwa-valley` under `mostafa-yaser-s-projects` for `mostafammy/AqwaValley`), link locally if needed, then create the boolean flag `districts-v2` via Vercel MCP `create_flag`:
- `slug`: `"districts-v2"`
- `kind`: `"boolean"`
- `description`: `"Enable /districts V2 operational command surface; set false for instant V1 rollback"`
- Environments: `development: active=true`, `preview: active=true`, `production: active=false` (ready for instant flip in Vercel Dashboard).
- Pull local OIDC credentials / `FLAGS_SECRET` (`vercel env pull` if Vercel CLI is available, or verify `VERCEL_OIDC_TOKEN` / `FLAGS_SECRET` in `.env.local`).

- [ ] **Step 2: Install Flags SDK dependencies**

Run: `pnpm add flags @flags-sdk/vercel`
Expected: `package.json` and `pnpm-lock.yaml` updated with `flags` and `@flags-sdk/vercel`.

- [ ] **Step 3: Write the failing test for `isDistrictsV2Enabled()`**

Create `src/__tests__/districts/districts-flag.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";

describe("isDistrictsV2Enabled", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.DISTRICTS_V2_DEFAULT;
  });

  it("returns true when districtsV2Flag resolves to true", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => true,
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: {},
    }));

    const { isDistrictsV2Enabled } = await import("~/flags");
    await expect(isDistrictsV2Enabled()).resolves.toBe(true);
  });

  it("falls back safely to false when flag evaluation throws (missing OIDC/offline)", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => {
        throw new Error("Missing VERCEL_OIDC_TOKEN");
      },
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: {},
    }));

    const { isDistrictsV2Enabled } = await import("~/flags");
    await expect(isDistrictsV2Enabled()).resolves.toBe(false);
  });

  it("honors DISTRICTS_V2_DEFAULT=true when evaluation fails in non-production", async () => {
    process.env.DISTRICTS_V2_DEFAULT = "true";
    vi.doMock("flags/next", () => ({
      flag: () => async () => {
        throw new Error("Offline");
      },
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: {},
    }));

    const { isDistrictsV2Enabled } = await import("~/flags");
    await expect(isDistrictsV2Enabled()).resolves.toBe(true);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `pnpm test src/__tests__/districts/districts-flag.test.ts`
Expected: FAIL with cannot find module `~/flags`.

- [ ] **Step 5: Implement `src/flags.ts` and `src/app/.well-known/vercel/flags/route.ts`**

In `src/flags.ts`:
- Declare `export const districtsV2Flag = flag<boolean>({ key: "districts-v2", description: "Enable /districts V2 operational command surface", defaultValue: false, options: [{ value: false, label: "V1 (Legacy)" }, { value: true, label: "V2 (Command Surface)" }], adapter: vercelAdapter });`
- Implement `export async function isDistrictsV2Enabled(): Promise<boolean>` wrapping `await districtsV2Flag()` in `try/catch`, returning `process.env.NODE_ENV !== "production" && process.env.DISTRICTS_V2_DEFAULT === "true"` inside `catch`.

In `src/app/.well-known/vercel/flags/route.ts`:
- Export `GET = createFlagsDiscoveryEndpoint(async () => getProviderData(flags));` importing `* as flags from "~/flags"`.

- [ ] **Step 6: Run test to verify it passes**

Run: `pnpm test src/__tests__/districts/districts-flag.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
git add package.json pnpm-lock.yaml src/flags.ts src/app/.well-known/vercel/flags/route.ts src/__tests__/districts/districts-flag.test.ts
git commit -m "feat(flags): configure Vercel Flags SDK and districts-v2 flag"
```

---

### Task 2: V2 Domain Types & Pure Hydrological/Filter Helpers (TDD)

**Files:**
- Create: `src/app/(gov)/districts/_v2/types.ts`
- Create: `src/app/(gov)/districts/_v2/districts-v2-helpers.ts`
- Test: `src/__tests__/districts/districts-v2-helpers.test.ts`

**Interfaces:**
- Consumes: `WellWithAlerts`, `DistrictWithWells` shape compatibility from `src/app/(gov)/districts/_components/districts-client.tsx`
- Produces:
  - `WellWithTelemetryV2`, `DistrictWithWellsV2`, `WellStatusFilter` (`"all" | "active" | "warning" | "offline" | "alerts"`), `WellSortKey` (`"critical" | "level_asc" | "flow_desc" | "name"`), `WellViewMode` (`"grid" | "table"`), `DistrictFilterState`, `GovernorateSummary`, `BulletGaugeMetrics`
  - `computeGovernorateSummary(districts: DistrictWithWellsV2[]): GovernorateSummary`
  - `computeDistrictExtractionRate(wells: WellWithTelemetryV2[]): number`
  - `computeSafeYieldUtilizationPct(annualExtractionM3: number, safeYieldM3Yr: number | null): number | null`
  - `computeBulletGaugeMetrics(levelPct: number, warningThresholdPct: number | null, criticalThresholdPct: number | null): BulletGaugeMetrics`
  - `filterAndSortWells(wells: WellWithTelemetryV2[], filter: DistrictFilterState): WellWithTelemetryV2[]`
  - `getStatusCountsV2(wells: WellWithTelemetryV2[]): { total: number; active: number; warning: number; offline: number; inactive: number; alerts: number }`
  - `resolveInitialSelection(districts: DistrictWithWellsV2[], queryDistrict: string | null, queryWell: string | null, hash: string): { selectedDistrictKey: string; expandedWellId: string | null }`
  - `getAdjacentWellId(wells: WellWithTelemetryV2[], currentWellId: string, direction: "next" | "prev"): string | null`
  - `shouldIgnoreKeyboardShortcut(target: EventTarget | null): boolean`

- [ ] **Step 1: Create `src/app/(gov)/districts/_v2/types.ts`**

Define all interfaces cleanly so `DistrictWithWellsV2` is a strict superset of `DistrictWithWells` (`id`, `dbId`, `name`, `totalWells`, `activeWells`, `avgLevelPct`, `alertCount`, `depletionRate`, plus `safeYieldM3Yr: number | null`, `baselineDepthM: number | null`, `warningThresholdPct: number | null`, `criticalThresholdPct: number | null`, `wells: WellWithTelemetryV2[]`).
`WellWithTelemetryV2` adds `districtId: string`, `districtName: string`, `districtSlug: string`, `depthM: number | null`, `targetFlowRateM3Hr: number | null`, `maxFlowRateM3Hr: number | null`, `valveState: "open" | "closed" | "partially_open" | "auto"`, `hasSensor: boolean`, `warningThresholdPct: number | null`, `criticalThresholdPct: number | null`.

- [ ] **Step 2: Write the failing unit tests in `src/__tests__/districts/districts-v2-helpers.test.ts`**

Cover every helper and all Review Focus edge cases:
- `computeGovernorateSummary`: aggregates active/total wells, live m³/hr flow, weighted avg level %, total alerts; handles empty array `[]` returning `0`s with zero `NaN`.
- `computeSafeYieldUtilizationPct`: handles `null` or `0` `safeYieldM3Yr` by returning `null` (never `Infinity`/`NaN`), otherwise computes rounded percentage.
- `computeBulletGaugeMetrics`: clamps `levelPct` to `[0, 100]`, falls back to `warning: 40`, `critical: 20` when thresholds are `null`, classifies `zone` as `"critical" | "warning" | "healthy"`.
- `filterAndSortWells`: searches by Arabic/English well name or numeric code (`"04"`), filters by `statusFilter` (`"warning"` matches both `maintenance` and `restricted`, `"alerts"` matches `alertCount > 0`), and sorts `"critical"` with `offline` + high `alertCount` first.
- `resolveInitialSelection`: resolves `?district=dakhla` or `#dakhla` to `dakhla`'s `dbId`, `?district=all` to `"all"`, unknown slug to first district `dbId`, and invalid `?well=missing` to `expandedWellId: null`.
- `getAdjacentWellId`: steps `next` / `prev` across filtered wells and returns `null` at bounds or when `wells` is empty.
- `shouldIgnoreKeyboardShortcut`: returns `true` for elements with `tagName` `"INPUT"`, `"TEXTAREA"`, `"SELECT"`, or `isContentEditable`.

- [ ] **Step 3: Run test to verify it fails**

Run: `pnpm test src/__tests__/districts/districts-v2-helpers.test.ts`
Expected: FAIL with cannot find module `~/app/(gov)/districts/_v2/districts-v2-helpers`.

- [ ] **Step 4: Implement `src/app/(gov)/districts/_v2/districts-v2-helpers.ts`**

Implement all exported pure functions deterministically matching the test assertions.

- [ ] **Step 5: Run test to verify it passes**

Run: `pnpm test src/__tests__/districts/districts-v2-helpers.test.ts`
Expected: PASS (all tests green).

- [ ] **Step 6: Commit**

```bash
git add src/app/(gov)/districts/_v2/types.ts src/app/(gov)/districts/_v2/districts-v2-helpers.ts src/__tests__/districts/districts-v2-helpers.test.ts
git commit -m "feat(districts-v2): add V2 domain types and pure hydrological helpers"
```

---

### Task 3: Enrich `/districts` Server Data & Wire V1/V2 Flag Switch

**Files:**
- Modify: `src/app/(gov)/districts/page.tsx:1-112`
- Temporary stub (or wire after Tasks 4–8): import `DistrictsV2Client` once created in Task 8, or create a minimal placeholder shell first so `typecheck` passes at Task 3.

**Interfaces:**
- Consumes: `isDistrictsV2Enabled()` from `src/flags.ts`, `DistrictWithWellsV2` from `src/app/(gov)/districts/_v2/types.ts`
- Produces: Enriched server payload passed to either `<DistrictsV2Client districts={districts} />` (when `useV2 === true`) or `<DistrictsClient districts={districts} />` + `<ScrollToHash />` (when `useV2 === false`).

- [ ] **Step 1: Update `getDistrictsWithWells()` in `src/app/(gov)/districts/page.tsx`**

Map existing Drizzle columns from `district` (`safeYieldM3Yr`, `baselineDepthM`, `warningThresholdPct`, `criticalThresholdPct`) and `well` (`depthM`, `targetFlowRateM3Hr`, `maxFlowRateM3Hr`, `valveState`, `hasSensor`) onto `DistrictWithWellsV2[]` with zero extra DB queries. Because `DistrictWithWellsV2` is a structural superset of V1's `DistrictWithWells`, V1 `<DistrictsClient />` continues to accept the exact same prop without modification.

- [ ] **Step 2: Gate V1 vs V2 in `DistrictsPage`**

Evaluate `const useV2 = await isDistrictsV2Enabled();` inside `DistrictsPage`.
- When `useV2` is `false`: render V1 `<ScrollToHash />`, V1 header, and `<DistrictsClient districts={districts} />` verbatim.
- When `useV2` is `true`: render `<DistrictsV2Client districts={districts} />` inside a clean `Suspense` boundary. (Create a minimal `src/app/(gov)/districts/_v2/districts-v2-client.tsx` stub in this step if needed so `tsc` stays green before Task 8 fills it out, or execute Task 4–8 before running `typecheck`.)

- [ ] **Step 3: Verify TypeScript compilation**

Run: `pnpm typecheck`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/(gov)/districts/page.tsx src/app/(gov)/districts/_v2/districts-v2-client.tsx
git commit -m "feat(districts-v2): enrich server query and gate V2 behind districts-v2 flag"
```

---

### Task 4: Governorate Command Strip & Master District Rail (`CenterListV2`)

**Files:**
- Create: `src/app/(gov)/districts/_v2/governorate-command-strip.tsx`
- Create: `src/app/(gov)/districts/_v2/center-list-v2.tsx`

**Interfaces:**
- Consumes: `GovernorateSummary`, `DistrictWithWellsV2`, `computeBulletGaugeMetrics`, `getStatusCountsV2`
- Produces:
  - `GovernorateCommandStrip({ summary, alertsFilterActive, onToggleAlertsFilter }: ...)`
  - `CenterListV2({ districts, selectedKey, onSelect }: { districts: DistrictWithWellsV2[]; selectedKey: string; onSelect: (key: string) => void })`

- [ ] **Step 1: Implement `governorate-command-strip.tsx`**

Build a 4-column responsive KPI ribbon (`grid-cols-2 lg:grid-cols-4`) using semantic tokens (`var(--color-card)`, `var(--color-border)`, `var(--color-text)`, `var(--color-muted)`, `var(--color-ok)`, `var(--color-blue)`, `var(--color-danger)`):
1. **صحة الشبكة** (`activeWells / totalWells` + mini segmented status bar).
2. **إجمالي السحب اللحظي** (`totalFlowRateM3Hr` in `م³/س` + `tabular-nums`).
3. **متوسط منسوب الخزان** (`avgLevelPct%` + district count).
4. **التنبيهات النشطة** — rendered as an interactive `<button type="button" aria-pressed={alertsFilterActive}>` with clear focus ring (`focus-visible:ring-2`) that toggles cross-district alert triage on click.

- [ ] **Step 2: Implement `center-list-v2.tsx`**

Build the 30% master district rail:
- Container uses `role="tablist" aria-label="المراكز الإدارية"`.
- Top pinned option: **"كل المراكز (نظرة المحافظة)"** (`selectedKey === "all"`) showing governorate totals.
- Each district button sets `id={d.id}` (fixing broken anchor links), `role="tab"`, `aria-selected={isActive}`, `focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2`, and quiet `transition-colors duration-150` hover (no unused `mousemove` spotlight listeners).
- Displays district name, explicit alert badge (if `alertCount > 0`), **average aquifer level %** (`tabular-nums`), **depletion rate** (`م/سنة`), and precision segmented status bar (`active` / `warning` / `offline` / `inactive`).

- [ ] **Step 3: Run typecheck**

Run: `pnpm typecheck`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/(gov)/districts/_v2/governorate-command-strip.tsx src/app/(gov)/districts/_v2/center-list-v2.tsx
git commit -m "feat(districts-v2): add governorate command strip and accessible center rail"
```

---

### Task 5: Honest Aquifer Bullet Gauge `WellTileV2` & Precision `WellsTableV2`

**Files:**
- Create: `src/app/(gov)/districts/_v2/well-tile-v2.tsx`
- Create: `src/app/(gov)/districts/_v2/wells-table-v2.tsx`

**Interfaces:**
- Consumes: `WellWithTelemetryV2`, `computeBulletGaugeMetrics`
- Produces:
  - `WellTileV2({ well, isSelected, onClick }: { well: WellWithTelemetryV2; isSelected?: boolean; onClick: () => void })`
  - `WellsTableV2({ wells, selectedWellId, onSelectWell }: { wells: WellWithTelemetryV2[]; selectedWellId: string | null; onSelectWell: (id: string) => void })`

- [ ] **Step 1: Implement `well-tile-v2.tsx`**

Replace the V1 tilted fake-sparkline tile with an Apple-calm, WCAG-AA telemetry card:
- **Zero fake sparklines, zero 3D tilt, zero shimmer sweeps, zero sibling dimming.**
- **Quiet hover (`design-taste-frontend` Rule 5):** `hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] transition-all duration-150 ease-out`.
- **Header:** Numeric well badge (`01`), truncated full well name (`well.name`), and explicit status badge with both colored dot AND Arabic label (`نشط` / `صيانة` / `مقيد` / `متوقف` / `غير نشط`).
- **Aquifer Bullet Gauge (`computeBulletGaugeMetrics`):** Horizontal 8px track showing subtle critical & warning threshold tick markers (`criticalPct%`, `warningPct%`), smooth fill bar, and numeric `المنسوب: XX%` (`tabular-nums`).
- **Footer Metadata:** `flowRate / targetFlowRateM3Hr م³/س` (`tabular-nums`), valve state badge (`مفتوح` / `مغلق` / `تلقائي` / `جزئي`), and IoT sensor indicator (`مستشعر حي` vs `قراءة يدوية`), plus alert count pill if `well.alertCount > 0`.
- Accessible `<button type="button">` with `focus-visible:ring-2 focus-visible:ring-[var(--color-blue)]`.

- [ ] **Step 2: Implement `wells-table-v2.tsx`**

Build a responsive overflow-x-auto table displaying each well's code + name, district (when viewing `"all"`), status pill, level % bullet bar, flow vs. target (`م³/س`), valve state, depth (`م`), sensor badge, and alert count. Clicking any row opens the inspector drawer.

- [ ] **Step 3: Run typecheck**

Run: `pnpm typecheck`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/(gov)/districts/_v2/well-tile-v2.tsx src/app/(gov)/districts/_v2/wells-table-v2.tsx
git commit -m "feat(districts-v2): add bullet-gauge well tile and precision table view"
```

---

### Task 6: `WellsCanvasV2` (Safe-Yield Header + Sticky Filter/Sort/Search Bar)

**Files:**
- Create: `src/app/(gov)/districts/_v2/wells-canvas-v2.tsx`

**Interfaces:**
- Consumes: `DistrictWithWellsV2`, `WellWithTelemetryV2`, `DistrictFilterState`, `WellSortKey`, `WellViewMode`, `filterAndSortWells`, `getStatusCountsV2`, `computeDistrictExtractionRate`, `computeSafeYieldUtilizationPct`, `WellTileV2`, `WellsTableV2`
- Produces: `WellsCanvasV2` component accepting `title`, `district` (`DistrictWithWellsV2 | null` when `"all"`), `wells`, `filter`, `onFilterChange`, `viewMode`, `onViewModeChange`, `selectedWellId`, `onSelectWell`, `searchInputRef`

- [ ] **Step 1: Implement District Safe-Yield Header**

Show district (or governorate) title, total wells & active alerts counts, live extraction (`م³/س`), annual depletion rate (`م/سنة`), baseline depth (`م`), and a **Safe-Yield Utilization Bullet Bar** (comparing annualized extraction `liveFlow * 24 * 365` against `safeYieldM3Yr` when available). Include a **"عرض على الخريطة"** link to `/map?district=${district.id}` (or `/map` when `"all"`).

- [ ] **Step 2: Implement Sticky Search / Filter / Sort / View Command Bar**

- Search input wired to `searchInputRef` with `/` keyboard hint badge (`⌘/` or `/`).
- Status filter pills (`الكل`, `نشط`, `صيانة/مقيد`, `متوقف`, `تنبيهات`) each displaying live counts (`tabular-nums`) and `aria-pressed`.
- Sort `<select>` (`الأكثر حرجاً أولاً`, `الأقل منسوباً`, `الأعلى تدفقاً`, `الاسم`).
- View mode segmented toggle (`شبكة` Grid vs `جدول` Table).
- Empty-filter state with clear **"إعادة ضبط الفلاتر"** button when `filteredWells.length === 0`.

- [ ] **Step 3: Run typecheck**

Run: `pnpm typecheck`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/(gov)/districts/_v2/wells-canvas-v2.tsx
git commit -m "feat(districts-v2): add wells canvas with safe-yield bar and filter command bar"
```

---

### Task 7: Slide-Over `WellInspectorDrawerV2` (Keyboard Triage + Real `ReadingsChart` Props)

**Files:**
- Create: `src/app/(gov)/districts/_v2/well-inspector-drawer-v2.tsx`

**Interfaces:**
- Consumes: `WellWithTelemetryV2`, `getAdjacentWellId`, `shouldIgnoreKeyboardShortcut`, `ReadingsChart` from `src/app/(gov)/wells/[wellId]/_components/readings-chart.tsx`
- Produces: `WellInspectorDrawerV2({ well, filteredWells, onSelectWell, onClose }: ...)`

- [ ] **Step 1: Implement RTL left-edge slide-over sheet**

- Uses `AnimatePresence` + `motion.aside` sliding smoothly from the left edge (`initial={{ x: "-100%" }}` / `animate={{ x: 0 }}`) over a `bg-[rgba(10,22,40,0.45)] backdrop-blur-sm` scrim.
- Sets `role="dialog"`, `aria-modal="true"`, `aria-labelledby="well-inspector-title"`, locks `document.body.style.overflow = "hidden"` while open, and restores focus/scroll on unmount.
- Keyboard handler:
  - Ignores events when `shouldIgnoreKeyboardShortcut(e.target)` is `true`.
  - `Escape` calls `onClose()`.
  - `ArrowLeft` / `ArrowRight` steps to `prev` / `next` well via `getAdjacentWellId` (also exposed as visible header prev/next buttons with 44px touch targets).

- [ ] **Step 2: Render telemetry cards, real `ReadingsChart`, and deep-link footer**

- Header shows well code, full `well.name`, district badge, explicit status pill, valve state badge, and sensor indicator.
- KPI cards (with `tabular-nums`): `مستوى المياه (%)`, `معدل التدفق / المستهدف (م³/س)`, `العمق (م)`, and `الاستهلاك اليومي التقديري (م³)`.
- Render `<ReadingsChart wellId={well.id} depthM={well.depthM} currentValue={well.levelPct} thresholds={{ min: well.criticalThresholdPct ?? undefined, max: well.warningThresholdPct ?? undefined }} />`.
- Sticky footer with 3 operational links:
  - `/wells/${well.id}` (**ملف البئر الكامل**)
  - `/map?wellId=${well.id}` (**الموقع على الخريطة**)
  - `/alerts?wellId=${well.id}` (**سجل التنبيهات**)

- [ ] **Step 3: Run typecheck**

Run: `pnpm typecheck`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/(gov)/districts/_v2/well-inspector-drawer-v2.tsx
git commit -m "feat(districts-v2): add slide-over well inspector with keyboard triage and real chart props"
```

---

### Task 8: `DistrictsV2Client`, `MobileDistrictAccordionV2`, Zero-CLS `loading.tsx`, & Full Verification

**Files:**
- Create: `src/app/(gov)/districts/_v2/mobile-district-accordion-v2.tsx`
- Modify/Complete: `src/app/(gov)/districts/_v2/districts-v2-client.tsx`
- Modify: `src/app/(gov)/districts/loading.tsx`

**Interfaces:**
- Consumes: All `_v2` components and helpers from Tasks 2–7
- Produces: Complete `/districts` V2 route and zero-CLS loading skeleton

- [ ] **Step 1: Implement `mobile-district-accordion-v2.tsx`**

Mirror V2 semantic tokens, `aria-expanded` on accordion headers, mini district summary (`avgLevelPct`, `depletionRate`, `alertCount`), and compact `WellTileV2`-consistent cards with 44px+ tap targets and explicit status text.

- [ ] **Step 2: Complete `districts-v2-client.tsx`**

- Wrap root in `<MotionConfig reducedMotion="user">`.
- Resolve initial selection on mount from `window.location.search` (`?district=`, `?well=`) and `window.location.hash` via `resolveInitialSelection`.
- Sync district/well changes back to URL via `window.history.replaceState` (`?district=<slug>&well=<id>`) without triggering Next.js router scroll jumps.
- Wire `/` keydown shortcut (guarded by `shouldIgnoreKeyboardShortcut`) to focus `searchInputRef`.
- Render header (`المراكز والآبار` + subtle V2 version badge), `<GovernorateCommandStrip />`, desktop 30/70 `<CenterListV2 />` + `<WellsCanvasV2 />`, mobile `<MobileDistrictAccordionV2 />`, and `<WellInspectorDrawerV2 />`.

- [ ] **Step 3: Update `src/app/(gov)/districts/loading.tsx`**

Replace mismatched horizontal rows with a skeleton matching the 4-KPI Command Strip + 30% Center Rail (5 cards) + 70% Wells Canvas (header bar + 4x2 tile grid).

- [ ] **Step 4: Run full verification suite**

Run:
- `pnpm test`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm build`

Expected: All unit tests pass, TypeScript reports 0 errors, ESLint passes, and production Next.js build succeeds cleanly.

- [ ] **Step 5: Final Commit**

```bash
git add src/app/(gov)/districts/_v2/mobile-district-accordion-v2.tsx src/app/(gov)/districts/_v2/districts-v2-client.tsx src/app/(gov)/districts/loading.tsx
git commit -m "feat(districts-v2): complete V2 orchestrator, mobile accordion, and zero-CLS skeleton"
```
