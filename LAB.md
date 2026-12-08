# 04. MCP e sandbox

**Tempo sugerido:** 25 min.

## Problema

A loja tem um atendimento simulado. O chamado fictício `LAB-104` pergunta por que houve cobrança de frete no pedido do Kit Completo com o cupom `TREINO30`. Consulte o chamado e explique a cobrança com evidências da API, do banco e do evento de criação do pedido. Demonstre também o limite de escrita do sandbox de leitura.

## Técnica a utilizar

Use o servidor local `codex_labs_support`, incluído na branch, para consultar chamados fictícios. O MCP (Model Context Protocol) permite que o Codex use as ferramentas de consulta desse servidor. Cruze as fontes pelo ID do pedido e verifique as permissões do sandbox.

## Resultado esperado

O mesmo ID e os valores que explicam o relato são identificados nas fontes pertinentes. A entrega contém as consultas de suporte, a correlação do pedido, a negação da tentativa de escrita e a ausência do marcador. Uma indisponibilidade do sandbox deve ser registrada como etapa pendente.

O [LAB.HOWTO.md](LAB.HOWTO.md) reúne o passo a passo e os comandos de apoio.
