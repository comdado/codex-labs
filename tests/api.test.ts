import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import { startApi } from "./helpers/api.ts"

test("consulta pedido anterior inserido diretamente no SQLite", async (context) => {
  const api = await startApi(context)
  const order = {
    id: "pedido-anterior",
    createdAt: "2026-12-01T12:00:00.000Z",
    subtotalCents: 50003,
    discountCents: 0,
    shippingCents: 0,
    totalCents: 50003,
    couponCode: null,
    items: [
      { productId: "kit-classico", name: "Kit Clássico", quantity: 2, unitPriceCents: 10000 },
      { productId: "kit-plus", name: "Kit Plus", quantity: 3, unitPriceCents: 10001 },
    ],
  }
  const database = new DatabaseSync(api.database)
  try {
    database.prepare(`
      INSERT INTO orders (
        id, created_at, subtotal_cents, discount_cents, shipping_cents, total_cents, coupon_code, items_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      order.id,
      order.createdAt,
      order.subtotalCents,
      order.discountCents,
      order.shippingCents,
      order.totalCents,
      order.couponCode,
      JSON.stringify(order.items),
    )
  } finally {
    database.close()
  }

  assert.deepEqual(await api.get(`/api/orders/${order.id}`), {
    status: 200,
    body: { ...order, itemCount: 5 },
  })
})

test("consulta pedido novo com quatro unidades em uma única linha", async (context) => {
  const api = await startApi(context)
  const { status, body } = await api.order({ items: [{ productId: "kit-classico", quantity: 4 }] })

  assert.equal(status, 201)
  assert.equal(Object.hasOwn(body, "itemCount"), false)
  assert.deepEqual(await api.get(`/api/orders/${body.id}`), {
    status: 200,
    body: { ...body, itemCount: 4 },
  })
})

test("registra pedidos concorrentes, recupera por ID e mantém os valores no SQLite", async (context) => {
  const api = await startApi(context)
  const payload = { items: [{ productId: "kit-completo", quantity: 1 }], couponCode: "TREINO30" }
  const itemCount = payload.items.reduce((total, item) => total + item.quantity, 0)
  const orders = await Promise.all([api.order(payload), api.order(payload)])
  const catalog = await api.get("/api/catalog")

  assert.equal(catalog.status, 200)
  assert.deepEqual(catalog.body.products.map((product: { unitPriceCents: number }) => product.unitPriceCents), [
    9999, 10000, 10001, 12000,
  ])
  assert.notEqual(orders[0].body.id, orders[1].body.id)

  const database = new DatabaseSync(api.database, { readOnly: true })
  try {
    const select = database.prepare("SELECT total_cents, items_json FROM orders WHERE id = ?")
    for (const { status, body } of orders) {
      assert.equal(status, 201)
      assert.equal(body.subtotalCents, 12000)
      assert.equal(body.discountCents, 3000)
      assert.equal(body.shippingCents, 1000)
      assert.equal(body.totalCents, 10000)
      assert.equal(Object.hasOwn(body, "itemCount"), false)
      assert.equal(select.get(body.id)?.total_cents, body.totalCents)
      assert.deepEqual(JSON.parse(String(select.get(body.id)?.items_json)), body.items)
      assert.ok(api.events.some((event) => event.event === "order.created" && event.orderId === body.id))
    }
  } finally {
    database.close()
  }

  for (const { body } of orders) {
    assert.deepEqual(await api.get(`/api/orders/${body.id}`), {
      status: 200,
      body: { ...body, itemCount },
    })
  }
})

test("retorna o erro de pedido inexistente para um ID aceito", async (context) => {
  const api = await startApi(context)

  assert.deepEqual(await api.get("/api/orders/pedido-inexistente"), {
    status: 404,
    body: { error: { code: "ORDER_NOT_FOUND", message: "Pedido não encontrado." } },
  })
})

test("cria um pedido de Kit Clássico com o corpo previsto no contrato", async (context) => {
  const api = await startApi(context)
  const { status, body } = await api.order({ items: [{ productId: "kit-classico", quantity: 1 }] })

  assert.equal(status, 201)
  assert.equal(Object.hasOwn(body, "itemCount"), false)
  const { id, createdAt } = body
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
  assert.equal(typeof createdAt, "string")
  const date = new Date(createdAt)
  assert.ok(Number.isFinite(date.getTime()), "createdAt deve representar uma data válida")
  assert.equal(createdAt, date.toISOString())
  assert.deepEqual(body, {
    id,
    createdAt,
    subtotalCents: 10000,
    discountCents: 0,
    shippingCents: 0,
    totalCents: 10000,
    couponCode: null,
    items: [{ productId: "kit-classico", name: "Kit Clássico", quantity: 1, unitPriceCents: 10000 }],
  })
})

test("rejeita cupom inválido e carrinho vazio sem persistir pedidos", async (context) => {
  const api = await startApi(context)
  const invalidCoupon = await api.order({ items: [{ productId: "kit-classico", quantity: 1 }], couponCode: "OUTRO" })
  const emptyCart = await api.order({ items: [] })

  assert.equal(invalidCoupon.status, 400)
  assert.deepEqual(invalidCoupon.body, { error: { code: "COUPON_INVALID", message: "Cupom inválido." } })
  assert.equal(emptyCart.status, 400)
  assert.deepEqual(emptyCart.body, { error: { code: "ITEMS_REQUIRED", message: "Selecione ao menos um item." } })

  const database = new DatabaseSync(api.database, { readOnly: true })
  try {
    assert.equal(database.prepare("SELECT count(*) AS count FROM orders").get()?.count, 0)
  } finally {
    database.close()
  }
})
