import config from '../config/config';
import logger from '../utils/logger';
import { formatCurrency, formatPercent, roundTo } from '../utils/helpers';

/**
 * Position sizing decision
 */
export interface PositionSize {
  shouldTrade: boolean;
  quantity: number;
  reason: string;
  accountEquity: number;
  positionValue: number;
  positionPercent: number;
}

/**
 * Stop loss and take profit levels
 */
export interface RiskLevels {
  stopLoss: number;
  takeProfit: number;
  stopLossPercent: number;
  takeProfitPercent: number;
}

/**
 * Trade limits tracking
 */
interface TradeLimits {
  tradesExecutedToday: number;
  lastResetDate: string;
}

/**
 * Risk Manager and Position Sizer
 *
 * Handles:
 * - Position sizing based on account balance
 * - Risk management (stop-loss, take-profit)
 * - Trade limits (max trades per day)
 * - Account protection
 */
export class RiskManager {
  private tradeLimits: TradeLimits = {
    tradesExecutedToday: 0,
    lastResetDate: new Date().toISOString().split('T')[0],
  };

  /**
   * Calculate position size for a new trade
   */
  calculatePositionSize(
    accountEquity: number,
    currentPrice: number,
    signal: 'BUY' | 'SELL'
  ): PositionSize {
    // Reset daily trade counter if new day
    this.resetDailyCounterIfNeeded();

    // Check if we've hit max trades for the day
    if (this.tradeLimits.tradesExecutedToday >= config.risk.maxTradesPerDay) {
      logger.warn('Max trades per day reached', {
        limit: config.risk.maxTradesPerDay,
        executed: this.tradeLimits.tradesExecutedToday,
      });

      return {
        shouldTrade: false,
        quantity: 0,
        reason: `Max trades per day (${config.risk.maxTradesPerDay}) reached`,
        accountEquity,
        positionValue: 0,
        positionPercent: 0,
      };
    }

    // Check minimum account equity
    if (accountEquity < 100) {
      logger.warn('Account equity too low', { equity: accountEquity });

      return {
        shouldTrade: false,
        quantity: 0,
        reason: `Account equity (${formatCurrency(accountEquity)}) too low. Minimum: $100`,
        accountEquity,
        positionValue: 0,
        positionPercent: 0,
      };
    }

    // Calculate position value based on max position size percentage
    const maxPositionValue = (accountEquity * config.risk.maxPositionSizePercent) / 100;

    // Calculate quantity (rounded down to avoid over-allocation)
    let quantity = Math.floor((maxPositionValue / currentPrice) * 100000000) / 100000000; // 8 decimal places for BTC

    // Ensure minimum trade size (Alpaca minimum is typically $1)
    const minTradeValue = 1; // $1 minimum
    if (quantity * currentPrice < minTradeValue) {
      logger.warn('Position size too small', {
        quantity,
        value: quantity * currentPrice,
        minimum: minTradeValue,
      });

      return {
        shouldTrade: false,
        quantity: 0,
        reason: `Position value (${formatCurrency(quantity * currentPrice)}) below minimum (${formatCurrency(minTradeValue)})`,
        accountEquity,
        positionValue: 0,
        positionPercent: 0,
      };
    }

    const actualPositionValue = quantity * currentPrice;
    const actualPositionPercent = (actualPositionValue / accountEquity) * 100;

    logger.info('Position size calculated', {
      signal,
      accountEquity: formatCurrency(accountEquity),
      currentPrice: formatCurrency(currentPrice),
      quantity,
      positionValue: formatCurrency(actualPositionValue),
      positionPercent: formatPercent(actualPositionPercent / 100),
    });

    return {
      shouldTrade: true,
      quantity,
      reason: 'Position size within risk parameters',
      accountEquity,
      positionValue: actualPositionValue,
      positionPercent: actualPositionPercent,
    };
  }

  /**
   * Calculate stop-loss and take-profit levels
   */
  calculateRiskLevels(entryPrice: number, side: 'BUY' | 'SELL'): RiskLevels {
    const stopLossPercent = config.risk.stopLossPercent;
    const takeProfitPercent = config.risk.takeProfitPercent;

    let stopLoss: number;
    let takeProfit: number;

    if (side === 'BUY') {
      // For long positions
      stopLoss = entryPrice * (1 - stopLossPercent / 100);
      takeProfit = entryPrice * (1 + takeProfitPercent / 100);
    } else {
      // For short positions
      stopLoss = entryPrice * (1 + stopLossPercent / 100);
      takeProfit = entryPrice * (1 - takeProfitPercent / 100);
    }

    logger.info('Risk levels calculated', {
      side,
      entryPrice: formatCurrency(entryPrice),
      stopLoss: formatCurrency(stopLoss),
      takeProfit: formatCurrency(takeProfit),
      stopLossPercent: formatPercent(stopLossPercent / 100),
      takeProfitPercent: formatPercent(takeProfitPercent / 100),
    });

    return {
      stopLoss: roundTo(stopLoss, 2),
      takeProfit: roundTo(takeProfit, 2),
      stopLossPercent,
      takeProfitPercent,
    };
  }

  /**
   * Check if position should be closed based on risk levels
   */
  shouldClosePosition(
    currentPrice: number,
    avgEntryPrice: number,
    side: 'BUY' | 'SELL'
  ): { shouldClose: boolean; reason: string } {
    const riskLevels = this.calculateRiskLevels(avgEntryPrice, side);

    if (side === 'BUY') {
      // Check stop-loss
      if (currentPrice <= riskLevels.stopLoss) {
        return {
          shouldClose: true,
          reason: `Stop-loss triggered: ${formatCurrency(currentPrice)} <= ${formatCurrency(riskLevels.stopLoss)}`,
        };
      }

      // Check take-profit
      if (currentPrice >= riskLevels.takeProfit) {
        return {
          shouldClose: true,
          reason: `Take-profit triggered: ${formatCurrency(currentPrice)} >= ${formatCurrency(riskLevels.takeProfit)}`,
        };
      }
    } else {
      // For short positions (SELL)
      // Check stop-loss
      if (currentPrice >= riskLevels.stopLoss) {
        return {
          shouldClose: true,
          reason: `Stop-loss triggered: ${formatCurrency(currentPrice)} >= ${formatCurrency(riskLevels.stopLoss)}`,
        };
      }

      // Check take-profit
      if (currentPrice <= riskLevels.takeProfit) {
        return {
          shouldClose: true,
          reason: `Take-profit triggered: ${formatCurrency(currentPrice)} <= ${formatCurrency(riskLevels.takeProfit)}`,
        };
      }
    }

    return {
      shouldClose: false,
      reason: 'Position within risk parameters',
    };
  }

  /**
   * Record a trade execution (for daily limit tracking)
   */
  recordTrade(): void {
    this.resetDailyCounterIfNeeded();
    this.tradeLimits.tradesExecutedToday++;

    logger.info('Trade recorded', {
      tradesExecutedToday: this.tradeLimits.tradesExecutedToday,
      maxTradesPerDay: config.risk.maxTradesPerDay,
      remaining: config.risk.maxTradesPerDay - this.tradeLimits.tradesExecutedToday,
    });
  }

  /**
   * Get remaining trades for today
   */
  getRemainingTrades(): number {
    this.resetDailyCounterIfNeeded();
    return Math.max(0, config.risk.maxTradesPerDay - this.tradeLimits.tradesExecutedToday);
  }

  /**
   * Reset daily trade counter if it's a new day
   */
  private resetDailyCounterIfNeeded(): void {
    const today = new Date().toISOString().split('T')[0];

    if (this.tradeLimits.lastResetDate !== today) {
      logger.info('Resetting daily trade counter', {
        previousDate: this.tradeLimits.lastResetDate,
        newDate: today,
        previousCount: this.tradeLimits.tradesExecutedToday,
      });

      this.tradeLimits.tradesExecutedToday = 0;
      this.tradeLimits.lastResetDate = today;
    }
  }

  /**
   * Get current trade limits status
   */
  getTradeLimitsStatus(): TradeLimits {
    this.resetDailyCounterIfNeeded();
    return { ...this.tradeLimits };
  }

  /**
   * Reset trade counter (useful for testing)
   */
  resetTradeCounter(): void {
    this.tradeLimits.tradesExecutedToday = 0;
    logger.info('Trade counter manually reset');
  }
}

// Export singleton instance
export const riskManager = new RiskManager();
export default riskManager;
