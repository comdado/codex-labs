import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { setTimeout as delay } from "node:timers/promises"

const [checkoutUrl, evidenceDirectory] = process.argv.slice(2)
if (!checkoutUrl || !evidenceDirectory) {
  throw new Error("Use node tests/e2e/catalog-history.mjs <URL do checkout> <diretório de evidências em /tmp>.")
}
const url = new URL(checkoutUrl)
const evidence = await realpath(evidenceDirectory)
const tempRoot = await realpath("/tmp")
assert.ok(url.protocol === "http:" && url.hostname === "127.0.0.1" && url.port, "Informe a URL local anunciada pelo checkout.")
assert.ok(evidence.startsWith(tempRoot + "/"), "Guarde as evidências em um diretório em /tmp.")

async function request(path, items) {
  const response = await fetch(new URL(path, url), {
    ...(items ? {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    } : {}),
    signal: AbortSignal.timeout(5000),
  })
  return { status: response.status, body: await response.json() }
}

async function waitFor(condition, message) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = await condition()
    if (result) return result
    await delay(100)
  }
  throw new Error(`Tempo esgotado: ${message}`)
}

const steps = []
const emptyHistory = await request("/api/orders")
assert.deepEqual(emptyHistory, { status: 200, body: { orders: [] } }, "Inicie o checkout com um SQLite vazio e isolado.")
steps.push("Histórico inicial vazio com HTTP 200.")

const profile = await mkdtemp(join(evidence, "chrome-"))
const chrome = spawn(process.env.CHROME_BIN || "google-chrome", [
  "--headless", "--disable-dev-shm-usage", "--no-first-run",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { stdio: ["ignore", "ignore", "ignore"] })
const closed = new Promise((resolve) => chrome.once("close", resolve))
let spawnError
chrome.on("error", (error) => { spawnError = error })

let socket
let sequence = 0
const pending = new Map()
function send(method, params = {}) {
  const id = ++sequence
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id)
      reject(new Error(`Chrome não respondeu a ${method}.`))
    }, 5000)
    pending.set(id, (message) => {
      clearTimeout(timeout)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    })
    socket.send(JSON.stringify({ id, method, params }))
  })
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true })
  if (exceptionDetails) throw new Error(result.description)
  return result.value
}

async function screenshot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" })
  await writeFile(join(evidence, name), Buffer.from(data, "base64"))
}

try {
  const port = await waitFor(async () => {
    if (spawnError) throw spawnError
    if (chrome.exitCode !== null) throw new Error(`Chrome encerrou com código ${chrome.exitCode}.`)
    try {
      return (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]
    } catch (error) {
      if (error.code !== "ENOENT") throw error
      return null
    }
  }, "inicialização do Chrome")
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })).json()
  const page = pages.find(({ type }) => type === "page")
  assert.ok(page)
  socket = new WebSocket(page.webSocketDebuggerUrl)
  await once(socket, "open")
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data)
    const complete = pending.get(message.id)
    if (complete) {
      pending.delete(message.id)
      complete(message)
    }
  })

  await send("Page.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
  await send("Page.navigate", { url: url.href })
  const catalog = 'section[aria-labelledby="catalog-heading"]'
  const summary = '[aria-labelledby="summary-heading"]'
  const productNames = `[...document.querySelectorAll('${catalog} h3')].map(element => element.textContent)`
  const cartText = `document.querySelector('${summary} form')?.textContent`
  const allProducts = await waitFor(async () => {
    const names = await evaluate(productNames)
    return names.length > 1 && names
  }, "catálogo inicial")
  assert.ok(allProducts.includes("Kit Clássico"))

  await evaluate('document.querySelector("#catalog-search").focus()')
  await send("Input.insertText", { text: "KIT CLÁSSICO" })
  await waitFor(async () => (await evaluate(productNames)).length === 1, "filtragem por nome")
  assert.deepEqual(await evaluate(productNames), ["Kit Clássico"])
  await evaluate('document.querySelector(\'[aria-label="Adicionar uma unidade de Kit Clássico"]\').click()')
  await waitFor(async () => (await evaluate(cartText))?.includes("1 × Kit Clássico"), "inclusão no carrinho")
  await screenshot("01-busca-e-carrinho.png")
  steps.push("A busca em maiúsculas encontrou apenas o Kit Clássico e permitiu adicioná-lo.")

  await evaluate('(() => { const search = document.querySelector("#catalog-search"); search.focus(); search.select() })()')
  await send("Input.insertText", { text: "Produto inexistente" })
  const noResults = `[...document.querySelectorAll('${catalog} [role="status"]')].some(element => element.textContent.trim() === "Nenhum produto encontrado.")`
  await waitFor(() => evaluate(noResults), "estado sem resultados")
  assert.deepEqual(await evaluate(productNames), [])
  assert.match(await evaluate(cartText), /1 × Kit Clássico/)
  await screenshot("02-sem-resultados.png")
  steps.push("O estado sem resultados manteve uma unidade do Kit Clássico no carrinho.")

  const clear = `[...document.querySelectorAll('${catalog} button')].find(button => (button.getAttribute("aria-label") || button.textContent.trim()) === "Limpar busca")`
  await evaluate(clear + ".click()")
  await waitFor(async () => (await evaluate(productNames)).length === allProducts.length, "restauração do catálogo")
  assert.deepEqual(await evaluate(productNames), allProducts)
  assert.equal(await evaluate('document.querySelector("#catalog-search").value'), "")
  assert.match(await evaluate(cartText), /1 × Kit Clássico/)
  await screenshot("03-catalogo-restaurado.png")
  steps.push("Limpar a busca restaurou o catálogo completo e preservou o carrinho.")

  assert.equal(await evaluate('document.querySelector("#coupon").value'), "")
  await evaluate(`document.querySelector('${summary} button[type="submit"]').click()`)
  const orderId = await waitFor(() => evaluate(
    'document.querySelector("#summary-heading")?.textContent === "Pedido confirmado" && [...document.querySelectorAll("p")].find(element => element.textContent === "ID do pedido")?.nextElementSibling?.textContent',
  ), "confirmação de pedido")
  await screenshot("04-pedido-confirmado.png")

  const orderById = await request(`/api/orders/${orderId}`)
  assert.equal(orderById.status, 200)
  assert.equal(orderById.body.id, orderId)
  assert.equal(orderById.body.couponCode, null)
  assert.deepEqual(orderById.body.items.map(({ productId, quantity }) => [productId, quantity]), [["kit-classico", 1]])
  assert.equal(orderById.body.totalCents, 10000)
  const firstHistory = await request("/api/orders")
  assert.deepEqual(firstHistory, { status: 200, body: { orders: [orderById.body] } })
  steps.push(`O pedido ${orderId}, criado no navegador, apareceu no histórico e na consulta por ID.`)

  const additionalOrders = []
  for (let quantity = 2; quantity <= 6; quantity++) {
    const { status, body } = await request("/api/orders", [{ productId: "kit-classico", quantity }])
    assert.equal(status, 201)
    assert.equal(body.items[0].quantity, quantity)
    additionalOrders.push(body)
  }
  const finalHistory = await request("/api/orders")
  assert.deepEqual(finalHistory, { status: 200, body: { orders: additionalOrders.toReversed() } })
  assert.equal(finalHistory.body.orders.some(({ id }) => id === orderId), false)
  assert.deepEqual(await request(`/api/orders/${orderId}`), orderById)
  steps.push("O histórico retornou os cinco pedidos mais novos em ordem inversa à criação. O primeiro manteve a consulta individual.")

  await writeFile(join(evidence, "integracao.json"), JSON.stringify({
    checkout: url.href,
    products: allProducts,
    orderId,
    steps,
    emptyHistory,
    orderById,
    firstHistory,
    createdOrderIds: [orderId, ...additionalOrders.map(({ id }) => id)],
    finalHistory,
  }, null, 2) + "\n")
  console.log(steps.join("\n"))
} finally {
  socket?.close()
  if (chrome.exitCode === null) chrome.kill()
  await closed
  await rm(profile, { recursive: true, force: true })
}
