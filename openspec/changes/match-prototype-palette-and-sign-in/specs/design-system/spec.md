## ADDED Requirements

### Requirement: Prototype palette

The design system color tokens SHALL use the approved prototype's palette: background `#060D1B`, deep background `#040913`, surface `#0D1D36`, brand `#F6C21A`, brand light `#FFD84D`, ink `#EEF3FB`, secondary ink `#C3CFE1`, muted ink `#97A8C2`, ink on brand `#1A1300`, accent `#3D8BFF`, info `#7FB2FF`, success `#5EE6A8`, warning `#FFC65C`, danger `#FF8A80`, and danger dot `#FF5A4F`, and every text pair of the design system SHALL keep WCAG 2.1 AA contrast.

#### Scenario: Tokens match the prototype

- **WHEN** the global stylesheet tokens are read
- **THEN** each listed token has the prototype's value

### Requirement: Middle-ground motion budget

A screen SHALL run at most 8 infinite animations at once, not counting the shared status indicators (spinner, skeleton sheen, live dot). The other motion rules stay: only `transform`, `opacity`, and `stroke-dashoffset` in keyframes, no layout on an idle screen, at most 2 blurred surfaces, pausing when hidden, and nothing moving with reduced motion.

#### Scenario: Sign-in within the budget

- **WHEN** the sign-in page is idle with motion allowed
- **THEN** at most 8 infinite animations run and no layout happens

### Requirement: Prototype cards and ERP line current

Cards SHALL use the prototype's translucent surface `rgba(13, 29, 54, 0.62)` with its inner highlight and shadow, and its line colors for borders, without a backdrop blur. While a manual ERP sync is pending, each ERP line SHALL show the prototype's current: dashes of 10 on 30 screen pixels marching one pattern per loop, with a gold glow.

#### Scenario: Card surface

- **WHEN** the global stylesheet is read
- **THEN** cards use the prototype surface, highlight, shadow, and border colors

#### Scenario: Current on the ERP lines

- **WHEN** a manual sync is pending
- **THEN** every line shows the marching current, drawn without a `pathLength`
