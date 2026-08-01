export type Role = 'ADMIN' | 'PROFESSOR' | 'STUDENT'
export type UserStatus = 'ACTIVE' | 'INACTIVE'
export type Gender = 'MALE' | 'FEMALE' | 'OTHER'
export type CourseStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED'
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT' | 'LEAVE'

/** Every successful API response is wrapped by the backend's TransformInterceptor. */
export interface ApiEnvelope<T> {
  success: true
  data: T
}

export interface ApiError {
  statusCode: number
  path: string
  timestamp: string
  message: string | string[]
  error?: string
}

export interface PaginatedResult<T> {
  items: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface AuthenticatedUser {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  role: Role
}

export interface UserProfile extends AuthenticatedUser {
  dob: string | null
  gender: Gender | null
  nationality: string | null
  school: string | null
  department: string | null
  province: string | null
  description: string | null
  status: UserStatus
  avatarUrl: string | null
  classId: string | null
  createdAt: string
  updatedAt: string
  lastSeenAt: string | null
}

export interface ClassItem {
  id: string
  name: string
  startTime: string
  endTime: string
  roomText: string | null
  createdAt: string
  updatedAt: string
  _count: { students: number; courses: number }
}

export interface ClassStudent {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  gender: Gender | null
  status: UserStatus
  createdAt: string
  _count: { faceEmbeddings: number }
}

export interface ClassAttendanceRecord {
  id: string
  date: string
  status: AttendanceStatus
  checkInAt: string | null
  checkOutAt: string | null
  student: { id: string; username: string; firstName: string; lastName: string }
  course: { id: string; name: string }
}

export interface CourseItem {
  id: string
  name: string
  status: CourseStatus
  classId: string
  teacherId: string | null
  createdAt: string
  updatedAt: string
  class: { id: string; name: string }
  teacher: { id: string; firstName: string; lastName: string; username: string } | null
}

export interface ReportRow {
  studentId: string
  studentName: string
  username: string
  className: string
  courseId: string
  courseName: string
  actualAttendance: number
  late: number
  leave: number
  absence: number
}

export interface FaceSummary {
  id: string
  imageKey: string
  createdAt: string
}

export type ScanOutcome = 'marked_present' | 'marked_late' | 'already_marked' | 'unknown_face' | 'no_face'

export interface ScanResult {
  outcome: ScanOutcome
  studentId?: string
  studentName?: string
  confidence?: number
  message: string
}

export interface AttendanceRecordRow {
  id: string
  studentId: string
  courseId: string
  date: string
  status: AttendanceStatus
  checkInAt: string | null
  checkOutAt: string | null
  student: { id: string; username: string; firstName: string; lastName: string; role: Role }
}

export interface DashboardStats {
  totalStudents: number
  totalClasses: number
  totalCourses: number
  absenceToday: number
}

export interface MonthlyAttendancePoint {
  month: string
  male: number
  female: number
  other: number
}

export interface MonthlyAttendance {
  year: number
  points: MonthlyAttendancePoint[]
}

export interface ClassAttendanceBar {
  className: string
  count: number
}

export interface ClassAttendance {
  from: string
  to: string
  bars: ClassAttendanceBar[]
}
