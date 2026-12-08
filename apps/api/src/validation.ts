import { OrderError, type OrderInput } from "../../../packages/checkout/src/order.ts"
import { INVALID_ORDER_QUANTITY_MESSAGE, isOrderQuantity } from "../../../packages/checkout/src/quantity.ts"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function parseOrderInput(value: unknown): OrderInput {
  if (!isRecord(value) || !Array.isArray(value.items) || value.items.length === 0) {
    throw new OrderError("ITEMS_REQUIRED", "Selecione ao menos um item.")
  }
  if (value.items.length > 100) {
    throw new OrderError("ITEMS_LIMIT", "Informe até 100 itens por pedido.")
  }
  const items = value.items.map((item: unknown) => {
    if (!isRecord(item) || typeof item.productId !== "string" || item.productId.trim() === "") {
      throw new OrderError("PRODUCT_REQUIRED", "Informe o identificador do produto.")
    }
    const { productId, quantity } = item
    if (!isOrderQuantity(quantity)) {
      throw new OrderError("QUANTITY_INVALID", INVALID_ORDER_QUANTITY_MESSAGE)
    }
    return { productId, quantity }
  })
  const { couponCode } = value
  if (couponCode !== undefined && (typeof couponCode !== "string" || couponCode.length > 64)) {
    throw new OrderError("COUPON_FORMAT_INVALID", "Informe um cupom de até 64 caracteres.")
  }

  return { items, couponCode }
}
