/**
 * Test Connection Script
 * Verifies that Alpaca API credentials are working and the connection is successful
 */

import { alpacaClient } from '../src/services/alpaca-client';
import { dataService } from '../src/services/data-service';
import config from '../src/config/config';
import { formatCurrency } from '../src/utils/helpers';

async function testConnection() {
  console.log('='.repeat(60));
  console.log('ALPACA API CONNECTION TEST');
  console.log('='.repeat(60));
  console.log();

  try {
    // Test 1: Configuration
    console.log('[1/5] Testing Configuration...');
    console.log(`  - API Base URL: ${config.alpaca.baseUrl}`);
    console.log(`  - Paper Trading: ${config.alpaca.paper ? 'YES' : 'NO'}`);
    console.log(`  - Symbol: ${config.trading.symbol}`);
    console.log(`  - Timeframe: ${config.trading.timeframe}`);
    console.log('  ✓ Configuration loaded successfully');
    console.log();

    // Test 2: Account Information
    console.log('[2/5] Testing Account Access...');
    const account = await alpacaClient.getAccount();
    console.log(`  - Account ID: ${account.account_number}`);
    console.log(`  - Status: ${account.status}`);
    console.log(`  - Currency: ${account.currency}`);
    console.log(`  - Equity: ${formatCurrency(parseFloat(account.equity))}`);
    console.log(`  - Cash: ${formatCurrency(parseFloat(account.cash))}`);
    console.log(`  - Buying Power: ${formatCurrency(parseFloat(account.buying_power))}`);
    console.log('  ✓ Account access successful');
    console.log();

    // Test 3: Market Data
    console.log('[3/5] Testing Market Data Access...');
    const price = await dataService.getLatestPrice(config.trading.symbol);
    console.log(`  - Latest ${config.trading.symbol} Price: ${formatCurrency(price)}`);
    console.log('  ✓ Market data access successful');
    console.log();

    // Test 4: Historical Data
    console.log('[4/5] Testing Historical Data...');
    const bars = await dataService.getRecentBars(
      config.trading.symbol,
      config.trading.timeframe as any,
      10
    );
    console.log(`  - Retrieved ${bars.length} recent bars`);
    if (bars.length > 0) {
      const latestBar = bars[bars.length - 1];
      console.log(`  - Latest Bar:`);
      console.log(`    - Timestamp: ${latestBar.timestamp.toISOString()}`);
      console.log(`    - Open: ${formatCurrency(latestBar.open)}`);
      console.log(`    - High: ${formatCurrency(latestBar.high)}`);
      console.log(`    - Low: ${formatCurrency(latestBar.low)}`);
      console.log(`    - Close: ${formatCurrency(latestBar.close)}`);
      console.log(`    - Volume: ${latestBar.volume.toFixed(8)}`);
    }
    console.log('  ✓ Historical data access successful');
    console.log();

    // Test 5: Current Positions
    console.log('[5/5] Testing Positions Access...');
    const positions = await alpacaClient.getPositions();
    console.log(`  - Current Positions: ${positions.length}`);
    if (positions.length > 0) {
      positions.forEach((pos, idx) => {
        const pnl = parseFloat(pos.unrealized_pl);
        const pnlSign = pnl >= 0 ? '+' : '';
        console.log(`    ${idx + 1}. ${pos.symbol}: ${pos.qty} @ ${formatCurrency(parseFloat(pos.avg_entry_price))} (P&L: ${pnlSign}${formatCurrency(pnl)})`);
      });
    } else {
      console.log('    (No open positions)');
    }
    console.log('  ✓ Position access successful');
    console.log();

    // Success!
    console.log('='.repeat(60));
    console.log('✓ ALL TESTS PASSED - CONNECTION SUCCESSFUL!');
    console.log('='.repeat(60));
    console.log();
    console.log('You are ready to run the trading bot!');
    console.log();
    console.log('Next steps:');
    console.log('  1. Run: npm run dev');
    console.log('  2. Monitor the logs in the console');
    console.log('  3. Check logs/ folder for detailed logs');
    console.log();

    process.exit(0);
  } catch (error: any) {
    console.error();
    console.error('='.repeat(60));
    console.error('✗ CONNECTION TEST FAILED');
    console.error('='.repeat(60));
    console.error();
    console.error('Error:', error.message);
    console.error();

    if (error.message.includes('Missing required environment variables')) {
      console.error('SOLUTION:');
      console.error('  1. Copy .env.example to .env');
      console.error('  2. Add your Alpaca API credentials to .env');
      console.error('  3. Get your API keys from: https://app.alpaca.markets/paper/dashboard/overview');
    } else if (error.message.includes('401') || error.message.includes('403')) {
      console.error('SOLUTION:');
      console.error('  1. Check that your API keys are correct in .env');
      console.error('  2. Make sure you are using PAPER trading keys');
      console.error('  3. Verify keys at: https://app.alpaca.markets/paper/dashboard/overview');
    } else {
      console.error('SOLUTION:');
      console.error('  1. Check your internet connection');
      console.error('  2. Verify Alpaca service status');
      console.error('  3. Check the error message above for details');
    }

    console.error();
    process.exit(1);
  }
}

// Run the test
testConnection();
