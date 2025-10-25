/**
 * Main Entry Point
 * Starts the trading bot and handles graceful shutdown
 */

import { tradingBot } from './bot';
import logger from './utils/logger';
import config from './config/config';

/**
 * Main function
 */
async function main() {
  console.log('');
  console.log('='.repeat(70));
  console.log('  ALPACA BITCOIN PAPER TRADING BOT');
  console.log('='.repeat(70));
  console.log('');
  console.log(`  Symbol:           ${config.trading.symbol}`);
  console.log(`  Timeframe:        ${config.trading.timeframe}`);
  console.log(`  Check Interval:   ${config.trading.checkIntervalMs / 1000}s (${config.trading.checkIntervalMs / 60000} minutes)`);
  console.log(`  Strategy:         SMA Crossover (${config.strategy.shortSmaPeriod}/${config.strategy.longSmaPeriod})`);
  console.log(`  Max Position:     ${config.risk.maxPositionSizePercent}% of portfolio`);
  console.log(`  Stop Loss:        ${config.risk.stopLossPercent}%`);
  console.log(`  Take Profit:      ${config.risk.takeProfitPercent}%`);
  console.log(`  Max Trades/Day:   ${config.risk.maxTradesPerDay}`);
  console.log(`  Paper Trading:    ${config.alpaca.paper ? 'YES' : 'NO'}`);
  console.log(`  Environment:      ${config.env}`);
  console.log('');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Start the bot
    await tradingBot.start();

    console.log('');
    console.log('Bot is now running! Press Ctrl+C to stop.');
    console.log('Logs are being written to the logs/ directory.');
    console.log('');
  } catch (error: any) {
    logger.error('Failed to start bot', { error: error.message });
    console.error('');
    console.error('Failed to start bot:', error.message);
    console.error('');
    console.error('Please check:');
    console.error('  1. Your .env file has valid Alpaca API credentials');
    console.error('  2. You have an active internet connection');
    console.error('  3. Alpaca services are operational');
    console.error('');
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
async function shutdown(signal: string) {
  console.log('');
  logger.info(`Received ${signal}, shutting down gracefully...`);
  console.log(`Received ${signal}, shutting down gracefully...`);

  try {
    // Ask user if they want to close positions
    // For now, we'll NOT close positions automatically on shutdown
    // You can change this to 'true' if you want auto-close behavior
    const closePositions = false;

    await tradingBot.stop(closePositions);

    console.log('Shutdown complete. Goodbye!');
    logger.info('Shutdown complete');

    process.exit(0);
  } catch (error: any) {
    logger.error('Error during shutdown', { error: error.message });
    console.error('Error during shutdown:', error.message);
    process.exit(1);
  }
}

/**
 * Setup shutdown handlers
 */
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

/**
 * Handle uncaught exceptions
 */
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message, stack: error.stack });
  console.error('Uncaught exception:', error);
  shutdown('uncaughtException');
});

/**
 * Handle unhandled promise rejections
 */
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled promise rejection', { reason, promise });
  console.error('Unhandled promise rejection:', reason);
  shutdown('unhandledRejection');
});

// Start the bot
main();
