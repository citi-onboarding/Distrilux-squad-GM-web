---
change_id: standalone-repository-split
date: 2026-12-03
status: shipped
owners: [Guilherme Muniz]
tags: [repository, ci, tooling, documentation]
related_adrs: [ADR-0005]
openspec_change: null # Not applicable: repository maintenance with no behavior change.
---

# Standalone repository split

## Objective

Move `pta-web` out of the `Distrilux-squad-GM` monorepo into its own repository, keeping its history and branches, so it can be cloned, verified, protected, and deployed on its own ([ADR-0005](https://github.com/citi-onboarding/Distrilux-squad-GM-api/blob/develop/docs/adr/0005-one-repository-per-project.md)).

## Change made

- Extracted on 2026-12-03 with `git filter-repo --path pta-web/ --path .github/workflows/ci-web.yml --path .github/pull_request_template.md --path-rename pta-web/:` over every monorepo branch. The `pta-web` folder is now the repository root, with its full history.
- `.github/workflows/ci-web.yml` runs from the repository root: no `paths` filters, no `working-directory`, and no `pta-web/` prefix in file paths.
- Husky moved from the monorepo root: `.husky/pre-commit`, the `husky` dev dependency, and `husky` in the `prepare` script. The project's own `lint-staged.config.mjs` and Prettier config are unchanged.
- `README.md` links the other two repositories and adds the "How to run locally" steps from the monorepo README; `CONTRIBUTING.md` has no monorepo clone or `cd pta-*` step; the pull request template lists only `pta-web`.
- Added `DESIGN.md` at the repository root (copied from the monorepo root, with its links resolved from this root and app links pointing to `Distrilux-squad-GM-mobile`).
- Links to the shared ADRs in `docs/adr/README.md` and `docs/changes/web-authentication-and-role-routing.md` point to `Distrilux-squad-GM-api` (`develop`).

## Resulting behavior

- No application behavior changed: no source code, API, or screen was modified.
- `pnpm install` installs the pre-commit hook from the repository root, and CI runs on every push and pull request to `develop`.

## Impact

- **Development:** clone `Distrilux-squad-GM-web` instead of the monorepo; there is no `cd pta-web` step.
- **GitHub and hosting:** branch protection, required checks, secrets, and any hosting service that pointed at the monorepo folder must be configured on this repository.
- **Cross-project changes:** a contract change between `pta-api`, `pta-web`, and `pta-mobile` becomes coordinated pull requests across repositories.

## Validations executed

Executed on 2026-12-03 on Linux with Node.js 24.12.0.

- `pnpm format:check` — passed (`All matched files use Prettier code style!`).
- `pnpm verify` with the CI environment variables — passed: typecheck, lint, `31 passed (31)` files / `256 passed (256)` tests, `openspec validate --all --strict` `5 passed, 0 failed`, skills check.

## Related artifacts

- ADR: [ADR-0005](https://github.com/citi-onboarding/Distrilux-squad-GM-api/blob/develop/docs/adr/0005-one-repository-per-project.md) (replaces ADR-0003 decision 1).
- OpenSpec: Not applicable — repository maintenance with no behavior change.

## Usage

```bash
git clone https://github.com/citi-onboarding/Distrilux-squad-GM-web.git
cd Distrilux-squad-GM-web
pnpm install --frozen-lockfile
pnpm verify
```

## Implementation notes

Every monorepo branch was kept. Branches whose commits did not touch `pta-web` now point to an older commit of this history and carry no work of their own.
