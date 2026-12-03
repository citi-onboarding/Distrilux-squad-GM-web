## 1. SDD

- [x] 1.1 Write the proposal, the `erp-sync` spec, and the design
- [x] 1.2 Run `openspec validate show-erp-sync-status --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the `erp-sync` API functions and schemas with MSW: status and runs parsed, invalid responses rejected
- [x] 2.2 Developer writes unit tests for the formatting: `HH:MM` in America/Recife, resource names joined in Portuguese, run results, modes, and error labels
- [x] 2.3 Developer writes component tests for the outdated-data warning and the runs list: stale, several stale, never synchronized, fresh, no resources, runs listed, failed resource, no run today, runs unavailable
- [x] 2.4 Developer writes routing tests: the top bar synchronized, ERP down, never synchronized, and status unavailable; the warning on Clientes and its absence on Usuários; the Synchronization screen for an administrator and access denied for a seller without a runs request
- [x] 2.5 Developer adds a Playwright test with axe for the top bar and the Synchronization screen
- [x] 2.6 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Implement the `erp-sync` feature (API, schemas, queries, formatting, warning, runs list)
- [x] 3.2 Add the `pending` state to `SyncStatus`, wire the real status into `PortalShell`, the warning into the section pages, and the runs list into the Synchronization section
- [x] 3.3 Run the new tests and confirm they pass

## 4. Refactor

- [x] 4.1 Tidy names and remove duplication without changing behavior
- [x] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/show-erp-sync-status.md` from the template with the real validation output, and add it to the index
- [x] 5.3 Run `openspec validate show-erp-sync-status --strict`

## 6. Review fix: no refresh timer

- [x] 6.1 Update the spec and the design: refresh on screen open and tab focus, at most once a minute, never on a timer (`pta-api` ADR-0001, decision 2)
- [x] 6.2 Developer writes tests: the status and runs queries have no refresh timer and refresh on focus at most once a minute; an idle screen makes no further status request; returning to the tab requests the status again
- [x] 6.3 Run the new tests and confirm they fail for the expected reason
- [x] 6.4 Remove the timer and enable the refresh on focus
- [x] 6.5 Run the affected tests, `pnpm verify`, and `pnpm test:e2e`, and update the change summary

## 7. Review fix: portal database error

- [x] 7.1 Update the spec, the design, and the proposal: label the API's `storage` error as "Falha no banco do portal"; the proposal no longer says "refreshed every minute"
- [x] 7.2 Developer writes tests: the `storage` error is labeled "Falha no banco do portal"
- [x] 7.3 Run the new tests and confirm they fail for the expected reason
- [x] 7.4 Add the label
- [x] 7.5 Run the affected tests and `pnpm verify`, and update the change summary
