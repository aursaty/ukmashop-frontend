<template>
  <section class="login-wrap">
    <article class="panel login-card">
      <h2>{{ mode === 'login' ? 'Sign in to Ukmashop' : 'Create your account' }}</h2>
      <p class="muted">
        {{ mode === 'login' ? 'Enter your credentials to continue.' : 'Register to start shopping.' }}
      </p>

      <div class="inline" style="margin-bottom: 0.6rem">
        <button class="secondary" :disabled="loading || mode === 'login'" @click="setMode('login')">
          Sign in
        </button>
        <button class="secondary" :disabled="loading || mode === 'register'" @click="setMode('register')">
          Sign up
        </button>
      </div>

      <template v-if="mode === 'register'">
        <label>First name</label>
        <input v-model="firstName" type="text" autocomplete="given-name" />

        <label>Last name</label>
        <input v-model="lastName" type="text" autocomplete="family-name" />
      </template>

      <label>Email</label>
      <input v-model="email" type="email" autocomplete="email" />

      <label>Password</label>
      <input v-model="password" type="password" autocomplete="current-password" />

      <p v-if="errorMessage" class="error-banner">{{ errorMessage }}</p>

      <button :disabled="loading" @click="submit">
        {{
          loading
            ? mode === 'login'
              ? 'Signing in...'
              : 'Creating account...'
            : mode === 'login'
              ? 'Sign in'
              : 'Sign up'
        }}
      </button>
    </article>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSession } from '../composables/useSession'

const router = useRouter()
const session = useSession()

const mode = ref<'login' | 'register'>('login')
const email = ref('john.doe@example.com')
const password = ref('StrongPass123!')
const firstName = ref('John')
const lastName = ref('Doe')
const errorMessage = ref('')
const loading = ref(false)

function setMode(next: 'login' | 'register') {
  mode.value = next
  errorMessage.value = ''
}

async function submit() {
  errorMessage.value = ''
  loading.value = true
  try {
    const result = mode.value === 'login'
      ? await session.login(email.value.trim(), password.value)
      : await session.register({
          email: email.value.trim(),
          password: password.value,
          firstName: firstName.value.trim() || undefined,
          lastName: lastName.value.trim() || undefined,
        })

    if (!result.ok || !result.user) {
      errorMessage.value = result.error || (mode.value === 'login' ? 'Unable to sign in.' : 'Unable to sign up.')
      return
    }

    if (mode.value === 'register') {
      await router.replace('/user')
      return
    }

    await router.replace(result.user.role === 'admin' ? '/admin' : '/user')
  } finally {
    loading.value = false
  }
}
</script>
