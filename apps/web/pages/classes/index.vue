<script setup lang="ts">
import type { ClassItem } from '~/types/api'

definePageMeta({ middleware: 'role', roles: ['ADMIN', 'PROFESSOR'] })

const auth = useAuthStore()
const api = useApi()
const toast = useToast()

const { items, page, totalPages, total, search, loading, setPage, refresh } = usePagedList<ClassItem>('/classes')

const deleting = ref<ClassItem | null>(null)
const deleteLoading = ref(false)

async function confirmDelete() {
  if (!deleting.value) return
  deleteLoading.value = true
  try {
    await api.delete(`/classes/${deleting.value.id}`)
    toast.success(`Class ${deleting.value.name} deleted`)
    deleting.value = null
    await refresh()
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    deleteLoading.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl font-bold">Class Management</h1>
      <div class="flex items-center gap-2">
        <UiBaseInput v-model="search" placeholder="Search class..." />
        <UiBaseButton v-if="auth.isAdmin" @click="navigateTo('/classes/new')">Create New Class</UiBaseButton>
      </div>
    </div>

    <UiBaseCard>
      <UiLoadingSkeleton v-if="loading" :lines="5" height="h-8" />

      <UiEmptyState
        v-else-if="items.length === 0"
        title="No classes yet"
        description="Create a class to start assigning students and courses."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th class="px-3 py-2">Name</th>
              <th class="px-3 py-2">Start Time</th>
              <th class="px-3 py-2">End Time</th>
              <th class="px-3 py-2">Room</th>
              <th class="px-3 py-2">Students</th>
              <th class="px-3 py-2">Courses</th>
              <th class="px-3 py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in items"
              :key="c.id"
              class="border-b border-gray-100 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
            >
              <td class="px-3 py-2 font-medium">
                <NuxtLink :to="`/classes/${c.id}`" class="text-brand-blue hover:underline">{{ c.name }}</NuxtLink>
              </td>
              <td class="px-3 py-2 tabular-nums text-brand-blue">{{ c.startTime }}</td>
              <td class="px-3 py-2 tabular-nums text-brand-blue">{{ c.endTime }}</td>
              <td class="px-3 py-2 text-gray-600 dark:text-gray-300">{{ c.roomText ?? '—' }}</td>
              <td class="px-3 py-2 tabular-nums">{{ c._count.students }}</td>
              <td class="px-3 py-2 tabular-nums">{{ c._count.courses }}</td>
              <td class="px-3 py-2 text-right">
                <div class="flex justify-end gap-1">
                  <UiBaseButton variant="ghost" :aria-label="`View ${c.name}`" @click="navigateTo(`/classes/${c.id}`)">
                    👁️
                  </UiBaseButton>
                  <template v-if="auth.isAdmin">
                    <UiBaseButton
                      variant="ghost"
                      :aria-label="`Edit ${c.name}`"
                      @click="navigateTo(`/classes/${c.id}/edit`)"
                    >
                      ✏️
                    </UiBaseButton>
                    <UiBaseButton variant="ghost" :aria-label="`Delete ${c.name}`" @click="deleting = c">
                      🗑️
                    </UiBaseButton>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <UiPaginationBar v-if="!loading && total > 0" :page="page" :total-pages="totalPages" :total="total" @change="setPage" />
    </UiBaseCard>

    <UiConfirmDialog
      :open="Boolean(deleting)"
      title="Delete class"
      :message="`Delete class ${deleting?.name}? This is blocked if courses still reference it.`"
      confirm-label="Delete"
      danger
      :loading="deleteLoading"
      @confirm="confirmDelete"
      @cancel="deleting = null"
    />
  </div>
</template>
