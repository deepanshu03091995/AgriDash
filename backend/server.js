import app from './src/app.js';
import { connectDB } from './src/config/db.js';
import { config } from './src/config/env.js';
import logger from './src/config/logger.js';

const start = async () => {
  try {
    await connectDB();
    const server = app.listen(config.port, () => {
      logger.info(`AgriDash API listening on port ${config.port} (${config.nodeEnv})`);
    });

    const shutdown = (signal) => {
      logger.info(`${signal} received — shutting down gracefully`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('unhandledRejection', (err) => logger.error('Unhandled promise rejection', err));
  } catch (err) {
    logger.error('Failed to start server', err);
    process.exit(1);
  }
};

start();
