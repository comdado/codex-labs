import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { startApi } from "./helpers/api.ts"

test("rejeita quantidade inválida antes de persistir", async (context) => {
  const api = await startApi(context)
  const quantities = [0, 0.5, -1, null, "1", 100, undefined]
  const requests = quantities.map((quantity) => ({ items: [{ productId: "kit-classico", quantity }] }))
  requests.push({ items: [{ productId: "kit-classico", quantity: 2 }, { productId: "kit-completo", quantity: 0.5 }] })
  const responses = await Promise.all(requests.map((request) => api.order(request)))

  for (const response of responses) {
    assert.equal(response.status, 400)
    assert.deepEqual(response.body, {
      error: { code: "QUANTITY_INVALID", message: "Informe uma quantidade inteira entre 1 e 99." },
    })
  }

  const database = new DatabaseSync(api.database, { readOnly: true })
  try {
    assert.equal(database.prepare("SELECT count(*) AS count FROM orders").get()?.count, 0)
  } finally {
    database.close()
  }
})

test("persiste quantidades inteiras nos limites e no interior da faixa", async (context) => {
  const api = await startApi(context)

  for (const quantity of [1, 2, 99]) {
    const response = await api.order({ items: [{ productId: "kit-classico", quantity }] })
    assert.equal(response.status, 201)
    assert.equal(response.body.items[0].quantity, quantity)
    assert.deepEqual(await api.get(`/api/orders/${response.body.id}`), { status: 200, body: response.body })
  }
})
