## ADDED Requirements

### Requirement: Brand mark and tab icon

The portal SHALL show the DistriLux plug-and-bolt mark next to the name "DistriLux" in the menu of the signed-in screens and in the header of the sign-in screens, and the browser tab SHALL use the DistriLux seal as its icon. The mark MUST be decorative: assistive technologies read the name "DistriLux", not the drawing.

#### Scenario: Menu shows the mark and the name

- **WHEN** a signed-in user opens any portal screen
- **THEN** the menu shows the mark, hidden from assistive technologies, next to "DistriLux" and "Portal de Pedidos"

#### Scenario: Sign-in shows the mark and the name

- **WHEN** a visitor opens `/entrar`
- **THEN** the header shows the mark, hidden from assistive technologies, next to "DistriLux"

#### Scenario: Browser tab icon

- **WHEN** any page of the portal loads
- **THEN** the document declares `/favicon.svg` as its icon and that address answers an SVG image

### Requirement: Self-hosted typefaces

The portal SHALL set headings, figures, and uppercase labels in Saira and running text in Manrope, and MUST load both from its own address, never from an external font service.

#### Scenario: Typefaces are declared

- **WHEN** the global design system stylesheet is inspected
- **THEN** the display font family starts with Saira and the sans-serif font family starts with Manrope

#### Scenario: Display face width

- **WHEN** the global design system stylesheet is inspected
- **THEN** the display face is set at 92% of its normal width

#### Scenario: No request to a font service

- **WHEN** the sign-in page and a signed-in screen load
- **THEN** every font file is requested from the portal's own origin

### Requirement: Status shown with a lit indicator

Every status badge SHALL show a lit dot in its tone before its text. The dot MUST be hidden from assistive technologies, so the status is read from the text alone.

#### Scenario: Badge with lit dot

- **WHEN** a status badge is shown
- **THEN** it shows a dot hidden from assistive technologies, followed by the status text

### Requirement: Animation performance

Animations SHALL stay smooth on slow phones. They MUST:

- change only position, scale, rotation, or opacity, with the dash offset of SVG strokes as the only exception;
- leave an idle screen without layout work;
- run at most 4 infinite animations at once on a screen;
- use a backdrop blur on at most 2 visible surfaces, each turning opaque where blur is unsupported.

#### Scenario: Keyframes animate only cheap properties

- **WHEN** the keyframes of the global design system stylesheet are inspected
- **THEN** each one changes only `transform`, `opacity`, or `stroke-dashoffset`

#### Scenario: Idle screen does no layout work

- **WHEN** the sign-in page or a signed-in screen has finished loading and nothing happens for 2 seconds, with motion allowed
- **THEN** the browser performs no layout during the next 2 seconds

#### Scenario: Few infinite animations

- **WHEN** the sign-in page or a signed-in screen has finished loading, with motion allowed
- **THEN** at most 4 infinite animations are running

#### Scenario: Few blurred surfaces

- **WHEN** the sign-in page or a signed-in screen has finished loading
- **THEN** at most 2 visible elements use a backdrop blur

#### Scenario: Opaque fallback for blurred surfaces

- **WHEN** the global design system stylesheet is inspected
- **THEN** every surface that uses a backdrop blur has an opaque background in a rule that applies only where backdrop blur is unsupported

## MODIFIED Requirements

### Requirement: Reduced motion support

Animated visual feedback (screen transitions, loading spinners, loading skeletons, live sync pulse indicators, and decorative motion) SHALL honor the user's reduced-motion preference. With reduced motion, no animation runs and content appears in its final state.

#### Scenario: Reduced motion media rule is declared

- **WHEN** the global design system stylesheet is inspected
- **THEN** it includes a `prefers-reduced-motion: reduce` rule that disables non-essential animations

#### Scenario: Nothing animates with reduced motion

- **WHEN** a user who prefers reduced motion opens the sign-in page or a signed-in screen
- **THEN** no animation is running once the screen has loaded
