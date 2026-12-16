import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { servicesRouter } from './routes/services.js';
import { incidentsRouter } from './routes/incidents.js';
import { seedRouter } from './routes/seed.js';

/**
 * Create and configure the Express application instance.
 */
export function createApp({ corsOrigin = '*' } = {}) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const dbStateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    res.json({
      status: 'ok',
      service: 'pulsemap-backend',
      database: dbStateMap[mongoose.connection.readyState] || 'unknown',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/services', servicesRouter);
  app.use('/api/incidents', incidentsRouter);
  app.use('/api/seed', seedRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
