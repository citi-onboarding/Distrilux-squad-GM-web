## ADDED Requirements

### Requirement: Energized sign-in scene

The sign-in screens SHALL show the DistriLux power grid scene: poles, cables, and a floor drawn as decoration, a cable down to the card with a light pulse, and the mark in the card lighting up when the energy arrives. The scene MUST stay within the animation performance budget, MUST never delay the use of the form, and MUST pause while it cannot be seen.

#### Scenario: Mark lights up after the first pulse

- **WHEN** a visitor who allows motion opens `/entrar`
- **THEN** the mark starts dim and is fully lit within 4 seconds

#### Scenario: Mark already lit with reduced motion

- **WHEN** a visitor who prefers reduced motion opens `/entrar`
- **THEN** the mark is fully lit from the start and no part of the scene moves

#### Scenario: Form usable from the first frame

- **WHEN** a visitor who allows motion opens `/entrar` and types right away, while the mark is still dim
- **THEN** the `E-mail` field takes the focus and the typed text

#### Scenario: Scene decoration hidden from assistive technologies

- **WHEN** the sign-in page is inspected with assistive technologies
- **THEN** the poles, cables, pulses, and the mark are not exposed, and the word "DistriLux" is

#### Scenario: Scene pauses while the tab is hidden

- **WHEN** the sign-in tab becomes hidden
- **THEN** no animation of the scene keeps running, and they resume when the tab is visible again

#### Scenario: Scene pauses while off screen

- **WHEN** the scene is scrolled or laid out out of view
- **THEN** its animations are paused, and they resume when it is back in view

#### Scenario: Mark stays lit between steps

- **WHEN** the password step leads to another sign-in step
- **THEN** the scene and the card stay in place and the mark stays lit
