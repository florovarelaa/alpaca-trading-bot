import Alpaca from '@alpacahq/alpaca-trade-api';
import config from '../config/config';
import logger from '../utils/logger';

/**
 * Types for Alpaca API responses
 */
export interface Position {
  symbol: string;
  qty: string;
  avg_entry_price: string;
  current_price: string;
  market_value: string;
  unrealized_pl: string;
  unrealized_plpc: string;
}

export interface Order {
  id: string;
  symbol: string;
  qty: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop' | 'stop_limit';
  time_in_force: string;
  filled_avg_price: string | null;
  status: string;
  created_at: string;
  filled_at: string | null;
}

export interface Account {
  id: string;
  account_number: string;
  status: string;
  currency: string;
  cash: string;
  portfolio_value: string;
  buying_power: string;
  equity: string;
  last_equity: string;
  daytrading_buying_power: string;
  regt_buying_power: string;
}

/**
 * Alpaca API Client Wrapper
 * Provides a clean interface to interact with Alpaca's trading API
 */
export class AlpacaClient {
  private client: Alpaca;

  constructor() {
    this.client = new Alpaca({
      keyId: config.alpaca.keyId,
      secretKey: config.alpaca.secretKey,
      baseUrl: config.alpaca.baseUrl,
      paper: config.alpaca.paper,
    });

    logger.info('Alpaca client initialized', {
      baseUrl: config.alpaca.baseUrl,
      paper: config.alpaca.paper,
    });
  }

  /**
   * Get account information
   */
  async getAccount(): Promise<Account> {
    try {
      const account = await this.client.getAccount();
      logger.debug('Account info retrieved', {
        equity: account.equity,
        cash: account.cash,
        buyingPower: account.buying_power,
      });
      return account as Account;
    } catch (error) {
      logger.error('Failed to get account info', { error });
      throw error;
    }
  }

  /**
   * Get current positions
   */
  async getPositions(): Promise<Position[]> {
    try {
      const positions = await this.client.getPositions();
      logger.debug(`Retrieved ${positions.length} positions`);
      return positions as Position[];
    } catch (error) {
      logger.error('Failed to get positions', { error });
      throw error;
    }
  }

  /**
   * Get position for a specific symbol
   */
  async getPosition(symbol: string): Promise<Position | null> {
    try {
      const position = await this.client.getPosition(symbol);
      logger.debug('Position retrieved', { symbol, qty: position.qty });
      return position as Position;
    } catch (error: any) {
      // Position not found is not an error, just return null
      if (error.response && error.response.status === 404) {
        logger.debug('No position found for symbol', { symbol });
        return null;
      }
      logger.error('Failed to get position', { symbol, error });
      throw error;
    }
  }

  /**
   * Place a market buy order
   */
  async buy(symbol: string, quantity: number): Promise<Order> {
    try {
      logger.info('Placing BUY order', { symbol, quantity });

      const order = await this.client.createOrder({
        symbol,
        qty: quantity,
        side: 'buy',
        type: 'market',
        time_in_force: 'gtc', // Good til cancelled
      });

      logger.info('BUY order placed successfully', {
        orderId: order.id,
        symbol,
        quantity,
        status: order.status,
      });

      return order as Order;
    } catch (error) {
      logger.error('Failed to place BUY order', { symbol, quantity, error });
      throw error;
    }
  }

  /**
   * Place a market sell order
   */
  async sell(symbol: string, quantity: number): Promise<Order> {
    try {
      logger.info('Placing SELL order', { symbol, quantity });

      const order = await this.client.createOrder({
        symbol,
        qty: quantity,
        side: 'sell',
        type: 'market',
        time_in_force: 'gtc',
      });

      logger.info('SELL order placed successfully', {
        orderId: order.id,
        symbol,
        quantity,
        status: order.status,
      });

      return order as Order;
    } catch (error) {
      logger.error('Failed to place SELL order', { symbol, quantity, error });
      throw error;
    }
  }

  /**
   * Place a limit order (buy or sell)
   */
  async limitOrder(
    symbol: string,
    quantity: number,
    side: 'buy' | 'sell',
    limitPrice: number
  ): Promise<Order> {
    try {
      logger.info('Placing LIMIT order', { symbol, quantity, side, limitPrice });

      const order = await this.client.createOrder({
        symbol,
        qty: quantity,
        side,
        type: 'limit',
        time_in_force: 'gtc',
        limit_price: limitPrice,
      });

      logger.info('LIMIT order placed successfully', {
        orderId: order.id,
        symbol,
        quantity,
        side,
        limitPrice,
        status: order.status,
      });

      return order as Order;
    } catch (error) {
      logger.error('Failed to place LIMIT order', { symbol, quantity, side, limitPrice, error });
      throw error;
    }
  }

  /**
   * Cancel an order
   */
  async cancelOrder(orderId: string): Promise<void> {
    try {
      await this.client.cancelOrder(orderId);
      logger.info('Order cancelled', { orderId });
    } catch (error) {
      logger.error('Failed to cancel order', { orderId, error });
      throw error;
    }
  }

  /**
   * Get all orders (open or all)
   */
  async getOrders(status: 'open' | 'closed' | 'all' = 'open'): Promise<Order[]> {
    try {
      const orders = await this.client.getOrders({ status } as any);
      logger.debug(`Retrieved ${orders.length} ${status} orders`);
      return orders as Order[];
    } catch (error) {
      logger.error('Failed to get orders', { status, error });
      throw error;
    }
  }

  /**
   * Get a specific order by ID
   */
  async getOrder(orderId: string): Promise<Order> {
    try {
      const order = await this.client.getOrder(orderId);
      logger.debug('Order retrieved', { orderId, status: order.status });
      return order as Order;
    } catch (error) {
      logger.error('Failed to get order', { orderId, error });
      throw error;
    }
  }

  /**
   * Close all positions
   */
  async closeAllPositions(): Promise<void> {
    try {
      await this.client.closeAllPositions();
      logger.info('All positions closed');
    } catch (error) {
      logger.error('Failed to close all positions', { error });
      throw error;
    }
  }

  /**
   * Close a specific position
   */
  async closePosition(symbol: string): Promise<Order> {
    try {
      const order = await this.client.closePosition(symbol);
      logger.info('Position closed', { symbol });
      return order as Order;
    } catch (error) {
      logger.error('Failed to close position', { symbol, error });
      throw error;
    }
  }

  /**
   * Check if the market is open
   * Note: Crypto markets are 24/7, but this is useful for future multi-asset support
   */
  async isMarketOpen(): Promise<boolean> {
    try {
      const clock = await this.client.getClock();
      return clock.is_open;
    } catch (error) {
      logger.error('Failed to check market status', { error });
      throw error;
    }
  }

  /**
   * Get the raw Alpaca client for advanced operations
   */
  getRawClient(): Alpaca {
    return this.client;
  }
}

// Export a singleton instance
export const alpacaClient = new AlpacaClient();
export default alpacaClient;
