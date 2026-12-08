# Lab 08 — Busca e histórico de pedidos

A busca por trecho do nome preservou o carrinho ao trocar ou limpar o filtro. A compra do Kit Clássico por R$ 100,00 apareceu com o mesmo ID na confirmação do Chrome, no histórico, na consulta por ID e no SQLite.

## Responsáveis e verificações individuais

Duas sessões independentes do Codex trabalharam em paralelo a partir de `75e8217d34d0c4ff9ba665c33a1585b726b8e2dc`, cada uma em sua cópia. A coordenação aplicou os diffs após verificar as funcionalidades separadamente.

| Responsável | Alterações | Verificação na própria entrega |
| --- | --- | --- |
| Web · sessão `01a256d0-8447-7942-a33e-9f446dc54e40` | Busca, contagem, aviso vazio, limpeza e foco em `apps/web/src/App.tsx`. E2E no Chrome, inicialização isolada e dependência Playwright nos arquivos de teste e do pnpm. | No Chrome, `cLáSs` encontrou apenas Kit Clássico. A troca para outro produto e depois para nenhum resultado conservou o item. A limpeza restaurou os quatro produtos. A compra com item oculto retornou um pedido consultável por ID. |
| API · sessão `01a256d0-843f-7a51-890d-11da8e6859f5` | Rota da coleção em `server.ts`, leitura e conversão compartilhadas em `store.ts`, regressões em `tests/api.test.ts` e `tests/history.e2e.ts`. | O banco vazio retornou HTTP 200 com `{"orders":[]}`. Sete criações retornaram 201. O histórico trouxe os cinco pedidos mais recentes, cada um igual ao POST e ao GET por ID. O teste dirigido verificou datas fora de ordem e desempate pela inserção. |

## Compra integrada

| Chrome | Pedido confirmado | Conferência |
| --- | --- | --- |
| Desktop, 1440 × 1000 | `a367f093-d1fb-438b-be71-aae31dc9a4e8` | Kit Clássico, 1 unidade, primeiro no histórico, R$ 100,00 no banco. |
| Mobile, 390 × 844 | `aa5e8134-1016-46ac-9be1-bc4c9eba7571` | Mesmo fluxo, primeiro no histórico, R$ 100,00 no banco. A largura do conteúdo coube na área visível. |

Com o carrinho preenchido e a busca sem resultados, Tab alcançou **Limpar** e Enter restaurou o catálogo com foco na busca. A árvore de acessibilidade do Chrome mostrou a contagem ou a ausência de resultados em uma região de status com anúncio polido. Ao comprar com o item oculto, o foco passou para **Pedido confirmado**. **Novo pedido** voltou à busca no catálogo filtrado. As bordas da busca e de **Limpar** passaram de 1,53:1 para 5,95:1 sobre o fundo e os dois controles exibiram contorno sólido de 2 px ao receber foco pelo teclado.

## Como reproduzir

Com Node.js 24, pnpm 11 e Google Chrome instalado no Linux, execute na raiz da branch.

```sh
pnpm run setup
pnpm test:e2e
pnpm test
pnpm typecheck
pnpm build
```

Cada E2E inicia `pnpm dev` em uma cópia temporária com seu próprio SQLite e usa a URL publicada pelo checkout. O teste da Web compra pelo navegador e compara o ID recebido com os retornos da API e o registro persistido. O teste HTTP começa com a coleção vazia, cria seis pedidos, confere quais cinco aparecem e recupera por ID o pedido mais antigo.

| Mesmos dois E2E | Busca e compra | Histórico |
| --- | --- | --- |
| Base `75e8217` com os arquivos de teste e dependência do candidato | Falhou ao localizar o campo **Buscar produto**. | Falhou no primeiro GET, com HTTP 404 ao esperar 200. |
| Candidato deste PR | Passou pelo Chrome, HTTP e SQLite. | Passou pela URL publicada por `pnpm dev` até o SQLite. |

A suíte geral passou nos nove testes, na verificação de tipos e no build. A coordenação da entrega publicará no PR a comparação da base com o candidato, as capturas e o parecer independente sobre o commit.
