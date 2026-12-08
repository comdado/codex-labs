# Como fazer — 03. Demonstração de contexto

Este roteiro apoia a execução do [problema e da técnica definidos no LAB.md](LAB.md).

## Preparação

Use a branch `lab/03`, o terminal na raiz do clone e sessões novas do Codex com o mesmo modelo. Esta atividade não precisa do servidor do checkout.

## Passo a passo

Em `lab/03`, use os [fragmentos do dossiê](docs/exemplos/contexto/) e quatro sessões novas com o mesmo modelo. Basta o terminal do clone e uma pasta de evidências.

```bash
LAB_EVIDENCE=$(mktemp -d /tmp/codex-labs-03-XXXXXX)
LAB_CONTEXT=docs/exemplos/contexto
cat "$LAB_CONTEXT"/{instrucao,decisao,parte-a,parte-b,pergunta}.txt > "$LAB_EVIDENCE/inicio.txt"
cat "$LAB_CONTEXT"/{instrucao,parte-a,decisao,parte-b,pergunta}.txt > "$LAB_EVIDENCE/meio.txt"
cat "$LAB_CONTEXT"/{instrucao,parte-a,parte-b,decisao,pergunta}.txt > "$LAB_EVIDENCE/fim.txt"
cat "$LAB_CONTEXT"/{instrucao,decisao,pergunta}.txt > "$LAB_EVIDENCE/curto.txt"

for position in inicio meio fim curto; do
  codex --ask-for-approval never exec --sandbox read-only --ephemeral \
    -o "$LAB_EVIDENCE/resposta-$position.md" - < "$LAB_EVIDENCE/$position.txt"
done
wc -c "$LAB_EVIDENCE"/{inicio,meio,fim,curto}.txt
```

**Entregue** posição, tamanho em bytes, acertos de quatro e divergências. **Aceite** as quatro comparações avaliadas contra `decisao.txt`. Registre um empate se todos acertarem e restrinja a conclusão às execuções observadas.

## Comparação e aplicação

Use a versão com a decisão no meio como controle. Compare com a decisão no início, a decisão no fim e o contexto filtrado. Nas três versões completas, mantenha os mesmos registros e altere somente a posição da decisão. Na versão filtrada, mantenha a instrução, a decisão integral e a pergunta.

Marque um acerto por campo quando a resposta preservar o identificador, os dois horários da janela, o código e a condição de liberação da referência. Diferenças de formatação que preservam o sentido contam como acertos. Registre quais campos divergiram.

Para consultar uma operação específica, localize no dossiê a decisão correspondente e envie seu bloco integral com a instrução e a pergunta. Confira os quatro campos na fonte antes de usar a resposta. Se as versões empatarem, prefira o contexto filtrado pelo menor volume enviado e registre o empate de precisão.
