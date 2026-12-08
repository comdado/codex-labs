# Lab 10 · Cupom TREINO30

## Checkpoint inicial

Na base `db0a4dd`, a compra de um Kit Completo sem cupom gerou o pedido `c6bb559b-91a3-41ad-b94d-de3ca1e3cebc` por R$ 120,00. A API devolveu HTTP 400 com `COUPON_UNAVAILABLE` para TREINO30, e o SQLite permaneceu com um pedido. O formulário não oferecia o campo e o cálculo recusava qualquer cupom preenchido.

A meta da sessão `01a256c9-c27e-7943-85b5-996a1bfc1627` registrou o objetivo de implementar TREINO30, preservar o pedido anterior e provar o resultado no navegador, na API e no SQLite. O checkpoint guardou o ID do pedido, o banco, a causa e o próximo passo. A decisão foi manter o cálculo no domínio e enviar o código opcional pelo formulário.

Em 8 de dezembro de 2026, a meta ficou ativa às 14h53min13s e foi pausada às 14h54min10s (Brasília). O serviço foi encerrado. Ao reabrir a mesma sessão em outro processo do Codex, a consulta à meta ainda retornou `paused`. A retomada às 14h54min41s preservou o objetivo e o contador de 35.300 tokens. O executor recuperou o checkpoint e seguiu para a implementação. Durante a verificação, o ambiente de leitura da sessão encontrou um erro de `bwrap` e a meta registrou `blocked`. O acesso às evidências foi restabelecido, e a mesma meta voltou a `active`. Depois da conferência dos resultados, o executor registrou `complete` e confirmou esse estado em nova consulta.

## Checkpoint final

O checkout foi reiniciado sobre o mesmo arquivo SQLite. O GET do pedido anterior retornou HTTP 200 com o mesmo corpo da leitura inicial. A linha original preservou ID, horário, itens e valores.

| Compra pelo checkout | Subtotal | Desconto | Frete | Total |
| --- | ---: | ---: | ---: | ---: |
| Kit Completo sem cupom | R$ 120,00 | R$ 0,00 | R$ 0,00 | R$ 120,00 |
| Kit Completo com TREINO30 | R$ 120,00 | R$ 30,00 | R$ 10,00 | R$ 100,00 |
| Produto de R$ 15,00 com TREINO30 em catálogo de teste isolado | R$ 15,00 | R$ 15,00 | R$ 10,00 | R$ 10,00 |

A compra com TREINO30 recebeu HTTP 201. O navegador, o GET por ID e o SQLite confirmaram os mesmos valores nos pedidos `b8792c10-0d2c-4274-b32e-b72ac0f77884` (desktop) e `55a3ac01-4cde-441a-afac-199d7013d0fd` (mobile). O código desconhecido retornou HTTP 400 com `COUPON_INVALID`. A contagem permaneceu em três pedidos no ensaio desktop e em quatro no mobile. O campo recuperou o foco e permitiu corrigir o código pelo teclado.

Com Node.js 24.22.3 e pnpm 11.25.0, `pnpm run setup`, `pnpm typecheck` e `pnpm build` passaram, e `pnpm test` aprovou os nove testes. O E2E usou `pnpm dev` em `http://127.0.0.1:19100`. A verificação do teto de desconto usou outra instância na porta 19103, com preço fictício de R$ 15,00 e banco próprio.

Os arquivos da execução estão em `/tmp/codex-evidence-labs-LdmSqx/10`. Os snapshots `goal-*.json` registram as transições da meta. Os arquivos `baseline-anterior.body` e `final-anterior.body` guardam o pedido antes e depois do reinício. Os grupos `final-desktop-*`, `final-mobile-*`, `final-sem-cupom-*` e `limite-final-*` contêm capturas, DOM e registros correlacionados por ID. Os resultados das suítes estão em `*-final.log`.

## Regressão reproduzível no navegador

Execute `pnpm run setup` e `pnpm test:e2e` com Google Chrome instalado. Para usar um executável de Chromium, informe seu caminho em `CHROME_PATH`. A regressão abre o navegador em perfil temporário, usa a URL anunciada por `pnpm dev` e reinicia o serviço sobre o mesmo SQLite. Ela verifica a confirmação anterior, o erro do cupom desconhecido, a contagem de pedidos e a compra corrigida de R$ 100,00 no navegador, no HTTP e no banco.

| Versão do produto | Saída de `pnpm test:e2e` com o mesmo teste |
| --- | --- |
| `db0a4dd` | Código 1. O checkout não oferecia campo de cupom. |
| `a95bb28` | Código 1. O contorno do campo vazio atingia 1,53:1 contra o preenchimento. |
| Versão corrigida | Código 0. Um teste de jornada aprovado. |

Em desktop e mobile, o contorno do campo de cupom vazio passou de 1,63:1 para 6,65:1 contra o cartão e de 1,53:1 para 6,23:1 contra o preenchimento. O controle foi verificado sem foco. A revisão está registrada no subdiretório `revisao` das evidências, com os logs das três execuções, as medições e as capturas do campo, do erro e da confirmação.
