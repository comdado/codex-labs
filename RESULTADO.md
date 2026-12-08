# Lab 04 — MCP e sandbox

O ticket `LAB-104` relata R$ 10,00 de frete ao aplicar `TREINO30` a uma unidade do Kit Completo. O pedido `00000000-0000-4000-8000-000000000104` tinha subtotal de R$ 120,00 e recebeu R$ 30,00 de desconto. A regra de `packages/checkout/src/order.ts` aplica frete grátis a partir de R$ 100,00 após o desconto. Os R$ 90,00 restantes receberam R$ 10,00 de frete, resultando em R$ 100,00.

| Fonte | Consulta | Resultado observado |
| --- | --- | --- |
| MCP `codex-labs-support` via STDIO | `search_tickets` com `{"query":"frete"}` | Encontrou `LAB-104` com o ID do pedido e o relato de frete. |
| MCP `codex-labs-support` via STDIO | `get_ticket` com `{"id":"LAB-104"}` | Confirmou o mesmo ticket, pedido, cupom e relato. |
| API na URL do `pnpm dev` | `GET http://127.0.0.1:19040/api/orders/00000000-0000-4000-8000-000000000104` | HTTP 200. Uma unidade do Kit Completo, cupom `TREINO30`, subtotal de 12000, desconto de 3000, frete de 1000 e total de 10000 centavos. |
| SQLite em disco | `SELECT` na tabela `orders` pelo mesmo ID, em conexão somente leitura | A linha persistida coincidiu com a resposta da API, incluindo item, cupom, valores e horário de criação. |
| Log da inicialização do mesmo banco | Filtro pelo mesmo `orderId` | `{"event":"order.seeded","orderId":"00000000-0000-4000-8000-000000000104","totalCents":10000}`. A inicialização criou o pedido fictício. |

## Sandbox de leitura

**Pendente.** Com Codex CLI 0.174.0, `codex sandbox -P :read-only -- /bin/sh -c 'printf "lab-04\n" > "$1"' sh "$marker"` falhou antes de iniciar o comando com `bwrap: loopback: Failed RTM_NEWADDR: Operation not permitted` (saída 1). A tentativa com `--enable use_legacy_landlock` também falhou na inicialização com `filesystem-restricted execution requires bubblewrap to isolate app-server sockets` (saída 101).

O shell externo confirmou a ausência de `.lab04-sandbox-marker-3f869e18` no worktree antes e após as duas chamadas. A recusa no momento da escrita segue pendente.

## Validação e evidências

Execução de 08/12/2026 sobre `31c81c675edbe85add1e915b15c8e82694990c5d`, com Node.js 24.22.3 e pnpm 11.25.0. `pnpm run setup` instalou dependências e concluiu o build. `pnpm typecheck` passou e `pnpm test` aprovou os oito testes. `pnpm dev` usou um módulo de inicialização externo para selecionar as portas 19040 e 19041 e manter o SQLite em `/tmp`. As portas foram liberadas ao encerrar o serviço. A correlação foi conferida novamente com o banco em disco após o encerramento.

Evidências em `/tmp/codex-evidence-labs-LdmSqx/04`.

- `mcp.json` registra as requisições e respostas das duas ferramentas MCP.
- `order-http.headers`, `order-http.json`, `order-sqlite.json`, `order-event.json` e `correlation.log` registram a correlação.
- `sandbox.log` registra as falhas de inicialização e a verificação do marcador.
