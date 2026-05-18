'use strict';

const { parseXml, dig, toFloat, toBoolean } = require('../../utils/xmlUtils');

function parseStockItems(xml) {
  const root = parseXml(xml);
  const raw = dig(root, 'ENVELOPE.BODY.DATA.COLLECTION.STOCKITEM', []);
  const items = Array.isArray(raw) ? raw : [raw];

  return items
    .filter(s => s && (s['@_NAME'] || s.NAME))
    .map(s => ({
      tallyGuid: s.GUID || null,
      tallyAlterID: s.ALTERID ? parseInt(s.ALTERID, 10) : null,
      name: s['@_NAME'] || s.NAME,
      parent: s.PARENT || null,
      category: s.CATEGORY || null,
      baseUnits: s.BASEUNITS || null,
      gstApplicable: s.GSTTYPEOFSUPPLY || null,
      hsnCode: s.HSNCODE || null,
      openingBalance: toFloat(s.OPENINGBALANCE),
      openingRate: toFloat(s.OPENINGRATE),
      openingValue: toFloat(s.OPENINGVALUE),
      closingBalance: toFloat(s.CLOSINGBALANCE),
      closingRate: toFloat(s.CLOSINGRATE),
      closingValue: toFloat(s.CLOSINGVALUE),
      isBatchWise: toBoolean(s.ISBATCHWISEON),
      isCosting: toBoolean(s.ISCOSTINGMETHODAPPLICABLE),
      isActive: true,
    }));
}

module.exports = { parseStockItems };
