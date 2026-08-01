<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const api = useApi()
const toast = useToast()

/** Two-step flow: request a token by email, then confirm with token + new password. */
const step = ref<'request' | 'confirm'>('request')

const email = ref('')
const token = ref('')
const newPassword = ref('')
const loading = ref(false)
const errorMessage = ref('')

async function onRequest() {
  errorMessage.value = ''
  if (!email.value) {
    errorMessage.value = 'Email is required'
    return
  }

  loading.value = true
  try {
    await api.post('/auth/password-reset/request', { email: email.value })
    toast.info('If that email is registered, a reset link has been sent.')
    step.value = 'confirm'
  } catch (error) {
    errorMessage.value = extractApiError(error)
  } finally {
    loading.value = false
  }
}

async function onConfirm() {
  errorMessage.value = ''
  if (!token.value || !newPassword.value) {
    errorMessage.value = 'Reset token and new password are required'
    return
  }

  loading.value = true
  try {
    await api.post('/auth/password-reset/confirm', { token: token.value, newPassword: newPassword.value })
    toast.success('Password has been reset. Please log in.')
    await navigateTo('/login')
  } catch (error) {
    errorMessage.value = extractApiError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form v-if="step === 'request'" class="space-y-4" @submit.prevent="onRequest">
    <UiBaseInput v-model="email" label="Email" type="email" autocomplete="email" required placeholder="Put your Email" />

    <p v-if="errorMessage" class="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
      {{ errorMessage }}
    </p>

    <UiBaseButton type="submit" block :loading="loading">Reset Password</UiBaseButton>

    <p class="text-center text-xs text-gray-500 dark:text-gray-400">
      We will send a link to reset your password to your email address.
    </p>
    <p class="text-center">
      <NuxtLink to="/login" class="text-xs text-brand-blue hover:underline">Back to login</NuxtLink>
    </p>
  </form>

  <form v-else class="space-y-4" @submit.prevent="onConfirm">
    <UiBaseInput v-model="token" label="Reset token" required placeholder="Token from your email" />
    <UiBaseInput
      v-model="newPassword"
      label="New password"
      type="password"
      autocomplete="new-password"
      required
      placeholder="Min 8 chars, 1 digit, 1 special"
    />

    <p v-if="errorMessage" class="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
      {{ errorMessage }}
    </p>

    <UiBaseButton type="submit" block :loading="loading">Set New Password</UiBaseButton>

    <p class="text-center">
      <button type="button" class="text-xs text-brand-blue hover:underline" @click="step = 'request'">
        Request a new token
      </button>
    </p>
  </form>
</template>
