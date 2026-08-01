import type { Role } from '~/types/api'

export interface NavItem {
  label: string
  to: string
  roles: Role[]
}

/**
 * The wireframe's top navigation. Items are appended here as their pages
 * land (5b: users/classes/courses, 5c: scan attendant, 5d: report/profile) -
 * only implemented routes are ever listed.
 */
const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', roles: ['ADMIN', 'PROFESSOR'] },
  { label: 'Scan Attendant', to: '/scan-attendant', roles: ['ADMIN', 'PROFESSOR'] },
  { label: 'Attendant Report', to: '/attendant-report', roles: ['ADMIN', 'PROFESSOR', 'STUDENT'] },
  { label: 'Class', to: '/classes', roles: ['ADMIN', 'PROFESSOR'] },
  { label: 'Course', to: '/courses', roles: ['ADMIN', 'PROFESSOR'] },
  { label: 'Manage Users', to: '/users', roles: ['ADMIN'] },
]

export function useNav() {
  const auth = useAuthStore()
  const items = computed(() => NAV_ITEMS.filter((item) => auth.user && item.roles.includes(auth.user.role)))
  return { items }
}
