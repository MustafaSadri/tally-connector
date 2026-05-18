'use strict';

const { getDb } = require('./client');
const logger = require('../logging/logger');

/**
 * Creates all required indexes across every collection.
 * Uses createIndex with background:true so it doesn't block sync.
 * Safe to call on every startup — MongoDB skips existing identical indexes.
 */
async function ensureIndexes() {
  const db = await getDb();
  logger.info('Ensuring MongoDB indexes…');

  // ── companies ────────────────────────────────────────────────────────────
  await db.collection('companies').createIndexes([
    { key: { tallyGuid: 1 }, name: 'companies_guid', unique: true, sparse: true },
    { key: { name: 1 }, name: 'companies_name', unique: true },
  ]);

  // ── ledgers ──────────────────────────────────────────────────────────────
  // GUID is the primary lookup key (stable even after ledger renames).
  // Composite (companyName + name) is the fallback for GUID-less exports.
  await db.collection('ledgers').createIndexes([
    { key: { tallyGuid: 1 }, name: 'ledgers_guid', unique: true, sparse: true },
    { key: { companyName: 1, name: 1 }, name: 'ledgers_company_name', unique: true },
    { key: { parent: 1 }, name: 'ledgers_parent' },
    { key: { isActive: 1 }, name: 'ledgers_active' },
  ]);

  // ── groups ───────────────────────────────────────────────────────────────
  await db.collection('groups').createIndexes([
    { key: { tallyGuid: 1 }, name: 'groups_guid', unique: true, sparse: true },
    { key: { companyName: 1, name: 1 }, name: 'groups_company_name', unique: true },
  ]);

  // ── stockItems ───────────────────────────────────────────────────────────
  await db.collection('stockItems').createIndexes([
    { key: { tallyGuid: 1 }, name: 'stockitems_guid', unique: true, sparse: true },
    { key: { companyName: 1, name: 1 }, name: 'stockitems_company_name', unique: true },
    { key: { parent: 1 }, name: 'stockitems_parent' },
    { key: { isActive: 1 }, name: 'stockitems_active' },
  ]);

  // ── vouchers ─────────────────────────────────────────────────────────────
  // GUID is the primary key; composite fallback for GUID-less exports.
  await db.collection('vouchers').createIndexes([
    { key: { tallyGuid: 1 }, name: 'vouchers_guid', unique: true, sparse: true },
    { key: { companyName: 1, voucherType: 1, voucherNumber: 1, date: 1 }, name: 'vouchers_composite', unique: true },
    { key: { date: -1 }, name: 'vouchers_date' },
    { key: { voucherType: 1, date: -1 }, name: 'vouchers_type_date' },
    { key: { partyLedgerName: 1 }, name: 'vouchers_party' },
    { key: { isActive: 1 }, name: 'vouchers_active' },
  ]);

  // ── voucherEntries ───────────────────────────────────────────────────────
  await db.collection('voucherEntries').createIndexes([
    { key: { voucherGuid: 1, ledgerName: 1 }, name: 'entries_voucher_ledger' },
    { key: { voucherGuid: 1, stockItemName: 1 }, name: 'entries_voucher_stock', sparse: true },
    { key: { date: -1 }, name: 'entries_date' },
    { key: { ledgerName: 1, date: -1 }, name: 'entries_ledger_date' },
  ]);

  // ── syncLogs ─────────────────────────────────────────────────────────────
  await db.collection('syncLogs').createIndexes([
    { key: { startedAt: -1 }, name: 'synclogs_started' },
    { key: { status: 1 }, name: 'synclogs_status' },
  ]);

  // ── settings ─────────────────────────────────────────────────────────────
  await db.collection('settings').createIndexes([
    { key: { key: 1 }, name: 'settings_key', unique: true },
  ]);

  logger.info('Indexes ready');
}

module.exports = { ensureIndexes };
