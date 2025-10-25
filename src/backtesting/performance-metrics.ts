import { formatCurrency, formatPercent, roundTo } from '../utils/helpers';

/**
 * Trade record for backtesting
 */
export interface Trade {
  entryTime: Date;
  exitTime: Date;
  side: 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  pnl: number;
  pnlPercent: number;
  reason: string;
}

/**
 * Performance metrics
 */
export interface PerformanceMetrics {
  // Return metrics
  totalReturn: number;
  totalReturnPercent: number;
  annualizedReturn: number;

  // Trade statistics
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;

  // Profit metrics
  grossProfit: number;
  grossLoss: number;
  profitFactor: number;
  averageWin: number;
  averageLoss: number;
  averageTrade: number;
  largestWin: number;
  largestLoss: number;

  // Risk metrics
  maxDrawdown: number;
  maxDrawdownPercent: number;
  sharpeRatio: number;
  sortinoRatio: number;

  // Time metrics
  startDate: Date;
  endDate: Date;
  tradingDays: number;
  averageHoldingTime: number; // in hours

  // Account metrics
  startingCapital: number;
  endingCapital: number;
  peakCapital: number;
}

/**
 * Performance Metrics Calculator
 * Calculates comprehensive trading performance metrics from a list of trades
 */
export class PerformanceMetricsCalculator {
  /**
   * Calculate all performance metrics from trades
   */
  calculate(
    trades: Trade[],
    startingCapital: number,
    startDate: Date,
    endDate: Date
  ): PerformanceMetrics {
    if (trades.length === 0) {
      return this.getEmptyMetrics(startingCapital, startDate, endDate);
    }

    // Separate winning and losing trades
    const winningTrades = trades.filter(t => t.pnl > 0);
    const losingTrades = trades.filter(t => t.pnl < 0);

    // Calculate returns
    const totalReturn = trades.reduce((sum, t) => sum + t.pnl, 0);
    const endingCapital = startingCapital + totalReturn;
    const totalReturnPercent = (totalReturn / startingCapital) * 100;

    // Calculate annualized return
    const tradingDays = this.calculateTradingDays(startDate, endDate);
    const years = tradingDays / 365;
    const annualizedReturn = years > 0
      ? ((Math.pow(endingCapital / startingCapital, 1 / years) - 1) * 100)
      : 0;

    // Win rate
    const winRate = (winningTrades.length / trades.length) * 100;

    // Profit metrics
    const grossProfit = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
    const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

    const averageWin = winningTrades.length > 0
      ? grossProfit / winningTrades.length
      : 0;

    const averageLoss = losingTrades.length > 0
      ? grossLoss / losingTrades.length
      : 0;

    const averageTrade = totalReturn / trades.length;

    const largestWin = winningTrades.length > 0
      ? Math.max(...winningTrades.map(t => t.pnl))
      : 0;

    const largestLoss = losingTrades.length > 0
      ? Math.min(...losingTrades.map(t => t.pnl))
      : 0;

    // Drawdown calculation
    const { maxDrawdown, maxDrawdownPercent, peakCapital } = this.calculateDrawdown(
      trades,
      startingCapital
    );

    // Risk-adjusted returns
    const sharpeRatio = this.calculateSharpeRatio(trades, startingCapital);
    const sortinoRatio = this.calculateSortinoRatio(trades, startingCapital);

    // Average holding time
    const averageHoldingTime = this.calculateAverageHoldingTime(trades);

    return {
      totalReturn,
      totalReturnPercent,
      annualizedReturn,
      totalTrades: trades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate,
      grossProfit,
      grossLoss,
      profitFactor,
      averageWin,
      averageLoss,
      averageTrade,
      largestWin,
      largestLoss,
      maxDrawdown,
      maxDrawdownPercent,
      sharpeRatio,
      sortinoRatio,
      startDate,
      endDate,
      tradingDays,
      averageHoldingTime,
      startingCapital,
      endingCapital,
      peakCapital,
    };
  }

  /**
   * Calculate maximum drawdown
   */
  private calculateDrawdown(
    trades: Trade[],
    startingCapital: number
  ): { maxDrawdown: number; maxDrawdownPercent: number; peakCapital: number } {
    let capital = startingCapital;
    let peak = startingCapital;
    let maxDrawdown = 0;
    let maxDrawdownPercent = 0;

    for (const trade of trades) {
      capital += trade.pnl;

      if (capital > peak) {
        peak = capital;
      }

      const drawdown = peak - capital;
      const drawdownPercent = (drawdown / peak) * 100;

      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
        maxDrawdownPercent = drawdownPercent;
      }
    }

    return {
      maxDrawdown,
      maxDrawdownPercent,
      peakCapital: peak,
    };
  }

  /**
   * Calculate Sharpe Ratio (risk-adjusted return)
   * Assumes risk-free rate of 2% annually
   */
  private calculateSharpeRatio(trades: Trade[], startingCapital: number): number {
    if (trades.length < 2) return 0;

    const returns = trades.map(t => (t.pnl / startingCapital) * 100);
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const riskFreeRate = 2 / 365; // 2% annual, divided by trading days

    // Calculate standard deviation
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);

    if (stdDev === 0) return 0;

    return (avgReturn - riskFreeRate) / stdDev;
  }

  /**
   * Calculate Sortino Ratio (like Sharpe, but only considers downside volatility)
   */
  private calculateSortinoRatio(trades: Trade[], startingCapital: number): number {
    if (trades.length < 2) return 0;

    const returns = trades.map(t => (t.pnl / startingCapital) * 100);
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const riskFreeRate = 2 / 365;

    // Calculate downside deviation (only negative returns)
    const negativeReturns = returns.filter(r => r < 0);
    if (negativeReturns.length === 0) return Infinity;

    const downsideVariance = negativeReturns.reduce(
      (sum, r) => sum + Math.pow(r, 2),
      0
    ) / negativeReturns.length;

    const downsideDeviation = Math.sqrt(downsideVariance);

    if (downsideDeviation === 0) return 0;

    return (avgReturn - riskFreeRate) / downsideDeviation;
  }

  /**
   * Calculate average holding time in hours
   */
  private calculateAverageHoldingTime(trades: Trade[]): number {
    const totalHours = trades.reduce((sum, t) => {
      const hours = (t.exitTime.getTime() - t.entryTime.getTime()) / (1000 * 60 * 60);
      return sum + hours;
    }, 0);

    return totalHours / trades.length;
  }

  /**
   * Calculate number of trading days
   */
  private calculateTradingDays(startDate: Date, endDate: Date): number {
    const days = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
    return Math.max(1, Math.ceil(days));
  }

  /**
   * Get empty metrics (for when there are no trades)
   */
  private getEmptyMetrics(
    startingCapital: number,
    startDate: Date,
    endDate: Date
  ): PerformanceMetrics {
    return {
      totalReturn: 0,
      totalReturnPercent: 0,
      annualizedReturn: 0,
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRate: 0,
      grossProfit: 0,
      grossLoss: 0,
      profitFactor: 0,
      averageWin: 0,
      averageLoss: 0,
      averageTrade: 0,
      largestWin: 0,
      largestLoss: 0,
      maxDrawdown: 0,
      maxDrawdownPercent: 0,
      sharpeRatio: 0,
      sortinoRatio: 0,
      startDate,
      endDate,
      tradingDays: this.calculateTradingDays(startDate, endDate),
      averageHoldingTime: 0,
      startingCapital,
      endingCapital: startingCapital,
      peakCapital: startingCapital,
    };
  }

  /**
   * Print performance metrics in a formatted table
   */
  printMetrics(metrics: PerformanceMetrics): void {
    console.log('\n' + '='.repeat(70));
    console.log('BACKTEST PERFORMANCE METRICS');
    console.log('='.repeat(70));

    console.log('\n📊 RETURN METRICS:');
    console.log(`  Starting Capital:     ${formatCurrency(metrics.startingCapital)}`);
    console.log(`  Ending Capital:       ${formatCurrency(metrics.endingCapital)}`);
    console.log(`  Total Return:         ${formatCurrency(metrics.totalReturn)} (${formatPercent(metrics.totalReturnPercent / 100)})`);
    console.log(`  Annualized Return:    ${formatPercent(metrics.annualizedReturn / 100)}`);

    console.log('\n📈 TRADE STATISTICS:');
    console.log(`  Total Trades:         ${metrics.totalTrades}`);
    console.log(`  Winning Trades:       ${metrics.winningTrades}`);
    console.log(`  Losing Trades:        ${metrics.losingTrades}`);
    console.log(`  Win Rate:             ${formatPercent(metrics.winRate / 100)}`);

    console.log('\n💰 PROFIT METRICS:');
    console.log(`  Gross Profit:         ${formatCurrency(metrics.grossProfit)}`);
    console.log(`  Gross Loss:           ${formatCurrency(metrics.grossLoss)}`);
    console.log(`  Profit Factor:        ${roundTo(metrics.profitFactor, 2)}`);
    console.log(`  Average Win:          ${formatCurrency(metrics.averageWin)}`);
    console.log(`  Average Loss:         ${formatCurrency(metrics.averageLoss)}`);
    console.log(`  Average Trade:        ${formatCurrency(metrics.averageTrade)}`);
    console.log(`  Largest Win:          ${formatCurrency(metrics.largestWin)}`);
    console.log(`  Largest Loss:         ${formatCurrency(metrics.largestLoss)}`);

    console.log('\n⚠️  RISK METRICS:');
    console.log(`  Max Drawdown:         ${formatCurrency(metrics.maxDrawdown)} (${formatPercent(metrics.maxDrawdownPercent / 100)})`);
    console.log(`  Sharpe Ratio:         ${roundTo(metrics.sharpeRatio, 2)}`);
    console.log(`  Sortino Ratio:        ${roundTo(metrics.sortinoRatio, 2)}`);

    console.log('\n⏱️  TIME METRICS:');
    console.log(`  Start Date:           ${metrics.startDate.toISOString().split('T')[0]}`);
    console.log(`  End Date:             ${metrics.endDate.toISOString().split('T')[0]}`);
    console.log(`  Trading Days:         ${metrics.tradingDays}`);
    console.log(`  Avg Holding Time:     ${roundTo(metrics.averageHoldingTime, 1)} hours`);

    console.log('\n' + '='.repeat(70));

    // Verdict
    console.log('\n🎯 VERDICT:');
    if (metrics.totalReturnPercent > 15 && metrics.maxDrawdownPercent < 20 && metrics.winRate > 45) {
      console.log('  ✅ EXCELLENT - Strategy meets all target criteria!');
    } else if (metrics.totalReturnPercent > 0) {
      console.log('  ⚠️  PROFITABLE - But needs optimization to meet targets');
    } else {
      console.log('  ❌ UNPROFITABLE - Strategy needs significant changes');
    }
    console.log('');
  }
}

export const performanceMetricsCalculator = new PerformanceMetricsCalculator();
export default performanceMetricsCalculator;
