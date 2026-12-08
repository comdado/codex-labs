import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, BookOpen, Check, ClipboardList, Minus, NotebookPen, Package, Plus, ShoppingBag } from "lucide-react"
import type { Order } from "../../../packages/checkout/src/order.ts"
import type { Product } from "../../../packages/checkout/src/catalog.ts"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
const formatPrice = (cents: number) => money.format(cents / 100)

const productIcons = {
  "kit-essencial": BookOpen,
  "kit-classico": NotebookPen,
  "kit-plus": ClipboardList,
  "kit-completo": Package,
}

type RequestProblem = { code?: string; message: string }

export function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "failed">("loading")
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  const [catalogSearch, setCatalogSearch] = useState("")
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [coupon, setCoupon] = useState("")
  const [problem, setProblem] = useState<RequestProblem | null>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const firstAddButton = useRef<HTMLButtonElement>(null)
  const catalogSearchInput = useRef<HTMLInputElement>(null)
  const confirmationHeading = useRef<HTMLHeadingElement>(null)
  const couponInput = useRef<HTMLInputElement>(null)
  const searchTerm = catalogSearch.trim().toLocaleLowerCase("pt-BR")
  const visibleProducts = searchTerm
    ? products.filter(({ name }) => name.toLocaleLowerCase("pt-BR").includes(searchTerm))
    : products
  const items = products.flatMap((product) => {
    const quantity = quantities[product.id] || 0
    return quantity > 0 ? [{ ...product, quantity }] : []
  })
  const units = items.reduce((count, item) => count + item.quantity, 0)
  const subtotal = items.reduce((total, item) => total + item.quantity * item.unitPriceCents, 0)
  const couponInvalid = problem?.code === "COUPON_INVALID" || problem?.code === "COUPON_FORMAT_INVALID"

  useEffect(() => {
    const controller = new AbortController()
    async function loadCatalog() {
      try {
        const response = await fetch("/api/catalog", { signal: controller.signal })
        if (!response.ok) throw new Error("Falha ao consultar o catálogo.")
        const result: { products: Product[] } = await response.json()
        if (!controller.signal.aborted) {
          setProducts(result.products)
          setCatalogStatus("ready")
        }
      } catch {
        if (!controller.signal.aborted) setCatalogStatus("failed")
      }
    }
    void loadCatalog()
    return () => controller.abort()
  }, [catalogAttempt])

  useEffect(() => {
    if (order) confirmationHeading.current?.focus()
  }, [order])

  useEffect(() => {
    if (couponInvalid && !submitting) couponInput.current?.focus()
  }, [couponInvalid, submitting])

  function startNewOrder() {
    setOrder(null)
    const focusTarget = firstAddButton.current ?? catalogSearchInput.current
    focusTarget?.focus()
  }

  function changeQuantity(id: string, value: number) {
    setQuantities((current) => ({ ...current, [id]: Math.min(99, Math.max(0, value)) }))
    setProblem(null)
    setOrder(null)
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting || items.length === 0) return
    setSubmitting(true)
    setProblem(null)

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ id, quantity }) => ({ productId: id, quantity })),
          couponCode: coupon.trim() || undefined,
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        setProblem(result.error ?? { message: "Não foi possível concluir o pedido." })
        return
      }
      setOrder(result)
      setQuantities({})
      setCoupon("")
    } catch {
      setProblem({ message: "Não foi possível acessar o serviço de pedidos. Tente novamente." })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="site-width flex min-h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <ShoppingBag size={18} aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight sm:text-lg">Codex Labs</span>
          </div>
          <span className="text-xs text-muted-foreground sm:text-sm">Ambiente de treinamento</span>
        </div>
      </header>

      <main className="site-width py-8 sm:py-11">
        <div className="mb-8">
          <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">Checkout</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Selecione os produtos e simule um pedido.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-labelledby="catalog-heading">
            <h2 id="catalog-heading" className="mb-3 text-xl font-semibold tracking-tight">Catálogo</h2>
            {catalogStatus === "loading" && <p role="status">Carregando catálogo…</p>}
            {catalogStatus === "failed" && (
              <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
                <p role="alert" className="text-sm text-destructive">Não foi possível carregar o catálogo.</p>
                <Button variant="outline" onClick={() => {
                  setCatalogStatus("loading")
                  setCatalogAttempt((attempt) => attempt + 1)
                }}>Tentar novamente</Button>
              </Card>
            )}
            {catalogStatus === "ready" && (
              <>
                <div className="mb-3 space-y-2">
                  <Label htmlFor="catalog-search">Buscar por nome</Label>
                  <div className="flex gap-2">
                    <Input id="catalog-search" type="search" ref={catalogSearchInput}
                      value={catalogSearch} onChange={(event) => setCatalogSearch(event.target.value)} />
                    {catalogSearch && (
                      <Button variant="outline" onClick={() => {
                        setCatalogSearch("")
                        catalogSearchInput.current?.focus()
                      }}>Limpar busca</Button>
                    )}
                  </div>
                </div>
                <div role="status">
                  {visibleProducts.length === 0 && (
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Nenhum produto encontrado.</p>
                    </Card>
                  )}
                </div>
              </>
            )}
            {catalogStatus === "ready" && visibleProducts.length > 0 && (
              <div className="grid gap-3">
                {visibleProducts.map((product, index) => {
                  const quantity = quantities[product.id] || 0
                  const ProductIcon = productIcons[product.id as keyof typeof productIcons] ?? Package
                  return (
                    <Card key={product.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5 sm:p-4" aria-label={product.name}>
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary sm:size-12">
                        <ProductIcon size={21} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                      <div className="min-w-40 flex-1">
                        <h3 className="font-semibold">{product.name}</h3>
                        <p className="text-sm text-muted-foreground">{product.description}</p>
                      </div>
                      <div className="ml-auto flex items-center gap-3 sm:gap-5">
                        <span className="whitespace-nowrap text-sm font-semibold tabular-nums sm:text-base">
                          {formatPrice(product.unitPriceCents)}
                        </span>
                        <div className="flex items-center gap-2" role="group" aria-label={`Quantidade de ${product.name}`}>
                          <Button variant="outline" size="icon" disabled={!quantity || submitting}
                            aria-label={`Remover uma unidade de ${product.name}`} onClick={() => changeQuantity(product.id, quantity - 1)}>
                            <Minus size={15} aria-hidden="true" />
                          </Button>
                          <output aria-label={`Unidades de ${product.name}`} className="min-w-5 text-center text-sm tabular-nums">
                            {quantity}
                          </output>
                          <Button ref={index === 0 ? firstAddButton : undefined} variant="outline" size="icon" disabled={quantity >= 99 || submitting}
                            aria-label={`Adicionar uma unidade de ${product.name}`} onClick={() => changeQuantity(product.id, quantity + 1)}>
                            <Plus size={15} aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </section>

          <Card aria-labelledby="summary-heading" className="p-5 sm:p-6">
            <h2 id="summary-heading" ref={confirmationHeading} tabIndex={order ? -1 : undefined} className="text-xl font-semibold tracking-tight">
              {order ? "Pedido confirmado" : "Resumo do pedido"}
            </h2>
            {order ? (
              <>
                <p role="status" className="mt-3 flex items-center gap-2 text-sm text-primary">
                  <Check size={16} aria-hidden="true" /> Pedido registrado com sucesso.
                </p>
                <OrderAmounts order={order} />
                <div className="mt-4 rounded-md bg-muted p-3">
                  <p className="text-xs font-medium text-muted-foreground">ID do pedido</p>
                  <p className="mt-1 break-all font-mono text-xs">{order.id}</p>
                </div>
                <Button variant="outline" className="mt-4 w-full" onClick={startNewOrder}>Novo pedido</Button>
              </>
            ) : (
              <form onSubmit={submitOrder} className="mt-3">
                {items.length > 0 ? (
                  <ul className="space-y-2.5 text-sm">
                    {items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span>{item.quantity} × {item.name}</span>
                        <span className="shrink-0 tabular-nums">{formatPrice(item.unitPriceCents * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-muted-foreground">Seu carrinho está vazio.</p>}

                <div className="my-4 border-y border-border py-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span>Subtotal {units > 0 && <span className="text-muted-foreground">({units} {units === 1 ? "unidade" : "unidades"})</span>}</span>
                    <span className="font-semibold tabular-nums">{formatPrice(subtotal)}</span>
                  </div>
                  <p id="shipping-note" className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Frete de R$ 10,00. Grátis a partir de R$ 100,00 após descontos.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="coupon">Cupom de desconto</Label>
                  <Input id="coupon" ref={couponInput} value={coupon} placeholder="Digite o código" maxLength={64} autoComplete="off"
                    disabled={submitting} aria-invalid={couponInvalid || undefined}
                    aria-describedby={couponInvalid ? "order-problem" : undefined} onChange={(event) => {
                      setCoupon(event.target.value)
                      setProblem(null)
                    }}
                  />
                </div>
                {problem && (
                  <p id="order-problem" role="alert" className="mt-3 rounded-md bg-destructive/8 px-3 py-2 text-sm font-medium text-destructive">
                    {problem.message}
                  </p>
                )}
                <Button type="submit" disabled={items.length === 0 || submitting} className="mt-4 w-full" aria-describedby="shipping-note">
                  {submitting ? "Registrando pedido…" : "Finalizar pedido"}
                  <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </form>
            )}
          </Card>
        </div>
      </main>
    </>
  )
}

function OrderAmounts({ order }: { order: Order }) {
  return (
    <dl className="mt-4 space-y-2.5 text-sm tabular-nums">
      <div className="flex justify-between gap-3"><dt>Subtotal</dt><dd>{formatPrice(order.subtotalCents)}</dd></div>
      <div className="flex justify-between gap-3">
        <dt>Desconto {order.couponCode && <span className="text-muted-foreground">({order.couponCode})</span>}</dt>
        <dd>{order.discountCents ? `−${formatPrice(order.discountCents)}` : formatPrice(0)}</dd>
      </div>
      <div className="flex justify-between gap-3"><dt>Frete</dt><dd>{formatPrice(order.shippingCents)}</dd></div>
      <div className="flex justify-between gap-3 border-t border-border pt-3 text-base font-semibold">
        <dt>Total</dt><dd>{formatPrice(order.totalCents)}</dd>
      </div>
    </dl>
  )
}
