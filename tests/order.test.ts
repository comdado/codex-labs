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

for (const [subtotal, shipping, total] of [
  [12999, 1000, 10999],
  [13000, 0, 10000],
  [13001, 0, 10001],
] as const) {
  test(`calcula frete com TREINO30 para subtotal de ${subtotal} centavos`, () => {
    const product = { ...catalog[0], unitPriceCents: subtotal }
    const order = calculateOrder({
      items: [{ productId: product.id, quantity: 1 }],
      couponCode: " treino30 ",
    }, [product])

    assert.equal(order.couponCode, "TREINO30")
    assert.equal(order.subtotalCents, subtotal)
    assert.equal(order.discountCents, 3000)
    assert.equal(order.shippingCents, shipping)
    assert.equal(order.totalCents, total)
  })
}

test("limita o desconto ao subtotal e calcula frete após aplicar cupom", () => {
  const original = catalog[0]
  const products = [{ ...original, unitPriceCents: 1500 }]
  const order = calculateOrder({ items: [{ productId: original.id, quantity: 1 }], couponCode: " treino30 " }, products)
  assert.equal(order.couponCode, "TREINO30")
  assert.equal(order.discountCents, 1500)
  assert.equal(order.shippingCents, 1000)
  assert.equal(order.totalCents, 1000)
})

test("rejeita produto desconhecido", () => {
  assert.throws(
    () => calculateOrder({ items: [{ productId: "inexistente", quantity: 1 }] }, catalog),
    (error) => error instanceof OrderError && error.code === "PRODUCT_NOT_FOUND",
  )
})
