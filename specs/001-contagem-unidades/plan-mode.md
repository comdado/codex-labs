# Plano discutido no Codex

O primeiro turno em Plan Mode identificou que o SQLite já guarda a quantidade em cada item. A proposta foi somá-las ao responder à consulta e atualizar as comparações entre POST e GET em `tests/api.test.ts` e `tests/dev.test.ts`.

Na discussão, a coordenação pediu duas verificações. A primeira compara a linha inteira do mesmo pedido antes e depois da atualização. A segunda usa um ID válido e ausente para que o HTTP 404 identifique precisamente `ORDER_NOT_FOUND`.

## Sequência aprovada

1. Registrar a resposta original e a linha SQLite do pedido com quantidades 2 e 3.
2. Revisar especificação, plano técnico e tarefas do Spec Kit antes de alterar a API.
3. Somar as quantidades ao montar o corpo de `GET /api/orders/:id`.
4. Reiniciar a aplicação na mesma base e consultar o ID original. Conferir total 5, igualdade dos campos originais, HTTP 201 e corpo original na criação de outro pedido e HTTP 404 com o erro de pedido inexistente. Comparar todas as colunas do registro antigo.
5. Marcar o instante do primeiro aceite assim que as quatro verificações HTTP passarem. Atualizar as regressões, rodar testes, checagem de tipos e build. Repetir o fluxo HTTP final no mesmo banco.
