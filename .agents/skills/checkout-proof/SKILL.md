---
name: checkout-proof
description: Confira as evidências do coletor checkout-proof do Codex Labs e produza um relatório com testes, respostas HTTP e IDs dos pedidos de referência.
---

# Validação do checkout

1. Obtenha o diretório de evidências da coleta indicada pelo aluno. Leia `checkout-proof.json` e `testes.log`. Se faltarem arquivos ou acesso, peça os conteúdos e marque a verificação como pendente.
2. Inclua a linha **Resultado da coleta** na tabela. Registre os valores observados de `ok` e `error` e aprove a linha somente com `ok: true` e `error: null`. Um campo presente com valor diferente implica **Falhou**, mesmo se os testes e os HTTPs passarem. Se faltar algum campo e nenhum valor presente indicar falha, marque **Pendente**.
3. Confira `tests.exitCode` igual a `0` e a saída real da suíte em `testes.log`. Confira `health.status` igual a `200` e `health.body.status` igual a `"ok"`.
4. Confira em `orders` o status `201` de `post`, o status `200` de `get` e a correspondência dos IDs e dos valores nos dois `body`. Use a tabela como referência, em centavos.

| Cenário em `orders` | Subtotal | Desconto | Frete | Total |
| --- | ---: | ---: | ---: | ---: |
| `classico-sem-cupom` | 10000 | 0 | 0 | 10000 |
| `completo-com-cupom` | 12000 | 3000 | 1000 | 10000 |

5. Entregue uma tabela com verificação, valor esperado, valor observado, ID quando aplicável, estado e referência de evidência. Marque uma verificação como aprovada apenas se os arquivos sustentarem todos os valores esperados. Registre o efeito de cada divergência.
6. Dê um parecer final. Use **Falhou** se alguma verificação falhou, **Pendente** se faltar evidência e nenhuma falha tiver sido confirmada, ou **Aprovado** se todas as verificações estiverem aprovadas.
7. Trabalhe somente com os arquivos coletados. As requisições e os testes são executados pelo aluno no terminal comum.
