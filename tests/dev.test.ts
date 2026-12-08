import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { cp, mkdtemp, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"

const root = resolve(import.meta.dirname, "..")

function start(directory: string) {
  const child = spawn(process.execPath, ["scripts/dev.mjs"], {
    cwd: directory,
    stdio: ["ignore", "pipe", "inherit"],
  })
  const exited = once(child, "exit")
  const output = createInterface({ input: child.stdout })
  const ready = new Promise<string>((resolve) => {
    output.on("line", (line) => {
      const match = /^Checkout: (http:\/\/127\.0\.0\.1:\d+)$/.exec(line)
      if (match) resolve(match[1])
    })
  })
  return {
    url: Promise.race([
      ready,
      exited.then(([code]) => { throw new Error(`Checkout encerrou antes de iniciar (${code}).`) }),
    ]),
    async close() {
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM")
      await exited
      output.close()
    },
  }
}

async function placeOrder(url: string, quantity: number) {
  const response = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: [{ productId: "kit-completo", quantity }], couponCode: "TREINO30" }),
  })
  return { status: response.status, body: await response.json() }
}

test("valida quantidades pela URL do checkout e preserva pedido após reinício", { timeout: 15_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "codex-labs-dev-"))
  const services: ReturnType<typeof start>[] = []
  context.after(async () => {
    await Promise.all(services.map((service) => service.close()))
    await rm(directory, { recursive: true, force: true })
  })
  await Promise.all(["apps", "packages", "scripts/dev.mjs", "package.json", "pnpm-workspace.yaml"].map((path) =>
    cp(join(root, path), join(directory, path), {
      recursive: true,
      filter: (entry) => !["node_modules", "dist"].includes(basename(entry)),
    }),
  ))
  await symlink(join(root, "node_modules"), join(directory, "node_modules"), "junction")

  const first = start(directory)
  services.push(first)
  const url = await first.url
  const page = await fetch(url)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<title>Checkout \| Codex Labs<\/title>/)
  const health = await fetch(url + "/api/health")
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: "ok" })

  const database = new DatabaseSync(join(directory, ".data", "checkout.sqlite"), { readOnly: true })
  let order
  try {
    const count = database.prepare("SELECT count(*) AS count FROM orders")
    const invalidQuantities = [0, 0.5]
    const results = []
    for (const quantity of invalidQuantities) {
      const before = count.get()?.count
      const { status, body } = await placeOrder(url, quantity)
      const after = count.get()?.count
      results.push({ quantity, status, before, after, body })
    }
    assert.deepEqual(results.map(({ body, ...observed }) => observed), invalidQuantities.map((quantity) => ({
      quantity, status: 400, before: 0, after: 0,
    })))
    for (const { body } of results) {
      assert.deepEqual(body, {
        error: { code: "QUANTITY_INVALID", message: "Informe uma quantidade inteira entre 1 e 99." },
      })
    }

    const created = await placeOrder(url, 2)
    assert.equal(created.status, 201)
    order = created.body
    assert.equal(order.items[0].quantity, 2)
    assert.equal(order.totalCents, 21000)
    assert.equal(count.get()?.count, 1)
    const stored = database.prepare("SELECT id, json_extract(items_json, '$[0].quantity') AS quantity FROM orders").get()
    assert.equal(stored?.id, order.id)
    assert.equal(stored?.quantity, 2)
  } finally {
    database.close()
  }
  await first.close()
  await assert.rejects(fetch(url + "/api/health"))

  const restarted = start(directory)
  services.push(restarted)
  const loaded = await fetch((await restarted.url) + "/api/orders/" + order.id)
  assert.equal(loaded.status, 200)
  assert.deepEqual(await loaded.json(), order)
})
