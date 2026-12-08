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

## Regressão pela URL do checkout

`tests/dev.test.ts` inicia `scripts/dev.mjs`, o script executado por `pnpm dev`, a partir de uma cópia temporária do checkout e usa a URL que o script publica. O teste cria um pedido válido, verifica HTTP 400 e o corpo completo do erro do carrinho vazio e consulta o SQLite antes e depois da rejeição. Reinicia o checkout e recupera o pedido válido pelo mesmo ID.

Executei o mesmo arquivo de teste na base e no candidato. Na base, as asserções anteriores à comparação do corpo confirmaram HTTP 400 e contagem 1 → 1. A falha mostrou `code` e `message` no nível superior. No candidato, a comparação do envelope e a leitura após reinício passaram.

| Código executado | Saída | Resultado do teste |
| --- | --- | --- |
| Base `9b68ba1` com somente o teste atualizado sobreposto | 1 | Falhou na comparação do corpo |
| Candidato com o mesmo teste | 0 | Passou |

O arquivo de teste teve SHA-256 `bfaac769a463e6d2426d6504c840f8bf14228f62bffa4bda02f5f74c39e10cfe` nas duas execuções.

Para reproduzir a comparação, execute a partir da raiz do candidato com as dependências instaladas.

```sh
snapshot=$(mktemp -d /tmp/codex-lab-02-base-XXXXXX)
git archive 9b68ba1 apps packages scripts/dev.mjs package.json pnpm-workspace.yaml | tar -x -C "$snapshot"
mkdir "$snapshot/tests"
cp tests/dev.test.ts "$snapshot/tests/dev.test.ts"
ln -s "$PWD/node_modules" "$snapshot/node_modules"
sha256sum tests/dev.test.ts "$snapshot/tests/dev.test.ts"
(cd "$snapshot" && pnpm exec node --disable-warning=ExperimentalWarning --test tests/dev.test.ts)
pnpm exec node --disable-warning=ExperimentalWarning --test tests/dev.test.ts
```

Usei um módulo externo para reservar as portas 19024 e 19025 durante a comparação. `pnpm test` passou com 8 testes, e `pnpm typecheck` e `pnpm build` passaram. Os registros de sessão, respostas HTTP, bancos SQLite e saídas dos testes estão em /tmp/codex-evidence-labs-LdmSqx/02.
