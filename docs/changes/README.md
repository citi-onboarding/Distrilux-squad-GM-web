# Change Documentation

This directory holds the living documentation for each shipped feature or
change in this project.

Each file describes the current state of a change — not a changelog of what
happened over time, but a snapshot of what exists and how it works, kept up
to date as the change evolves.

## How to create a new change doc

1. Copy `docs/templates/change.md` into this directory.
2. Rename it to match the OpenSpec `change-id` for this change (same
   identifier used in `openspec/changes/`).
3. Fill in the front matter and all required sections (`Objective`,
   `Change made`, `Resulting behavior`, `Impact`, `Validations executed`,
   `Related artifacts`). `Usage` and `Implementation notes` are optional.
4. The doc is created or updated within the same branch/PR as the change
   itself, finalized during Consolidation — after tests pass and
   `openspec validate --strict` succeeds — not written after the fact in a
   separate PR.
5. If this change also produced an architectural decision that meets the ADR
   trigger criteria (see `docs/adr/README.md`), open a corresponding
   `docs/adr/NNNN-*.md` and reference it via `related_adrs` in this doc's
   front matter. Most changes won't need one — that's expected, not a gap.
6. Open a Pull Request for team review.
7. After merge, update the table below.

## Index

| Change ID                                                                                         | Title                                                                                    | Status      | Related ADRs                                                                                                                   |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [add-product-catalog-screen](add-product-catalog-screen.md)                                       | Product catalog on Novo pedido (S3-19, web)                                              | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-customer-risk-detail](add-customer-risk-detail.md)                                           | Opening the customer from the risk list, and the numbers of the calculation (S3-21, web) | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [match-prototype-palette-and-sign-in](match-prototype-palette-and-sign-in.md)                     | Prototype palette and sign-in (web, visual v2 delivery 7)                                | in-progress | [ADR-0002](../adr/0002-visual-identity-v2.md)                                                                                  |
| [polish-visual-v2-motion](polish-visual-v2-motion.md)                                             | Visual v2 polish (web, visual v2 delivery 6 of 6)                                        | in-progress | [ADR-0002](../adr/0002-visual-identity-v2.md)                                                                                  |
| [show-sync-cables](show-sync-cables.md)                                                           | ERP lines and cooldown ring (web, visual v2 delivery 5 of 6)                             | in-progress | [ADR-0002](../adr/0002-visual-identity-v2.md)                                                                                  |
| [show-triage-breaker-board](show-triage-breaker-board.md)                                         | Triage breaker board (web, visual v2 delivery 4 of 6)                                    | in-progress | [ADR-0002](../adr/0002-visual-identity-v2.md)                                                                                  |
| [show-customers-as-cards](show-customers-as-cards.md)                                             | Customer cards and profile sheet (web, visual v2 delivery 3 of 6)                        | in-progress | [ADR-0002](../adr/0002-visual-identity-v2.md)                                                                                  |
| [energize-sign-in-screen](energize-sign-in-screen.md)                                             | Energized sign-in (web, visual v2 delivery 2 of 6)                                       | in-progress | [ADR-0002](../adr/0002-visual-identity-v2.md)                                                                                  |
| [adopt-visual-identity-v2](adopt-visual-identity-v2.md)                                           | Visual v2 identity and animation performance rules (web, delivery 1 of 6)                | in-progress | [ADR-0001](../adr/0001-design-system.md), [ADR-0002](../adr/0002-visual-identity-v2.md)                                        |
| [add-admin-user-management](add-admin-user-management.md)                                         | Administrator users screen and first-access password change (S3-15, web)                 | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-finance-queue-screens](add-finance-queue-screens.md)                                         | Finance queue screens (S3-14, web)                                                       | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-monthly-invoicing-and-load-report-screens](add-monthly-invoicing-and-load-report-screens.md) | Monthly evolution and the historical load report (S3-16, web)                            | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-supply-contract-screens](add-supply-contract-screens.md)                                     | Supply contract screens (S3-08, web)                                                     | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-document-triage-screens](add-document-triage-screens.md)                                     | Document triage screens (S3-09, web)                                                     | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-manual-erp-sync-and-customer-refresh](add-manual-erp-sync-and-customer-refresh.md)           | Manual ERP synchronization trigger and on-demand customer refresh (US-003, web)          | in-progress | —                                                                                                                              |
| [add-customer-risk-screens](add-customer-risk-screens.md)                                         | Customer risk screens and call record (S3-10, web)                                       | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-commercial-panel-screen](add-commercial-panel-screen.md)                                     | Commercial panel screen (S3-05, web)                                                     | in-progress | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [add-two-factor-sign-in-screens](add-two-factor-sign-in-screens.md)                               | Two-factor sign-in screens on the portal (S3-02, web)                                    | in-progress | —                                                                                                                              |
| [add-order-list-and-detail-screens](add-order-list-and-detail-screens.md)                         | Order list and order detail with its status history (S2-11, web)                         | in-progress | —                                                                                                                              |
| [add-order-submission-screen](add-order-submission-screen.md)                                     | Send the order to the ERP (S2-09, web)                                                   | in-progress | —                                                                                                                              |
| [complete-shared-ui-components](complete-shared-ui-components.md)                                 | Complete shared UI components, semantic spacing tokens, and standardized states          | shipped     | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [portal-layout-and-role-navigation](portal-layout-and-role-navigation.md)                         | Portal layout with prototype role menus, 390 px responsiveness, and 404 page             | shipped     | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [web-authentication-and-role-routing](web-authentication-and-role-routing.md)                     | Web Entrar screen and role-based route protection                                        | shipped     | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [adopt-design-system](adopt-design-system.md)                                                     | Adopt DistriLux design system and rebuild the customer profile prototype                 | shipped     | [ADR-0001](../adr/0001-design-system.md)                                                                                       |
| [show-erp-sync-status](show-erp-sync-status.md)                                                   | Real ERP sync state, outdated-data warnings, and Synchronization screen                  | shipped     | —                                                                                                                              |
| [complete-portal-shell](complete-portal-shell.md)                                                 | Return to the requested screen and Sprint 3 areas (S2-05)                                | shipped     | —                                                                                                                              |
| [add-customer-search-and-profile-screens](add-customer-search-and-profile-screens.md)             | Customer search and profile screens (S2-07, web)                                         | in-progress | —                                                                                                                              |
| [show-test-environment-and-date](show-test-environment-and-date.md)                               | Test environment strip and today's date in the top bar (S2-01)                           | in-progress | —                                                                                                                              |
| [deploy-test-environment-web](deploy-test-environment-web.md)                                     | Test environment on Vercel, deployed from `main` (S2-01)                                 | in-progress | [ADR-0006](https://github.com/citi-onboarding/Distrilux-squad-GM-api/blob/develop/docs/adr/0006-test-environment-hosting.md)   |
| [add-draft-order-screen](add-draft-order-screen.md)                                               | Draft order screen with whole rolls (S2-08, web)                                         | in-progress | —                                                                                                                              |
| [standalone-repository-split](standalone-repository-split.md)                                     | Standalone repository split                                                              | shipped     | [ADR-0005](https://github.com/citi-onboarding/Distrilux-squad-GM-api/blob/develop/docs/adr/0005-one-repository-per-project.md) |

<!--
Add one row per change doc.
Possible status values: in-progress · shipped · deprecated
Leave "Related ADRs" as — when the change didn't meet the ADR trigger criteria.
-->
