'use strict';

/**
 * Wraps a report name + optional static variables into a TallyPrime Export Data envelope.
 */
function exportEnvelope(reportName, staticVars = '') {
  return `<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Export Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <EXPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>${reportName}</REPORTNAME>
        <STATICVARIABLES>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
          ${staticVars}
        </STATICVARIABLES>
      </REQUESTDESC>
    </EXPORTDATA>
  </BODY>
</ENVELOPE>`;
}

/**
 * Object-type collection export — returns all instances of a master type with all fields.
 */
function objectExportEnvelope(objectType) {
  return `<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Export Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <EXPORTDATA>
      <REQUESTDESC>
        <STATICVARIABLES>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
        </STATICVARIABLES>
        <REQUESTOBJECT>
          <OBJECTTYPE>${objectType}</OBJECTTYPE>
        </REQUESTOBJECT>
      </REQUESTDESC>
    </EXPORTDATA>
  </BODY>
</ENVELOPE>`;
}

// ─── Named template builders ──────────────────────────────────────────────────

/** Fetch currently open company details. */
function buildCompanyRequest() {
  return exportEnvelope('List of Companies');
}

/** Fetch all ledger masters (includes GUID, ALTERID, PARENT, opening balance). */
function buildLedgerRequest() {
  return objectExportEnvelope('Ledger');
}

/** Fetch all account groups. */
function buildGroupRequest() {
  return objectExportEnvelope('Group');
}

/** Fetch all stock item masters. */
function buildStockItemRequest() {
  return objectExportEnvelope('Stock Item');
}

/** Fetch all voucher types. */
function buildVoucherTypeRequest() {
  return objectExportEnvelope('Voucher Type');
}

/**
 * Fetch vouchers (Day Book) for the given date range.
 * @param {string} fromDate  YYYYMMDD
 * @param {string} toDate    YYYYMMDD
 */
function buildVoucherRequest(fromDate, toDate) {
  return exportEnvelope(
    'Day Book',
    `<SVFROMDATE>${fromDate}</SVFROMDATE>
          <SVTODATE>${toDate}</SVTODATE>`
  );
}

module.exports = {
  buildCompanyRequest,
  buildLedgerRequest,
  buildGroupRequest,
  buildStockItemRequest,
  buildVoucherTypeRequest,
  buildVoucherRequest,
};
