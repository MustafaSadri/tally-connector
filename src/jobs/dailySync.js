'use strict';

const { runSync } = require('../services/syncService');
const logger = require('../logging/logger');

/**
 * End-of-day sync job.
 * Re-fetches ALL masters (ledgers, stock items) so any edits made
 * during the day are reflected in MongoDB.
 * Re-fetches vouchers for the last N days (configurable) so edited
 * older vouchers are also updated.
 */
async function runDailySync({ mock = false } = {}) {
  logger.info('=== Daily Sync Job started ===');
  const start = Date.now();

  try {
    const result = await runSync({ mode: 'daily', mock });
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    logger.info(`=== Daily Sync Job completed in ${elapsed}s ===`);
    return result;
  } catch (err) {
    logger.error('Daily Sync Job failed:', err.message);
    process.exitCode = 1;
    throw err;
  }
}

module.exports = { runDailySync };
