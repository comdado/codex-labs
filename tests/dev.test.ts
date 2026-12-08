import assert from "node:assert/strict"
import test from "node:test"
import { prepareDev } from "./helpers/dev.ts"

test("publica checkout e API na mesma URL e preserva pedido após reinício", { timeout: 15_000 }, async (context) => {
  const dev = await prepareDev(context)
  const { url, close } = await dev.start()
  const page = await fetch(url)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<title>Checkout \| Codex Labs<\/title>/)
  const health = await fetch(url + "/api/health")
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: "ok" })
  const created = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: [{ productId: "kit-completo", quantity: 1 }], couponCode: "TREINO30" }),
  })
  assert.equal(created.status, 201)
  const order = await created.json()
  assert.equal(order.totalCents, 10000)
  await close()
  await assert.rejects(fetch(url + "/api/health"))

  const restarted = await dev.start()
  const loaded = await fetch(restarted.url + "/api/orders/" + order.id)
  assert.equal(loaded.status, 200)
  assert.deepEqual(await loaded.json(), order)
})
