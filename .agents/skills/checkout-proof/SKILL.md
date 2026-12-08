---
name: checkout-proof
description: Confira as evidências do coletor checkout-proof do Codex Labs e produza um relatório com testes, respostas HTTP e IDs dos pedidos de referência.
---

# Validação do checkout

1. Obtenha o diretório de evidências da coleta indicada pelo aluno. Leia `checkout-proof.json` e `testes.log`. Se faltarem arquivos ou acesso, peça os conteúdos e marque a verificação como pendente.
2. Confira `tests.exitCode` igual a `0` e a saída real da suíte em `testes.log`. Confira `health.status` igual a `200` e `health.body.status` igual a `"ok"`. Registre qualquer mensagem em `error`.
3. Confira em `orders` o status `201` de `post`, o status `200` de `get` e a correspondência dos IDs e dos valores nos dois `body`. Use a tabela como referência, em centavos.

| Cenário em `orders` | Subtotal | Desconto | Frete | Total |
| --- | ---: | ---: | ---: | ---: |
| `classico-sem-cupom` | 10000 | 0 | 0 | 10000 |
| `completo-com-cupom` | 12000 | 3000 | 1000 | 10000 |

4. Entregue uma tabela com verificação, valor esperado, valor observado, ID quando aplicável, estado e referência de evidência. Marque uma verificação como aprovada apenas se os arquivos sustentarem todos os valores esperados. Caso haja divergência, registre a falha e seu efeito.
   Para cada pedido, use uma linha para o POST e outra para o GET. Em cada linha, registre o status HTTP e os quatro valores monetários, esperados e observados, além do ID observado e da referência à própria resposta (`orders[i].post` ou `orders[i].get`). Na linha do GET, registre se seu ID coincide com o do POST.
5. Trabalhe somente com os arquivos coletados. As requisições e os testes são executados pelo aluno no terminal comum.
