'use strict';

const { MongoClient } = require('mongodb');
const config = require('../config');
const logger = require('../logging/logger');

let _client = null;
let _db = null;

async function connect() {
  if (_client && _client.topology && _client.topology.isConnected()) {
    return _db;
  }

  logger.info('Connecting to MongoDB Atlas…');
  _client = new MongoClient(config.mongodb.uri, {
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 15000,
    socketTimeoutMS: 45000,
  });

  await _client.connect();
  _db = _client.db(config.mongodb.dbName);
  logger.info(`Connected to MongoDB: ${config.mongodb.dbName}`);
  return _db;
}

async function getDb() {
  if (!_db) await connect();
  return _db;
}

async function disconnect() {
  if (_client) {
    await _client.close();
    _client = null;
    _db = null;
    logger.info('MongoDB connection closed');
  }
}

async function checkHealth() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { connect, getDb, disconnect, checkHealth };
