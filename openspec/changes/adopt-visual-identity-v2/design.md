## Context

ADR-0001 adopted a dark navy and electric gold design system, set in Barlow and Barlow Semi Condensed, with a lightning-bolt square as the brand mark. The visual v2 prototype (`~/Dev/visual-v2`, approved as version 2.2 on 2026-12-11) keeps the navy and gold. It changes the typefaces, the radii, and the logo, shows status as lit LEDs, and adds a glowing menu indicator.

The prototype also adds many animations, so it was measured with headless Chromium, a 6× slower CPU, and a 390 × 844 screen. The scripts and numbers are in `~/PTA/visual-v2-perf/`:

- **Sign-in, idle:**
  - 44 infinite animations;
  - about 190 ms per second of main-thread layout, style, and paint;
  - 64 layouts in 5 s, most from keyframes that move `top` and `left`.
  - Without the infinite animations, it drops to about 77 ms/s and 1 layout.
- **Triage while reading:** about 140 ms/s.
- **Customer cards under the pointer:** about 70 ms/s of style work, because a pointer handler rewrites custom properties on every event.

Software rasterization hides the real cost of backdrop blur, which is known to be expensive on phone GPUs.

The portal still shows the strip "Ambiente de teste · os dados são de avaliação e podem ser apagados." when built with `VITE_APP_ENVIRONMENT=test` (change `show-test-environment-and-date`, not yet archived).

## Decisions

### 1. Typefaces

`@fontsource-variable/saira` (with the width axis, `wdth.css`) and `@fontsource-variable/manrope` are imported in `src/main.tsx`. The tokens become:

- `--font-display: "Saira Variable", "Manrope Variable", …`;
- `--font-sans: "Manrope Variable", …`;
- `--font-display--font-variation-settings: "wdth" 92`: Tailwind adds it to every `font-display` element, so headings and figures use the prototype's 92% width. This is why the width-axis file (99 kB latin, against 33 kB weight-only) is imported.

`@fontsource/barlow` and `@fontsource/barlow-semi-condensed` leave `package.json`, because nothing uses them anymore. The fonts stay self-hosted, as ADR-0001 required.

### 2. Radii

The radius tokens change:

- `--radius-md`: 10 → 12 px;
- `--radius-lg`: 12 → 16 px;
- `--radius-xl`: 14 → 22 px.

`xs`, `sm`, and `full` stay. The prototype's `10 / 16 / 22 / 28 px` scale maps onto the existing token names, so no component class changes.

### 3. Logo

- **`BrandMark`** draws the approved plug-and-bolt mark, the prototype's `#logo` symbol. The D is a plug with two pins, and the L is a bolt.
  - It is filled with the brand token in place of the prototype's `#f6c21a`.
  - It keeps the prototype's view box offset for optical centering.
  - It is drawn with `aria-hidden`. The visible name "DistriLux" stays as text.
- **`public/favicon.svg`** is the seal: a rounded navy square with a gold border and the mark, linked from `index.html`.
- **Energized logo:** the version with sparks belongs to the sign-in delivery.

### 4. Lit status badges

`Badge` renders a 6 px dot in `currentColor`, with a static glow (`box-shadow`), before its children. The dot is `aria-hidden`, so the text stays the only accessible meaning. It does not blink: blinking is reserved for something happening, and it belongs to later deliveries.

### 5. Menu indicator

`.ds-nav-active` keeps its gold gradient and gains a 3 px gold bar on its left edge with a static glow, as in the prototype. Static means no animation and no cost while idle.

### 6. Removing the test environment strip

`EnvironmentStrip`, its tests, its place in `AppProviders`, and the build variable `VITE_APP_ENVIRONMENT` are removed. The variable is removed from the env schema, `.env.example`, and the README.

- **Kept:** the top bar date of the same change.
- **Archive order:** the delta removes the requirement that `show-test-environment-and-date` added, so that change must be archived first.

### 7. Animation performance rules and their checks

- **Unit test (`design-tokens.test.ts`):** it parses every `@keyframes` in `globals.css` and fails if any changes a property other than `transform`, `opacity`, or `stroke-dashoffset`.
  - `ds-shimmer` moved `background-position`. The skeleton now draws its sheen on `::after`, moved by `translateX`.
- **E2E (`e2e/visual-identity.spec.ts`, Chromium):** runs on `/entrar` and on a signed-in screen, at desktop and 390 px (the menu and the top bar only show on wide screens).
  - **Idle layout:** the CDP `Performance` metric `LayoutCount` does not change over 2 s of idle, with motion allowed. Both readings use one CDP session, because the counter starts at `Performance.enable` on each session.
  - **Infinite animations:** `document.getAnimations()` shows at most 4 running.
  - **Blur:** at most 2 visible elements have a `backdrop-filter`.
  - **Reduced motion:** no animation runs.
  - **Fonts:** every font request goes to the portal's origin.
  - **Logo and strip:** the mark is decorative, `/favicon.svg` is served, and no strip shows.
  - **Accessibility:** the screens pass axe at desktop and 390 px.
- **Blur fallback:** `.ds-glass`, `.ds-topbar`, and `.ds-overlay` get an opaque background under `@supports not (backdrop-filter: blur(1px))`. A unit test fails when a rule with `backdrop-filter` has no entry there.
- **Status indicators:** the spinner, the skeleton sheen, and the live sync dot keep running off screen. They are small and composited, and the first two last only while loading. Pausing applies to the decorative loops of the later deliveries.
- **Reduced motion:** the existing rule also covers the skeleton sheen and any new decorative class.
- **Rule for the later deliveries:** each adds its own screens to these e2e checks.

### 8. Documentation and ADR

- **`DESIGN.md`:** typography, radius scale, brand mark, status badge, and a new "Motion performance" section with the rules.
- **ADR-0002:** replaces the typeface part of ADR-0001 decisions 4 and 5, the radius values of decision 4, and the drawing of the brand mark. It makes the web-first exception to decision 6 and records the animation performance budget, a cross-cutting rule every later screen must follow.
- **Mobile:** the app keeps Barlow until its own change. ADR-0001 decision 6 says token changes start in `DESIGN.md` and reach both clients, so the gap is recorded as a follow-up.

## Rejected alternatives

- **Prototype yellow `#f6c21a`:** it would change the brand token and every contrast pair checked by the token test. Rejected; `#F2B705` stays.
- **Blinking LEDs on every badge:** they cost an infinite animation each, and a list would break the budget of 4. Rejected.
- **Keeping the strip only on Vercel previews:** João asked for the official version without it.
- **Font CDN:** rejected again, as in ADR-0001.

## Risks

- **New radii:** every rounded surface changes size slightly, and an e2e screenshot test, if added later, would need new baselines. There are none today.
- **Variable fonts change text widths:** tables and cards may wrap differently. The e2e runs at 390 px and desktop with axe to catch overflow and contrast.
