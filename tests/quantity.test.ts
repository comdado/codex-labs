import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { startApi } from "./helpers/api.ts"

test("rejeita quantidade inválida antes de persistir", async (context) => {
  const api = await startApi(context)
  const quantities = [0, 0.5, 2.5, -1, null, "1", false, undefined, 100]
  const responses = await Promise.all(quantities.map((quantity) =>
    api.order({ items: [{ productId: "kit-classico", quantity }] }),
  ))
  const mixedOrder = await api.order({
    items: [{ productId: "kit-classico", quantity: 2 }, { productId: "kit-plus", quantity: 0 }],
  })

  const invalidResponse = {
    status: 400,
    body: { error: { code: "QUANTITY_INVALID", message: "Informe uma quantidade inteira entre 1 e 99." } },
  }
  for (const [index, response] of responses.entries()) {
    assert.deepEqual(response, invalidResponse, `Quantidade: ${JSON.stringify(quantities[index])}`)
  }
  assert.deepEqual(mixedOrder, invalidResponse)

  const database = new DatabaseSync(api.database, { readOnly: true })
  try {
    assert.equal(database.prepare("SELECT count(*) AS count FROM orders").get()?.count, 0)
  } finally {
    database.close()
  }
})

test("aceita e persiste as quantidades 1, 2 e 99", async (context) => {
  const api = await startApi(context)
  const database = new DatabaseSync(api.database, { readOnly: true })
  try {
    const findOrder = database.prepare("SELECT items_json FROM orders WHERE id = ?")
    for (const quantity of [1, 2, 99]) {
      const { status, body } = await api.order({ items: [{ productId: "kit-classico", quantity }] })
      assert.equal(status, 201)
      assert.equal(body.items[0].quantity, quantity)
      assert.deepEqual(JSON.parse(String(findOrder.get(body.id)?.items_json)), body.items)
    }
  } finally {
    database.close()
  }
})
