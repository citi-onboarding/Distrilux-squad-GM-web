# Architecture Decision Records

Architecture Decision Records capture consequential technical choices that future contributors need to understand.

> **Cross-project decisions** live in [`pta-api/docs/adr`](https://github.com/citi-onboarding/Distrilux-squad-GM-api/blob/develop/docs/adr/README.md). ADR-003 there defines how `pta-web`, `pta-api`, and `pta-mobile` fit together, including that this project talks only to `pta-api` and never to the ERP. ADR-0006 there defines the hosting of the test environment (Vercel for `pta-web`, Railway for `pta-api`, `/api` forwarded on the same site, deploys from `develop` after CI). This index lists only decisions specific to `pta-web`.

## When to create an ADR

Create an ADR when a decision changes a durable system boundary or data contract, introduces a significant dependency or infrastructure provider, establishes a security/privacy/compatibility invariant, or resolves a recurring disagreement whose context would otherwise be lost.

Skip it for routine implementation details, formatting choices, or a local and reversible change without a real trade-off — record that instead in `docs/changes/<change-id>.md`, with `Not applicable` and the rationale. Always make this evaluation explicit in the change summary before archiving an OpenSpec change.

## Creating an ADR

1. Copy `docs/templates/adr.md`.
2. Assign the next sequential four-digit number with a kebab-case title (e.g. `0001-authentication-strategy.md`).
3. Link the ADR to its OpenSpec change and change summary when applicable.
4. Complete every mandatory section; use `Not applicable` instead of removing one.

## Status and lifecycle

`Proposed` → `Accepted` (or `Rejected`). An accepted ADR can later become `Deprecated` or `Superseded`. Never rewrite an accepted ADR to erase history — create a new one and link both records instead.

## Index

| Number                             | Title                                                                                                                | Status   | Superseded by |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------- | ------------- |
| [0002](0002-visual-identity-v2.md) | Visual v2 identity (Saira and Manrope, plug-and-bolt mark) and an animation performance budget                       | Proposed | —             |
| [0001](0001-design-system.md)      | Adopt an in-repository, token-based dark-first design system on Tailwind CSS, shared with the app at the token level | Proposed | —             |

<!--
Add one row per ADR, newest first.
Status values: Proposed · Accepted · Rejected · Deprecated · Superseded
Leave "Superseded by" as — unless the ADR was replaced.
-->
