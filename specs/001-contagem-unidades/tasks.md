# Tarefas da contagem de unidades

A coordenação revisou as tarefas em 8 de dezembro de 2026, antes de liberar a implementação. A numeração abaixo registra a ordem aplicada.

- [x] T001 · RF-002 e RF-003. Confirmar o GET original e guardar todas as colunas da linha SQLite correspondente ao pedido com quantidades 2 e 3.
- [x] T002 · RF-001 a RF-003. Após T001, alterar o GET em `apps/api/src/server.ts` para incluir a soma de `order.items[].quantity` na resposta.
- [x] T003 · CA-001 a CA-003. Reiniciar por `pnpm dev`, consultar o pedido no mesmo banco e verificar HTTP 200, total 5, igualdade dos demais campos e do registro persistido.
- [x] T004 · CA-004 e CA-005. Na execução de T003, criar outro pedido e comparar o corpo e status 201. Consultar um ID válido e ausente e comparar o status 404, o código e a mensagem. Registrar o primeiro aceite.
- [x] T005 · RF-001 a RF-005. Após T003 e T004, atualizar as regressões de contrato em `tests/api.test.ts`, incluindo pedido anterior, soma, compatibilidade do POST e erro para ID ausente.
- [x] T006 · RF-001 a RF-003. Após T003 e T004, atualizar a expectativa em `tests/dev.test.ts` para conferir o retorno completo após o reinício.
- [x] T007. Após T005 e T006, executar testes, checagem de tipos e build.
- [x] T008 · CA-001 a CA-005. Repetir T003 e T004 após as regressões e registrar as observações no relato.
