'use strict';

const { parseXml, dig, toFloat, toBoolean } = require('../../utils/xmlUtils');
const { fromTallyDate } = require('../../utils/dateUtils');

/**
 * Parses a ledger entry sub-list from a voucher.
 */
function parseLedgerEntries(raw) {
  if (!raw) return [];
  const entries = Array.isArray(raw) ? raw : [raw];
  return entries.map(e => ({
    ledgerName: e.LEDGERNAME || null,
    amount: toFloat(e.AMOUNT),
    isDeemedPositive: toBoolean(e.ISDEEMEDPOSITIVE),
    narration: e.NARRATION || null,
    billAllocations: parseBillAllocations(e['BILLALLOCATIONS.LIST']),
  }));
}

/**
 * Parses inventory entries from a voucher.
 */
function parseInventoryEntries(raw) {
  if (!raw) return [];
  const entries = Array.isArray(raw) ? raw : [raw];
  return entries.map(e => ({
    stockItemName: e.STOCKITEMNAME || null,
    quantity: toFloat(e.ACTUALQTY || e.BILLEDQTY || 0),
    rate: toFloat(e.RATE),
    amount: toFloat(e.AMOUNT),
    discount: toFloat(e.DISCOUNT),
    batchName: e.BATCHNAME || null,
    godownName: e.GODOWNNAME || null,
  }));
}

function parseBillAllocations(raw) {
  if (!raw) return [];
  const entries = Array.isArray(raw) ? raw : [raw];
  return entries.map(e => ({
    billName: e.NAME || null,
    billType: e.BILLTYPE || null,
    amount: toFloat(e.AMOUNT),
  }));
}

/**
 * Parses the TallyPrime Day Book XML response.
 * Returns { vouchers, entries } where entries is the flat voucherEntries collection.
 *
 * Unique key strategy:
 *   Primary  → tallyGuid   (GUID — stable; present in TallyPrime exports)
 *   Fallback → companyName + voucherType + voucherNumber + date composite
 */
function parseVouchers(xml, companyName) {
  const root = parseXml(xml);
  const raw = dig(root, 'ENVELOPE.BODY.DATA.COLLECTION.VOUCHER', []);
  const rawVouchers = Array.isArray(raw) ? raw : [raw];

  const vouchers = [];
  const entries = [];

  for (const v of rawVouchers) {
    if (!v) continue;

    const guid = v.GUID || null;
    const voucherNumber = String(v.VOUCHERNUMBER || '').trim();
    const date = fromTallyDate(String(v.DATE || ''));
    const voucherType = v.VOUCHERTYPENAME || v['@_VCHTYPE'] || null;

    const ledgerEntries = parseLedgerEntries(
      v['ALLLEDGERENTRIES.LIST'] || v['LEDGERENTRIES.LIST']
    );
    const inventoryEntries = parseInventoryEntries(
      v['ALLINVENTORYENTRIES.LIST'] ||
        v['INVENTORYENTRIES.LIST'] ||
        v['INVENTORYENTRIESIN.LIST'] ||
        v['INVENTORYENTRIESWITH.LIST']
    );

    // Compute voucher-level total (absolute sum of positive-side entries)
    const totalAmount = Math.abs(
      ledgerEntries.reduce((sum, e) => (e.isDeemedPositive ? sum + e.amount : sum), 0)
    );

    const voucher = {
      tallyGuid: guid,
      tallyAlterID: v.ALTERID ? parseInt(v.ALTERID, 10) : null,
      companyName: companyName || null,
      date,
      voucherType,
      voucherNumber,
      partyLedgerName: v.PARTYLEDGERNAME || null,
      narration: v.NARRATION || null,
      isInvoice: toBoolean(v.ISINVOICE),
      isCancelled: toBoolean(v.ISCANCELLED),
      totalAmount,
      ledgerEntries,
      inventoryEntries,
      isActive: true,
    };

    vouchers.push(voucher);

    // Flat entries for the voucherEntries collection
    for (const le of ledgerEntries) {
      entries.push({
        voucherGuid: guid,
        voucherNumber,
        voucherType,
        date,
        companyName: companyName || null,
        entryType: 'ledger',
        ledgerName: le.ledgerName,
        amount: le.amount,
        isDeemedPositive: le.isDeemedPositive,
        narration: le.narration,
        billAllocations: le.billAllocations,
      });
    }

    for (const ie of inventoryEntries) {
      entries.push({
        voucherGuid: guid,
        voucherNumber,
        voucherType,
        date,
        companyName: companyName || null,
        entryType: 'inventory',
        stockItemName: ie.stockItemName,
        quantity: ie.quantity,
        rate: ie.rate,
        amount: ie.amount,
        batchName: ie.batchName,
        godownName: ie.godownName,
      });
    }
  }

  return { vouchers, entries };
}

module.exports = { parseVouchers };
