import createClient from 'openapi-fetch'
import type { components, paths } from './types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:80'
const TOKEN_KEY = 'ukmashop_access_token'

const client = createClient<paths>({
  baseUrl: API_BASE_URL,
})

client.use({
  async onRequest({ request }) {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`)
    }
    return request
  },
})

export const authStorage = {
  tokenKey: TOKEN_KEY,
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clearToken: () => localStorage.removeItem(TOKEN_KEY),
}

export type QueryPagination = {
  page?: number
  limit?: number
}

type CreateUserDto = components['schemas']['CreateUserDto']
type UpdateUserDto = components['schemas']['UpdateUserDto']
type RegisterDto = components['schemas']['RegisterDto']
type LoginDto = components['schemas']['LoginDto']
type CreateProductDto = components['schemas']['CreateProductDto']
type UpdateProductDto = components['schemas']['UpdateProductDto']
type AddToCartDto = components['schemas']['AddToCartDto']
type CreateOrderDto = components['schemas']['CreateOrderDto']
type UpdateOrderDto = components['schemas']['UpdateOrderDto']

export const api = {
  baseUrl: API_BASE_URL,
  auth: {
    register: (body: RegisterDto) =>
      client.POST('/api/v1/auth/register', {
        body,
      }),
    login: (body: LoginDto) =>
      client.POST('/api/v1/auth/login', {
        body,
      }),
    me: () => client.GET('/api/v1/auth/user'),
  },
  users: {
    list: (query?: QueryPagination & { role?: 'user' | 'admin'; search?: string }) =>
      client.GET('/api/v1/users', {
        params: { query },
      }),
    create: (body: CreateUserDto) =>
      client.POST('/api/v1/users', {
        body,
      }),
    getById: (id: string) =>
      client.GET('/api/v1/users/{id}', {
        params: { path: { id } },
      }),
    update: (id: string, body: UpdateUserDto) =>
      client.PATCH('/api/v1/users/{id}', {
        params: { path: { id } },
        body,
      }),
    remove: (id: string) =>
      client.DELETE('/api/v1/users/{id}', {
        params: { path: { id } },
      }),
  },
  products: {
    list: (query?: QueryPagination & { search?: string; inStock?: boolean }) =>
      client.GET('/api/v1/products', {
        params: { query },
      }),
    create: (body: CreateProductDto) =>
      client.POST('/api/v1/products', {
        body,
      }),
    getById: (id: string) =>
      client.GET('/api/v1/products/{id}', {
        params: { path: { id } },
      }),
    update: (id: string, body: UpdateProductDto) =>
      client.PATCH('/api/v1/products/{id}', {
        params: { path: { id } },
        body,
      }),
    remove: (id: string) =>
      client.DELETE('/api/v1/products/{id}', {
        params: { path: { id } },
      }),
  },
  cart: {
    addItem: (body: AddToCartDto) =>
      client.POST('/api/v1/cart/items', {
        body,
      }),
    getCurrent: () => client.GET('/api/v1/cart'),
    removeItem: (itemId: string) =>
      client.DELETE('/api/v1/cart/items/{itemId}', {
        params: { path: { itemId } },
      }),
  },
  orders: {
    create: (body: CreateOrderDto) =>
      client.POST('/api/v1/orders', {
        body,
      }),
    list: (query?: QueryPagination & { status?: 'pending' | 'paid' | 'cancelled' | 'completed'; userId?: string }) =>
      client.GET('/api/v1/orders', {
        params: { query },
      }),
    getById: (id: string) =>
      client.GET('/api/v1/orders/{id}', {
        params: { path: { id } },
      }),
    update: (id: string, body: UpdateOrderDto) =>
      client.PATCH('/api/v1/orders/{id}', {
        params: { path: { id } },
        body,
      }),
    remove: (id: string) =>
      client.DELETE('/api/v1/orders/{id}', {
        params: { path: { id } },
      }),
  },
  sse: {
    streamUrl: (userId: string) => `${API_BASE_URL}/api/v1/sse/events/${encodeURIComponent(userId)}`,
  },
}
