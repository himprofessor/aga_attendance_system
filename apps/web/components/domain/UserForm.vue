<script setup lang="ts">
import type { ApiEnvelope, ClassItem, PaginatedResult, UserProfile } from '~/types/api'
import type { SelectOption } from '~/components/ui/BaseSelect.vue'

const props = defineProps<{
  /** Existing user when editing; omitted when creating. */
  user?: UserProfile
  submitting: boolean
}>()

const emit = defineEmits<{ submit: [payload: Record<string, unknown>] }>()

const isEdit = computed(() => Boolean(props.user))

const form = reactive({
  username: props.user?.username ?? '',
  password: '',
  email: props.user?.email ?? '',
  firstName: props.user?.firstName ?? '',
  lastName: props.user?.lastName ?? '',
  role: props.user?.role ?? 'STUDENT',
  dob: props.user?.dob ? props.user.dob.slice(0, 10) : '',
  gender: props.user?.gender ?? '',
  nationality: props.user?.nationality ?? '',
  school: props.user?.school ?? '',
  department: props.user?.department ?? '',
  province: props.user?.province ?? '',
  description: props.user?.description ?? '',
  classId: props.user?.classId ?? '',
  status: props.user?.status ?? 'ACTIVE',
})

// Password checklist matching the "Sign Up user" wireframe.
const pwChecks = computed(() => ({
  length: form.password.length >= 8,
  digit: /\d/.test(form.password),
  special: /[^A-Za-z0-9]/.test(form.password),
}))
const passwordValid = computed(() => Object.values(pwChecks.value).every(Boolean))

const errorText = ref('')

const api = useApi()
const classOptions = ref<SelectOption[]>([])
onMounted(async () => {
  try {
    const { data } = await api.get<ApiEnvelope<PaginatedResult<ClassItem>>>('/classes', { params: { limit: 100 } })
    classOptions.value = data.data.items.map((c) => ({ value: c.id, label: c.name }))
  } catch {
    // Class list is optional context; the form still works without it.
  }
})

const roleOptions: SelectOption[] = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'PROFESSOR', label: 'Professor' },
  { value: 'ADMIN', label: 'Admin' },
]
const genderOptions: SelectOption[] = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
]
const statusOptions: SelectOption[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
]

function onSubmit() {
  errorText.value = ''

  if (!form.username || !form.email || !form.firstName || !form.lastName) {
    errorText.value = 'Username, email, first name, and last name are required'
    return
  }
  if (!isEdit.value && !passwordValid.value) {
    errorText.value = 'Password does not meet the requirements'
    return
  }

  const payload: Record<string, unknown> = {
    username: form.username,
    email: form.email,
    firstName: form.firstName,
    lastName: form.lastName,
    role: form.role,
    ...(form.dob ? { dob: form.dob } : {}),
    ...(form.gender ? { gender: form.gender } : {}),
    ...(form.nationality ? { nationality: form.nationality } : {}),
    ...(form.school ? { school: form.school } : {}),
    ...(form.department ? { department: form.department } : {}),
    ...(form.province ? { province: form.province } : {}),
    ...(form.description ? { description: form.description } : {}),
    ...(form.role === 'STUDENT' && form.classId ? { classId: form.classId } : {}),
  }

  if (isEdit.value) {
    payload.status = form.status
  } else {
    payload.password = form.password
  }

  emit('submit', payload)
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="onSubmit">
    <div class="grid gap-4 sm:grid-cols-2">
      <UiBaseInput v-model="form.username" label="Username" required :disabled="isEdit" autocomplete="off" />
      <UiBaseInput v-model="form.email" label="Email" type="email" required autocomplete="off" />
    </div>

    <div v-if="!isEdit" class="space-y-2">
      <UiBaseInput v-model="form.password" label="Password" type="password" required autocomplete="new-password" />
      <ul class="space-y-0.5 text-xs" aria-label="Password requirements">
        <li :class="pwChecks.length ? 'text-brand-green' : 'text-gray-400'">✓ Must have at least 8 characters</li>
        <li :class="pwChecks.digit ? 'text-brand-green' : 'text-gray-400'">✓ At least one digit as number</li>
        <li :class="pwChecks.special ? 'text-brand-green' : 'text-gray-400'">
          ✓ At least one special character such as *@#$
        </li>
      </ul>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <UiBaseInput v-model="form.firstName" label="First Name" required />
      <UiBaseInput v-model="form.lastName" label="Last Name" required />
      <UiBaseInput v-model="form.dob" label="DOB" type="date" />
      <UiBaseSelect v-model="form.gender" label="Gender" :options="genderOptions" placeholder="Select gender" />
      <UiBaseSelect v-model="form.role" label="Role" :options="roleOptions" required />
      <UiBaseSelect
        v-if="form.role === 'STUDENT'"
        v-model="form.classId"
        label="Class"
        :options="classOptions"
        placeholder="Assign to a class"
      />
      <UiBaseSelect v-if="isEdit" v-model="form.status" label="Status" :options="statusOptions" />
      <UiBaseInput v-model="form.nationality" label="Nationality" />
      <UiBaseInput v-model="form.school" label="School" />
      <UiBaseInput v-model="form.department" label="Department" />
      <UiBaseInput v-model="form.province" label="Province" />
    </div>

    <UiBaseTextarea v-model="form.description" label="Description" placeholder="Optional notes" />

    <p v-if="errorText" class="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
      {{ errorText }}
    </p>

    <div class="flex justify-end gap-2">
      <UiBaseButton variant="secondary" @click="navigateTo('/users')">Cancel</UiBaseButton>
      <UiBaseButton type="submit" :loading="submitting">{{ isEdit ? 'Save Changes' : 'Create User' }}</UiBaseButton>
    </div>
  </form>
</template>
