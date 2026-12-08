import { randomUUID } from "node:crypto"
import { createServer, type IncomingMessage, type ServerResponse } from "node:http"
import { catalog } from "../../../packages/checkout/src/catalog.ts"
import { calculateOrder, OrderError, type OrderInput } from "../../../packages/checkout/src/order.ts"
import { openStore } from "./store.ts"
import { parseOrderInput } from "./validation.ts"

const checkoutAvailable = true

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" })
  response.end(JSON.stringify(body))
}

function sendError(response: ServerResponse, status: number, code: string, message: string) {
  sendJson(response, status, { error: { code, message } })
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size <= 16_384) chunks.push(chunk)
  }
  if (size > 16_384) throw new OrderError("BODY_TOO_LARGE", "O pedido excede o tamanho permitido.")
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"))
  } catch {
    throw new OrderError("JSON_INVALID", "Envie um JSON válido.")
  }
}

type Options = {
  databasePath: string
  log?: (event: Record<string, unknown>) => void
  seedOrder?: { id: string; input: OrderInput }
}

export function createApi({ databasePath, log = () => {}, seedOrder }: Options) {
  const store = openStore(databasePath)
  if (seedOrder && !store.find(seedOrder.id)) {
    const data = calculateOrder(parseOrderInput(seedOrder.input), catalog)
    store.insert({ id: seedOrder.id, createdAt: new Date().toISOString(), ...data })
    log({ event: "order.seeded", orderId: seedOrder.id, totalCents: data.totalCents })
  }

  const server = createServer(async (request, response) => {
    const { method, url = "/" } = request
    const path = url.split("?")[0]
    try {
      if (!checkoutAvailable && (path === "/api/health" || path === "/api/orders")) {
        sendError(response, 503, "CHECKOUT_UNAVAILABLE", "Serviço de pedidos indisponível. Tente novamente.")
        return
      }
      if (method === "GET" && path === "/api/health") {
        sendJson(response, 200, { status: "ok" })
        return
      }
      if (method === "GET" && path === "/api/catalog") {
        sendJson(response, 200, { products: catalog })
        return
      }
      if (method === "POST" && path === "/api/orders") {
        const data = calculateOrder(parseOrderInput(await readJson(request)), catalog)
        const order = { id: randomUUID(), createdAt: new Date().toISOString(), ...data }
        store.insert(order)
        log({ event: "order.created", orderId: order.id, totalCents: order.totalCents })
        sendJson(response, 201, order)
        return
      }
      const orderRoute = /^\/api\/orders\/([a-zA-Z0-9-]+)$/.exec(path)
      if (method === "GET" && orderRoute) {
        const order = store.find(orderRoute[1])
        if (order) {
          const itemCount = order.items.reduce((total, item) => total + item.quantity, 0)
          sendJson(response, 200, { ...order, itemCount })
        } else {
          sendError(response, 404, "ORDER_NOT_FOUND", "Pedido não encontrado.")
        }
        return
      }
      sendError(response, 404, "ROUTE_NOT_FOUND", "Rota não encontrada.")
    } catch (error) {
      if (error instanceof OrderError) {
        sendError(response, 400, error.code, error.message)
      } else {
        log({ event: "request.failed", method, path, message: error instanceof Error ? error.message : String(error) })
        sendError(response, 500, "INTERNAL_ERROR", "Não foi possível concluir o pedido.")
      }
    }
  })

  server.once("close", () => store.close())
  return server
}
