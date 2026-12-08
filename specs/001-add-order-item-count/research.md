# Pesquisa técnica

## Origem e cálculo do total

**Decisão** Somar `order.items[].quantity` a partir de zero no ramo de sucesso do GET, usando o pedido retornado por `store.find`.

**Justificativa** Em `apps/api/src/store.ts`, o SQLite guarda os itens em `items_json` e o repositório já decodifica esse campo. O cálculo em TypeScript percorre os itens uma vez e usa as quantidades gravadas na época da compra. O Node.js 24 já oferece o módulo `node:sqlite` usado pelo projeto.

**Alternativas consideradas** Calcular em SQL faria a consulta depender da extração do JSON em um ponto que já recupera todos os itens. Materializar o total exigiria migração, preenchimento retroativo e manutenção do campo a cada escrita.

## Limite da mudança de contrato

**Decisão** Acrescentar o campo somente à resposta HTTP 200 da consulta, ao montar o JSON com os dados retornados pelo repositório. Preservar o tipo compartilhado `Order`.

**Justificativa** O POST e o checkout em `apps/web/src/App.tsx` usam a representação atual. A consulta tem seu próprio ramo para pedido inexistente. As comparações de igualdade entre GET e POST em `tests/api.test.ts`, `tests/dev.test.ts` e `docs/exemplos/checkout-proof/collect.mjs` precisam incluir o total esperado apenas no GET.

**Alternativas consideradas** Ampliar o tipo compartilhado ou o retorno do repositório propagaria um dado específico da consulta para outros usos do pedido.

## Prova de compatibilidade com dados existentes

**Decisão** Combinar fixture gravada diretamente no SQLite temporário dos testes com a comparação HTTP do mesmo pedido no SQLite do clone antes e depois da edição.

**Justificativa** A fixture comprova leitura do formato persistido sem depender do POST. O pedido fictício de referência já existe neste clone com quantidades 2 e 3. O reinício do servidor valida a reabertura do banco, e o caso de quantidade 4 cobre a aceitação da especificação.

**Alternativas consideradas** Criar novamente o pedido de referência produziria outro ID. Testar apenas pedidos gerados pelo POST após a mudança deixaria descoberta a leitura de dados anteriores.

## Ambiente de execução

**Decisão** Usar Node.js 24 e pnpm 11.25.0, conforme `package.json`, e as rotinas existentes de desenvolvimento e teste.

**Justificativa** O Plan Mode registrou pnpm 12 após uma falha de ativação. Conferir a versão efetivamente executada antes da preparação mantém a validação na stack fixada.

**Alternativas consideradas** Usar o pnpm disponível sem conferir a versão deixaria a validação fora da faixa definida pelo projeto.
