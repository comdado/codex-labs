import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { cp, mkdtemp, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { createInterface } from "node:readline"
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

  const first = start(directory)
  services.push(first)
  const url = await first.url
  const page = await fetch(url)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<title>Checkout \| Codex Labs<\/title>/)
  const health = await fetch(url + "/api/health")
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: "ok" })
  const items = [{ productId: "kit-completo", quantity: 1 }]
  const previous = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  })
  assert.equal(previous.status, 201)
  const previousOrder = await previous.json()
  assert.equal(previousOrder.couponCode, null)
  assert.equal(previousOrder.totalCents, 12000)
  const created = await fetch(url + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, couponCode: "TREINO30" }),
  })
  assert.equal(created.status, 201)
  const order = await created.json()
  assert.equal(order.totalCents, 10000)
  await first.close()
  await assert.rejects(fetch(url + "/api/health"))

  const restarted = start(directory)
  services.push(restarted)
  const restartedUrl = await restarted.url
  for (const expected of [previousOrder, order]) {
    const loaded = await fetch(restartedUrl + "/api/orders/" + expected.id)
    assert.equal(loaded.status, 200)
    assert.deepEqual(await loaded.json(), expected)
  }
})
