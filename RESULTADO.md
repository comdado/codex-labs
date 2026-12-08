# Lab 07 · Contagem de unidades na consulta de pedidos

Os dois fluxos retornaram `itemCount: 5` para um pedido gravado com quantidades 2 e 3 antes da alteração. Ambos calcularam a soma ao montar a resposta do GET. A implementação entregue nesta branch é a do fluxo SDD.

## Comparação observada

| Medida | Conversa direta | Plan Mode e Spec Kit |
| --- | --- | --- |
| Primeiro aceite HTTP | 19,7 s | 213,4 s |
| Turnos até esse instante | 1 | 6 |
| Correções de produção após tentativa de aceite reprovada | 0 | 0 |
| Correções documentais após as provas | 0 | 1. A revisão de rastreabilidade corrigiu a atribuição dos testes em T005 e T006. |
| Critérios HTTP aprovados na primeira prova e na final | 4 de 4 | 4 de 4 |
| Regressões da suíte | 9 de 9. O teste da API consulta uma linha inserida no formato anterior e cobre o erro 404. | 9 de 9. A suíte confere uma linha com quantidade 3, duas linhas somando 5 e um registro anterior preservado após reinício. |
| Rastreabilidade | Enunciado, alteração da rota, testes e observações HTTP da sessão. | Discussão no Plan Mode, cinco requisitos ligados a critérios, plano técnico, oito tarefas e observações HTTP da sessão. |

O cronômetro começou no envio do enunciado em cada sessão e terminou na primeira execução em que passaram a contagem, a preservação dos demais campos, o contrato do POST e o erro de ID inexistente. A medição inclui investigação, espera entre turnos, revisão e execução da prova. Nesta rodada, as duas implementações passaram na primeira tentativa. O SDD levou mais tempo e deixou registradas as decisões sobre persistência e contratos antes de alterar o código. Uma execução de cada fluxo permite comparar esta rodada.

## Condições

Em 8 de dezembro de 2026, duas sessões efêmeras independentes do Codex CLI 0.174.0 receberam o mesmo problema e os mesmos critérios sobre a base `aa4d3f0`, com `gpt-6.1-terra` e esforço `high`. Cada ambiente teve seus próprios arquivos, instalação, processo e banco. A conversa direta ocorreu em uma cópia temporária. O fluxo SDD ocorreu nesta worktree. Node.js 24.22.3 e pnpm 11.25.0 executaram `pnpm run setup` em ambos.

O fluxo SDD começou com dois turnos em `collaborationMode=plan`. A revisão acrescentou a comparação da linha SQLite inteira e a distinção pelo código `ORDER_NOT_FOUND`. O GitHub Spec Kit 1.4.9, inicializado com a integração Codex, gerou especificação, plano e tarefas pelas skills `speckit-specify`, `speckit-plan` e `speckit-tasks`. A coordenação revisou cada documento antes da etapa seguinte e confirmou que código e testes ainda correspondiam à base ao liberar a implementação. [Plano discutido](specs/001-contagem-unidades/plan-mode.md) · [Especificação](specs/001-contagem-unidades/spec.md) · [Plano técnico](specs/001-contagem-unidades/plan.md) · [Tarefas](specs/001-contagem-unidades/tasks.md) · [GitHub Spec Kit](https://github.com/github/spec-kit)

No momento da aprovação das tarefas, T001 já estava concluída e T002 a T008 estavam abertas. A cópia recuperada em `sdd-tasks-aprovadas.md` reproduz o SHA-256 registrado em `sdd-gate.json` (`677c6649c52af112be8e693458e974b71f907658a40d0db508b4f650282de5d2`). O commit `2d23724` marcou as sete tarefas restantes como concluídas. Na revisão posterior, a lista passou a identificar onde cada cenário foi exercitado. T005 verifica pelo HTTP pedidos recém-criados e o erro 404 em `tests/api.test.ts`. T006 verifica o pedido anterior e a integridade do SQLite após o reinício em `tests/dev.test.ts`.

O ensaio inicial das duas sessões encontrou uma restrição de `bwrap` antes da leitura do projeto. Ambas recomeçaram em sessões novas com o mesmo perfil de execução permitido. O tempo de preparação ficou fora do cronômetro.

## Prova HTTP e dados persistidos

Pela URL de `pnpm dev`, um POST criou um pedido com duas unidades de Kit Clássico, três de Kit Completo e cupom TREINO30. A API respondeu 201 e gravou o total de 53.000 centavos. O GET original respondeu 200 com os oito campos anteriores e omitiu a contagem. A rota serializava diretamente o pedido recuperado do SQLite.

| Ambiente | URL usada | ID criado na versão anterior e consultado nas provas |
| --- | --- | --- |
| Direto | `http://127.0.0.1:19070` | `445694f1-c3da-4c42-86bf-a950de6a0463` |
| SDD | `http://127.0.0.1:19072` | `eaf9039f-bf65-496d-b51e-1166f65744e8` |

Depois da mudança, cada serviço reiniciou com seu SQLite anterior. O GET do ID original retornou o mesmo corpo acrescido de `itemCount: 5`. A consulta `SELECT * FROM orders WHERE id = ?` confirmou igualdade de todas as colunas com a captura original, inclusive de `items_json`.

Na mesma execução, outro POST retornou 201 com os mesmos oito campos, novo ID, nova data de criação e os mesmos itens e valores. O corpo omitiu `itemCount`. O GET de `/api/orders/ausente-lab-07` retornou 404 com `{"error":{"code":"ORDER_NOT_FOUND","message":"Pedido não encontrado."}}`. As provas ocorreram antes das regressões e se repetiram depois de `pnpm test`, `pnpm typecheck` e `pnpm build` aprovados. Um preload externo mapeou as portas da aplicação apenas durante a validação.

As evidências locais estão em `/tmp/codex-evidence-labs-LdmSqx/07/`. Os prefixos `direct-` e `sdd-` identificam os arquivos de cada fluxo. `baseline.json`, `first.json` e `final.json` com esses prefixos guardam respostas e linhas SQLite. Os arquivos `events.jsonl` registram turnos e tempos. `sdd-gate.json` registra os hashes dos documentos revisados antes da implementação. A cópia executada na conversa direta está em `direct/`.

## Reprodução da regressão versionada

Após o experimento, repetimos o mesmo `tests/dev.test.ts` nas três versões da aplicação. O teste inicia o servidor de `pnpm dev`, usa a URL publicada, cria um pedido por HTTP e verifica o corpo completo do POST 201. Após o reinício, confere o erro `ORDER_NOT_FOUND` para um ID ausente e consulta o pedido `pedido-anterior`, gravado no SQLite com quantidades 2 e 3 antes da inicialização. A resposta esperada para esse ID inclui o pedido completo e `itemCount: 5`. O teste também consulta o pedido novo e compara a linha SQLite antiga com a captura inicial.

| Código da API | Saída de `node --test tests/dev.test.ts` | Código de saída |
| --- | --- | --- |
| Base `aa4d3f0` | `pass 0`, `fail 1`. Para `id: 'pedido-anterior'` o diff mostrou `-   itemCount: 5`. O corpo recebido omitiu o campo. | 1 |
| Candidato SDD, blob da API `ac62d78` | `pass 1`, `fail 0` | 0 |
| Implementação direta, blob da API `947cb54` | `pass 1`, `fail 0` | 0 |

O SHA-256 do arquivo de teste nas três execuções foi `a7d887039ae9d5882cdb9bb66169119ee1c64acc2db013a2be87b52c791ddd19`. A base recebeu somente a sobreposição desse teste. A conferência dos arquivos da aplicação contra a árvore de `aa4d3f0` passou. A cópia da implementação direta veio da sessão original. Esta prova posterior preserva as medições da comparação inicial.

Para reproduzir a base e o candidato, execute na raiz da branch do PR com Node.js 24 e pnpm 11.

```sh
pnpm run setup
lab_base=$(mktemp -d)
git archive aa4d3f0 -- apps packages scripts/dev.mjs package.json pnpm-workspace.yaml tests/dev.test.ts |
  tar -x -C "$lab_base"
cp tests/dev.test.ts "$lab_base/tests/dev.test.ts"
ln -s "$PWD/node_modules" "$lab_base/node_modules"
sha256sum tests/dev.test.ts "$lab_base/tests/dev.test.ts"
(cd "$lab_base" && node --test tests/dev.test.ts)
node --test tests/dev.test.ts
```

A suíte completa do candidato passou nos nove testes. A checagem de tipos e o build também passaram. As saídas integrais e os códigos de saída locais estão em `/tmp/codex-evidence-labs-LdmSqx/07/regressao-versionada/logs/`.
