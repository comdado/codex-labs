# Checklist da aula

## Antes

- Confirme acesso ao repositório, ao npm e à sessão do Codex. Confira `node -v`, `pnpm -v`, `codex --version` e `codex login status`. Veja a cota em `/status`.
- Na branch `laboratorios`, rode `pnpm run setup`, `pnpm test` e `pnpm dev`. Abra a URL depois de `Checkout:`. Finalize um Kit Clássico sem cupom e confira frete zero e total de R$ 100,00. Pare com `Ctrl+C`.
- Use um terminal para servidor, outro para verificações e outro para o Codex, todos no clone de trabalho. Confira `git branch --show-current` e leia `LAB.md` para conhecer o problema e a técnica; use `LAB.HOWTO.md` para o passo a passo. [Preparação do aluno](aluno.md#preparação-comum)

## Durante

| Se acontecer | Faça |
| --- | --- |
| Há mudanças e você precisa trocar de atividade | Confira `git status --short`. Preserve o trabalho em commit local ou abra outro clone. Para rodar em paralelo, use uma pasta por branch. |
| O navegador ficou desconectado após reiniciar | Copie a URL da linha `Checkout:` mais recente. Os pedidos ficam em `.data/checkout.sqlite` no clone. |
| A TUI pedir confiança | Confira o caminho do clone. No 05, revise o evento, o comando e o script em `/hooks` antes de aprovar o hook da branch. |
| Teste ou `curl` der `EPERM` no sandbox | Faça a coleta no terminal de verificação. Leve ao Codex o status e a saída observados. |
| Um recurso opcional ou a cota estiver indisponível | Prossiga com as verificações locais. Registre a etapa interativa que ficou pendente. |

Ao encerrar, desative o hook didático do 05, feche suas sessões e pare os serviços iniciados. Guarde as evidências em `/tmp`. [Guia do instrutor na base](https://github.com/comdado/codex-labs/blob/laboratorios/docs/instrutor.md)
