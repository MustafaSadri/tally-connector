'use strict';

const tallyClient = require('../tally/client');
const { connect, checkHealth: mongoHealth, disconnect } = require('../mongodb/client');
const logger = require('../logging/logger');
const config = require('../config');

async function runHealthCheck() {
  logger.info('Running health checks…');

  // ── Tally ──────────────────────────────────────────────────────────────
  const tallyResult = await tallyClient.checkHealth();
  if (tallyResult.ok) {
    logger.info(`  Tally   ✓  reachable at ${config.tally.baseUrl}`);
  } else {
    logger.error(`  Tally   ✗  ${tallyResult.error}`);
  }

  // ── MongoDB ────────────────────────────────────────────────────────────
  let mongoResult;
  try {
    await connect();
    mongoResult = await mongoHealth();
  } catch (err) {
    mongoResult = { ok: false, error: err.message };
  } finally {
    await disconnect();
  }

  if (mongoResult.ok) {
    logger.info(`  MongoDB ✓  connected to ${config.mongodb.dbName}`);
  } else {
    logger.error(`  MongoDB ✗  ${mongoResult.error}`);
  }

  const allOk = tallyResult.ok && mongoResult.ok;
  logger.info(allOk ? 'Health: ALL OK' : 'Health: DEGRADED (see errors above)');
  return { tally: tallyResult, mongo: mongoResult, allOk };
}

module.exports = { runHealthCheck };
