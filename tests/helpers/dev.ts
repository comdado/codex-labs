import { spawn } from "node:child_process"
import { once } from "node:events"
import { cp, mkdtemp, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import type { TestContext } from "node:test"

const root = resolve(import.meta.dirname, "../..")

function startDev(directory: string) {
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

export async function prepareDev(context: TestContext) {
  const directory = await mkdtemp(join(tmpdir(), "codex-labs-dev-"))
  const services: ReturnType<typeof startDev>[] = []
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

  return {
    database: join(directory, ".data/checkout.sqlite"),
    async start() {
      const service = startDev(directory)
      services.push(service)
      return { url: await service.url, close: service.close }
    },
  }
}
