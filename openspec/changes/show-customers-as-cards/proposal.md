## Why

Visual v2 (delivery 3 of 6) shows customers as cards and opens the profile over the list, so a seller can check one customer and go back to the same place in the list. The current table and full-page profile do not match the approved prototype.

## What Changes

- The `/clientes` list shows one card per customer instead of a table: initials, legal name, code, city and state, status, available credit, and CNPJ (seller) or seller name (manager and finance). Cards have no underline.
- Opening a card keeps the address `/clientes/:code` but shows the profile in a side sheet over the list. Closing it (button, Escape, or browser back) returns to the list with the same search and page, and focus goes back to the card.
- Opening `/clientes/:code` directly (link, reload) still shows the full profile page.
- The profile's credit card gains a meter of the share of the limit in use: blue, amber from 80%, red at 100%.
- The list API has no credit limit, so the cards show only the available amount; the meter lives in the profile.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customers`: customer cards in the list, the profile sheet over the list, and the credit meter.

## Impact

- Web only: `src/app/routes/customer-search-page.tsx`, `customer-profile-page.tsx`, the router, and `src/features/customers/components/`.
- No API, route, or environment change.
