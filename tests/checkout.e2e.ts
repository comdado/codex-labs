import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { chromium } from "playwright-core"
import type { Order } from "../packages/checkout/src/order.ts"
import { prepareDev } from "./helpers/dev.ts"

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
const scenarios = [
  { name: "Kit Clássico", productId: "kit-classico", subtotal: 10000, discount: 0, shipping: 0, total: 10000 },
  { name: "Kit Essencial", productId: "kit-essencial", subtotal: 9999, discount: 0, shipping: 1000, total: 10999 },
  { name: "Kit Plus", productId: "kit-plus", subtotal: 10001, discount: 0, shipping: 0, total: 10001 },
  { name: "Kit Completo", productId: "kit-completo", coupon: "TREINO30", subtotal: 12000, discount: 3000, shipping: 1000, total: 10000 },
]

test("finaliza pedidos no checkout e confere frete e total na interface, na API e no SQLite", { timeout: 30_000 }, async (context) => {
  const dev = await prepareDev(context)
  const { url } = await dev.start()
  const browser = await chromium.launch({ channel: "chrome" })
  context.after(() => browser.close())
  using database = new DatabaseSync(dev.database, { readOnly: true })
  const select = database.prepare(`
    SELECT id, subtotal_cents AS subtotalCents, discount_cents AS discountCents,
      shipping_cents AS shippingCents, total_cents AS totalCents, coupon_code AS couponCode
    FROM orders WHERE id = ?
  `)
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  assert.equal((await page.goto(url))?.status(), 200)

  for (const scenario of scenarios) {
    await page.getByRole("button", { name: `Adicionar uma unidade de ${scenario.name}` }).click()
    if (scenario.coupon) await page.getByRole("textbox", { name: "Cupom de desconto" }).fill(scenario.coupon)

    const [post] = await Promise.all([
      page.waitForResponse((response) => response.url() === url + "/api/orders" && response.request().method() === "POST"),
      page.getByRole("button", { name: "Finalizar pedido" }).click(),
    ])
    assert.equal(post.status(), 201)
    const order: Order = await post.json()
    const confirmation = page.getByRole("region", { name: "Pedido confirmado" })
    const id = await confirmation.getByText("ID do pedido", { exact: true }).locator("xpath=following-sibling::p").innerText()
    assert.equal(id, order.id)
    assert.deepEqual(order.items.map(({ productId, quantity }) => ({ productId, quantity })), [
      { productId: scenario.productId, quantity: 1 },
    ])

    const get = await fetch(url + "/api/orders/" + id)
    assert.equal(get.status, 200)
    assert.deepEqual(await get.json(), order)
    const { items, createdAt, ...amounts } = order
    assert.deepEqual({ ...select.get(id) }, amounts)
    assert.deepEqual(
      [order.subtotalCents, order.discountCents, order.couponCode],
      [scenario.subtotal, scenario.discount, scenario.coupon ?? null],
    )

    const shippingText = await confirmation.getByText("Frete", { exact: true }).locator("xpath=following-sibling::dd").innerText()
    const totalText = await confirmation.getByText("Total", { exact: true }).locator("xpath=following-sibling::dd").innerText()
    assert.equal(shippingText, money.format(order.shippingCents / 100))
    assert.equal(totalText, money.format(order.totalCents / 100))
    const observed = { shippingCents: order.shippingCents, totalCents: order.totalCents }
    context.diagnostic(`${scenario.name} | ${id} | frete/total ${observed.shippingCents}/${observed.totalCents} | interface/API/SQLite`)
    assert.deepEqual(
      observed,
      { shippingCents: scenario.shipping, totalCents: scenario.total },
      `${scenario.name}: frete e total em centavos`,
    )
    await page.getByRole("button", { name: "Novo pedido" }).click()
  }
})
