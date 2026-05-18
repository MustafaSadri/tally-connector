'use strict';

require('dotenv').config();

function required(key) {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

function optional(key, fallback) {
  return process.env[key] || fallback;
}

const config = {
  mongodb: {
    uri: required('MONGODB_URI'),
    dbName: optional('MONGODB_DB_NAME', 'tally_sync'),
  },
  tally: {
    host: optional('TALLY_HOST', 'localhost'),
    port: parseInt(optional('TALLY_PORT', '9000'), 10),
    protocol: optional('TALLY_PROTOCOL', 'http'),
    timeoutMs: parseInt(optional('TALLY_TIMEOUT_MS', '30000'), 10),
    get baseUrl() {
      return `${this.protocol}://${this.host}:${this.port}`;
    },
  },
  sync: {
    mode: optional('SYNC_MODE', 'daily'),
    voucherFromDate: optional('VOUCHER_SYNC_FROM_DATE', ''),
    voucherToDate: optional('VOUCHER_SYNC_TO_DATE', ''),
    dailyLookbackDays: parseInt(optional('DAILY_VOUCHER_LOOKBACK_DAYS', '7'), 10),
  },
  logging: {
    level: optional('SYNC_LOG_LEVEL', 'info'),
    dir: optional('LOG_DIR', 'logs'),
  },
  mock: {
    enabled: optional('ENABLE_MOCK_MODE', 'false').toLowerCase() === 'true',
  },
};

module.exports = config;
