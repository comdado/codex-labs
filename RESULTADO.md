# Lab 05 · Validação de quantidade e hook

A API valida a quantidade ao interpretar `POST /api/orders`, antes de calcular ou gravar o pedido. O código aceitava zero e frações porque verificava apenas o tipo e o intervalo de 0 a 99. Agora exige um inteiro de 1 a 99.

## HTTP e SQLite

Executei `curl` na URL exibida por `pnpm dev` e consultei o SQLite antes e depois de cada requisição. Usei bancos fictícios isolados para o estado inicial `9174e9c` (`http://127.0.0.1:19050`) e para o E2E final (`http://127.0.0.1:19056`). As cópias de execução ficaram em `/tmp`. Um preload externo mapeou as portas de desenvolvimento para a faixa reservada ao laboratório.

| Quantidade | HTTP inicial | Pedidos antes → depois | HTTP final | Pedidos antes → depois |
| --- | --- | --- | --- | --- |
| `0` | `201` | 0 → 1 | `400 QUANTITY_INVALID` | 0 → 0 |
| `0.5` | `201` | 1 → 2 | `400 QUANTITY_INVALID` | 0 → 0 |
| `1` | — | — | `201` | 0 → 1 |
| `99` | — | — | `201` | 1 → 2 |
| `2` | `201` | 2 → 3 | `201` | 2 → 3 |

O corpo de erro foi `{"error":{"code":"QUANTITY_INVALID","message":"Informe uma quantidade inteira entre 1 e 99."}}`. O E2E também rejeitou `-1`, `null`, `"1"`, `100`, quantidade ausente e pedido com um item válido seguido de um fracionário. Para cada `201`, a leitura por HTTP e a linha SQLite corresponderam ao ID e à quantidade retornados.

Para repetir a verificação manual, execute `pnpm run setup` e `pnpm dev` em uma cópia isolada. No mesmo diretório, em outro terminal, use a URL exibida pelo checkout. O exemplo abaixo usa a porta padrão.

```sh
checkout=http://127.0.0.1:5173
database=.data/checkout.sqlite
for quantity in 0 0.5 2; do
  sqlite3 -readonly "$database" 'SELECT count(*) AS count FROM orders;'
  curl --silent --show-error --include -H 'Content-Type: application/json' \
    --data "{\"items\":[{\"productId\":\"kit-classico\",\"quantity\":$quantity}]}" \
    "$checkout/api/orders"
  printf '\n'
  sqlite3 -readonly "$database" 'SELECT count(*) AS count FROM orders;'
done
sqlite3 -readonly "$database" "SELECT id, json_extract(items_json, '\$[0].quantity') AS quantity FROM orders ORDER BY rowid;"
order_id=$(sqlite3 -readonly "$database" 'SELECT id FROM orders ORDER BY rowid DESC LIMIT 1;')
curl --silent --show-error --include "$checkout/api/orders/$order_id"
```

## Regressão E2E executável

`tests/dev.test.ts` inicia `scripts/dev.mjs`, o launcher de `pnpm dev`, e usa a URL anunciada. Para 0 e 0,5, o teste cobra `400`, o envelope `QUANTITY_INVALID` e a mesma contagem de pedidos antes e depois de cada requisição. Para 2, verifica `201` e confere o ID e a quantidade no SQLite. O `GET` pelo mesmo ID devolve o pedido após reiniciar o checkout.

Os comandos abaixo usam as dependências instaladas na raiz do candidato e executam o mesmo arquivo sobre a base e o candidato.

```sh
baseline_dir=$(mktemp -d /tmp/codex-lab05-baseline-XXXXXX)
git archive 9174e9c package.json pnpm-workspace.yaml apps packages scripts tests | tar -x -C "$baseline_dir"
cp tests/dev.test.ts "$baseline_dir/tests/dev.test.ts"
ln -s "$PWD/node_modules" "$baseline_dir/node_modules"
sha256sum "$baseline_dir/tests/dev.test.ts" tests/dev.test.ts

base_exit=0
(cd "$baseline_dir" && node --disable-warning=ExperimentalWarning --test --test-reporter=tap tests/dev.test.ts) || base_exit=$?
candidate_exit=0
node --disable-warning=ExperimentalWarning --test --test-reporter=tap tests/dev.test.ts || candidate_exit=$?
printf 'base: %s\ncandidato: %s\n' "$base_exit" "$candidate_exit"
```

O teste teve o mesmo SHA-256 nas duas execuções, `4f5ff6b5c9001d534437c5bb8815b3183da7facce89ea434d5fe023260b4fef9`. A base saiu com código `1` e registrou `201` com contagens 0 → 1 e 1 → 2. O candidato saiu com código `0` e aprovou o cenário completo.

## Regressões e hook Stop

Com Node.js `24.22.3` e pnpm `11.25.0`, passaram `pnpm run setup`, `node --disable-warning=ExperimentalWarning --test tests/quantity.test.ts` (2/2), `pnpm test` (9/9), `pnpm typecheck` e `pnpm build`.

No Codex `0.174.0`, duas sessões efêmeras executaram o hook `Stop` definido em `.codex/hooks.json`. O hook chama `node scripts/check-quantity.mjs`, que executa `tests/quantity.test.ts` e retorna o resultado do TAP. Para repetir a validação, execute `codex app-server --stdio` com um `CODEX_HOME` isolado. Em cada versão, descubra o hook com `hooks/list`, registre a confiança do hash nesse diretório com `config/batchWrite` e abra uma sessão efêmera com `thread/start`. Envie um prompt pedindo apenas a resposta `pronto` com `turn/start` e observe `hook/completed`.

| Estado | Evento `hook/completed` | Saída |
| --- | --- | --- |
| Inicial | `blocked` | `Regressão de quantidade pendente. Confira o teste focado.` O TAP registrou HTTP `201` nos dois casos que esperavam `400`. |
| Inicial, segunda tentativa de parada | `completed` | Aviso da regressão pendente, conforme o comportamento do hook para `stop_hook_active`. |
| Corrigido | `completed` | `Regressão de quantidade aprovada.` |

Evidências em `/tmp/codex-evidence-labs-LdmSqx/05`. `baseline-http/` e `final-http/` contêm as requisições, respostas e contagens. `e2e-final-baseline.tap` e `e2e-final-candidate.tap` contêm a regressão executável. `stop-hook-failure.jsonl` e `stop-hook-success.jsonl` contêm os eventos do Codex. Os serviços de teste foram encerrados.
