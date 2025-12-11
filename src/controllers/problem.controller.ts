import { Response } from 'express';
import { body } from 'express-validator';
import prisma from '../config/database';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const createProblemValidation = [
  body('title').trim().notEmpty().withMessage('Гарчиг оруулна уу'),
  body('description').trim().notEmpty().withMessage('Тайлбар оруулна уу'),
  body('inputFormat').trim().notEmpty().withMessage('Оролтын форматыг оруулна уу'),
  body('outputFormat').trim().notEmpty().withMessage('Гаралтын форматыг оруулна уу'),
  body('timeLimit').isInt({ min: 100 }).withMessage('Хугацааны хязгаар (ms) оруулна уу'),
  body('memoryLimit').isInt({ min: 1 }).withMessage('Санах ойн хязгаар (MB) оруулна уу'),
];

export const createProblem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    title,
    description,
    inputFormat,
    outputFormat,
    constraints,
    timeLimit,
    memoryLimit,
    difficulty,
  } = req.body;

  const problem = await prisma.problem.create({
    data: {
      title,
      description,
      inputFormat,
      outputFormat,
      constraints: constraints || '',
      timeLimit,
      memoryLimit,
      difficulty,
    },
  });

  res.status(201).json({
    message: 'Бодлого амжилттай үүслээ',
    problem,
  });
});

export const getProblems = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { difficulty } = req.query;

  const where: any = {};

  if (difficulty) {
    where.difficulty = difficulty;
  }

  const problems = await prisma.problem.findMany({
    where,
    select: {
      id: true,
      title: true,
      difficulty: true,
      timeLimit: true,
      memoryLimit: true,
      createdAt: true,
      _count: {
        select: {
          submissions: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  res.json({ problems });
});

export const getProblemById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const problem = await prisma.problem.findUnique({
    where: { id },
    include: {
      testCases: {
        where: {
          isSample: true,
        },
        select: {
          id: true,
          input: true,
          output: true,
          isSample: true,
        },
      },
    },
  });

  if (!problem) {
    throw new AppError('Бодлого олдсонгүй', 404);
  }

  res.json({ problem });
});

export const addProblemToContest = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { contestId, problemId, order, points, subtasks } = req.body;

  const contest = await prisma.contest.findUnique({
    where: { id: contestId },
  });

  if (!contest) {
    throw new AppError('Contest олдсонгүй', 404);
  }

  const problem = await prisma.problem.findUnique({
    where: { id: problemId },
  });

  if (!problem) {
    throw new AppError('Бодлого олдсонгүй', 404);
  }

  const contestProblem = await prisma.contestProblem.create({
    data: {
      contestId,
      problemId,
      order,
      points: points || 100,
      subtasks: subtasks
        ? {
            create: subtasks.map((st: any) => ({
              subtaskNumber: st.subtaskNumber,
              points: st.points,
            })),
          }
        : undefined,
    },
    include: {
      subtasks: true,
    },
  });

  res.status(201).json({
    message: 'Бодлого contest-д амжилттай нэмлээ',
    contestProblem,
  });
});

export const createTestCase = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { problemId, subtaskId, input, output, points, isSample, orderNum } = req.body;

  const problem = await prisma.problem.findUnique({
    where: { id: problemId },
  });

  if (!problem) {
    throw new AppError('Бодлого олдсонгүй', 404);
  }

  const testCase = await prisma.testCase.create({
    data: {
      problemId,
      subtaskId: subtaskId || null,
      input,
      output,
      points: points || 0,
      isSample: isSample || false,
      orderNum,
    },
  });

  res.status(201).json({
    message: 'Test case амжилттай үүслээ',
    testCase,
  });
});
