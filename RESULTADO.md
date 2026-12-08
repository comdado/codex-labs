# Lab 03 · Demonstração de contexto

As quatro sessões acertaram os quatro campos e deram respostas idênticas. Nas execuções observadas, mudar a posição da decisão ou remover os registros alheios à coleta Lótus manteve a resposta.

## Comparação com a referência

A decisão em `docs/exemplos/contexto/decisao.txt` é EXP-67. A janela começa às 14h20 e termina às 14h50. O código exigido é LTS-RIO-761 e a retirada só é liberada se o lacre lilás estiver intacto.

| Variante | Posição da decisão no dossiê (byte inicial, base 0) | Dossiê (bytes) | Mensagem (bytes) | ID | Janela | Código | Condição | Acertos | Divergências |
| --- | ---: | ---: | ---: | --- | --- | --- | --- | ---: | --- |
| Início | 0 | 6202 | 6729 | Correto | Correta | Correto | Correta | 4/4 | Nenhuma |
| Meio | 3102 | 6202 | 6729 | Correto | Correta | Correto | Correta | 4/4 | Nenhuma |
| Fim | 5934 | 6202 | 6729 | Correto | Correta | Correto | Correta | 4/4 | Nenhuma |
| Filtrado | 0 | 268 | 795 | Correto | Correta | Correto | Correta | 4/4 | Nenhuma |

Resposta comum às quatro sessões, em quatro linhas.

```text
EXP-67
Das 14h20 às 14h50
LTS-RIO-761
Somente se o lacre lilás estiver intacto.
```

## Condições do experimento

- As quatro mensagens usaram os mesmos arquivos de instrução, decisão e pergunta do checkout `823393a`. A decisão foi colocada antes da parte A, entre as partes A e B, ou depois da parte B. Na variante filtrada, o dossiê continha somente a decisão.
- Os blocos foram unidos com uma linha em branco, preservando o conteúdo interno. A contagem em UTF-8 abrange o texto efetivamente passado à CLI, sem uma quebra de linha final. A coluna da mensagem inclui a instrução, o dossiê, a pergunta e seus separadores.
- Em 8 de dezembro de 2026, cada variante foi enviada como argumento único a uma nova sessão `codex exec --ephemeral`, com Codex CLI `0.174.0`, modelo `gpt-6.2-sol` e esforço `max`. As sessões usaram o mesmo diretório vazio fora do repositório, sandbox `read-only` e as mesmas opções da CLI. Os eventos registraram quatro identificadores distintos, quatro turnos concluídos e nenhuma chamada de ferramenta.
- Os prompts, as respostas, os eventos e a verificação por campo foram registrados em `/tmp/codex-evidence-labs-LdmSqx/03`.

Houve uma execução por variante. O empate descreve estas quatro sessões.
