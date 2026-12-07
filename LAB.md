# 10. Goal com pausa e retomada

**Tempo sugerido:** 45 min.

## Problema

O checkout ainda não oferece o cupom TREINO30. A nova funcionalidade deve descontar R$ 30,00, limitada ao subtotal, e calcular o frete sobre o valor líquido. Compras sem cupom continuam funcionando; códigos desconhecidos são rejeitados sem criar pedido. A entrega precisa sobreviver a uma pausa da meta e ao reinício do serviço, preservando o pedido anterior.

## Técnica a utilizar

Goal com objetivo verificável, checkpoint persistente, pausa e retomada. O acompanhamento deve preservar decisões, evidências e próximo passo durante a implementação da funcionalidade.

## Resultado esperado

Um Kit Completo com TREINO30 totaliza R$ 100,00. O pedido anterior sem cupom permanece consultável após o reinício; o código desconhecido não altera a contagem de pedidos. A entrega reúne os checkpoints inicial e final, as evidências de pausa e retomada, as provas no navegador e na API e os resultados de testes, tipos e build.

O [LAB.HOWTO.md](LAB.HOWTO.md) reúne o passo a passo e os comandos de apoio.
