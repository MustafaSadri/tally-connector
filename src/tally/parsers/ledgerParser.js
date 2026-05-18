'use strict';

const { parseXml, dig, toFloat, toBoolean } = require('../../utils/xmlUtils');

/**
 * Parses the TallyPrime ledger master XML response.
 * Returns an array of normalised ledger objects.
 *
 * Unique key strategy:
 *   Primary   → tallyGuid  (GUID from Tally — stable even after renames)
 *   Fallback  → tallyName  (used only when GUID is absent)
 */
function parseLedgers(xml) {
  const root = parseXml(xml);

  // Object-export puts records under ENVELOPE.BODY.DATA.COLLECTION.LEDGER
  const raw = dig(root, 'ENVELOPE.BODY.DATA.COLLECTION.LEDGER', []);
  const ledgers = Array.isArray(raw) ? raw : [raw];

  return ledgers
    .filter(l => l && (l['@_NAME'] || l.NAME))
    .map(l => ({
      tallyGuid: l.GUID || null,
      tallyAlterID: l.ALTERID ? parseInt(l.ALTERID, 10) : null,
      name: l['@_NAME'] || l.NAME,
      parent: l.PARENT || null,
      currencyName: l.CURRENCYNAME || 'INR',
      taxType: l.TAXTYPE || null,
      openingBalance: toFloat(l.OPENINGBALANCE),
      closingBalance: toFloat(l.CLOSINGBALANCE),
      isBillWise: toBoolean(l.ISBILLWISEON),
      isCostCentreOn: toBoolean(l.ISCOSTCENTRESON),
      isRevenue: toBoolean(l.ISREVENUE),
      isDeemedPositive: toBoolean(l.ISDEEMEDPOSITIVE),
      mailingName: l.MAILINGNAME || null,
      address: l.ADDRESS || null,
      pinCode: l.PINCODE || null,
      countryName: l.COUNTRYNAME || null,
      stateName: l.STATENAME || null,
      phoneNumber: l.PHONENUMBER || null,
      email: l.EMAIL || null,
      gstin: l.GSTREGISTRATIONNUMBER || null,
      panNumber: l.INCOMETAXNUMBER || null,
      isActive: true,
    }));
}

module.exports = { parseLedgers };
