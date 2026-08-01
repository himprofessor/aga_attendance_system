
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

interface _GlobalComponents {
  ChartsClassAttendanceChart: typeof import("../../components/charts/ClassAttendanceChart.vue")['default']
  ChartsMonthlyAttendanceChart: typeof import("../../components/charts/MonthlyAttendanceChart.vue")['default']
  DomainClassForm: typeof import("../../components/domain/ClassForm.vue")['default']
  DomainCourseForm: typeof import("../../components/domain/CourseForm.vue")['default']
  DomainFaceRegistrationPanel: typeof import("../../components/domain/FaceRegistrationPanel.vue")['default']
  DomainUserForm: typeof import("../../components/domain/UserForm.vue")['default']
  UiBaseButton: typeof import("../../components/ui/BaseButton.vue")['default']
  UiBaseCard: typeof import("../../components/ui/BaseCard.vue")['default']
  UiBaseInput: typeof import("../../components/ui/BaseInput.vue")['default']
  UiBaseSelect: typeof import("../../components/ui/BaseSelect.vue")['default']
  UiBaseTextarea: typeof import("../../components/ui/BaseTextarea.vue")['default']
  UiConfirmDialog: typeof import("../../components/ui/ConfirmDialog.vue")['default']
  UiEmptyState: typeof import("../../components/ui/EmptyState.vue")['default']
  UiLoadingSkeleton: typeof import("../../components/ui/LoadingSkeleton.vue")['default']
  UiPaginationBar: typeof import("../../components/ui/PaginationBar.vue")['default']
  UiStatCard: typeof import("../../components/ui/StatCard.vue")['default']
  UiToastHost: typeof import("../../components/ui/ToastHost.vue")['default']
  NuxtWelcome: typeof import("../../node_modules/nuxt/dist/app/components/welcome.vue")['default']
  NuxtLayout: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-layout")['default']
  NuxtErrorBoundary: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']
  ClientOnly: typeof import("../../node_modules/nuxt/dist/app/components/client-only")['default']
  DevOnly: typeof import("../../node_modules/nuxt/dist/app/components/dev-only")['default']
  ServerPlaceholder: typeof import("../../node_modules/nuxt/dist/app/components/server-placeholder")['default']
  NuxtLink: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-link")['default']
  NuxtLoadingIndicator: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']
  NuxtTime: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']
  NuxtRouteAnnouncer: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']
  NuxtImg: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']
  NuxtPicture: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']
  NuxtPage: typeof import("../../node_modules/nuxt/dist/pages/runtime/page")['default']
  NoScript: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['NoScript']
  Link: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Link']
  Base: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Base']
  Title: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Title']
  Meta: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Meta']
  Style: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Style']
  Head: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Head']
  Html: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Html']
  Body: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Body']
  NuxtIsland: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-island")['default']
  LazyChartsClassAttendanceChart: LazyComponent<typeof import("../../components/charts/ClassAttendanceChart.vue")['default']>
  LazyChartsMonthlyAttendanceChart: LazyComponent<typeof import("../../components/charts/MonthlyAttendanceChart.vue")['default']>
  LazyDomainClassForm: LazyComponent<typeof import("../../components/domain/ClassForm.vue")['default']>
  LazyDomainCourseForm: LazyComponent<typeof import("../../components/domain/CourseForm.vue")['default']>
  LazyDomainFaceRegistrationPanel: LazyComponent<typeof import("../../components/domain/FaceRegistrationPanel.vue")['default']>
  LazyDomainUserForm: LazyComponent<typeof import("../../components/domain/UserForm.vue")['default']>
  LazyUiBaseButton: LazyComponent<typeof import("../../components/ui/BaseButton.vue")['default']>
  LazyUiBaseCard: LazyComponent<typeof import("../../components/ui/BaseCard.vue")['default']>
  LazyUiBaseInput: LazyComponent<typeof import("../../components/ui/BaseInput.vue")['default']>
  LazyUiBaseSelect: LazyComponent<typeof import("../../components/ui/BaseSelect.vue")['default']>
  LazyUiBaseTextarea: LazyComponent<typeof import("../../components/ui/BaseTextarea.vue")['default']>
  LazyUiConfirmDialog: LazyComponent<typeof import("../../components/ui/ConfirmDialog.vue")['default']>
  LazyUiEmptyState: LazyComponent<typeof import("../../components/ui/EmptyState.vue")['default']>
  LazyUiLoadingSkeleton: LazyComponent<typeof import("../../components/ui/LoadingSkeleton.vue")['default']>
  LazyUiPaginationBar: LazyComponent<typeof import("../../components/ui/PaginationBar.vue")['default']>
  LazyUiStatCard: LazyComponent<typeof import("../../components/ui/StatCard.vue")['default']>
  LazyUiToastHost: LazyComponent<typeof import("../../components/ui/ToastHost.vue")['default']>
  LazyNuxtWelcome: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/welcome.vue")['default']>
  LazyNuxtLayout: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-layout")['default']>
  LazyNuxtErrorBoundary: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']>
  LazyClientOnly: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/client-only")['default']>
  LazyDevOnly: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/dev-only")['default']>
  LazyServerPlaceholder: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/server-placeholder")['default']>
  LazyNuxtLink: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-link")['default']>
  LazyNuxtLoadingIndicator: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']>
  LazyNuxtTime: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']>
  LazyNuxtRouteAnnouncer: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']>
  LazyNuxtImg: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']>
  LazyNuxtPicture: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']>
  LazyNuxtPage: LazyComponent<typeof import("../../node_modules/nuxt/dist/pages/runtime/page")['default']>
  LazyNoScript: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['NoScript']>
  LazyLink: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Link']>
  LazyBase: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Base']>
  LazyTitle: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Title']>
  LazyMeta: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Meta']>
  LazyStyle: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Style']>
  LazyHead: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Head']>
  LazyHtml: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Html']>
  LazyBody: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Body']>
  LazyNuxtIsland: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-island")['default']>
}

declare module 'vue' {
  export interface GlobalComponents extends _GlobalComponents { }
}

export {}
