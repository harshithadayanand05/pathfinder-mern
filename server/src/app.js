import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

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

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Centralised error handler: never send internal error details to the client
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    console.error(err);
    res.status(status).json({
      error: status === 500 ? 'Something went wrong' : err.message,
    });
  });

  return app;
}