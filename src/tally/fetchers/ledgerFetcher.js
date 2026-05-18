'use strict';

const tallyClient = require('../client');
const { buildLedgerRequest } = require('../xmlTemplates');
const { parseLedgers } = require('../parsers/ledgerParser');
const logger = require('../../logging/logger');

async function fetchLedgers() {
  logger.info('Fetching ledger masters from Tally…');
  const xml = await tallyClient.sendRequest(buildLedgerRequest());
  const ledgers = parseLedgers(xml);
  logger.info(`Fetched ${ledgers.length} ledger(s)`);
  return ledgers;
}

module.exports = { fetchLedgers };
