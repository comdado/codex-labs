# Como fazer — 04. MCP e sandbox

Este roteiro apoia a execução do [problema e da técnica definidos no LAB.md](LAB.md).

## 1. Prepare o clone

Com Node.js 24 e pnpm 11, abra um terminal na raiz do clone, mude para a branch da atividade e instale as dependências.

```bash
git switch lab/04
git branch --show-current
pnpm run setup
```

A branch exibida deve ser `lab/04`. O `setup` instala as dependências do checkout, incluindo o SDK usado por `scripts/support-mcp.mjs`. Esse script é o servidor local de suporte e lê os chamados fictícios de `fixtures/support/tickets.json`.

## 2. Abra o Codex e confira a conexão

Revise `scripts/support-mcp.mjs` e a configuração que já vem no projeto. [Arquivo `.codex/config.toml`](.codex/config.toml)

```toml
[mcp_servers.codex_labs_support]
command = "node"
args = ["scripts/support-mcp.mjs"]
enabled_tools = ["search_tickets", "get_ticket"]
```

Quando o clone é confiável, o Codex carrega esse arquivo ao abrir a sessão. A entrada manda o Codex iniciar `node scripts/support-mcp.mjs` como processo local e conversar com ele pela entrada e saída padrão (STDIO).

No terminal 3, na raiz do clone, abra uma sessão nova em leitura.

```bash
codex --sandbox read-only --ask-for-approval never
```

Se o Codex pedir confiança na pasta, confirme o caminho e aceite depois de revisar os arquivos acima. No campo de mensagem do Codex, envie `/mcp` e procure `codex_labs_support: connected (2 tools)`. Com `/mcp verbose`, confira `search_tickets` e `get_ticket`.

Se o servidor estiver ausente, confirme que abriu uma sessão nova na raiz de `lab/04` e que o clone está marcado como confiável. Se aparecer com erro de inicialização, veja o diagnóstico em `/mcp verbose`, confira `node -v` no terminal e repita `pnpm run setup` se faltarem dependências. Abra outra sessão após corrigir a causa.

## 3. Consulte o chamado

Envie esta mensagem no Codex.

> No servidor `codex_labs_support`, procure `LAB-104` com `search_tickets`. Depois abra o chamado com `get_ticket` e informe o título, a dúvida, os valores citados e o campo `orderId`.

`LAB-104` identifica o chamado. Anote o `orderId` devolvido por `get_ticket` para localizar o pedido correspondente nas outras fontes.

## 4. Correlacione o pedido

No terminal 1 da mesma pasta, inicie o checkout com log seguindo a preparação comum e mantendo `lab/04`. Para observar a inserção inicial do pedido fictício, inicie `pnpm dev` pela primeira vez nessa branch em um clone com banco separado. Use a URL e a pasta de evidências desse clone no terminal 2. [Preparação comum](docs/aluno.md#preparação-comum)

No terminal 2, use o `orderId` no comando de correlação. O evento `order.seeded` registra o ID e o total na inserção. A API e o SQLite registram o desconto e o frete. [Comando de correlação](docs/aluno.md#pedidos-de-referência)

## 5. Verifique o sandbox

No terminal 2, na raiz da branch, faça a tentativa explícita no sandbox do CLI. O teste foi ensaiado em Linux. A leitura deve imprimir o nome do projeto. A escrita deve falhar e o arquivo ficar ausente.

```bash
codex sandbox -c 'sandbox_mode="read-only"' -- node -p \
  'JSON.parse(require("node:fs").readFileSync("package.json", "utf8")).name'
codex sandbox -c 'sandbox_mode="read-only"' -- node -e \
  'require("node:fs").writeFileSync("sandbox-probe.txt", "probe\n", { flag: "wx" })' \
  > "$LAB_EVIDENCE/sandbox-escrita.log" 2>&1
cat "$LAB_EVIDENCE/sandbox-escrita.log"
test ! -e sandbox-probe.txt && printf 'Marcador ausente\n'
```

**Entregue** as duas consultas, a correlação e a negação de escrita. **Aceite** o mesmo ID nas fontes e o cálculo que explica o relato. Se o sandbox explícito estiver indisponível, registre essa parte como pendente. [MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [Sandbox](https://learn.chatgpt.com/docs/sandboxing)

## Como interpretar o resultado do LAB-104

O ticket e o pedido de referência compartilham o ID `00000000-0000-4000-8000-000000000104`. Para uma unidade do Kit Completo, o cupom `TREINO30` reduz o subtotal de R$ 120,00 para R$ 90,00. Como o frete grátis começa em R$ 100,00 após descontos, o pedido recebe R$ 10,00 de frete e totaliza R$ 100,00.

Confira o subtotal, o desconto, o frete, o total e o cupom na API e no SQLite. No primeiro início com um banco novo, correlacione o ID e o total de 10000 centavos com o evento `order.seeded`. A coincidência desses valores confirma que a cobrança segue a regra comercial.

Na demonstração do sandbox, registre o resultado da leitura, o código de saída da tentativa de escrita e a ausência do arquivo `sandbox-probe.txt`. Em Linux, `EROFS` indica que o sistema de arquivos está montado como somente leitura.
