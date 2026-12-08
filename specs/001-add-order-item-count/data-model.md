# Modelo de dados

| Entidade | Campos e tipos | Relação e regras |
| --- | --- | --- |
| Pedido (`Order`) | `id` e `createdAt` são strings. `subtotalCents`, `discountCents`, `shippingCents` e `totalCents` são inteiros em centavos. `couponCode` é string ou nulo. `items` é uma lista de itens precificados. | Uma linha na tabela `orders`, com `id` como chave primária. Pedidos válidos têm pelo menos um item. |
| Item persistido | `productId` e `name` são strings. `quantity` é inteiro de 1 a 99 na criação. `unitPriceCents` é inteiro em centavos. | Pertence ao pedido e fica gravado no array JSON da coluna `items_json`. |
| Resposta da consulta | Campos de `Order` mais `itemCount`, número na raiz do JSON. | A soma parte de zero e usa a quantidade gravada em cada linha, sem arredondar nem revalidar a entrada histórica. Quantidades 2 e 3 produzem 5. |

O POST grava o pedido após as validações existentes. O GET lê a linha pelo ID e calcula o total com os itens persistidos. O cálculo dispensa coluna adicional, migração, preenchimento retroativo e transições de estado. Valores monetários, cupom e dados dos itens são devolvidos como armazenados.
