# Plano de implementação

A coordenação revisou este plano antes de gerar as tarefas, em 8 de dezembro de 2026.

## Decisão de leitura

`apps/api/src/store.ts` já grava as linhas do pedido em `items_json`. Quando a API consulta um ID, `store.find` devolve essas linhas com a quantidade de cada uma. Em `apps/api/src/server.ts`, a resposta do GET pode somá-las em uma passagem e incluir o total junto dos campos originais. Assim, pedidos antigos usam a mesma fonte de dados dos novos.

O POST continua serializando o pedido criado pelo cálculo de checkout. O novo campo pertence à resposta de consulta. A implementação cabe na rota existente e dispensa migração de schema.

## Contratos a verificar

| Referência na especificação | Verificação pelo consumidor |
| --- | --- |
| RF-001 · CA-002 | Uma linha com quantidade N retorna N. Linhas com quantidades 2 e 3 retornam 5. |
| RF-002 · CA-001 | O GET consulta o mesmo ID gravado antes da atualização e responde HTTP 200. |
| RF-003 · CA-003 | Comparar o corpo do GET com o original, descontado apenas o campo novo. Comparar integralmente a linha persistida. |
| RF-004 · CA-004 | Um novo POST retorna HTTP 201, os mesmos campos e valores para a mesma entrada e um novo ID e instante de criação. |
| RF-005 · CA-005 | Um ID válido e ausente produz HTTP 404 com o código e a mensagem previstos na especificação. |

## Procedimento

1. Usar a resposta e a linha capturadas na versão anterior. A consulta SQLite é `SELECT * FROM orders WHERE id = ?`.
2. Após revisar as tarefas, alterar o GET. Reiniciar com `pnpm dev` no mesmo banco e obter o pedido pela URL exibida. Verificar os cinco requisitos e registrar o instante do primeiro aceite funcional.
3. Atualizar `tests/api.test.ts` e `tests/dev.test.ts`. Ambos comparam o corpo do POST com o do GET. Manter os cenários de concorrência, persistência e reinício e exercitar as novas expectativas.
4. Executar `pnpm test`, `pnpm typecheck` e `pnpm build` com Node.js 24 e pnpm 11. Repetir o procedimento HTTP sobre o registro original.
