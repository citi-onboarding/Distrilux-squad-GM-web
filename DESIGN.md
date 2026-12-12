# DistriLux Design System

The visual and interaction standard of the DistriLux portal (`pta-web`) and app (`pta-mobile`), derived from the DistriLux navigable web portal reference (`Portal web · navegável`). This file is the specification; the decisions behind it are [ADR 0001](docs/adr/0001-design-system.md) and, for the visual v2 typefaces, brand mark, and motion performance budget, [ADR 0002](docs/adr/0002-visual-identity-v2.md).

- **Web:** tokens and theme utilities in [`pta-web/src/shared/styles/globals.css`](src/shared/styles/globals.css), primitives in [`pta-web/src/shared/ui`](src/shared/ui).
- **App:** tokens in [`pta-mobile/src/styles/tokens.json`](https://github.com/citi-onboarding/Distrilux-squad-GM-mobile/blob/develop/src/styles/tokens.json), shared primitives in [`pta-mobile/src/shared/components`](https://github.com/citi-onboarding/Distrilux-squad-GM-mobile/tree/develop/src/shared/components); see [Use in the app](#use-in-the-app).

A visual value that is not in this file does not exist in the DistriLux standard. To add or change a design token, edit this file first, then update both projects in the same change.

## Principles

1. **Dark-first electrical identity.** Deep navy canvases (`#081428`) paired with electric gold (`#F2B705`) highlights reflect DistriLux's electrical distribution brand while reducing glare during dense operational sessions.
2. **Data first.** Screens are work tools for sales, finance, and management. Hierarchy comes from condensed display numerals, clear uppercase kickers, and structured spacing — color reinforces priority and status without visual noise.
3. **Accessible by construction.** Every documented color pair meets WCAG 2.1 AA (`>= 4.5:1` for text, `>= 3:1` for control boundaries and focus), every field has a visible associated label, status is always written in text, keyboard focus is always visible, and animations respect `prefers-reduced-motion`.
4. **One vocabulary, two platforms.** A token or component name means the same thing on the portal and in the app.
5. **Plain Portuguese on screen.** All user-facing interface copy — labels, statuses, messages, helper text, and errors — is always in Brazilian Portuguese (`pt-BR`), in sentence case, with Brazilian formats, matching `<html lang="pt-BR">`. Repository code, identifiers, comments, documentation, and test names remain in English (`AGENTS.md`).

## Color

Dark navy theme (`color-scheme: dark`). Tokens extend Tailwind's standard theme (`@theme` on web, `theme.extend` on mobile), generating utilities directly from the token name: `--color-ink-muted` → `text-ink-muted`, `bg-surface`, `border-border-strong`. Components must use these semantic token utilities instead of raw Tailwind palette classes (such as `slate-*`, `zinc-*`, or `amber-*`).

### Canvases and surfaces

| Token              | Hex       | Use                                                                   |
| ------------------ | --------- | --------------------------------------------------------------------- |
| `background`       | `#081428` | Primary page canvas base (with ambient radial glow and dot grid)      |
| `background-deep`  | `#050C18` | Sidebar footer/base, sign-in scene backdrop, dark action button       |
| `surface`          | `#0B1C35` | Card surface base (topped with subtle blue highlight gradient on web) |
| `surface-input`    | `#0A1A31` | Text inputs, selects, and textareas                                   |
| `surface-elevated` | `#0E213D` | Menus, dropdowns, segmented controls, toasts, upload dropzones        |
| `surface-muted`    | `#12294A` | Secondary buttons, table total rows, stat tiles, inline code blocks   |
| `surface-hover`    | `#173459` | Hover background for secondary buttons and interactive neutral panels |
| `surface-track`    | `#1B3354` | Progress bar tracks, PDF preview frame, secondary stat tiles          |
| `surface-header`   | `#071328` | Table header bar, calculated highlight strips                         |

### Ink (text)

| Token           | Hex       | Use                                                                      |
| --------------- | --------- | ------------------------------------------------------------------------ |
| `ink`           | `#EAF0F8` | Primary body text, table cells, standard values                          |
| `ink-strong`    | `#FFFFFF` | Page titles (`h1`), KPI values, modal headings, active navigation/tabs   |
| `ink-secondary` | `#C5D0E0` | Secondary body copy, neutral badge text, quoted justifications           |
| `ink-muted`     | `#93A4BD` | Field labels, helper text, secondary metadata, timestamps                |
| `ink-subtle`    | `#8FA0B8` | Uppercase section kickers, table column headers, input placeholders      |
| `ink-inverse`   | `#0D2240` | Bold text and icons on `brand`, `brand-hover`, and `danger-dot` surfaces |

### Borders

| Token             | Hex       | Use                                                                        |
| ----------------- | --------- | -------------------------------------------------------------------------- |
| `border`          | `#1F3A5F` | Card outlines, tab bottom rule, segmented control frame, table header rule |
| `border-subtle`   | `#16304F` | Table row dividers, topbar and sidebar hairlines                           |
| `border-elevated` | `#2A4A75` | Modal cards, emphasized credit/decision cards, timeline rail               |
| `border-hover`    | `#3D5F8F` | Hover outline on secondary interactive surfaces                            |
| `border-strong`   | `#5F7495` | Input, select, textarea, and button borders (WCAG 1.4.11 AA `>= 3:1`)      |

### Brand (electric gold) and accent (electric blue)

| Token          | Hex       | Use                                                                              |
| -------------- | --------- | -------------------------------------------------------------------------------- |
| `brand`        | `#F2B705` | Primary action fill, brand mark, links, active nav/tab indicator, **focus ring** |
| `brand-hover`  | `#FFC928` | Primary button hover fill                                                        |
| `brand-light`  | `#FFD24A` | Link hover text                                                                  |
| `brand-subtle` | `#2E2710` | Subtle gold tint surface for highlighted pills                                   |
| `accent`       | `#3D7BE0` | Primary chart series and horizontal progress bar fills                           |
| `accent-light` | `#4C8DFF` | Secondary chart series                                                           |
| `info`         | `#9CC0FF` | Informational status text, badges, banners, and secondary action links           |
| `info-subtle`  | `#14325E` | Informational badge, banner, icon tile, and user avatar background               |

### Status

Each status pairs a luminous foreground for text and icons with a deep tinted surface and a vibrant indicator dot. Status is always accompanied by a written Portuguese label.

| Token             | Hex       | Use                                                                  |
| ----------------- | --------- | -------------------------------------------------------------------- |
| `success`         | `#6EE7B0` | Positive status text (e.g. "Ativo", "Pago", "Enviado ao ERP", "OK")  |
| `success-dot`     | `#34D399` | Live sync pulsing dot, timeline node, confirmation check icon        |
| `success-subtle`  | `#103A2C` | Positive badge, banner, sync pill, and stat tile background          |
| `warning`         | `#FFC94D` | Attention status text (e.g. "Em aberto", "Aguardando financeiro")    |
| `warning-dot`     | `#F5A524` | Attention dot, over-limit progress bar fill, warning timeline node   |
| `warning-subtle`  | `#3A2A08` | Attention badge, banner, offline sync pill, and stat tile background |
| `warning-surface` | `#221A08` | Elevated warning callout card surface (credit block, churn alert)    |
| `warning-border`  | `#7A5A12` | Decorative warning callout card border                               |
| `danger`          | `#FF9A8F` | Negative status text and validation errors ("Vencido", "Bloqueado")  |
| `danger-dot`      | `#F87171` | Destructive button fill, invalid input border, error timeline node   |
| `danger-subtle`   | `#3A1518` | Negative badge, banner, and denied-access icon background            |
| `danger-input`    | `#2A1215` | Invalid input field surface                                          |

### Document preview (paper exception)

| Token       | Hex       | Use                                                    |
| ----------- | --------- | ------------------------------------------------------ |
| `paper`     | `#FBFCFD` | Light document/PDF sheet inside document triage review |
| `paper-ink` | `#0F1A2B` | Monospace/serif document text on `paper`               |

### Contrast guarantees

Every pair below is verified automatically by [`pta-web/src/shared/styles/design-tokens.test.ts`](src/shared/styles/design-tokens.test.ts). Text requires at least `4.5:1` (WCAG 1.4.3); control boundaries and focus indicators require at least `3:1` (WCAG 1.4.11).

| Foreground      | Background                                                                                                              | Ratio                                                 | Minimum |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------- |
| `ink`           | `background` / `background-deep` / `surface` / `surface-input` / `surface-elevated` / `surface-muted` / `surface-hover` | 16.05 / 17.08 / 14.87 / 15.20 / 14.05 / 12.71 / 10.96 | 4.5     |
| `ink-strong`    | `background` / `background-deep` / `surface` / `surface-elevated` / `surface-muted`                                     | 18.40 / 19.59 / 17.05 / 16.11 / 14.57                 | 4.5     |
| `ink-secondary` | `background` / `surface` / `surface-elevated` / `surface-muted`                                                         | 11.81 / 10.94 / 10.34 / 9.34                          | 4.5     |
| `ink-muted`     | `background` / `surface` / `surface-elevated` / `surface-muted`                                                         | 7.26 / 6.73 / 6.36 / 5.75                             | 4.5     |
| `ink-subtle`    | `background` / `surface` / `surface-header` / `surface-input` / `surface-muted`                                         | 6.91 / 6.40 / 6.96 / 6.55 / 5.47                      | 4.5     |
| `brand`         | `background` / `background-deep` / `surface` / `surface-muted` / `brand-subtle`                                         | 10.12 / 10.77 / 9.38 / 8.01 / 8.17                    | 4.5     |
| `brand-light`   | `background` / `surface`                                                                                                | 12.77 / 11.83                                         | 4.5     |
| `ink-inverse`   | `brand` / `brand-hover` / `danger-dot`                                                                                  | 8.75 / 10.33 / 5.75                                   | 4.5     |
| `info`          | `surface` / `info-subtle`                                                                                               | 9.25 / 6.92                                           | 4.5     |
| `success`       | `surface` / `success-subtle`                                                                                            | 11.14 / 8.25                                          | 4.5     |
| `warning`       | `surface` / `warning-subtle` / `warning-surface`                                                                        | 11.13 / 9.05 / 11.25                                  | 4.5     |
| `danger`        | `surface` / `danger-subtle` / `danger-input`                                                                            | 8.34 / 7.90 / 8.59                                    | 4.5     |
| `paper-ink`     | `paper`                                                                                                                 | 17.00                                                 | 4.5     |
| `border-strong` | `background` / `surface` / `surface-input` / `surface-muted`                                                            | 3.87 / 3.59 / 3.67 / 3.06                             | 3       |
| `brand` (focus) | `background` / `surface` / `surface-input`                                                                              | 10.12 / 9.38 / 9.59                                   | 3       |
| `danger-dot`    | `danger-input` / `surface`                                                                                              | 6.35 / 6.16                                           | 3       |

## Typography

**Typefaces:**

- **UI sans (`--font-sans`):** `Manrope Variable` (weights 200–800), self-hosted via `@fontsource-variable/manrope` on web, falling back to `ui-sans-serif, system-ui, sans-serif`. The app still uses `Barlow` (`@expo-google-fonts/barlow`) until its own visual v2 change.
- **Display & numeric (`--font-display`):** `Saira Variable` (weights 100–900, width axis 50–125%), self-hosted via `@fontsource-variable/saira/wdth.css` on web and set at 92% width (`--font-display--font-variation-settings: "wdth" 92`, as in the prototype), falling back to `Manrope Variable`, used for hero titles, page `h1` headings, KPI figures, and tabular currency/metrics (`.num`).
- **Monospace (`--font-mono`):** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`, used for codes (`C0031`, `P00014`, `#1042`), CNPJs, ERP numbers, and document filenames.

| Role                      | Size / line height   | Weight  | Family    | Web classes                                                                    |
| ------------------------- | -------------------- | ------- | --------- | ------------------------------------------------------------------------------ |
| Page title (`h1`)         | 36 / 38 px (28px sm) | 700     | `Saira`   | `font-display text-[28px] sm:text-4xl leading-tight font-bold text-ink-strong` |
| KPI value                 | 36–40 / 40 px        | 700     | `Saira`   | `font-display text-4xl font-bold tabular-nums`                                 |
| Modal / card title (`h2`) | 20–22 / 28 px        | 700     | `Manrope` | `text-xl font-bold text-ink-strong`                                            |
| Section kicker            | 12 / 16 px           | 700     | `Manrope` | `text-xs font-bold uppercase tracking-[0.07em] text-ink-subtle`                |
| Body and table cells      | 14 / 20 px           | 400     | `Manrope` | `text-sm text-ink`                                                             |
| Numeric / currency value  | 14–18 / 22 px        | 600–700 | `Saira`   | `font-display font-semibold tabular-nums`                                      |
| Field label               | 12.5–13 / 18 px      | 600     | `Manrope` | `text-[13px] font-semibold text-ink-muted`                                     |
| Table column header       | 11.5–12 / 16 px      | 700     | `Manrope` | `text-xs font-bold uppercase tracking-[0.06em] text-ink-subtle`                |
| Badge / chip              | 12.5 / 16 px         | 600     | `Manrope` | `text-xs font-semibold`                                                        |
| Secondary / helper text   | 13 / 18 px           | 400     | `Manrope` | `text-[13px] text-ink-muted`                                                   |
| Monospace identifier      | 12.5 / 18 px         | 400–600 | Monospace | `font-mono text-[12.5px]`                                                      |

- One page title (`h1`) per screen; section titles are `h2`. Do not skip heading levels.
- Money and other numeric columns use `font-display tabular-nums` and are right-aligned.
- Headings use `text-wrap: balance`.

## Spacing, layout, elevation, and motion

Base unit: 4 px (Tailwind spacing scale). Prototype layout and rhythm values are declared as semantic spacing tokens in Tailwind 4 (`--spacing-*` in `pta-web/src/shared/styles/globals.css`) and mirrored in `pta-mobile/src/styles/tokens.json` (`spacing`):

| Token                 | Value         | Context                                        |
| --------------------- | ------------- | ---------------------------------------------- |
| `spacing-page-x-sm`   | 16 px         | Mobile page horizontal padding                 |
| `spacing-page-x`      | 32 px         | Desktop page horizontal padding                |
| `spacing-page-y`      | 28 px         | Page top padding                               |
| `spacing-page-bottom` | 64 px         | Page bottom padding                            |
| `spacing-section`     | 24 px         | Gap between sections and cards                 |
| `spacing-card`        | 20 px         | Standard card padding                          |
| `spacing-card-lg`     | 24 px         | Large card padding                             |
| `spacing-field`       | 16 px         | Gap between form fields                        |
| `spacing-sidebar`     | 248 px        | Desktop sidebar width (web)                    |
| `spacing-topbar`      | 64 px         | Sticky topbar minimum height (web)             |
| `spacing-content-max` | 1360 px       | Page content max width (web)                   |
| `spacing-control`     | 40 px / 48 dp | Minimum interactive control height (web / app) |

### Radius scale

| Token         | Value  | Use                                                    |
| ------------- | ------ | ------------------------------------------------------ |
| `radius-xs`   | 4 px   | Inline code tags, chart bar tops                       |
| `radius-sm`   | 6 px   | Segmented control active pill, compact pills           |
| `radius-md`   | 12 px  | Buttons, inputs, selects, textareas, nav links, tiles  |
| `radius-lg`   | 16 px  | Banners, toasts, document preview frame                |
| `radius-xl`   | 22 px  | Cards, upload dropzones                                |
| `radius-full` | 9999px | Badges/chips, progress bars, avatars, live status pill |

### Atmospheric surfaces and elevation

- **Ambient canvas (`.ds-canvas`):** Deep navy `#081428` layered with subtle top-right electric gold radial glow (`rgba(242,183,5,.10)`), bottom-left electric blue glow (`rgba(61,123,224,.12)`), and a 28 px subtle dot pattern (`rgba(140,175,225,.10)`).
- **Card surface (`.ds-card`):** `linear-gradient(180deg, rgba(28,78,156,.20), rgba(28,78,156,.05)), #0B1C35`, 1 px `border`, `radius-xl`, top inner edge highlight `inset 0 1px 0 rgba(255,255,255,.04)`, and elevation shadow `0 12px 32px rgba(0,0,0,.25)`.
- **Featured KPI (`.ds-kpi-featured`):** Radial gold glow at top-right, deep navy gradient `#12305A → #0A1A33`, gold accent border, and luminous gold value.
- **Glass surface (`.ds-glass`):** Frosted translucent gradient card with `backdrop-filter: blur(10px)` for spotlight overlays (`Card variant="glass"`). The sign-in card no longer uses it: it sits over moving cables, so it is almost opaque (`.ds-sign-in-panel`).
- **Sticky topbar (`.ds-topbar`):** Translucent navy `rgba(8,20,40,.72)` with `backdrop-filter: blur(12px)` and `border-subtle` bottom hairline.
- **Modal overlay (`.ds-overlay`):** Deep navy veil `rgba(3,8,18,.66)` with `backdrop-filter: blur(6px)`.

### Focus and motion

- **Global focus indicator:** Every interactive element shows, on keyboard focus (`:focus-visible`), a **2 px solid `brand` (`#F2B705`) outline with a 2 px offset**. Text inputs, selects, and textareas also highlight their border in `brand` with a subtle gold glow ring. Components must never remove the keyboard outline.
- **Motion:** Subtle fade-up screen entrance (`450ms`), 800 ms spinner rotation, 2 s live pulse dot (`ping`), and a 1.6 s skeleton sheen. All animations disable automatically under `@media (prefers-reduced-motion: reduce)`: nothing animates and content shows in its final state.

### Motion performance

Every animation must stay smooth on a slow phone (DevTools CPU 6× slower at 390 px). The rules, from [ADR 0002](docs/adr/0002-visual-identity-v2.md):

1. Keyframes change only `transform` and `opacity`; `stroke-dashoffset` is allowed for SVG strokes. A sheen or a moving light is its own layer (`::after` or an element) moved by `transform`, never a moving `background-position`, `top`, `left`, `width`, or `box-shadow`.
2. An idle screen does no layout work.
3. At most 4 infinite animations run on a screen. Static glows (`box-shadow`, `drop-shadow`) are free; blinking is reserved for something happening.
4. At most 2 visible surfaces use `backdrop-filter`, never list items and never over an animated area, with an opaque fallback under `@supports not (backdrop-filter: blur(1px))`.
5. Decorative infinite animations (cables, pulses, sparks) pause when off screen (`IntersectionObserver`) or when the tab is hidden: wrap the scene with `usePauseWhenHidden(ref)` (`src/shared/lib/motion`), which sets `data-motion="paused"` on it, and a global rule pauses every animation inside. The shared status indicators (spinner, skeleton sheen, live sync dot) are exempt: they are small, move only by `transform` and `opacity` on the compositor, and the spinner and the skeleton last only while something loads.
6. Pointer-following effects run only under `(hover: hover) and (pointer: fine)`, update at most once per frame with `requestAnimationFrame`, and move by `transform`.
7. Counters use `requestAnimationFrame`, last at most 800 ms, use `tabular-nums`, and expose only the final value to assistive technologies.
8. `will-change` is set only while an animation runs.
9. Animation never delays using the screen: controls work while it runs.

**Sign-in scene** (`AuthScreenLayout`, change `energize-sign-in-screen`): the power grid at night (`PowerGridScene`), with one card in the center and a cable down to it.

- **Motion:**
  - A pulse runs down the cable to the card (`translateY`).
  - The mark lights up when the pulse arrives, about 1.3 s in: a lamp flicker by opacity between a dim and a lit layer, a spark burst, and a halo.
  - The halo then breathes every 7 s.
  - A gold light runs once around the card's border.
  - Two cable pulses (`stroke-dashoffset`) keep the grid alive.
- **Budget:** 4 infinite animations in all.
- **Card:** almost opaque, with no blur, because it sits over moving cables.
- **Reduced motion:** the mark shows already lit, and nothing moves.
- **Form:** it works from the first frame.

**Customer cards** (`CustomerCards`, change `show-customers-as-cards`): the `/clientes` list is a grid of cards (one column on phones, two from `md`, three from `xl`), each a single link without underline: initials, legal name, code, city and state, status, available credit, and CNPJ (seller) or seller name. A card opens the profile in a `Sheet` over the list at `/clientes/:code`; a direct link shows the full page. The profile's credit card has a `CreditMeter`: the share of the limit in use, blue, amber from 80%, red from 100%, filled by `scaleX`.

**Triage board** (`TriageBoard`, change `show-triage-breaker-board`): while a PDF is read, the drop area gives way to a breaker board: the document, four breakers ("Lendo o PDF", "Classificando", "Procurando o cliente", "Casando os produtos"), a timer, and the reading sentence; a reassuring sentence from 30 s. The API answers once, so every breaker works until then (never fake progress) and all trip on a failure, with "Tentar de novo" and "Montar o pedido à mão". Motion: one infinite animation, the light on the busbar (`translateX`); LEDs glow without blinking; levers drop by `transform`; it pauses when hidden. The timer costs one layout per second while the board works.

**ERP lines** (`SyncCables` and `CooldownRing`, change `show-sync-cables`): on the Synchronization screen, one cable per resource of the status API between an "ERP" and a "Portal" node, with its state in text ("Em dia", "Desatualizado", "Nunca sincronizado", "ERP indisponível") and its last success time. Cables are static: lit (ok), dashed amber (stale or never), dashed red (ERP down). Only while a manual run is pending does a pulse run on each cable (`stroke-dashoffset`). After a 429 with `retryAfterAt`, "Sincronizar agora" stays disabled with a ring emptying by `stroke-dashoffset` (once per second) and "Liberado às HH:MM". The e2e counter leaves out the indicators ADR-0002 exempts (`ds-spin`, `ds-shimmer`, `ds-ping`).

**Polish** (change `polish-visual-v2-motion`): figures count up with `CountUpNumber` (rAF, at most 800 ms, final value for screen readers); `ProgressBar` fills by `scaleX` and grows once; `Timeline` reveals its entries 80 ms apart, once; `Toast` carries the bolt tile and slides in; `EmptyState` shows a static bolt (`BoltIcon`) by default. None of them loops.

**Checks:** `src/shared/styles/design-tokens.test.ts` rejects any other property in a `@keyframes` block and any blurred surface without its `@supports not` fallback, and `e2e/visual-identity.spec.ts` measures, per screen, idle layout (CDP `LayoutCount`), running infinite animations, blurred surfaces, and reduced motion. Each change that adds a screen or an animation adds that screen to the e2e spec and records the manual 6× CPU check in its change summary.

## Components

All primitives below are implemented in [`pta-web/src/shared/ui`](src/shared/ui) and tested with Vitest + Testing Library.

- **BrandMark (`brand-mark.tsx`):** The official plug-and-bolt mark (visual v2.2: the D is a plug with two pins, the L is a bolt) in `brand` gold with a static gold glow, decorative (`aria-hidden`), paired with the "DistriLux" wordmark in `Saira` and an optional subtitle. The browser tab icon is the seal `public/favicon.svg` (the mark on a rounded navy square with a gold border).
- **PowerGridScene (`power-grid-scene.tsx`):** Decorative SVG of the power grid at night (poles with insulators, three sagging cables, a perspective floor), a horizon glow, and a vignette, with two cable pulses. Used by the sign-in screens.
- **AppShell (`app-shell.tsx`):** Responsive portal layout combining the deep-navy gradient sidebar (brand mark, navigation links with a glowing gold left bar on the current item (`.ds-nav-active::before`, static) and badge counters, user identity footer with logout button), frosted sticky topbar (date + `SyncStatus`), optional offline ERP warning banner, and `max-w-[1360px]` `<main>` container.
- **PageHeader (`page-header.tsx`):** Optional gold back action, `Saira` `<h1>` page title, inline status badge/subtitle metadata, and right-aligned action cluster.
- **Button (`button.tsx`):** Variants `primary` (`brand` gold fill + `ink-inverse` bold text + hover glow), `secondary` (`surface-muted` fill + `border-strong` outline + `ink`), `ghost` (transparent + `brand` gold text), `dark` (`background-deep` fill + `border-strong` + `ink-strong`), and `danger` (`danger-dot` fill + `ink-inverse` bold text). Sizes `sm` (`32px`), `md` (`40px`), `lg` (`46px`). Supports `loading` with inline `Spinner` and accessible `aria-busy`.
- **Card (`card.tsx`):** Titled `<section>` (`aria-labelledby`) with gradient card surface, optional uppercase kicker or bold heading, optional description, and variants `default`, `elevated` (2 px `border-elevated`), `warning` (`warning-surface` + `warning-border`), `glass`, and `flush` (edge-to-edge tables).
- **KpiCard (`kpi-card.tsx`):** Metric card with corner radial glow, label, large `Saira` tabular value, optional supporting text/delta, `featured` gold-glow highlight mode, and optional clickable `<button>` mode.
- **Badge (`badge.tsx`):** Pill status chip (`radius-full`, height 24 px, 12.5 px semibold text, subtle tinted fill + 1 px inset border) with a lit LED: a 6 px dot in the tone's color with a static glow, hidden from assistive technologies, before the text. The status is always written. Tones: `neutral`, `info`, `success`, `warning`, `danger`.
- **Banner (`banner.tsx`):** Full-width contextual alert or notice (`radius-lg`, icon slot, body copy, optional trailing action). Tones: `neutral`, `info`, `success`, `warning`, `danger`. Uses `role="alert"` for error/warning alerts and `role="status"` for informational notices.
- **DescriptionList (`description-list.tsx`):** Read-only labelled key/value grid (`<dl>`, `<dt>`, `<dd>`). Labels in `ink-muted`, values in `ink`, optional `numeric` (`font-display tabular-nums`) or `mono` (`font-mono`), rendering `"—"` for absent values.
- **FormField, TextField, SelectField, TextareaField (`form-field.tsx`, `text-field.tsx`, `select-field.tsx`, `textarea-field.tsx`):** Always-visible associated `<label>`, `(obrigatório)` indicator in label text, dark `surface-input` control with `border-strong`, `min-h-10`, `radius-md`, `aria-describedby` helper and error linkage, and `aria-invalid="true"` + `danger-input` / `danger-dot` visual error state.
- **ProgressBar (`progress-bar.tsx`):** Accessible `role="progressbar"` on `surface-track` pill with animated fill (`accent`, `brand`, `success`, `warning`, `danger`).
- **Tabs (`tabs.tsx`):** Horizontal `role="tablist"` with active gold bottom underline (`brand`) and keyboard arrow navigation.
- **SegmentedControl (`segmented-control.tsx`):** Compact `surface-elevated` pill switcher with active gold (`brand` / `ink-inverse`) selection.
- **Spinner (`spinner.tsx`):** Circular animated indicator inheriting current text color.
- **SyncStatus (`sync-status.tsx`):** Live pulsing dot pill showing ERP online (`success-subtle` / `success`) or offline (`warning-subtle` / `warning`) state with last sync timestamp.
- **Timeline (`timeline.tsx`):** Vertical status history list with glowing tone dots and gradient connector line.
- **Dialog (`dialog.tsx`):** Accessible modal (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus entry on open, stable focus during controlled-input re-renders, `Tab`/`Shift+Tab` focus trap, focus restoration on close, `Escape` and backdrop dismiss) over a blurred navy overlay.
- **Sheet (`sheet.tsx`):** Modal side panel (`role="dialog"`, `aria-modal="true"`, named by `label`) fixed to the right, full width under 640 px, opaque, sliding in by `transform`. It shares `Escape` and the focus trap with `Dialog` (`use-modal-keyboard.ts`) and has a labelled close button. Used for the customer profile over the list.
- **Toast (`toast.tsx`):** Floating bottom-center gold-bordered status toast (`role="status"`).
- **DataTable (`data-table.tsx`):** Shared domain-independent semantic `<table>` with `<caption className="sr-only">`, `<th scope="col">` uppercase headers on `surface-header` (`#071328`), `border-subtle` row dividers, gold left accent hover on interactive rows, `font-mono` and right-aligned `font-display tabular-nums` column tones, polite `role="status"` count announcement, built-in `LoadingState`, and built-in `EmptyState`. For detail-navigation tables (e.g., S2-07 customer list), prefer placing an accessible link in the primary cell and using row click as a pointer shortcut.
- **EmptyState (`empty-state.tsx`):** Standardized empty state used across all screens and tables. Variants `card` (full dark navy card with icon medallion, title, description, and optional CTA) and `inline` (dashed dark navy elevated container for empty filtered lists or order drafts).
- **LoadingState (`loading-state.tsx`):** Standardized accessible loading state (`role="status"`, `aria-live="polite"`, `aria-busy="true"`) used across all screens. Variants `page` (full-canvas centered loader, e.g., session check), `section` (dark navy card with `Spinner`, Portuguese message, and optional reduced-motion-safe skeleton rows), and `inline` (compact spinner + text row).

## Content and formats

| Kind          | Format                            | Example              |
| ------------- | --------------------------------- | -------------------- |
| Money         | BRL (`pt-BR`, 2 decimals)         | `R$ 32.750,50`       |
| Date          | `DD/MM/AAAA` (wall-clock, UTC)    | `10/12/2026`         |
| Date and time | `DD/MM/AAAA HH:mm`, Brasília time | `27/11/2026 21:40`   |
| CNPJ          | `00.000.000/0000-00`              | `12.345.678/0001-95` |
| Empty value   | em dash                           | `—`                  |

- Status vocabulary — customer: `"Ativo"`, `"Bloqueado"`, `"Inativo"`; receivable: `"Em aberto"`, `"Vencido"`, `"Pago"`; orders: `"Rascunho"`, `"Enviando"`, `"Enviado ao ERP"`, `"Erro de envio"`, `"Bloqueado por crédito"`, `"Aguardando financeiro"`, `"Aprovado"`, `"Recusado"`.
- Every ERP-backed screen shows `"Última sincronização"` with the date and time of the last successful sync (or live sync pill in the topbar).
- All screen copy is in Brazilian Portuguese, matching `<html lang="pt-BR">`.

## Accessibility checklist

Every screen, before review:

- [ ] Only documented token pairs are used for text; automated contrast test is green.
- [ ] Every input has a visible, associated label; helper and error texts are linked by `aria-describedby`.
- [ ] Status and errors are written in text, never color alone.
- [ ] One `h1`, logical heading order, landmarks (`nav`, `header`, `main`).
- [ ] Everything is reachable and operable by keyboard with a visible 2 px gold focus indicator.
- [ ] Dynamic results (filters, saves, toasts) are announced through a live region.
- [ ] Animations honor `prefers-reduced-motion: reduce`.
- [ ] A Playwright + axe scan (WCAG 2.1 A and AA) of the screen reports no violations.

## Use in the app

**The same standard serves `pta-mobile` at the level of tokens, typography, and interaction rules, without cross-project code imports.**

- [`pta-mobile/src/styles/tokens.json`](https://github.com/citi-onboarding/Distrilux-squad-GM-mobile/blob/develop/src/styles/tokens.json) defines the exact same dark navy + electric gold palette. Its radii (`4 / 6 / 10 / 12 / 14 / 9999 px`), Barlow weights (`400`, `500`, `600`, `700`), and bolt-square mark still follow ADR 0001: the app adopts the visual v2 typefaces, radii, and mark in its own change ([ADR 0002](docs/adr/0002-visual-identity-v2.md), negative consequences).
- `pta-mobile/tailwind.config.js` extends NativeWind with `tokens.json`, producing identical utility names (`bg-background`, `bg-surface`, `bg-brand`, `text-ink`, `text-ink-muted`, `text-ink-inverse`, `border-border-strong`, `bg-success-subtle`, `text-success`, etc.).
- `pta-mobile/app.json` configures dark UI (`"userInterfaceStyle": "dark"`) and dark navy splash/adaptive icon background (`#081428`), matching `SystemUI.setBackgroundColorAsync(colors.background)` in `AppProviders`.
- Mobile components (`Button`, `Badge`, `Card`, `Banner`, `ProgressBar`, `EmptyState`, `LoadingState` in `pta-mobile/src/shared/components`) mirror the web anatomy, spacing tokens, and tone names with React Native accessibility props (`accessibilityRole`, `accessibilityLabel`, `accessibilityHint`, `accessibilityState`, `accessibilityLiveRegion`) and minimum touch targets of 48 dp (Android) / 44 pt (iOS).
