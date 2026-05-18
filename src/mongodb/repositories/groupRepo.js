'use strict';

const { getDb } = require('../client');
const logger = require('../../logging/logger');

const COL = 'groups';

async function upsertGroups(groups, companyName) {
  if (!groups.length) return { upserted: 0, modified: 0 };
  const db = await getDb();
  const col = db.collection(COL);
  const now = new Date();

  const ops = groups.map(group => {
    const doc = { ...group, companyName };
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
  logger.info(`groups → upserted:${result.upsertedCount} modified:${result.modifiedCount}`);
  return { upserted: result.upsertedCount, modified: result.modifiedCount };
}

module.exports = { upsertGroups };
