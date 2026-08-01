import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: [],
  theme: {
    extend: {
      colors: {
        // Wireframe branding: green section headers, blue hero/action color.
        brand: {
          green: '#16a34a',
          'green-dark': '#15803d',
          blue: '#2563eb',
          'blue-dark': '#1d4ed8',
        },
        // Chart palette - validated with the dataviz six-checks script in
        // both light and dark modes (see Phase 5a).
        chart: {
          male: '#0284c7',
          female: '#d97706',
          other: '#059669',
        },
      },
    },
  },
} satisfies Partial<Config>
