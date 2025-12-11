import { Response } from 'express';
import { body } from 'express-validator';
import prisma from '../config/database';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { addToJudgeQueue } from '../services/judge/queue.service';

export const submitCodeValidation = [
  body('contestId').isUUID().withMessage('Contest ID буруу байна'),
  body('problemId').isUUID().withMessage('Problem ID буруу байна'),
  body('code').trim().notEmpty().withMessage('Код оруулна уу'),
  body('language')
    .isIn(['CPP', 'JAVA', 'C', 'PYTHON'])
    .withMessage('Дэмжигдсэн хэл оруулна уу'),
];

export const submitCode = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { contestId, problemId, code, language } = req.body;
  const userId = req.user!.id;

  // Check if contest exists and is active
  const contest = await prisma.contest.findUnique({
    where: { id: contestId },
  });

  if (!contest) {
    throw new AppError('Contest олдсонгүй', 404);
  }

  const now = new Date();
  if (now < contest.startTime) {
    throw new AppError('Contest хараахан эхлээгүй байна', 400);
  }

  if (now > contest.endTime) {
    throw new AppError('Contest дууссан байна', 400);
  }

  // Check if user is registered
  const registration = await prisma.contestUser.findUnique({
    where: {
      contestId_userId: {
        contestId,
        userId,
      },
    },
  });

  if (!registration) {
    throw new AppError('Та contest-д бүртгүүлээгүй байна', 403);
  }

  // Check if problem is in contest
  const contestProblem = await prisma.contestProblem.findFirst({
    where: {
      contestId,
      problemId,
    },
    include: {
      problem: true,
    },
  });

  if (!contestProblem) {
    throw new AppError('Энэ бодлого contest-д байхгүй байна', 404);
  }

  // Create submission
  const submission = await prisma.submission.create({
    data: {
      userId,
      contestId,
      problemId,
      code,
      language,
      totalPoints: contestProblem.points,
    },
    include: {
      problem: {
        select: {
          id: true,
          title: true,
        },
      },
      user: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });

  // Add to judge queue
  await addToJudgeQueue(submission.id);

  res.status(201).json({
    message: 'Код амжилттай илгээгдлээ',
    submission: {
      id: submission.id,
      status: submission.status,
      problemTitle: submission.problem.title,
      language: submission.language,
      submittedAt: submission.submittedAt,
    },
  });
});

export const getSubmissions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { contestId, problemId, userId } = req.query;

  const where: any = {};

  if (contestId) where.contestId = contestId as string;
  if (problemId) where.problemId = problemId as string;
  if (userId) {
    where.userId = userId as string;
  } else {
    // If not admin, only show own submissions
    if (req.user!.role !== 'ADMIN') {
      where.userId = req.user!.id;
    }
  }

  const submissions = await prisma.submission.findMany({
    where,
    include: {
      problem: {
        select: {
          id: true,
          title: true,
        },
      },
      user: {
        select: {
          id: true,
          username: true,
        },
      },
    },
    orderBy: {
      submittedAt: 'desc',
    },
    take: 50,
  });

  res.json({ submissions });
});

export const getSubmissionById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      problem: {
        select: {
          id: true,
          title: true,
          timeLimit: true,
          memoryLimit: true,
        },
      },
      user: {
        select: {
          id: true,
          username: true,
        },
      },
      results: {
        include: {
          testCase: {
            select: {
              id: true,
              orderNum: true,
              isSample: true,
            },
          },
        },
        orderBy: {
          testCase: {
            orderNum: 'asc',
          },
        },
      },
    },
  });

  if (!submission) {
    throw new AppError('Submission олдсонгүй', 404);
  }

  // Check permissions
  if (req.user!.role !== 'ADMIN' && submission.userId !== req.user!.id) {
    throw new AppError('Хандах эрх байхгүй', 403);
  }

  res.json({ submission });
});

export const getSubmissionCode = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const submission = await prisma.submission.findUnique({
    where: { id },
    select: {
      id: true,
      code: true,
      language: true,
      userId: true,
    },
  });

  if (!submission) {
    throw new AppError('Submission олдсонгүй', 404);
  }

  // Check permissions
  if (req.user!.role !== 'ADMIN' && submission.userId !== req.user!.id) {
    throw new AppError('Хандах эрх байхгүй', 403);
  }

  res.json({
    code: submission.code,
    language: submission.language,
  });
});
