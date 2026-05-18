'use strict';

const { getDb } = require('../client');
const logger = require('../../logging/logger');

const COL = 'companies';

/**
 * Upserts company records.
 * Filter: tallyGuid if present, else name.
 */
async function upsertCompanies(companies) {
  if (!companies.length) return { upserted: 0, modified: 0 };
  const db = await getDb();
  const col = db.collection(COL);
  const now = new Date();

  const ops = companies.map(company => {
    const filter = company.tallyGuid ? { tallyGuid: company.tallyGuid } : { name: company.name };
    return {
      updateOne: {
        filter,
        update: {
          $set: { ...company, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        upsert: true,
      },
    };
  });

  const result = await col.bulkWrite(ops, { ordered: false });
  logger.info(`companies → upserted:${result.upsertedCount} modified:${result.modifiedCount}`);
  return { upserted: result.upsertedCount, modified: result.modifiedCount };
}

module.exports = { upsertCompanies };
