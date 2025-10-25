# Alpaca Bitcoin Paper Trading Bot

A TypeScript-based algorithmic trading bot for Bitcoin using Alpaca's paper trading API. This bot implements a Simple Moving Average (SMA) Crossover strategy and includes comprehensive backtesting capabilities.

## Features

- **Paper Trading**: Safe testing with simulated funds and real market data
- **SMA Crossover Strategy**: Classic trend-following strategy using two moving averages
- **Risk Management**: Built-in position sizing, stop-loss, and take-profit
- **Backtesting Engine**: Test strategies against 2+ years of historical data
- **Performance Metrics**: Comprehensive analysis including Sharpe ratio, win rate, drawdown
- **Automated Trading**: Runs continuously with configurable check intervals
- **Comprehensive Logging**: Detailed logs for trades, errors, and bot activity

## Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Getting Alpaca API Keys](#getting-alpaca-api-keys)
- [Usage](#usage)
  - [Test Connection](#test-connection)
  - [Run Backtest](#run-backtest)
  - [Run Live Paper Trading](#run-live-paper-trading)
- [Strategy](#strategy)
- [Risk Management](#risk-management)
- [Project Structure](#project-structure)
- [Monitoring](#monitoring)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Disclaimer](#disclaimer)

## Prerequisites

- **Node.js** v18 or higher
- **npm** or **yarn**
- **Alpaca Account** (free paper trading account)
- **Basic TypeScript/JavaScript knowledge**

## Installation

1. **Clone or navigate to the project directory:**

```bash
cd alpaca
```

2. **Install dependencies:**

```bash
npm install
```

3. **Build the TypeScript project:**

```bash
npm run build
```

## Configuration

1. **Copy the example environment file:**

```bash
cp .env.example .env
```

2. **Edit `.env` and add your Alpaca API credentials:**

```env
# Alpaca API Configuration
ALPACA_API_KEY=your_paper_api_key_here
ALPACA_API_SECRET=your_paper_api_secret_here
ALPACA_BASE_URL=https://paper-api.alpaca.markets

# Trading Configuration
SYMBOL=BTC/USD
TIMEFRAME=5Min

# Strategy Parameters (SMA Crossover)
SHORT_SMA_PERIOD=9
LONG_SMA_PERIOD=21

# Risk Management
MAX_POSITION_SIZE_PERCENT=10
STOP_LOSS_PERCENT=2
TAKE_PROFIT_PERCENT=5
MAX_TRADES_PER_DAY=5

# Bot Configuration
CHECK_INTERVAL_MS=300000
LOG_LEVEL=info

# Environment
NODE_ENV=development
```

## Getting Alpaca API Keys

1. Go to [Alpaca Markets](https://alpaca.markets/) and sign up for a free account
2. Navigate to **Paper Trading** section
3. Go to **Dashboard** → **Your API Keys**
4. Click **Generate New Key** (or **View** if you already have keys)
5. Copy the **API Key** and **Secret Key**
6. Paste them into your `.env` file

**Important**:
- Use **Paper Trading** keys, NOT live trading keys
- Never commit your `.env` file to version control
- Keep your API keys secret

## Usage

### Test Connection

Before running the bot, verify that your API credentials work:

```bash
npm run test-connection
```

You should see output like:

```
=============================================================
ALPACA API CONNECTION TEST
=============================================================

[1/5] Testing Configuration...
  ✓ Configuration loaded successfully

[2/5] Testing Account Access...
  - Account ID: PA...
  - Status: ACTIVE
  - Equity: $100,000.00
  ✓ Account access successful

...

✓ ALL TESTS PASSED - CONNECTION SUCCESSFUL!
```

### Run Backtest

Test your strategy against historical data (2023-2025):

```bash
npm run backtest
```

This will:
1. Fetch 2 years of historical BTC data
2. Simulate the SMA Crossover strategy
3. Calculate comprehensive performance metrics
4. Display results including win rate, profit factor, Sharpe ratio, etc.

Example output:

```
=============================================================
BACKTEST PERFORMANCE METRICS
=============================================================

📊 RETURN METRICS:
  Starting Capital:     $10,000.00
  Ending Capital:       $12,500.00
  Total Return:         $2,500.00 (25.00%)
  Annualized Return:    12.50%

📈 TRADE STATISTICS:
  Total Trades:         52
  Winning Trades:       28
  Losing Trades:        24
  Win Rate:             53.85%

...
```

### Run Live Paper Trading

Start the bot for live paper trading:

```bash
npm run dev
```

Or, for production mode:

```bash
npm run build
npm start
```

The bot will:
1. Connect to Alpaca API
2. Start checking for trading signals every 5 minutes (configurable)
3. Execute trades automatically based on strategy
4. Log all activity to console and log files

**To stop the bot**: Press `Ctrl+C`

## Strategy

### SMA Crossover Strategy

The bot uses a Simple Moving Average (SMA) Crossover strategy:

- **Short SMA**: 9 periods (default)
- **Long SMA**: 21 periods (default)
- **Timeframe**: 5-minute bars (default)

**Trading Signals:**

- **BUY (Golden Cross)**: When the short SMA crosses **above** the long SMA
  - Indicates a potential uptrend
  - Bot opens a long position

- **SELL (Death Cross)**: When the short SMA crosses **below** the long SMA
  - Indicates a potential downtrend
  - Bot closes any existing position

### Why This Strategy?

- **Simple to understand**: Easy to visualize and debug
- **Well-documented**: Widely used in trading
- **Good starting point**: Establishes foundation for more complex strategies
- **Backtestable**: Clear entry/exit rules

## Risk Management

The bot includes several risk management features:

| Feature | Default | Description |
|---------|---------|-------------|
| **Position Size** | 10% | Maximum % of portfolio per trade |
| **Stop Loss** | 2% | Auto-exit if position loses 2% |
| **Take Profit** | 5% | Auto-exit if position gains 5% |
| **Max Trades/Day** | 5 | Prevents over-trading |

All parameters are configurable in `.env`.

### Position Sizing

The bot calculates position size as:

```
Position Size = (Account Equity × Max Position %) / Current BTC Price
```

Example:
- Account Equity: $10,000
- Max Position: 10%
- BTC Price: $50,000

Position Size = ($10,000 × 10%) / $50,000 = 0.02 BTC

## Project Structure

```
alpaca/
├── src/
│   ├── index.ts                  # Main entry point
│   ├── bot.ts                    # Core bot logic
│   ├── config/
│   │   └── config.ts             # Configuration management
│   ├── services/
│   │   ├── alpaca-client.ts      # Alpaca API wrapper
│   │   └── data-service.ts       # Market data fetching
│   ├── strategies/
│   │   └── sma-crossover.ts      # SMA strategy implementation
│   ├── backtesting/
│   │   ├── backtest-engine.ts    # Backtesting framework
│   │   └── performance-metrics.ts # Performance calculations
│   ├── risk-management/
│   │   └── position-sizer.ts     # Position sizing & risk controls
│   └── utils/
│       ├── logger.ts             # Logging utility
│       └── helpers.ts            # Helper functions
├── tests/
│   └── test-connection.ts        # API connection test
├── logs/                         # Log files (auto-generated)
├── .env                          # Your API credentials
├── .env.example                  # Template for .env
├── package.json                  # Dependencies
├── tsconfig.json                 # TypeScript config
├── PROJECT_GOALS.md              # Detailed project roadmap
└── README.md                     # This file
```

## Monitoring

### Log Files

The bot creates three types of log files in the `logs/` directory:

1. **bot-YYYY-MM-DD.log**: General bot activity
2. **error-YYYY-MM-DD.log**: Errors only
3. **trades-YYYY-MM-DD.log**: Trade executions

Logs are rotated daily and kept for 14-90 days depending on type.

### Console Output

The bot prints real-time updates to the console:

```
[2025-01-25 10:30:00] [info]: Running trading cycle...
[2025-01-25 10:30:01] [info]: Current market data { symbol: 'BTC/USD', price: '$45,234.50' }
[2025-01-25 10:30:02] [info]: Strategy analysis { signal: 'BUY', shortSMA: 45100, longSMA: 44800 }
[2025-01-25 10:30:03] [info]: Opening BUY position...
```

### Checking Bot Status

While the bot is running, you can check:

- **Current positions**: Log in to Alpaca paper trading dashboard
- **Account equity**: Displayed in logs every trading cycle
- **Trade history**: Check `logs/trades-*.log`

## Troubleshooting

### Connection Errors

**Problem**: `401 Unauthorized` or `403 Forbidden`

**Solution**:
- Verify your API keys in `.env` are correct
- Ensure you're using **paper trading** keys, not live keys
- Check that keys haven't expired

### No Data Returned

**Problem**: `No price data available for BTC/USD`

**Solution**:
- Check your internet connection
- Verify Alpaca API status: https://status.alpaca.markets
- Try the `test-connection` script to diagnose

### Bot Not Trading

**Problem**: Bot runs but doesn't execute trades

**Solution**:
- Check logs for strategy signals (BUY/SELL)
- SMA crossovers may be rare - try adjusting SMA periods
- Verify you haven't hit max trades per day limit
- Check account has sufficient buying power

### TypeScript Errors

**Problem**: Build fails with TypeScript errors

**Solution**:
```bash
npm install
npm run clean
npm run build
```

## Roadmap

### Phase 1: MVP ✅ (Completed)
- [x] Basic bot infrastructure
- [x] SMA Crossover strategy
- [x] Paper trading execution
- [x] Risk management

### Phase 2: Backtesting (In Progress)
- [x] Backtesting engine
- [x] Performance metrics
- [ ] Test on 2023-2025 data
- [ ] Optimize parameters

### Phase 3: Production Readiness
- [ ] Enhanced error handling
- [ ] Health monitoring
- [ ] Email/Discord notifications
- [ ] Web dashboard

### Phase 4: Multi-Strategy (Future)
- [ ] Strategy interface
- [ ] Multiple strategies (RSI, Bollinger Bands, MACD)
- [ ] Portfolio manager
- [ ] Dynamic allocation

See [PROJECT_GOALS.md](PROJECT_GOALS.md) for detailed roadmap.

## FAQ

**Q: Is this safe to use?**
A: Yes, when using **paper trading**. Paper trading uses simulated money, so there's no financial risk. Never use this bot with real money until you've thoroughly tested it.

**Q: Can I use this for real trading?**
A: Not recommended without extensive testing and modifications. This is a learning project. Real trading involves significant financial risk.

**Q: What are the fees?**
A: In paper trading, there are no real fees. However, the backtest engine simulates a 0.1% trading fee for realistic results.

**Q: Can I trade other cryptocurrencies?**
A: Yes! Change the `SYMBOL` in `.env` to `ETH/USD`, `LTC/USD`, etc. Check Alpaca's supported crypto list.

**Q: Can I trade stocks?**
A: Yes, but you'll need to modify the bot to respect market hours (stocks don't trade 24/7 like crypto).

**Q: How do I optimize the strategy?**
A: Run backtests with different SMA periods. Try combinations like 5/15, 12/26, 20/50. Pick the one with best risk-adjusted returns.

## Disclaimer

⚠️ **IMPORTANT DISCLAIMERS**:

1. **Educational Purpose**: This project is for educational purposes only.

2. **No Financial Advice**: This is not financial advice. Do not make investment decisions based solely on this bot.

3. **No Guaranteed Profits**: Past performance (backtesting) does not guarantee future results.

4. **Use at Your Own Risk**: If you choose to use this bot with real money, you do so at your own risk.

5. **Market Risk**: Cryptocurrency markets are highly volatile. You can lose money trading.

6. **Not Production-Ready**: This bot is a learning project, not a production-ready trading system.

7. **Regulatory Compliance**: Ensure compliance with your local laws and regulations regarding algorithmic trading.

## Support

For issues, questions, or contributions:

- Check [PROJECT_GOALS.md](PROJECT_GOALS.md) for detailed documentation
- Review logs in `logs/` directory
- Run `npm run test-connection` to diagnose API issues

## License

MIT License - See LICENSE file for details

---

**Happy Trading! 🚀**

*Remember: Always use paper trading first. Never risk money you can't afford to lose.*
