<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const auth = useAuthStore()
const toast = useToast()

const username = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

async function onSubmit() {
  errorMessage.value = ''
  if (!username.value || !password.value) {
    errorMessage.value = 'Username and password are required'
    return
  }

  loading.value = true
  try {
    await auth.login(username.value, password.value)
    toast.success(`Welcome back, ${auth.user?.firstName}!`)
    await navigateTo('/')
  } catch (error) {
    errorMessage.value = extractApiError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="space-y-4" @submit.prevent="onSubmit">
    <UiBaseInput v-model="username" label="Username" autocomplete="username" required placeholder="Username" />
    <UiBaseInput
      v-model="password"
      label="Password"
      type="password"
      autocomplete="current-password"
      required
      placeholder="Password"
    />

    <p v-if="errorMessage" class="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
      {{ errorMessage }}
    </p>

    <UiBaseButton type="submit" block :loading="loading">Login</UiBaseButton>

    <p class="text-center">
      <NuxtLink to="/reset-password" class="text-xs text-brand-blue hover:underline">Forgot Password?</NuxtLink>
    </p>
  </form>
</template>
