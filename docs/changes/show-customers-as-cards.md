---
change_id: show-customers-as-cards
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [visual-v2, customers, sheet, motion]
related_adrs: [ADR-0002]
openspec_change: openspec/changes/show-customers-as-cards/
---

# Customer cards and profile sheet (web, visual v2 delivery 3 of 6)

## Objective

Match the approved visual v2 customer screens: customers as cards, and the profile opened over the list, so a seller can check one customer and return to the same place in the list.

## Change made

- **`CustomerCards`** (features/customers) replaces `CustomerResultsTable`:
  - a list named "Clientes encontrados", one card per customer, each a single link without underline;
  - initials, legal name, code, city and state, status, available credit (a dash when the API has none), and the CNPJ for sellers or the seller name for managers and finance;
  - the count, loading, and empty states the table had.
- **Profile over the list:** a card links to `/clientes/:code` with the list's query string in router state. `CustomerProfilePage` then renders the list (inert) and the profile in a `Sheet`; with no state (a direct link or a new tab), the full page as before. Closing goes back in history, so the close button, Escape, and browser back behave the same; focus returns to the card.
- **`Sheet`** (shared/ui): a modal side panel with an opaque backdrop, rendered in a portal on `body`, sliding in by `transform`; Escape, the close button, and a click on the backdrop close it. `Dialog` and `Sheet` share Escape and the focus trap through `useModalKeyboard`, where only the newest open modal answers the keyboard.
- **Profile columns:** `CustomerProfileView` picks one or two columns by its own width (container query), so it stacks inside the sheet.
- **`CreditMeter`** in the profile's credit card: the share of the limit in use, blue, amber from 80%, red from 100%, "Sem limite" when the limit is zero, filled by `scaleX`.
- **No API change:** the list API has no credit limit, so the cards show the available amount and the meter lives in the profile.
- **Reduced motion:** the sheet appears without sliding and the meter without growing.
- **Tests:** `src/app/customer-search.test.tsx` rewritten for cards and the sheet, `src/features/customers/__tests__/credit-meter.test.tsx`, `e2e/customers.spec.ts`, and a "customer sheet" screen in `e2e/visual-identity.spec.ts`.
- **Docs:** `DESIGN.md` (customer cards, `Sheet`).

## Resulting behavior

- `/clientes` shows customer cards: one column on phones, two from medium screens, three from wide ones.
- A card opens the profile in a side panel (full screen on phones). The address becomes `/clientes/:code`, and the list stays behind.
- The close button, Escape, or browser back closes it, back to the same search and page, with focus on the card.
- `/clientes/:code` opened directly still shows the full profile page.
- The profile shows how much of the limit is in use, in color and in text.

## Impact

- **Screens:** `/clientes` and `/clientes/:code`. No route, API, or text of the profile changes; the list's column headers are replaced by the card layout.
- **Components:** new `CustomerCards`, `CreditMeter`, `Sheet`, `useModalKeyboard`; removed `CustomerResultsTable`; changed `CustomerSearchPage`, `CustomerProfilePage`, `CustomerProfileView`, `Dialog`.
- **API, environment, dependencies:** none.
- **Risk:** low. A reload with the sheet open keeps the browser's history state, so the sheet opens again over the list; closing then goes back to the list.

## Validations executed

- **Red:** `Tests 17 failed | 3 passed (20)` on the list and meter tests (the meter file did not exist yet).
- **Green:** `Tests 87 passed (87)` on the focused files, then `Tests 816 passed (816)`, and `28 passed` in `e2e/customers.spec.ts` and `e2e/visual-identity.spec.ts`.
  - One e2e fix on the way: axe `label-content-name-mismatch` on the cards' `aria-label`; the cards are now named by their content.
- **Reverse proofs:** 21 defects introduced on purpose; all are caught by a failing test (`~/PTA/visual-v2-evidence/d3-reverse.log`, `d3-review-reverse.log`).
  - Unit: seller and CNPJ swapped, a missing available amount shown as zero, a card opening the full page, focus not returning, closing losing the search, the list behind stealing focus, Escape not closing, wrong 80% and 100% thresholds, the meter growing by `width`, no "Sem limite", Escape closing the sheet with the dialog, the backdrop not closing, a new-tab click remembering the card.
  - e2e: underlined cards, extra blur on the sheet, a blurred backdrop, the sheet sliding with reduced motion, the profile columns following the window instead of the sheet, the sheet rendered without a portal.
  - Missed at first, then fixed:
    - The sheet sliding with reduced motion: the check ran after the 0.32 s slide had ended. A new test reads the sheet's animations right after it opens.
    - A blurred backdrop: it still fit the budget of 2 blurred surfaces. The e2e now checks the backdrop has no `backdrop-filter`.
    - The sheet without a portal: the e2e runs with reduced motion, where no entrance `transform` traps the fixed sheet. A test with motion on now checks that the sheet covers the window from its top edge.
- **Review fixes (`citi-review-change`):** 4 findings, all fixed with a failing test first (`Tests 3 failed | 20 passed (23)`), then green:
  - Escape in the call dialog also closed the sheet: only the newest open modal answers the keyboard now (`useModalKeyboard`).
  - The sheet used the blurred overlay: it now has an opaque backdrop.
  - The backdrop click had no scenario: added to the spec and tested.
  - A Ctrl or Cmd click remembered the card and moved focus later: modified clicks are ignored.
- **Manual check found 2 more defects, fixed with a failing e2e first:**
  - On a real screen the sheet was trapped under the top bar: the page's entrance `transform` became its containing block. The sheet now renders in a portal on `body`.
  - The profile kept two columns inside the narrow sheet, so the CNPJ ran into the next field. The profile now picks its columns by its own width (container query `@3xl`), so the full page at 1100 px keeps two columns and the sheet stacks.

### Gates

- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 819 passed (819)`; `openspec validate --all --strict` `Totals: 23 passed, 0 failed (23 items)`.
- `pnpm build`: exit 0.
- `pnpm test:coverage`: `Tests 819 passed (819)`; all files `95.78` statements, `88.1` branches, `97.6` functions, `96.49` lines.
- `pnpm test:datetime-timezones`: `Tests 7 passed (7)`.
- `pnpm test:e2e`: `75 passed`.

### Manual check

- `vite preview` of the build with a mocked API (12 fictional customers), screenshots at 1280 × 800 and 390 × 844 (`~/PTA/visual-v2-evidence/d3-*.png`).
- CPU throttled, 5 s idle (`~/PTA/visual-v2-perf/measure-customers.mjs`):

  | Screen                          | Frame rate | Slow frames | Layouts | Main thread |
  | ------------------------------- | ---------- | ----------- | ------- | ----------- |
  | `/clientes`, 390 px, CPU 6×     | 60 fps     | 0%          | 0       | 242 ms      |
  | Sheet over the list, 390 px, 6× | 60 fps     | 0%          | 0       | 264 ms      |
  | `/clientes`, desktop, CPU 4×    | 60 fps     | 0%          | 0       | 231 ms      |
  | Sheet over the list, desktop    | 60 fps     | 0%          | 0       | 251 ms      |

- Not checked: Safari, not available on this Linux machine.
- CI is down; every gate ran locally on 2026-12-11.

## Related artifacts

- Proposal: [`openspec/changes/show-customers-as-cards/proposal.md`](../../openspec/changes/show-customers-as-cards/proposal.md)
- Specification: [`customers` delta](../../openspec/changes/show-customers-as-cards/specs/customers/spec.md)
- Design: [`design.md`](../../openspec/changes/show-customers-as-cards/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/show-customers-as-cards/tasks.md)
- ADR: [ADR-0002](../adr/0002-visual-identity-v2.md). No new ADR: the sheet and meter follow its motion and blur budget, and the change adds no dependency, provider, boundary, or contract.

## Usage

Not applicable: the flow is the same (search, open a customer, go back); only where the profile opens changes.

## Implementation notes

- To open another record over its list, follow the same pattern: router state carrying the list's query string, the list rendered `inert` behind a `Sheet`, and `navigate(-1)` to close.
