'use strict';

const { getDb } = require('../client');
const logger = require('../../logging/logger');

const COL = 'ledgers';

/**
 * Upserts all ledgers using bulkWrite.
 *
 * Update strategy:
 *   - If tallyGuid present → filter by {tallyGuid}
 *     This means even if a ledger is renamed in Tally, the same MongoDB
 *     document is updated (the GUID stays stable). The `name` field on
 *     the document reflects the latest name after each sync.
 *   - If tallyGuid absent → filter by {companyName, name}
 *     Rename detection is not possible in this path; both old and new
 *     names would create separate documents.
 *
 * $set replaces all fields → edited opening balances, parent group
 * changes, GST details etc. are always kept current.
 */
async function upsertLedgers(ledgers, companyName) {
  if (!ledgers.length) return { upserted: 0, modified: 0 };
  const db = await getDb();
  const col = db.collection(COL);
  const now = new Date();

  const ops = ledgers.map(ledger => {
    const doc = { ...ledger, companyName };
    const filter = doc.tallyGuid
      ? { tallyGuid: doc.tallyGuid }
      : { companyName, name: doc.name };

    return {
      updateOne: {
        filter,
        update: {
          $set: { ...doc, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        upsert: true,
      },
    };
  });

  const result = await col.bulkWrite(ops, { ordered: false });
  logger.info(`ledgers → upserted:${result.upsertedCount} modified:${result.modifiedCount}`);
  return { upserted: result.upsertedCount, modified: result.modifiedCount };
}

module.exports = { upsertLedgers };
