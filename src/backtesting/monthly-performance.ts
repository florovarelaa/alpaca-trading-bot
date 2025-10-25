import { Trade } from './performance-metrics';
import { formatCurrency, formatPercent, roundTo } from '../utils/helpers';

/**
 * Monthly performance metrics
 */
export interface MonthlyMetrics {
  month: string; // YYYY-MM format
  startDate: Date;
  endDate: Date;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  grossProfit: number;
  grossLoss: number;
  netPnL: number;
  cumulativePnL: number;
  roi: number; // Return on investment for the month
  cumulativeROI: number;
  maxDrawdown: number;
  largestWin: number;
  largestLoss: number;
  startingCapital: number;
  endingCapital: number;
}

/**
 * Monthly Performance Calculator
 * Breaks down trading performance by month
 */
export class MonthlyPerformanceCalculator {
  /**
   * Calculate monthly performance breakdown from trades
   */
  calculateMonthlyBreakdown(
    trades: Trade[],
    startingCapital: number
  ): MonthlyMetrics[] {
    if (trades.length === 0) {
      return [];
    }

    // Group trades by month
    const tradesByMonth = this.groupTradesByMonth(trades);

    // Calculate metrics for each month
    const monthlyMetrics: MonthlyMetrics[] = [];
    let cumulativePnL = 0;
    let currentCapital = startingCapital;

    // Sort months chronologically
    const sortedMonths = Array.from(tradesByMonth.keys()).sort();

    for (const month of sortedMonths) {
      const monthTrades = tradesByMonth.get(month)!;
      const monthStartCapital = currentCapital;

      // Calculate monthly P&L
      const netPnL = monthTrades.reduce((sum, t) => sum + t.pnl, 0);
      cumulativePnL += netPnL;
      currentCapital += netPnL;

      // Separate winning and losing trades
      const winningTrades = monthTrades.filter(t => t.pnl > 0);
      const losingTrades = monthTrades.filter(t => t.pnl < 0);

      // Calculate win rate
      const winRate = (winningTrades.length / monthTrades.length) * 100;

      // Calculate profit/loss
      const grossProfit = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
      const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0));

      // Calculate ROI
      const roi = (netPnL / monthStartCapital) * 100;
      const cumulativeROI = (cumulativePnL / startingCapital) * 100;

      // Find largest win/loss
      const largestWin = winningTrades.length > 0
        ? Math.max(...winningTrades.map(t => t.pnl))
        : 0;
      const largestLoss = losingTrades.length > 0
        ? Math.min(...losingTrades.map(t => t.pnl))
        : 0;

      // Calculate drawdown for this month
      const maxDrawdown = this.calculateMonthDrawdown(monthTrades, monthStartCapital);

      // Get date range
      const monthStart = new Date(monthTrades[0].entryTime);
      const monthEnd = new Date(monthTrades[monthTrades.length - 1].exitTime);

      monthlyMetrics.push({
        month,
        startDate: monthStart,
        endDate: monthEnd,
        totalTrades: monthTrades.length,
        winningTrades: winningTrades.length,
        losingTrades: losingTrades.length,
        winRate,
        grossProfit,
        grossLoss,
        netPnL,
        cumulativePnL,
        roi,
        cumulativeROI,
        maxDrawdown,
        largestWin,
        largestLoss,
        startingCapital: monthStartCapital,
        endingCapital: currentCapital,
      });
    }

    return monthlyMetrics;
  }

  /**
   * Group trades by month (YYYY-MM)
   */
  private groupTradesByMonth(trades: Trade[]): Map<string, Trade[]> {
    const tradesByMonth = new Map<string, Trade[]>();

    for (const trade of trades) {
      // Use exit time to determine which month the trade belongs to
      const monthKey = this.getMonthKey(trade.exitTime);

      if (!tradesByMonth.has(monthKey)) {
        tradesByMonth.set(monthKey, []);
      }

      tradesByMonth.get(monthKey)!.push(trade);
    }

    return tradesByMonth;
  }

  /**
   * Get month key in YYYY-MM format
   */
  private getMonthKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }

  /**
   * Calculate maximum drawdown within a month
   */
  private calculateMonthDrawdown(trades: Trade[], startingCapital: number): number {
    let capital = startingCapital;
    let peak = startingCapital;
    let maxDrawdown = 0;

    for (const trade of trades) {
      capital += trade.pnl;

      if (capital > peak) {
        peak = capital;
      }

      const drawdown = peak - capital;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }

    return maxDrawdown;
  }

  /**
   * Print monthly performance table
   */
  printMonthlyMetrics(monthlyMetrics: MonthlyMetrics[]): void {
    if (monthlyMetrics.length === 0) {
      console.log('\n📅 No monthly data available (no trades)\n');
      return;
    }

    console.log('\n' + '='.repeat(110));
    console.log('📅 MONTHLY PERFORMANCE BREAKDOWN');
    console.log('='.repeat(110));
    console.log(
      'Month       Trades  Wins  Losses  Win%     Net P&L      Cumulative   ROI%     Cum ROI%  Status'
    );
    console.log('-'.repeat(110));

    for (const month of monthlyMetrics) {
      const status = month.netPnL >= 0 ? '✅ Profit' : '❌ Loss';
      const pnlColor = month.netPnL >= 0 ? '+' : '';

      console.log(
        `${month.month}     ${String(month.totalTrades).padStart(3)}     ` +
        `${String(month.winningTrades).padStart(3)}   ${String(month.losingTrades).padStart(3)}     ` +
        `${formatPercent(month.winRate / 100).padStart(6)}   ` +
        `${(pnlColor + formatCurrency(month.netPnL)).padStart(12)}   ` +
        `${formatCurrency(month.cumulativePnL).padStart(12)}   ` +
        `${(pnlColor + formatPercent(month.roi / 100)).padStart(7)}   ` +
        `${formatPercent(month.cumulativeROI / 100).padStart(8)}  ` +
        `${status}`
      );
    }

    console.log('='.repeat(110));

    // Summary statistics
    const profitableMonths = monthlyMetrics.filter(m => m.netPnL > 0);
    const unprofitableMonths = monthlyMetrics.filter(m => m.netPnL < 0);
    const monthlyWinRate = (profitableMonths.length / monthlyMetrics.length) * 100;

    const bestMonth = monthlyMetrics.reduce((best, current) =>
      current.netPnL > best.netPnL ? current : best
    );
    const worstMonth = monthlyMetrics.reduce((worst, current) =>
      current.netPnL < worst.netPnL ? current : worst
    );

    const avgMonthlyReturn = monthlyMetrics.reduce((sum, m) => sum + m.netPnL, 0) / monthlyMetrics.length;

    console.log('\n📊 MONTHLY SUMMARY:');
    console.log(`  Total Months:         ${monthlyMetrics.length}`);
    console.log(`  Profitable Months:    ${profitableMonths.length}`);
    console.log(`  Unprofitable Months:  ${unprofitableMonths.length}`);
    console.log(`  Monthly Win Rate:     ${formatPercent(monthlyWinRate / 100)}`);
    console.log(`  Avg Monthly Return:   ${formatCurrency(avgMonthlyReturn)}`);
    console.log(`  Best Month:           ${bestMonth.month} (${formatCurrency(bestMonth.netPnL)})`);
    console.log(`  Worst Month:          ${worstMonth.month} (${formatCurrency(worstMonth.netPnL)})`);
    console.log('');
  }

  /**
   * Get summary statistics
   */
  getSummaryStats(monthlyMetrics: MonthlyMetrics[]): {
    totalMonths: number;
    profitableMonths: number;
    unprofitableMonths: number;
    monthlyWinRate: number;
    avgMonthlyReturn: number;
    bestMonth: MonthlyMetrics | null;
    worstMonth: MonthlyMetrics | null;
  } {
    if (monthlyMetrics.length === 0) {
      return {
        totalMonths: 0,
        profitableMonths: 0,
        unprofitableMonths: 0,
        monthlyWinRate: 0,
        avgMonthlyReturn: 0,
        bestMonth: null,
        worstMonth: null,
      };
    }

    const profitableMonths = monthlyMetrics.filter(m => m.netPnL > 0);
    const unprofitableMonths = monthlyMetrics.filter(m => m.netPnL < 0);
    const monthlyWinRate = (profitableMonths.length / monthlyMetrics.length) * 100;

    const bestMonth = monthlyMetrics.reduce((best, current) =>
      current.netPnL > best.netPnL ? current : best
    );
    const worstMonth = monthlyMetrics.reduce((worst, current) =>
      current.netPnL < worst.netPnL ? current : worst
    );

    const avgMonthlyReturn = monthlyMetrics.reduce((sum, m) => sum + m.netPnL, 0) / monthlyMetrics.length;

    return {
      totalMonths: monthlyMetrics.length,
      profitableMonths: profitableMonths.length,
      unprofitableMonths: unprofitableMonths.length,
      monthlyWinRate,
      avgMonthlyReturn,
      bestMonth,
      worstMonth,
    };
  }
}

export const monthlyPerformanceCalculator = new MonthlyPerformanceCalculator();
export default monthlyPerformanceCalculator;
