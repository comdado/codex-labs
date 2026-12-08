# Lab 02 — Instruções por diretório

## Contexto carregado

Usei duas sessões novas do Codex CLI 0.174.0, com o mesmo prompt. Ele pedia uma resposta baseada apenas nas instruções já recebidas. Conferi as respostas e o contexto injetado nos registros das sessões. As sessões responderam sem chamar ferramentas.

| Diretório inicial | Instruções locais carregadas |
| --- | --- |
| Raiz | `AGENTS.md`, com as regras da atividade, as versões de Node.js e pnpm, o uso de dados fictícios e a guarda das evidências em `/tmp`. |
| `apps/api` | `AGENTS.md` da raiz e `apps/api/AGENTS.md`. O arquivo da API exige o envelope `{"error":{"code":"...","message":"..."}}` e a reprodução via `curl`, com status e corpo guardados fora do repositório. |

A instrução adicional identificou o contrato a aplicar ao helper `sendError`. O checkout já lê a mensagem em `result.error`.

## Verificação na API

Com Node.js 24.22.3 e pnpm 11.25.0, executei `pnpm run setup` e iniciei `pnpm dev` com checkout em `http://127.0.0.1:19020` e API direta em `http://127.0.0.1:19021`. Um módulo temporário configurou as portas e o SQLite fora do repositório.

Em cada execução, criei um pedido fictício pelo endereço do checkout e recebi HTTP 201. Consultei `SELECT count(*) FROM orders` imediatamente antes e depois de enviar o carrinho vazio à API.

```sh
curl -i --json '{"items":[]}' http://127.0.0.1:19021/api/orders
```

| Versão | HTTP | Corpo | Contagem de pedidos |
| --- | --- | --- | --- |
| Base `9b68ba1` | 400 | `{"code":"ITEMS_REQUIRED","message":"Selecione ao menos um item."}` | 1 → 1 |
| Corrigida | 400 | `{"error":{"code":"ITEMS_REQUIRED","message":"Selecione ao menos um item."}}` | 1 → 1 |

O pedido válido foi recuperado pelo próprio ID em ambas as execuções. Na versão corrigida, cupom inválido e JSON malformado retornaram HTTP 400, e ID inexistente retornou HTTP 404. Cada resposta trouxe o envelope e a mensagem correspondentes. A contagem permaneceu em um pedido.

`pnpm test` passou com 8 testes, incluindo as asserções do corpo completo e da ausência de novos pedidos rejeitados. `pnpm typecheck` e `pnpm build` também passaram. Os registros de sessão, respostas HTTP e bancos SQLite estão em /tmp/codex-evidence-labs-LdmSqx/02.
