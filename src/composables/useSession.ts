import { computed, reactive } from 'vue'
import { api, authStorage } from '../api/client'

type UserRole = 'user' | 'admin'

export type SessionUser = {
  id: string
  role: UserRole
  email?: string
  firstName?: string
  lastName?: string
}

type LoginResult = {
  ok: boolean
  error?: string
  user?: SessionUser
}

type RegisterInput = {
  email: string
  password: string
  firstName?: string
  lastName?: string
}

type ApiEnvelope = {
  data?: unknown
  error?: unknown
}

const sessionState = reactive({
  initialized: false,
  user: null as SessionUser | null,
  lastError: '',
})

const asRecord = (value: unknown): Record<string, unknown> => {
  if (value && typeof value === 'object') {
    return value as Record<string, unknown>
  }
  return {}
}

const asString = (value: unknown) => (typeof value === 'string' ? value : '')

const unwrapData = (input: unknown): Record<string, unknown> => {
  const root = asRecord(input)
  const nested = asRecord(root.data)
  return Object.keys(nested).length > 0 ? nested : root
}

const extractErrorMessage = (error: unknown): string => {
  const base = asRecord(error)
  const nested = asRecord(base.error)
  return (
    asString(base.message) ||
    asString(base.detail) ||
    asString(nested.message) ||
    asString(nested.detail) ||
    'Request failed. Please verify credentials and try again.'
  )
}

const extractUser = (input: unknown): SessionUser | null => {
  const obj = unwrapData(input)
  const candidate = asRecord(obj.user)
  const source = Object.keys(candidate).length > 0 ? candidate : obj

  const id = asString(source.id) || asString(source.userId) || asString(source.sub)
  const role = asString(source.role)
  if (!id || (role !== 'user' && role !== 'admin')) {
    return null
  }

  return {
    id,
    role,
    email: asString(source.email) || undefined,
    firstName: asString(source.firstName) || undefined,
    lastName: asString(source.lastName) || undefined,
  }
}

const extractAccessToken = (payload: unknown): string => {
  const obj = unwrapData(payload)
  return asString(obj.accessToken) || asString(obj.token)
}

async function loadCurrentUser() {
  const response = (await api.auth.me()) as ApiEnvelope
  if (response.error) {
    throw new Error(extractErrorMessage(response.error))
  }
  const user = extractUser(response.data)
  if (!user) {
    throw new Error('Authenticated user payload is missing id or role.')
  }
  sessionState.user = user
  sessionState.lastError = ''
  return user
}

async function ensureSessionInitialized() {
  if (sessionState.initialized) {
    return sessionState.user
  }

  sessionState.initialized = true
  const token = authStorage.getToken()
  if (!token) {
    sessionState.user = null
    return null
  }

  try {
    return await loadCurrentUser()
  } catch (error) {
    authStorage.clearToken()
    sessionState.user = null
    sessionState.lastError = String(error)
    return null
  }
}

async function login(email: string, password: string): Promise<LoginResult> {
  const response = (await api.auth.login({ email, password })) as ApiEnvelope
  return consumeAuthResponse(response, 'Login response did not include an access token.')
}

async function register(input: RegisterInput): Promise<LoginResult> {
  const response = (await api.auth.register(input)) as ApiEnvelope
  return consumeAuthResponse(response, 'Register response did not include an access token.')
}

async function consumeAuthResponse(response: ApiEnvelope, missingTokenError: string): Promise<LoginResult> {
  if (response.error) {
    return {
      ok: false,
      error: extractErrorMessage(response.error),
    }
  }

  const token = extractAccessToken(response.data)
  if (!token) {
    return {
      ok: false,
      error: missingTokenError,
    }
  }

  authStorage.setToken(token)

  try {
    const directUser = extractUser(response.data)
    const user = directUser ?? (await loadCurrentUser())
    sessionState.initialized = true
    sessionState.user = user
    return {
      ok: true,
      user,
    }
  } catch (error) {
    authStorage.clearToken()
    sessionState.user = null
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unable to load user profile after login.',
    }
  }
}

function logout() {
  authStorage.clearToken()
  sessionState.user = null
  sessionState.lastError = ''
}

export function useSession() {
  return {
    user: computed(() => sessionState.user),
    isLoggedIn: computed(() => Boolean(sessionState.user)),
    initialized: computed(() => sessionState.initialized),
    lastError: computed(() => sessionState.lastError),
    login,
    register,
    logout,
    ensureSessionInitialized,
    loadCurrentUser,
  }
}
