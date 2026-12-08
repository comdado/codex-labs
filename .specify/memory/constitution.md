# Constituição do Codex Labs

## Princípios fundamentais

### I. Preservar contratos e dados

Toda alteração deve preservar o comportamento e os contratos existentes, salvo nos pontos
que o pedido autorizar mudar. A validação deve incluir dados criados antes da alteração
quando o fluxo os consumir. Mudanças e dados locais devem ser preservados durante o trabalho
e a verificação.

### II. Limitar o escopo à atividade

Trabalhe na branch da atividade, siga o `LAB.md` quando presente e restrinja as alterações
ao pedido do aluno. Consulte o guia do instrutor quando a tarefa pedir o gabarito.

### III. Comprovar o comportamento por HTTP e por regressão

Valide o fluxo do checkout na URL local exibida por `pnpm dev`. Para mudanças no comportamento
HTTP, registre evidências do cenário alterado e dos cenários de regressão pertinentes ao
contrato afetado. Execute as verificações de regressão aplicáveis à tarefa.

### IV. Manter a stack do projeto

Use Node.js 24 e pnpm 11. Preserve as ferramentas e dependências do projeto, salvo quando
a atividade autorizar uma mudança de stack.

### V. Respeitar as instruções da API

Siga o `AGENTS.md` da pasta em que trabalhar. Na API do checkout, siga
`apps/api/AGENTS.md` e preserve o formato uniforme dos erros HTTP,
`{"error":{"code":"...","message":"..."}}`. Ao alterar erros ou validações, reproduza o
fluxo com `curl` no endereço local da API e guarde o status HTTP e o corpo da resposta
fora do repositório, em `/tmp`.

## Restrições do ambiente

Use somente dados fictícios do treinamento e guarde as evidências em `/tmp`. Escreva prosa
e comentários em português do Brasil e use identificadores em inglês.

## Fluxo de trabalho

Rode `pnpm run setup` na preparação e use `pnpm dev` para abrir o checkout quando a atividade
exigir sua validação. Execute `pnpm test`, `pnpm typecheck` e `pnpm build` conforme a tarefa.

## Governança

Toda emenda deve registrar a regra alterada, sua justificativa e a data da revisão.
A aprovação cabe ao responsável pelo repositório. A versão segue o versionamento semântico.
Incremente a versão principal para mudanças incompatíveis nas regras, a secundária para
novos princípios, novas seções ou ampliações materiais e a de correção para esclarecimentos
sem mudança de regra.

A revisão de cada entrega deve conferir a conformidade com os princípios aplicáveis e
as instruções locais, incluindo o escopo, os contratos afetados e as evidências exigidas
pela atividade.

**Versão** 1.0.0 | **Ratificação** 2026-12-08 | **Última alteração** 2026-12-08
