## ADDED Requirements

### Requirement: Landing page for signed-out visitors

The web application SHALL show a landing page at `/` to a signed-out visitor, in the visual v2 identity, with the DistriLux mark, a level-1 heading "Pedidos, crédito e carteira no mesmo lugar.", the four areas of the portal, and a link "Entrar no portal" to `/entrar`. A signed-in user at `/` SHALL still be sent to the home of their role.

#### Scenario: Visitor opens the portal address

- **WHEN** a signed-out visitor opens `/`
- **THEN** the landing page is shown, with the heading and a link "Entrar no portal" to `/entrar`

#### Scenario: Visitor goes to the sign-in

- **WHEN** the visitor activates "Entrar no portal"
- **THEN** the sign-in at `/entrar` opens

#### Scenario: Signed-in user opens the portal address

- **WHEN** a signed-in user opens `/`
- **THEN** they are sent to the home of their role, as before
