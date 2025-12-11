import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding эхэллээ...');

  // Clean database
  await prisma.testCaseResult.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.testCase.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.contestProblem.deleteMany();
  await prisma.contestUser.deleteMany();
  await prisma.contest.deleteMany();
  await prisma.problem.deleteMany();
  await prisma.user.deleteMany();

  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@contest.mn',
      password: hashedPassword,
      fullName: 'Admin User',
      role: 'ADMIN',
    },
  });

  const user1 = await prisma.user.create({
    data: {
      username: 'naranbat',
      email: 'naranbat@contest.mn',
      password: hashedPassword,
      fullName: 'Naranbat',
      role: 'CONTESTANT',
    },
  });

  const user2 = await prisma.user.create({
    data: {
      username: 'student1',
      email: 'student1@contest.mn',
      password: hashedPassword,
      fullName: 'Суралцагч 1',
      role: 'CONTESTANT',
    },
  });

  console.log('✅ Users үүслээ');

  // Create problems
  const problem1 = await prisma.problem.create({
    data: {
      title: 'A+B Problem',
      description: 'Хоёр тоо нэмнэ үү.\n\nОролт: Хоёр бүхэл тоо A, B (1 ≤ A, B ≤ 10^9)\nГаралт: A + B-ийн үр дүн',
      inputFormat: 'Нэг мөрөнд хоёр тоо A болон B',
      outputFormat: 'Нэг тоо - A + B-ийн үр дүн',
      constraints: '1 ≤ A, B ≤ 10^9',
      timeLimit: 1000,
      memoryLimit: 256,
      difficulty: 'Easy',
    },
  });

  const problem2 = await prisma.problem.create({
    data: {
      title: 'Fibonacci тоо',
      description: 'N дэх Fibonacci тоог ол.\n\nFibonacci дараалал: 1, 1, 2, 3, 5, 8, 13, ...',
      inputFormat: 'Нэг бүхэл тоо N',
      outputFormat: 'N дэх Fibonacci тоо',
      constraints: '1 ≤ N ≤ 30',
      timeLimit: 1000,
      memoryLimit: 256,
      difficulty: 'Medium',
    },
  });

  console.log('✅ Problems үүслээ');

  // Create test cases for problem 1
  await prisma.testCase.createMany({
    data: [
      {
        problemId: problem1.id,
        input: '1 2',
        output: '3',
        points: 25,
        isSample: true,
        orderNum: 1,
      },
      {
        problemId: problem1.id,
        input: '100 200',
        output: '300',
        points: 25,
        isSample: false,
        orderNum: 2,
      },
      {
        problemId: problem1.id,
        input: '1000000000 1000000000',
        output: '2000000000',
        points: 25,
        isSample: false,
        orderNum: 3,
      },
      {
        problemId: problem1.id,
        input: '999999999 1',
        output: '1000000000',
        points: 25,
        isSample: false,
        orderNum: 4,
      },
    ],
  });

  // Create test cases for problem 2
  await prisma.testCase.createMany({
    data: [
      {
        problemId: problem2.id,
        input: '1',
        output: '1',
        points: 20,
        isSample: true,
        orderNum: 1,
      },
      {
        problemId: problem2.id,
        input: '5',
        output: '5',
        points: 20,
        isSample: true,
        orderNum: 2,
      },
      {
        problemId: problem2.id,
        input: '10',
        output: '55',
        points: 30,
        isSample: false,
        orderNum: 3,
      },
      {
        problemId: problem2.id,
        input: '20',
        output: '6765',
        points: 30,
        isSample: false,
        orderNum: 4,
      },
    ],
  });

  console.log('✅ Test cases үүслээ');

  // Create contest
  const now = new Date();
  const startTime = new Date(now.getTime() + 3600000); // 1 hour from now
  const endTime = new Date(startTime.getTime() + 10800000); // 3 hours duration

  const contest = await prisma.contest.create({
    data: {
      title: 'Weekly Contest #1',
      description: '7 хоног бүрийн contest. Дасгал хийж сайжруулаарай!',
      startTime,
      endTime,
      duration: 180, // minutes
      isPublic: true,
      scoringType: 'IOI',
    },
  });

  console.log('✅ Contest үүслээ');

  // Add problems to contest
  const contestProblem1 = await prisma.contestProblem.create({
    data: {
      contestId: contest.id,
      problemId: problem1.id,
      order: 1,
      points: 100,
    },
  });

  const contestProblem2 = await prisma.contestProblem.create({
    data: {
      contestId: contest.id,
      problemId: problem2.id,
      order: 2,
      points: 100,
    },
  });

  console.log('✅ Problems contest-д нэмлээ');

  // Register users to contest
  await prisma.contestUser.createMany({
    data: [
      {
        contestId: contest.id,
        userId: user1.id,
      },
      {
        contestId: contest.id,
        userId: user2.id,
      },
    ],
  });

  console.log('✅ Users contest-д бүртгэлээ');

  console.log('\n🎉 Seeding амжилттай дууслаа!\n');
  console.log('Test accounts:');
  console.log('Admin: username=admin, password=password123');
  console.log('User 1: username=naranbat, password=password123');
  console.log('User 2: username=student1, password=password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
