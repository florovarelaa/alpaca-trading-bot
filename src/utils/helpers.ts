/**
 * Utility helper functions for the trading bot
 */

/**
 * Calculate Simple Moving Average (SMA)
 * @param data Array of numbers (typically closing prices)
 * @param period Number of periods to calculate average over
 * @returns SMA value or null if not enough data
 */
export function calculateSMA(data: number[], period: number): number | null {
  if (data.length < period) {
    return null;
  }

  const slice = data.slice(-period);
  const sum = slice.reduce((acc, val) => acc + val, 0);
  return sum / period;
}

/**
 * Calculate multiple SMAs for trend analysis
 * @param data Array of numbers (typically closing prices)
 * @param periods Array of periods to calculate
 * @returns Object with SMA values for each period
 */
export function calculateMultipleSMAs(
  data: number[],
  periods: number[]
): Record<number, number | null> {
  const smas: Record<number, number | null> = {};

  for (const period of periods) {
    smas[period] = calculateSMA(data, period);
  }

  return smas;
}

/**
 * Detect crossover between two moving averages
 * @param shortSMA Current short-term SMA
 * @param longSMA Current long-term SMA
 * @param prevShortSMA Previous short-term SMA
 * @param prevLongSMA Previous long-term SMA
 * @returns 'bullish' (golden cross), 'bearish' (death cross), or null
 */
export function detectCrossover(
  shortSMA: number,
  longSMA: number,
  prevShortSMA: number,
  prevLongSMA: number
): 'bullish' | 'bearish' | null {
  // Bullish crossover (golden cross): short SMA crosses above long SMA
  if (prevShortSMA <= prevLongSMA && shortSMA > longSMA) {
    return 'bullish';
  }

  // Bearish crossover (death cross): short SMA crosses below long SMA
  if (prevShortSMA >= prevLongSMA && shortSMA < longSMA) {
    return 'bearish';
  }

  return null;
}

/**
 * Format number as USD currency
 * @param amount Number to format
 * @returns Formatted currency string
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format number as percentage
 * @param value Number to format (e.g., 0.05 = 5%)
 * @param decimals Number of decimal places
 * @returns Formatted percentage string
 */
export function formatPercent(value: number, decimals: number = 2): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Calculate percentage change
 * @param oldValue Previous value
 * @param newValue Current value
 * @returns Percentage change (e.g., 0.05 = 5% increase)
 */
export function percentChange(oldValue: number, newValue: number): number {
  if (oldValue === 0) return 0;
  return (newValue - oldValue) / oldValue;
}

/**
 * Round to specified decimal places
 * @param num Number to round
 * @param decimals Number of decimal places
 * @returns Rounded number
 */
export function roundTo(num: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}

/**
 * Sleep for specified milliseconds
 * @param ms Milliseconds to sleep
 * @returns Promise that resolves after delay
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check if market is open (24/7 for crypto)
 * @returns Always true for cryptocurrency markets
 */
export function isMarketOpen(): boolean {
  // Crypto markets are always open (24/7)
  return true;
}

/**
 * Validate environment variables
 * @param required Array of required environment variable names
 * @throws Error if any required variable is missing
 */
export function validateEnvVars(required: string[]): void {
  const missing = required.filter(varName => !process.env[varName]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please check your .env file and ensure all required variables are set.'
    );
  }
}

/**
 * Safe parse of environment variable to number
 * @param value Environment variable value
 * @param defaultValue Default value if parsing fails
 * @returns Parsed number or default
 */
export function parseEnvNumber(value: string | undefined, defaultValue: number): number {
  if (!value) return defaultValue;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Safe parse of environment variable to integer
 * @param value Environment variable value
 * @param defaultValue Default value if parsing fails
 * @returns Parsed integer or default
 */
export function parseEnvInt(value: string | undefined, defaultValue: number): number {
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}
