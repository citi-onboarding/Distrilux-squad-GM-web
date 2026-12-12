---
change_id: show-triage-breaker-board
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [visual-v2, document-triage, motion]
related_adrs: [ADR-0002]
openspec_change: openspec/changes/show-triage-breaker-board/
---

# Triage breaker board (web, visual v2 delivery 4 of 6)

## Objective

Match the approved visual v2 triage: while the agent reads a PDF the page shows a breaker board, and a failure trips it with clear ways forward, instead of a spinner and a dead-end banner.

## Change made

- **`TriageBoard`** (features/document-triage):
  - the document name (with a drawn page on wide screens);
  - four breakers: "Lendo o PDF", "Classificando", "Procurando o cliente", "Casando os produtos", each stating its state in text;
  - a minutes and seconds timer (decorative, `aria-hidden`), the reading sentence, and a reassuring sentence from 30 s, in a `role="status"` region.
- **No invented progress:** the API answers once, so all breakers work until then and all trip on a failure.
- **Tripped board:** "Disjuntor desarmou", the heading "Não foi possível ler o documento" with the API's sentence, focus on "Tentar de novo" (sends the same file again), "Escolher outro arquivo" (back to the drop area), and "Montar o pedido à mão" (`/pedidos/novo`).
- **`DocumentTriagePage`** keeps the last file and a send counter (a fresh board, timer at 00:00, per send). `UploadArea` no longer shows sending or API failures; it keeps its own refusals (not a PDF, above 10 MB).
- **`Button`** accepts a `ref`.
- **Motion** (`globals.css`): one infinite animation, a light running along the busbar by `translateX`; LEDs glow without blinking; levers drop by `transform`; the board pauses when hidden (`usePauseWhenHidden`); with reduced motion the light is hidden and the levers do not move. No blur.
- **Tests:** `src/app/document-triage.test.tsx` (board, reassurance, trip, retry, timer reset, choose another, refusal), and in `e2e/visual-identity.spec.ts` a "triage board" screen (budget, reduced motion, accessibility, board animations, pause on a hidden tab).
- **Docs:** `DESIGN.md` (triage board).

## Resulting behavior

- Sending a PDF replaces the drop area with the board while the agent reads; the result opens when the API answers, as before.
- After 30 s, the page reassures the seller that nothing is saved or sent without their check.
- A failure trips the board, shows the reason, and offers to try again, choose another file, or build the order by hand.
- A file refused before sending keeps the drop area and its message.

## Impact

- **Screens:** `/importar`. No API, route, or result change.
- **Components:** new `TriageBoard`; changed `DocumentTriagePage`, `UploadArea` (props `sending` and `failure` removed), `Button` (`ref`).
- **API, environment, dependencies:** none.
- **Motion budget:** while the board works, its timer costs one layout per second; it is not an idle screen. The e2e allows at most 3 layouts in 2 s there and exactly one infinite animation on the board.

## Validations executed

- **Red:** `Tests 4 failed | 18 passed (22)` on `src/app/document-triage.test.tsx`.
- **Green:** `Tests 22 passed (22)`, then `Tests 824 passed (824)`; the board e2e `6 passed`.
  - On the way: the first budget run found the timer's layouts (2 in 2 s) and the top bar's live dot counted with the board's animation. The spec now states one layout per second for the timer, and the e2e counts the board's own animations.
  - ESLint refused a `setState` inside an effect to reset the timer; the page remounts the board per send instead (`key`).
- **Reverse proofs:** 14 defects introduced on purpose; all are caught (`~/PTA/visual-v2-evidence/d4-reverse.log`): breakers not saying "desarmou", the plate not changing, the reassurance at 10 s or 60 s, focus not on "Tentar de novo", retry not resending, the manual link elsewhere, the timer not restarting, no board while reading, the wrong file name, blinking LEDs, the busbar moving with reduced motion, no pause on a hidden tab, "Escolher outro arquivo" doing nothing.
  - Missed at first, then fixed: no pause on a hidden tab. A test now hides the tab and checks the board stops.
- **Review fixes (`citi-review-change`):** 2 findings, fixed with a failing test first (`Tests 1 failed | 23 passed (24)`):
  - a file the API refused (400, 413, 415) left the seller with only "Tentar de novo" on the same file: "Escolher outro arquivo" added, with a scenario;
  - the retry scenario did not check the breakers work again: the test now checks it.
  - Observation applied: darker, bolder state text on the light breakers, for contrast.

### Gates

- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 826 passed (826)`; `openspec validate --all --strict` `Totals: 24 passed, 0 failed (24 items)`.
- `pnpm build`: exit 0.
- `pnpm test:coverage`: `Tests 826 passed (826)`; all files `95.82` statements, `88.19` branches, `97.63` functions, `96.52` lines.
- `pnpm test:datetime-timezones`: `Tests 7 passed (7)`.
- `pnpm test:e2e`: `82 passed`.

### Manual check

- `vite preview` of the build with a mocked API that never answers (working) or answers 503 (tripped); screenshots at 1280 × 800 and 390 × 844 (`~/PTA/visual-v2-evidence/d4-*.png`). The drawn page is hidden on narrow screens after this check.
- CPU throttled, 5 s with the board working (`~/PTA/visual-v2-perf/measure-triage.mjs`):

  | Screen                         | Frame rate | Slow frames | Layouts | Main thread | Infinite animations  |
  | ------------------------------ | ---------- | ----------- | ------- | ----------- | -------------------- |
  | Working board, 390 px, CPU 6×  | 60 fps     | 0%          | 5       | 326 ms      | 2 (busbar, live dot) |
  | Working board, desktop, CPU 4× | 60 fps     | 0%          | 5       | 269 ms      | 2 (busbar, live dot) |

  The 5 layouts are the timer, once per second.

- Not checked: Safari, not available on this Linux machine.
- CI is down; every gate ran locally on 2026-12-11.

## Related artifacts

- Proposal: [`openspec/changes/show-triage-breaker-board/proposal.md`](../../openspec/changes/show-triage-breaker-board/proposal.md)
- Specification: [`document-triage` delta](../../openspec/changes/show-triage-breaker-board/specs/document-triage/spec.md)
- Design: [`design.md`](../../openspec/changes/show-triage-breaker-board/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/show-triage-breaker-board/tasks.md)
- ADR: [ADR-0002](../adr/0002-visual-identity-v2.md). No new ADR: the board follows its motion budget; the timer's layout while working is a screen that is not idle, which rule 2 does not cover. No dependency, provider, boundary, or contract changes.

## Usage

Not applicable: sending a document works as before.

## Implementation notes

- A long-running request with no progress from the API shows all its stages working, never a fake sequence.
