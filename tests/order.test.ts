import assert from "node:assert/strict"
import test from "node:test"
import { catalog } from "../packages/checkout/src/catalog.ts"
import { calculateOrder, OrderError } from "../packages/checkout/src/order.ts"

test("calcula frete no limite e em cada centavo vizinho", () => {
  for (const [productId, subtotal, shipping] of [
    ["kit-essencial", 9999, 1000],
    ["kit-classico", 10000, 0],
    ["kit-plus", 10001, 0],
  ] as const) {
    const order = calculateOrder({ items: [{ productId, quantity: 1 }] }, catalog)
    assert.equal(order.subtotalCents, subtotal)
    assert.equal(order.shippingCents, shipping)
    assert.equal(order.totalCents, subtotal + shipping)
  }
})

test("limita o desconto ao subtotal e calcula frete após aplicar cupom", () => {
  const original = catalog[0]
  const products = [{ ...original, unitPriceCents: 1500 }]
  const order = calculateOrder({ items: [{ productId: original.id, quantity: 1 }], couponCode: " treino30 " }, products)
  assert.equal(order.couponCode, "TREINO30")
  assert.equal(order.discountCents, 1500)
  assert.equal(order.shippingCents, 1000)
  assert.equal(order.totalCents, 1000)
})

test("concede frete grátis a partir de R$ 100,00 líquidos com TREINO30", () => {
  const items = [{ productId: catalog[0].id, quantity: 1 }]
  for (const [price, shipping] of [[12999, 1000], [13000, 0], [13001, 0]]) {
    const order = calculateOrder({ items, couponCode: "TREINO30" }, [{ ...catalog[0], unitPriceCents: price }])
    assert.equal(order.discountCents, 3000)
    assert.equal(order.shippingCents, shipping)
    assert.equal(order.totalCents, price - 3000 + shipping)
  }
})

test("rejeita produto desconhecido", () => {
  assert.throws(
    () => calculateOrder({ items: [{ productId: "inexistente", quantity: 1 }] }, catalog),
    (error) => error instanceof OrderError && error.code === "PRODUCT_NOT_FOUND",
  )
})
