
import type { DefineComponent, SlotsType } from 'vue'
type IslandComponent<T> = DefineComponent<{}, {refresh: () => Promise<void>}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, SlotsType<{ fallback: { error: unknown } }>> & T

type HydrationStrategies = {
  hydrateOnVisible?: IntersectionObserverInit | true
  hydrateOnIdle?: number | true
  hydrateOnInteraction?: keyof HTMLElementEventMap | Array<keyof HTMLElementEventMap> | true
  hydrateOnMediaQuery?: string
  hydrateAfter?: number
  hydrateWhen?: boolean
  hydrateNever?: true
}
type LazyComponent<T> = DefineComponent<HydrationStrategies, {}, {}, {}, {}, {}, {}, { hydrated: () => void }> & T


export const ChartsClassAttendanceChart: typeof import("../components/charts/ClassAttendanceChart.vue")['default']
export const ChartsMonthlyAttendanceChart: typeof import("../components/charts/MonthlyAttendanceChart.vue")['default']
export const DomainClassForm: typeof import("../components/domain/ClassForm.vue")['default']
export const DomainCourseForm: typeof import("../components/domain/CourseForm.vue")['default']
export const DomainFaceRegistrationPanel: typeof import("../components/domain/FaceRegistrationPanel.vue")['default']
export const DomainUserForm: typeof import("../components/domain/UserForm.vue")['default']
export const UiBaseButton: typeof import("../components/ui/BaseButton.vue")['default']
export const UiBaseCard: typeof import("../components/ui/BaseCard.vue")['default']
export const UiBaseInput: typeof import("../components/ui/BaseInput.vue")['default']
export const UiBaseSelect: typeof import("../components/ui/BaseSelect.vue")['default']
export const UiBaseTextarea: typeof import("../components/ui/BaseTextarea.vue")['default']
export const UiConfirmDialog: typeof import("../components/ui/ConfirmDialog.vue")['default']
export const UiEmptyState: typeof import("../components/ui/EmptyState.vue")['default']
export const UiLoadingSkeleton: typeof import("../components/ui/LoadingSkeleton.vue")['default']
export const UiPaginationBar: typeof import("../components/ui/PaginationBar.vue")['default']
export const UiStatCard: typeof import("../components/ui/StatCard.vue")['default']
export const UiToastHost: typeof import("../components/ui/ToastHost.vue")['default']
export const NuxtWelcome: typeof import("../node_modules/nuxt/dist/app/components/welcome.vue")['default']
export const NuxtLayout: typeof import("../node_modules/nuxt/dist/app/components/nuxt-layout")['default']
export const NuxtErrorBoundary: typeof import("../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']
export const ClientOnly: typeof import("../node_modules/nuxt/dist/app/components/client-only")['default']
export const DevOnly: typeof import("../node_modules/nuxt/dist/app/components/dev-only")['default']
export const ServerPlaceholder: typeof import("../node_modules/nuxt/dist/app/components/server-placeholder")['default']
export const NuxtLink: typeof import("../node_modules/nuxt/dist/app/components/nuxt-link")['default']
export const NuxtLoadingIndicator: typeof import("../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']
export const NuxtTime: typeof import("../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']
export const NuxtRouteAnnouncer: typeof import("../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']
export const NuxtImg: typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']
export const NuxtPicture: typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']
export const NuxtPage: typeof import("../node_modules/nuxt/dist/pages/runtime/page")['default']
export const NoScript: typeof import("../node_modules/nuxt/dist/head/runtime/components")['NoScript']
export const Link: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Link']
export const Base: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Base']
export const Title: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Title']
export const Meta: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Meta']
export const Style: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Style']
export const Head: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Head']
export const Html: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Html']
export const Body: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Body']
export const NuxtIsland: typeof import("../node_modules/nuxt/dist/app/components/nuxt-island")['default']
export const LazyChartsClassAttendanceChart: LazyComponent<typeof import("../components/charts/ClassAttendanceChart.vue")['default']>
export const LazyChartsMonthlyAttendanceChart: LazyComponent<typeof import("../components/charts/MonthlyAttendanceChart.vue")['default']>
export const LazyDomainClassForm: LazyComponent<typeof import("../components/domain/ClassForm.vue")['default']>
export const LazyDomainCourseForm: LazyComponent<typeof import("../components/domain/CourseForm.vue")['default']>
export const LazyDomainFaceRegistrationPanel: LazyComponent<typeof import("../components/domain/FaceRegistrationPanel.vue")['default']>
export const LazyDomainUserForm: LazyComponent<typeof import("../components/domain/UserForm.vue")['default']>
export const LazyUiBaseButton: LazyComponent<typeof import("../components/ui/BaseButton.vue")['default']>
export const LazyUiBaseCard: LazyComponent<typeof import("../components/ui/BaseCard.vue")['default']>
export const LazyUiBaseInput: LazyComponent<typeof import("../components/ui/BaseInput.vue")['default']>
export const LazyUiBaseSelect: LazyComponent<typeof import("../components/ui/BaseSelect.vue")['default']>
export const LazyUiBaseTextarea: LazyComponent<typeof import("../components/ui/BaseTextarea.vue")['default']>
export const LazyUiConfirmDialog: LazyComponent<typeof import("../components/ui/ConfirmDialog.vue")['default']>
export const LazyUiEmptyState: LazyComponent<typeof import("../components/ui/EmptyState.vue")['default']>
export const LazyUiLoadingSkeleton: LazyComponent<typeof import("../components/ui/LoadingSkeleton.vue")['default']>
export const LazyUiPaginationBar: LazyComponent<typeof import("../components/ui/PaginationBar.vue")['default']>
export const LazyUiStatCard: LazyComponent<typeof import("../components/ui/StatCard.vue")['default']>
export const LazyUiToastHost: LazyComponent<typeof import("../components/ui/ToastHost.vue")['default']>
export const LazyNuxtWelcome: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/welcome.vue")['default']>
export const LazyNuxtLayout: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-layout")['default']>
export const LazyNuxtErrorBoundary: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']>
export const LazyClientOnly: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/client-only")['default']>
export const LazyDevOnly: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/dev-only")['default']>
export const LazyServerPlaceholder: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/server-placeholder")['default']>
export const LazyNuxtLink: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-link")['default']>
export const LazyNuxtLoadingIndicator: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']>
export const LazyNuxtTime: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']>
export const LazyNuxtRouteAnnouncer: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']>
export const LazyNuxtImg: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']>
export const LazyNuxtPicture: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']>
export const LazyNuxtPage: LazyComponent<typeof import("../node_modules/nuxt/dist/pages/runtime/page")['default']>
export const LazyNoScript: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['NoScript']>
export const LazyLink: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Link']>
export const LazyBase: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Base']>
export const LazyTitle: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Title']>
export const LazyMeta: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Meta']>
export const LazyStyle: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Style']>
export const LazyHead: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Head']>
export const LazyHtml: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Html']>
export const LazyBody: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Body']>
export const LazyNuxtIsland: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-island")['default']>

export const componentNames: string[]
