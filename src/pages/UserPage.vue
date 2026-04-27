<template>
  <section>
    <div class="meta shop-toolbar">
      <div>
        <h2>Shop</h2>
        <p>Browse products and reserve items in your cart.</p>
      </div>
      <div class="toolbar-actions">
        <input v-model="filters.search" placeholder="Search products" />
        <label class="checkbox-inline">
          <input v-model="filters.inStock" type="checkbox" /> In stock only
        </label>
        <button class="secondary" :disabled="loadingProducts" @click="loadProducts">
          {{ loadingProducts ? 'Loading...' : 'Refresh products' }}
        </button>
      </div>
    </div>

    <div class="shop-layout">
      <div>
        <div class="product-grid" v-if="products.length > 0">
          <article v-for="product in products" :key="product.id" class="panel product-card">
            <h3>{{ product.name || 'Unnamed product' }}</h3>
            <p class="muted">SKU: {{ product.skuNumber || 'n/a' }}</p>
            <p>{{ product.description || 'No description provided.' }}</p>
            <p class="stock">Stock: {{ product.stock }}</p>
            <p class="price">{{ product.price }}</p>

            <div class="add-row">
              <input
                v-model.number="quantities[product.id]"
                type="number"
                min="1"
                class="qty-input"
              />
              <button :disabled="addingProductId === product.id" @click="addToCart(product.id)">
                {{ addingProductId === product.id ? 'Adding...' : 'Add to cart' }}
              </button>
            </div>
          </article>
        </div>

        <div v-else class="panel empty-products">
          <h3>No products found</h3>
          <p class="muted">Try changing search text or stock filter, then refresh.</p>
        </div>

        <div class="pagination-row">
          <button class="secondary" :disabled="loadingProducts || pagination.page <= 1" @click="goToPreviousPage">
            Previous page
          </button>
          <span class="status-pill">
            Page {{ pagination.page }} / {{ totalPages }} ({{ pagination.total }} items)
          </span>
          <button class="secondary" :disabled="loadingProducts || !hasNextPage" @click="goToNextPage">
            {{ loadingProducts ? 'Loading...' : 'Next page' }}
          </button>
        </div>
      </div>

      <aside class="panel cart-panel">
        <h3>Cart</h3>
        <p class="muted">Top-right checkout panel</p>

        <div v-if="cartLoading">Loading cart...</div>
        <div v-else-if="cartItems.length === 0">Your cart is empty.</div>

        <ul v-else class="cart-list">
          <li v-for="item in cartItems" :key="item.id" class="cart-item">
            <div>
              <strong>{{ item.productName }}</strong>
              <p class="muted">Qty: {{ item.quantity }}</p>
            </div>
            <button class="danger" @click="removeCartItem(item.id)">Remove</button>
          </li>
        </ul>

        <label>Checkout notes</label>
        <textarea v-model="checkoutNotes" rows="2" />
        <button :disabled="cartItems.length === 0 || checkoutLoading" @click="checkout">
          {{ checkoutLoading ? 'Processing...' : 'Proceed to checkout' }}
        </button>

        <p class="feedback" v-if="feedback">{{ feedback }}</p>

        <div v-if="latestOrder" class="order-summary">
          <h4>Last processed order</h4>
          <p class="muted">Order ID: {{ latestOrder.id }}</p>
          <p class="muted">Status: {{ latestOrder.status }}</p>
          <p class="muted">Total: {{ latestOrder.totalAmount }}</p>
          <p class="muted" v-if="latestOrder.notes">Notes: {{ latestOrder.notes }}</p>
          <ul class="cart-list" v-if="latestOrder.items.length > 0">
            <li v-for="item in latestOrder.items" :key="item.id" class="cart-item">
              <div>
                <strong>{{ item.productName }}</strong>
                <p class="muted">Qty: {{ item.quantity }} x {{ item.unitPrice }}</p>
              </div>
              <span>{{ item.subtotal }}</span>
            </li>
          </ul>
        </div>

        <div class="sse-box">
          <p>
            SSE:
            <span
              class="status-pill"
              :class="sseStatus === 'connected' ? 'status-connected' : 'status-disconnected'"
            >
              {{ sseStatus }}
            </span>
          </p>
          <pre>{{ recentEvents }}</pre>
        </div>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { api } from '../api/client'
import { useSse } from '../composables/useSse'
import { useSession } from '../composables/useSession'

type ProductItem = {
  id: string
  name: string
  skuNumber: string
  description: string
  stock: number
  price: string
}

type CartItem = {
  id: string
  quantity: number
  productName: string
}

type OrderItem = {
  id: string
  productName: string
  quantity: number
  unitPrice: string
  subtotal: string
}

type ProcessedOrder = {
  id: string
  status: string
  totalAmount: string
  notes: string
  items: OrderItem[]
}

type ApiEnvelope = {
  data?: unknown
  error?: unknown
}

const session = useSession()
const { events: sseEvents, status: sseStatus, connect } = useSse()

const products = ref<ProductItem[]>([])
const cartItems = ref<CartItem[]>([])
const quantities = reactive<Record<string, number>>({})
const filters = reactive({
  page: 1,
  limit: 24,
  search: '',
  inStock: true,
})

const pagination = reactive({
  page: 1,
  limit: 24,
  total: 0,
})

const loadingProducts = ref(false)
const cartLoading = ref(false)
const checkoutLoading = ref(false)
const addingProductId = ref('')
const feedback = ref('')
const checkoutNotes = ref('Please deliver before noon.')
const latestOrder = ref<ProcessedOrder | null>(null)

const recentEvents = computed(() => JSON.stringify(sseEvents.value.slice(0, 6), null, 2))
const totalPages = computed(() => {
  if (pagination.total <= 0) {
    return 1
  }
  return Math.max(1, Math.ceil(pagination.total / pagination.limit))
})
const hasNextPage = computed(() => pagination.page < totalPages.value)

const asRecord = (value: unknown): Record<string, unknown> => {
  if (value && typeof value === 'object') {
    return value as Record<string, unknown>
  }
  return {}
}

const asString = (value: unknown) => (typeof value === 'string' ? value : '')
const asNumber = (value: unknown) => (typeof value === 'number' ? value : 0)
const asOptionalNumber = (value: unknown) => {
  if (typeof value === 'number') {
    return value
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

const unwrapData = (payload: unknown) => {
  const root = asRecord(payload)
  const data = asRecord(root.data)
  return Object.keys(data).length > 0 ? data : root
}

const errorMessage = (error: unknown) => {
  const root = asRecord(error)
  const nested = asRecord(root.error)
  const data = asRecord(root.data)
  return asString(root.message) || asString(nested.message) || asString(data.message) || 'Request failed.'
}

const errorStatus = (error: unknown) => {
  const root = asRecord(error)
  const nested = asRecord(root.error)
  const response = asRecord(root.response)
  return (
    asOptionalNumber(root.status) ||
    asOptionalNumber(nested.status) ||
    asOptionalNumber(response.status)
  )
}

const normalizeProducts = (payload: unknown): ProductItem[] => {
  const unwrapped = unwrapData(payload)
  const list = Array.isArray(unwrapped.items)
    ? unwrapped.items
    : Array.isArray(payload)
      ? payload
      : []

  return list
    .map((entry) => {
      const item = asRecord(entry)
      const id = asString(item.id)
      if (!id) {
        return null
      }
      return {
        id,
        name: asString(item.name),
        skuNumber: asString(item.skuNumber),
        description: asString(item.description),
        stock: asNumber(item.stock),
        price: asString(item.price),
      }
    })
    .filter((item): item is ProductItem => Boolean(item))
}

const normalizeProductsMeta = (payload: unknown) => {
  const unwrapped = unwrapData(payload)
  return {
    total: asNumber(unwrapped.total),
    page: asNumber(unwrapped.page) || filters.page,
    limit: asNumber(unwrapped.limit) || filters.limit,
  }
}

const normalizeCartItems = (payload: unknown): CartItem[] => {
  const unwrapped = unwrapData(payload)
  const cart = asRecord(unwrapped.cart)
  const source = Object.keys(cart).length > 0 ? cart : unwrapped
  const list = Array.isArray(source.items) ? source.items : []

  return list
    .map((entry) => {
      const item = asRecord(entry)
      const id = asString(item.id)
      if (!id) {
        return null
      }
      const product = asRecord(item.product)
      return {
        id,
        quantity: asNumber(item.quantity),
        productName: asString(product.name) || asString(item.productName) || 'Unknown product',
      }
    })
    .filter((item): item is CartItem => Boolean(item))
}

const normalizeOrder = (payload: unknown): ProcessedOrder | null => {
  const source = unwrapData(payload)
  const id = asString(source.id)
  if (!id) {
    return null
  }

  const itemsRaw = Array.isArray(source.items) ? source.items : []
  const items = itemsRaw
    .map((entry) => {
      const item = asRecord(entry)
      const itemId = asString(item.id)
      if (!itemId) {
        return null
      }
      return {
        id: itemId,
        productName: asString(item.productName) || 'Unknown product',
        quantity: asNumber(item.quantity),
        unitPrice: asString(item.unitPrice),
        subtotal: asString(item.subtotal),
      }
    })
    .filter((item): item is OrderItem => Boolean(item))

  return {
    id,
    status: asString(source.status),
    totalAmount: asString(source.totalAmount),
    notes: asString(source.notes),
    items,
  }
}

async function loadProducts() {
  loadingProducts.value = true
  try {
    const response = (await api.products.list({
      page: filters.page,
      limit: filters.limit,
      search: filters.search || undefined,
      inStock: filters.inStock || undefined,
    })) as ApiEnvelope

    if (response.error) {
      feedback.value = errorMessage(response.error)
      return
    }

    products.value = normalizeProducts(response.data)
    const meta = normalizeProductsMeta(response.data)
    pagination.total = meta.total
    pagination.page = meta.page
    pagination.limit = meta.limit

    for (const product of products.value) {
      if (!quantities[product.id]) {
        quantities[product.id] = 1
      }
    }
  } finally {
    loadingProducts.value = false
  }
}

async function goToNextPage() {
  if (!hasNextPage.value || loadingProducts.value) {
    return
  }
  filters.page += 1
  await loadProducts()
}

async function goToPreviousPage() {
  if (filters.page <= 1 || loadingProducts.value) {
    return
  }
  filters.page -= 1
  await loadProducts()
}

async function loadCart() {
  cartLoading.value = true
  try {
    const response = (await api.cart.getCurrent()) as ApiEnvelope
    if (response.error) {
      feedback.value = errorMessage(response.error)
      return
    }
    cartItems.value = normalizeCartItems(response.data)
  } finally {
    cartLoading.value = false
  }
}

async function addToCart(productId: string) {
  const qty = Math.max(1, Math.floor(quantities[productId] || 1))
  addingProductId.value = productId
  try {
    const response = (await api.cart.addItem({
      productId,
      quantity: qty,
    })) as ApiEnvelope

    if (response.error) {
      feedback.value = errorMessage(response.error)
      return
    }

    const responseData = asRecord(response.data)
    const queue = asRecord(responseData.queue)
    const position = asNumber(queue.position)
    feedback.value = position > 0
      ? `Added to queue. Current queue position: ${position}.`
      : 'Add-to-cart request sent. Awaiting reservation result.'

    await loadCart()
  } finally {
    addingProductId.value = ''
  }
}

async function removeCartItem(itemId: string) {
  const response = (await api.cart.removeItem(itemId)) as ApiEnvelope
  if (response.error) {
    feedback.value = errorMessage(response.error)
    return
  }
  feedback.value = 'Item removed from cart.'
  await loadCart()
}

async function checkout() {
  checkoutLoading.value = true
  try {
    const response = (await api.orders.create({
      notes: checkoutNotes.value || undefined,
    })) as ApiEnvelope

    if (response.error) {
      const status = errorStatus(response.error)
      if (status === 422) {
        feedback.value = 'No reserved cart items available for checkout yet. Wait for reservation completion and try again.'
        return
      }
      feedback.value = errorMessage(response.error)
      return
    }

    latestOrder.value = normalizeOrder(response.data)
    feedback.value = latestOrder.value
      ? `Order ${latestOrder.value.id} created successfully.`
      : 'Checkout created successfully.'
    await Promise.all([loadCart(), loadProducts()])
  } finally {
    checkoutLoading.value = false
  }
}

let refreshTimer: number | undefined
const scheduleRefresh = () => {
  if (refreshTimer) {
    window.clearTimeout(refreshTimer)
  }
  refreshTimer = window.setTimeout(() => {
    void loadCart()
    void loadProducts()
  }, 400)
}

watch(
  () => sseEvents.value[0]?.receivedAt,
  () => {
    const firstEvent = sseEvents.value[0]
    if (!firstEvent) {
      return
    }

    if (
      firstEvent.event === 'cart.item.reserved' ||
      firstEvent.event === 'cart.item.expired' ||
      firstEvent.event === 'cart.add.failed' ||
      firstEvent.event === 'queue.position' ||
      firstEvent.event === 'product.stock.updated'
    ) {
      scheduleRefresh()
    }
  },
)

onMounted(async () => {
  await session.ensureSessionInitialized()
  await Promise.all([loadProducts(), loadCart()])

  const user = session.user.value
  if (user?.id) {
    connect(api.sse.streamUrl(user.id))
  }
})
</script>
