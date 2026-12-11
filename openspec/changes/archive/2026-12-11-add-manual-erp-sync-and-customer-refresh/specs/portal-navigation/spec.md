## MODIFIED Requirements

### Requirement: Role-specific portal menus match the DistriLux prototype

The web portal SHALL display the navigation menu items, labels, display order, active route indication, and role label for each authenticated role — extending the commercial manager menu with `"Sincronização com o ERP"` (`/sync`) to match manual synchronization authorization — and SHALL land each role on its first menu route after login or when visiting `/` or `/entrar`.

#### Scenario: Salesperson sees the four-item salesperson menu and lands on /clientes

- **WHEN** a user with role `VENDEDOR` signs in to the portal
- **THEN** the portal redirects to `/clientes`, displays role label `"Vendedor"`, and presents exactly four menu items in order: `"Clientes"` (`/clientes`), `"Clientes em risco"` (`/risco`), `"Triagem de documentos"` (`/importar`), and `"Meus pedidos"` (`/pedidos`), with `"Clientes"` marked as the current page

#### Scenario: Commercial manager sees the six-item manager menu and lands on /painel

- **WHEN** a user with role `GERENTE` signs in to the portal
- **THEN** the portal redirects to `/painel`, displays role label `"Gerente comercial"`, and presents the six original menu items in order (`"Painel do comercial"` `/painel`, `"Clientes em risco"` `/risco`, `"Contratos e avisos"` `/contratos`, `"Clientes"` `/clientes`, `"Triagem de documentos"` `/importar`, and `"Pedidos"` `/pedidos`) followed by `"Sincronização com o ERP"` (`/sync`) as the seventh item, with `"Painel do comercial"` marked as the current page

#### Scenario: Finance analyst sees the four-item finance menu and lands on /fila

- **WHEN** a user with role `FINANCEIRO` signs in to the portal
- **THEN** the portal redirects to `/fila`, displays role label `"Financeiro"`, and presents exactly four menu items in order: `"Fila do financeiro"` (`/fila`), `"Pedidos"` (`/pedidos`), `"Clientes"` (`/clientes`), and `"Painel do comercial"` (`/painel`), with `"Fila do financeiro"` marked as the current page

#### Scenario: Administrator sees the three-item IT menu and lands on /usuarios

- **WHEN** a user with role `ADMINISTRADOR` signs in to the portal
- **THEN** the portal redirects to `/usuarios`, displays role label `"Administrador (TI)"`, and presents exactly three menu items in order: `"Usuários"` (`/usuarios`), `"Carga do histórico"` (`/carga`), and `"Sincronização com o ERP"` (`/sync`), with `"Usuários"` marked as the current page

#### Scenario: Navigating through menu items updates the active screen and current-page indicator

- **WHEN** an authenticated user selects any route in their role menu
- **THEN** the portal navigates to that route, displays the corresponding page heading, and marks only the selected menu item as the current page

### Requirement: Portal routes enforce prototype role boundaries

The web portal SHALL allow access to each portal route only for the roles permitted to use that route — including granting `GERENTE` access to `/sync` alongside `ADMINISTRADOR` — redirecting unauthenticated visitors to `/entrar` and showing `"Você não tem acesso a esta página"` with a link back to the user's home route when an authenticated user visits a route outside their role permissions.

#### Scenario: Unauthorized role visits a restricted portal route

- **WHEN** an authenticated `VENDEDOR` visits `/painel`, `/contratos`, `/fila`, `/usuarios`, or `/sync`, or an authenticated `GERENTE` visits `/fila` or `/usuarios`, or an authenticated `FINANCEIRO` visits `/risco`, `/contratos`, `/importar`, `/usuarios`, or `/sync`, or an authenticated `ADMINISTRADOR` visits `/clientes`, `/painel`, `/fila`, or `/pedidos`
- **THEN** the portal renders `"Você não tem acesso a esta página"` inside the portal layout with a link returning to that user's own home route

#### Scenario: Authorized roles share cross-functional prototype routes

- **WHEN** an authenticated `FINANCEIRO` visits `/clientes`, `/pedidos`, or `/painel`, or an authenticated `GERENTE` visits `/clientes`, `/risco`, `/contratos`, `/importar`, `/pedidos`, or `/sync`, or an authenticated `ADMINISTRADOR` visits `/sync`
- **THEN** the portal grants access and renders the screen with the role's own navigation menu
