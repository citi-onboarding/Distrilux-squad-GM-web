## Why

Side by side with the approved prototype, the portal looks duller: the gold, surfaces, and borders differ, controls are flatter, and the sign-in card is plainer. On 2026-12-11 João asked to follow the prototype in everything, with its exact palette and a middle ground for motion. This change does the palette, the base look of the controls, and the sign-in; the other screens follow in later changes.

## What Changes

- The color tokens take the prototype's exact palette (gold `#F6C21A`, background `#060D1B`, surface `#0D1D36`, ink `#EEF3FB`, and the rest), checked for WCAG AA contrast.
- Base look: body text at 15 px; the primary button in the prototype's gold gradient with glow; inputs darker and taller (46 px); KPI labels in the prototype's uppercase label style.
- Sign-in: "DistriLux" larger, spaced, and glowing; "Entrar" in the display face; labels "E-mail" and "Senha" without the instruction sentence; more light streaks on the cables and the floor.
- Cards on every screen take the prototype's translucent surface, highlight, shadow, and line colors; the featured KPI its gold corner.
- The ERP line pulse becomes the prototype's marching current (dashes 10 on 30, glow), fixing scattered dashes.
- Motion budget, middle ground (ADR-0002 amended): at most 8 infinite animations per screen (was 4); the other rules stay.

## Capabilities

### Modified Capabilities

- `design-system`: prototype palette and the motion budget.
- `auth`: the sign-in card texts.

## Impact

- Web only: `src/shared/styles/globals.css`, `Button`, `TextField`/`FormField`, `KpiCard`, the sign-in components, tests, `DESIGN.md`, and ADR-0002.
