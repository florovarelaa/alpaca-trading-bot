import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

const logDir = path.join(process.cwd(), 'logs');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Console format (more readable for development)
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      msg += ` ${JSON.stringify(meta, null, 2)}`;
    }
    return msg;
  })
);

// Create the logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  transports: [
    // Console transport
    new winston.transports.Console({
      format: consoleFormat,
    }),

    // General log file (all logs)
    new DailyRotateFile({
      filename: path.join(logDir, 'bot-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
      level: 'info',
    }),

    // Error log file (errors only)
    new DailyRotateFile({
      filename: path.join(logDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
      level: 'error',
    }),

    // Trade log file (important trading events)
    new DailyRotateFile({
      filename: path.join(logDir, 'trades-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '90d',
      level: 'info',
    }),
  ],
});

// Create specialized loggers for different purposes
export const tradeLogger = {
  buy: (symbol: string, quantity: number, price: number, reason?: string) => {
    const logMessage = {
      action: 'BUY',
      symbol,
      quantity,
      price,
      total: quantity * price,
      reason: reason || 'Strategy signal',
      timestamp: new Date().toISOString(),
    };
    logger.info('Trade executed', logMessage);
  },

  sell: (symbol: string, quantity: number, price: number, reason?: string) => {
    const logMessage = {
      action: 'SELL',
      symbol,
      quantity,
      price,
      total: quantity * price,
      reason: reason || 'Strategy signal',
      timestamp: new Date().toISOString(),
    };
    logger.info('Trade executed', logMessage);
  },

  signal: (type: 'BUY' | 'SELL' | 'HOLD', symbol: string, indicators?: Record<string, any>) => {
    const logMessage = {
      signalType: type,
      symbol,
      indicators,
      timestamp: new Date().toISOString(),
    };
    logger.info('Trading signal generated', logMessage);
  },

  position: (symbol: string, quantity: number, avgPrice: number, currentPrice: number, pnl: number) => {
    const logMessage = {
      symbol,
      quantity,
      avgPrice,
      currentPrice,
      pnl,
      pnlPercent: ((pnl / (quantity * avgPrice)) * 100).toFixed(2),
      timestamp: new Date().toISOString(),
    };
    logger.info('Position update', logMessage);
  },
};

// Export default logger
export default logger;
