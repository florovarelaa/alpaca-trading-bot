# Alpaca Bitcoin Paper Trading Bot - Project Goals

## Project Overview

**Project Name:** Alpaca Bitcoin Paper Trading Bot
**Mission:** Build a TypeScript-based algorithmic trading bot for Bitcoin using Alpaca's paper trading API
**Philosophy:** Start simple, test rigorously, scale methodically

### Why This Project?
- Learn algorithmic trading with real market data (paper trading)
- Build a foundation for automated trading systems
- Test strategies against historical data before risking real capital
- Create a scalable framework for running multiple strategies simultaneously

---

## Technical Stack

| Component | Technology |
|-----------|------------|
| **Language** | TypeScript (Node.js runtime) |
| **Trading Platform** | Alpaca API (Paper Trading) |
| **Primary Asset** | Bitcoin (BTC/USD) |
| **Strategy (Phase 1)** | Simple Moving Average (SMA) Crossover |
| **Key Libraries** | @alpacahq/alpaca-trade-api, dotenv, winston (logging) |
| **Runtime** | Node.js v18+ |

---

## Trading Strategy - SMA Crossover (Initial)

### Strategy Description
The Simple Moving Average (SMA) Crossover is a classic trend-following strategy that uses two moving averages to identify buy and sell signals.

### Parameters (Configurable)
- **Short-term SMA:** 9 periods (faster moving average)
- **Long-term SMA:** 21 periods (slower moving average)
- **Timeframe:** 5-minute bars
- **Execution Interval:** Every 5 minutes

### Signals
- **Buy Signal:** Short SMA crosses **above** Long SMA (bullish trend)
- **Sell Signal:** Short SMA crosses **below** Long SMA (bearish trend)

### Why SMA Crossover?
- Simple to understand and implement
- Well-documented strategy with historical performance data
- Good starting point for learning algorithmic trading
- Easy to optimize and backtest

---

## Risk Management Rules

| Rule | Value | Notes |
|------|-------|-------|
| **Max Position Size** | 10% of portfolio | Prevents over-concentration in single trade |
| **Stop-Loss** | 2% | Exit losing positions early |
| **Take-Profit** | 5% | Lock in profits at target |
| **Max Trades/Day** | 5 trades | Safety limit to prevent runaway trading |
| **Volatility Filter** | TBD | Pause trading during extreme volatility |

### Position Sizing Formula
```
Position Size = (Account Balance * Max Position %) / Current BTC Price
```

---

## Development Phases

### Phase 1: MVP (Minimum Viable Product)
**Goal:** Get a basic bot running in paper trading mode

#### Tasks:
- [x] Set up TypeScript project structure
- [x] Install and configure dependencies
- [x] Alpaca API integration
- [x] Implement SMA crossover strategy
- [x] 5-minute interval execution loop
- [x] Basic logging system (console + file)
- [x] Paper trading execution (buy/sell orders)
- [x] Manual start/stop capability

#### Success Criteria:
- Bot connects to Alpaca API successfully
- Executes at least 1 complete buy/sell cycle
- Runs continuously for 24 hours without crashes
- All trades are logged accurately

#### Estimated Timeline: 1-2 weeks

---

### Phase 2: Backtesting Engine
**Goal:** Test strategy against historical data and optimize parameters

#### Tasks:
- [x] Build historical data fetcher (2023-2025, 2 years of BTC data)
- [x] Create backtest runner with SMA strategy
- [x] Implement performance metrics calculator:
  - Total return (%)
  - Win rate (%)
  - Maximum drawdown (%)
  - Sharpe ratio
  - Number of trades
  - Average profit per trade
  - Profit factor (gross profit / gross loss)
- [x] Parameter optimization (finding best SMA periods)
- [x] Iterate until "green" (positive returns over 2-year period)

#### Success Criteria:
- **Positive returns** over 2023-2025 period (2 years)
- **Maximum drawdown** < 20%
- **Win rate** > 45%
- **Sharpe ratio** > 1.0 (risk-adjusted returns)
- At least 50 trades executed in backtest period

#### Estimated Timeline: 1-2 weeks

---

### Phase 3: Production Readiness
**Goal:** Make the bot robust, reliable, and production-ready

#### Tasks:
- [x] Robust error handling and recovery
  - Network failures
  - API errors
  - Invalid data handling
- [x] Comprehensive logging
  - File-based logs with rotation
  - Different log levels (debug, info, warn, error)
  - Trade history logging
- [x] Health monitoring
  - Heartbeat mechanism
  - Account balance tracking
  - Position monitoring
- [x] Graceful shutdown handling
  - Close positions on shutdown (optional)
  - Save state before exit
  - Clean process termination
- [x] Configuration management
  - Environment-based settings (dev/prod)
  - External config files
  - Parameter validation
- [x] Alerts and notifications (email, Discord, Telegram)

#### Success Criteria:
- Bot runs continuously for 7 days without manual intervention
- All errors are caught and logged
- Bot recovers from API failures automatically
- Clean shutdown on SIGTERM/SIGINT signals

#### Estimated Timeline: 1 week

---

### Phase 4: Multi-Strategy Framework (Future)
**Goal:** Scale to support multiple strategies running simultaneously

#### Tasks:
- [x] Create strategy interface/abstraction
- [x] Implement additional strategies:
  - RSI Mean Reversion
  - Bollinger Bands Breakout
  - MACD Crossover
  - Custom strategies (TBD)
- [x] Portfolio allocation across strategies
- [x] Strategy performance comparison dashboard
- [x] Dynamic strategy weighting based on performance
- [x] Multi-asset support (ETH, stocks, etc.)

#### Architecture:
```
Portfolio Manager
├── Strategy 1 (SMA Crossover) - 25% allocation
├── Strategy 2 (RSI) - 25% allocation
├── Strategy 3 (Bollinger Bands) - 25% allocation
└── Strategy 4 (MACD) - 25% allocation
```

#### Success Criteria:
- 4+ strategies running simultaneously
- Each strategy independently backtested and optimized
- Portfolio manager coordinates trades to avoid conflicts
- Performance tracking per strategy
- Ability to enable/disable strategies individually

#### Estimated Timeline: 3-4 weeks

---

## Project Structure

```
alpaca/
├── .env                              # API credentials (gitignored)
├── .env.example                      # Template for .env file
├── .gitignore                        # Ignore sensitive files
├── package.json                      # Dependencies
├── package-lock.json                 # Locked dependency versions
├── tsconfig.json                     # TypeScript configuration
├── PROJECT_GOALS.md                  # This file
├── README.md                         # Setup and usage instructions
├── logs/                             # Log files (gitignored)
│   ├── bot.log                       # General bot logs
│   ├── trades.log                    # Trade execution logs
│   └── errors.log                    # Error logs
├── data/                             # Historical data cache (gitignored)
│   └── btc_historical.json           # Cached BTC price data
├── src/
│   ├── index.ts                      # Main entry point
│   ├── bot.ts                        # Core bot logic
│   ├── config/
│   │   └── config.ts                 # Configuration management
│   ├── services/
│   │   ├── alpaca-client.ts          # Alpaca API wrapper
│   │   └── data-service.ts           # Market data fetching
│   ├── strategies/
│   │   ├── strategy.interface.ts     # Strategy interface (for Phase 4)
│   │   └── sma-crossover.ts          # SMA strategy implementation
│   ├── backtesting/
│   │   ├── backtest-engine.ts        # Backtesting framework
│   │   └── performance-metrics.ts    # Calculate performance metrics
│   ├── risk-management/
│   │   └── position-sizer.ts         # Position sizing & risk controls
│   └── utils/
│       ├── logger.ts                 # Logging utility (Winston)
│       └── helpers.ts                # Helper functions
└── tests/
    └── test-connection.ts            # API connection test
```

---

## Important Notes

### Bitcoin Trading on Alpaca
- **24/7 Trading:** BTC/USD trades around the clock (unlike stocks with market hours)
- **Higher Volatility:** Crypto is more volatile than traditional assets
- **Fee Structure:** Different fee structure for crypto vs. stocks
- **Paper Trading:** Uses real market data but simulated trades (no real money)
- **Minimum Order:** Check Alpaca's minimum order size for BTC

### Backtesting Considerations
- **Data Source:** Historical 5-minute BTC/USD bars from Alpaca
- **Lookback Period:** 2 years (2023-2025)
- **Trading Fees:** Must account for trading fees in backtest (approx 0.1-0.3% per trade)
- **Slippage:** Assume some slippage on market orders
- **Parameter Optimization:** Test different SMA periods (e.g., 5/15, 9/21, 12/26, 20/50)
- **Overfitting Risk:** Be careful not to over-optimize to historical data

### Future Scaling (Phase 4)
- **Independent Strategies:** Each strategy runs with its own allocation
- **Portfolio Coordination:** Central manager prevents conflicting trades
- **Performance Tracking:** Track P&L per strategy
- **Dynamic Allocation:** Allocate more capital to better-performing strategies
- **Strategy On/Off:** Enable/disable strategies via config

---

## Development Milestones

### Milestone 1: Project Setup ✓
- [ ] Initialize TypeScript project
- [ ] Install dependencies
- [ ] Configure TypeScript (tsconfig.json)
- [ ] Set up folder structure
- [ ] Create .env.example file with Alpaca credentials template
- [ ] Create .gitignore
- [ ] Test API connection

**Completion Target:** Day 1

---

### Milestone 2: Core Infrastructure
- [ ] Build Alpaca client wrapper (services/alpaca-client.ts)
- [ ] Create logger utility (utils/logger.ts)
- [ ] Build configuration management (config/config.ts)
- [ ] Create market data service (services/data-service.ts)
- [ ] Test fetching BTC price data

**Completion Target:** Day 2-3

---

### Milestone 3: Strategy Implementation
- [ ] Implement SMA calculation logic
- [ ] Build crossover detection
- [ ] Create signal generation (buy/sell)
- [ ] Unit test strategy logic

**Completion Target:** Day 4-5

---

### Milestone 4: Trading Execution
- [ ] Build order placement logic (buy/sell)
- [ ] Implement position tracking
- [ ] Create risk management (position sizing, stop-loss, take-profit)
- [ ] Build 5-minute interval scheduler
- [ ] Test trade execution in paper trading

**Completion Target:** Day 6-7

---

### Milestone 5: MVP Testing
- [ ] Run bot in paper trading for 24 hours
- [ ] Verify trades execute correctly
- [ ] Check logging works properly
- [ ] Monitor for errors and crashes
- [ ] Fix any issues discovered

**Completion Target:** Day 8-10

---

### Milestone 6: Backtesting Engine
- [ ] Build historical data fetcher
- [ ] Create backtest runner
- [ ] Implement performance metrics calculator
- [ ] Run initial backtest on 2023-2025 data
- [ ] Analyze results

**Completion Target:** Day 11-14

---

### Milestone 7: Optimization
- [ ] Test different SMA parameter combinations
- [ ] Optimize risk parameters (stop-loss, take-profit, position size)
- [ ] Iterate until "green" over 2-year period
- [ ] Document optimal parameters

**Completion Target:** Day 15-21

---

### Milestone 8: Production Ready
- [ ] Enhanced error handling
- [ ] Process monitoring and health checks
- [ ] Graceful shutdown implementation
- [ ] Production configuration
- [ ] Final testing and validation

**Completion Target:** Day 22-28

---

## Success Criteria

### Phase 1 Success (MVP):
- ✅ Bot connects to Alpaca API successfully
- ✅ Executes at least 1 complete buy/sell cycle in paper trading
- ✅ Runs continuously for 24 hours without crashes
- ✅ Accurate trade logging with timestamps
- ✅ SMA signals generated correctly

### Phase 2 Success (Backtesting):
- ✅ **Positive returns** over 2023-2025 period (2 years)
- ✅ **Maximum drawdown** < 20%
- ✅ **Win rate** > 45%
- ✅ **Sharpe ratio** > 1.0 (risk-adjusted returns)
- ✅ At least 50 trades in backtest period
- ✅ Strategy parameters optimized and documented

### Phase 3 Success (Production):
- ✅ Bot runs 7+ days without manual intervention
- ✅ All errors caught and logged
- ✅ Automatic recovery from API failures
- ✅ Clean shutdown on signals

### Phase 4 Success (Multi-Strategy):
- ✅ 4+ strategies running simultaneously
- ✅ Per-strategy performance tracking
- ✅ Portfolio manager prevents trade conflicts
- ✅ Dynamic allocation based on performance

---

## Key Performance Indicators (KPIs)

### Trading Performance:
- **Total Return:** Target > 15% annually
- **Win Rate:** Target > 50%
- **Profit Factor:** Target > 1.5 (gross profit / gross loss)
- **Max Drawdown:** Target < 15%
- **Sharpe Ratio:** Target > 1.0
- **Average Trade:** Target > 1% profit

### Technical Performance:
- **Uptime:** Target > 99%
- **API Error Rate:** Target < 1%
- **Average Response Time:** Target < 500ms
- **Missed Signals:** Target = 0

---

## Risk Warnings

⚠️ **Important Disclaimers:**

1. **Paper Trading Only (Initially):** This bot starts with paper trading. NEVER use real money until thoroughly tested.

2. **No Guaranteed Profits:** Past performance (backtesting) does not guarantee future results.

3. **Market Risk:** Cryptocurrency markets are highly volatile. Prices can move dramatically in short periods.

4. **Technical Risk:** Bugs, API failures, or connectivity issues can lead to unexpected behavior.

5. **Regulatory Compliance:** Ensure compliance with local regulations regarding algorithmic trading.

6. **Continuous Monitoring:** Even automated bots need supervision and periodic review.

---

## Next Steps

1. **Get Alpaca Account:**
   - Sign up at https://alpaca.markets
   - Enable paper trading
   - Get API Key and Secret Key

2. **Set Up Development Environment:**
   - Install Node.js v18+
   - Install TypeScript
   - Clone/create project repository

3. **Begin Phase 1:**
   - Follow Milestone 1 tasks
   - Set up project structure
   - Test API connection

4. **Iterate and Learn:**
   - Monitor bot performance
   - Analyze trades
   - Continuously improve strategy

---

## Resources

### Alpaca Documentation:
- API Docs: https://alpaca.markets/docs/
- JavaScript SDK: https://github.com/alpacahq/alpaca-trade-api-js
- Crypto Trading: https://alpaca.markets/docs/trading/crypto-trading

### Trading Strategy Resources:
- SMA Crossover: https://www.investopedia.com/articles/active-trading/052014/how-use-moving-average-buy-stocks.asp
- Backtesting Best Practices: https://www.quantstart.com/articles/Backtesting-Strategies

### TypeScript Resources:
- TypeScript Docs: https://www.typescriptlang.org/docs/
- Node.js Best Practices: https://github.com/goldbergyoni/nodebestpractices

---

## Changelog

| Date | Version | Changes |
|------|---------|---------|
| 2025-10-25 | 1.0.0 | Initial project goals document created |

---

**Let's build something great! 🚀**
