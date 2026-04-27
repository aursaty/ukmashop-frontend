<template>
  <section>
    <div class="meta">
      <h2>Admin Console</h2>
      <p>All admin-related endpoints are available here (users, products, and order moderation).</p>
    </div>

    <div class="page-grid">
      <article class="panel">
        <h3>Users: List / Create / Get / Update / Delete</h3>
        <div class="inline">
          <div>
            <label>Page</label>
            <input v-model.number="userQuery.page" type="number" min="1" />
          </div>
          <div>
            <label>Limit</label>
            <input v-model.number="userQuery.limit" type="number" min="1" />
          </div>
        </div>
        <label>Role filter</label>
        <select v-model="userQuery.role">
          <option value="">(none)</option>
          <option value="user">user</option>
          <option value="admin">admin</option>
        </select>
        <label>Search</label>
        <input v-model="userQuery.search" />
        <button @click="listUsers">GET /users</button>

        <label>User ID</label>
        <input v-model="userId" placeholder="uuid" />
        <button class="secondary" @click="getUser">GET /users/{id}</button>

        <label>Create/Update email</label>
        <input v-model="userForm.email" />
        <label>Create/Update password</label>
        <input v-model="userForm.password" type="password" />
        <label>First name</label>
        <input v-model="userForm.firstName" />
        <label>Last name</label>
        <input v-model="userForm.lastName" />
        <label>Role</label>
        <select v-model="userForm.role">
          <option value="user">user</option>
          <option value="admin">admin</option>
        </select>
        <button @click="createUser">POST /users</button>
        <button class="secondary" @click="updateUser">PATCH /users/{id}</button>
        <button class="secondary" @click="deleteUser">DELETE /users/{id}</button>
      </article>

      <article class="panel">
        <h3>Products: List / Create / Get / Update / Delete</h3>
        <div class="inline">
          <div>
            <label>Page</label>
            <input v-model.number="productQuery.page" type="number" min="1" />
          </div>
          <div>
            <label>Limit</label>
            <input v-model.number="productQuery.limit" type="number" min="1" />
          </div>
        </div>
        <label>Search</label>
        <input v-model="productQuery.search" />
        <label>
          <input v-model="productQuery.inStock" type="checkbox" /> In stock only
        </label>
        <button @click="listProducts">GET /products</button>

        <label>Product ID</label>
        <input v-model="productId" placeholder="uuid" />
        <button class="secondary" @click="getProduct">GET /products/{id}</button>

        <label>Name</label>
        <input v-model="productForm.name" />
        <label>SKU number</label>
        <input v-model="productForm.skuNumber" />
        <label>Description</label>
        <textarea v-model="productForm.description" rows="2" />
        <div class="inline">
          <div>
            <label>Stock</label>
            <input v-model.number="productForm.stock" type="number" min="0" />
          </div>
          <div>
            <label>Price</label>
            <input v-model="productForm.price" />
          </div>
        </div>
        <button @click="createProduct">POST /products</button>
        <button class="secondary" @click="updateProduct">PATCH /products/{id}</button>
        <button class="secondary" @click="deleteProduct">DELETE /products/{id}</button>
      </article>

      <article class="panel">
        <h3>Orders (Admin): List / Get / Update / Delete</h3>
        <div class="inline">
          <div>
            <label>Page</label>
            <input v-model.number="orderQuery.page" type="number" min="1" />
          </div>
          <div>
            <label>Limit</label>
            <input v-model.number="orderQuery.limit" type="number" min="1" />
          </div>
        </div>
        <label>Status filter</label>
        <select v-model="orderQuery.status">
          <option value="">(none)</option>
          <option value="pending">pending</option>
          <option value="paid">paid</option>
          <option value="cancelled">cancelled</option>
          <option value="completed">completed</option>
        </select>
        <label>User ID filter (admin only)</label>
        <input v-model="orderQuery.userId" placeholder="uuid" />
        <button @click="listOrders">GET /orders</button>

        <label>Order ID</label>
        <input v-model="orderId" placeholder="uuid" />
        <button class="secondary" @click="getOrder">GET /orders/{id}</button>

        <label>Update status</label>
        <select v-model="orderUpdate.status">
          <option value="">(keep unchanged)</option>
          <option value="pending">pending</option>
          <option value="paid">paid</option>
          <option value="cancelled">cancelled</option>
          <option value="completed">completed</option>
        </select>
        <label>Update notes</label>
        <textarea v-model="orderUpdate.notes" rows="2" />
        <button @click="updateOrder">PATCH /orders/{id}</button>
        <button class="secondary" @click="deleteOrder">DELETE /orders/{id}</button>
      </article>

      <article class="panel" style="grid-column: 1 / -1">
        <h3>Last API result</h3>
        <pre>{{ apiResult }}</pre>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { api } from '../api/client'

type UserRole = 'user' | 'admin'
type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'completed'

const apiResult = ref('No API calls yet.')

const userQuery = reactive({
  page: 1,
  limit: 20,
  role: '',
  search: '',
})

const userId = ref('')
const userForm = reactive({
  email: 'jane.doe@example.com',
  password: 'StrongPass123!',
  firstName: 'Jane',
  lastName: 'Doe',
  role: 'admin' as UserRole,
})

const productQuery = reactive({
  page: 1,
  limit: 20,
  search: '',
  inStock: false,
})

const productId = ref('')
const productForm = reactive({
  name: 'Air Jordan 1 Retro High OG',
  skuNumber: 'AJ1-RH-555088-101',
  description: 'Iconic high-top sneaker, refreshed colorway.',
  stock: 100,
  price: '209.99',
})

const orderQuery = reactive({
  page: 1,
  limit: 20,
  status: '',
  userId: '',
})

const orderId = ref('')
const orderUpdate = reactive({
  status: '' as '' | OrderStatus,
  notes: 'Updated by admin console',
})

const formatJson = (value: unknown) => JSON.stringify(value, null, 2)

const writeResult = (label: string, payload: unknown) => {
  apiResult.value = `${label}\n${formatJson(payload)}`
}

async function execute(label: string, request: Promise<unknown>) {
  try {
    const result = await request
    writeResult(label, result)
  } catch (error) {
    writeResult(`${label} (error)`, String(error))
  }
}

async function listUsers() {
  await execute('GET /api/v1/users',
    api.users.list({
      page: userQuery.page,
      limit: userQuery.limit,
      role: (userQuery.role || undefined) as 'user' | 'admin' | undefined,
      search: userQuery.search || undefined,
    }),
  )
}

async function createUser() {
  await execute('POST /api/v1/users',
    api.users.create({
      email: userForm.email,
      password: userForm.password,
      firstName: userForm.firstName,
      lastName: userForm.lastName,
      role: userForm.role,
    }),
  )
}

async function getUser() {
  await execute('GET /api/v1/users/{id}', api.users.getById(userId.value))
}

async function updateUser() {
  await execute('PATCH /api/v1/users/{id}',
    api.users.update(userId.value, {
      email: userForm.email,
      password: userForm.password,
      firstName: (userForm.firstName || null) as unknown as Record<string, never> | null,
      lastName: (userForm.lastName || null) as unknown as Record<string, never> | null,
      role: userForm.role,
    }),
  )
}

async function deleteUser() {
  await execute('DELETE /api/v1/users/{id}', api.users.remove(userId.value))
}

async function listProducts() {
  await execute('GET /api/v1/products',
    api.products.list({
      page: productQuery.page,
      limit: productQuery.limit,
      search: productQuery.search || undefined,
      inStock: productQuery.inStock || undefined,
    }),
  )
}

async function createProduct() {
  await execute('POST /api/v1/products',
    api.products.create({
      name: productForm.name,
      skuNumber: productForm.skuNumber,
      description: productForm.description,
      stock: productForm.stock,
      price: productForm.price,
    }),
  )
}

async function getProduct() {
  await execute('GET /api/v1/products/{id}', api.products.getById(productId.value))
}

async function updateProduct() {
  await execute('PATCH /api/v1/products/{id}',
    api.products.update(productId.value, {
      name: productForm.name,
      skuNumber: productForm.skuNumber,
      description: (productForm.description || null) as unknown as Record<string, never> | null,
      stock: productForm.stock,
      price: productForm.price,
    }),
  )
}

async function deleteProduct() {
  await execute('DELETE /api/v1/products/{id}', api.products.remove(productId.value))
}

async function listOrders() {
  await execute('GET /api/v1/orders',
    api.orders.list({
      page: orderQuery.page,
      limit: orderQuery.limit,
      status: (orderQuery.status || undefined) as OrderStatus | undefined,
      userId: orderQuery.userId || undefined,
    }),
  )
}

async function getOrder() {
  await execute('GET /api/v1/orders/{id}', api.orders.getById(orderId.value))
}

async function updateOrder() {
  await execute('PATCH /api/v1/orders/{id}',
    api.orders.update(orderId.value, {
      status: orderUpdate.status || undefined,
      notes: (orderUpdate.notes || undefined) as unknown as Record<string, never> | undefined,
    }),
  )
}

async function deleteOrder() {
  await execute('DELETE /api/v1/orders/{id}', api.orders.remove(orderId.value))
}
</script>
