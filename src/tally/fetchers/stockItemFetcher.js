'use strict';

const tallyClient = require('../client');
const { buildStockItemRequest } = require('../xmlTemplates');
const { parseStockItems } = require('../parsers/stockItemParser');
const logger = require('../../logging/logger');

async function fetchStockItems() {
  logger.info('Fetching stock item masters from Tally…');
  const xml = await tallyClient.sendRequest(buildStockItemRequest());
  const items = parseStockItems(xml);
  logger.info(`Fetched ${items.length} stock item(s)`);
  return items;
}

module.exports = { fetchStockItems };
