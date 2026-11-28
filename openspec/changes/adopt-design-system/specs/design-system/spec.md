## Purpose

Defines the visual and accessibility guarantees that every portal screen inherits from the design system, so that readability and keyboard use do not depend on each screen getting them right.

## ADDED Requirements

### Requirement: Text contrast

Every text color token SHALL reach a contrast ratio of at least 4.5:1 against every background token it is documented to be used on.

#### Scenario: Text pairs meet WCAG AA

- **WHEN** the contrast ratio is computed for each documented text-on-background token pair
- **THEN** every pair reaches at least 4.5:1

### Requirement: Non-text contrast

The tokens used for input borders and for the keyboard focus indicator SHALL reach a contrast ratio of at least 3:1 against the surfaces they are drawn on.

#### Scenario: Boundaries and focus meet WCAG AA

- **WHEN** the contrast ratio is computed for the input border and the focus indicator against the page background and the card surface
- **THEN** every pair reaches at least 3:1

### Requirement: Visible keyboard focus

Every interactive control SHALL show a visible focus indicator at least 2 pixels thick when it receives focus from the keyboard.

#### Scenario: Focus reaches a field by keyboard

- **WHEN** the user moves focus to a field with the Tab key
- **THEN** the field shows a solid focus indicator at least 2 pixels thick
