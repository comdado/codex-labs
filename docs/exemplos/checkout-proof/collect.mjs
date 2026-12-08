import { spawnSync } from "node:child_process"
import { closeSync, existsSync, mkdirSync, openSync, realpathSync, writeFileSync } from "node:fs"
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path"
import { isDeepStrictEqual } from "node:util"

function evidenceDirectory(destination) {
  const target = resolve(destination)
  const existed = existsSync(target)
  const directory = existed ? realpathSync(target) : join(realpathSync(dirname(target)), basename(target))
  const workspace = realpathSync(process.cwd())
  let repository = workspace
  while (repository !== dirname(repository) && !existsSync(join(repository, ".git"))) {
    repository = dirname(repository)
  }
  const root = existsSync(join(repository, ".git")) ? repository : workspace
  const location = relative(root, directory)
  if (!location || (location !== ".." && !location.startsWith(".." + sep) && !isAbsolute(location))) {
    throw new Error("Escolha um diretório de evidências fora do clone e da cópia do exercício.")
  }
  if (!existed) mkdirSync(directory)
  return directory
}

async function request(apiUrl, method, path, payload) {
  try {
    const response = await fetch(apiUrl + path, {
      method,
      headers: payload ? { "Content-Type": "application/json" } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(3000),
      redirect: "error",
    })
    const text = await response.text()
    let body
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
    return { status: response.status, body }
  } catch (error) {
    const cause = error.cause?.message
    throw new Error(`${method} ${path}: ${error.message}${cause ? ` (${cause})` : ""}`)
  }
}

function referenceOrder(name, productId, couponCode, expected) {
  return {
    name,
    request: { items: [{ productId, quantity: 1 }], ...(couponCode ? { couponCode } : {}) },
    expected,
    post: null,
    get: null,
  }
}

async function collect([apiUrl, destination, ...extra]) {
  const port = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})$/.exec(apiUrl)?.[1]
  if (!port || Number(port) > 65535 || !destination || extra.length) {
    throw new Error("Use collect.mjs http://127.0.0.1:<porta da API> <diretório de evidências>.")
  }

  const directory = evidenceDirectory(destination)
  const reportPath = join(directory, "checkout-proof.json")
  const testsPath = join(directory, "testes.log")
  if (existsSync(reportPath) || existsSync(testsPath)) {
    throw new Error(`Já há evidências em ${directory}. Use outro diretório.`)
  }

  const report = {
    apiUrl,
    ok: false,
    error: null,
    tests: { exitCode: null, file: "testes.log" },
    health: null,
    orders: [
      referenceOrder("classico-sem-cupom", "kit-classico", undefined, {
        subtotalCents: 10000, discountCents: 0, shippingCents: 0, totalCents: 10000,
      }),
      referenceOrder("completo-com-cupom", "kit-completo", "TREINO30", {
        subtotalCents: 12000, discountCents: 3000, shippingCents: 1000, totalCents: 10000,
      }),
    ],
  }
  const save = (flag = "w") => writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", { flag })
  save("wx")

  try {
    const log = openSync(testsPath, "wx")
    try {
      const result = spawnSync("pnpm", ["test"], { stdio: ["ignore", log, log] })
      report.tests.exitCode = result.status
      if (result.error) throw new Error(`Falha ao executar pnpm test: ${result.error.message}`)
      if (result.signal) throw new Error(`pnpm test foi interrompido por ${result.signal}.`)
      if (result.status !== 0) throw new Error(`pnpm test retornou ${result.status}. Consulte testes.log.`)
    } finally {
      closeSync(log)
    }
    save()

    report.health = await request(apiUrl, "GET", "/api/health")
    save()
    if (report.health.status !== 200 || report.health.body?.status !== "ok") {
      const observed = report.health.body?.status ?? "ausente"
      throw new Error(`GET /api/health: esperava HTTP 200 com status ok; recebi HTTP ${report.health.status} e status ${observed}.`)
    }

    for (const order of report.orders) {
      order.post = await request(apiUrl, "POST", "/api/orders", order.request)
      save()
      const { status, body } = order.post
      if (status !== 201) throw new Error(`${order.name}: esperava POST HTTP 201; recebi ${status}.`)
      if (typeof body?.id !== "string" || !body.id) throw new Error(`${order.name}: POST não retornou ID.`)
      if (Object.hasOwn(body, "itemCount")) throw new Error(`${order.name}: POST retornou itemCount.`)
      for (const [field, expected] of Object.entries(order.expected)) {
        if (body[field] !== expected) {
          throw new Error(`${order.name}: ${field} esperado ${expected}; recebido ${body[field]}.`)
        }
      }
      const [item] = order.request.items
      if (body.couponCode !== (order.request.couponCode ?? null) || body.items?.length !== 1 ||
          body.items[0]?.productId !== item.productId || body.items[0]?.quantity !== item.quantity) {
        throw new Error(`${order.name}: os itens ou o cupom do POST divergem da entrada.`)
      }

      order.get = await request(apiUrl, "GET", `/api/orders/${encodeURIComponent(body.id)}`)
      save()
      if (order.get.status !== 200) throw new Error(`${order.name}: esperava GET HTTP 200; recebi ${order.get.status}.`)
      const itemCount = order.request.items.reduce((total, item) => total + item.quantity, 0)
      if (!isDeepStrictEqual(order.get.body, { ...body, itemCount })) {
        throw new Error(`${order.name}: o GET diverge do pedido criado acrescido de itemCount=${itemCount}.`)
      }
    }
    report.ok = true
  } catch (error) {
    report.error = error.message
    throw error
  } finally {
    save()
  }
  console.log(`Evidências gravadas em ${directory}.`)
}

await collect(process.argv.slice(2)).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
