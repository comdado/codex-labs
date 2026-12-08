import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { cp, mkdir, mkdtemp, rm, symlink } from "node:fs/promises"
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

test("publica checkout e API na mesma URL e preserva pedido após reinício", { timeout: 15_000 }, async (context) => {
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

  const legacyOrder = {
    id: "pedido-anterior",
    createdAt: "2025-01-02T03:04:05.000Z",
    items: [
      { productId: "kit-essencial", quantity: 2, name: "Kit Essencial", unitPriceCents: 9999 },
      { productId: "kit-classico", quantity: 3, name: "Kit Clássico", unitPriceCents: 10000 },
    ],
    couponCode: null,
    subtotalCents: 49998,
    discountCents: 0,
    shippingCents: 0,
    totalCents: 49998,
  }
  await mkdir(join(directory, ".data"))
  const databasePath = join(directory, ".data", "checkout.sqlite")
  const database = new DatabaseSync(databasePath)
  database.exec(`
    CREATE TABLE orders (
      id TEXT PRIMARY KEY, created_at TEXT NOT NULL, subtotal_cents INTEGER NOT NULL,
      discount_cents INTEGER NOT NULL, shipping_cents INTEGER NOT NULL, total_cents INTEGER NOT NULL,
      coupon_code TEXT, items_json TEXT NOT NULL
    ) STRICT;
  `)
  database.prepare("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
    legacyOrder.id, legacyOrder.createdAt, legacyOrder.subtotalCents, legacyOrder.discountCents,
    legacyOrder.shippingCents, legacyOrder.totalCents, legacyOrder.couponCode, JSON.stringify(legacyOrder.items),
  )
  const originalRow = database.prepare("SELECT * FROM orders WHERE id = ?").get(legacyOrder.id)
  database.close()

  const first = start(directory)
  services.push(first)
  const url = await first.url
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
  assert.deepEqual(order, {
    id: order.id,
    createdAt: order.createdAt,
    items: [{ productId: "kit-completo", quantity: 1, name: "Kit Completo", unitPriceCents: 12000 }],
    couponCode: "TREINO30",
    subtotalCents: 12000,
    discountCents: 3000,
    shippingCents: 1000,
    totalCents: 10000,
  })
  await first.close()
  await assert.rejects(fetch(url + "/api/health"))

  const restarted = start(directory)
  services.push(restarted)
  const restartedUrl = await restarted.url
  const missing = await fetch(restartedUrl + "/api/orders/pedido-ausente")
  assert.equal(missing.status, 404)
  assert.deepEqual(await missing.json(), { error: { code: "ORDER_NOT_FOUND", message: "Pedido não encontrado." } })

  const legacy = await fetch(restartedUrl + "/api/orders/" + legacyOrder.id)
  assert.equal(legacy.status, 200)
  assert.deepEqual(await legacy.json(), { ...legacyOrder, itemCount: 5 })

  const loaded = await fetch(restartedUrl + "/api/orders/" + order.id)
  assert.equal(loaded.status, 200)
  assert.deepEqual(await loaded.json(), { ...order, itemCount: 1 })
  const reopenedDatabase = new DatabaseSync(databasePath, { readOnly: true })
  try {
    assert.deepEqual(reopenedDatabase.prepare("SELECT * FROM orders WHERE id = ?").get(legacyOrder.id), originalRow)
  } finally {
    reopenedDatabase.close()
  }
})
