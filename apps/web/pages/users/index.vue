<script setup lang="ts">
import type { UserProfile } from '~/types/api'

definePageMeta({ middleware: 'role', roles: ['ADMIN'] })

const api = useApi()
const toast = useToast()

const { items, page, totalPages, total, search, loading, setPage, refresh } = usePagedList<UserProfile>('/users')

const deactivating = ref<UserProfile | null>(null)
const deactivateLoading = ref(false)

async function confirmDeactivate() {
  if (!deactivating.value) return
  deactivateLoading.value = true
  try {
    await api.delete(`/users/${deactivating.value.id}`)
    toast.success(`${deactivating.value.username} has been deactivated`)
    deactivating.value = null
    await refresh()
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    deactivateLoading.value = false
  }
}

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString() : '—'
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl font-bold">User Management</h1>
      <div class="flex items-center gap-2">
        <UiBaseInput v-model="search" placeholder="Search users..." />
        <UiBaseButton @click="navigateTo('/users/new')">Add New</UiBaseButton>
      </div>
    </div>

    <UiBaseCard>
      <UiLoadingSkeleton v-if="loading" :lines="6" height="h-8" />

      <UiEmptyState v-else-if="items.length === 0" title="No users found" description="Try a different search term." />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th class="px-3 py-2">Username</th>
              <th class="px-3 py-2">Role</th>
              <th class="px-3 py-2">Email</th>
              <th class="px-3 py-2">Status</th>
              <th class="px-3 py-2">Created On</th>
              <th class="px-3 py-2">Last Seen</th>
              <th class="px-3 py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="user in items"
              :key="user.id"
              class="border-b border-gray-100 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
            >
              <td class="px-3 py-2 font-medium">{{ user.username }}</td>
              <td class="px-3 py-2">{{ user.role }}</td>
              <td class="px-3 py-2 text-gray-600 dark:text-gray-300">{{ user.email }}</td>
              <td class="px-3 py-2">
                <span
                  class="rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="
                    user.status === 'ACTIVE'
                      ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
                      : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                  "
                >
                  {{ user.status === 'ACTIVE' ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-3 py-2 text-gray-500 dark:text-gray-400">{{ formatDate(user.createdAt) }}</td>
              <td class="px-3 py-2 text-gray-500 dark:text-gray-400">{{ formatDate(user.lastSeenAt) }}</td>
              <td class="px-3 py-2 text-right">
                <div class="flex justify-end gap-1">
                  <UiBaseButton variant="ghost" :aria-label="`Edit ${user.username}`" @click="navigateTo(`/users/${user.id}`)">
                    ✏️
                  </UiBaseButton>
                  <UiBaseButton
                    variant="ghost"
                    :disabled="user.status === 'INACTIVE'"
                    :aria-label="`Deactivate ${user.username}`"
                    @click="deactivating = user"
                  >
                    🗑️
                  </UiBaseButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <UiPaginationBar v-if="!loading && total > 0" :page="page" :total-pages="totalPages" :total="total" @change="setPage" />
    </UiBaseCard>

    <UiConfirmDialog
      :open="Boolean(deactivating)"
      title="Deactivate user"
      :message="`Deactivate ${deactivating?.username}? They will no longer be able to log in. Attendance history is preserved.`"
      confirm-label="Deactivate"
      danger
      :loading="deactivateLoading"
      @confirm="confirmDeactivate"
      @cancel="deactivating = null"
    />
  </div>
</template>
