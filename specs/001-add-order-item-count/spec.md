# Especificação da funcionalidade — Total de unidades do pedido

**Branch da atividade** `lab/07`
**Criada em** 2026-12-08
**Status** Validada para planejamento
**Solicitação** Informar a soma das quantidades na consulta de pedidos e preservar os contratos existentes.

## Cenários de uso e testes

### História 1 — Consultar o total de unidades (P1)

Como consumidor da consulta de pedidos, quero receber o total de unidades para saber quantas unidades o pedido contém.

**Motivo da prioridade** A consulta deve fornecer o total diretamente, inclusive para pedidos já armazenados.

**Teste independente** Consultar separadamente um pedido preexistente e um pedido novo pela rota `GET /api/orders/:id`.

1. **Dado** um pedido armazenado antes da alteração com quantidades 2 e 3, **quando** o cliente consultar seu ID, **então** deverá receber HTTP 200 e `itemCount` com o valor numérico 5.
2. **Dado** um pedido criado após a alteração com um item de quantidade 4, **quando** o cliente consultar seu ID, **então** deverá receber HTTP 200 e `itemCount` com o valor numérico 4.
3. **Dado** um pedido existente, **quando** a resposta da consulta for comparada com o contrato anterior para os mesmos dados, **então** todos os campos anteriores deverão manter nomes, tipos e valores, inclusive nos objetos internos.

### História 2 — Manter as integrações de pedidos (P1)

Como consumidor da API, quero continuar criando pedidos e identificando IDs inexistentes com os contratos que minha integração já utiliza.

**Motivo da prioridade** Os consumidores existentes dependem das respostas de criação e de erro.

**Teste independente** Consultar um ID válido em formato e ausente na base. Em chamadas separadas, criar um pedido válido e exercitar os erros de criação cobertos pelo contrato existente.

1. **Dado** um ID em formato aceito que não corresponde a um pedido, **quando** o cliente consultar esse ID, **então** deverá receber HTTP 404 e o JSON `{"error":{"code":"ORDER_NOT_FOUND","message":"Pedido não encontrado."}}`.
2. **Dada** uma solicitação válida de criação, **quando** o cliente chamar `POST /api/orders`, **então** deverá receber HTTP 201 e o corpo previsto no contrato existente, com `itemCount` ausente.
3. **Dada** uma solicitação de criação rejeitada pelo contrato existente, **quando** o cliente chamar `POST /api/orders`, **então** deverá receber o mesmo status e corpo de erro estabelecidos para essa condição.

### Casos de borda

- Um pedido de uma única linha com quantidade superior a 1 retorna a quantidade da linha como total.
- Um ID em formato aceito e ausente na base retorna a resposta de erro específica de pedido inexistente.

## Requisitos

### Requisitos funcionais

- **RF-001** O JSON de sucesso de `GET /api/orders/:id` deve incluir `itemCount` como número na raiz, com a soma das quantidades de todos os itens do pedido.
- **RF-002** A consulta deve informar o total para pedidos novos e para pedidos já armazenados antes da alteração, mantendo seus dados disponíveis sem exigir que sejam recriados.
- **RF-003** A consulta de pedido existente deve manter HTTP 200 e preservar os nomes, tipos e valores de todos os campos já retornados.
- **RF-004** A consulta de ID inexistente em formato aceito deve manter HTTP 404, o código `ORDER_NOT_FOUND`, a mensagem `Pedido não encontrado.` e a estrutura `error.code` e `error.message`.
- **RF-005** `POST /api/orders` deve preservar entradas aceitas, validações, status e corpos de resposta. As respostas dessa rota devem continuar sem `itemCount`.

### Entidades principais

- **Pedido** reúne os itens armazenados e é identificado pelo ID usado na consulta.
- **Item do pedido** registra a quantidade de unidades que compõe o total do pedido.

## Critérios de sucesso

### Resultados mensuráveis

- **CS-001** Os dois cenários de consulta com sucesso, para pedido preexistente com quantidades 2 e 3 e para pedido novo com quantidade 4, retornam respectivamente 5 e 4 como números, com todos os campos anteriores preservados.
- **CS-002** A consulta de ID inexistente retorna exatamente o status e o corpo de erro definidos no RF-004. A criação válida mantém o contrato anterior e o cenário de criação rejeitada mantém seu erro.
- **CS-003** Os testes automatizados de contrato cobrem as consultas de pedido preexistente, pedido novo e ID inexistente, além da criação válida sem `itemCount` e da regressão de criação rejeitada. A validação no checkout local confirma as respostas HTTP com dados fictícios.

## Premissas e restrições

- Os pedidos preexistentes considerados seguem o contrato de dados vigente quando foram criados, que exige ao menos um item no pedido.
- A entrega futura deve manter a stack do projeto, a persistência em SQLite e os dados locais existentes.
