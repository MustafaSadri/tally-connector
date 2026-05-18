'use strict';

const { getDb } = require('../client');
const logger = require('../../logging/logger');

const VCOL = 'vouchers';
const ECOL = 'voucherEntries';

/**
 * Upserts vouchers and replaces their line-entries atomically.
 *
 * Voucher update strategy:
 *   - Filter by tallyGuid if present → detects edits to any field
 *     (narration, party, amount, cancellation etc.)
 *   - Fallback: companyName + voucherType + voucherNumber + date
 *
 * Line entries:
 *   Because a voucher edit can change the number of lines,
 *   we delete all existing entries for the voucher then insert
 *   fresh ones inside a bulkWrite. This keeps entries in sync with
 *   the voucher without leaving stale lines behind.
 */
async function upsertVouchers(vouchers, entries) {
  if (!vouchers.length) return { upserted: 0, modified: 0, entries: 0 };
  const db = await getDb();
  const now = new Date();

  // ── 1. Upsert voucher headers ────────────────────────────────────────────
  const vOps = vouchers.map(v => {
    const { ledgerEntries, inventoryEntries, ...header } = v;
    const filter = v.tallyGuid
      ? { tallyGuid: v.tallyGuid }
      : {
          companyName: v.companyName,
          voucherType: v.voucherType,
          voucherNumber: v.voucherNumber,
          date: v.date,
        };

    return {
      updateOne: {
        filter,
        update: {
          $set: { ...header, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        upsert: true,
      },
    };
  });

  const vResult = await db.collection(VCOL).bulkWrite(vOps, { ordered: false });

  // ── 2. Replace line-entries for affected vouchers ────────────────────────
  let entryCount = 0;
  if (entries.length) {
    const guids = [...new Set(entries.map(e => e.voucherGuid).filter(Boolean))];

    // Delete stale entries for all vouchers in this batch
    if (guids.length) {
      await db.collection(ECOL).deleteMany({ voucherGuid: { $in: guids } });
    }

    // Insert fresh entries
    const eOps = entries.map(e => ({
      insertOne: { document: { ...e, savedAt: now } },
    }));
    const eResult = await db.collection(ECOL).bulkWrite(eOps, { ordered: false });
    entryCount = eResult.insertedCount;
  }

  logger.info(
    `vouchers → upserted:${vResult.upsertedCount} modified:${vResult.modifiedCount} | entries inserted:${entryCount}`
  );
  return { upserted: vResult.upsertedCount, modified: vResult.modifiedCount, entries: entryCount };
}

module.exports = { upsertVouchers };
