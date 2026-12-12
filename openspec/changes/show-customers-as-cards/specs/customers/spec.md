## ADDED Requirements

### Requirement: Customer cards

The customer list SHALL show one card per customer, each a single link to the customer profile, with the legal name, code, city and state, status in text, and available credit. Sellers SHALL see the CNPJ on the card; managers and finance SHALL see the seller name. A customer without available credit SHALL show a dash. Cards SHALL NOT underline their text.

#### Scenario: Card shows the customer

- **WHEN** the list loads customer C0001
- **THEN** a link named with its legal name and code shows the city and state, the status, and the available credit

#### Scenario: Seller name only for managers

- **WHEN** a manager opens the list
- **THEN** each card shows the seller name, and a seller sees the CNPJ instead

#### Scenario: No available credit

- **WHEN** the API has no available credit for a customer
- **THEN** its card shows a dash

### Requirement: Profile sheet over the list

Opening a customer from the list SHALL change the address to `/clientes/:code` and show the profile in a modal side sheet over the list. Closing the sheet with its close button, Escape, a click on the backdrop, or browser back SHALL return to the list with the same search and page and put focus back on the card. Opening `/clientes/:code` directly SHALL show the full profile page.

#### Scenario: Open from a card

- **WHEN** the user opens C0001 from the list
- **THEN** the address is `/clientes/C0001`, a dialog named with the customer shows the profile, and the list stays behind it

#### Scenario: Close returns to the list

- **WHEN** the user closes the sheet with the button, Escape, a click on the backdrop, or browser back
- **THEN** the address is the list with the same search and page, and focus is on the C0001 card

#### Scenario: Escape in a dialog over the sheet

- **WHEN** the call dialog is open over the sheet and the user presses Escape
- **THEN** only the dialog closes, and the sheet stays at `/clientes/C0001`

#### Scenario: Card opened in a new tab

- **WHEN** the user opens a card in a new tab or window
- **THEN** the list in this tab keeps its focus where it was when it changes later

#### Scenario: Direct link

- **WHEN** the user opens `/clientes/C0001` directly
- **THEN** the full profile page shows, with no list behind it

### Requirement: Credit meter

The profile credit card SHALL show a meter of the share of the limit in use (open plus overdue over the limit): blue below 80%, amber from 80%, red at 100% or more, with the percentage in text. The meter SHALL grow by `transform`, never by `width`.

#### Scenario: Meter tones

- **WHEN** the share in use is 50%, 85%, or 120%
- **THEN** the meter is blue, amber, or red, and reads "50% usado", "85% usado", or "120% usado"

#### Scenario: No limit

- **WHEN** the limit is zero
- **THEN** the meter is red and reads "Sem limite"
