<script setup lang="ts">
import { useDark, useToggle } from '@vueuse/core'

const auth = useAuthStore()
const { items } = useNav()
const isDark = useDark()
const toggleDark = useToggle(isDark)
const mobileOpen = ref(false)

async function onLogout() {
  await auth.logout()
  await navigateTo('/login')
}
</script>

<template>
  <div class="min-h-screen">
    <header class="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <div class="flex items-center gap-3">
          <NuxtLink to="/" class="flex items-center gap-2">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-blue text-lg font-bold text-white"
              aria-hidden="true"
              >A</span
            >
            <span class="text-lg font-semibold tracking-tight">Attendance System</span>
          </NuxtLink>

          <nav class="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
            <NuxtLink
              v-for="item in items"
              :key="item.to"
              :to="item.to"
              class="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              active-class="bg-blue-50 !text-brand-blue dark:bg-blue-950"
            >
              {{ item.label }}
            </NuxtLink>
          </nav>
        </div>

        <div class="flex items-center gap-2">
          <button
            class="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleDark()"
          >
            <span aria-hidden="true">{{ isDark ? '☀️' : '🌙' }}</span>
          </button>

          <div class="hidden items-center gap-3 sm:flex">
            <NuxtLink to="/profile" class="text-right hover:opacity-80" aria-label="My profile">
              <p class="text-sm font-medium leading-tight">{{ auth.fullName }}</p>
              <p class="text-xs text-gray-500 dark:text-gray-400">{{ auth.user?.role }}</p>
            </NuxtLink>
            <UiBaseButton variant="secondary" @click="onLogout">Logout</UiBaseButton>
          </div>

          <button
            class="rounded-lg p-2 text-gray-500 hover:bg-gray-100 md:hidden dark:text-gray-400 dark:hover:bg-gray-800"
            aria-label="Toggle menu"
            @click="mobileOpen = !mobileOpen"
          >
            <span aria-hidden="true">☰</span>
          </button>
        </div>
      </div>

      <nav v-if="mobileOpen" class="border-t border-gray-200 px-4 py-2 md:hidden dark:border-gray-800" aria-label="Mobile">
        <NuxtLink
          v-for="item in items"
          :key="item.to"
          :to="item.to"
          class="block rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          active-class="bg-blue-50 !text-brand-blue dark:bg-blue-950"
          @click="mobileOpen = false"
        >
          {{ item.label }}
        </NuxtLink>
        <button
          class="mt-1 block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
          @click="onLogout"
        >
          Logout ({{ auth.user?.username }})
        </button>
      </nav>
    </header>

    <main class="mx-auto max-w-7xl px-4 py-6">
      <slot />
    </main>
  </div>
</template>
