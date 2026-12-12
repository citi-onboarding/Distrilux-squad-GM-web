## Context

Delivery 3 of the visual v2 rollout (ADR-0002). The prototype shows customer cards and opens the profile over the list. The list API returns `availableCents` but not the limit, and on 2026-12-11 the delivery had to ship the same day, so the API is not changed: the cards show only the available amount and the meter lives in the profile, which has the limit.

## Decisions

1. **Background list.** A card links to `/clientes/:code` with router state `{ customerListSearch }` holding the list's query string. The `/clientes/:code` route reads it: with the state it renders the list (from that query string, inert behind the sheet) and the profile in `CustomerSheet`; without it, the full page. Closing calls `navigate(-1)` when the sheet was opened from the list in this tab, so back and close behave the same.
2. **One profile body.** The profile page body becomes `CustomerProfileContent`, rendered by both the full page and the sheet, so the profile has one behavior.
3. **Sheet.** `Sheet` in `shared/ui`, sharing Escape and the focus trap with `Dialog` through `useModalKeyboard`: a modal `role="dialog"` named by the customer, fixed to the right (full width under 640 px), opaque, with an opaque backdrop (no blur, ADR-0002), entering by `transform`. Escape, the close button, and a click on the backdrop close it. Only the newest open modal answers the keyboard, so Escape in the call dialog opened from the sheet closes only that dialog; focus moves into it on open and back to the card on close, by matching the card's `data-customer-code` (remembered in `opened-customer.ts`, since the list remounts). The list behind is `inert` and does not take focus.
4. **Meter by transform.** The meter fill uses `transform: scaleX()`; ADR-0002 forbids layout animations.

5. **Portal and container query.** The sheet renders in a portal on `body`: inside the page, the entrance `transform` would become the containing block of the fixed sheet. The profile picks its columns by its own width (`@container`, `@3xl`), so it stacks in the sheet and keeps two columns on the full page.

## Risks

- The list behind the sheet refetches nothing: the list query is cached by its key.
