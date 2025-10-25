import { alpacaClient } from './services/alpaca-client';
import { dataService } from './services/data-service';
import { smaCrossoverStrategy } from './strategies/sma-crossover';
import { riskManager } from './risk-management/position-sizer';
import config from './config/config';
import logger, { tradeLogger } from './utils/logger';
import { formatCurrency, formatPercent } from './utils/helpers';

/**
 * Trading Bot State
 */
interface BotState {
  isRunning: boolean;
  lastCheckTime: Date | null;
  currentPosition: 'LONG' | 'SHORT' | 'NONE';
  tradesExecutedToday: number;
}

/**
 * Main Trading Bot Class
 * Orchestrates the entire trading workflow
 */
export class TradingBot {
  private state: BotState = {
    isRunning: false,
    lastCheckTime: null,
    currentPosition: 'NONE',
    tradesExecutedToday: 0,
  };

  private intervalId: NodeJS.Timeout | null = null;

  /**
   * Start the trading bot
   */
  async start(): Promise<void> {
    if (this.state.isRunning) {
      logger.warn('Bot is already running');
      return;
    }

    logger.info('Starting trading bot...', {
      symbol: config.trading.symbol,
      timeframe: config.trading.timeframe,
      checkInterval: `${config.trading.checkIntervalMs / 1000}s`,
      strategy: 'SMA Crossover',
      shortSMA: config.strategy.shortSmaPeriod,
      longSMA: config.strategy.longSmaPeriod,
    });

    this.state.isRunning = true;

    // Verify connection and log account info
    await this.initialize();

    // Run first check immediately
    await this.runTradingCycle();

    // Schedule periodic checks
    this.intervalId = setInterval(async () => {
      try {
        await this.runTradingCycle();
      } catch (error) {
        logger.error('Error in trading cycle', { error });
      }
    }, config.trading.checkIntervalMs);

    logger.info('Trading bot started successfully');
  }

  /**
   * Stop the trading bot
   */
  async stop(closePositions: boolean = false): Promise<void> {
    logger.info('Stopping trading bot...', { closePositions });

    this.state.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    if (closePositions) {
      logger.info('Closing all positions before shutdown...');
      try {
        await alpacaClient.closeAllPositions();
        logger.info('All positions closed');
      } catch (error) {
        logger.error('Failed to close positions', { error });
      }
    }

    logger.info('Trading bot stopped');
  }

  /**
   * Initialize bot - verify connection and log account status
   */
  private async initialize(): Promise<void> {
    try {
      const account = await alpacaClient.getAccount();

      logger.info('Bot initialized', {
        accountStatus: account.status,
        equity: formatCurrency(parseFloat(account.equity)),
        cash: formatCurrency(parseFloat(account.cash)),
        buyingPower: formatCurrency(parseFloat(account.buying_power)),
      });

      // Check current positions
      const positions = await alpacaClient.getPositions();
      const btcPosition = positions.find(p => p.symbol === config.trading.symbol);

      if (btcPosition) {
        this.state.currentPosition = 'LONG'; // Assume long for crypto
        logger.info('Existing position detected', {
          symbol: btcPosition.symbol,
          quantity: btcPosition.qty,
          avgPrice: formatCurrency(parseFloat(btcPosition.avg_entry_price)),
          currentPrice: formatCurrency(parseFloat(btcPosition.current_price)),
          pnl: formatCurrency(parseFloat(btcPosition.unrealized_pl)),
        });
      } else {
        this.state.currentPosition = 'NONE';
        logger.info('No existing position');
      }
    } catch (error) {
      logger.error('Failed to initialize bot', { error });
      throw error;
    }
  }

  /**
   * Main trading cycle
   */
  private async runTradingCycle(): Promise<void> {
    const startTime = new Date();
    this.state.lastCheckTime = startTime;

    logger.info('Running trading cycle...', {
      timestamp: startTime.toISOString(),
      currentPosition: this.state.currentPosition,
    });

    try {
      // 1. Get account info
      const account = await alpacaClient.getAccount();
      const equity = parseFloat(account.equity);

      // 2. Get current price
      const currentPrice = await dataService.getLatestPrice(config.trading.symbol);
      logger.info('Current market data', {
        symbol: config.trading.symbol,
        price: formatCurrency(currentPrice),
      });

      // 3. Get historical bars for strategy
      const requiredBars = smaCrossoverStrategy.getRequiredBars();
      const bars = await dataService.getRecentBars(
        config.trading.symbol,
        config.trading.timeframe as any,
        requiredBars
      );

      logger.debug(`Retrieved ${bars.length} bars for analysis`);

      // 4. Run strategy analysis
      const analysis = smaCrossoverStrategy.analyze(bars);

      logger.info('Strategy analysis', {
        signal: analysis.signal,
        shortSMA: analysis.shortSMA,
        longSMA: analysis.longSMA,
        currentPrice: formatCurrency(analysis.currentPrice),
        crossover: analysis.crossover,
        confidence: analysis.confidence,
        reason: analysis.reason,
      });

      // 5. Check current position and risk levels
      const currentPosition = await alpacaClient.getPosition(config.trading.symbol);

      if (currentPosition) {
        await this.manageExistingPosition(currentPosition, currentPrice, analysis.signal);
      } else {
        await this.handleNewPosition(equity, currentPrice, analysis);
      }

      // 6. Log summary
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      logger.info('Trading cycle completed', {
        duration: `${duration}ms`,
        nextCheck: new Date(Date.now() + config.trading.checkIntervalMs).toISOString(),
        remainingTrades: riskManager.getRemainingTrades(),
      });
    } catch (error) {
      logger.error('Error in trading cycle', { error });
    }
  }

  /**
   * Manage existing position
   */
  private async manageExistingPosition(
    position: any,
    currentPrice: number,
    signal: 'BUY' | 'SELL' | 'HOLD'
  ): Promise<void> {
    const qty = parseFloat(position.qty);
    const avgPrice = parseFloat(position.avg_entry_price);
    const unrealizedPnL = parseFloat(position.unrealized_pl);
    const unrealizedPnLPercent = parseFloat(position.unrealized_plpc) * 100;

    logger.info('Managing existing position', {
      quantity: qty,
      avgEntryPrice: formatCurrency(avgPrice),
      currentPrice: formatCurrency(currentPrice),
      pnl: formatCurrency(unrealizedPnL),
      pnlPercent: formatPercent(unrealizedPnLPercent / 100),
    });

    // Log position update
    tradeLogger.position(
      config.trading.symbol,
      qty,
      avgPrice,
      currentPrice,
      unrealizedPnL
    );

    // Check risk levels (stop-loss and take-profit)
    const { shouldClose, reason } = riskManager.shouldClosePosition(
      currentPrice,
      avgPrice,
      'BUY' // Assume long position for crypto
    );

    if (shouldClose) {
      logger.warn('Risk level triggered, closing position', { reason });
      await this.closePosition(qty, currentPrice, reason);
      return;
    }

    // Check if strategy signals exit
    if (signal === 'SELL') {
      logger.info('Strategy signals SELL, closing position');
      await this.closePosition(qty, currentPrice, 'Strategy signal: Death Cross');
      return;
    }

    logger.info('Holding position', { reason: 'No exit signal' });
  }

  /**
   * Handle opening a new position
   */
  private async handleNewPosition(
    equity: number,
    currentPrice: number,
    analysis: any
  ): Promise<void> {
    // Only open position on BUY signal
    if (analysis.signal !== 'BUY') {
      logger.debug('No BUY signal, waiting...', {
        signal: analysis.signal,
        reason: analysis.reason,
      });
      return;
    }

    logger.info('BUY signal detected, calculating position size...');

    // Calculate position size
    const positionSize = riskManager.calculatePositionSize(equity, currentPrice, 'BUY');

    if (!positionSize.shouldTrade) {
      logger.warn('Cannot open position', { reason: positionSize.reason });
      return;
    }

    // Execute buy order
    await this.openPosition(positionSize.quantity, currentPrice, analysis.reason);
  }

  /**
   * Open a new position (BUY)
   */
  private async openPosition(
    quantity: number,
    price: number,
    reason: string
  ): Promise<void> {
    try {
      logger.info('Opening BUY position', {
        symbol: config.trading.symbol,
        quantity,
        estimatedPrice: formatCurrency(price),
        estimatedValue: formatCurrency(quantity * price),
        reason,
      });

      const order = await alpacaClient.buy(config.trading.symbol, quantity);

      // Record trade
      riskManager.recordTrade();
      this.state.currentPosition = 'LONG';
      this.state.tradesExecutedToday++;

      tradeLogger.buy(config.trading.symbol, quantity, price, reason);

      logger.info('BUY order placed successfully', {
        orderId: order.id,
        status: order.status,
      });
    } catch (error) {
      logger.error('Failed to open position', { error });
      throw error;
    }
  }

  /**
   * Close existing position (SELL)
   */
  private async closePosition(
    quantity: number,
    price: number,
    reason: string
  ): Promise<void> {
    try {
      logger.info('Closing position', {
        symbol: config.trading.symbol,
        quantity,
        estimatedPrice: formatCurrency(price),
        estimatedValue: formatCurrency(quantity * price),
        reason,
      });

      const order = await alpacaClient.sell(config.trading.symbol, quantity);

      // Record trade
      riskManager.recordTrade();
      this.state.currentPosition = 'NONE';
      this.state.tradesExecutedToday++;

      tradeLogger.sell(config.trading.symbol, quantity, price, reason);

      logger.info('SELL order placed successfully', {
        orderId: order.id,
        status: order.status,
      });
    } catch (error) {
      logger.error('Failed to close position', { error });
      throw error;
    }
  }

  /**
   * Get bot state
   */
  getState(): BotState {
    return { ...this.state };
  }
}

// Export singleton instance
export const tradingBot = new TradingBot();
export default tradingBot;
