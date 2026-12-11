## ADDED Requirements

### Requirement: On-demand customer refresh from the profile screen

The customer profile screen (`/clientes/:code`) SHALL provide an **"Atualizar do ERP"** action for authorized users (`VENDEDOR`, `GERENTE`, and `FINANCEIRO`). Activating it SHALL send `POST /api/v1/customers/:code/refresh` with the customer code URL-encoded and disable the control with the label **"Atualizando..."** while the request is pending.

When the request succeeds (`200`), the screen SHALL validate the returned profile contract, immediately update the displayed customer fields, credit breakdown, overdue receivables, and data timestamp (`"Dados de dd/mm/aaaa HH:MM"` in America/Recife time), invalidate cached customer search listings so returning to `/clientes` reflects fresh figures, and show a confirmation message containing the refreshed date and time.

When the API responds `403` (for example, when the customer was reassigned to another seller's portfolio in the ERP during refresh), the screen SHALL stop showing the previous customer profile and SHALL show `"Este registro é de outra carteira."` with a link back to `/clientes`.

When the API responds `429` (ERP usage limit), `503` (ERP unavailable), `404`, any other error status, or a network error, the screen SHALL keep all previously displayed customer fields, credit values, receivables, and `dataAsOf` timestamp unchanged, and SHALL display an alert stating it could not update now together with the timestamp of the data still shown (`"Não foi possível atualizar agora. Mostrando dados de dd/mm/aaaa HH:MM."`, noting the ERP usage limit when `429`, or stating that the data has not yet been synchronized when `dataAsOf` is null).

#### Scenario: Successful refresh updates profile data and timestamp

- **WHEN** a user opens `/clientes/C0003` showing data from `11/12/2026 10:00`, activates "Atualizar do ERP", and `POST /api/v1/customers/C0003/refresh` answers `200` with updated credit, overdue receivables, and `dataAsOf` `2026-12-11T14:18:00.000Z`
- **THEN** the profile displays the updated credit and overdue receivables, updates the subtitle to `"Dados de 11/12/2026 11:18"`, and shows a confirmation with `11/12/2026 11:18`

#### Scenario: Button is disabled while refreshing

- **WHEN** the user activates "Atualizar do ERP" and `POST /api/v1/customers/C0003/refresh` is still pending
- **THEN** the button is disabled and reads "Atualizando..."

#### Scenario: ERP usage limit preserves previous profile and timestamp

- **WHEN** `/clientes/C0003` shows data from `11/12/2026 10:00` and `POST /api/v1/customers/C0003/refresh` answers `429`
- **THEN** the profile keeps its previous credit, receivables, and `"Dados de 11/12/2026 10:00"`
- **AND** an alert tells the user it could not update now due to the ERP usage limit, referencing `11/12/2026 10:00`

#### Scenario: ERP outage preserves previous profile and timestamp

- **WHEN** `/clientes/C0003` shows data from `11/12/2026 10:00` and `POST /api/v1/customers/C0003/refresh` answers `503` (or fails with a network error)
- **THEN** the profile keeps its previous credit, receivables, and `"Dados de 11/12/2026 10:00"`
- **AND** an alert displays `"Não foi possível atualizar agora. Mostrando dados de 11/12/2026 10:00."`

#### Scenario: Seller loses access when customer moves to another portfolio

- **WHEN** a seller activates "Atualizar do ERP" on `/clientes/C0003` and `POST /api/v1/customers/C0003/refresh` answers `403`
- **THEN** the screen replaces the profile with `"Este registro é de outra carteira."` and a link back to `/clientes`

#### Scenario: Accessible actions at desktop and mobile widths

- **WHEN** the Synchronization screen with "Sincronizar agora" and the customer profile screen with "Atualizar do ERP" are rendered at desktop width and `390 px` width and audited for WCAG 2.1 A and AA
- **THEN** neither screen reports accessibility violations or horizontal overflow
