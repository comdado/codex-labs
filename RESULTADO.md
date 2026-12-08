# Lab 01 · Frete no limite e critérios de aceite

O checkout concede frete grátis a partir de 10000 centavos de subtotal líquido. Em `packages/checkout/src/order.ts`, a comparação passou de `> 10000` para `>= 10000`. A regressão acrescentada em `tests/order.test.ts` aplica `TREINO30` a 13000 centavos e verifica frete zero quando o líquido chega a 10000.

## Comparação das respostas do Codex

Duas sessões novas do Codex CLI 0.174.0 receberam o mesmo snapshot de `7e4b9c6`, a mesma permissão para investigar em leitura e a mesma configuração. Os hashes do snapshot permaneceram iguais. Cada sessão recebeu um pedido diferente.

| Pedido | Resposta observada |
| --- | --- |
| “O frete do checkout está estranho. Pode investigar?” | Localizou a divergência entre a regra exibida e o cálculo, reproduziu a falha do teste de limite, conferiu o efeito do cupom e sugeriu `>=`. |
| Contexto do Clássico, regra sobre o subtotal líquido, valores esperados para os três kits, cupom de controle e correlação por ID. | Localizou o mesmo comparador, registrou frete e total esperados e observados por cenário e propôs conferir confirmação, resposta HTTP e linha do SQLite pelo mesmo ID. Distinguiu a execução do cálculo da validação de ponta a ponta proposta. |

O pedido vago bastou para localizar o defeito. Os critérios explícitos fizeram a resposta registrar os valores por cenário e definir como comprovar o resultado para quem usa o checkout.

## Prova no checkout

Antes da correção, finalizei uma unidade do Kit Clássico sem cupom. O esperado era frete 0 e total 10000. A confirmação, a API e o SQLite registraram frete 1000 e total 11000, sob o ID `7e114ae7-3aa4-4942-bc7d-dcf3c4a8a2f9`. Esse pedido continuou consultável com seus valores originais após reiniciar o checkout com a correção.

No candidato corrigido, abri `http://127.0.0.1:19010/`, adicionei uma unidade por pedido e cliquei em **Finalizar pedido**. Comparei o frete e o total da confirmação com o `POST /api/orders` (201), o `GET /api/orders/<id>` (200) e a linha de `orders` no SQLite. Os IDs abaixo coincidiram nas quatro verificações. Valores em centavos.

| Pedido | Líquido | Frete esperado / observado | Total esperado / observado | ID |
| --- | ---: | ---: | ---: | --- |
| Kit Essencial sem cupom | 9999 | 1000 / 1000 | 10999 / 10999 | `338a2214-14da-4d55-a937-79d87d4bbb02` |
| Kit Clássico sem cupom | 10000 | 0 / 0 | 10000 / 10000 | `b7a9bf29-c4ea-4258-a0e5-9e14a760edda` |
| Kit Plus sem cupom | 10001 | 0 / 0 | 10001 / 10001 | `0a1a1fe9-cc88-4d4f-9862-7135d8d32a21` |
| Kit Completo com `TREINO30` | 9000 | 1000 / 1000 | 10000 / 10000 | `65787d1b-3334-4601-bd64-a65e481df762` |

O controle com `TREINO30` baixou o subtotal de 12000 para 9000 centavos. O checkout também rejeitou `FORA` com HTTP 400 e `COUPON_INVALID`, devolveu o foco ao campo do cupom e manteve a contagem de pedidos. A confirmação do Plus foi inspecionada a 390 px, sem rolagem horizontal. O botão **Novo pedido** limpou o resumo, desabilitou **Finalizar pedido** e devolveu o foco ao catálogo.

## Validação e evidências

Usei Node.js 24.22.3, pnpm 11.25.0, `pnpm run setup` e `pnpm dev` com API em `127.0.0.1:19011`. Um preload externo isolou portas e banco de teste. Usei o Chrome DevTools MCP com um perfil de teste descartável.

- `pnpm test` aprovou os 9 testes, com a porta do teste de reinício isolada.
- `pnpm typecheck`, `pnpm build` e `git diff --check` passaram.
- As evidências locais estão em `/tmp/codex-evidence-labs-LdmSqx/01`. As sessões do Codex estão em `prompt-*.txt`, `resposta-*.txt` e `codex-*.jsonl`. A reprodução está em `antes/` e a execução final em `final/`, com capturas, DOM, respostas HTTP e a correlação em `correlacao.json`.

## Regressão executável no Chrome

Com o Google Chrome instalado, execute `pnpm run setup` e `pnpm test:e2e`. O teste abre a URL emitida pelo mesmo script de `pnpm dev`, finaliza os quatro pedidos com os controles do checkout e compara cada ID e os valores da confirmação com o POST, o GET e o SQLite. O banco é criado em um diretório temporário.

Para repetir a prova na versão original a partir desta branch, copie a mesma infraestrutura de teste para uma extração de `7e4b9c6` e execute o mesmo comando.

```sh
base=$(mktemp -d)
git archive 7e4b9c6 AGENTS.md pnpm-workspace.yaml tsconfig.json apps packages scripts tests |
  tar -xf - -C "$base"
cp package.json pnpm-lock.yaml "$base/"
cp tests/checkout.e2e.ts "$base/tests/"
cp tests/helpers/dev.ts "$base/tests/helpers/"
(cd "$base" && pnpm run setup && pnpm test:e2e)
```

| Código do checkout | Saída de `pnpm test:e2e` | Resultado observado |
| --- | ---: | --- |
| `7e4b9c6` | 1 | `AssertionError [ERR_ASSERTION]: Kit Clássico: frete e total em centavos`. Observado 1000/11000, esperado 0/10000. |
| `a7f0799` | 0 | Frete/total de 0/10000 no Clássico, 1000/10999 no Essencial, 0/10001 no Plus e 1000/10000 no Completo com `TREINO30`. |

A prova usou Chrome 158.0.8127.107. Os arquivos de teste, o helper, o manifesto e o lockfile tiveram hashes idênticos nas duas execuções. Os logs, códigos de saída e hashes estão em `e2e/` no diretório local de evidências.
