import prisma from '../../config/database';
import logger from '../../config/logger';
import { CompilerService } from './compiler.service';
import { SubmissionStatus } from '@prisma/client';
import { io } from '../../index';

export async function judgeSubmission(submissionId: string) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      problem: {
        include: {
          testCases: {
            orderBy: {
              orderNum: 'asc',
            },
          },
        },
      },
      contest: true,
    },
  });

  if (!submission) {
    logger.error(`Submission ${submissionId} олдсонгүй`);
    return;
  }

  // Update status to JUDGING
  await prisma.submission.update({
    where: { id: submissionId },
    data: { status: 'JUDGING' },
  });

  // Emit real-time update
  io.to(`contest-${submission.contestId}`).emit('submission-update', {
    submissionId,
    status: 'JUDGING',
  });

  const compiler = new CompilerService();

  // Compile the code
  const compileResult = await compiler.compile(submission.code, submission.language);

  if (!compileResult.success) {
    await prisma.submission.update({
      where: { id: submissionId },
      data: {
        status: 'COMPILE_ERROR',
        compileError: compileResult.error,
      },
    });

    io.to(`contest-${submission.contestId}`).emit('submission-update', {
      submissionId,
      status: 'COMPILE_ERROR',
    });

    return;
  }

  // Run test cases
  const testCases = submission.problem.testCases;
  let totalScore = 0;
  let maxTimeUsed = 0;
  let maxMemoryUsed = 0;
  let overallStatus: SubmissionStatus = 'ACCEPTED';

  for (const testCase of testCases) {
    const result = await compiler.execute(
      compileResult.executablePath!,
      submission.language,
      testCase.input,
      submission.problem.timeLimit,
      submission.problem.memoryLimit
    );

    maxTimeUsed = Math.max(maxTimeUsed, result.timeUsed);
    maxMemoryUsed = Math.max(maxMemoryUsed, result.memoryUsed);

    let testStatus: SubmissionStatus = result.status;
    let points = 0;

    if (result.success && result.output === testCase.output.trim()) {
      testStatus = 'ACCEPTED';
      points = testCase.points;
      totalScore += points;
    } else if (result.success) {
      testStatus = 'WRONG_ANSWER';
      overallStatus = 'WRONG_ANSWER';
    } else {
      overallStatus = result.status;
    }

    // Save test case result
    await prisma.testCaseResult.create({
      data: {
        submissionId,
        testCaseId: testCase.id,
        status: testStatus,
        timeUsed: result.timeUsed,
        memoryUsed: result.memoryUsed,
        points,
      },
    });

    // Emit progress update
    io.to(`contest-${submission.contestId}`).emit('test-case-update', {
      submissionId,
      testCaseId: testCase.id,
      status: testStatus,
    });

    // Stop if any test fails (for ICPC mode)
    if (submission.contest.scoringType === 'ICPC' && testStatus !== 'ACCEPTED') {
      overallStatus = testStatus;
      break;
    }
  }

  // Calculate total points based on problem
  const totalPoints = testCases.reduce((sum, tc) => sum + tc.points, 0);

  // Update submission with final results
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status: overallStatus,
      score: totalScore,
      totalPoints,
      timeUsed: maxTimeUsed,
      memoryUsed: maxMemoryUsed,
    },
  });

  // Update contest user score
  await updateContestScore(submission.userId, submission.contestId);

  // Cleanup
  await compiler.cleanup(compileResult.executablePath!);

  // Emit final update
  io.to(`contest-${submission.contestId}`).emit('submission-complete', {
    submissionId,
    status: overallStatus,
    score: totalScore,
    totalPoints,
  });

  logger.info(`Submission ${submissionId} judging хийгдлээ: ${overallStatus}`);
}

async function updateContestScore(userId: string, contestId: string) {
  // Get all submissions for this user in this contest
  const submissions = await prisma.submission.findMany({
    where: {
      userId,
      contestId,
    },
    include: {
      problem: true,
    },
  });

  // Group by problem and get best score
  const problemScores = new Map<string, number>();

  submissions.forEach((sub) => {
    const currentBest = problemScores.get(sub.problemId) || 0;
    problemScores.set(sub.problemId, Math.max(currentBest, sub.score));
  });

  const totalScore = Array.from(problemScores.values()).reduce(
    (sum, score) => sum + score,
    0
  );

  // Update contest user
  await prisma.contestUser.upsert({
    where: {
      contestId_userId: {
        contestId,
        userId,
      },
    },
    update: {
      score: totalScore,
    },
    create: {
      contestId,
      userId,
      score: totalScore,
    },
  });

  // Update leaderboard ranks
  await updateLeaderboardRanks(contestId);
}

async function updateLeaderboardRanks(contestId: string) {
  const standings = await prisma.contestUser.findMany({
    where: { contestId },
    orderBy: [{ score: 'desc' }, { penalty: 'asc' }],
  });

  for (let i = 0; i < standings.length; i++) {
    await prisma.contestUser.update({
      where: { id: standings[i].id },
      data: { rank: i + 1 },
    });
  }
}
