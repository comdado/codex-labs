import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { startApi } from "./helpers/api.ts"

test("registra pedidos concorrentes, recupera por ID e mantém os valores no SQLite", async (context) => {
  const api = await startApi(context)
  const payload = { items: [{ productId: "kit-completo", quantity: 1 }], couponCode: "TREINO30" }
  const orders = await Promise.all([api.order(payload), api.order(payload)])
  const catalog = await api.get("/api/catalog")

  assert.equal(catalog.status, 200)
  assert.deepEqual(catalog.body.products.map((product: { unitPriceCents: number }) => product.unitPriceCents), [
    9999, 10000, 10001, 12000,
  ])
  assert.notEqual(orders[0].body.id, orders[1].body.id)

  const database = new DatabaseSync(api.database, { readOnly: true })
  try {
    const select = database.prepare("SELECT total_cents, items_json FROM orders WHERE id = ?")
    for (const { status, body } of orders) {
      assert.equal(status, 201)
      assert.equal(body.subtotalCents, 12000)
      assert.equal(body.discountCents, 3000)
      assert.equal(body.shippingCents, 1000)
      assert.equal(body.totalCents, 10000)
      assert.deepEqual(await api.get(`/api/orders/${body.id}`), { status: 200, body })
      assert.equal(select.get(body.id)?.total_cents, body.totalCents)
      assert.deepEqual(JSON.parse(String(select.get(body.id)?.items_json)), body.items)
      assert.ok(api.events.some((event) => event.event === "order.created" && event.orderId === body.id))
    }
  } finally {
    database.close()
  }
})

test("rejeita cupom inválido e carrinho vazio sem persistir pedidos", async (context) => {
  const api = await startApi(context)
  const database = new DatabaseSync(api.database, { readOnly: true })
  try {
    const countOrders = database.prepare("SELECT count(*) AS count FROM orders")
    const initialCount = countOrders.get()?.count
    const emptyCart = await api.order({ items: [] })

    assert.deepEqual(emptyCart, {
      status: 400,
      body: { error: { code: "ITEMS_REQUIRED", message: "Selecione ao menos um item." } },
    })
    assert.equal(countOrders.get()?.count, initialCount)

    const invalidCoupon = await api.order({ items: [{ productId: "kit-classico", quantity: 1 }], couponCode: "OUTRO" })

    assert.deepEqual(invalidCoupon, {
      status: 400,
      body: { error: { code: "COUPON_INVALID", message: "Cupom inválido." } },
    })
    assert.equal(countOrders.get()?.count, initialCount)
  } finally {
    database.close()
  }
})
