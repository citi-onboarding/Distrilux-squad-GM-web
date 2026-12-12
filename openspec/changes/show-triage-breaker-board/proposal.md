## Why

Visual v2 (delivery 4 of 6) shows the document triage as a breaker board: while the agent reads, the board is powered; if it fails, a breaker trips and the seller sees what to do next. Today the page shows only a spinner and a sentence, and a failure is a banner with no way forward.

## What Changes

- While the PDF is sent and read, the drop area gives way to the triage board: the document name, four breakers ("Lendo o PDF", "Classificando", "Procurando o cliente", "Casando os produtos") working, a timer, and the sentence "O agente está lendo o documento e consultando o portal…".
- The API answers in one go, so the board never pretends one step finished before another: all four work until the answer arrives.
- From 30 seconds, a reassuring sentence appears.
- On a failure the breakers trip, the board says "Disjuntor desarmou", and the API's sentence shows with two ways forward: "Tentar de novo" (sends the same file again) and "Montar o pedido à mão" (opens a new order).
- On success the result opens, as today.
- The board animates only the busbar while it works (one infinite animation), pauses when hidden, and stands still with reduced motion.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-triage`: the reading state and the failure state of the upload.

## Impact

- Web only: `src/app/routes/document-triage-page.tsx` and `src/features/document-triage/components/`.
- No API, route, or environment change.
