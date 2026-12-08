import { spawn } from "node:child_process"
import { once } from "node:events"
import { cp, mkdtemp, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import type { TestContext } from "node:test"

const root = resolve(import.meta.dirname, "../..")

export async function startCheckout(context: TestContext): Promise<{ base: string; databasePath: string }> {
  const directory = await mkdtemp(join(tmpdir(), "checkout-e2e-"))
  let closeDev = async () => {}
  context.after(async () => {
    try { await closeDev() } finally { await rm(directory, { recursive: true, force: true }) }
  })
  await Promise.all(["apps", "packages", "scripts/dev.mjs", "package.json", "pnpm-workspace.yaml"].map((path) =>
    cp(join(root, path), join(directory, path), {
      recursive: true, filter: (entry) => !["node_modules", "dist"].includes(basename(entry)),
    }),
  ))
  await symlink(join(root, "node_modules"), join(directory, "node_modules"), "junction")

  const dev = spawn("pnpm", ["dev"], { cwd: directory, detached: true, stdio: ["ignore", "pipe", "inherit"] })
  const exited = once(dev, "exit")
  const output = createInterface({ input: dev.stdout })
  closeDev = async () => {
    if (dev.exitCode === null && dev.signalCode === null && dev.pid) process.kill(-dev.pid, "SIGTERM")
    await exited
    output.close()
  }
  const ready = new Promise<string>((resolve) => output.on("line", (line) => {
    const match = /^Checkout: (http:\/\/127\.0\.0\.1:\d+)$/.exec(line)
    if (match) resolve(match[1])
  }))
  const base = await Promise.race([
    ready,
    exited.then(([code]) => { throw new Error(`pnpm dev encerrou antes de iniciar (${code}).`) }),
  ])
  return { base, databasePath: join(directory, ".data/checkout.sqlite") }
}
