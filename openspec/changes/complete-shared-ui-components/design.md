## Context

The base dark navy and electric gold tokens and 21 primitives already exist on `develop`. To support Sprint 2 feature screens (`S2-05`, `S2-07`, `S2-08`) without per-screen duplication, we need:

- explicit semantic spacing tokens in Tailwind 4 (`globals.css`),
- a shared generic `DataTable` component replacing hand-rolled tables such as `ReceivablesSection`,
- standardized `EmptyState` and `LoadingState` components used across route guards and feature screens,
- focus entry/restoration in `Dialog`, and
- full rendering tests for every shared primitive.

## Goals / Non-Goals

**Goals:**

- Declare semantic prototype spacing tokens in `globals.css` (`@theme`) and validate them in `design-tokens.test.ts`.
- Provide domain-independent, typed `DataTable`, `EmptyState`, and `LoadingState` primitives in `src/shared/ui/`.
- Add focus management (enter + restore) to `Dialog` without adding third-party dependencies.
- Refactor `route-guards.tsx`, `ReceivablesSection`, and `DesignSystemShowcasePage` to consume the standardized components.

**Non-Goals:**

- Server-side pagination/sorting or virtualized grids (future enhancement if row counts require it).
- Introducing a third-party table or component library.

## Decisions

### Native semantic `<table>` inside `DataTable`

`DataTable` renders a native `<table>` with `<caption className="sr-only">` and `<th scope="col">` headers inside a responsive overflow wrapper, preserving full screen-reader table navigation and matching the prototype's dark navy header (`bg-surface-header`), subtle row dividers (`border-border-subtle`), and gold left-rail hover (`.ds-row-interactive`). Interactive rows use `tabIndex={0}` and handle `Enter` and `Space` keys so keyboard users get identical behavior and a visible 2 px gold `:focus-visible` indicator.

### Shared `EmptyState` and `LoadingState` with explicit layout variants

- `EmptyState` offers `variant="card"` (centered dark navy card for empty pages/queues) and `variant="inline"` (dashed elevated surface for empty filtered tables or drafts).
- `LoadingState` offers `variant="page"` (full-canvas centered loader for route/session guards), `variant="section"` (dark navy card with `Spinner`, message, and reduced-motion-safe `.ds-skeleton` bars), and `variant="inline"` (compact row).

### Zero-dependency focus management and Tab trapping in `Dialog`

On open, `Dialog` stores `document.activeElement`, focuses the dialog panel (`tabIndex={-1}`) so keyboard navigation starts inside the modal, traps `Tab` and `Shift+Tab` between the first and last focusable controls inside the panel, and restores focus to the saved element on unmount/close. `onClose` is stored in a ref (`onCloseRef`) so the focus effect only depends on `[open]` and never resets focus to the dialog container when parent components re-render on controlled field input changes.

### Screen-reader guidance for navigable `DataTable` rows (S2-07 note)

When a future screen (such as the S2-07 customer list) navigates from a table row to a detail view, prefer placing an explicit `<Link>` inside the primary cell (for example, the customer name) so screen readers announce the full row content and link semantics natively, keeping row-level `onClick` strictly as a pointer shortcut rather than relying on `tabIndex={0}` + `aria-label` on `<tr>`.

## Risks / Trade-offs

- [Simple native modal focus management vs full focus trap library] → Covers open/close focus entry, stable focus during controlled-input re-renders, `Tab`/`Shift+Tab` wrapping, restoration, and `Escape` cleanly without adding dependencies; Radix Dialog remains the documented path (ADR-0001) if nested modals are ever needed.
