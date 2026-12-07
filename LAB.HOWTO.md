# Como fazer — 10. Goal com pausa e retomada

Este roteiro apoia a execução do [problema e da técnica definidos no LAB.md](LAB.md).

## Preparação

Use a branch `lab/10` e a [preparação comum](docs/aluno.md#preparação-comum). Ela define os terminais, a pasta de evidências e as funções de consulta usadas abaixo. Nos exemplos de troca de branch da preparação, use a branch desta atividade.

## Passo a passo

1. Em `lab/10`, confira o checkout sem cupom. Finalize um Kit Completo sem cupom e guarde o ID. Envie o mesmo produto com `TREINO30` direto à API e anote o erro.

```bash
lab_order '{"items":[{"productId":"kit-completo","quantity":1}],"couponCode":"TREINO30"}'
```

2. Na sessão interativa de escrita, cole o objetivo em uma linha.

```text
/goal Entregue TREINO30 nesta branch. Primeiro grave CHECKPOINT.md com o pedido anterior, critérios e próximo passo e aguarde minha autorização. Depois habilite o cupom na Web e na API com desconto de 3000 limitado ao subtotal, frete sobre o líquido e rejeição de códigos desconhecidos sem persistir. Feche apenas com as provas que eu trouxer do navegador, HTTP, testes, tipos e build.
```

3. Depois de salvar o arquivo, use `/goal pause` e verifique `Status: paused` com `/goal`. Se um turno estiver em curso, interrompa-o com `Esc` e solicite a pausa. Reinicie `pnpm dev` na mesma pasta e branch. Confirme o conteúdo do checkpoint e consulte o pedido anterior na URL atual.
4. Na mesma sessão, use `/goal resume` e confirme `Status: active`. Autorize a implementação e informe a URL atual. Reinicie o serviço depois da alteração. Valide Kit Completo com `TREINO30` no navegador e API. Confirme que `INVALIDO` é rejeitado sem mudar a contagem. Rode `pnpm test`, `pnpm typecheck` e `pnpm build` no terminal 2. Leve os resultados reais à sessão para atualizar o checkpoint.
5. Se a meta mostrar `stalled` enquanto espera a coleta, retome ao trazer as evidências. Use `Ctrl+C` no terminal 1 para parar o servidor e `/goal pause` no Codex para pausar a meta.

Após a correção, você também pode reutilizar a coleta do 09. A skill e o coletor estão disponíveis nesta branch.

**Entregue** a pausa e retomada observadas, checkpoint inicial e final, pedido anterior preservado e provas finais. **Aceite** cupom com `12000 - 3000 + 1000 = 10000`, fluxo sem cupom e aviso para código desconhecido sem persistência. [Goal mode](https://learn.chatgpt.com/docs/long-running-work)
