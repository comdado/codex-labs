import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import type { Order } from "../packages/checkout/src/order.ts"
import { startApi } from "./helpers/api.ts"

test("lista um histórico vazio no envelope de pedidos", async (context) => {
  const api = await startApi(context)

  assert.deepEqual(await api.get("/api/orders"), { status: 200, body: { orders: [] } })
})

test("limita o histórico aos cinco pedidos mais recentes e preserva a consulta individual", async (context) => {
  const api = await startApi(context)
  const created: Order[] = []
  for (let quantity = 1; quantity <= 6; quantity++) {
    const { status, body } = await api.order({ items: [{ productId: "kit-classico", quantity }] })
    assert.equal(status, 201)
    assert.equal(body.items[0].quantity, quantity)
    created.push(body)
  }
  assert.equal(new Set(created.map(({ id }) => id)).size, 6)

  const dates = [
    "2000-01-01T10:00:00.000Z",
    "2000-01-01T13:00:00.000Z",
    "2000-01-01T12:00:00.000Z",
    "2000-01-01T13:00:00.000Z",
    "2000-01-01T11:00:00.000Z",
    "2000-01-01T12:00:00.000Z",
  ]
  const database = new DatabaseSync(api.database)
  try {
    // Datas fixas em ordem de inserção diferente da ordem cronológica, com empates.
    const setDate = database.prepare("UPDATE orders SET created_at = ? WHERE id = ?")
    for (const [index, { id }] of created.entries()) setDate.run(dates[index], id)
  } finally {
    database.close()
  }

  const expected = [3, 1, 5, 2, 4].map((index) => ({ ...created[index], createdAt: dates[index] }))
  assert.deepEqual(await api.get("/api/orders"), { status: 200, body: { orders: expected } })
  assert.deepEqual(await api.get(`/api/orders/${created[0].id}`), {
    status: 200,
    body: { ...created[0], createdAt: dates[0] },
  })
})
