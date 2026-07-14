import 'dotenv/config';
import app from './app';
import { logger } from './utils/logger';


const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  logger.info(`🚀 HR Helpdesk API running on port ${PORT}`);
  logger.info(`📖 Swagger docs: http://localhost:${PORT}/api-docs`);
  logger.info(`🏥 Health check: http://localhost:${PORT}/health`);
});

// Handle unhandled rejections
process.on('unhandledRejection', (reason: Error) => {
  logger.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});
