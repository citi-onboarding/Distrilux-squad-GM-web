# design-system Specification

## Purpose

Defines the dark-first visual and accessibility guarantees that every DistriLux portal screen inherits from the design system, ensuring WCAG 2.1 AA readability, keyboard operability, clear status communication, and consistent interactive controls across all features.

## Requirements

### Requirement: Text contrast

Every text color token SHALL reach a contrast ratio of at least 4.5:1 against every dark or paper background token it is documented to be used on.

#### Scenario: Text pairs meet WCAG AA

- **WHEN** the contrast ratio is computed for each documented text-on-background token pair in the dark navy, electric gold, status, and document-preview palettes
- **THEN** every pair reaches at least 4.5:1

### Requirement: Non-text contrast

The tokens used for interactive control borders, validation error borders, and the keyboard focus indicator SHALL reach a contrast ratio of at least 3:1 against the surfaces they are drawn on.

#### Scenario: Boundaries and focus meet WCAG AA

- **WHEN** the contrast ratio is computed for the control border, error border, and focus indicator against page, card, input, and muted surfaces
- **THEN** every pair reaches at least 3:1

### Requirement: Visible keyboard focus

Every interactive control SHALL show a visible solid focus indicator at least 2 pixels thick when it receives focus from the keyboard.

#### Scenario: Focus reaches a field by keyboard

- **WHEN** the user moves focus to a control with the Tab key
- **THEN** the control shows a solid focus indicator at least 2 pixels thick

### Requirement: Accessible interactive controls and overlays

Interactive design system controls — actions, text/select/textarea fields, tabs, segmented switches, progress indicators, status banners, toasts, and modal dialogs — SHALL expose appropriate semantic roles, accessible names, live announcements, and keyboard operability.

#### Scenario: Modal dialog opens and closes by keyboard

- **WHEN** a modal dialog is open and the user presses the Escape key
- **THEN** the dialog announces itself with modal semantics and closes

#### Scenario: Tabs switch visible panels

- **WHEN** the user activates another tab in a tablist
- **THEN** the newly selected tab reflects its selected state and displays the associated content

#### Scenario: Status feedback is conveyed in text

- **WHEN** a status badge, alert banner, ERP sync pill, or toast is shown
- **THEN** the status meaning is readable in Brazilian Portuguese text and not conveyed by color alone

### Requirement: Reduced motion support

Animated visual feedback (screen transitions, loading spinners, and live sync pulse indicators) SHALL honor the user's reduced-motion preference.

#### Scenario: Reduced motion media rule is declared

- **WHEN** the global design system stylesheet is inspected
- **THEN** it includes a `prefers-reduced-motion: reduce` rule that disables non-essential animations
