<script setup lang="ts">
import type { CourseItem } from '~/types/api'

definePageMeta({ middleware: 'role', roles: ['ADMIN', 'PROFESSOR'] })

const auth = useAuthStore()
const api = useApi()
const toast = useToast()

const { items, page, totalPages, total, search, loading, setPage, refresh } = usePagedList<CourseItem>('/courses')

const deleting = ref<CourseItem | null>(null)
const deleteLoading = ref(false)

/** Professors may only manage their own courses; the backend enforces this too. */
function canManage(course: CourseItem): boolean {
  return auth.isAdmin || course.teacherId === auth.user?.id
}

async function confirmDelete() {
  if (!deleting.value) return
  deleteLoading.value = true
  try {
    await api.delete(`/courses/${deleting.value.id}`)
    toast.success(`Course "${deleting.value.name}" deleted`)
    deleting.value = null
    await refresh()
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    deleteLoading.value = false
  }
}

const statusStyles: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
  COMPLETED: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  ARCHIVED: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl font-bold">Course Management</h1>
      <div class="flex items-center gap-2">
        <UiBaseInput v-model="search" placeholder="Search course..." />
        <UiBaseButton @click="navigateTo('/courses/new')">Create New Course</UiBaseButton>
      </div>
    </div>

    <UiBaseCard>
      <UiLoadingSkeleton v-if="loading" :lines="5" height="h-8" />

      <UiEmptyState
        v-else-if="items.length === 0"
        title="No courses yet"
        description="Create a course and attach it to a class to start taking attendance."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th class="px-3 py-2">Course Name</th>
              <th class="px-3 py-2">Class</th>
              <th class="px-3 py-2">Teacher</th>
              <th class="px-3 py-2">Status</th>
              <th class="px-3 py-2">Created</th>
              <th class="px-3 py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="course in items"
              :key="course.id"
              class="border-b border-gray-100 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
            >
              <td class="px-3 py-2 font-medium">{{ course.name }}</td>
              <td class="px-3 py-2">{{ course.class.name }}</td>
              <td class="px-3 py-2 text-gray-600 dark:text-gray-300">
                {{ course.teacher ? `${course.teacher.firstName} ${course.teacher.lastName}` : '—' }}
              </td>
              <td class="px-3 py-2">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="statusStyles[course.status]">
                  {{ course.status }}
                </span>
              </td>
              <td class="px-3 py-2 text-gray-500 dark:text-gray-400">
                {{ new Date(course.createdAt).toLocaleDateString() }}
              </td>
              <td class="px-3 py-2 text-right">
                <div v-if="canManage(course)" class="flex justify-end gap-1">
                  <UiBaseButton variant="ghost" :aria-label="`Edit ${course.name}`" @click="navigateTo(`/courses/${course.id}`)">
                    ✏️
                  </UiBaseButton>
                  <UiBaseButton variant="ghost" :aria-label="`Delete ${course.name}`" @click="deleting = course">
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
      :open="Boolean(deleting)"
      title="Delete course"
      :message="`Delete course &quot;${deleting?.name}&quot;? This is blocked if attendance records exist for it.`"
      confirm-label="Delete"
      danger
      :loading="deleteLoading"
      @confirm="confirmDelete"
      @cancel="deleting = null"
    />
  </div>
</template>
