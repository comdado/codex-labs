import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { chromium } from "playwright-core"
import { prepareCheckout } from "../helpers/dev.ts"

function luminance(cssColor: string) {
  const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(cssColor)
  assert.ok(channels, `Cor RGB esperada, recebida ${cssColor}`)
  const [r, g, b] = channels.slice(1).map(Number).map((channel) => channel / 255)
    .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test("preserva o pedido anterior e permite corrigir o cupom e confirmar o total no navegador", { timeout: 60_000 }, async (context) => {
  const checkout = await prepareCheckout(context)
  const browser = await chromium.launch({ channel: "chrome", executablePath: process.env.CHROME_PATH })
  context.after(() => browser.close())
  const page = await browser.newPage()
  const addKit = page.getByRole("button", { name: "Adicionar uma unidade de Kit Completo" })
  const confirm = page.getByRole("button", { name: "Finalizar pedido" })

  async function submit() {
    const [response] = await Promise.all([
      page.waitForResponse((entry) => entry.request().method() === "POST" && new URL(entry.url()).pathname === "/api/orders"),
      confirm.click(),
    ])
    return response
  }

  const first = checkout.start()
  await page.goto(await first.url)
  await addKit.click()
  const previousResponse = await submit()
  assert.equal(previousResponse.status(), 201)
  const previous = await previousResponse.json()
  assert.equal(previous.couponCode, null)
  assert.equal(previous.totalCents, 12000)
  await page.getByText(previous.id, { exact: true }).waitFor()
  await first.close()

  const url = await checkout.start().url
  const recovered = await page.request.get(url + "/api/orders/" + previous.id)
  assert.equal(recovered.status(), 200)
  assert.deepEqual(await recovered.json(), previous)
  context.diagnostic(`Pedido sem cupom ${previous.id} preservado após reinício por R$ 120,00.`)
  await page.goto(url)
  await addKit.click()
  const coupon = page.getByRole("textbox", { name: "Cupom (opcional)" })
  assert.equal(await coupon.count(), 1, "O checkout precisa oferecer o campo para informar TREINO30.")
  const colors = await coupon.evaluate((field) => ({
    border: getComputedStyle(field).borderTopColor,
    inside: getComputedStyle(field).backgroundColor,
    outside: getComputedStyle(field.closest("section")!).backgroundColor,
  }))
  const border = luminance(colors.border)
  for (const background of [colors.inside, colors.outside].map(luminance)) {
    const ratio = (Math.max(border, background) + 0.05) / (Math.min(border, background) + 0.05)
    assert.ok(ratio >= 3, `Contorno do cupom vazio precisa de contraste 3:1. Observado ${ratio.toFixed(2)}:1.`)
  }

  const db = new DatabaseSync(checkout.database, { readOnly: true })
  try {
    const count = db.prepare("SELECT count(*) AS count FROM orders")
    assert.equal(count.get()?.count, 1)
    await coupon.fill("DESCONHECIDO")
    const rejected = await submit()
    assert.equal(rejected.status(), 400)
    assert.equal((await rejected.json()).error.code, "COUPON_INVALID")
    assert.equal(await page.getByRole("alert").innerText(), "Cupom inválido.")
    assert.equal(count.get()?.count, 1)
    context.diagnostic("Cupom desconhecido retornou HTTP 400 COUPON_INVALID. O SQLite permaneceu com um pedido.")

    await coupon.fill("TREINO30")
    const accepted = await submit()
    assert.equal(accepted.status(), 201)
    const order = await accepted.json()
    await page.getByRole("heading", { name: "Pedido confirmado" }).waitFor()
    await page.getByText(order.id, { exact: true }).waitFor()
    const total = page.locator("dl > div").filter({ has: page.getByText("Total", { exact: true }) }).locator("dd")
    assert.equal((await total.innerText()).replaceAll("\u00a0", " "), "R$ 100,00")
    assert.equal(order.couponCode, "TREINO30")
    assert.deepEqual([order.subtotalCents, order.discountCents, order.shippingCents, order.totalCents], [12000, 3000, 1000, 10000])
    const loaded = await page.request.get(url + "/api/orders/" + order.id)
    assert.equal(loaded.status(), 200)
    assert.deepEqual(await loaded.json(), order)
    const row = db.prepare("SELECT coupon_code, subtotal_cents, discount_cents, shipping_cents, total_cents FROM orders WHERE id = ?").get(order.id)
    assert.deepEqual({ ...row }, { coupon_code: "TREINO30", subtotal_cents: 12000, discount_cents: 3000, shipping_cents: 1000, total_cents: 10000 })
    assert.equal(count.get()?.count, 2)
    context.diagnostic(`Pedido ${order.id} confirmado no navegador, na API e no SQLite por R$ 100,00.`)
  } finally {
    db.close()
  }
})
