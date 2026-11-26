## Summary

Describe the problem, the chosen behavior, and the solution.

## Projects affected

- [ ] `pta-api`
- [ ] `pta-web`
- [ ] `pta-mobile`
- [ ] Root / CI / Documentation

## OpenSpec, TDD, and documentation

- For documentation-only or maintenance work, mark non-applicable OpenSpec and TDD fields with a brief rationale.
- OpenSpec change: <!-- link, or Not applicable with rationale -->
- Affected business capability:
- Acceptance scenarios mapped to tests:
- Red evidence: <!-- failing test command and result -->
- Green evidence: <!-- passing narrow test command and result -->
- Refactor evidence: <!-- tests rerun after refactoring -->
- Change summary: <!-- docs/changes/<change-id>.md, or Pending archive with rationale -->
- ADR: <!-- link, or Not applicable with rationale -->

## Impact & Screenshots

- API / OpenAPI / database migrations:
- UI / platforms affected (Web, Android, iOS) & screenshots:
- Security, privacy, and environment variables:
- Documentation:

## Verification

- [ ] `pnpm format:check`
- [ ] `pnpm verify`
- [ ] `pnpm build` (when applicable)
- [ ] Relevant integration, container, or E2E tests
- [ ] Manual verification (web, Android, or API endpoints), when applicable

## Checklist

- [ ] OpenSpec artifacts were reviewed and applicable scenarios have automated test coverage.
- [ ] Architectural boundaries hold (`pta-api`: `app → modules → shared`; `pta-web` / `pta-mobile`: `app → features → shared`).
- [ ] Inputs, serialized responses, and environment variables are validated, and no secrets or personal data are exposed.
- [ ] Native dependencies (mobile) were added with `pnpm exec expo install` and pinned.
- [ ] Documentation and `.env.example` are updated when required.
