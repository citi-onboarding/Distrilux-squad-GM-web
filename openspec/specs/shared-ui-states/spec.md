# shared-ui-states Specification

## Purpose

Defines the observable behavior and accessibility guarantees of the shared tabular data display, standardized empty state, standardized loading state, spacing tokens, and modal keyboard focus management inherited by every DistriLux portal screen.

## Requirements

### Requirement: Semantic spacing tokens

The web stylesheet SHALL declare the prototype's semantic spacing tokens for page padding, section gaps, card padding, field gaps, sidebar width, topbar height, content max width, and minimum control height.

#### Scenario: Prototype spacing tokens are declared in the theme

- **WHEN** the design system stylesheet is inspected for spacing tokens
- **THEN** every documented prototype spacing token is declared with its exact pixel value

### Requirement: Standardized shared table presentation

The portal SHALL provide a shared tabular presentation with an accessible caption, column headers, right-aligned numeric formatting, polite live count announcements, keyboard-operable interactive rows with visible focus, loading state integration, and empty state integration.

#### Scenario: Interactive rows are operable by pointer and keyboard

- **WHEN** a table renders interactive rows and the user activates a row with click, Enter, or Space
- **THEN** the row activation handler is invoked for that row

#### Scenario: Table renders loading and empty states consistently

- **WHEN** a table is loading or has zero rows
- **THEN** it displays the standardized loading announcement or empty message instead of an empty grid

### Requirement: Standardized empty state

Screens and collections with no items to show SHALL display a standardized empty state with an explanatory Brazilian Portuguese message and optional heading and action.

#### Scenario: Empty state displays message and optional action

- **WHEN** an empty state is rendered with a title, description, and action
- **THEN** the title, explanatory description, and operable action are presented accessibly

### Requirement: Standardized loading state

Screens and sections waiting for asynchronous data SHALL display a standardized loading state that announces busy progress politely in Brazilian Portuguese and respects reduced-motion preferences.

#### Scenario: Loading state announces progress accessibly

- **WHEN** a page, section, or inline area is loading
- **THEN** a polite status region marked busy displays the loading message

### Requirement: Modal keyboard focus management

Opening a modal dialog SHALL move keyboard focus inside the dialog, keep focus stable on interactive fields across parent re-renders, trap `Tab` and `Shift+Tab` navigation within the dialog while open, and return focus to the control that opened it upon closing.

#### Scenario: Focus enters modal on open and returns on close

- **WHEN** the user opens a dialog from a trigger button and closes it with Escape
- **THEN** focus moves inside the dialog while open and returns to the trigger button after closing

#### Scenario: Typing in a controlled field inside the dialog preserves focus

- **WHEN** a parent component renders a dialog with an inline `onClose` callback and a controlled input inside it, and the user clicks the input and types `"abc"`
- **THEN** the input retains focus throughout typing and its value equals `"abc"`

#### Scenario: Tab and Shift+Tab wrap inside the open dialog

- **WHEN** the user presses `Tab` from the last focusable element inside an open dialog or `Shift+Tab` from the first focusable element
- **THEN** focus wraps to the first or last focusable element inside the dialog without escaping to background controls
