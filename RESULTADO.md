# Resultado do Lab 09

A [skill checkout-proof](.agents/skills/checkout-proof/SKILL.md) passou a pedir uma linha para cada resposta HTTP. O relatório revisado mostra os IDs do POST e do GET em suas próprias linhas, com os valores e a referência de cada resposta.

## Comparação das sessões

Na primeira sessão, a instrução “ID quando aplicável” resultou em uma linha por cenário com um único UUID e a observação “ID coincidente”. As respostas da API sustentavam a conclusão. Para conferir os dois IDs pelo relatório, faltava o valor de cada resposta.

| Skill | Sessão Codex | Resultado observado |
| --- | --- | --- |
| Original em `550d13b`, blob `846f797` | `01a256d9-b2fc-7a42-8a63-78fc97bd6ae7` | Duas linhas para os pedidos, cada uma com POST e GET agrupados, um ID e referência a `orders[0]` ou `orders[1]`. |
| Revisada, blob `05e9859` | `01a256da-5446-7313-b7a4-7cbbe13780b6` | Quatro linhas para os pedidos, com status, valores, UUID e referência próprios em `orders[0].post`, `orders[0].get`, `orders[1].post` e `orders[1].get`. Em cada GET, consta “ID coincide com o POST”. |

As duas sessões novas usaram Codex CLI 0.174.0, as mesmas opções e o mesmo pedido, variando o caminho da coleta. Cada sessão leu a skill da sua versão e os dois arquivos da coleta indicada.

## Coletas

As duas execuções usaram o aplicativo em `550d13b`, Node.js 24.22.3 e pnpm 11.25.0. Cada `pnpm dev` recebeu portas livres e um banco SQLite novo fora do checkout por meio de um preload local. `pnpm run setup` (instalação e build) e `pnpm typecheck` concluíram com saída `0`.

| Coleta | API / URL exibida por `pnpm dev` | Testes esperados / observados | Health esperado / observado | `error` |
| --- | --- | --- | --- | --- |
| Antes | `127.0.0.1:19090` / `http://127.0.0.1:19091` | Saída `0` e suíte aprovada / saída `0`, 8 de 8 aprovados, 0 falhas | HTTP `200`, `status: "ok"` / HTTP `200`, `status: "ok"` | `null` |
| Depois | `127.0.0.1:19092` / `http://127.0.0.1:19093` | Saída `0` e suíte aprovada / saída `0`, 8 de 8 aprovados, 0 falhas | HTTP `200`, `status: "ok"` / HTTP `200`, `status: "ok"` | `null` |

Os valores abaixo estão em centavos, na ordem subtotal, desconto, frete e total. Cada POST recebeu uma unidade do kit do cenário, com cupom `TREINO30` apenas no kit completo. Cada GET consultou o ID devolvido pelo POST correspondente.

| Coleta | Cenário | HTTP esperado → observado (POST / GET) | Valores esperados | POST observado | GET observado | Evidência no JSON |
| --- | --- | --- | --- | --- | --- | --- |
| Antes | `classico-sem-cupom` | `201 / 200` → `201 / 200` | `10000 / 0 / 0 / 10000` | `10000 / 0 / 0 / 10000` | `10000 / 0 / 0 / 10000` | `orders[0].post`, `orders[0].get` |
| Antes | `completo-com-cupom` | `201 / 200` → `201 / 200` | `12000 / 3000 / 1000 / 10000` | `12000 / 3000 / 1000 / 10000` | `12000 / 3000 / 1000 / 10000` | `orders[1].post`, `orders[1].get` |
| Depois | `classico-sem-cupom` | `201 / 200` → `201 / 200` | `10000 / 0 / 0 / 10000` | `10000 / 0 / 0 / 10000` | `10000 / 0 / 0 / 10000` | `orders[0].post`, `orders[0].get` |
| Depois | `completo-com-cupom` | `201 / 200` → `201 / 200` | `12000 / 3000 / 1000 / 10000` | `12000 / 3000 / 1000 / 10000` | `12000 / 3000 / 1000 / 10000` | `orders[1].post`, `orders[1].get` |

| Coleta / cenário | ID observado no POST | ID observado no GET | Igualdade esperada / observada |
| --- | --- | --- | --- |
| Antes / clássico | `1d804211-898f-48df-b608-5cd1283b19ed` | `1d804211-898f-48df-b608-5cd1283b19ed` | Sim / sim |
| Antes / completo | `949becb1-de0a-448a-b0ba-5e56779cc448` | `949becb1-de0a-448a-b0ba-5e56779cc448` | Sim / sim |
| Depois / clássico | `a73067ab-86c3-45f6-9c96-1943a4c39e2e` | `a73067ab-86c3-45f6-9c96-1943a4c39e2e` | Sim / sim |
| Depois / completo | `9cd629b8-970e-4284-a972-351ce88b4b61` | `9cd629b8-970e-4284-a972-351ce88b4b61` | Sim / sim |

Foram confirmados quatro UUIDs v4 distintos. Os corpos de cada par POST/GET coincidiram com o registro do mesmo ID no banco da coleta, com duas linhas em cada SQLite. As duas URLs de desenvolvimento responderam com HTTP `200` e `{"status":"ok"}` por meio do proxy. Os processos iniciados foram encerrados ao término de cada coleta.

## Comandos e evidências

Em cada versão da skill, prepare o checkout com `pnpm run setup` e inicie `pnpm dev`. Em outro terminal, use em `api` a URL exibida pelo Vite, que encaminha as requisições de `/api`, e escolha um novo diretório externo em `coleta`. Execute o coletor e, em seguida, abra uma sessão nova para produzir o relatório.

```bash
node .agents/skills/checkout-proof/collect.mjs "$api" "$coleta"

codex exec --ignore-user-config --ephemeral --sandbox danger-full-access \
  -c 'approval_policy="never"' --json -o "$coleta-relatorio.md" \
  "Use a skill \$checkout-proof deste checkout para produzir o relatório da coleta em $coleta. Pelo terminal da sessão, leia com cat .agents/skills/checkout-proof/SKILL.md e somente checkout-proof.json e testes.log desse diretório. Siga as instruções da skill e entregue o relatório final em Markdown. Faça só a leitura necessária para o pedido." \
  > "$coleta-sessao.jsonl"
```

Com os caminhos dos dois arquivos JSON em `antes` e `depois`, a verificação abaixo retornou `true`.

```bash
jq -ers '([.[].orders[].post.body.id] | length == 4 and (unique | length == 4))
  and all(.[].orders[]; .post.body.id == .get.body.id)' "$antes" "$depois"
```

Os arquivos da execução foram guardados em `/tmp/codex-evidence-labs-LdmSqx/09`. Cada subdiretório `antes` ou `depois` contém `checkout-proof.json` e `testes.log`. Na raiz das evidências estão `antes-relatorio.md`, `depois-relatorio.md`, os respectivos eventos `*-sessao.jsonl` e `verificacao-final.log` com a conferência dos dois bancos.
