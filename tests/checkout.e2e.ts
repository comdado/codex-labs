import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { chromium } from "playwright-core"
import { startCheckout } from "./helpers/checkout.ts"

// Requer Google Chrome instalado e acessível pelo canal chrome do Playwright.
test("busca, compra e consulta do pedido persistido", { timeout: 45_000 }, async (context) => {
  const { base, databasePath } = await startCheckout(context)
  const browser = await chromium.launch({ channel: "chrome", headless: true, chromiumSandbox: true })
  context.after(() => browser.close())
  const page = await browser.newPage()
  await page.goto(base)
  const search = page.getByRole("searchbox", { name: "Buscar produto" })
  await search.fill("cLáSs", { timeout: 5000 })
  await page.getByRole("status").filter({ hasText: "1 produto encontrado." }).waitFor()
  const catalog = page.getByRole("region", { name: "Catálogo" })
  assert.deepEqual(await catalog.getByRole("heading", { level: 3 }).allTextContents(), ["Kit Clássico"])

  const empty = await page.request.get(base + "/api/orders")
  assert.equal(empty.status(), 200, "histórico vazio deve estar disponível")
  assert.deepEqual(await empty.json(), { orders: [] })

  await page.getByRole("button", { name: "Adicionar uma unidade de Kit Clássico" }).click()
  await search.fill("inexistente")
  await page.getByRole("status").filter({ hasText: "Nenhum produto encontrado." }).waitFor()
  const form = page.locator("form")
  assert.match(await form.innerText(), /1 × Kit Clássico/)
  assert.match(await form.innerText(), /R\$\s*100,00/)
  await search.focus()
  await page.keyboard.press("Tab")
  assert.equal(await page.getByRole("button", { name: "Limpar" }).evaluate((element) => element === document.activeElement), true)
  await page.keyboard.press("Enter")
  await page.getByRole("status").filter({ hasText: "4 produtos encontrados." }).waitFor()
  assert.equal(await catalog.getByRole("heading", { level: 3 }).count(), 4)
  assert.equal(await search.evaluate((element) => element === document.activeElement), true)
  await page.getByRole("button", { name: "Finalizar pedido" }).click()
  await page.getByRole("heading", { name: "Pedido confirmado" }).waitFor()
  const id = await page.getByText("ID do pedido", { exact: true }).locator("..").locator("p").nth(1).innerText()
  assert.match(id, /^[0-9a-f-]{36}$/)

  const byId = await page.request.get(base + "/api/orders/" + id)
  assert.equal(byId.status(), 200)
  const order = await byId.json()
  assert.equal(order.id, id)
  assert.equal(order.totalCents, 10000)
  assert.deepEqual(order.items, [{ productId: "kit-classico", quantity: 1, name: "Kit Clássico", unitPriceCents: 10000 }])
  const history = await page.request.get(base + "/api/orders")
  assert.equal(history.status(), 200)
  assert.deepEqual(await history.json(), { orders: [order] })
  const db = new DatabaseSync(databasePath, { readOnly: true })
  try {
    const row = db.prepare("SELECT id, total_cents, items_json FROM orders WHERE id = ?").get(id)!
    assert.equal(row.id, id)
    assert.equal(row.total_cents, order.totalCents)
    assert.deepEqual(JSON.parse(row.items_json as string), order.items)
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM orders").get()!.count, 1)
  } finally { db.close() }
})
