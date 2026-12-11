## 1. SDD

- [x] 1.1 Write the proposal, the `finance-queue` and `portal-navigation` delta specs, and the design
- [x] 1.2 Run `openspec validate add-finance-queue-screens --strict`

## 2. Cycle 1: statuses and forward

- [x] 2.1 Red: failing tests for the API calls (forward, answer with and without the new fields), the status labels and filter, and forwarding from the detail and from the builder (justification required, refusal shown, finance without the form)
- [x] 2.2 Green: schemas, API calls, the action hook, `ForwardToFinance`, the detail and `OrderView`
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: queue and decision

- [x] 3.1 Red: failing tests for `/fila` (cards, order, figures, empty, failure, open and back), the decision (approve, refuse dialog, reason required, refusal only in the dialog, sellers without it), the waiting and refused states, the placeholder gone, and the e2e spec at desktop and 390 px with axe
- [x] 3.2 Green: the queue call and page, the router, the decision card and dialog, the seller's states
- [x] 3.3 Refactor with every test still green

## 4. Consolidation

- [x] 4.1 Reverse proofs after each Green, recorded in the evidence
- [x] 4.2 Run every gate one at a time
- [x] 4.3 Review with `citi-review-change` and fix the findings
- [x] 4.4 Local manual test with the API branch
- [x] 4.5 Write `docs/changes/add-finance-queue-screens.md` and run the ADR decision; PR text linking the API PR
