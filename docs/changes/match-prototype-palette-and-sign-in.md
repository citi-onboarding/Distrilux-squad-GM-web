---
change_id: match-prototype-palette-and-sign-in
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [visual-v2, palette, sign-in, motion]
related_adrs: [ADR-0002]
openspec_change: openspec/changes/match-prototype-palette-and-sign-in/
---

# Prototype palette and sign-in (web, visual v2 delivery 7)

## Objective

Side by side with the approved prototype, the portal looked duller. João asked on 2026-12-11 to follow the prototype in everything, with its exact palette and a middle ground for motion. This change covers the palette, the base look of the controls, and the sign-in. The other screens follow in later changes.

## Change made

- **Palette:** the color tokens take the prototype's values (gold `#F6C21A`, background `#060D1B`, surface `#0D1D36`, ink `#EEF3FB`, accent `#3D8BFF`, status colors, ink on gold `#1A1300`). The favicon and the design system showcase follow.
- **Base controls:**
  - body text at 15 px;
  - the primary button in the prototype's gold gradient with an inner edge and glow;
  - inputs 46 px high, with the prototype's darker fill and 12 px radius (the border keeps the 3:1 token);
  - KPI labels in the prototype's uppercase label style.
- **Sign-in:**
  - "DistriLux" at 24 px, spaced, with a soft gold glow;
  - "Entrar" in the display face at 30 px;
  - labels "E-mail" and "Senha" without "(obrigatório)" (the inputs stay `required`), through a new `showRequiredText` option of `FormField` and `TextField`;
  - the instruction sentence removed;
  - light on all three cables and two streaks on the floor.
- **Cards on every screen** (second pass, same day): `.ds-card` uses the prototype's translucent surface `rgba(13, 29, 54, 0.62)`, its inner highlight, and its shadow, without the blur; borders take the prototype's line colors (`border` `#182439`, `border-elevated` `#2C3C57`); the featured KPI takes the prototype's gold corner.
- **ERP lines as in the prototype** (third pass): `SyncCables` now draws the prototype's grid card: an ERP node with the tower icon and "Fonte de clientes, produtos, preços e títulos", a Portal node with the bolt (lit when every line is up to date, otherwise "N de 3 em dia", "Recebendo dados…" while syncing), and per line the name, the last run's mode chip, "lidos · alterados", the S-shaped line, and an LED with "dados de HH:MM". Two glowing pulses (dash 6 on 94, `pathLength` 100) run every 3.2 s on each up-to-date line; while a manual sync is pending every line charges and the pulses run every 0.8 s. Stale, never-synced, and ERP-down lines are dashed amber or red without pulses. The counts come from the most recent run the API already returns.
- **Motion budget:** ADR-0002 amended to at most 8 infinite animations per screen (was 4); the e2e check follows.

## Resulting behavior

- Every screen uses the prototype's colors.
- The sign-in card matches the prototype: mark, glowing "DistriLux", "Entrar", "E-mail", "Senha", gradient button.
- The sign-in runs 7 infinite animations, idle without layout; with reduced motion the streaks are hidden.

## Impact

- **Screens:** every screen changes color; the sign-in changes texts and look. No route, flow, or message changes.
- **Components:** `FormField` and `TextField` gain `showRequiredText` (default `true`, so other forms keep "(obrigatório)"); `Button`, `Card` and `KpiCard` styles, `SyncCables`, `PowerGridScene`, `LoginForm`, `AuthScreenLayout`.
- **API, environment, dependencies:** none.
- **Risk:** low. Contrast pairs are checked by the token test.

## Validations executed

- Red: `Tests 16 failed | 83 passed (99)` (palette and sign-in texts), then the streak test `Tests 1 failed | 8 passed (9)`.
- Green: `Tests 233 passed (233)` on shared, auth, and tab icon.
- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 862 passed (862)`; OpenSpec `Totals: 27 passed, 0 failed (27 items)`.
- `pnpm build`: exit 0.
- `pnpm test:e2e`: `95 passed`.
- Second pass (cards and ERP line): Red `Tests 6 failed | 118 passed (124)`; Green `Tests 124 passed (124)`; then `pnpm format:check` exit 0, `pnpm verify` `Tests 867 passed (867)` and OpenSpec `27 passed`, `pnpm build` exit 0, `pnpm test:e2e` `95 passed`. The running line was captured at 1280 × 800 (`~/PTA/visual-v2-evidence/d8-sync-flow-*.png`): computed dash `10px, 30px`, animation `ds-cable-pulse` 0.9 s.
- Third pass (ERP lines): Red `Tests 9 failed | 119 passed (128)`; Green `Tests 129 passed (129)`; `pnpm format:check` exit 0, `pnpm verify` `Tests 872 passed (872)` and OpenSpec `27 passed`, `pnpm build` exit 0, `pnpm test:e2e` `95 passed`. Idle sync screen: 6 infinite pulses, within the budget of 8.
- Manual: screenshots of the prototype and the portal sign-in at 1280 × 800 and 390 × 844 (`~/PTA/visual-v2-evidence/cmp-login-*`).
- **Not run yet:** `citi-review-change`, reverse proofs, coverage, timezones, and the CPU 6× check. Planned before the PR.

## Related artifacts

- Proposal: [`proposal.md`](../../openspec/changes/match-prototype-palette-and-sign-in/proposal.md)
- Specifications: [`design-system`](../../openspec/changes/match-prototype-palette-and-sign-in/specs/design-system/spec.md), [`auth`](../../openspec/changes/match-prototype-palette-and-sign-in/specs/auth/spec.md)
- Design: Not applicable (small change, decisions in the proposal).
- Tasks: [`tasks.md`](../../openspec/changes/match-prototype-palette-and-sign-in/tasks.md)
- ADR: [ADR-0002](../adr/0002-visual-identity-v2.md), amended (palette and budget), no new ADR.

## Usage

Not applicable: no flow changes.

## Implementation notes

- Pass `showRequiredText={false}` only where the prototype shows bare labels; keep `required` on the input.
