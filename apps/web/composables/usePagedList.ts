import { watchDebounced } from '@vueuse/core'
import type { ApiEnvelope, PaginatedResult } from '~/types/api'

/**
 * Generic paginated-list state for management tables: page, debounced
 * search, extra filters, loading/error, and a refresh() for after mutations.
 */
export function usePagedList<T>(endpoint: string, extraParams: Ref<Record<string, string>> = ref({})) {
  const api = useApi()
  const toast = useToast()

  const items = ref<T[]>([]) as Ref<T[]>
  const page = ref(1)
  const totalPages = ref(1)
  const total = ref(0)
  const search = ref('')
  const loading = ref(true)

  async function fetchPage() {
    loading.value = true
    try {
      const { data } = await api.get<ApiEnvelope<PaginatedResult<T>>>(endpoint, {
        params: {
          page: page.value,
          limit: 10,
          ...(search.value ? { search: search.value } : {}),
          ...extraParams.value,
        },
      })
      items.value = data.data.items
      totalPages.value = data.data.meta.totalPages
      total.value = data.data.meta.total
    } catch (error) {
      toast.error(extractApiError(error))
    } finally {
      loading.value = false
    }
  }

  function setPage(next: number) {
    page.value = next
    fetchPage()
  }

  watchDebounced(
    search,
    () => {
      page.value = 1
      fetchPage()
    },
    { debounce: 300 },
  )

  watch(extraParams, () => {
    page.value = 1
    fetchPage()
  })

  onMounted(fetchPage)

  return { items, page, totalPages, total, search, loading, setPage, refresh: fetchPage }
}
