# Como fazer — 11. Revisão de diff com evidência

Este roteiro apoia a execução do [problema e da técnica definidos no LAB.md](LAB.md).

## Preparação

Use a branch `lab/11` e a [preparação comum](docs/aluno.md#preparação-comum). Ela define os terminais, a pasta de evidências e as funções de consulta usadas abaixo. Nos exemplos de troca de branch da preparação, use a branch desta atividade.

## Passo a passo

1. Em `lab/11`, capture a proposta e escreva uma hipótese.

```bash
git diff origin/laboratorios...HEAD -- packages/checkout/src/order.ts \
  > "$LAB_EVIDENCE/revisao.diff"
```

2. Abra uma sessão em leitura. Cole o diff e a regra de frete sobre o subtotal após desconto. Peça achado com arquivo, linha, entrada e efeito observado.
3. Pela API, compare Kit Completo com `TREINO30` e Kit Clássico sem cupom. Guarde as respostas e decida entre aprovar ou pedir alteração com base no contrato.

```bash
lab_order '{"items":[{"productId":"kit-completo","quantity":1}],"couponCode":"TREINO30"}' \
  | tee "$LAB_EVIDENCE/revisao-com-cupom.txt"
lab_order '{"items":[{"productId":"kit-classico","quantity":1}]}' \
  | tee "$LAB_EVIDENCE/revisao-sem-cupom.txt"
```

**Entregue** diff, hipótese, achado validado, decisão e teste proposto. **Aceite** caso que falha com valores esperado e observado, caso de controle correto e decisão vinculada à linha alterada.
