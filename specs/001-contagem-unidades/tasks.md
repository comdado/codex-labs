# Tarefas da contagem de unidades

A coordenação revisou as tarefas em 8 de dezembro de 2026, antes de liberar a implementação. A numeração abaixo registra a ordem aplicada.

- [x] T001 · RF-002 e RF-003. Confirmar o GET original e guardar todas as colunas da linha SQLite correspondente ao pedido com quantidades 2 e 3.
- [x] T002 · RF-001 a RF-003. Após T001, alterar o GET em `apps/api/src/server.ts` para incluir a soma de `order.items[].quantity` na resposta.
- [x] T003 · CA-001 a CA-003. Reiniciar por `pnpm dev`, consultar o pedido no mesmo banco e verificar HTTP 200, total 5, igualdade dos demais campos e do registro persistido.
- [x] T004 · CA-004 e CA-005. Na execução de T003, criar outro pedido e comparar o corpo e status 201. Consultar um ID válido e ausente e comparar o status 404, o código e a mensagem. Registrar o primeiro aceite.
- [x] T005 · RF-001, RF-003, RF-004 e RF-005. Após T003 e T004, criar pedidos de uma e duas linhas por POST em `tests/api.test.ts`. Conferir HTTP 201 e corpo completo da criação, HTTP 200 e corpo da consulta com a soma, e HTTP 404 com o erro de pedido inexistente.
- [x] T006 · RF-001 a RF-003. Após T003 e T004, preparar em `tests/dev.test.ts` um banco com o esquema anterior e um pedido de quantidades 2 e 3 antes de iniciar o serviço. Após o reinício, conferir o GET completo desse ID com total 5, a igualdade da linha SQLite e o GET do pedido criado via POST.
- [x] T007. Após T005 e T006, executar testes, checagem de tipos e build.
- [x] T008 · CA-001 a CA-005. Repetir T003 e T004 após as regressões e registrar as observações no relato.
