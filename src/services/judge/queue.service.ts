import Queue from 'bull';
import logger from '../../config/logger';
import { judgeSubmission } from './judge.service';

export const judgeQueue = new Queue('judge-queue', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  settings: {
    maxStalledCount: 1,
    stalledInterval: 30000,
  },
});

judgeQueue.process(
  parseInt(process.env.JUDGE_MAX_CONCURRENT || '5'),
  async (job) => {
    const { submissionId } = job.data;
    
    logger.info(`Processing submission: ${submissionId}`);
    
    try {
      await judgeSubmission(submissionId);
      logger.info(`Completed submission: ${submissionId}`);
    } catch (error) {
      logger.error(`Failed to judge submission ${submissionId}:`, error);
      throw error;
    }
  }
);

judgeQueue.on('completed', (job) => {
  logger.info(`Job ${job.id} completed`);
});

judgeQueue.on('failed', (job, err) => {
  logger.error(`Job ${job?.id} failed:`, err);
});

judgeQueue.on('stalled', (job) => {
  logger.warn(`Job ${job.id} stalled`);
});

export const addToJudgeQueue = async (submissionId: string) => {
  await judgeQueue.add(
    { submissionId },
    {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      timeout: parseInt(process.env.JUDGE_TIMEOUT || '30000'),
    }
  );
};
