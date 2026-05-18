'use strict';

const { XMLParser } = require('fast-xml-parser');

// Elements that must always be treated as arrays even when only one child exists
const ALWAYS_ARRAY = new Set([
  'LEDGER', 'STOCKITEM', 'VOUCHER', 'GROUP', 'VOUCHERTYPE', 'COMPANY',
  'LEDGERENTRIES.LIST', 'INVENTORYENTRIES.LIST',
  'ALLINVENTORYENTRIES.LIST', 'ALLLEDGERENTRIES.LIST',
  'INVENTORYENTRIESIN.LIST', 'INVENTORYENTRIESOUT.LIST',
  'INVENTORYENTRIESWITH.LIST', 'BATCHALLOCATIONS.LIST',
]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseAttributeValue: true,
  allowBooleanAttributes: true,
  parseTagValue: true,
  trimValues: true,
  isArray: (tagName) => ALWAYS_ARRAY.has(tagName),
});

/**
 * Parses a TallyPrime XML string and returns the JS object.
 */
function parseXml(xmlString) {
  return parser.parse(xmlString);
}

/**
 * Safely resolves a nested path in an object (dot-notation).
 * Returns defaultValue if any segment is undefined/null.
 */
function dig(obj, path, defaultValue = null) {
  const parts = Array.isArray(path) ? path : path.split('.');
  let cur = obj;
  for (const p of parts) {
    if (cur == null) return defaultValue;
    cur = cur[p];
  }
  return cur == null ? defaultValue : cur;
}

/**
 * Coerces a value to a float, returning 0 on failure.
 */
function toFloat(val) {
  const n = parseFloat(String(val).replace(/,/g, ''));
  return isNaN(n) ? 0 : n;
}

/**
 * Coerces a Tally "Yes"/"No" string to a boolean.
 */
function toBoolean(val) {
  if (typeof val === 'boolean') return val;
  return String(val).trim().toLowerCase() === 'yes';
}

module.exports = { parseXml, dig, toFloat, toBoolean };
