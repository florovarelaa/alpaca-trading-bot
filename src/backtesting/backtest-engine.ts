/**
 * Backtest Engine
 * Simulates trading strategy on historical data
 */

import { Bar, dataService } from '../services/data-service';
import { SMACrossoverStrategy } from '../strategies/sma-crossover';
import { Trade, PerformanceMetricsCalculator } from './performance-metrics';
import { MonthlyPerformanceCalculator } from './monthly-performance';
import config from '../config/config';
import logger from '../utils/logger';
import { formatCurrency, formatPercent } from '../utils/helpers';
import { csvTradeLogger, TradeRecord } from '../utils/csv-logger';

/**
 * Backtest configuration
 */
export interface BacktestConfig {
  symbol: string;
  startDate: Date;
  endDate: Date;
  timeframe: '1Min' | '5Min' | '15Min' | '1Hour' | '1Day';
  startingCapital: number;
  shortSmaPeriod: number;
  longSmaPeriod: number;
  maxPositionSizePercent: number;
  stopLossPercent: number;
  takeProfitPercent: number;
  tradingFeePercent: number; // Fee per trade (e.g., 0.1 for 0.1%)
}

/**
 * Position state during backtest
 */
interface Position {
  entryTime: Date;
  entryPrice: number;
  quantity: number;
  side: 'BUY' | 'SELL';
}

/**
 * Backtest Engine
 * Simulates strategy execution on historical data
 */
export class BacktestEngine {
  private config: BacktestConfig;
  private strategy: SMACrossoverStrategy;
  private metricsCalculator: PerformanceMetricsCalculator;
  private monthlyCalculator: MonthlyPerformanceCalculator;

  constructor(backtestConfig: BacktestConfig) {
    this.config = backtestConfig;
    this.strategy = new SMACrossoverStrategy(
      backtestConfig.shortSmaPeriod,
      backtestConfig.longSmaPeriod
    );
    this.metricsCalculator = new PerformanceMetricsCalculator();
    this.monthlyCalculator = new MonthlyPerformanceCalculator();
  }

  /**
   * Run the backtest
   */
  async run(): Promise<void> {
    console.log('\n' + '='.repeat(70));
    console.log('STARTING BACKTEST');
    console.log('='.repeat(70));
    console.log(`\nSymbol:           ${this.config.symbol}`);
    console.log(`Timeframe:        ${this.config.timeframe}`);
    console.log(`Start Date:       ${this.config.startDate.toISOString().split('T')[0]}`);
    console.log(`End Date:         ${this.config.endDate.toISOString().split('T')[0]}`);
    console.log(`Starting Capital: ${formatCurrency(this.config.startingCapital)}`);
    console.log(`Strategy:         SMA Crossover (${this.config.shortSmaPeriod}/${this.config.longSmaPeriod})`);
    console.log(`Max Position:     ${this.config.maxPositionSizePercent}%`);
    console.log(`Stop Loss:        ${this.config.stopLossPercent}%`);
    console.log(`Take Profit:      ${this.config.takeProfitPercent}%`);
    console.log(`Trading Fee:      ${this.config.tradingFeePercent}%`);
    console.log('\n' + '='.repeat(70));

    try {
      // Fetch historical data
      console.log('\n📥 Fetching historical data...');
      const bars = await dataService.getHistoricalBars(
        this.config.symbol,
        this.config.timeframe,
        this.config.startDate,
        this.config.endDate
      );

      console.log(`✅ Retrieved ${bars.length} bars`);

      if (bars.length < this.config.longSmaPeriod) {
        throw new Error(
          `Not enough data. Need at least ${this.config.longSmaPeriod} bars, got ${bars.length}`
        );
      }

      // Run simulation
      console.log('\n🔄 Running simulation...');
      const trades = this.simulate(bars);

      console.log(`✅ Simulation complete. Executed ${trades.length} trades.\n`);

      // Calculate metrics
      const metrics = this.metricsCalculator.calculate(
        trades,
        this.config.startingCapital,
        this.config.startDate,
        this.config.endDate
      );

      // Print results
      this.metricsCalculator.printMetrics(metrics);

      // Calculate and print monthly performance
      const monthlyMetrics = this.monthlyCalculator.calculateMonthlyBreakdown(
        trades,
        this.config.startingCapital
      );
      this.monthlyCalculator.printMonthlyMetrics(monthlyMetrics);

      // Print sample trades
      if (trades.length > 0) {
        console.log('📝 SAMPLE TRADES (First 10):');
        console.log('='.repeat(70));
        trades.slice(0, 10).forEach((trade, idx) => {
          const pnlSign = trade.pnl >= 0 ? '+' : '';
          console.log(
            `${idx + 1}. ${trade.side} @ ${formatCurrency(trade.entryPrice)} → ` +
            `${formatCurrency(trade.exitPrice)} | P&L: ${pnlSign}${formatCurrency(trade.pnl)} ` +
            `(${pnlSign}${formatPercent(trade.pnlPercent / 100)})`
          );
        });
        if (trades.length > 10) {
          console.log(`... and ${trades.length - 10} more trades`);
        }
        console.log('');
      }

      logger.info('Backtest completed', {
        totalTrades: trades.length,
        totalReturn: metrics.totalReturn,
        winRate: metrics.winRate,
        sharpeRatio: metrics.sharpeRatio,
      });

      // Export trades to CSV
      if (process.env.EXPORT_TRADES_CSV !== 'false' && trades.length > 0) {
        this.exportTradesToCSV(trades);
        this.exportMonthlyPerformanceToCSV(monthlyMetrics);
      }
    } catch (error: any) {
      console.error('\n❌ Backtest failed:', error.message);
      logger.error('Backtest failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Export backtest trades to CSV
   */
  private exportTradesToCSV(trades: Trade[]): void {
    try {
      // Convert Trade objects to TradeRecord format for CSV
      const tradeRecords: TradeRecord[] = trades.map(trade => {
        const holdingTimeMs = trade.exitTime.getTime() - trade.entryTime.getTime();
        const holdingTimeHours = holdingTimeMs / (1000 * 60 * 60);

        // Calculate fees (assumed already included in pnl, but we'll estimate)
        const tradingFee = this.config.tradingFeePercent / 100;
        const entryFee = trade.quantity * trade.entryPrice * tradingFee;
        const exitFee = trade.quantity * trade.exitPrice * tradingFee;
        const totalFees = entryFee + exitFee;
        const grossPnL = trade.pnl + totalFees;

        return {
          timestamp: trade.exitTime,
          action: trade.side,
          symbol: this.config.symbol,
          entryTime: trade.entryTime,
          exitTime: trade.exitTime,
          entryPrice: trade.entryPrice,
          exitPrice: trade.exitPrice,
          quantity: trade.quantity,
          grossPnL: grossPnL,
          fees: totalFees,
          netPnL: trade.pnl,
          pnlPercent: trade.pnlPercent,
          reason: trade.reason,
          strategy: `SMA(${this.config.shortSmaPeriod}/${this.config.longSmaPeriod})`,
          holdingTimeHours: holdingTimeHours,
        };
      });

      // Create strategy name for filename
      const strategyName = `SMA_${this.config.shortSmaPeriod}_${this.config.longSmaPeriod}`;

      // Export to CSV
      const csvPath = csvTradeLogger.exportBacktestTrades(
        tradeRecords,
        strategyName,
        this.config.timeframe
      );

      console.log(`\n📊 Trades exported to CSV: ${csvPath}`);
    } catch (error) {
      logger.error('Failed to export trades to CSV', { error });
      console.error('⚠️  Warning: Failed to export trades to CSV');
    }
  }

  /**
   * Export monthly performance to CSV
   */
  private exportMonthlyPerformanceToCSV(monthlyMetrics: any[]): void {
    try {
      if (monthlyMetrics.length === 0) {
        return;
      }

      // Create strategy name for filename
      const strategyName = `SMA_${this.config.shortSmaPeriod}_${this.config.longSmaPeriod}`;

      // Export to CSV
      const csvPath = csvTradeLogger.exportMonthlyPerformance(
        monthlyMetrics,
        strategyName,
        this.config.timeframe
      );

      console.log(`📊 Monthly performance exported to CSV: ${csvPath}`);
    } catch (error) {
      logger.error('Failed to export monthly performance to CSV', { error });
      console.error('⚠️  Warning: Failed to export monthly performance to CSV');
    }
  }

  /**
   * Simulate trading on historical data
   */
  private simulate(bars: Bar[]): Trade[] {
    const trades: Trade[] = [];
    let capital = this.config.startingCapital;
    let currentPosition: Position | null = null;

    // Reset strategy state
    this.strategy.reset();

    // Iterate through bars
    for (let i = this.config.longSmaPeriod; i < bars.length; i++) {
      // Get bars up to current point
      const historicalBars = bars.slice(0, i + 1);
      const currentBar = bars[i];

      // Run strategy analysis
      const analysis = this.strategy.analyze(historicalBars);

      // Handle existing position
      if (currentPosition) {
        const exitDecision = this.shouldExitPosition(
          currentPosition,
          currentBar.close,
          analysis.signal
        );

        if (exitDecision.shouldExit) {
          const trade = this.closePosition(
            currentPosition,
            currentBar.timestamp,
            currentBar.close,
            exitDecision.reason
          );

          capital += trade.pnl;
          trades.push(trade);
          currentPosition = null;

          // console.log(
          //   `[${currentBar.timestamp.toISOString()}] SELL @ ${formatCurrency(currentBar.close)} | ` +
          //   `P&L: ${formatCurrency(trade.pnl)} | Capital: ${formatCurrency(capital)} | Reason: ${exitDecision.reason}`
          // );
        }
      }

      // Handle new position
      if (!currentPosition && analysis.signal === 'BUY') {
        const positionSize = this.calculatePositionSize(capital, currentBar.close);

        if (positionSize > 0) {
          currentPosition = {
            entryTime: currentBar.timestamp,
            entryPrice: currentBar.close,
            quantity: positionSize,
            side: 'BUY',
          };

          // Deduct trading fee
          const fee = (currentPosition.quantity * currentPosition.entryPrice * this.config.tradingFeePercent) / 100;
          capital -= fee;

          // console.log(
          //   `[${currentBar.timestamp.toISOString()}] BUY @ ${formatCurrency(currentBar.close)} | ` +
          //   `Qty: ${positionSize} | Capital: ${formatCurrency(capital)}`
          // );
        }
      }
    }

    // Close any remaining position at the last bar
    if (currentPosition) {
      const lastBar = bars[bars.length - 1];
      const trade = this.closePosition(
        currentPosition,
        lastBar.timestamp,
        lastBar.close,
        'Backtest ended'
      );

      capital += trade.pnl;
      trades.push(trade);
    }

    return trades;
  }

  /**
   * Calculate position size based on available capital
   */
  private calculatePositionSize(capital: number, price: number): number {
    const maxPositionValue = (capital * this.config.maxPositionSizePercent) / 100;
    const quantity = maxPositionValue / price;

    // Round to 8 decimal places (standard for BTC)
    return Math.floor(quantity * 100000000) / 100000000;
  }

  /**
   * Determine if position should be exited
   */
  private shouldExitPosition(
    position: Position,
    currentPrice: number,
    signal: 'BUY' | 'SELL' | 'HOLD'
  ): { shouldExit: boolean; reason: string } {
    // Calculate stop-loss and take-profit levels
    const stopLoss = position.entryPrice * (1 - this.config.stopLossPercent / 100);
    const takeProfit = position.entryPrice * (1 + this.config.takeProfitPercent / 100);

    // Check stop-loss
    if (currentPrice <= stopLoss) {
      return { shouldExit: true, reason: 'Stop-loss triggered' };
    }

    // Check take-profit
    if (currentPrice >= takeProfit) {
      return { shouldExit: true, reason: 'Take-profit triggered' };
    }

    // Check strategy signal
    if (signal === 'SELL') {
      return { shouldExit: true, reason: 'Strategy signal: SELL' };
    }

    return { shouldExit: false, reason: 'Holding' };
  }

  /**
   * Close a position and create trade record
   */
  private closePosition(
    position: Position,
    exitTime: Date,
    exitPrice: number,
    reason: string
  ): Trade {
    // Calculate P&L before fees
    const grossPnL = (exitPrice - position.entryPrice) * position.quantity;

    // Deduct trading fee (on exit)
    const exitFee = (position.quantity * exitPrice * this.config.tradingFeePercent) / 100;
    const netPnL = grossPnL - exitFee;

    const pnlPercent = ((exitPrice - position.entryPrice) / position.entryPrice) * 100;

    return {
      entryTime: position.entryTime,
      exitTime,
      side: position.side,
      entryPrice: position.entryPrice,
      exitPrice,
      quantity: position.quantity,
      pnl: netPnL,
      pnlPercent,
      reason,
    };
  }
}

/**
 * Main function to run backtest with default config
 */
async function main() {
  // Create backtest config
  const backtestConfig: BacktestConfig = {
    symbol: config.trading.symbol,
    startDate: new Date(config.backtesting.startDate),
    endDate: new Date(config.backtesting.endDate),
    timeframe: config.trading.timeframe as any,
    startingCapital: config.backtesting.startingCapital,
    shortSmaPeriod: config.strategy.shortSmaPeriod,
    longSmaPeriod: config.strategy.longSmaPeriod,
    maxPositionSizePercent: config.risk.maxPositionSizePercent,
    stopLossPercent: config.risk.stopLossPercent,
    takeProfitPercent: config.risk.takeProfitPercent,
    tradingFeePercent: config.backtesting.tradingFeePercent,
  };

  const engine = new BacktestEngine(backtestConfig);
  await engine.run();
}

// Run if executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export default BacktestEngine;
