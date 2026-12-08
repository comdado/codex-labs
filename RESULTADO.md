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

## Regressões e hook Stop

Com Node.js `24.22.3` e pnpm `11.25.0`, passaram `pnpm run setup`, `node --disable-warning=ExperimentalWarning --test tests/quantity.test.ts` (2/2), `pnpm test` (9/9), `pnpm typecheck` e `pnpm build`.

No Codex `0.174.0`, duas sessões efêmeras executaram o hook `Stop` definido em `.codex/hooks.json`. O app-server registrou estes resultados com confiança do hook configurada em um diretório temporário:

| Estado | Evento `hook/completed` | Saída |
| --- | --- | --- |
| Inicial | `blocked` | `Regressão de quantidade pendente. Confira o teste focado.` O TAP registrou HTTP `201` nos dois casos que esperavam `400`. |
| Inicial, segunda tentativa de parada | `completed` | Aviso da regressão pendente, conforme o comportamento do hook para `stop_hook_active`. |
| Corrigido | `completed` | `Regressão de quantidade aprovada.` |

Evidências em `/tmp/codex-evidence-labs-LdmSqx/05`. `baseline-http/` e `final-http/` contêm as requisições, respostas e contagens. `stop-hook-failure.jsonl` e `stop-hook-success.jsonl` contêm os eventos do Codex. Os serviços de teste foram encerrados.
