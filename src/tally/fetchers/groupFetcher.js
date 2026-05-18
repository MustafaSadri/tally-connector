'use strict';

const tallyClient = require('../client');
const { buildGroupRequest } = require('../xmlTemplates');
const { parseGroups } = require('../parsers/groupParser');
const logger = require('../../logging/logger');

async function fetchGroups() {
  logger.info('Fetching account groups from Tally…');
  const xml = await tallyClient.sendRequest(buildGroupRequest());
  const groups = parseGroups(xml);
  logger.info(`Fetched ${groups.length} group(s)`);
  return groups;
}

module.exports = { fetchGroups };
