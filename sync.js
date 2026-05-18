#!/usr/bin/env node
'use strict';

require('dotenv').config();

const { parseArgs } = require('./src/utils/argParser');
const { runDailySync } = require('./src/jobs/dailySync');
const { runFullSync } = require('./src/jobs/fullSync');
const { runHealthCheck } = require('./src/services/healthService');
const logger = require('./src/logging/logger');
const config = require('./src/config');

const USAGE = `
Tally Mongo Sync Connector
─────────────────────────────────────────────────────────
Usage:
  node sync.js --health                  Check Tally + MongoDB connectivity
  node sync.js --daily                   End-of-day sync (last 7 days of vouchers)
  node sync.js --full                    Full sync (entire financial year)
  node sync.js --daily --mock            Daily sync with built-in mock data
  node sync.js --full  --mock            Full sync with built-in mock data
  node sync.js --daily --from=2024-04-01 --to=2024-06-30
                                         Daily sync with custom voucher date range

Configuration: copy .env.example → .env and fill in your values.
`;

async function main() {
  const args = parseArgs(process.argv.slice(2));

  // Honour CLI overrides for date range
  if (args.from) process.env.VOUCHER_SYNC_FROM_DATE = args.from;
  if (args.to) process.env.VOUCHER_SYNC_TO_DATE = args.to;

  if (args.health) {
    await runHealthCheck();
    return;
  }

  if (args.daily) {
    await runDailySync({ mock: args.mock });
    return;
  }

  if (args.full) {
    await runFullSync({ mock: args.mock });
    return;
  }

  // No recognised flag — print usage
  console.log(USAGE);
  console.log(`Current config:`);
  console.log(`  Tally   : ${config.tally.baseUrl}`);
  console.log(`  MongoDB : ${config.mongodb.dbName}`);
  console.log(`  Mode    : ${config.sync.mode}`);
  console.log(`  Mock    : ${config.mock.enabled}`);
}

main().catch(err => {
  logger.error('Fatal:', err.message);
  process.exit(1);
});
