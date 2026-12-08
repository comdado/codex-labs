import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import type { Order } from "../packages/checkout/src/order.ts"
import { startCheckout } from "./helpers/checkout.ts"

test("histórico reúne os cinco pedidos mais recentes persistidos pelo checkout", async (context) => {
  const { base, databasePath } = await startCheckout(context)
  const empty = await fetch(`${base}/api/orders`)
  assert.equal(empty.status, 200)
  assert.deepEqual(await empty.json(), { orders: [] })

  const orders: Order[] = []
  for (let quantity = 1; quantity <= 6; quantity++) {
    const response = await fetch(`${base}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ productId: "kit-essencial", quantity }] }),
    })
    assert.equal(response.status, 201)
    const order = await response.json() as Order
    assert.ok(Number.isFinite(Date.parse(order.createdAt)))
    if (orders.length) assert.ok(order.createdAt >= orders[orders.length - 1].createdAt)
    orders.push(order)
  }

  const response = await fetch(`${base}/api/orders`)
  assert.equal(response.status, 200)
  const expected = orders.slice(-5).reverse()
  assert.deepEqual(await response.json(), { orders: expected })

  const excluded = await fetch(`${base}/api/orders/${orders[0].id}`)
  assert.equal(excluded.status, 200)
  assert.deepEqual(await excluded.json(), orders[0])

  const database = new DatabaseSync(databasePath, { readOnly: true })
  try {
    const select = database.prepare(`
      SELECT id, created_at AS createdAt, subtotal_cents AS subtotalCents,
        discount_cents AS discountCents, shipping_cents AS shippingCents,
        total_cents AS totalCents, coupon_code AS couponCode, items_json AS itemsJson
      FROM orders WHERE id = ?
    `)
    for (const order of orders) {
      const row = select.get(order.id)
      assert.ok(row)
      const { itemsJson, ...stored } = row
      assert.deepEqual({ ...stored, items: JSON.parse(String(itemsJson)) }, order)
    }
  } finally {
    database.close()
  }
})
