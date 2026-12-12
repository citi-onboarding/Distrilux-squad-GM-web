## Why

Visual v2, delivery 2 of 6. The approved prototype (version 2.2) turns the sign-in into the DistriLux power grid at night: power lines on poles, a pulse running down a cable to the card, and the mark lighting up "like a lamp" when the energy arrives. Today the sign-in screens still use the two-column layout, with a marketing column on the left and the step card on the right. Each step card also shows an eyebrow ("Acesso ao portal", "Primeiro acesso", "Verificação em duas etapas") that the prototype dropped.

Delivery 1 (`adopt-visual-identity-v2`) set the animation performance budget. The prototype's sign-in breaks it badly (44 infinite animations, layout on every frame), so this change rebuilds the scene within the budget.

## What Changes

- **Scene:** every sign-in step (password, first-access password, authenticator enrollment, code, recovery codes) shows a full-screen power grid scene with the step card in the center.
  - The scene has poles, sagging cables, and a perspective floor, with a golden glow under the card.
  - A cable comes down from the top to the card, and a pulse runs down it.
- **Mark:** the card opens with the energized DistriLux mark in a seal, above the word "DistriLux". The mark starts dim and lights up when the first pulse reaches the card, with a lamp flicker and a spark burst. A halo then breathes every 7 seconds.
- **Reduced motion:** the mark is lit from the start, and nothing moves.
- **Usable at once:** the form accepts focus and typing from the first frame. The animation never delays sign-in.
- **Removed:** the marketing column (headline, paragraph, three highlights, and "Distribuidora de materiais elétricos") and the eyebrows of the step cards.
  - The page heading "Portal DistriLux: pedidos, crédito e carteira no mesmo lugar." stays for screen readers, visually hidden.
  - The step headings (`h2`), descriptions, fields, buttons, and messages are unchanged.
- **Card:** no backdrop blur, since it sits over moving cables; the background is almost opaque. A golden light runs once around its border on entry.
- **Within the budget:**
  - at most 4 infinite animations: 2 cable pulses, the feed pulse, and the halo;
  - cable pulses use `stroke-dashoffset`, everything else `transform` and `opacity`;
  - every animation of the scene pauses while the tab is hidden or the scene is off screen.

Out of scope: the other screens of visual v2 (deliveries 3 to 6) and the mobile app. Sign-in behavior, messages, and the API contract are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: the Entrar screen layout (scene, card with the mark, page heading for screen readers only).
- `design-system`: the energized sign-in scene and its motion (mark power-on, reduced motion, pausing when hidden).

## Impact

- **Screens:** `/entrar` and its steps. No route, field, button, or message changes. The removed texts are the marketing column and the eyebrows.
- **Components:**
  - `AuthScreenLayout` becomes the scene and draws the card;
  - the steps render only their content;
  - new `PowerGridScene` and `EnergizedBrandMark`;
  - new `usePauseWhenHidden` in `shared/lib/motion`, reused by the triage and sync deliveries.
- **API, environment, dependencies:** none.
