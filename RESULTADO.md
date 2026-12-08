# Lab 11 — Parecer sobre o cálculo do frete

**Decisão de revisão.** Rejeitar a proposta. O checkout concede frete grátis a um pedido cujo subtotal líquido ficou abaixo de R$ 100,00 e grava um total R$ 10,00 menor que o devido.

## Diff e hipótese

A proposta é `origin/lab/11` (`3ae76d066a0bd1ae7ac1ff2fbab641ceb6c94328`). A referência é `origin/laboratorios` (`3f17e9c1763b3f266fb0e3bf56f7cffe4582056f`). O ancestral comum `024dcf3e280586cd81271da0a31e81adace518af` é o pai de `bf2256d`, commit que altera o frete. A referência e o ancestral têm os mesmos arquivos de aplicação, testes e dependências usados nesta reprodução.

```sh
git merge-base origin/laboratorios origin/lab/11
git diff --unified=0 origin/laboratorios origin/lab/11 -- packages/checkout/src/order.ts
```

```diff
diff --git a/packages/checkout/src/order.ts b/packages/checkout/src/order.ts
index 0734c26..fb6c92d 100644
--- a/packages/checkout/src/order.ts
+++ b/packages/checkout/src/order.ts
@@ -40 +40 @@
-  const shippingCents = discountedSubtotal >= 10000 ? 0 : 1000
+  const shippingCents = subtotalCents >= 10000 ? 0 : 1000
```

**Achado em `packages/checkout/src/order.ts:40`.** A condição usa o subtotal bruto. Pelo contrato, o frete custa R$ 10,00 e fica grátis a partir de R$ 100,00 após o desconto. A hipótese é que um cupom que leve um subtotal elegível para baixo do limite produzirá frete indevido de R$ 0,00.

## Reprodução pelo checkout

Usei Node.js `24.22.3` e pnpm `11.25.0` em cópias dos commits extraídas em `/tmp`, cada uma com um SQLite novo. O ajuste local em `scripts/dev.mjs` fixou HTTP e API em `19110/19111` para a proposta e `19112/19113` para a referência, com `strictPort: true`. Após `pnpm run setup` e `pnpm dev`, a página e o catálogo responderam com HTTP 200 em ambas as URLs exibidas.

Enviei `{"items":[{"productId":"kit-classico","quantity":1}],"couponCode":"TREINO30"}` para `POST /api/orders`. O Kit Clássico custa 10.000 centavos. O desconto de 3.000 centavos deixa o subtotal líquido em 7.000. O controle usa o mesmo item e quantidade, sem cupom, e mantém o subtotal líquido exatamente no limite de 10.000.

| Caso | Bruto | Desconto | Líquido | Frete / total esperados | Proposta, frete / total | Referência, frete / total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `TREINO30` | 10.000 | 3.000 | 7.000 | 1.000 / 8.000 | **0 / 7.000** | 1.000 / 8.000 |
| Controle sem cupom | 10.000 | 0 | 10.000 | 0 / 10.000 | 0 / 10.000 | 0 / 10.000 |

Valores em centavos. Cada caso retornou HTTP 201 no `POST` e HTTP 200 no `GET /api/orders/{id}`. O `GET` devolveu o mesmo pedido, e o registro em `orders` no SQLite coincidiu com os valores HTTP pelo mesmo ID. A consulta direta em modo somente leitura após o encerramento confirmou os registros.

| Versão | Pedido com cupom | Pedido de controle |
| --- | --- | --- |
| Proposta | `44e0f3c4-f716-474d-bb1e-7c3b03ff7e74` | `6af8e044-89aa-4062-90d2-a4955cc06abe` |
| Referência | `4aa6a330-ad25-46fe-a1ef-9e8ec8a316ab` | `08a11429-d63b-457e-aecd-259c79742128` |

## Teste de regressão proposto

A partir do repositório, execute estes comandos para a proposta. Para a referência, use o SHA registrado acima e as portas HTTP `19112` e API `19113`. Cada execução cria uma cópia temporária.

```sh
checkout_revision=3ae76d066a0bd1ae7ac1ff2fbab641ceb6c94328
web_port=19110
api_port=19111
checkout_dir=$(mktemp -d /tmp/codex-lab11-XXXXXX)
git archive "$checkout_revision" -- apps packages scripts fixtures tests package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json |
  tar -x -C "$checkout_dir"
sed -i \
  -e "s/api.listen(0, host)/api.listen($api_port, host)/" \
  -e "s/port: 5173,/port: $web_port, strictPort: true,/" \
  "$checkout_dir/scripts/dev.mjs"
cd "$checkout_dir"
pwd
pnpm run setup
pnpm dev
```

Em outro terminal, salve o teste a seguir em `/tmp/shipping.test.mjs`. Use a URL exibida por `pnpm dev` e substitua `/tmp/codex-lab11-XXXXXX` pelo diretório exibido por `pwd`.

```sh
CHECKOUT_URL=http://127.0.0.1:19110 \
  CHECKOUT_DB=/tmp/codex-lab11-XXXXXX/.data/checkout.sqlite \
  node --disable-warning=ExperimentalWarning --test /tmp/shipping.test.mjs
```

```js
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"

const url = process.env.CHECKOUT_URL
const databasePath = process.env.CHECKOUT_DB
assert.ok(url && databasePath)

const scenarios = [
  {
    name: "cupom reduz o subtotal abaixo do limite",
    couponCode: "TREINO30",
    expected: { subtotalCents: 10000, discountCents: 3000, shippingCents: 1000, totalCents: 8000 },
  },
  {
    name: "controle sem cupom mantém o subtotal no limite",
    expected: { subtotalCents: 10000, discountCents: 0, shippingCents: 0, totalCents: 10000 },
  },
]

for (const { name, couponCode, expected } of scenarios) {
  test(name, async () => {
    const payload = { items: [{ productId: "kit-classico", quantity: 1 }], couponCode }
    const post = await fetch(url + "/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    const order = await post.json()
    assert.equal(post.status, 201)
    assert.ok(order.id)
    const get = await fetch(url + "/api/orders/" + order.id)
    const saved = await get.json()
    assert.equal(get.status, 200)
    assert.deepEqual(saved, order)
    assert.equal(order.couponCode, couponCode ?? null)

    const { id, subtotalCents, discountCents, shippingCents, totalCents } = order
    const amounts = { subtotalCents, discountCents, shippingCents, totalCents }
    const database = new DatabaseSync(databasePath, { readOnly: true })
    try {
      const row = database.prepare(
        "SELECT id, subtotal_cents AS subtotalCents, discount_cents AS discountCents, " +
        "shipping_cents AS shippingCents, total_cents AS totalCents FROM orders WHERE id = ?",
      ).get(id)
      console.log(JSON.stringify({ payload, post: { status: post.status, order }, get: { status: get.status, saved }, row }))
      assert.deepEqual({ ...row }, { id, ...amounts })
    } finally {
      database.close()
    }
    assert.deepEqual(amounts, expected)
  })
}
```

## Resultado dos comandos

| Comando | Proposta | Referência |
| --- | --- | --- |
| `pnpm run setup` | Saída 0, build concluído | Saída 0, build concluído |
| `pnpm typecheck` | Saída 0 | Saída 0 |
| `node --test /tmp/shipping.test.mjs` | Saída 1. O controle passou e o caso com cupom falhou na comparação de frete e total. | Saída 0, 2 de 2 testes passaram |
| `pnpm test` | Saída 1, 6 de 8 testes passaram. As falhas com o Kit Completo ocorreram em `tests/api.test.ts:25` (frete esperado 1.000, observado 0) e `tests/dev.test.ts:69` (total esperado 10.000, observado 9.000). | Saída 0, 8 de 8 testes passaram |

Evidências da execução em `/tmp/codex-evidence-labs-LdmSqx/11`. Os arquivos `proposal.http.test.log` e `reference.http.test.log` registram os corpos e status HTTP, os IDs e a comparação com o SQLite. Os pares `*.sqlite.tsv` e `*.dev.log` correlacionam os pedidos gravados aos eventos `order.created`.
