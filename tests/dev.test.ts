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
  const windows = process.platform === "win32"
  const child = spawn("pnpm", ["dev"], {
    cwd: directory,
    shell: windows,
    detached: !windows,
    stdio: ["ignore", "pipe", "inherit"],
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
        if (windows) {
          const stop = spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" })
          const [code] = await once(stop, "close")
          assert.equal(code, 0, "Não foi possível encerrar o checkout.")
        } else {
          process.kill(-child.pid, "SIGTERM")
        }
      }
      await closed
      output.close()
    },
  }
}

test("rejeita carrinho vazio no checkout e preserva pedido válido após reinício", { timeout: 15_000 }, async (context) => {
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
  const created = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: [{ productId: "kit-completo", quantity: 1 }], couponCode: "TREINO30" }),
  })
  assert.equal(created.status, 201)
  const order = await created.json()
  assert.equal(order.totalCents, 10000)

  const database = new DatabaseSync(join(directory, ".data", "checkout.sqlite"), { readOnly: true })
  try {
    const orderCount = database.prepare("SELECT count(*) AS count FROM orders")
    assert.equal(orderCount.get()?.count, 1)

    const rejected = await fetch(url + "/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [] }),
    })

    assert.equal(rejected.status, 400)
    assert.equal(orderCount.get()?.count, 1)
    assert.deepEqual(await rejected.json(), {
      error: { code: "ITEMS_REQUIRED", message: "Selecione ao menos um item." },
    })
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
