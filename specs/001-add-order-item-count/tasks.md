---
description: "Tarefas de implementação e validação do total de unidades do pedido"
---

# Tarefas — Total de unidades do pedido

**Entradas** [Especificação](spec.md), [plano](plan.md), [pesquisa](research.md), [modelo de dados](data-model.md), [contrato HTTP](contracts/orders.md) e [roteiro de validação](quickstart.md).

**Formato** `TNNN [P?] [USn?]`. As tarefas com `[P]` podem ser executadas em paralelo após suas dependências. Os identificadores RF e CS remetem à especificação. As etapas numeradas remetem à sequência de execução do plano.

## Fase 1 — Preparação

- [X] T001 Confirmar a branch `lab/07`, Node.js 24 e pnpm 11.25.0 conforme `LAB.md` e `package.json`. Executar `pnpm run setup` e iniciar `pnpm dev`, anotando a URL local exibida segundo `specs/001-add-order-item-count/quickstart.md` (plano, etapa 1).

## Fase 2 — Evidência anterior à alteração

- [X] T002 Na URL local, executar os GETs de referência de `specs/001-add-order-item-count/quickstart.md` antes de editar a API. Registrar em `/tmp/lab07-sdd.XXXXXX/get-antes.txt` o HTTP 200 com quantidades 2 e 3 e ausência de `itemCount` para o ID do pedido de referência do clone. Registrar em `/tmp/lab07-sdd.XXXXXX/inexistente-antes.txt` o GET de `pedido-inexistente` com status 404 e corpo exato de `specs/001-add-order-item-count/contracts/orders.md`. Preservar o diretório real criado por `mktemp`, os dois IDs e `.data/checkout.sqlite` para a prova posterior (RF-002 a RF-004, CS-001 a CS-003, plano, etapa 1).

## Fase 3 — US1 · Consultar o total de unidades (P1)

**Objetivo** Retornar o total nos GETs de pedidos novos e anteriores.

**Teste independente** Consultar uma fixture SQLite com quantidades 2 e 3 e um pedido novo com quantidade 4. Exigir HTTP 200 e igualdade profunda do JSON com os dados esperados acrescidos de `itemCount` numérico igual a 5 e 4, respectivamente.

### Regressão automatizada

- [X] T003 [US1] Em `tests/api.test.ts`, inserir diretamente na tabela `orders` do SQLite temporário uma fixture fictícia de duas linhas com quantidades 2 e 3. Exigir GET 200 com igualdade profunda ao pedido da fixture acrescido de `itemCount: 5`. Aplicar as definições de `data-model.md` para `Order.id`, `Order.createdAt`, `Order.subtotalCents`, `Order.discountCents`, `Order.shippingCents`, `Order.totalCents`, `Order.couponCode`, `Order.items`, `Item persistido.productId`, `Item persistido.name`, `Item persistido.quantity` e `Item persistido.unitPriceCents` (RF-001 a RF-003, CS-001 e CS-003, plano, etapa 3).
- [X] T004 [US1] Em `tests/api.test.ts`, criar um pedido fictício com uma linha de quantidade 4 e exigir GET 200 com igualdade profunda ao corpo do POST acrescido de `itemCount: 4`. Atualizar a comparação GET/POST na cobertura existente, com o total esperado a partir das quantidades de cada entrada de teste. Manter as asserções de concorrência, valores monetários, persistência e eventos. Executar os testes da API e confirmar que as novas asserções de sucesso falham pela ausência do campo antes de T007 (RF-001 a RF-003, CS-001 e CS-003, plano, etapas 3 e 4).
- [X] T005 [P] [US1] Em `tests/dev.test.ts`, consultar após reinício do checkout o mesmo ID no mesmo SQLite temporário. Exigir HTTP 200 e igualdade profunda ao corpo do POST acrescido de `itemCount: 1`. Verificar explicitamente a ausência de `itemCount` no POST (RF-001 a RF-003, RF-005, CS-003, plano, etapa 2).
- [X] T006 [P] [US1] Em `docs/exemplos/checkout-proof/collect.mjs`, ajustar a comparação GET/POST para exigir ausência de `itemCount` no POST e igualdade profunda do GET ao corpo da criação acrescido da soma esperada das quantidades (RF-001, RF-003, RF-005, plano, etapa 2).

### Implementação

- [X] T007 [US1] Em `apps/api/src/server.ts`, usar o pedido de `store.find` para somar `items[].quantity` a partir de zero em uma passagem e acrescentar o total apenas ao JSON do GET 200. Aplicar `Resposta da consulta.itemCount` e `Item persistido.quantity` de `data-model.md`. Preservar o retorno do repositório, o tipo compartilhado, todos os campos canônicos de Order e de Item persistido do modelo, o esquema SQLite e os ramos do POST e do 404 (RF-001 a RF-005, CS-001, plano, etapa 4).
- [X] T008 [US1] Reiniciar `pnpm dev` no mesmo clone com `.data/checkout.sqlite` preservado. Na URL exibida, repetir o GET do mesmo ID registrado em T002 e salvar status e corpo em `/tmp/lab07-sdd.XXXXXX/get-depois.txt`. Exigir HTTP 200 e igualdade profunda com `get-antes.txt` após acrescentar apenas `itemCount: 5` ao JSON esperado. Comparar pelo conteúdo e reutilizar o diretório real de T002 conforme `specs/001-add-order-item-count/quickstart.md` (RF-001 a RF-003, CS-001 e CS-003, plano, etapa 5).

## Fase 4 — US2 · Manter as integrações de pedidos (P1)

**Objetivo** Comprovar a compatibilidade das respostas de criação e de pedido inexistente.

**Teste independente** Consultar um ID aceito e ausente para verificar status e corpo exatos do 404. Testar separadamente o POST válido com HTTP 201 e ausência de `itemCount`, além dos POSTs inválidos com HTTP 400 e os corpos de erro do contrato.

### Regressão automatizada

- [X] T009 [US2] Em `tests/api.test.ts`, consultar um ID em formato aceito e ausente e exigir HTTP 404 e igualdade profunda com `{"error":{"code":"ORDER_NOT_FOUND","message":"Pedido não encontrado."}}`, conforme `specs/001-add-order-item-count/contracts/orders.md` (RF-004, CS-002 e CS-003, plano, etapa 3).
- [X] T010 [US2] Em `tests/api.test.ts`, verificar no POST válido HTTP 201, igualdade profunda do corpo com a referência independente para um Kit Clássico em `contracts/orders.md` e ausência explícita de `itemCount`. Valide o UUID e a data ISO gerados separadamente. Para cupom inválido e carrinho vazio, exigir HTTP 400 e corpos completos definidos em `specs/001-add-order-item-count/contracts/orders.md` (RF-005, CS-002 e CS-003, plano, etapas 3 e 4).

### Prova HTTP

- [X] T011 [P] [US2] Na URL do checkout reiniciado em T008, repetir o GET para `pedido-inexistente` e guardar status e corpo em `/tmp/lab07-sdd.XXXXXX/inexistente-depois.txt`, no mesmo diretório de T002. Exigir HTTP 404 e comparar por igualdade profunda com o JSON anterior e o corpo definido em `specs/001-add-order-item-count/contracts/orders.md` (RF-004, CS-002 e CS-003, plano, etapa 5).
- [X] T012 [P] [US2] Executar na mesma URL os POSTs fictícios com quantidades 1 e 4 e o POST de carrinho vazio de `specs/001-add-order-item-count/quickstart.md`. Guardar status e corpos em `/tmp/lab07-sdd.XXXXXX/post-{1,4,carrinho-vazio}.txt`, no diretório de T002. Conferir HTTP 201 e contrato sem `itemCount` nos válidos, comparando os valores e itens com a entrada e o contrato, e HTTP 400 com corpo exato no carrinho vazio (RF-005, CS-002 e CS-003, plano, etapa 5).

## Fase 5 — Validação final

- [X] T013 Consultar cada ID retornado pelos POSTs válidos de T012. Salvar status e corpos em `/tmp/lab07-sdd.XXXXXX/get-novo-{1,4}.txt`, no diretório de T002. Comparar HTTP 200 e JSON integral com o respectivo POST acrescido do total numérico 1 ou 4, conforme `specs/001-add-order-item-count/quickstart.md` (RF-001 a RF-003 e RF-005, CS-001 e CS-003, plano, etapa 5).
- [X] T014 Na raiz definida em `package.json`, executar `pnpm test`, `pnpm typecheck` e `pnpm build`. Guardar as saídas e os resultados no diretório de T002 em `/tmp/lab07-sdd.XXXXXX/{test,typecheck,build}.txt` e conferir a cobertura prevista em `specs/001-add-order-item-count/quickstart.md` (CS-003, plano, etapa 5).

## Dependências e ordem de execução

- T001 → T002. Capturar a linha de base antes de qualquer mudança de comportamento.
- US1 após T002. T003 → T004, enquanto T005 e T006 podem avançar em arquivos distintos. T007 segue a confirmação da falha esperada dos testes do GET. T008 depende de T007.
- US2 após T002 para as regressões. Como T009 e T010 editam o mesmo arquivo de T003 e T004, executar em sequência com essas tarefas. As asserções de compatibilidade do POST e do 404 devem passar com o comportamento anterior e após T007. T011 e T012 dependem do checkout reiniciado em T008 e podem rodar em paralelo, com IDs e provas distintos.
- A validação final sucede as duas histórias. T013 depende dos IDs de T012. T014 verifica o conjunto das alterações e regressões.

## Exemplos de execução paralela

- **US1** Após T002, atualizar o teste de reinício em T005 e o coletor em T006 enquanto T003 e T004 cobrem o contrato no arquivo de testes da API.
- **US2** Após T008, coletar o controle 404 em T011 enquanto T012 valida a criação em chamadas separadas.

## Estratégia de implementação

1. Preparar o checkout e capturar a linha de base.
2. Entregar a US1 como MVP funcional, com regressão automatizada e prova do mesmo ID preexistente. Escrever e verificar a regressão da consulta antes de alterar a API. As etapas 2 a 4 do plano fornecem o conteúdo dessas tarefas.
3. Fechar o aceite da atividade com a US2 e a validação final. Conferir o controle 404, os contratos de criação, as consultas dos pedidos novos e as três verificações do projeto.
