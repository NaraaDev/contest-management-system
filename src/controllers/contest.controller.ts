import { Response } from 'express';
import { body } from 'express-validator';
import prisma from '../config/database';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const createContestValidation = [
  body('title').trim().notEmpty().withMessage('Гарчиг оруулна уу'),
  body('startTime').isISO8601().withMessage('Эхлэх цаг буруу байна'),
  body('endTime').isISO8601().withMessage('Дуусах цаг буруу байна'),
  body('duration').isInt({ min: 1 }).withMessage('Үргэлжлэх хугацаа оруулна уу'),
];

export const createContest = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { title, description, startTime, endTime, duration, isPublic, scoringType } = req.body;

  const contest = await prisma.contest.create({
    data: {
      title,
      description,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      duration,
      isPublic: isPublic || false,
      scoringType: scoringType || 'IOI',
    },
  });

  res.status(201).json({
    message: 'Contest амжилттай үүслээ',
    contest,
  });
});

export const getContests = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { isPublic, upcoming } = req.query;

  const where: any = {};

  if (isPublic !== undefined) {
    where.isPublic = isPublic === 'true';
  }

  if (upcoming === 'true') {
    where.startTime = {
      gte: new Date(),
    };
  }

  const contests = await prisma.contest.findMany({
    where,
    include: {
      problems: {
        include: {
          problem: {
            select: {
              id: true,
              title: true,
              difficulty: true,
            },
          },
        },
      },
      _count: {
        select: {
          contestUsers: true,
          submissions: true,
        },
      },
    },
    orderBy: {
      startTime: 'desc',
    },
  });

  res.json({ contests });
});

export const getContestById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const contest = await prisma.contest.findUnique({
    where: { id },
    include: {
      problems: {
        include: {
          problem: {
            select: {
              id: true,
              title: true,
              description: true,
              inputFormat: true,
              outputFormat: true,
              constraints: true,
              timeLimit: true,
              memoryLimit: true,
              difficulty: true,
            },
          },
          subtasks: {
            orderBy: {
              subtaskNumber: 'asc',
            },
          },
        },
        orderBy: {
          order: 'asc',
        },
      },
      _count: {
        select: {
          contestUsers: true,
          submissions: true,
        },
      },
    },
  });

  if (!contest) {
    throw new AppError('Contest олдсонгүй', 404);
  }

  res.json({ contest });
});

export const registerForContest = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const contest = await prisma.contest.findUnique({
    where: { id },
  });

  if (!contest) {
    throw new AppError('Contest олдсонгүй', 404);
  }

  const existingRegistration = await prisma.contestUser.findUnique({
    where: {
      contestId_userId: {
        contestId: id,
        userId,
      },
    },
  });

  if (existingRegistration) {
    throw new AppError('Та аль хэдийн бүртгүүлсэн байна', 400);
  }

  const registration = await prisma.contestUser.create({
    data: {
      contestId: id,
      userId,
    },
  });

  res.status(201).json({
    message: 'Амжилттай бүртгүүллээ',
    registration,
  });
});

export const getLeaderboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const leaderboard = await prisma.contestUser.findMany({
    where: { contestId: id },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          fullName: true,
        },
      },
    },
    orderBy: [
      { score: 'desc' },
      { penalty: 'asc' },
    ],
  });

  res.json({ leaderboard });
});
