# Roteiro de validação local

Execute este roteiro na etapa de implementação, na raiz do clone `lab/07`. Use apenas os dados fictícios do treinamento. O [contrato HTTP](contracts/orders.md) define os corpos esperados.

## Preparar e registrar a situação anterior

1. Confirme Node.js 24 com `node --version` e pnpm 11.25.0 com `pnpm --version`. Rode `pnpm run setup` e inicie `pnpm dev` em um terminal.
2. Em outro terminal, use as funções `lab_url`, `lab_get` e `lab_order` da [preparação comum](../../docs/aluno.md#preparação-comum). Em `lab_url`, informe a URL exibida pelo checkout. Reutilize a evidência original do POST de referência, se disponível. A linha com quantidades 2 e 3 já existe no SQLite.

```bash
LAB_EVIDENCE="$(mktemp -d /tmp/lab07-sdd.XXXXXX)"
printf 'ID do pedido de referência do clone: '
IFS= read -r LAB_ORDER_ID
lab_get "/api/orders/$LAB_ORDER_ID" | tee "$LAB_EVIDENCE/get-antes.txt"
lab_get /api/orders/pedido-inexistente | tee "$LAB_EVIDENCE/inexistente-antes.txt"
```

Confirme GET 200 com as quantidades 2 e 3 e sem `itemCount`. Confirme também o 404 exato. Preserve `.data/checkout.sqlite`, o ID e os arquivos de evidência para a próxima comparação.

## Conferir depois da alteração

Reinicie `pnpm dev` no mesmo clone e atualize `lab_url` para a URL anunciada. No terminal de verificação, mantenha os valores de `LAB_ORDER_ID` e `LAB_EVIDENCE`.

```bash
lab_get "/api/orders/$LAB_ORDER_ID" | tee "$LAB_EVIDENCE/get-depois.txt"
lab_get /api/orders/pedido-inexistente | tee "$LAB_EVIDENCE/inexistente-depois.txt"
lab_order '{"items":[{"productId":"kit-classico","quantity":1}]}' | tee "$LAB_EVIDENCE/post-1.txt"
lab_order '{"items":[{"productId":"kit-classico","quantity":4}]}' | tee "$LAB_EVIDENCE/post-4.txt"
lab_order '{"items":[]}' | tee "$LAB_EVIDENCE/post-carrinho-vazio.txt"
```

Para cada POST válido, copie o ID retornado na variável `LAB_NEW_ORDER_ID`, ajuste `LAB_QUANTITY` para 1 ou 4 e execute:

```bash
lab_get "/api/orders/$LAB_NEW_ORDER_ID" | tee "$LAB_EVIDENCE/get-novo-$LAB_QUANTITY.txt"
```

| Evidência | Resultado esperado |
| --- | --- |
| Pedido de referência | Mesmo HTTP 200 e igualdade profunda do JSON anterior após acrescentar apenas `itemCount` numérico igual a 5 ao objeto esperado. |
| ID inexistente | Mesmo HTTP 404 e corpo JSON exatamente igual ao anterior e ao contrato. |
| Pedidos novos | POST 201 com o corpo de criação e ausência de `itemCount`. GET 200 com igualdade profunda ao corpo do POST acrescido do total numérico esperado, 1 ou 4. |
| Carrinho vazio | POST 400 com o corpo exato previsto no contrato. |

Compare os JSONs pelo conteúdo, independentemente da ordem das chaves. Guarde os status e corpos em `/tmp` junto com os resultados de `pnpm test`, `pnpm typecheck` e `pnpm build`. Os testes devem cobrir também a fixture inserida diretamente no SQLite temporário, o cupom inválido e a consulta após reinício.
