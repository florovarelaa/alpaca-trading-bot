import { Bar } from '../services/data-service';
import { calculateSMA, detectCrossover } from '../utils/helpers';
import config from '../config/config';
import logger, { tradeLogger } from '../utils/logger';

/**
 * Signal types
 */
export type Signal = 'BUY' | 'SELL' | 'HOLD';

/**
 * Strategy analysis result
 */
export interface StrategyAnalysis {
  signal: Signal;
  shortSMA: number | null;
  longSMA: number | null;
  currentPrice: number;
  crossover: 'bullish' | 'bearish' | null;
  confidence: number; // 0-100
  reason: string;
}

/**
 * Simple Moving Average Crossover Strategy
 *
 * This strategy uses two moving averages (short-term and long-term) to generate
 * buy and sell signals:
 *
 * - BUY Signal: When the short-term SMA crosses ABOVE the long-term SMA (Golden Cross)
 * - SELL Signal: When the short-term SMA crosses BELOW the long-term SMA (Death Cross)
 * - HOLD Signal: No crossover detected
 */
export class SMACrossoverStrategy {
  private shortPeriod: number;
  private longPeriod: number;
  private previousShortSMA: number | null = null;
  private previousLongSMA: number | null = null;

  constructor(shortPeriod?: number, longPeriod?: number) {
    this.shortPeriod = shortPeriod || config.strategy.shortSmaPeriod;
    this.longPeriod = longPeriod || config.strategy.longSmaPeriod;

    logger.info('SMA Crossover Strategy initialized', {
      shortPeriod: this.shortPeriod,
      longPeriod: this.longPeriod,
    });
  }

  /**
   * Analyze price bars and generate trading signal
   */
  analyze(bars: Bar[]): StrategyAnalysis {
    // Extract closing prices
    const closingPrices = bars.map(bar => bar.close);
    const currentPrice = closingPrices[closingPrices.length - 1];

    // Calculate SMAs
    const shortSMA = calculateSMA(closingPrices, this.shortPeriod);
    const longSMA = calculateSMA(closingPrices, this.longPeriod);

    // Check if we have enough data
    if (shortSMA === null || longSMA === null) {
      logger.warn('Not enough data to calculate SMAs', {
        barsCount: bars.length,
        shortPeriod: this.shortPeriod,
        longPeriod: this.longPeriod,
      });

      return {
        signal: 'HOLD',
        shortSMA,
        longSMA,
        currentPrice,
        crossover: null,
        confidence: 0,
        reason: 'Insufficient data to calculate moving averages',
      };
    }

    // Detect crossover (need previous SMAs)
    let crossover: 'bullish' | 'bearish' | null = null;
    let signal: Signal = 'HOLD';
    let confidence = 0;
    let reason = '';

    if (this.previousShortSMA !== null && this.previousLongSMA !== null) {
      crossover = detectCrossover(
        shortSMA,
        longSMA,
        this.previousShortSMA,
        this.previousLongSMA
      );

      if (crossover === 'bullish') {
        signal = 'BUY';
        confidence = this.calculateConfidence(shortSMA, longSMA, 'bullish');
        reason = `Golden Cross detected: Short SMA (${shortSMA.toFixed(2)}) crossed above Long SMA (${longSMA.toFixed(2)})`;
      } else if (crossover === 'bearish') {
        signal = 'SELL';
        confidence = this.calculateConfidence(shortSMA, longSMA, 'bearish');
        reason = `Death Cross detected: Short SMA (${shortSMA.toFixed(2)}) crossed below Long SMA (${longSMA.toFixed(2)})`;
      } else {
        // No crossover, but check current trend
        if (shortSMA > longSMA) {
          signal = 'HOLD';
          reason = `Bullish trend continues: Short SMA (${shortSMA.toFixed(2)}) > Long SMA (${longSMA.toFixed(2)})`;
        } else {
          signal = 'HOLD';
          reason = `Bearish trend continues: Short SMA (${shortSMA.toFixed(2)}) < Long SMA (${longSMA.toFixed(2)})`;
        }
      }
    } else {
      // First run, no previous SMAs to compare
      if (shortSMA > longSMA) {
        reason = `Initial state: Bullish (Short SMA ${shortSMA.toFixed(2)} > Long SMA ${longSMA.toFixed(2)})`;
      } else {
        reason = `Initial state: Bearish (Short SMA ${shortSMA.toFixed(2)} < Long SMA ${longSMA.toFixed(2)})`;
      }
    }

    // Store current SMAs for next iteration
    this.previousShortSMA = shortSMA;
    this.previousLongSMA = longSMA;

    const analysis: StrategyAnalysis = {
      signal,
      shortSMA,
      longSMA,
      currentPrice,
      crossover,
      confidence,
      reason,
    };

    // Log signal if not HOLD
    if (signal !== 'HOLD') {
      tradeLogger.signal(signal, config.trading.symbol, {
        shortSMA,
        longSMA,
        currentPrice,
        crossover,
        confidence,
      });
    }

    logger.debug('Strategy analysis complete', analysis);

    return analysis;
  }

  /**
   * Calculate confidence score (0-100) based on SMA separation
   * Greater separation = higher confidence
   */
  private calculateConfidence(
    shortSMA: number,
    longSMA: number,
    type: 'bullish' | 'bearish'
  ): number {
    // Calculate percentage difference between SMAs
    const percentDiff = Math.abs((shortSMA - longSMA) / longSMA) * 100;

    // Scale confidence based on percentage difference
    // 0.5% difference = 50 confidence
    // 1.0% difference = 70 confidence
    // 2.0% difference = 90 confidence
    // 3.0%+ difference = 100 confidence

    let confidence = Math.min(100, (percentDiff / 3.0) * 100);

    // Minimum confidence for a valid signal is 30
    confidence = Math.max(30, confidence);

    return Math.round(confidence);
  }

  /**
   * Get the number of bars needed for this strategy
   */
  getRequiredBars(): number {
    // Need at least longPeriod + 1 bars to detect crossover
    return this.longPeriod + 1;
  }

  /**
   * Reset strategy state (useful for backtesting)
   */
  reset(): void {
    this.previousShortSMA = null;
    this.previousLongSMA = null;
    logger.debug('Strategy state reset');
  }

  /**
   * Get current strategy parameters
   */
  getParameters(): { shortPeriod: number; longPeriod: number } {
    return {
      shortPeriod: this.shortPeriod,
      longPeriod: this.longPeriod,
    };
  }

  /**
   * Update strategy parameters (useful for optimization)
   */
  updateParameters(shortPeriod: number, longPeriod: number): void {
    if (shortPeriod >= longPeriod) {
      throw new Error('Short period must be less than long period');
    }

    this.shortPeriod = shortPeriod;
    this.longPeriod = longPeriod;

    logger.info('Strategy parameters updated', {
      shortPeriod,
      longPeriod,
    });

    // Reset state when parameters change
    this.reset();
  }
}

// Export singleton instance with default config
export const smaCrossoverStrategy = new SMACrossoverStrategy();
export default smaCrossoverStrategy;
