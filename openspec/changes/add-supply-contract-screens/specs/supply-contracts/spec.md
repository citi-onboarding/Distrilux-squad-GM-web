## ADDED Requirements

### Requirement: Check of the proposed registration

`/contratos/conferir/{documentId}` SHALL be open only to `GERENTE` and SHALL show "Conferir o cadastro proposto pelo agente", the file name, a link "Voltar para a triagem" (`/importar/{documentId}`), the PDF read through the session next to the form (stacked below 1024 px), and, when the contract has amendments, "Este contrato tem termo aditivo. Valem a vigência e as condições do aditivo mais recente.". The form SHALL start from the proposal with Número do contrato, Início da vigência, Fim da vigência, Aviso prévio (dias), Renovação automática (Sim / Não), Prazo de pagamento, and Volume mínimo mensal (R$), each editable. Under each field it SHALL show "Do contrato: “<excerpt>”" when the proposal has an excerpt, "Antes do aditivo: <original>" when an amendment changed it, and the reason when the field is empty. It SHALL show "Data limite de aviso: DD/MM/AAAA", the end of validity minus the notice days (RN-11), recomputed on every change, or "—" while either is missing.

#### Scenario: Proposal with its excerpts

- **WHEN** the manager opens `/contratos/conferir/D2` and the triage proposes contract CF-2025-011 from 01/11/2025 to 31/10/2026 with 30 notice days, each with its excerpt, and no payment terms with the reason "Não encontrado no contrato."
- **THEN** the fields show those values, each with "Do contrato:" and its excerpt, the payment terms field is empty with "Não encontrado no contrato.", and the page shows "Data limite de aviso: 01/10/2026"

#### Scenario: Amendment prevails

- **WHEN** the proposal's end of validity is 31/12/2026 with the original 30/06/2026, and the contract has one amendment
- **THEN** the page shows the amendment banner and, under the end of validity, "Antes do aditivo: 30/06/2026"

#### Scenario: Deadline follows the edits

- **WHEN** the manager changes the notice days from 30 to 60
- **THEN** the page shows "Data limite de aviso: 01/09/2026"

#### Scenario: Only the manager

- **WHEN** a `VENDEDOR` or `FINANCEIRO` opens `/contratos/conferir/D2`
- **THEN** the portal shows "Você não tem acesso a esta página" with "Ir para o início" to their own home, and does not read the triage

### Requirement: Customer of the contract

The check page SHALL show the customer the triage matched (legal name, code, and "Identificado pelo CNPJ do documento") with "Buscar outro cliente…", which opens the portal's customer search; choosing a customer SHALL replace it. When the triage matched no customer, it SHALL show "Nenhum cliente encontrado. Busque o cliente:" with the search.

#### Scenario: Matched customer

- **WHEN** the triage matched C0001 Elétrica Fictícia Um
- **THEN** the page shows it as the contract's customer

#### Scenario: Search another customer

- **WHEN** the manager searches "Fictícia" and chooses Comercial Fictícia Dois
- **THEN** Comercial Fictícia Dois becomes the contract's customer

### Requirement: Confirm and save the contract

"Confirmar e salvar contrato" SHALL be enabled only when the number, the customer, the start, and the end are filled, the end is not before the start, the notice days are a whole number from 0 to 365, the automatic renewal is chosen, and the volume, when filled, is not negative; otherwise a hint SHALL say what is missing or wrong. Confirming SHALL send `POST /api/v1/contracts` with the document id, the number, the customer code, the dates as `YYYY-MM-DD`, the notice days, the automatic renewal, the payment terms or `null`, and the volume in cents or `null`; on success the page SHALL go to `/contratos` and show "Contrato <number> cadastrado.". A refusal (`400`, `404`, `409`, `422`) SHALL show the API's sentence and keep what was typed; another failure SHALL show "Não foi possível salvar o contrato. Tente novamente.". "Descartar" SHALL go back to `/importar/{documentId}` without saving.

#### Scenario: Save the checked proposal

- **WHEN** the manager confirms contract CF-2025-011 of C0001 from 01/11/2025 to 31/10/2026, 30 notice days, no automatic renewal, payment in 28 days, and R$ 15.000,00 of minimum volume
- **THEN** the request carries `documentId` D2, `number` "CF-2025-011", `customerCode` "C0001", `startDate` "2025-11-01", `endDate` "2026-10-31", `noticeDays` 30, `autoRenewal` false, `paymentTerms` "28 dias", and `minimumMonthlyVolumeCents` 1500000, and the page shows "Contrato CF-2025-011 cadastrado." in `/contratos`

#### Scenario: End before the start

- **WHEN** the manager sets the end before the start
- **THEN** "Confirmar e salvar contrato" is disabled and the hint says "O fim da vigência não pode ser antes do início."

#### Scenario: Number already registered

- **WHEN** the API answers `409` with "Já existe um contrato com o número CF-2025-011."
- **THEN** the page shows that sentence and keeps the fields

#### Scenario: Discard

- **WHEN** the manager chooses "Descartar"
- **THEN** the page goes to `/importar/D2` and nothing is sent

### Requirement: Triage that cannot be checked

The check page SHALL show "Este contrato já foi cadastrado." with "Ver contratos" (`/contratos`) when the triage status is `contract_registered`; "Este documento não é um contrato." when the triage carries no contract proposal (the page keeps its "Voltar para a triagem" link); "Documento não encontrado." with a link to `/importar` when the API answers `404` or `400`; and "Não foi possível carregar o contrato." with "Tentar novamente" on another failure.

#### Scenario: Already registered

- **WHEN** the triage status is `contract_registered`
- **THEN** the page shows "Este contrato já foi cadastrado." and "Ver contratos", and no form

#### Scenario: Not a contract

- **WHEN** the triage is an order
- **THEN** the page shows "Este documento não é um contrato." and "Voltar para a triagem"

### Requirement: Contracts and notice alerts

`/contratos` SHALL show "Contratos e avisos" to `GERENTE` with "Cadastrar contrato pela triagem" (`/importar`) and the sentence "Ordenados pela data limite de aviso mais próxima. Data limite = fim da vigência − aviso prévio.". When the API answers alerts, it SHALL show "N avisos pedem ação" ("1 aviso pede ação" for one) with, for each, the situation label, the contract number, the customer, "data limite de aviso DD/MM/AAAA", and "Marcar como tratado". It SHALL show "Contratos" in a table in the API's order with Cliente (legal name and code), Contrato (number, and "renova sozinho" when automatic), Fim da vigência, Aviso prévio ("N dias"), Data limite de aviso, Situação (the API's label), and Aviso tratado ("por <name> em DD/MM/AAAA às HH:MM" in America/Recife, or "—"). When empty, "Nenhum contrato cadastrado."; while loading, "Carregando contratos..."; on failure, "Não foi possível carregar os contratos." with "Tentar novamente".

#### Scenario: List with alerts

- **WHEN** the API answers three contracts, one "Avisar até 15/12/2026" and one "Prazo de aviso vencido" in the alerts, and one handled by Fernanda Cavalcanti on 2026-12-10T13:05:00Z
- **THEN** the page shows "2 avisos pedem ação" with both contracts, the table with the three in order, and "por Fernanda Cavalcanti em 10/12/2026 às 10:05"

#### Scenario: Mark as handled

- **WHEN** the manager chooses "Marcar como tratado" on contract CF-2025-011
- **THEN** the page sends `POST /api/v1/contracts/{id}/notice-handled`, reads the list again, and the contract leaves the alerts

#### Scenario: Mark fails

- **WHEN** marking answers `500`
- **THEN** the page shows "Não foi possível marcar o aviso. Tente novamente." and the alert stays

#### Scenario: Empty list

- **WHEN** no contract is registered
- **THEN** the page shows "Nenhum contrato cadastrado." and no alerts
