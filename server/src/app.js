import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import careerRoutes from './routes/careerRoutes.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
      status: connected ? 'ok' : 'degraded',
      database: connected ? 'connected' : 'disconnected',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', careerRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Centralised error handler: internal details are logged, never sent to the client
  app.use((err, req, res, next) => {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'That value is already in use' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }

    const status = err.status || 500;
    if (status === 500) console.error(err);

    res.status(status).json({
      error: status === 500 ? 'Something went wrong' : err.message,
    });
  });

  return app;
}