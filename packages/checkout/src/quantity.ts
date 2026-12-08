export const MAX_ORDER_QUANTITY = 99
export const INVALID_ORDER_QUANTITY_MESSAGE = "Informe uma quantidade inteira entre 1 e 99."

export function isOrderQuantity(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_ORDER_QUANTITY
}
