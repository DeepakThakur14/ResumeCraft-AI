import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { testDatabaseConnection } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import pdfRoutes from './routes/pdfRoutes.js';
import validationRoutes from './routes/validationRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = env.clientUrl.split(',').map((u) => u.trim()).filter(Boolean);
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  app.get('/api/health', async (req, res) => {
    let dbConnected = false;
    try {
      dbConnected = await testDatabaseConnection();
    } catch {
      dbConnected = false;
    }
    res.json({
      status: 'ok',
      service: 'resumecraft-ai-backend',
      database: dbConnected ? 'connected' : 'disconnected',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/resumes', resumeRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/pdf', pdfRoutes);
  app.use('/api/validation', validationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
