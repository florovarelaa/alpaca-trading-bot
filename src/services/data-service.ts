import { alpacaClient } from './alpaca-client';
import logger from '../utils/logger';

/**
 * For crypto, Alpaca data API uses the same format as trading: BTC/USD
 * No conversion needed!
 */
function toDataSymbol(symbol: string): string {
  return symbol;
}

/**
 * Bar data structure (OHLCV - Open, High, Low, Close, Volume)
 */
export interface Bar {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * Timeframe options for historical data
 */
export type Timeframe = '1Min' | '5Min' | '15Min' | '1Hour' | '1Day';

/**
 * Market Data Service
 * Handles fetching and managing market data from Alpaca
 */
export class DataService {
  /**
   * Get latest price for a symbol
   */
  async getLatestPrice(symbol: string): Promise<number> {
    try {
      const client = alpacaClient.getRawClient();
      const dataSymbol = toDataSymbol(symbol);

      // Get latest crypto trade
      const latestTrades = await client.getLatestCryptoTrades([dataSymbol]);

      if (!latestTrades || latestTrades.size === 0) {
        throw new Error(`No price data available for ${symbol}`);
      }

      const trade = latestTrades.get(dataSymbol);
      if (!trade || !trade.Price) {
        throw new Error(`No price data available for ${symbol}`);
      }

      const price = parseFloat(trade.Price.toString());
      logger.debug('Latest price retrieved', { symbol, dataSymbol, price });

      return price;
    } catch (error) {
      logger.error('Failed to get latest price', { symbol, error });
      throw error;
    }
  }

  /**
   * Get historical bars (OHLCV data)
   */
  async getHistoricalBars(
    symbol: string,
    timeframe: Timeframe,
    start: Date,
    end: Date,
    limit?: number
  ): Promise<Bar[]> {
    try {
      const client = alpacaClient.getRawClient();
      const dataSymbol = toDataSymbol(symbol);

      logger.debug('Fetching historical crypto bars', {
        symbol,
        dataSymbol,
        timeframe,
        start: start.toISOString(),
        end: end.toISOString(),
        limit,
      });

      const barsResponse = await client.getCryptoBars([dataSymbol], {
        start: start.toISOString(),
        end: end.toISOString(),
        timeframe,
        limit,
      });

      const result: Bar[] = [];

      // getCryptoBars returns a Map of symbol => CryptoBar[]
      // Convert to our Bar interface
      for await (const [sym, barArray] of barsResponse) {
        if (sym === dataSymbol && Array.isArray(barArray)) {
          for (const bar of barArray) {
            result.push({
              timestamp: new Date(bar.Timestamp),
              open: parseFloat(bar.Open.toString()),
              high: parseFloat(bar.High.toString()),
              low: parseFloat(bar.Low.toString()),
              close: parseFloat(bar.Close.toString()),
              volume: parseFloat(bar.Volume.toString()),
            });
          }
        }
      }

      logger.debug(`Retrieved ${result.length} bars`, { symbol, dataSymbol, timeframe });

      return result;
    } catch (error) {
      logger.error('Failed to get historical bars', {
        symbol,
        timeframe,
        start,
        end,
        error,
      });
      throw error;
    }
  }

  /**
   * Get recent bars (last N bars)
   */
  async getRecentBars(
    symbol: string,
    timeframe: Timeframe,
    count: number
  ): Promise<Bar[]> {
    try {
      // Calculate start date based on timeframe and count
      const end = new Date();
      const start = this.calculateStartDate(timeframe, count);

      const bars = await this.getHistoricalBars(symbol, timeframe, start, end);

      // Return the last 'count' bars
      return bars.slice(-count);
    } catch (error) {
      logger.error('Failed to get recent bars', { symbol, timeframe, count, error });
      throw error;
    }
  }

  /**
   * Get closing prices from bars
   */
  getClosingPrices(bars: Bar[]): number[] {
    return bars.map(bar => bar.close);
  }

  /**
   * Calculate start date based on timeframe and number of periods
   */
  private calculateStartDate(timeframe: Timeframe, periods: number): Date {
    const now = new Date();
    let minutesBack: number;

    switch (timeframe) {
      case '1Min':
        minutesBack = periods * 1;
        break;
      case '5Min':
        minutesBack = periods * 5;
        break;
      case '15Min':
        minutesBack = periods * 15;
        break;
      case '1Hour':
        minutesBack = periods * 60;
        break;
      case '1Day':
        minutesBack = periods * 24 * 60;
        break;
      default:
        minutesBack = periods * 5; // Default to 5 minutes
    }

    // Add extra buffer to ensure we get enough data
    minutesBack = Math.ceil(minutesBack * 1.5);

    return new Date(now.getTime() - minutesBack * 60 * 1000);
  }

  /**
   * Get snapshot (latest quote and trade)
   */
  async getSnapshot(symbol: string): Promise<{
    latestTrade: { price: number; timestamp: Date };
    latestQuote: { bid: number; ask: number; timestamp: Date };
  }> {
    try {
      const client = alpacaClient.getRawClient();
      const dataSymbol = toDataSymbol(symbol);
      const snapshots = await client.getCryptoSnapshots([dataSymbol]);

      const snapshot = snapshots.get(dataSymbol);
      if (!snapshot) {
        throw new Error(`No snapshot data available for ${symbol}`);
      }

      return {
        latestTrade: {
          price: parseFloat(snapshot.LatestTrade.Price.toString()),
          timestamp: new Date(snapshot.LatestTrade.Timestamp),
        },
        latestQuote: {
          bid: parseFloat(snapshot.LatestQuote.BidPrice.toString()),
          ask: parseFloat(snapshot.LatestQuote.AskPrice.toString()),
          timestamp: new Date(snapshot.LatestQuote.Timestamp),
        },
      };
    } catch (error) {
      logger.error('Failed to get snapshot', { symbol, error });
      throw error;
    }
  }
}

// Export singleton instance
export const dataService = new DataService();
export default dataService;
