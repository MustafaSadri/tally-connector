'use strict';

const { parseXml, dig } = require('../../utils/xmlUtils');

/**
 * Parses the TallyPrime "List of Companies" XML response.
 * Returns an array of normalised company objects.
 */
function parseCompanies(xml) {
  const root = parseXml(xml);
  const companies = dig(root, 'ENVELOPE.BODY.DATA.COLLECTION.COMPANY', []);

  return (Array.isArray(companies) ? companies : [companies]).map(c => ({
    tallyGuid: c.GUID || null,
    name: c['@_NAME'] || c.NAME || null,
    basicCompanyFormalName: c.BASICCOMPANYFORMALNAME || null,
    countryName: c.COUNTRYNAME || 'India',
    stateName: c.STATENAME || null,
    pinCode: c.PINCODE || null,
    phoneNumber: c.PHONENUMBER || null,
    email: c.EMAIL || null,
    website: c.WEBSITE || null,
    incomeGSTRegType: c.INCOMEGSTTYPEOFSUPPLY || null,
    gstin: c.GSTREGISTRATIONNUMBER || null,
    panNumber: c.PANNUMBER || null,
    currencyName: c.BASECURRENCYSYMBOL || 'INR',
    fyStart: c.BOOKSBEGINNINGFROM || null,
    tallyAlterID: c.ALTERID ? parseInt(c.ALTERID, 10) : null,
    _raw: undefined, // strip raw to keep documents lean
  }));
}

module.exports = { parseCompanies };
