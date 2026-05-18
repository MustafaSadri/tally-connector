'use strict';

const logger = require('../logging/logger');

/**
 * Retries an async function with exponential back-off.
 * @param {Function} fn          Async function to retry.
 * @param {object}   opts
 * @param {number}   opts.retries   Max attempts (default 3).
 * @param {number}   opts.baseMs    Base delay in ms (default 1000).
 * @param {string}   opts.label     Label for log messages.
 */
async function withRetry(fn, { retries = 3, baseMs = 1000, label = 'operation' } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        const delay = baseMs * Math.pow(2, attempt - 1);
        logger.warn(`${label} failed (attempt ${attempt}/${retries}), retrying in ${delay}ms… ${err.message}`);
        await sleep(delay);
      }
    }
  }
  throw lastErr;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { withRetry, sleep };
