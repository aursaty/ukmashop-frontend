<template>
  <div class="app-shell">
    <header class="topbar">
      <div>
        <h1>Ukmashop Frontend Client</h1>
        <p v-if="session.user.value">
          Signed in as {{ session.user.value.email || session.user.value.id }} ({{ session.user.value.role }})
        </p>
        <p v-else>Sign in to continue.</p>
      </div>
      <nav>
        <RouterLink v-if="!session.user.value" to="/login">Login</RouterLink>
        <RouterLink v-if="session.user.value?.role === 'user'" to="/user">Shop</RouterLink>
        <RouterLink v-if="session.user.value?.role === 'admin'" to="/admin">Admin</RouterLink>
        <button v-if="session.user.value" class="danger" @click="signOut">Logout</button>
      </nav>
    </header>

    <main>
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useSession } from './composables/useSession'

const router = useRouter()
const session = useSession()

onMounted(() => {
  void session.ensureSessionInitialized()
})

function signOut() {
  session.logout()
  void router.replace('/login')
}
</script>
