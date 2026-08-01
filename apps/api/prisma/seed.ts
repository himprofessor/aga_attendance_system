import { PrismaClient, Role, CourseStatus, AttendanceStatus, Gender } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/** Matches PasswordService (src/modules/auth/password.service.ts) so seeded users can log in. */
function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function main() {
  console.log('Seeding database...');

  // --- Classes -----------------------------------------------------------
  const classA01 = await prisma.class.upsert({
    where: { name: 'A01' },
    update: {},
    create: { name: 'A01', startTime: '08:00', endTime: '09:00', roomText: 'Room 101' },
  });
  const classB01 = await prisma.class.upsert({
    where: { name: 'B01' },
    update: {},
    create: { name: 'B01', startTime: '13:00', endTime: '14:00', roomText: 'Room 202' },
  });

  // --- Users ---------------------------------------------------------------
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@aga-institute.edu.kh',
      passwordHash: hashPassword('Admin@12345'),
      firstName: 'System',
      lastName: 'Admin',
      role: Role.ADMIN,
    },
  });

  const professor = await prisma.user.upsert({
    where: { username: 'kosoma' },
    update: {},
    create: {
      username: 'kosoma',
      email: 'kosoma@aga-institute.edu.kh',
      passwordHash: hashPassword('Teacher@12345'),
      firstName: 'Kosoma',
      lastName: 'Teacher',
      role: Role.PROFESSOR,
      department: 'Information Technology',
    },
  });

  const studentSeeds = [
    { username: 'vatey', firstName: 'Vatey', lastName: 'Student', gender: Gender.FEMALE, classId: classA01.id },
    { username: 'sovan', firstName: 'Sovan', lastName: 'Student', gender: Gender.MALE, classId: classA01.id },
    { username: 'odom', firstName: 'Odom', lastName: 'Student', gender: Gender.MALE, classId: classA01.id },
    { username: 'many', firstName: 'Many', lastName: 'Student', gender: Gender.FEMALE, classId: classB01.id },
    { username: 'bopha', firstName: 'Bopha', lastName: 'Student', gender: Gender.FEMALE, classId: classB01.id },
  ];

  const students = [];
  for (const s of studentSeeds) {
    const student = await prisma.user.upsert({
      where: { username: s.username },
      update: {},
      create: {
        username: s.username,
        email: `${s.username}@student.aga-institute.edu.kh`,
        passwordHash: hashPassword('Student@12345'),
        firstName: s.firstName,
        lastName: s.lastName,
        gender: s.gender,
        role: Role.STUDENT,
        classId: s.classId,
      },
    });
    students.push(student);
  }

  // --- Courses ---------------------------------------------------------------
  const pythonCourse = await prisma.course.upsert({
    where: { id: 'seed-course-python' },
    update: {},
    create: {
      id: 'seed-course-python',
      name: 'Python',
      classId: classA01.id,
      teacherId: professor.id,
      status: CourseStatus.ACTIVE,
    },
  });

  const cProgrammingCourse = await prisma.course.upsert({
    where: { id: 'seed-course-cprogramming' },
    update: {},
    create: {
      id: 'seed-course-cprogramming',
      name: 'C Programming',
      classId: classB01.id,
      teacherId: professor.id,
      status: CourseStatus.ACTIVE,
    },
  });

  // --- Sample attendance for today --------------------------------------
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const a01Students = students.filter((s) => s.classId === classA01.id);
  const statuses: AttendanceStatus[] = [AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.ABSENT];

  for (let i = 0; i < a01Students.length; i++) {
    const student = a01Students[i];
    const status = statuses[i % statuses.length];
    await prisma.attendanceRecord.upsert({
      where: {
        studentId_courseId_date: {
          studentId: student.id,
          courseId: pythonCourse.id,
          date: today,
        },
      },
      update: {},
      create: {
        studentId: student.id,
        courseId: pythonCourse.id,
        date: today,
        status,
        checkInAt: status === AttendanceStatus.ABSENT ? null : new Date(),
        checkOutAt: null,
      },
    });
  }

  // --- Sample refresh token (demonstrates hashing convention) -----------
  await prisma.refreshToken.upsert({
    where: { tokenHash: hashToken('seed-demo-refresh-token') },
    update: {},
    create: {
      userId: admin.id,
      tokenHash: hashToken('seed-demo-refresh-token'),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  console.log('Seed complete.');
  console.log({
    admin: admin.username,
    professor: professor.username,
    students: students.map((s) => s.username),
    courses: [pythonCourse.name, cProgrammingCourse.name],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
