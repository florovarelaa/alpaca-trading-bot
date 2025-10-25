"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const alpaca_client_1 = require("../src/services/alpaca-client");
const data_service_1 = require("../src/services/data-service");
const config_1 = __importDefault(require("../src/config/config"));
const helpers_1 = require("../src/utils/helpers");
async function testConnection() {
    console.log('='.repeat(60));
    console.log('ALPACA API CONNECTION TEST');
    console.log('='.repeat(60));
    console.log();
    try {
        console.log('[1/5] Testing Configuration...');
        console.log(`  - API Base URL: ${config_1.default.alpaca.baseUrl}`);
        console.log(`  - Paper Trading: ${config_1.default.alpaca.paper ? 'YES' : 'NO'}`);
        console.log(`  - Symbol: ${config_1.default.trading.symbol}`);
        console.log(`  - Timeframe: ${config_1.default.trading.timeframe}`);
        console.log('  ✓ Configuration loaded successfully');
        console.log();
        console.log('[2/5] Testing Account Access...');
        const account = await alpaca_client_1.alpacaClient.getAccount();
        console.log(`  - Account ID: ${account.account_number}`);
        console.log(`  - Status: ${account.status}`);
        console.log(`  - Currency: ${account.currency}`);
        console.log(`  - Equity: ${(0, helpers_1.formatCurrency)(parseFloat(account.equity))}`);
        console.log(`  - Cash: ${(0, helpers_1.formatCurrency)(parseFloat(account.cash))}`);
        console.log(`  - Buying Power: ${(0, helpers_1.formatCurrency)(parseFloat(account.buying_power))}`);
        console.log('  ✓ Account access successful');
        console.log();
        console.log('[3/5] Testing Market Data Access...');
        const price = await data_service_1.dataService.getLatestPrice(config_1.default.trading.symbol);
        console.log(`  - Latest ${config_1.default.trading.symbol} Price: ${(0, helpers_1.formatCurrency)(price)}`);
        console.log('  ✓ Market data access successful');
        console.log();
        console.log('[4/5] Testing Historical Data...');
        const bars = await data_service_1.dataService.getRecentBars(config_1.default.trading.symbol, config_1.default.trading.timeframe, 10);
        console.log(`  - Retrieved ${bars.length} recent bars`);
        if (bars.length > 0) {
            const latestBar = bars[bars.length - 1];
            console.log(`  - Latest Bar:`);
            console.log(`    - Timestamp: ${latestBar.timestamp.toISOString()}`);
            console.log(`    - Open: ${(0, helpers_1.formatCurrency)(latestBar.open)}`);
            console.log(`    - High: ${(0, helpers_1.formatCurrency)(latestBar.high)}`);
            console.log(`    - Low: ${(0, helpers_1.formatCurrency)(latestBar.low)}`);
            console.log(`    - Close: ${(0, helpers_1.formatCurrency)(latestBar.close)}`);
            console.log(`    - Volume: ${latestBar.volume.toFixed(8)}`);
        }
        console.log('  ✓ Historical data access successful');
        console.log();
        console.log('[5/5] Testing Positions Access...');
        const positions = await alpaca_client_1.alpacaClient.getPositions();
        console.log(`  - Current Positions: ${positions.length}`);
        if (positions.length > 0) {
            positions.forEach((pos, idx) => {
                const pnl = parseFloat(pos.unrealized_pl);
                const pnlSign = pnl >= 0 ? '+' : '';
                console.log(`    ${idx + 1}. ${pos.symbol}: ${pos.qty} @ ${(0, helpers_1.formatCurrency)(parseFloat(pos.avg_entry_price))} (P&L: ${pnlSign}${(0, helpers_1.formatCurrency)(pnl)})`);
            });
        }
        else {
            console.log('    (No open positions)');
        }
        console.log('  ✓ Position access successful');
        console.log();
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
    }
    catch (error) {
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
        }
        else if (error.message.includes('401') || error.message.includes('403')) {
            console.error('SOLUTION:');
            console.error('  1. Check that your API keys are correct in .env');
            console.error('  2. Make sure you are using PAPER trading keys');
            console.error('  3. Verify keys at: https://app.alpaca.markets/paper/dashboard/overview');
        }
        else {
            console.error('SOLUTION:');
            console.error('  1. Check your internet connection');
            console.error('  2. Verify Alpaca service status');
            console.error('  3. Check the error message above for details');
        }
        console.error();
        process.exit(1);
    }
}
testConnection();
//# sourceMappingURL=test-connection.js.map