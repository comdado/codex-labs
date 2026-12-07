# 11. Revisão de diff com evidência

**Tempo sugerido:** 20 min.

## Problema

Uma proposta altera o cálculo de frete em relação à branch de referência. É necessário decidir se ela respeita o contrato: a elegibilidade ao frete grátis considera o subtotal depois do desconto. A decisão precisa distinguir uma regressão de um comportamento correto de controle.

## Técnica a utilizar

Revisão de diff orientada por contrato e evidência observável, com hipótese, reprodução e proposta de teste de regressão. A entrega desta atividade é um parecer de revisão.

## Resultado esperado

O parecer contém o diff, a hipótese, um achado com arquivo e linha, entrada utilizada, valores esperado e observado, controle correto e decisão fundamentada. A entrega inclui um teste proposto que detectaria a regressão, sem implementar a correção durante a revisão.

O [LAB.HOWTO.md](LAB.HOWTO.md) reúne o passo a passo e os comandos de apoio.
