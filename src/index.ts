import express, { Application } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import http from 'http';

import logger from './config/logger';
import { connectRedis } from './config/redis';
import { errorHandler } from './middleware/errorHandler';

// Import routes (we'll create these next)
import authRoutes from './routes/auth.routes';
import contestRoutes from './routes/contest.routes';
import problemRoutes from './routes/problem.routes';
import submissionRoutes from './routes/submission.routes';

dotenv.config();

const app: Application = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Make io accessible in routes
app.set('io', io);

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/submissions', submissionRoutes);

// Error handler (should be last)
app.use(errorHandler);

// Socket.IO connection
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('join-contest', (contestId: string) => {
    socket.join(`contest-${contestId}`);
    logger.info(`Socket ${socket.id} joined contest ${contestId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to Redis
    await connectRedis();
    logger.info('Redis холбогдлоо');

    // Start server
    server.listen(PORT, () => {
      logger.info(`Server ${PORT} порт дээр ажиллаж байна`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error('Server эхлүүлэхэд алдаа гарлаа:', error);
    process.exit(1);
  }
};

startServer();

export { io };
export default app;
