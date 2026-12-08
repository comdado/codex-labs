# Especificação da contagem de unidades

Revisada em 8 de dezembro de 2026, antes do plano de execução.

## Histórias de uso

1. **Consulta de um pedido.** Quem consulta um pedido precisa conhecer a quantidade total de unidades compradas, inclusive em pedidos registrados antes da atualização.
2. **Compatibilidade.** Quem cria um pedido ou procura um ID inexistente deve continuar recebendo o contrato que já utiliza.

## Requisitos e critérios de aceite

| Requisito | Cenário | Resultado verificável |
| --- | --- | --- |
| RF-001 · CA-002 | Consultar um pedido com uma ou mais linhas | `itemCount` contém a soma das quantidades. Em uma linha, ele é igual à quantidade dessa linha. |
| RF-002 · CA-001 | Consultar um pedido criado na versão anterior com quantidades 2 e 3 | O GET pelo mesmo ID responde HTTP 200 com `itemCount` igual a 5. |
| RF-003 · CA-003 | Comparar a resposta e o pedido persistido antes e depois da consulta | Todos os campos originais da resposta e todas as colunas da linha SQLite mantêm seus valores. |
| RF-004 · CA-004 | Criar outro pedido válido com `POST /api/orders` | A criação responde HTTP 201 com o conjunto de campos anterior. `itemCount` está ausente. |
| RF-005 · CA-005 | Consultar um ID inexistente aceito pela rota | O GET responde HTTP 404 com código `ORDER_NOT_FOUND` e mensagem `Pedido não encontrado.` no objeto `error`. |

## Medição de sucesso

O primeiro aceite funcional exige as quatro verificações HTTP na mesma execução. Mede-se o intervalo entre a primeira mensagem do fluxo e a observação de total 5, igualdade dos demais campos, contrato de criação e erro de pedido inexistente. A comparação do registro antigo usa o mesmo arquivo SQLite e o mesmo identificador.
