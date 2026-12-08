# Contrato HTTP de pedidos

## `GET /api/orders/:id`

O segmento `id` aceita letras ASCII, dígitos e hífens, conforme o roteamento atual.

| Condição | Status | Corpo JSON |
| --- | --- | --- |
| Pedido encontrado | `200` | Objeto com `id`, `createdAt`, `subtotalCents`, `discountCents`, `shippingCents`, `totalCents`, `couponCode` e `items`, mais `itemCount` na raiz. |
| ID aceito e ausente | `404` | `{"error":{"code":"ORDER_NOT_FOUND","message":"Pedido não encontrado."}}` |

`itemCount` é um número JSON igual à soma de `items[].quantity`. Duas linhas com quantidades 2 e 3 produzem `5`. Uma linha com quantidade 4 produz `4`. Todos os campos anteriores, inclusive dentro de `items`, mantêm nomes, tipos e valores. O contrato cobre pedidos novos e preexistentes. Consulte o [modelo de dados](../data-model.md).

## `POST /api/orders`

A entrada JSON continua usando `items` com `productId` e `quantity`, além de `couponCode` opcional. Permanecem as regras de aceitação e validação atuais.

| Condição | Status | Corpo JSON |
| --- | --- | --- |
| Criação válida | `201` | Pedido criado com os campos de `Order`. A propriedade `itemCount` fica ausente. |
| Cupom inválido | `400` | `{"error":{"code":"COUPON_INVALID","message":"Cupom inválido."}}` |
| Carrinho vazio | `400` | `{"error":{"code":"ITEMS_REQUIRED","message":"Selecione ao menos um item."}}` |

Para uma unidade do Kit Clássico sem cupom, o POST deve retornar subtotal e total de 10000 centavos, desconto e frete de 0, cupom nulo e exatamente um item com ID kit-classico, nome Kit Clássico, quantidade 1 e preço unitário de 10000 centavos. O ID do pedido é um UUID gerado e createdAt é uma data UTC em ISO 8601. Use esse corpo como referência independente no teste.

Os erros listados são os casos de regressão exercitados no plano. As demais respostas do POST conservam seus status e corpos atuais. O tipo de conteúdo JSON e a estrutura uniforme de erros seguem a API existente.
