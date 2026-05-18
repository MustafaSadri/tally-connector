'use strict';

const { parseXml, dig, toBoolean } = require('../../utils/xmlUtils');

function parseGroups(xml) {
  const root = parseXml(xml);
  const raw = dig(root, 'ENVELOPE.BODY.DATA.COLLECTION.GROUP', []);
  const groups = Array.isArray(raw) ? raw : [raw];

  return groups
    .filter(g => g && (g['@_NAME'] || g.NAME))
    .map(g => ({
      tallyGuid: g.GUID || null,
      tallyAlterID: g.ALTERID ? parseInt(g.ALTERID, 10) : null,
      name: g['@_NAME'] || g.NAME,
      parent: g.PARENT || null,
      isPrimary: toBoolean(g.ISSUBLEDGER),  // inverted: primary groups have no parent
      isRevenue: toBoolean(g.ISREVENUE),
      affectGrossProfit: toBoolean(g.AFFECTSGROSSPROFIT),
      isActive: true,
    }));
}

module.exports = { parseGroups };
