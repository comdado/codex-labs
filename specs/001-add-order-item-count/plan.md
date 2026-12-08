# Plano de implementação — Total de unidades do pedido

**Branch da atividade** `lab/07` · **Data** 2026-12-08 · **Entrada** [Especificação](spec.md) e plano da sessão Plan Mode

## Resumo

Adicionar `itemCount` ao JSON de sucesso de `GET /api/orders/:id` com a soma das quantidades já gravadas. O GET passa a informar o total para pedidos novos e anteriores. O POST, o 404 e os dados persistidos mantêm seus contratos.

## Contexto técnico

| Aspecto | Escolha |
| --- | --- |
| Linguagem e ferramentas | TypeScript, Node.js 24, pnpm 11.25.0 |
| Aplicação | API HTTP do Node.js e checkout web servido pelo Vite |
| Persistência | SQLite via `node:sqlite`, banco local `.data/checkout.sqlite` |
| Verificação | `node:test`, `pnpm test`, `pnpm typecheck`, `pnpm build` e provas HTTP na URL de `pnpm dev` |
| Custo e escopo | Uma passagem pelos itens de cada pedido encontrado, espaço auxiliar constante e nenhuma consulta adicional ao banco |

## Verificação da constituição

| Princípio | Avaliação antes da pesquisa e após o desenho |
| --- | --- |
| I. Contratos e dados | Alteração aditiva no GET 200, regressão do POST e 404, comparação do mesmo ID no SQLite do clone. |
| II. Escopo | Branch `lab/07`, alteração futura restrita à resposta da consulta e às verificações afetadas. |
| III. Evidência | Roteiro prevê HTTP antes e depois, teste com dados anteriores e verificações automatizadas. |
| IV. Stack | Ferramentas, dependências e armazenamento atuais atendem ao escopo. |
| V. API | Roteiro preserva a estrutura de erro e guarda status e corpos HTTP em `/tmp`. |

Os cinco princípios foram atendidos no desenho. A execução das verificações pertence à etapa de implementação.

## Estrutura

- `apps/api/src/server.ts` recebe a mudança no ramo GET 200.
- `apps/api/src/store.ts` e `packages/checkout/src/order.ts` fornecem a leitura e o tipo existentes.
- `tests/api.test.ts` cobre contrato, persistência, concorrência e erros. `tests/dev.test.ts` cobre a leitura após reinício.
- `docs/exemplos/checkout-proof/collect.mjs` consome GET e POST. `apps/web/src/App.tsx` consome o POST.
- [Pesquisa](research.md), [modelo de dados](data-model.md), [contrato HTTP](contracts/orders.md) e [roteiro de validação](quickstart.md) detalham o desenho aprovado para planejamento.

## Sequência de execução

1. Confirmar versões, preparar o checkout e registrar o GET anterior do pedido já persistido e o 404. Usar o ID de referência deste clone e preservar o banco entre as execuções.
2. Atualizar as comparações GET/POST no teste da API, no teste de reinício e no coletor de exemplo. Confirmar explicitamente a ausência do campo no POST e comparar o GET integral com o pedido criado acrescido do total esperado. No reinício, usar o mesmo SQLite temporário e confirmar o total 1.
3. Em `tests/api.test.ts`, inserir diretamente no SQLite temporário um pedido fictício com quantidades 2 e 3 no formato atual. Conferir GET 200 e igualdade integral com a fixture acrescida de `itemCount: 5`. Cobrir também o caso novo com quantidade 4, o 404 com corpo exato e os erros de criação com status e corpo. Compare o POST 201 com a referência independente do contrato. Execute os testes antes de alterar a rota e confirme que as novas asserções do GET falham pela ausência do campo. Preservar as asserções de concorrência, valores monetários, persistência e eventos.
4. No ramo de pedido encontrado em `server.ts`, somar as quantidades com valor inicial zero e acrescentar o total ao objeto enviado pelo GET. Reutilizar o retorno de `store.find`.
5. Reiniciar o checkout no mesmo clone, repetir os GETs com os mesmos IDs e comparar os JSONs integralmente. Criar os pedidos fictícios da validação do POST e dos totais 1 e 4. Executar as três verificações do projeto.

## Rastreabilidade do aceite

| Requisito | Evidência prevista |
| --- | --- |
| RF-001 a RF-003 e CS-001 | Fixture SQL 2 + 3, prova HTTP do mesmo pedido antes/depois e pedidos novos com quantidades 1 e 4. |
| RF-004 e CS-002 | GET de ID inexistente antes/depois e teste de igualdade exata do 404. |
| RF-005, CS-002 e CS-003 | POST 201 sem o campo, regressões de POST 400, comparações integrais, teste de reinício, prova no checkout local e verificações automatizadas. |

## Complexidade

O desenho reutiliza a rota e os dados disponíveis, sem exceções à constituição.
