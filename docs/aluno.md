# Guia do aluno

Cada atividade tem uma branch e dois documentos na raiz: `LAB.md` apresenta o problema, a técnica e o resultado esperado; `LAB.HOWTO.md` contém o passo a passo, os comandos e a coleta de evidências. Os dez laboratórios e a demonstração somam 5 h 40 min, além da instalação e dos intervalos. Siga o [início rápido](../README.md) e o [checklist](checklist.md).

| Atividade | Enunciado | Como fazer | Tempo |
| --- | --- | --- | ---: |
| [01. Prompt com critério de aceite](#01-prompt-com-critério-de-aceite) | [lab/01](https://github.com/comdado/codex-labs/blob/lab/01/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/01/LAB.HOWTO.md) | 25 min |
| [02. Instruções por diretório](#02-instruções-por-diretório) | [lab/02](https://github.com/comdado/codex-labs/blob/lab/02/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/02/LAB.HOWTO.md) | 25 min |
| [03. Demonstração de contexto](#03-demonstração-de-contexto) | [lab/03](https://github.com/comdado/codex-labs/blob/lab/03/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/03/LAB.HOWTO.md) | 15 min |
| [04. MCP e sandbox](#04-mcp-e-sandbox) | [lab/04](https://github.com/comdado/codex-labs/blob/lab/04/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/04/LAB.HOWTO.md) | 25 min |
| [05. Validação de quantidade e hook](#05-validação-de-quantidade-e-hook) | [lab/05](https://github.com/comdado/codex-labs/blob/lab/05/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/05/LAB.HOWTO.md) | 30 min |
| [06. Loop com regra de parada](#06-loop-com-regra-de-parada) | [lab/06](https://github.com/comdado/codex-labs/blob/lab/06/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/06/LAB.HOWTO.md) | 30 min |
| [07. A mesma funcionalidade, dois fluxos](#07-a-mesma-funcionalidade-dois-fluxos) | [lab/07](https://github.com/comdado/codex-labs/blob/lab/07/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/07/LAB.HOWTO.md) | 60 min |
| [08. Manager e duas entregas em paralelo](#08-manager-e-duas-entregas-em-paralelo) | [lab/08](https://github.com/comdado/codex-labs/blob/lab/08/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/08/LAB.HOWTO.md) | 35 min |
| [09. Skill de validação](#09-skill-de-validação) | [lab/09](https://github.com/comdado/codex-labs/blob/lab/09/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/09/LAB.HOWTO.md) | 30 min |
| [10. Goal com pausa e retomada](#10-goal-com-pausa-e-retomada) | [lab/10](https://github.com/comdado/codex-labs/blob/lab/10/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/10/LAB.HOWTO.md) | 45 min |
| [11. Revisão de diff com evidência](#11-revisão-de-diff-com-evidência) | [lab/11](https://github.com/comdado/codex-labs/blob/lab/11/LAB.md) | [LAB.HOWTO.md](https://github.com/comdado/codex-labs/blob/lab/11/LAB.HOWTO.md) | 20 min |

## Preparação comum

Nas atividades com servidor, use o **terminal 1** para `pnpm dev`, o **terminal 2** para HTTP e testes e o **terminal 3** para o Codex. Comece na raiz da mesma pasta clonada. Para passar ao próximo exercício, encerre o servidor com `Ctrl+C`, confira `git status --short` e preserve o que fez em um commit local antes de trocar. Se preferir manter as alterações em aberto, abra outro clone. Mantenha cada serviço ativo apenas enquanto estiver usando sua pasta.

```bash
git switch lab/01
git branch --show-current
LAB_EVIDENCE=$(mktemp -d /tmp/codex-labs-XXXXXX)
printf '%s\n' "$LAB_EVIDENCE"
pnpm dev 2>&1 | tee "$LAB_EVIDENCE/servico.log"
```

Nos próximos exercícios, use a branch da tabela. Leia `LAB.md` para entender o problema e a técnica. Consulte `LAB.HOWTO.md` quando precisar do roteiro de execução. O servidor mostra uma linha `Checkout:` com a URL. Use o mesmo endereço no navegador e nos comandos da API. Se precisar reiniciar após editar a API, pare com `Ctrl+C` e rode `pnpm dev` na mesma pasta e branch. Volte a usar o endereço da linha mais recente. Os pedidos permanecem no arquivo `.data/checkout.sqlite` daquele clone, inclusive quando se troca de branch na mesma pasta.

Para executar atividades ou entregas em paralelo, use clones Git em pastas distintas. Cada clone tem seu SQLite e o servidor anuncia uma porta disponível. Exemplo para abrir uma segunda cópia do Lab 08, a partir da pasta que contém o primeiro clone.

```bash
git clone --branch lab/08 https://github.com/comdado/codex-labs.git codex-labs-08-extra
cd codex-labs-08-extra
pnpm run setup
```

No terminal 2, cole o bloco e informe o diretório de evidências do terminal 1 e a URL exibida depois de `Checkout:`. Depois de reiniciar o servidor, rode `lab_url` e informe a URL atual.

```bash
printf 'Diretório de evidências: '
IFS= read -r LAB_EVIDENCE
export LAB_EVIDENCE

lab_url() {
  printf 'URL do checkout: '
  IFS= read -r LAB_URL && [ -n "$LAB_URL" ] && export LAB_URL
}
lab_get() {
  curl -sS --max-time 5 -w '\nHTTP %{http_code}\n' "$LAB_URL$1"
}
lab_order() {
  curl -sS --max-time 5 -H 'Content-Type: application/json' \
    --data "$1" -w '\nHTTP %{http_code}\n' "$LAB_URL/api/orders"
}
lab_db() {
  node --input-type=module - "$@" <<'JS'
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(".data/checkout.sqlite", { readOnly: true });
const orderId = process.argv[2];
const result = orderId
  ? db.prepare("SELECT id, subtotal_cents, discount_cents, shipping_cents, total_cents FROM orders WHERE id = ?").get(orderId)
  : db.prepare("SELECT count(*) AS order_count FROM orders").get();
console.log(JSON.stringify(result ?? null));
db.close();
JS
}
lab_url
```

Faça `lab_get /api/health` para conferir o serviço. A resposta esperada é HTTP 200 com `{"status":"ok"}`, com a exceção intencional do Lab 06.

No terminal 3, use `codex --sandbox workspace-write` para editar nesta pasta ou `codex --sandbox read-only --ask-for-approval never` para leitura. Abra uma sessão nova por atividade. Se o Codex pedir confiança na pasta, confira o clone e revise a configuração pertinente. Se teste ou requisição local encontrar `EPERM` dentro do sandbox, faça a verificação no terminal 2 e leve ao Codex o resultado real. As falhas iniciais de alguns exercícios são intencionais. [Sandbox e permissões](https://learn.chatgpt.com/docs/sandboxing)

### Recuperar pedidos de uma versão anterior

1. Pare os serviços desse clone com `Ctrl+C`, guarde um ID de pedido anterior e escolha **um** banco. O checkout antigo em modo de desenvolvimento usava `.labs/dev/checkout.sqlite` por padrão. Uma execução de exercício informava o caminho do seu banco na saída do terminal.
2. Com suas alterações preservadas, atualize a branch de base na raiz do clone. Faça a cópia **antes de iniciar o checkout atualizado pela primeira vez**.

   ```bash
   git switch laboratorios && git pull --ff-only
   ```

3. Na mesma pasta, rode o bloco com Node.js 24 e informe o caminho do banco escolhido. A origem é aberta em leitura. A cópia só entra em `.data/checkout.sqlite` depois do backup completo. Se o destino já existir, preserve-o e use um clone separado para recuperar os pedidos antigos. [Backup com SQLite no Node.js](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html)

   ```bash
   printf 'Caminho do SQLite anterior: '
   IFS= read -r LAB_OLD_DB
   node --input-type=module - "$LAB_OLD_DB" <<'JS'
   import { existsSync, linkSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
   import { backup, DatabaseSync } from "node:sqlite";

   const source = process.argv[2];
   const target = ".data/checkout.sqlite";
   if (!source || !existsSync(source)) throw new Error("Banco de origem não encontrado.");
   if (existsSync(target)) throw new Error("O destino já existe. Use outro clone.");

   mkdirSync(".data", { recursive: true });
   const db = new DatabaseSync(source, { readOnly: true });
   const temporary = mkdtempSync(".data/import-");
   const backupPath = temporary + "/checkout.sqlite";
   try {
     await backup(db, backupPath);
     linkSync(backupPath, target);
     console.log("Cópia salva em " + target);
   } finally {
     db.close();
     rmSync(temporary, { recursive: true });
   }
   JS
   ```

4. Inicie com `pnpm dev`. No terminal 2, atualize a URL com `lab_url` e consulte o pedido que você guardou. Confira HTTP 200, o mesmo ID e os valores do pedido.

   ```bash
   printf 'ID do pedido anterior: '
   IFS= read -r LAB_ORDER_ID
   lab_get "/api/orders/$LAB_ORDER_ID"
   ```

### Pedidos de referência

| Produto | `productId` | Preço unitário em centavos |
| --- | --- | ---: |
| Kit Essencial | `kit-essencial` | 9999 |
| Kit Clássico | `kit-classico` | 10000 |
| Kit Plus | `kit-plus` | 10001 |
| Kit Completo | `kit-completo` | 12000 |

No navegador, use o botão `+` do produto, preencha **Cupom de desconto** quando necessário e clique em **Finalizar pedido**. Copie o ID, o frete e o total do painel de confirmação. **Novo pedido** abre o formulário novamente. Para correlacionar o ID com o serviço e o banco, execute no terminal 2.

```bash
printf 'ID do pedido: '
IFS= read -r LAB_ORDER_ID
lab_get "/api/orders/$LAB_ORDER_ID"
lab_db "$LAB_ORDER_ID"
grep -F "$LAB_ORDER_ID" "$LAB_EVIDENCE"/*.log
```

## 01. Prompt com critério de aceite

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/01/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/01/LAB.HOWTO.md)

### Entre os laboratórios 01 e 02. RTK e Ponytail

A instalação é opcional. Faça uma vez no perfil de aula e reaproveite nas branches seguintes. Para RTK com Homebrew, use os comandos abaixo. Em outro ambiente, siga a alternativa indicada pelo projeto. `rtk init --global --codex` afeta a configuração e o hook do seu perfil do Codex. [Instalação do RTK](https://www.rtk-ai.app/docs/getting-started/installation/) · [RTK no Codex](https://www.rtk-ai.app/docs/getting-started/supported-agents/#codex-cli)

```bash
brew install rtk-ai/tap/rtk
rtk init --global --codex
```

Para Ponytail, use os comandos no terminal comum. Abra o Codex, revise os hooks instalados em `/hooks`, aprove os que pretende usar e abra uma sessão nova. [Ponytail](https://github.com/DietrichGebert/ponytail#install)

```bash
codex plugin marketplace add DietrichGebert/ponytail
codex plugin add ponytail@ponytail
```

Se quiser comparar as integrações, use o mesmo exercício, modelo, esforço e aceite em sessões equivalentes. Use `rtk gain` após executar comandos e compare volume da saída das ferramentas, tokens do modelo e resultado obtido. Mantenha os mesmos recursos ativos nos dois fluxos do Lab 07.

## 02. Instruções por diretório

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/02/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/02/LAB.HOWTO.md)

## 03. Demonstração de contexto

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/03/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/03/LAB.HOWTO.md)

## 04. MCP e sandbox

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/04/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/04/LAB.HOWTO.md)

## 05. Validação de quantidade e hook

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/05/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/05/LAB.HOWTO.md)

## 06. Loop com regra de parada

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/06/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/06/LAB.HOWTO.md)

## 07. A mesma funcionalidade, dois fluxos

Compare conversa direta com SDD usando GitHub Spec Kit: investigue no Plan Mode do Codex, registre especificação, plano e tarefas e implemente a mesma funcionalidade. Prepare Python, uv e Spec Kit antes da atividade, conforme o roteiro.

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/07/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/07/LAB.HOWTO.md)

## 08. Manager e duas entregas em paralelo

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/08/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/08/LAB.HOWTO.md)

## 09. Skill de validação

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/09/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/09/LAB.HOWTO.md)

## 10. Goal com pausa e retomada

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/10/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/10/LAB.HOWTO.md)

## 11. Revisão de diff com evidência

[Problema, técnica e resultado esperado](https://github.com/comdado/codex-labs/blob/lab/11/LAB.md) · [Passo a passo e comandos](https://github.com/comdado/codex-labs/blob/lab/11/LAB.HOWTO.md)
