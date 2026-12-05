## ADDED Requirements

### Requirement: Test environment strip

The web portal SHALL show, at the top of every page, the strip "Ambiente de teste · os dados são de avaliação e podem ser apagados." when it is built with `VITE_APP_ENVIRONMENT=test`, and MUST NOT show it when the variable is `development` (the default) or `production`. `VITE_APP_ENVIRONMENT` MUST accept only `development`, `test`, or `production`.

#### Scenario: Test environment shows the strip on the sign-in page

- **WHEN** the portal built with `VITE_APP_ENVIRONMENT=test` opens `/entrar`
- **THEN** the strip "Ambiente de teste · os dados são de avaliação e podem ser apagados." is shown above the sign-in form

#### Scenario: Test environment shows the strip on a signed-in screen

- **WHEN** a signed-in user opens their home screen in the portal built with `VITE_APP_ENVIRONMENT=test`
- **THEN** the strip is shown above the portal layout

#### Scenario: Development and production show no strip

- **WHEN** the portal is built with `VITE_APP_ENVIRONMENT=development`, with `production`, or without the variable
- **THEN** no page shows the strip

#### Scenario: Invalid environment value

- **WHEN** `VITE_APP_ENVIRONMENT` is any value other than `development`, `test`, or `production`
- **THEN** the environment configuration fails to load

### Requirement: Today's date in the top bar

The top bar of the signed-in screens SHALL show the current date in America/Recife, in Portuguese, with the weekday capitalized (for example "Sábado, 5 de dezembro de 2026"). The date MUST be the Recife date even when the browser runs in another time zone, and it MUST be read again whenever the screen is drawn, without a timer.

#### Scenario: Today's date

- **WHEN** a signed-in user opens a portal screen at 2026-12-05 14:00 in Recife
- **THEN** the top bar shows "Sábado, 5 de dezembro de 2026"

#### Scenario: Recife date near midnight

- **WHEN** a signed-in user opens a portal screen at 2026-12-06 01:30 UTC, which is still 2026-12-05 22:30 in Recife
- **THEN** the top bar shows "Sábado, 5 de dezembro de 2026"

#### Scenario: New date after midnight

- **WHEN** a screen was drawn on 2026-12-05 in Recife and the user opens another screen after midnight in Recife
- **THEN** the top bar shows "Domingo, 6 de dezembro de 2026"
