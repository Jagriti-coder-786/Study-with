import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import goalRoutes from './routes/goal.routes.js';
import subjectRoutes from './routes/subject.routes.js';
import taskRoutes from './routes/task.routes.js';
import sessionRoutes from './routes/session.routes.js';
import roomRoutes from './routes/room.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import friendsRoutes from './routes/friends.routes.js';
import gamificationRoutes from './routes/gamification.routes.js';
import examRoutes from './routes/exam.routes.js';
import musicRoutes from './routes/music.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      if (env.NODE_ENV !== 'test') {
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
      }
    });
    next();
  });

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/api/v1/health', (req, res) => {
    res.status(200).json({
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/goals', goalRoutes);
  app.use('/api/v1/subjects', subjectRoutes);
  app.use('/api/v1/tasks', taskRoutes);
  app.use('/api/v1/sessions', sessionRoutes);
  app.use('/api/v1/rooms', roomRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/friends', friendsRoutes);
  app.use('/api/v1/exams', examRoutes);
  app.use('/api/v1/music', musicRoutes);
  app.use('/api/v1', gamificationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
