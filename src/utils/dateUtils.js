'use strict';

/**
 * Returns the start/end of the current Indian financial year.
 * Financial year: 1 Apr → 31 Mar
 */
function currentFinancialYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-based

  const fyStartYear = month >= 3 ? year : year - 1;
  const fyEndYear = fyStartYear + 1;

  return {
    from: new Date(fyStartYear, 3, 1),   // Apr 1
    to: new Date(fyEndYear, 2, 31),      // Mar 31
  };
}

/**
 * Formats a Date to YYYYMMDD (Tally date format).
 */
function toTallyDate(date) {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

/**
 * Parses Tally date string YYYYMMDD → JS Date.
 */
function fromTallyDate(str) {
  if (!str || str.length !== 8) return null;
  const yyyy = parseInt(str.slice(0, 4), 10);
  const mm = parseInt(str.slice(4, 6), 10) - 1;
  const dd = parseInt(str.slice(6, 8), 10);
  return new Date(yyyy, mm, dd);
}

/**
 * Returns a Date N days before today.
 */
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Parses YYYY-MM-DD string from .env into a Date.
 */
function parseEnvDate(str) {
  if (!str) return null;
  const d = new Date(str + 'T00:00:00');
  return isNaN(d) ? null : d;
}

module.exports = { currentFinancialYear, toTallyDate, fromTallyDate, daysAgo, parseEnvDate };
