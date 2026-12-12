## ADDED Requirements

### Requirement: Count-up figures

`CountUpNumber` SHALL show a number counting from zero to its value when it appears, and from the value shown to the new one when the value changes, with `requestAnimationFrame` in at most 800 ms, formatted by the caller, and SHALL expose only the final formatted value to assistive technologies. With reduced motion it SHALL show the final value at once. The commercial panel's week figures SHALL use it.

#### Scenario: Counts to the value

- **WHEN** a figure of R$ 12.345,00 appears
- **THEN** the visible text reaches "R$ 12.345,00" within 800 ms, and the accessible text is "R$ 12.345,00" from the start

#### Scenario: Reduced motion

- **WHEN** reduced motion is requested, also when the value changes
- **THEN** the final value shows at once

### Requirement: Growing bars

`ProgressBar` SHALL fill by `transform: scaleX()`, never by `width`, and grow from zero once when it appears; with reduced motion it SHALL appear filled.

#### Scenario: Bar by transform

- **WHEN** a bar at 40% renders
- **THEN** its fill has `scaleX(0.4)` and no width set

### Requirement: Drawn status trail

`Timeline` SHALL reveal its entries one after another, once, by opacity and `translateY`, each entry delayed by its position; with reduced motion all entries SHALL show at once.

#### Scenario: Staggered entries

- **WHEN** a trail of three entries renders
- **THEN** the entries carry their positions 0, 1, and 2 for the delay, and no infinite animation runs

### Requirement: Toast and empty state with the bolt

`Toast` SHALL show the bolt in a gold tile beside the message and slide in by `transform`. `EmptyState` SHALL show a decorative bolt when no icon is given. Both bolts SHALL be hidden from assistive technologies and static.

#### Scenario: Bolt by default

- **WHEN** an empty state without an icon renders
- **THEN** a decorative bolt shows above the description

#### Scenario: Toast tile

- **WHEN** a toast shows "Ligação registrada."
- **THEN** a decorative bolt tile shows beside it, in a `role="status"` region
