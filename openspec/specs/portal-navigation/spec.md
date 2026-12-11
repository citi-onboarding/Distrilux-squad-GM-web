# portal-navigation Specification

## Purpose

Defines the DistriLux web portal's role-specific navigation menus, route access matrix, responsive 390 px shell behavior, and session-aware not-found screen matching the usability prototype and design system.

## Requirements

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

### Requirement: Responsive portal layout operates cleanly at 390 px without horizontal scrolling

The web portal SHALL adapt to narrow mobile viewports down to `390 px` width without causing horizontal page overflow, replacing the desktop sidebar with a compact header and an accessible full-width navigation selector that contains all items of the user's role menu plus `"Sair"`.

#### Scenario: Mobile navigation selector switches routes and signs out

- **WHEN** an authenticated user selects a destination route in the mobile navigation selector
- **THEN** the portal navigates to that route, and when the user selects `"Sair"` the portal ends the session and returns to `/entrar`

#### Scenario: Core portal screens fit within 390 px viewport without horizontal overflow

- **WHEN** a user opens `/entrar`, an authenticated portal page, an access-denied screen, or a not-found page on a `390 px` wide viewport
- **THEN** every visible layout container stays within the `390 px` viewport width with zero horizontal overflow (`scrollWidth <= 390`) and preserves WCAG 2.1 AA accessibility

### Requirement: Unknown routes render a session-aware not-found page

The web portal SHALL display `"Página não encontrada"` with a return link when a visitor navigates to an unknown route, keeping the authenticated user's portal shell when signed in and rendering a standalone not-found screen when unauthenticated.

#### Scenario: Unauthenticated visitor opens an unknown route

- **WHEN** an unauthenticated visitor navigates to `/rota-inexistente`
- **THEN** the portal displays `"Página não encontrada"` with a link to `"/"` and zero horizontal overflow at `390 px`

#### Scenario: Authenticated user opens an unknown route

- **WHEN** an authenticated user navigates to `/rota-inexistente`
- **THEN** the portal displays `"Página não encontrada"` inside the user's role portal shell with their role menu intact and a link back to their home route

### Requirement: Areas that arrive in Sprint 3 say what comes and when

Every portal area that is in a role menu but only arrives in Sprint 3 SHALL open and show the badge and heading `"Chega na Sprint 3"` with one sentence on what the area will do, so the client sees the whole product. The areas and sentences are: Triagem de documentos, "O agente lê os PDFs dos clientes."; Clientes em risco, "Lista de risco e registro da ligação." for `VENDEDOR` and "Clientes com risco alto e quem ligou." for `GERENTE`; Painel do comercial, "Faturamento da semana, atrasos e evolução mensal."; Contratos e avisos, "Contratos e avisos de renovação."; Fila do financeiro, "Aprovar ou recusar pedidos barrados."; Usuários, "Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe."; Carga do histórico, "Os dados do histórico já entram no banco; a tela do relatório vem depois.". These areas show no ERP data yet, so they MUST NOT show the outdated-data warning. Areas that arrive in Sprint 2 (Clientes and Pedidos) MUST NOT show `"Chega na Sprint 3"`: they show the `"Área provisória"` state until their screens arrive (S2-07, S2-08, S2-11), and Sincronização com o ERP MUST keep its real screen.

#### Scenario: Salesperson opens Clientes em risco

- **WHEN** an authenticated `VENDEDOR` opens `/risco`
- **THEN** the page shows `"Chega na Sprint 3"` and `"Lista de risco e registro da ligação."`

#### Scenario: Manager opens Clientes em risco and the Painel do comercial

- **WHEN** an authenticated `GERENTE` opens `/risco` and then `/painel`
- **THEN** `/risco` shows `"Chega na Sprint 3"` and `"Clientes com risco alto e quem ligou."`, and `/painel` shows `"Chega na Sprint 3"` and `"Faturamento da semana, atrasos e evolução mensal."`

#### Scenario: Sprint 3 area without the outdated-data warning

- **WHEN** an authenticated `GERENTE` opens `/painel` while customers and receivables are stale
- **THEN** the page shows `"Chega na Sprint 3"` and no outdated-data warning

#### Scenario: Every Sprint 3 area shows its sentence

- **WHEN** an authorized user opens `/importar`, `/contratos`, `/fila`, `/usuarios`, or `/carga`
- **THEN** each page shows `"Chega na Sprint 3"` with the sentence of that area

#### Scenario: Areas of this sprint keep the provisional state

- **WHEN** an authenticated `VENDEDOR` or `FINANCEIRO` opens `/pedidos` before its screen arrives
- **THEN** the page shows `"Área provisória"` and does not show `"Chega na Sprint 3"`

#### Scenario: Sprint 3 area fits the phone and passes the accessibility audit

- **WHEN** a Sprint 3 area is opened on a `390 px` wide viewport and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** it has no horizontal overflow and zero accessibility violations
