import { PrismaClient, Role, CourseStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/** Matches PasswordService (src/modules/auth/password.service.ts) so seeded users can log in. */
function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

function hhmm(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Classmate names exported from the Teachable Machine labels.txt.
const CLASSMATES = [
  'Rady',
  'Yon',
  'Sarath',
  'Khuoch',
  'Samnang',
  'Changhong',
  'Him',
  'Mnor',
  'Chomrong',
  'Ramekh',
];

async function main() {
  // Start the session now so scans during the demo count as PRESENT (grace window),
  // and keep it open long enough that the scheduler doesn't close it mid-test.
  const now = new Date();
  const startTime = hhmm(now);
  const end = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const endTime = end.getDate() === now.getDate() ? hhmm(end) : '23:59';

  const mlClass = await prisma.class.upsert({
    where: { name: 'ML01' },
    update: { startTime, endTime },
    create: { name: 'ML01', startTime, endTime, roomText: 'ML Lab' },
  });

  const professor =
    (await prisma.user.findUnique({ where: { username: 'kosoma' } })) ??
    (await prisma.user.findFirst({ where: { role: Role.PROFESSOR } }));
  if (!professor) {
    throw new Error('No professor found - run the main seed first (npm run seed)');
  }

  const students = [];
  for (const name of CLASSMATES) {
    const username = name.toLowerCase();
    const student = await prisma.user.upsert({
      where: { username },
      update: { classId: mlClass.id },
      create: {
        username,
        email: `${username}@student.aga-institute.edu.kh`,
        passwordHash: hashPassword('Student@12345'),
        firstName: name,
        lastName: 'Student',
        role: Role.STUDENT,
        classId: mlClass.id,
      },
    });
    students.push(student.username);
  }

  const course = await prisma.course.upsert({
    where: { id: 'seed-course-ml' },
    update: { classId: mlClass.id, teacherId: professor.id, status: CourseStatus.ACTIVE },
    create: {
      id: 'seed-course-ml',
      name: 'Machine Learning',
      classId: mlClass.id,
      teacherId: professor.id,
      status: CourseStatus.ACTIVE,
    },
  });

  console.log('Classmates seeded.');
  console.log({
    class: `${mlClass.name} (${startTime}-${endTime})`,
    course: course.name,
    teacher: professor.username,
    students,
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
