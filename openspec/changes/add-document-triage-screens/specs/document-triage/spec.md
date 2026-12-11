## ADDED Requirements

### Requirement: Send a PDF

`/importar` SHALL show "Triagem de documentos" to `VENDEDOR` and `GERENTE` with the sentence "Envie qualquer documento que um cliente mandou. O agente diz se é pedido, contrato ou outro documento, e de qual cliente, consulta o portal e propõe o que fazer. Nada é gravado nem enviado sem a sua confirmação." and an area "Arraste o documento aqui ou clique para escolher" with "PDF com texto ou só imagem (digitalizado, foto). Até 10 MB.". The page SHALL refuse, without calling the API, a file that is not a PDF ("O arquivo precisa ser um PDF.") or above 10 MB ("O PDF passa do limite de 10 MB."). It SHALL send the PDF as `application/pdf` with its name in `X-File-Name`, show "O agente está lendo o documento e consultando o portal…" while waiting, and open `/importar/{id}` with the answer. A refusal SHALL show the API's sentence for `400`, `413`, `415`, and `429`, and "Não foi possível enviar o documento. Tente novamente." for any other failure, keeping the page.

#### Scenario: Send an order

- **WHEN** a seller chooses "pedido-ficticio.pdf" and the API answers the triage with id `D1`
- **THEN** the request carries the PDF bytes, `Content-Type: application/pdf`, and `X-File-Name: pedido-ficticio.pdf`, the waiting sentence shows, and the page opens `/importar/D1` with the result

#### Scenario: Not a PDF or too large

- **WHEN** the person chooses a PNG, or a PDF of 11 MB
- **THEN** the page shows "O arquivo precisa ser um PDF." or "O PDF passa do limite de 10 MB." and sends nothing

#### Scenario: Too many uploads

- **WHEN** the API answers `429` with "Muitos documentos enviados. Tente novamente mais tarde."
- **THEN** the page shows that sentence and stays on `/importar`

#### Scenario: Failure

- **WHEN** the upload fails with `503` or the network fails
- **THEN** the page shows "Não foi possível enviar o documento. Tente novamente."

### Requirement: Result next to the document

`/importar/{id}` SHALL show the PDF next to the result (stacked below 1024 px), with the title "Resultado da triagem", the file name, "O agente classificou como" with the kind ("Pedido", "Contrato", "Outro documento", "Não lido") and the reason, and the status label the API answers. When the document has alerts, it SHALL show "O documento tem texto pedindo ações ao sistema." with each alert and "O portal não segue instruções de documentos: nada foi aprovado e nenhum desconto foi aplicado. O texto aparece só para você ler.". It SHALL show "Passos do agente · N" with each step in order: its label ("Ler e classificar o documento", "Buscar cliente pelo CNPJ", "Buscar cliente pelo nome", "Buscar produto pelo código", "Buscar produto pela descrição") and its result in Portuguese (a kind read as its label, "Nada encontrado" when the step found nothing, codes and counts as answered), and the sentence "O agente só consulta: ele não grava, não envia e não aprova nada. Cada triagem fica registrada com estes passos.". The PDF SHALL be read through the session and shown from memory, with "Abrir em outra aba"; when it cannot be read, "Não foi possível mostrar o PDF.". A triage that is not found, or an address whose id the API refuses (`404` or `400`), SHALL show "Documento não encontrado." with a link back to `/importar`; another failure "Não foi possível carregar a triagem." with "Tentar novamente".

#### Scenario: Order result

- **WHEN** a seller opens `/importar/D1` and the API answers an order of Elétrica Fictícia Um found by CNPJ, with one alert and three steps
- **THEN** the page shows the PDF, "Pedido", the reason, "Aguardando revisão", the alert with the sentence, and "Passos do agente · 3" with "Ler e classificar o documento: Pedido", "Buscar cliente pelo CNPJ: C0001", and "Buscar produto pelo código: 1 de 1" in order

#### Scenario: PDF from memory

- **WHEN** the result page opens
- **THEN** it reads `/api/v1/documents/D1/content` with the session and shows it in a frame titled "PDF enviado: pedido-ficticio.pdf" from a `blob:` address

#### Scenario: Another seller's document

- **WHEN** the API answers `404` for the triage
- **THEN** the page shows "Documento não encontrado." and a link to `/importar`

#### Scenario: Malformed address

- **WHEN** the API answers `400` for the id in the address
- **THEN** the page shows "Documento não encontrado." and a link to `/importar`

### Requirement: Customer of the triage

The result SHALL show the customer: found by CNPJ ("Identificado pelo CNPJ do documento", with legal name, code, CNPJ, city and state, and "carteira de <seller>"); candidates ("O documento não tem CNPJ. Ele cita “<printed name>”. Escolha o cliente:" with one option per candidate); or none found ("Nenhum cliente encontrado. Busque o cliente:"). Every case SHALL offer "Buscar outro cliente…", which searches with the portal's customer search, inside the user's portfolio (RN-08). The chosen customer SHALL be the one the draft uses.

#### Scenario: Choose among candidates

- **WHEN** the API answers two candidates and the seller chooses the second
- **THEN** the second is the chosen customer

#### Scenario: Search another customer

- **WHEN** the seller searches "Fictícia" in "Buscar outro cliente…" and chooses Comercial Fictícia Dois
- **THEN** the customer search is asked for "Fictícia" and Comercial Fictícia Dois becomes the chosen customer

### Requirement: Order turned into a draft

For an order, the result SHALL show "Itens lidos · N" with, for each line, the text of the document (description, printed code, quantity, and unit), the catalog product, the quantity, and the situation: "Conferido" (matched), "Revisar" with the API's reasons (review), or "Sem produto do catálogo" (no match). The draft SHALL follow the proposed draft lines: a line to review SHALL have an editable quantity and a "Conferido" check; a line without a product SHALL offer "Escolher produto" (the portal's product search) or "Remover"; once a product is chosen, the line SHALL also have an editable quantity and a "Conferido" check, since the printed quantity may be in another unit. "Criar rascunho" SHALL be enabled only when a customer is chosen, every line to review is checked with a whole quantity of at least 1, every line without a product has one (checked, with a whole quantity of at least 1) or was removed, and at least one line remains; otherwise a hint says what is missing. Creating the draft SHALL send the customer and the lines (`productCode`, `quantity`), never a price (RN-05), and on success show "Rascunho criado: pedido N" with "Abrir o rascunho" (`/pedidos/novo?cliente=<code>`). A `409` with an open draft SHALL open the dialog "Esse cliente já tem um pedido em montagem (pedido N)." with "Acrescentar ao pedido", "Substituir os itens", "Ver o rascunho" (another tab), and "Cancelar". A `409` with another open order or a document already drafted SHALL show the API's sentence with a link to that order; `403` SHALL show "Esse cliente é de outra carteira. Escolha um cliente da sua carteira."; `422` or `400` the API's sentence. A triage already drafted SHALL show its status and "Abrir o rascunho" instead of "Criar rascunho".

#### Scenario: Create the draft after the review

- **WHEN** a seller has a customer found, checks the one line to review with quantity 3, removes the line without a product, and chooses "Criar rascunho"
- **THEN** the request carries the customer code and the lines with their quantities and no price, and the page shows "Rascunho criado: pedido 42"

#### Scenario: Disabled until reviewed

- **WHEN** a line to review is not checked, or no customer is chosen
- **THEN** "Criar rascunho" is disabled and the hint says what is missing

#### Scenario: Choose a product for a line without one

- **WHEN** the seller chooses "Escolher produto" on a line without a product, searches "tomada", and picks P00047
- **THEN** the line uses P00047 with a quantity and a "Conferido" check, and counts as resolved once checked with a whole quantity

#### Scenario: Customer with an open draft

- **WHEN** the API answers `409` with the open draft 17 and the seller chooses "Acrescentar ao pedido"
- **THEN** the request is sent again with `mode: add` and the page shows "Rascunho criado: pedido 17"; "Substituir os itens" sends `mode: replace`, and "Ver o rascunho" opens `/pedidos/novo?cliente=<code>` in another tab without sending anything

#### Scenario: Customer of another portfolio

- **WHEN** the API answers `403`
- **THEN** the page shows "Esse cliente é de outra carteira. Escolha um cliente da sua carteira."

### Requirement: Contract and other documents

For a contract, the result SHALL show "Proposta do agente: cadastrar o contrato <number>" with start, end, notice days, and notice deadline as proposed. A `GERENTE` SHALL see "Conferir o cadastro" linking to `/contratos/conferir/{id}`; a `VENDEDOR` SHALL see "Quem cadastra contratos é a gerente comercial." and "Encaminhar para a gerente". For another document, the result SHALL show "Resumo" with its points and "Sugestão do agente: encaminhar para o financeiro" or "para a gerente comercial", a choice "Financeiro" or "Gerente comercial" starting at the suggestion, and "Encaminhar". Forwarding SHALL show the status the API answers ("Encaminhado para o financeiro" or "Encaminhado para a gerente"); a failure "Não foi possível encaminhar. Tente novamente.".

#### Scenario: Seller forwards a contract

- **WHEN** a seller opens a contract and chooses "Encaminhar para a gerente"
- **THEN** the request carries `to: GERENTE` and the page shows "Encaminhado para a gerente"

#### Scenario: Manager checks a contract

- **WHEN** a manager opens a contract
- **THEN** the page shows "Conferir o cadastro" linking to `/contratos/conferir/D2` and no forward button

#### Scenario: Bank slip to finance

- **WHEN** a seller opens another document with three summary points and destination `FINANCEIRO`, and chooses "Encaminhar"
- **THEN** the page shows the three points, "Sugestão do agente: encaminhar para o financeiro", "Financeiro" chosen, and then "Encaminhado para o financeiro"

### Requirement: Illegible file

For an illegible file, the result SHALL show "Não foi possível ler este arquivo." and "O documento ficou registrado como não lido. Confira se é o arquivo certo ou peça outro ao cliente.", with "Enviar outro documento" (`/importar`) and "Montar pedido manualmente" (`/clientes`, where the draft starts), and no order, customer choice, or forward.

#### Scenario: Illegible

- **WHEN** the API answers kind `illegible`
- **THEN** the page shows both sentences and both links, and no "Criar rascunho"

### Requirement: Recent triages

`/importar` SHALL show "Triagens recentes" with the triages the API answers, in its order, in a table with Documento (the file name linking to `/importar/{id}`), Enviado em ("DD/MM/AAAA às HH:MM" in America/Recife), Enviado por (`GERENTE` only), Tipo, Cliente (legal name, or "—"), and Situação (the status label). When empty, "Nenhum documento enviado ainda."; while loading, "Carregando triagens..."; on failure, "Não foi possível carregar as triagens." with "Tentar novamente". A new upload SHALL appear in the list without reloading.

#### Scenario: Seller's list

- **WHEN** a seller opens `/importar` and the API answers two triages, one drafted as order 42 and one waiting
- **THEN** the table shows both, with "Rascunho criado: pedido 42" and "Aguardando revisão", no Enviado por column, and the file names linking to their results

#### Scenario: Manager's list

- **WHEN** a manager opens `/importar`
- **THEN** the table has the Enviado por column

#### Scenario: Screens on a phone

- **WHEN** `/importar` and `/importar/{id}` are opened at `390 px` and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** there is no horizontal overflow outside the tables and zero violations
