import * as fs from 'fs';
import * as path from 'path';
import logger from './logger';

/**
 * Trade record for CSV export
 */
export interface TradeRecord {
  timestamp: Date;
  action: 'BUY' | 'SELL';
  symbol: string;
  entryTime: Date;
  exitTime: Date;
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  grossPnL: number;
  fees: number;
  netPnL: number;
  pnlPercent: number;
  reason: string;
  strategy: string;
  holdingTimeHours: number;
}

/**
 * CSV Trade Logger
 * Exports trade data to CSV files for analysis
 */
export class CSVTradeLogger {
  private csvDelimiter: string;
  private includeHeader: boolean;

  constructor() {
    this.csvDelimiter = process.env.CSV_DELIMITER || ',';
    this.includeHeader = process.env.CSV_INCLUDE_HEADER !== 'false';
  }

  /**
   * Get CSV header row
   */
  private getHeader(): string {
    const headers = [
      'timestamp',
      'action',
      'symbol',
      'entry_time',
      'exit_time',
      'entry_price',
      'exit_price',
      'quantity',
      'gross_pnl',
      'fees',
      'net_pnl',
      'pnl_percent',
      'reason',
      'strategy',
      'holding_time_hours',
    ];
    return headers.join(this.csvDelimiter);
  }

  /**
   * Convert trade record to CSV row
   */
  private tradeToCSVRow(trade: TradeRecord): string {
    const values = [
      trade.timestamp.toISOString(),
      trade.action,
      trade.symbol,
      trade.entryTime.toISOString(),
      trade.exitTime.toISOString(),
      trade.entryPrice.toFixed(2),
      trade.exitPrice.toFixed(2),
      trade.quantity.toFixed(8),
      trade.grossPnL.toFixed(2),
      trade.fees.toFixed(2),
      trade.netPnL.toFixed(2),
      trade.pnlPercent.toFixed(2),
      `"${trade.reason}"`, // Quote in case reason contains delimiter
      `"${trade.strategy}"`,
      trade.holdingTimeHours.toFixed(2),
    ];
    return values.join(this.csvDelimiter);
  }

  /**
   * Ensure trades directory exists
   */
  private ensureTradesDirectory(): string {
    const tradesDir = path.join(process.cwd(), 'data', 'trades');

    if (!fs.existsSync(tradesDir)) {
      fs.mkdirSync(tradesDir, { recursive: true });
      logger.info('Created trades directory', { path: tradesDir });
    }

    return tradesDir;
  }

  /**
   * Export trades to CSV file (for backtesting)
   */
  exportBacktestTrades(
    trades: TradeRecord[],
    strategyName: string,
    timeframe: string
  ): string {
    try {
      const tradesDir = this.ensureTradesDirectory();

      // Create filename with timestamp and strategy params
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
      const timeNow = new Date().toISOString().replace(/[:.]/g, '-').split('T')[1].substring(0, 6);
      const filename = `backtest_${strategyName}_${timeframe}_${timestamp}_${timeNow}.csv`;
      const filePath = path.join(tradesDir, filename);

      // Build CSV content
      let csvContent = '';

      if (this.includeHeader) {
        csvContent += this.getHeader() + '\n';
      }

      for (const trade of trades) {
        csvContent += this.tradeToCSVRow(trade) + '\n';
      }

      // Write to file
      fs.writeFileSync(filePath, csvContent, 'utf-8');

      logger.info('Backtest trades exported to CSV', {
        file: filename,
        tradeCount: trades.length,
        path: filePath,
      });

      return filePath;
    } catch (error) {
      logger.error('Failed to export backtest trades to CSV', { error });
      throw error;
    }
  }

  /**
   * Append single trade to daily CSV file (for live trading)
   */
  appendLiveTrade(trade: TradeRecord): string {
    try {
      const tradesDir = this.ensureTradesDirectory();

      // Create daily filename
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `live_${dateStr}.csv`;
      const filePath = path.join(tradesDir, filename);

      // Check if file exists
      const fileExists = fs.existsSync(filePath);

      // Build CSV row
      let csvContent = '';

      // Add header if new file
      if (!fileExists && this.includeHeader) {
        csvContent += this.getHeader() + '\n';
      }

      csvContent += this.tradeToCSVRow(trade) + '\n';

      // Append to file
      fs.appendFileSync(filePath, csvContent, 'utf-8');

      logger.debug('Live trade appended to CSV', {
        file: filename,
        action: trade.action,
      });

      return filePath;
    } catch (error) {
      logger.error('Failed to append live trade to CSV', { error });
      throw error;
    }
  }

  /**
   * Export multiple trades at once (alternative to exportBacktestTrades for custom use)
   */
  exportTrades(trades: TradeRecord[], filename: string): string {
    try {
      const tradesDir = this.ensureTradesDirectory();
      const filePath = path.join(tradesDir, filename);

      let csvContent = '';

      if (this.includeHeader) {
        csvContent += this.getHeader() + '\n';
      }

      for (const trade of trades) {
        csvContent += this.tradeToCSVRow(trade) + '\n';
      }

      fs.writeFileSync(filePath, csvContent, 'utf-8');

      logger.info('Trades exported to CSV', {
        file: filename,
        tradeCount: trades.length,
      });

      return filePath;
    } catch (error) {
      logger.error('Failed to export trades to CSV', { error });
      throw error;
    }
  }

  /**
   * Export monthly performance metrics to CSV
   */
  exportMonthlyPerformance(
    monthlyMetrics: any[],
    strategyName: string,
    timeframe: string
  ): string {
    try {
      const tradesDir = this.ensureTradesDirectory();

      // Create filename with timestamp and strategy params
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
      const timeNow = new Date().toISOString().replace(/[:.]/g, '-').split('T')[1].substring(0, 6);
      const filename = `monthly_performance_${strategyName}_${timeframe}_${timestamp}_${timeNow}.csv`;
      const filePath = path.join(tradesDir, filename);

      // Build CSV content
      let csvContent = '';

      // Header
      if (this.includeHeader) {
        const headers = [
          'month',
          'start_date',
          'end_date',
          'total_trades',
          'winning_trades',
          'losing_trades',
          'win_rate',
          'gross_profit',
          'gross_loss',
          'net_pnl',
          'cumulative_pnl',
          'roi_percent',
          'cumulative_roi_percent',
          'max_drawdown',
          'largest_win',
          'largest_loss',
          'starting_capital',
          'ending_capital',
        ];
        csvContent += headers.join(this.csvDelimiter) + '\n';
      }

      // Data rows
      for (const month of monthlyMetrics) {
        const values = [
          month.month,
          month.startDate.toISOString().split('T')[0],
          month.endDate.toISOString().split('T')[0],
          month.totalTrades,
          month.winningTrades,
          month.losingTrades,
          month.winRate.toFixed(2),
          month.grossProfit.toFixed(2),
          month.grossLoss.toFixed(2),
          month.netPnL.toFixed(2),
          month.cumulativePnL.toFixed(2),
          month.roi.toFixed(2),
          month.cumulativeROI.toFixed(2),
          month.maxDrawdown.toFixed(2),
          month.largestWin.toFixed(2),
          month.largestLoss.toFixed(2),
          month.startingCapital.toFixed(2),
          month.endingCapital.toFixed(2),
        ];
        csvContent += values.join(this.csvDelimiter) + '\n';
      }

      // Write to file
      fs.writeFileSync(filePath, csvContent, 'utf-8');

      logger.info('Monthly performance exported to CSV', {
        file: filename,
        monthCount: monthlyMetrics.length,
        path: filePath,
      });

      return filePath;
    } catch (error) {
      logger.error('Failed to export monthly performance to CSV', { error });
      throw error;
    }
  }
}

// Export singleton instance
export const csvTradeLogger = new CSVTradeLogger();
export default csvTradeLogger;
