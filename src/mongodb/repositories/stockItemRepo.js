'use strict';

const { getDb } = require('../client');
const logger = require('../../logging/logger');

const COL = 'stockItems';

/**
 * Upserts stock items.
 * Same GUID-first strategy as ledgers — edits to a stock item's
 * name, HSN code, units, or closing balance are reflected on the
 * next sync without creating a duplicate document.
 */
async function upsertStockItems(items, companyName) {
  if (!items.length) return { upserted: 0, modified: 0 };
  const db = await getDb();
  const col = db.collection(COL);
  const now = new Date();

  const ops = items.map(item => {
    const doc = { ...item, companyName };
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
  logger.info(`stockItems → upserted:${result.upsertedCount} modified:${result.modifiedCount}`);
  return { upserted: result.upsertedCount, modified: result.modifiedCount };
}

module.exports = { upsertStockItems };
