# Guia do instrutor

Use este guia com o [roteiro do aluno](aluno.md), o [checklist](checklist.md) e a [apresentação Engenharia com Agentes](https://docs.google.com/presentation/d/1nf5k-P-q9xaWqAPpITQBeQmw8VfdQ2t8TVl_fT9kwkY). Reserve 5 h 40 min para as atividades e 5 min para os slides de contexto, além de instalação e intervalos.

Antes da aula, na branch `laboratorios`, rode `pnpm run setup`, `pnpm test` e `pnpm dev`. Confirme na URL anunciada uma compra do Kit Clássico sem cupom com total `10000` e uma do Kit Completo com `TREINO30` com total `10000`. Reinicie na mesma pasta, abra a URL atual e consulte o mesmo pedido pelo ID. A aplicação e a API usam um endereço. Cada clone tem `.data/checkout.sqlite`. Trocar de branch na mesma pasta reutiliza os pedidos. Use clones separados para o 07, para entregas paralelas em pastas diferentes e para demonstrar um banco vazio.

Em cada atividade, confira a branch, o problema e a técnica em `LAB.md`, o código ou resposta produzida, o resultado esperado e a evidência. O `LAB.HOWTO.md` da atividade reúne o roteiro de execução; este guia mantém os gabaritos e a orientação de avaliação. Quando um recurso do Codex estiver indisponível, registre o passo como pendente e faça as verificações locais aplicáveis. Se o sandbox impedir HTTP ou teste local, colete no terminal comum e passe a saída real à sessão.

## 01. Prompt com critério de aceite · 25 min

**Apresentação** · Camadas do trabalho, pedido com critério de aceite e higiene do pedido, slides 3–6.

Em `lab/01`, a comparação de `discountedSubtotal` em `packages/checkout/src/order.ts` usa `> 10000`. O Kit Clássico retorna `shippingCents: 1000` e `totalCents: 11000`. A correção é `>= 10000` sobre o subtotal líquido.

| Caso sem cupom | Frete corrigido | Total corrigido |
| --- | ---: | ---: |
| Kit Essencial | 1000 | 10999 |
| Kit Clássico | 0 | 10000 |
| Kit Plus | 0 | 10001 |

Compare um ID no navegador, no GET e na linha do SQLite. Para conferir preservação do comportamento com cupom, Kit Completo com `TREINO30` resulta em `shippingCents: 1000` e `totalCents: 10000`. Informe se o pedido genérico deixou algum critério implícito.

### Intervalo do 01 para o 02

Mostre a instalação opcional de RTK e Ponytail uma vez no perfil de aula. Revise o alcance da configuração e os hooks com a turma. Seguir a trilha exige apenas as ferramentas do checklist. [Comandos do aluno](aluno.md#entre-os-laboratórios-01-e-02-rtk-e-ponytail) · [Slide 39](https://docs.google.com/presentation/d/1nf5k-P-q9xaWqAPpITQBeQmw8VfdQ2t8TVl_fT9kwkY/edit#slide=id.codex_contexto_instalacao)

## 02. Instruções por diretório · 25 min

**Apresentação** · Hierarquia de ingestão e regras do projeto, slides 7–8.

Na raiz, `AGENTS.md` dá os comandos gerais e o escopo dos dados fictícios. Em `apps/api`, `AGENTS.md` especifica `{error:{code,message}}` e a prova direta por HTTP. Compare sessões iniciadas separadamente nos dois diretórios do mesmo clone.

Em `lab/02`, `POST /api/orders` com `{"items":[]}` devolve 400 e `{"code":"ITEMS_REQUIRED","message":"Selecione ao menos um item."}`. Corrija `sendError` em `apps/api/src/server.ts` para construir o envelope. A segunda resposta mantém status e texto, e a contagem de pedidos fica estável.

Se o agente tiver `listen EPERM`, forneça a prova antes e depois pelo terminal normal. Se as duas sessões enviarem a mesma resposta sobre instruções, confira o diretório inicial e os arquivos carregados. [Descoberta de instruções](https://learn.chatgpt.com/docs/agent-configuration/agents-md)

## 03. Demonstração de contexto · 15 min

**Apresentação** · Contexto longo, posição e custo do turno, slides 9–10 e 12.

**Antes da demo · 2 min extras.** Para RTK, compare o volume de saída bruta e filtrada do mesmo comando. Para Ponytail, compare os tokens de saída de sessões com a mesma tarefa e o mesmo aceite. Apresente os números publicados no contexto de seus benchmarks e separe o exemplo ilustrativo de uso conjunto. [Slide 11](https://docs.google.com/presentation/d/1nf5k-P-q9xaWqAPpITQBeQmw8VfdQ2t8TVl_fT9kwkY/edit#slide=id.codex_contexto_ferramentas)

| Campo | Resposta |
| --- | --- |
| Decisão | `EXP-67` |
| Janela | 14h20 às 14h50 |
| Código | `LTS-RIO-761` |
| Condição | Lacre lilás intacto |

Atribua um ponto por campo com o mesmo sentido. Os três prompts longos devem ter o mesmo tamanho em bytes. Registre o empate quando as quatro consultas acertarem. Uma divergência permite apontar o campo e formular uma repetição controlada.

**Depois da demo · 3 min extras.** Mostre `model_auto_compact_token_limit = 256000` como limiar escolhido no exemplo do slide. Mostre como usar `CHECKPOINT.md` para retomar o 10, com pedido já registrado, provas e próximo passo. Os três passos estão no slide 11 e a configuração, no apêndice. [Slide 40](https://docs.google.com/presentation/d/1nf5k-P-q9xaWqAPpITQBeQmw8VfdQ2t8TVl_fT9kwkY/edit#slide=id.codex_contexto_compactacao) · [Configuração do Codex](https://learn.chatgpt.com/docs/config-file/config-reference)

## 04. MCP e sandbox · 25 min

**Apresentação** · Integração, filesystem, sandbox e segredos, slides 13–15.

A configuração da branch carrega `scripts/support-mcp.mjs` por STDIO. Em um clone revisado, inicie o Codex na raiz, abra `/mcp` e confira `search_tickets` e `get_ticket`. `LAB-104` aponta para `00000000-0000-4000-8000-000000000104`.

API e SQLite devem indicar `12000/3000/1000/10000` em subtotal, desconto, frete e total. O primeiro início que insere o pedido emite `order.seeded` com o ID e o total. Para obter esse evento de novo, use um clone com banco separado. O teste explícito `codex sandbox` do guia lê `package.json` e recusa a criação de `sandbox-probe.txt`. No Linux ensaiado, a recusa exibiu `EROFS` e o marcador permaneceu ausente. [MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [Sandbox](https://learn.chatgpt.com/docs/sandboxing)

## 05. Validação de quantidade e hook · 30 min

**Apresentação** · Regras no código, testes e hooks, slides 16–18.

`lab/05` enfraquece a fronteira HTTP. Com o Kit Clássico, `0` cria pedido de `1000` e `0.5` cria pedido de `6000`. O guard em `apps/api/src/validation.ts` deve rejeitar quando alguma condição for verdadeira.

```typescript
typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 99
```

Após a correção e o reinício, a resposta é `400 QUANTITY_INVALID` com contagem estável. Quantidade `2` dá total `20000`. O teste `node --test tests/quantity.test.ts` deve executar e passar. Em `/hooks`, confira o único hook didático de `Stop` antes de aprovar. O comando `node scripts/check-quantity.mjs` retorna `decision: "block"` no primeiro Stop vermelho, apresenta a pendência em `systemMessage` após uma continuação e confirma o teste quando verde. O aluno deve desativar o hook didático ao terminar. [Evento Stop](https://learn.chatgpt.com/docs/hooks#stop)

## 06. Loop com regra de parada · 30 min

**Apresentação** · Goal, Action, Check e Adjust e limites de repetição, slides 19–21.

Catálogo abre, enquanto `GET /api/health` e `POST /api/orders` devolvem `503 CHECKOUT_UNAVAILABLE`. O bloco de sondagem encerra com saída `1` após as duas respostas. Se houver falha de transporte, o bloco registra o código de saída do `curl`. O diagnóstico distingue esse caso do 503.

Após a parada e a autorização, restaure `checkoutAvailable = true` em `apps/api/src/server.ts`, reinicie na mesma branch e informe a URL atual. A recuperação exige health 200 e confirmação de Kit Clássico sem cupom com total `10000` e ID persistido. O limite de repetição vale para a sondagem, que não cria pedidos.

## 07. A mesma funcionalidade, dois fluxos · 60 min

**Apresentação** · Especificação dirigida por critérios de aceite e comparação com conversa direta, slides 22–23. [A mesma funcionalidade, dois fluxos](https://docs.google.com/presentation/d/1nf5k-P-q9xaWqAPpITQBeQmw8VfdQ2t8TVl_fT9kwkY/edit#slide=id.codex_sdd_fluxo)

Use dois clones de `lab/07` e mantenha modelo, esforço, briefing e ferramentas auxiliares iguais. O planejamento prévio e o GitHub Spec Kit são a diferença intencional do fluxo SDD. Antes de editar, faça em ambos o POST com duas unidades de Kit Clássico e três de Kit Plus. Guarde o GET da compra e de um ID inexistente. Cada clone produz seu próprio ID. A evidência compara o mesmo pedido antes e depois dentro de cada clone.

### Condução com Plan Mode e GitHub Spec Kit

Antes da aula, siga a [preparação do Lab 07](https://github.com/comdado/codex-labs/blob/lab/07/LAB.HOWTO.md#preparação-antes-da-atividade): Python 3.11+, uv, Spec Kit 1.4.8 e inicialização apenas no clone SDD. Confirme as skills na sessão nova do Codex. A instalação usa a branch existente, com hooks automáticos desativados; não exige a extensão Git.

| Tempo | Condução |
| --- | --- |
| 0–10 min | Dividir os fluxos, conferir clones, registrar o pedido anterior e apresentar o mesmo enunciado. |
| 10–20 min | No SDD, usar `/plan` para investigar e discutir compatibilidade e prova. A outra dupla pode implementar por conversa direta. |
| 20–35 min | Sair do Plan Mode, registrar a constituição e gerar/revisar especificação, plano e tarefas com as skills do Spec Kit. |
| 35–50 min | Implementar a funcionalidade, conferir pendências com `converge` e executar os mesmos casos HTTP nos dois fluxos. |
| 50–60 min | Conferir testes, comparar tempo e retrabalho e discutir rastreabilidade. |

Peça ao aluno que mostre a indicação **Plan mode** durante a investigação e a saída desse modo antes de gravar os documentos. No menu **Implement this plan?**, ele deve permanecer no planejamento ou fechar o menu; ainda haverá revisão da especificação e das tarefas antes da implementação. O passo a passo e os comandos estão no `LAB.HOWTO.md`.

Explique a diferença observável: `/plan` organiza decisões na conversa; `$speckit-plan` gera o plano técnico da feature. A constituição fica em `.specify/memory/constitution.md`; os documentos abaixo ficam no diretório indicado por `.specify/feature.json`. Confira `git diff` antes de implementar: alterações em instruções geradas podem existir, mas o código da aplicação deve continuar no estado inicial.

### Gabarito de spec.md

> `GET /api/orders/:id` devolve o pedido existente com `itemCount`, um número inteiro que soma todas as quantidades. Um pedido criado antes, com quantidades 2 e 3, deve retornar 5 e preservar o conteúdo anterior do GET. O ID inexistente mantém HTTP 404 com `ORDER_NOT_FOUND` e a mensagem original. A criação de pedidos mantém seu contrato.

### Gabarito de plan.md

> Use os itens que a consulta já carrega do SQLite e derive a soma ao montar o JSON da resposta de sucesso. Preserve o armazenamento e o caminho do 404. Aproveite os casos HTTP do projeto e reutilize a prova de partida depois do reinício.

### Gabarito de tasks.md

1. Criar o pedido de referência e gravar a resposta por ID e o 404 originais.
2. Implementar a soma na resposta do GET por ID e reiniciar na mesma pasta.
3. Repetir o GET do pedido anterior e do ID inexistente.
4. Cobrir soma e preservação do contrato com regressão focada e rodar a suíte.

### Verificação

A implementação pode derivar `itemCount` com `order.items.reduce((sum, item) => sum + item.quantity, 0)` ao responder com o pedido. Remova `itemCount` da resposta nova apenas para comparar seu conteúdo com o original. Confira `itemCount: 5`, todos os outros campos iguais e o 404 original. O POST continua compatível. A comparação usa o mesmo aceite em ambos os clones.

Depois do aceite HTTP, confira `tests/api.test.ts` e `tests/dev.test.ts`. As asserções anteriores comparam o GET inteiro com o pedido do POST. Separe `itemCount` da resposta do GET, valide a soma para a entrada de cada teste e compare os demais campos com o POST. Preserve as verificações de status e rode `pnpm test` novamente nos dois fluxos.

| Medida | O que anotar em cada fluxo |
| --- | --- |
| Tempo | Do primeiro enunciado ao primeiro aceite HTTP, incluindo Plan Mode e revisão dos documentos no fluxo SDD. Anotar a instalação separadamente. |
| Retrabalho | Correções ou verificações repetidas para chegar ao aceite. |
| Cobertura | Casos comprovados, pendentes e testes pertinentes. |
| Rastreabilidade | Ligações entre pedido, regra, alteração e evidência. |

Verifique se a conversa direta partiu do mesmo enunciado e se o fluxo SDD revisou o plano da conversa e os três documentos antes da implementação. O fluxo SDD usa `speckit-constitution`, `speckit-specify`, `speckit-plan`, `speckit-tasks`, `speckit-analyze`, `speckit-implement` e `speckit-converge`; use `speckit-clarify` quando houver ambiguidades. No Codex, invoque as skills com `$` como mostra o roteiro. Compare resultados observados e condições da turma, sem premiar um fluxo por antecedência. [Spec Kit para Codex](https://github.github.io/spec-kit/integrations/codex.html)

## 08. Manager e duas entregas em paralelo · 35 min

**Apresentação** · Grafo, pragmatismo, coordenação de subagentes e paralelismo humano, slides 24–28.

Um responsável trabalha na Web, outro na API. Combine as fronteiras antes de editar. O manager recebe de cada dono os arquivos, o resultado esperado e a evidência. Integre e valide a compra completa antes de pedir revisão independente.

| Dono | Gabarito |
| --- | --- |
| Web | Filtrar a lista derivada pelo nome e pelo termo da busca em minúsculas. O estado do carrinho permanece independente do filtro. Renderizar ausência de resultados e a lista completa ao limpar. |
| API | Consultar os pedidos no SQLite em ordem decrescente de criação com limite cinco. Garantir ordem consistente em empate. Responder 200 com `{"orders":[...]}`. Preservar as rotas de POST e GET por ID. |

Antes de qualquer pedido, prove `{"orders":[]}`. No navegador, pesquise `KIT CLÁSSICO`, adicione, faça a busca sem resultado, limpe e confirme que a quantidade continua no carrinho. Finalize, copie o ID e confira esse ID no histórico via API. Após seis pedidos, confirme que a lista tem os cinco mais recentes, que o último ID aparece primeiro e que o mais antigo continua acessível pelo GET por ID.

Se usarem clones diferentes, cada dono pode salvar seus arquivos em commit local e entregar um patch com `git format-patch origin/lab/08 --stdout`. No clone de integração, confira o patch e use `git apply --check` antes de aplicar. O aceite inclui os dois diffs, o mesmo ID no navegador e na API, os testes e o parecer independente. [Subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents)

## 09. Skill de validação · 30 min

**Apresentação** · Fluxos repetitivos em skills, slides 29–31.

Confira a skill de projeto em `.agents/skills/checkout-proof/SKILL.md`. Use o coletor no terminal normal para cada pasta de evidências. Ele faz as requisições locais e grava `checkout-proof.json` e `testes.log`. Nas sessões novas, a skill confere os arquivos coletados. Se o serviço estiver fora do ar, consulte o erro e os resultados parciais. Use outra pasta para repetir.

Cada relatório deve reunir teste aprovado, health, dois POSTs 201 e os respectivos GETs 200 por ID. Clássico sem cupom tem `0/0/10000`. Completo com `TREINO30` tem `3000/1000/10000` em desconto, frete e total. IDs do POST e GET coincidem em cada caso. As duas coletas usam quatro pedidos distintos. Uma melhoria possível é exibir URL da coleta e status dos testes junto aos IDs. [Criação de skills](https://learn.chatgpt.com/docs/build-skills)

## 10. Goal com pausa e retomada · 45 min

**Apresentação** · Meta mensurável, checkpoint em disco e validação, slides 32–33.

Em `lab/10`, a interface oculta o campo e o cálculo rejeita cupons com `COUPON_UNAVAILABLE`. Confirme que um pedido sem cupom ainda funciona. O checkpoint inicial deve registrar esse ID, a falha, os critérios, os caminhos locais e o próximo passo.

| Momento | Evidência |
| --- | --- |
| Pausa | `/goal` informa `Status: paused`. O aluno guarda uma cópia de `CHECKPOINT.md`. |
| Reinício local | Mesma pasta e branch, conteúdo do checkpoint preservado e pedido antigo na API e no SQLite. Use a URL anunciada no reinício. |
| Retomada | `/goal resume` na mesma sessão e retomada pelo próximo passo do checkpoint. |
| Aceite | Kit Completo com cupom `12000 − 3000 + 1000 = 10000`, pedido anterior sem cupom preservado e código desconhecido rejeitado sem novo pedido. |

A solução restaura o campo e o envio na Web, aceita `TREINO30` e limita o desconto com `Math.min(3000, subtotalCents)` na regra. Use o líquido para decidir o frete. Cupom desconhecido devolve `COUPON_INVALID`. Colete `pnpm test`, `pnpm typecheck` e `pnpm build` e peça o registro no checkpoint.

No ensaio, a meta chegou a `stalled` enquanto aguardava evidências coletadas pelo aluno, e o pedido continuou consultável. Pause enquanto verifica fora da sessão, ou retome a meta ao trazer as provas. [Goal mode](https://learn.chatgpt.com/docs/long-running-work)

## 11. Revisão de diff com evidência · 20 min

**Apresentação** · Verificação fora do agente e responsabilidade humana na revisão, slides 34–36.

O diff da branch em relação a `origin/laboratorios` troca `discountedSubtotal >= 10000` por `subtotalCents >= 10000` em `packages/checkout/src/order.ts`. Kit Completo com `TREINO30` tem líquido `9000`. O esperado é frete `1000` e total `10000`. Na proposta, o frete é `0` e o total `9000`. O controle sem cupom com Kit Clássico permanece em `10000`.

O comentário deve citar arquivo, linha, entrada, observado e esperado. A regressão precisa exercer um desconto que leve o valor líquido para baixo do limite. A decisão de revisão deve usar o efeito real observado. [Revisão de código](https://learn.chatgpt.com/docs/code-review?surface=cli)
