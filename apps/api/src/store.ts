import { DatabaseSync } from "node:sqlite"
import { type Order } from "../../../packages/checkout/src/order.ts"

type OrderRow = Omit<Order, "items"> & { itemsJson: string }

function deserializeOrder({ itemsJson, ...order }: OrderRow): Order {
  return { ...order, items: JSON.parse(itemsJson) }
}

export function openStore(databasePath: string) {
  const database = new DatabaseSync(databasePath, { timeout: 5000 })
  database.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      subtotal_cents INTEGER NOT NULL,
      discount_cents INTEGER NOT NULL,
      shipping_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      coupon_code TEXT,
      items_json TEXT NOT NULL
    ) STRICT;
  `)

  const insert = database.prepare(`
    INSERT INTO orders (
      id, created_at, subtotal_cents, discount_cents, shipping_cents, total_cents, coupon_code, items_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const selectOrders = `
    SELECT id, created_at as createdAt, subtotal_cents as subtotalCents, discount_cents as discountCents,
      shipping_cents as shippingCents, total_cents as totalCents, coupon_code as couponCode, items_json as itemsJson
    FROM orders
  `
  const selectById = database.prepare(`${selectOrders} WHERE id = ?`)
  const selectRecent = database.prepare(`
    ${selectOrders}
    ORDER BY created_at DESC, rowid DESC
    LIMIT 5
  `)

  return {
    insert(order: Order) {
      insert.run(
        order.id,
        order.createdAt,
        order.subtotalCents,
        order.discountCents,
        order.shippingCents,
        order.totalCents,
        order.couponCode,
        JSON.stringify(order.items),
      )
    },
    find(id: string): Order | undefined {
      const row = selectById.get(id) as OrderRow | undefined
      return row && deserializeOrder(row)
    },
    listRecent(): Order[] {
      return (selectRecent.all() as OrderRow[]).map(deserializeOrder)
    },
    close: () => database.close(),
  }
}
