import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';
import { imageProviderStatus } from './services/gemini.js';

async function main() {
  await connectDatabase();

  const app = createApp();
  const server = app.listen(env.port, () => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : env.port;

    logger.info(
      {
        port,
        environment: env.nodeEnv,
        ai: imageProviderStatus(),
        uploads: env.uploadDir,
      },
      `ThumbForge AI API listening on http://localhost:${port}`,
    );
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down');

    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });

    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch(async (error) => {
  logger.error({ err: error }, 'Failed to start ThumbForge AI API');
  await disconnectDatabase();
  process.exit(1);
});
