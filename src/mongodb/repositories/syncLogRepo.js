'use strict';

const { getDb } = require('../client');

const COL = 'syncLogs';
const SETTINGS_COL = 'settings';

/**
 * Opens a new sync log document and returns its _id.
 */
async function startSyncLog(mode) {
  const db = await getDb();
  const result = await db.collection(COL).insertOne({
    mode,
    status: 'running',
    startedAt: new Date(),
    finishedAt: null,
    stats: {},
    errors: [],
  });
  return result.insertedId;
}

/**
 * Marks a sync log as completed/failed.
 */
async function finishSyncLog(id, { status = 'success', stats = {}, errors = [] } = {}) {
  const db = await getDb();
  await db.collection(COL).updateOne(
    { _id: id },
    { $set: { status, finishedAt: new Date(), stats, errors } }
  );
}

/**
 * Returns the most recent successful sync log.
 */
async function getLastSuccessfulSync() {
  const db = await getDb();
  return db.collection(COL).findOne({ status: 'success' }, { sort: { finishedAt: -1 } });
}

/** Persists a settings key/value (upsert). */
async function setSetting(key, value) {
  const db = await getDb();
  await db.collection(SETTINGS_COL).updateOne(
    { key },
    { $set: { key, value, updatedAt: new Date() } },
    { upsert: true }
  );
}

/** Reads a settings value. */
async function getSetting(key) {
  const db = await getDb();
  const doc = await db.collection(SETTINGS_COL).findOne({ key });
  return doc ? doc.value : null;
}

module.exports = { startSyncLog, finishSyncLog, getLastSuccessfulSync, setSetting, getSetting };
