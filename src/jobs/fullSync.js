'use strict';

const { runSync } = require('../services/syncService');
const logger = require('../logging/logger');

/**
 * Full sync job — fetches the entire financial year of vouchers.
 * Use this for first-time setup or periodic complete re-sync.
 */
async function runFullSync({ mock = false } = {}) {
  logger.info('=== Full Sync Job started ===');
  logger.warn('Full sync fetches the entire financial year — this may take several minutes.');
  const start = Date.now();

  try {
    const result = await runSync({ mode: 'full', mock });
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    logger.info(`=== Full Sync Job completed in ${elapsed}s ===`);
    return result;
  } catch (err) {
    logger.error('Full Sync Job failed:', err.message);
    process.exitCode = 1;
    throw err;
  }
}

module.exports = { runFullSync };
