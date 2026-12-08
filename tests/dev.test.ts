import assert from "node:assert/strict"
import { execFile, spawn } from "node:child_process"
import { once } from "node:events"
import { cp, mkdtemp, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { promisify } from "node:util"

const root = resolve(import.meta.dirname, "..")

function start(directory: string) {
  const isWindows = process.platform === "win32"
  const child = spawn("pnpm", ["dev"], {
    cwd: directory,
    stdio: ["ignore", "pipe", "inherit"],
    detached: !isWindows,
    shell: isWindows,
  })
  const closed = once(child, "close")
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
      closed.then(([code]) => { throw new Error(`Checkout encerrou antes de iniciar (${code}).`) }),
    ]),
    async close() {
      if (child.pid && child.exitCode === null && child.signalCode === null) {
        if (isWindows) await promisify(execFile)("taskkill", ["/pid", String(child.pid), "/t", "/f"])
        else process.kill(-child.pid, "SIGTERM")
      }
      await closed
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

  const first = start(directory)
  services.push(first)
  const url = await first.url
  const page = await fetch(url)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<title>Checkout \| Codex Labs<\/title>/)
  const health = await fetch(url + "/api/health")
  const healthBody = await health.json()
  assert.equal(health.status, 200, `GET /api/health retornou HTTP ${health.status}: ${JSON.stringify(healthBody)}`)
  assert.deepEqual(healthBody, { status: "ok" })
  const created = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: [{ productId: "kit-classico", quantity: 1 }] }),
  })
  assert.equal(created.status, 201)
  const order = await created.json()
  assert.match(order.id, /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/)
  assert.deepEqual(order.items, [{ productId: "kit-classico", quantity: 1, name: "Kit Clássico", unitPriceCents: 10000 }])
  assert.equal(order.couponCode, null)
  assert.equal(order.totalCents, 10000)
  await first.close()
  await assert.rejects(fetch(url + "/api/health"))

  const database = new DatabaseSync(join(directory, ".data", "checkout.sqlite"), { readOnly: true })
  try {
    const row = database.prepare("SELECT id, total_cents, coupon_code FROM orders WHERE id = ?").get(order.id)
    assert.deepEqual({ ...row }, { id: order.id, total_cents: 10000, coupon_code: null })
  } finally {
    database.close()
  }

  const restarted = start(directory)
  services.push(restarted)
  const loaded = await fetch((await restarted.url) + "/api/orders/" + order.id)
  assert.equal(loaded.status, 200)
  assert.deepEqual(await loaded.json(), order)
})
