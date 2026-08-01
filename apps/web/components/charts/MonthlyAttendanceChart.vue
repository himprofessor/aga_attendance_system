<script setup lang="ts">
import type { MonthlyAttendancePoint } from '~/types/api'

const props = defineProps<{ points: MonthlyAttendancePoint[] }>()

// Palette validated for light AND dark surfaces (dataviz six-checks script).
const SERIES = [
  { key: 'male' as const, label: 'Male', color: '#0284c7' },
  { key: 'female' as const, label: 'Female', color: '#d97706' },
  { key: 'other' as const, label: 'Other', color: '#059669' },
]

const W = 640
const H = 240
const PAD = { top: 12, right: 56, bottom: 28, left: 36 }

/** "Other" only participates when it has data - genders are optional in the schema. */
const activeSeries = computed(() =>
  SERIES.filter((s) => s.key !== 'other' || props.points.some((p) => p.other > 0)),
)

const maxValue = computed(() => {
  const values = props.points.flatMap((p) => activeSeries.value.map((s) => p[s.key]))
  return Math.max(5, ...values)
})

const x = (i: number) => PAD.left + (i * (W - PAD.left - PAD.right)) / Math.max(1, props.points.length - 1)
const y = (v: number) => H - PAD.bottom - (v / maxValue.value) * (H - PAD.top - PAD.bottom)

const linePath = (key: 'male' | 'female' | 'other') =>
  props.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')

const yTicks = computed(() => {
  const step = Math.ceil(maxValue.value / 4)
  return [0, step, step * 2, step * 3, step * 4].filter((t) => t <= maxValue.value)
})

/**
 * Direct labels at the line ends, spread vertically so they never collide
 * (series that converge - e.g. months with no data - would otherwise
 * overprint each other).
 */
const endLabels = computed(() => {
  const last = props.points[props.points.length - 1]
  if (!last) return []
  const labels = activeSeries.value
    .map((s) => ({ label: s.label, y: y(last[s.key]) }))
    .sort((a, b) => a.y - b.y)
  const MIN_GAP = 12
  for (let i = 1; i < labels.length; i++) {
    if (labels[i].y - labels[i - 1].y < MIN_GAP) {
      labels[i].y = labels[i - 1].y + MIN_GAP
    }
  }
  // Keep the whole stack above the x-axis label zone.
  const maxY = H - PAD.bottom - 4
  for (let i = labels.length - 1; i >= 0; i--) {
    const limit = i === labels.length - 1 ? maxY : labels[i + 1].y - MIN_GAP
    if (labels[i].y > limit) {
      labels[i].y = limit
    }
  }
  return labels
})

const hoverIndex = ref<number | null>(null)

function onMove(event: MouseEvent) {
  const svg = event.currentTarget as SVGSVGElement
  const rect = svg.getBoundingClientRect()
  const px = ((event.clientX - rect.left) / rect.width) * W
  const step = (W - PAD.left - PAD.right) / Math.max(1, props.points.length - 1)
  const index = Math.round((px - PAD.left) / step)
  hoverIndex.value = index >= 0 && index < props.points.length ? index : null
}
</script>

<template>
  <div class="relative">
    <div class="mb-2 flex flex-wrap items-center gap-4" role="list" aria-label="Series legend">
      <span v-for="s in activeSeries" :key="s.key" role="listitem" class="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
        <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: s.color }" aria-hidden="true" />
        {{ s.label }}
      </span>
    </div>

    <svg
      :viewBox="`0 0 ${W} ${H}`"
      class="w-full"
      role="img"
      aria-label="Attendance per month by gender"
      @mousemove="onMove"
      @mouseleave="hoverIndex = null"
    >
      <!-- recessive gridlines -->
      <g>
        <line
          v-for="t in yTicks"
          :key="t"
          :x1="PAD.left"
          :x2="W - PAD.right"
          :y1="y(t)"
          :y2="y(t)"
          class="stroke-gray-200 dark:stroke-gray-800"
          stroke-width="1"
        />
      </g>

      <!-- axis labels: text tokens, never series colors -->
      <g class="fill-gray-400 dark:fill-gray-500" font-size="10">
        <text v-for="t in yTicks" :key="t" :x="PAD.left - 6" :y="y(t) + 3" text-anchor="end">{{ t }}</text>
        <text
          v-for="(p, i) in points"
          :key="p.month"
          :x="x(i)"
          :y="H - PAD.bottom + 14"
          text-anchor="middle"
        >
          {{ p.month.slice(0, 3) }}
        </text>
      </g>

      <!-- crosshair -->
      <line
        v-if="hoverIndex !== null"
        :x1="x(hoverIndex)"
        :x2="x(hoverIndex)"
        :y1="PAD.top"
        :y2="H - PAD.bottom"
        class="stroke-gray-300 dark:stroke-gray-700"
        stroke-width="1"
        stroke-dasharray="3,3"
      />

      <!-- 2px series lines -->
      <g v-for="s in activeSeries" :key="s.key">
        <path :d="linePath(s.key)" fill="none" :stroke="s.color" stroke-width="2" stroke-linejoin="round" />
        <!-- hover markers >= 8px -->
        <circle
          v-if="hoverIndex !== null"
          :cx="x(hoverIndex)"
          :cy="y(points[hoverIndex][s.key])"
          r="4"
          :fill="s.color"
          class="stroke-white dark:stroke-gray-900"
          stroke-width="2"
        />
      </g>

      <!-- collision-spread direct labels at line ends -->
      <text
        v-for="l in endLabels"
        :key="l.label"
        :x="W - PAD.right + 6"
        :y="l.y + 3"
        font-size="10"
        class="fill-gray-600 dark:fill-gray-300"
      >
        {{ l.label }}
      </text>
    </svg>

    <!-- tooltip -->
    <div
      v-if="hoverIndex !== null"
      class="pointer-events-none absolute rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-gray-700 dark:bg-gray-900"
      :style="{
        left: `${(x(hoverIndex) / W) * 100}%`,
        top: '2rem',
        transform: x(hoverIndex) > W / 2 ? 'translateX(-110%)' : 'translateX(10%)',
      }"
    >
      <p class="mb-1 font-semibold text-gray-700 dark:text-gray-200">{{ points[hoverIndex].month }}</p>
      <p v-for="s in activeSeries" :key="s.key" class="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
        <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: s.color }" aria-hidden="true" />
        {{ s.label }}: <span class="font-medium tabular-nums">{{ points[hoverIndex][s.key] }}</span>
      </p>
    </div>
  </div>
</template>
