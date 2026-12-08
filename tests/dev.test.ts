import assert from "node:assert/strict"
import test from "node:test"
import { prepareCheckout } from "./helpers/dev.ts"

test("publica checkout e API na mesma URL e preserva pedido após reinício", { timeout: 15_000 }, async (context) => {
  const checkout = await prepareCheckout(context)
  const first = checkout.start()
  const url = await first.url
  const page = await fetch(url)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<title>Checkout \| Codex Labs<\/title>/)
  const health = await fetch(url + "/api/health")
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: "ok" })
  const items = [{ productId: "kit-completo", quantity: 1 }]
  const previous = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  })
  assert.equal(previous.status, 201)
  const previousOrder = await previous.json()
  assert.equal(previousOrder.couponCode, null)
  assert.equal(previousOrder.totalCents, 12000)
  const created = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, couponCode: "TREINO30" }),
  })
  assert.equal(created.status, 201)
  const order = await created.json()
  assert.equal(order.totalCents, 10000)
  await first.close()
  await assert.rejects(fetch(url + "/api/health"))

  const restarted = checkout.start()
  const restartedUrl = await restarted.url
  for (const expected of [previousOrder, order]) {
    const loaded = await fetch(restartedUrl + "/api/orders/" + expected.id)
    assert.equal(loaded.status, 200)
    assert.deepEqual(await loaded.json(), expected)
  }
})
