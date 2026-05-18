'use strict';

const mockData = require('./mockData');
const logger = require('../logging/logger');

/**
 * Returns mock data that bypasses the real Tally HTTP call.
 * Called by syncService when mock mode is active.
 */
const mockClient = {
  fetchCompanies: async () => {
    logger.info('[MOCK] Returning mock company data');
    return mockData.companies;
  },

  fetchGroups: async () => {
    logger.info('[MOCK] Returning mock groups data');
    return mockData.groups;
  },

  fetchLedgers: async () => {
    logger.info('[MOCK] Returning mock ledger data');
    return mockData.ledgers;
  },

  fetchStockItems: async () => {
    logger.info('[MOCK] Returning mock stock item data');
    return mockData.stockItems;
  },

  /**
   * Returns pre-built vouchers and their flat line entries.
   * fromDate / toDate are accepted but ignored in mock mode.
   */
  fetchVouchers: async (_fromDate, _toDate, _companyName) => {
    logger.info('[MOCK] Returning mock voucher data');
    const vouchers = mockData.vouchers;
    const entries = [];
    for (const v of vouchers) {
      for (const le of v.ledgerEntries || []) {
        entries.push({
          voucherGuid: v.tallyGuid,
          voucherNumber: v.voucherNumber,
          voucherType: v.voucherType,
          date: v.date,
          companyName: 'Demo Trading Co.',
          entryType: 'ledger',
          ledgerName: le.ledgerName,
          amount: le.amount,
          isDeemedPositive: le.isDeemedPositive,
        });
      }
      for (const ie of v.inventoryEntries || []) {
        entries.push({
          voucherGuid: v.tallyGuid,
          voucherNumber: v.voucherNumber,
          voucherType: v.voucherType,
          date: v.date,
          companyName: 'Demo Trading Co.',
          entryType: 'inventory',
          stockItemName: ie.stockItemName,
          quantity: ie.quantity,
          rate: ie.rate,
          amount: ie.amount,
        });
      }
    }
    return { vouchers, entries };
  },

  checkHealth: async () => {
    logger.info('[MOCK] Tally health check skipped (mock mode)');
    return { ok: true, mock: true };
  },
};

module.exports = mockClient;
