'use strict';

const tallyClient = require('../client');
const { buildVoucherRequest } = require('../xmlTemplates');
const { parseVouchers } = require('../parsers/voucherParser');
const { toTallyDate } = require('../../utils/dateUtils');
const logger = require('../../logging/logger');

/**
 * Fetches vouchers from Tally for the given date range.
 * @param {Date}   fromDate
 * @param {Date}   toDate
 * @param {string} companyName  Used to tag entries for multi-company setups.
 */
async function fetchVouchers(fromDate, toDate, companyName = '') {
  const from = toTallyDate(fromDate);
  const to = toTallyDate(toDate);
  logger.info(`Fetching vouchers from Tally [${from} → ${to}]…`);
  const xml = await tallyClient.sendRequest(buildVoucherRequest(from, to));
  const { vouchers, entries } = parseVouchers(xml, companyName);
  logger.info(`Fetched ${vouchers.length} voucher(s), ${entries.length} line-entries`);
  return { vouchers, entries };
}

module.exports = { fetchVouchers };
