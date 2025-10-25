import dotenv from 'dotenv';
import { validateEnvVars, parseEnvNumber, parseEnvInt } from '../utils/helpers';

// Load environment variables from .env file
dotenv.config();

// Validate required environment variables
validateEnvVars([
  'ALPACA_API_KEY',
  'ALPACA_API_SECRET',
  'ALPACA_BASE_URL',
]);

/**
 * Application configuration
 * All settings are loaded from environment variables with sensible defaults
 */
export const config = {
  // Alpaca API Configuration
  alpaca: {
    keyId: process.env.ALPACA_API_KEY as string,
    secretKey: process.env.ALPACA_API_SECRET as string,
    baseUrl: process.env.ALPACA_BASE_URL as string,
    paper: process.env.ALPACA_BASE_URL?.includes('paper') || true,
  },

  // Trading Configuration
  trading: {
    symbol: process.env.SYMBOL || 'BTC/USD',
    timeframe: process.env.TIMEFRAME || '5Min',
    checkIntervalMs: parseEnvInt(process.env.CHECK_INTERVAL_MS, 300000), // 5 minutes default
  },

  // Strategy Parameters (SMA Crossover)
  strategy: {
    shortSmaPeriod: parseEnvInt(process.env.SHORT_SMA_PERIOD, 9),
    longSmaPeriod: parseEnvInt(process.env.LONG_SMA_PERIOD, 21),
  },

  // Risk Management
  risk: {
    maxPositionSizePercent: parseEnvNumber(process.env.MAX_POSITION_SIZE_PERCENT, 10),
    stopLossPercent: parseEnvNumber(process.env.STOP_LOSS_PERCENT, 2),
    takeProfitPercent: parseEnvNumber(process.env.TAKE_PROFIT_PERCENT, 5),
    maxTradesPerDay: parseEnvInt(process.env.MAX_TRADES_PER_DAY, 5),
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },

  // Backtesting
  backtesting: {
    startDate: process.env.BACKTEST_START_DATE || '2023-01-01',
    endDate: process.env.BACKTEST_END_DATE || '2025-01-01',
    startingCapital: parseEnvNumber(process.env.BACKTEST_STARTING_CAPITAL, 10000),
    tradingFeePercent: parseEnvNumber(process.env.BACKTEST_TRADING_FEE_PERCENT, 0.1),
  },

  // Environment
  env: process.env.NODE_ENV || 'development',
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',
};

/**
 * Validate configuration values
 */
export function validateConfig(): void {
  const errors: string[] = [];

  // Validate SMA periods
  if (config.strategy.shortSmaPeriod >= config.strategy.longSmaPeriod) {
    errors.push('SHORT_SMA_PERIOD must be less than LONG_SMA_PERIOD');
  }

  if (config.strategy.shortSmaPeriod < 2) {
    errors.push('SHORT_SMA_PERIOD must be at least 2');
  }

  if (config.strategy.longSmaPeriod < 3) {
    errors.push('LONG_SMA_PERIOD must be at least 3');
  }

  // Validate risk parameters
  if (config.risk.maxPositionSizePercent <= 0 || config.risk.maxPositionSizePercent > 100) {
    errors.push('MAX_POSITION_SIZE_PERCENT must be between 0 and 100');
  }

  if (config.risk.stopLossPercent <= 0 || config.risk.stopLossPercent > 100) {
    errors.push('STOP_LOSS_PERCENT must be between 0 and 100');
  }

  if (config.risk.takeProfitPercent <= 0 || config.risk.takeProfitPercent > 1000) {
    errors.push('TAKE_PROFIT_PERCENT must be between 0 and 1000');
  }

  if (config.risk.maxTradesPerDay < 1) {
    errors.push('MAX_TRADES_PER_DAY must be at least 1');
  }

  // Validate check interval
  if (config.trading.checkIntervalMs < 60000) { // Minimum 1 minute
    errors.push('CHECK_INTERVAL_MS must be at least 60000 (1 minute)');
  }

  // Throw error if validation fails
  if (errors.length > 0) {
    throw new Error(
      'Configuration validation failed:\n' +
      errors.map(err => `  - ${err}`).join('\n')
    );
  }
}

// Run validation on import
validateConfig();

export default config;
