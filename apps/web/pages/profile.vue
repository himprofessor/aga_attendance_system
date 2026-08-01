<script setup lang="ts">
import type { ApiEnvelope, UserProfile } from '~/types/api'

const api = useApi()
const toast = useToast()

const profile = ref<UserProfile | null>(null)
const loading = ref(true)

const form = reactive({ firstName: '', lastName: '', email: '', dob: '' })
const saving = ref(false)

const pw = reactive({ current: '', next: '' })
const changingPw = ref(false)

onMounted(async () => {
  try {
    const { data } = await api.get<ApiEnvelope<UserProfile>>('/users/me')
    profile.value = data.data
    form.firstName = data.data.firstName
    form.lastName = data.data.lastName
    form.email = data.data.email
    form.dob = data.data.dob ? data.data.dob.slice(0, 10) : ''
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    loading.value = false
  }
})

async function saveProfile() {
  saving.value = true
  try {
    const { data } = await api.patch<ApiEnvelope<UserProfile>>('/users/me', {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      ...(form.dob ? { dob: form.dob } : {}),
    })
    profile.value = data.data
    toast.success('Profile saved')
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    saving.value = false
  }
}

async function changePassword() {
  if (!pw.current || !pw.next) {
    toast.error('Both current and new password are required')
    return
  }
  changingPw.value = true
  try {
    await api.patch('/users/me/password', { currentPassword: pw.current, newPassword: pw.next })
    pw.current = ''
    pw.next = ''
    toast.success('Password changed')
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    changingPw.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <h1 class="text-xl font-bold">My Profile</h1>

    <UiBaseCard title="Profile Settings">
      <UiLoadingSkeleton v-if="loading" :lines="5" height="h-8" />

      <div v-else-if="profile" class="space-y-4">
        <div class="flex items-center gap-4">
          <span
            class="flex h-16 w-16 items-center justify-center rounded-full bg-brand-blue text-2xl font-bold text-white"
            aria-hidden="true"
          >
            {{ profile.firstName.charAt(0) }}{{ profile.lastName.charAt(0) }}
          </span>
          <div>
            <p class="font-semibold">{{ profile.firstName }} {{ profile.lastName }}</p>
            <p class="text-sm text-gray-500 dark:text-gray-400">{{ profile.role }}</p>
          </div>
        </div>

        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt class="font-medium text-gray-500 dark:text-gray-400">User ID</dt>
          <dd class="font-mono text-xs leading-5">{{ profile.id }}</dd>
          <dt class="font-medium text-gray-500 dark:text-gray-400">Username</dt>
          <dd>{{ profile.username }}</dd>
        </dl>

        <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="saveProfile">
          <UiBaseInput v-model="form.firstName" label="First Name" required />
          <UiBaseInput v-model="form.lastName" label="Last Name" required />
          <UiBaseInput v-model="form.email" label="Email" type="email" required />
          <UiBaseInput v-model="form.dob" label="DOB" type="date" />
          <div class="sm:col-span-2 flex justify-end">
            <UiBaseButton type="submit" :loading="saving">Save Profile</UiBaseButton>
          </div>
        </form>
      </div>
    </UiBaseCard>

    <UiBaseCard title="Change Password">
      <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="changePassword">
        <UiBaseInput
          v-model="pw.current"
          label="Current Password"
          type="password"
          autocomplete="current-password"
          required
        />
        <UiBaseInput
          v-model="pw.next"
          label="New Password"
          type="password"
          autocomplete="new-password"
          required
          placeholder="Min 8 chars, 1 digit, 1 special"
        />
        <div class="sm:col-span-2 flex justify-end">
          <UiBaseButton type="submit" variant="secondary" :loading="changingPw">Change Password</UiBaseButton>
        </div>
      </form>
    </UiBaseCard>
  </div>
</template>
