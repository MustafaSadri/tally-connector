'use strict';

const config = require('../config');
const logger = require('../logging/logger');
const { connect, disconnect } = require('../mongodb/client');
const { ensureIndexes } = require('../mongodb/indexes');
const { startSyncLog, finishSyncLog, setSetting } = require('../mongodb/repositories/syncLogRepo');
const { upsertCompanies } = require('../mongodb/repositories/companyRepo');
const { upsertLedgers } = require('../mongodb/repositories/ledgerRepo');
const { upsertGroups } = require('../mongodb/repositories/groupRepo');
const { upsertStockItems } = require('../mongodb/repositories/stockItemRepo');
const { upsertVouchers } = require('../mongodb/repositories/voucherRepo');
const { currentFinancialYear, daysAgo, parseEnvDate } = require('../utils/dateUtils');

// Real fetchers
const { fetchCompanies } = require('../tally/fetchers/companyFetcher');
const { fetchGroups } = require('../tally/fetchers/groupFetcher');
const { fetchLedgers } = require('../tally/fetchers/ledgerFetcher');
const { fetchStockItems } = require('../tally/fetchers/stockItemFetcher');
const { fetchVouchers } = require('../tally/fetchers/voucherFetcher');

// Mock fetchers
const mockClient = require('../mock/mockClient');

/**
 * Resolves the voucher date range based on mode and config.
 *
 * --full  → full financial year (or VOUCHER_SYNC_FROM/TO_DATE if set)
 * --daily → last N days (DAILY_VOUCHER_LOOKBACK_DAYS, default 7)
 */
function resolveDateRange(mode) {
  const envFrom = parseEnvDate(config.sync.voucherFromDate);
  const envTo = parseEnvDate(config.sync.voucherToDate);

  if (envFrom && envTo) return { from: envFrom, to: envTo };

  if (mode === 'full') {
    const fy = currentFinancialYear();
    return { from: fy.from, to: fy.to };
  }

  // daily: last N days up to today
  return {
    from: daysAgo(config.sync.dailyLookbackDays),
    to: new Date(),
  };
}

/**
 * Main sync orchestrator.
 *
 * @param {object} opts
 * @param {string}  opts.mode   'daily' | 'full'
 * @param {boolean} opts.mock   Use mock data instead of real Tally
 */
async function runSync({ mode = 'daily', mock = false } = {}) {
  const useMock = mock || config.mock.enabled;
  const fetchers = useMock
    ? mockClient
    : { fetchCompanies, fetchGroups, fetchLedgers, fetchStockItems, fetchVouchers };

  if (useMock) logger.warn('=== MOCK MODE ACTIVE — no real Tally data ===');
  logger.info(`Starting sync [mode=${mode}]`);

  await connect();
  await ensureIndexes();

  const logId = await startSyncLog(mode);
  const stats = {};
  const errors = [];

  try {
    // ── Company ────────────────────────────────────────────────────────────
    const companies = await fetchers.fetchCompanies();
    const companyName = companies[0]?.name || 'Unknown';
    stats.company = await upsertCompanies(companies);

    // ── Groups ─────────────────────────────────────────────────────────────
    const groups = await fetchers.fetchGroups();
    stats.groups = await upsertGroups(groups, companyName);

    // ── Ledgers ────────────────────────────────────────────────────────────
    // Full re-fetch every sync so renamed/edited ledgers get updated in MongoDB.
    const ledgers = await fetchers.fetchLedgers();
    stats.ledgers = await upsertLedgers(ledgers, companyName);

    // ── Stock Items ────────────────────────────────────────────────────────
    // Full re-fetch every sync — same reason as ledgers.
    const stockItems = await fetchers.fetchStockItems();
    stats.stockItems = await upsertStockItems(stockItems, companyName);

    // ── Vouchers ──────────────────────────────────────────────────────────
    const { from, to } = resolveDateRange(mode);
    const { vouchers, entries } = await fetchers.fetchVouchers(from, to, companyName);
    stats.vouchers = await upsertVouchers(vouchers, entries);

    // ── Metadata ──────────────────────────────────────────────────────────
    await setSetting('lastSyncedAt', new Date().toISOString());
    await setSetting('lastSyncMode', mode);
    await setSetting('lastSyncedCompany', companyName);

    await finishSyncLog(logId, { status: 'success', stats, errors });

    logger.info('Sync completed successfully');
    logger.info(`  Company : +${stats.company?.upserted ?? 0} upserted`);
    logger.info(`  Groups  : +${stats.groups?.upserted ?? 0} upserted, ~${stats.groups?.modified ?? 0} modified`);
    logger.info(`  Ledgers : +${stats.ledgers?.upserted ?? 0} upserted, ~${stats.ledgers?.modified ?? 0} modified`);
    logger.info(`  Stock   : +${stats.stockItems?.upserted ?? 0} upserted, ~${stats.stockItems?.modified ?? 0} modified`);
    logger.info(`  Vouchers: +${stats.vouchers?.upserted ?? 0} upserted, ~${stats.vouchers?.modified ?? 0} modified`);
    logger.info(`  Entries : ${stats.vouchers?.entries ?? 0} line-entries written`);

    return { success: true, stats };
  } catch (err) {
    errors.push({ message: err.message, stack: err.stack });
    await finishSyncLog(logId, { status: 'failed', stats, errors });
    logger.error('Sync failed:', err);
    throw err;
  } finally {
    await disconnect();
  }
}

module.exports = { runSync };
