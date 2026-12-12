## ADDED Requirements

### Requirement: Triage breaker board

While a PDF is sent and read, the triage page SHALL show the triage board in place of the drop area: the file name, four breakers in order ("Lendo o PDF", "Classificando", "Procurando o cliente", "Casando os produtos"), each stating its state in text, a minutes and seconds timer, and the sentence "O agente está lendo o documento e consultando o portal…". All four breakers SHALL stay working until the API answers, because the API reports the steps only at the end. From 30 seconds the board SHALL add "Documentos com muitas páginas demoram um pouco mais. Pode esperar com calma: nada é gravado nem enviado sem você conferir.". When the API accepts the document, the result SHALL open.

#### Scenario: Board while reading

- **WHEN** the seller sends `pedido-ficticio.pdf` and the API has not answered
- **THEN** the board shows the file name, the four breakers "em andamento", the timer at 00:00, and the reading sentence, and the drop area is gone

#### Scenario: Reassurance from 30 seconds

- **WHEN** the API takes 30 seconds or more
- **THEN** the timer reads 00:30 and the reassuring sentence shows, and before that it does not

#### Scenario: Success opens the result

- **WHEN** the API accepts the document
- **THEN** the triage result opens

### Requirement: Tripped triage board

When the upload fails at the API, the board SHALL trip: every breaker states "desarmou", the board reads "Disjuntor desarmou", the heading "Não foi possível ler o documento" shows with the API's sentence (or the general sentence), and three actions SHALL be offered: "Tentar de novo", which sends the same file again, "Escolher outro arquivo", which brings back the drop area (for a file the API refused), and "Montar o pedido à mão", a link to a new order. A file refused before sending (not a PDF, above 10 MB) SHALL keep the drop area and its message.

#### Scenario: Failure trips the board

- **WHEN** the API answers 503
- **THEN** the breakers read "desarmou", "Não foi possível ler o documento" and "Não foi possível enviar o documento. Tente novamente." show, focus moves to "Tentar de novo", and "Montar o pedido à mão" links to `/pedidos/novo`

#### Scenario: Try again sends the same file

- **WHEN** the seller chooses "Tentar de novo"
- **THEN** the same file is sent again, the breakers read "em andamento" again, and the timer starts at 00:00

#### Scenario: Choose another file

- **WHEN** the API refused the file and the seller chooses "Escolher outro arquivo"
- **THEN** the drop area comes back and another file can be sent

#### Scenario: Refused file keeps the drop area

- **WHEN** the seller chooses a PNG
- **THEN** the drop area stays with "O arquivo precisa ser um PDF." and no board shows

### Requirement: Triage board motion

The triage board SHALL animate only the busbar while working, by `transform`, as its single infinite animation; it SHALL pause while hidden, and with reduced motion nothing on it SHALL move. Layout SHALL run at most once per second, for the timer. The board SHALL use no blur.

#### Scenario: Board motion budget

- **WHEN** the board is working
- **THEN** exactly one infinite animation runs on the board, layout runs at most once per second (the timer), and with reduced motion no animation runs
