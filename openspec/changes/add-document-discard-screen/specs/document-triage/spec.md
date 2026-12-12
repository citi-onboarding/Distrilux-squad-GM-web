## ADDED Requirements

### Requirement: Discard an unused document

The triage result SHALL show "Descartar documento" while the status is "Aguardando revisão", "Não lido", or a forward, and SHALL NOT show it for a draft, a registered contract, or a discarded document. Choosing it SHALL open "Descartar este documento?" with "O documento sai da lista de triagens e nenhuma ação fica disponível. Quem descartou e quando ficam registrados.", "Cancelar", and "Descartar". "Cancelar" SHALL close it and send nothing; "Descartar" SHALL send the discard of that document. On success the page SHALL show the discarded document and the recent triages SHALL be read again. A refusal (`409`) SHALL show the API's sentence in the confirmation; any other failure "Não foi possível descartar. Tente novamente.".

#### Scenario: Seller discards a document waiting for review

- **WHEN** a seller opens another document waiting for review, chooses "Descartar documento", and confirms with "Descartar"
- **THEN** the discard of that document is sent once, the page shows "Descartado" with who and when, and the recent triages are read again

#### Scenario: Cancel

- **WHEN** the person chooses "Descartar documento" and then "Cancelar"
- **THEN** the confirmation closes, nothing is sent, and the document actions stay

#### Scenario: No discard for a draft or a contract

- **WHEN** the triage status is "Rascunho criado: pedido 42" or "Contrato cadastrado"
- **THEN** the page has no "Descartar documento"

#### Scenario: Refused by the API

- **WHEN** the API answers `409` "Este documento já virou rascunho ou contrato e não pode ser descartado."
- **THEN** the confirmation shows that sentence

#### Scenario: Failure

- **WHEN** the discard fails with `500`
- **THEN** the confirmation shows "Não foi possível descartar. Tente novamente."

### Requirement: A discarded document

Opening a discarded triage SHALL show the status "Descartado" and "Descartado por <nome> em DD/MM/AAAA às HH:MM." in America/Recife, or "Descartado em DD/MM/AAAA às HH:MM." when the API answers no name, with "Voltar para a triagem" linking to `/importar`. It SHALL NOT show any action: no draft, forward, contract check, illegible links, or "Descartar documento".

#### Scenario: Reopening a discarded document

- **WHEN** the API answers another document discarded by "Patrícia Lins" at 2026-12-11T20:00:00Z
- **THEN** the page shows "Descartado por Patrícia Lins em 11/12/2026 às 17:00.", "Voltar para a triagem", and no "Encaminhar" or "Descartar documento"

#### Scenario: A discarded order

- **WHEN** the API answers a discarded order
- **THEN** the page has no "Criar rascunho" and no customer choice

#### Scenario: Who discarded no longer exists

- **WHEN** the API answers `discardedBy: null`
- **THEN** the page shows "Descartado em 11/12/2026 às 17:00."

#### Scenario: Screens on a phone

- **WHEN** the confirmation is open on `/importar/{id}` at `390 px`, and a discarded triage is opened, and both are scanned by an automated WCAG 2.1 A and AA audit
- **THEN** there is no horizontal overflow and zero violations
