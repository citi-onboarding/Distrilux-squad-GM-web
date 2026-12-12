## Context

`AuthScreenLayout` (features/auth) draws a two-column frame: a marketing column with the page `h1` and the step on the right. Each step renders its own card: `LoginForm` builds its `Card`, and the other steps go through `AuthStepCard`, which adds an eyebrow and focuses the `h2`. `login-page.tsx` wraps each step in `AuthScreenLayout`.

The prototype (`~/Dev/visual-v2`: `index.html` `#login`, `app.js` `buildGrid`, `flows.css` "login v2.3") draws the scene as an SVG with 4 poles, 3 cables, and a 19 + 6 line floor. It runs 44 pulses (halo and core per pulse), a feed pulse that moves `top`, a card border that spins with a `@property` angle, and a logo whose `filter` animates forever. The draft branch `visual/redesign-v2` ported the SVG to `power-grid-background.tsx` with every pulse kept. The scene geometry is reused here; its motion is redone.

## Decisions

### 1. The layout draws the scene and the card

- **`AuthScreenLayout`:**
  - renders `PowerGridScene`, the feed cable, and one card frame;
  - the card frame holds `EnergizedBrandMark` and "DistriLux", then the step;
  - the `h1` stays first in `main`, with `sr-only`.
- **Steps:** `LoginForm` and `AuthStepCard` render only their content: the `h2`, the description, and the form. Each fades in when its step appears.
- **One layout for every step:** `login-page.tsx` wraps every step, the password one included, in `AuthScreenLayout`. React keeps the same scene from step to step, so the mark lit by the first pulse stays lit.
- **Eyebrows:** the `eyebrow` prop is removed.
- **Unchanged:** `AuthStepCard` keeps focusing its heading.

### 2. Scene geometry and pulses

- **`PowerGridScene`** (`shared/ui`):
  - the static SVG of the prototype (poles, insulators, cables, floor), computed once at module load;
  - `aria-hidden`, with `preserveAspectRatio="xMidYMid slice"`;
  - a static horizon glow and vignette.
- **Pulses:** 2 cable pulses, one gold on the main cable and one blue on the upper cable. Each is a single path with `pathLength="100"`, dash `4 96`, and a `stroke-dashoffset` animation of 7 s and 9 s.
  - The prototype's halo stroke is dropped: a second animated path per pulse would break the budget of 4.
  - Pole and floor pulses are dropped.
- **Feed pulse:** a 2 px cable above the card (`overflow: hidden`). A full-height inner layer moves by `translateY(-100%)` → `translateY(0)` in the first 15% of a 7 s loop, then fades. The glowing head sits at the bottom of that layer.

### 3. Mark power-on with opacity only

- **`EnergizedBrandMark`** (features/auth): it reuses the mark drawing exported by `brand-mark.tsx` (`BrandMarkPaths`), so the two never drift apart.
  - a 96 px seal with the mark at 68 px;
  - a dim layer, the mark in a muted slate;
  - a lit layer, the mark in the brand gold with a static `drop-shadow`;
  - a spark group (the prototype's two fans of three strokes at the pins);
  - a halo (radial gradient).
- **Lit layer** (`ds-mark-power`, 2.1 s from 1.3 s, played once): opacity flickers 0 → 1 → 0.15 → 1, then stays at 1.
- **Sparks** (`ds-sparks-burst`): opacity and transform, played once.
- **Halo** (`ds-halo-power`): opacity and scale, played once. Then `ds-halo-breathe` runs every 7 s, an infinite opacity and scale loop.
- **Timing:** the delays match the feed pulse reaching the card (0.3 s + 15% of 7 s ≈ 1.35 s).
- **Reduced motion:** the lit layer and the halo show at their final values and the sparks stay hidden.
- **Main thread:** the `filter` is only on the static lit layer, so its opacity animates on the compositor.

### 4. Card without blur

- **Background:** the card uses an almost opaque navy gradient and no `backdrop-filter`, because it covers moving cables.
- **Border light:** a 1 px frame layer with `overflow: hidden` holds an oversized pseudo-element with a fixed conic gradient. It turns once (`rotate`, 1.6 s) on entry, and the content panel covers it except for the 1 px edge.

### 5. Budget and pausing

- **Infinite animations:** 4 at most (2 cable pulses, the feed pulse, the halo breathe). `stroke-dashoffset` is used on 2 strokes.
- **`usePauseWhenHidden(ref)`** (`shared/lib/motion`): sets `data-motion="paused"` on the scene root when `document.hidden` is true or when an `IntersectionObserver` reports the root off screen. A global rule then pauses every animation inside the root and its pseudo-elements with `animation-play-state: paused`.
  - Without `IntersectionObserver` (tests, old browsers), only the tab state is used.
  - The triage and sync deliveries reuse the hook.
- **Reduced motion:** the global block hides the pulses and stops the feed, the border light, and the mark animations.

### 6. Tests

- **Unit:**
  - the layout (sr-only `h1`, mark hidden from assistive technologies, "DistriLux", no marketing texts);
  - the pause hook while off screen;
  - every step without its eyebrow;
  - the pause hook (hidden tab, off screen, back);
  - the keyframes allowlist from delivery 1.
- **E2E (`e2e/visual-identity.spec.ts`):** the sign-in already runs the idle, infinite, blur, reduced-motion, and axe checks at desktop and 390 px. New cases:
  - the mark lit within 4 s, or from the start with reduced motion;
  - typing in `E-mail` right after load;
  - no running animation after the tab is reported hidden;
  - the mark still lit on the code step after the password step.
  - The tests that need the mark still dim slow every animation 10× through CDP (`Animation.setPlaybackRate`), so a slow CI machine cannot reach the power-on first.

## Rejected alternatives

- **Keep the marketing column beside the scene:** the approved prototype has none, and it would cover the scene on narrow screens.
- **Animate `filter` for the lamp effect, as in the prototype:** it repaints the mark on every frame, forever.
- **Keep every pulse of the draft:** it means 44 infinite animations.
- **Six separate code boxes:** the code step keeps its single "Código de 6 dígitos" field. It already fits the card at 390 px, and splitting it would change the field, its label, and paste behavior. Not needed.

## Risks

- **SVG stroke animation:** it repaints the scene layer on every frame. The e2e and the 6× CPU measurement confirm it causes no layout and stays within budget.
