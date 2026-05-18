'use strict';

const tallyClient = require('../client');
const { buildCompanyRequest } = require('../xmlTemplates');
const { parseCompanies } = require('../parsers/companyParser');
const logger = require('../../logging/logger');

async function fetchCompanies() {
  logger.info('Fetching company details from Tally…');
  const xml = await tallyClient.sendRequest(buildCompanyRequest());
  const companies = parseCompanies(xml);
  logger.info(`Fetched ${companies.length} company record(s)`);
  return companies;
}

module.exports = { fetchCompanies };
