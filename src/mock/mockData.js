'use strict';

/**
 * Sample data that mimics what TallyPrime returns after XML parsing.
 * Used when ENABLE_MOCK_MODE=true or --mock flag is passed.
 */

const companies = [
  {
    tallyGuid: 'mock-company-guid-001',
    name: 'Demo Trading Co.',
    basicCompanyFormalName: 'Demo Trading Company',
    countryName: 'India',
    stateName: 'Maharashtra',
    gstin: '27AABCD1234E1Z5',
    panNumber: 'AABCD1234E',
    currencyName: 'INR',
    fyStart: '20240401',
    tallyAlterID: 1,
  },
];

const groups = [
  { tallyGuid: 'mock-grp-001', tallyAlterID: 1, name: 'Capital Account', parent: null, isRevenue: false, isPrimary: true, affectGrossProfit: false, isActive: true },
  { tallyGuid: 'mock-grp-002', tallyAlterID: 2, name: 'Current Assets', parent: null, isRevenue: false, isPrimary: true, affectGrossProfit: false, isActive: true },
  { tallyGuid: 'mock-grp-003', tallyAlterID: 3, name: 'Current Liabilities', parent: null, isRevenue: false, isPrimary: true, affectGrossProfit: false, isActive: true },
  { tallyGuid: 'mock-grp-004', tallyAlterID: 4, name: 'Sales Accounts', parent: null, isRevenue: true, isPrimary: true, affectGrossProfit: true, isActive: true },
  { tallyGuid: 'mock-grp-005', tallyAlterID: 5, name: 'Purchase Accounts', parent: null, isRevenue: true, isPrimary: true, affectGrossProfit: true, isActive: true },
];

const ledgers = [
  { tallyGuid: 'mock-led-001', tallyAlterID: 10, name: 'Cash', parent: 'Cash-in-Hand', currencyName: 'INR', openingBalance: 50000, closingBalance: 42000, isRevenue: false, isBillWise: false, isActive: true },
  { tallyGuid: 'mock-led-002', tallyAlterID: 11, name: 'HDFC Bank Current A/c', parent: 'Bank Accounts', currencyName: 'INR', openingBalance: 250000, closingBalance: 312500, isRevenue: false, isBillWise: false, isActive: true },
  { tallyGuid: 'mock-led-003', tallyAlterID: 12, name: 'Retail Sales', parent: 'Sales Accounts', currencyName: 'INR', openingBalance: 0, closingBalance: -580000, isRevenue: true, isBillWise: false, isActive: true },
  { tallyGuid: 'mock-led-004', tallyAlterID: 13, name: 'Wholesale Purchase', parent: 'Purchase Accounts', currencyName: 'INR', openingBalance: 0, closingBalance: 420000, isRevenue: true, isBillWise: false, isActive: true },
  { tallyGuid: 'mock-led-005', tallyAlterID: 14, name: 'Alpha Traders', parent: 'Sundry Debtors', currencyName: 'INR', openingBalance: 0, closingBalance: 85000, isRevenue: false, isBillWise: true, gstin: '27AABCE5678F1Z3', isActive: true },
  { tallyGuid: 'mock-led-006', tallyAlterID: 15, name: 'Beta Suppliers Pvt Ltd', parent: 'Sundry Creditors', currencyName: 'INR', openingBalance: 0, closingBalance: -120000, isRevenue: false, isBillWise: true, gstin: '07AABCF9012G1Z1', isActive: true },
  { tallyGuid: 'mock-led-007', tallyAlterID: 16, name: 'GST Output 18%', parent: 'Duties & Taxes', currencyName: 'INR', openingBalance: 0, closingBalance: -52200, isRevenue: false, isBillWise: false, isActive: true },
  { tallyGuid: 'mock-led-008', tallyAlterID: 17, name: 'GST Input 18%', parent: 'Duties & Taxes', currencyName: 'INR', openingBalance: 0, closingBalance: 37800, isRevenue: false, isBillWise: false, isActive: true },
];

const stockItems = [
  { tallyGuid: 'mock-si-001', tallyAlterID: 20, name: 'Widget Type A', parent: 'Primary', baseUnits: 'Nos', hsnCode: '8302', openingBalance: 100, openingRate: 450, openingValue: 45000, closingBalance: 65, closingRate: 450, closingValue: 29250, isActive: true },
  { tallyGuid: 'mock-si-002', tallyAlterID: 21, name: 'Widget Type B', parent: 'Primary', baseUnits: 'Nos', hsnCode: '8302', openingBalance: 50, openingRate: 800, openingValue: 40000, closingBalance: 30, closingRate: 800, closingValue: 24000, isActive: true },
  { tallyGuid: 'mock-si-003', tallyAlterID: 22, name: 'Packing Material', parent: 'Consumables', baseUnits: 'Pcs', hsnCode: '4819', openingBalance: 500, openingRate: 12, openingValue: 6000, closingBalance: 220, closingRate: 12, closingValue: 2640, isActive: true },
];

const vouchers = [
  {
    tallyGuid: 'mock-vch-001',
    tallyAlterID: 100,
    date: new Date('2024-04-05'),
    voucherType: 'Sales',
    voucherNumber: 'SL-001',
    partyLedgerName: 'Alpha Traders',
    narration: 'Sale of Widget Type A - 10 Nos',
    isInvoice: true,
    isCancelled: false,
    totalAmount: 53100,
    isActive: true,
    ledgerEntries: [
      { ledgerName: 'Alpha Traders', amount: 53100, isDeemedPositive: true },
      { ledgerName: 'Retail Sales', amount: -45000, isDeemedPositive: false },
      { ledgerName: 'GST Output 18%', amount: -8100, isDeemedPositive: false },
    ],
    inventoryEntries: [
      { stockItemName: 'Widget Type A', quantity: 10, rate: 4500, amount: -45000 },
    ],
  },
  {
    tallyGuid: 'mock-vch-002',
    tallyAlterID: 101,
    date: new Date('2024-04-08'),
    voucherType: 'Purchase',
    voucherNumber: 'PUR-001',
    partyLedgerName: 'Beta Suppliers Pvt Ltd',
    narration: 'Purchase of Widget Type A - 25 Nos',
    isInvoice: true,
    isCancelled: false,
    totalAmount: 132750,
    isActive: true,
    ledgerEntries: [
      { ledgerName: 'Wholesale Purchase', amount: 112500, isDeemedPositive: true },
      { ledgerName: 'GST Input 18%', amount: 20250, isDeemedPositive: true },
      { ledgerName: 'Beta Suppliers Pvt Ltd', amount: -132750, isDeemedPositive: false },
    ],
    inventoryEntries: [
      { stockItemName: 'Widget Type A', quantity: 25, rate: 4500, amount: 112500 },
    ],
  },
  {
    tallyGuid: 'mock-vch-003',
    tallyAlterID: 102,
    date: new Date('2024-04-10'),
    voucherType: 'Receipt',
    voucherNumber: 'REC-001',
    partyLedgerName: 'Alpha Traders',
    narration: 'Receipt against SL-001',
    isInvoice: false,
    isCancelled: false,
    totalAmount: 53100,
    isActive: true,
    ledgerEntries: [
      { ledgerName: 'HDFC Bank Current A/c', amount: 53100, isDeemedPositive: true },
      { ledgerName: 'Alpha Traders', amount: -53100, isDeemedPositive: false },
    ],
    inventoryEntries: [],
  },
];

module.exports = { companies, groups, ledgers, stockItems, vouchers };
