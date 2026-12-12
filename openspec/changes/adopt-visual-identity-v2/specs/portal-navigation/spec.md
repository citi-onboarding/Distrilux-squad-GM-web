## REMOVED Requirements

### Requirement: Test environment strip

**Reason**: João decided on 2026-12-11 that the visual v2 portal is the official version, so no page shows "Ambiente de teste · os dados são de avaliação e podem ser apagados." anymore.

**Migration**: Nothing to migrate. The build variable `VITE_APP_ENVIRONMENT` is no longer read, and a value still set on the hosting provider has no effect.

## ADDED Requirements

### Requirement: No environment strip

No page of the portal SHALL show a strip about the environment, whatever the build configuration.

#### Scenario: Sign-in without a strip

- **WHEN** a visitor opens `/entrar`
- **THEN** no note "Ambiente de teste" is shown

#### Scenario: Signed-in screen without a strip

- **WHEN** a signed-in user opens their home screen
- **THEN** no note "Ambiente de teste" is shown
