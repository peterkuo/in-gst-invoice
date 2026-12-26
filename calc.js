'use strict';

const GST_SLABS = Object.freeze([5, 12, 18, 28]);
const MAX_AMOUNT = 999999999;

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  amount: 10000,
  slab: 18,
  taxMode: 'exclusive',
  supplyType: 'intra',
  roundRupee: false
});

function round2(value) {
  return Math.round((Number(value) + 1e-9) * 100) / 100;
}

function roundNearestRupee(value) {
  return Math.round(Number(value) + 1e-9);
}

function normalizeConfig(raw = {}) {
  const input = raw && typeof raw === 'object' ? raw : {};
  let amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount < 0) amount = DEFAULT_STATE.amount;
  amount = Math.min(MAX_AMOUNT, round2(amount));

  const rawSlab = Number(input.slab);
  const slab = GST_SLABS.includes(rawSlab) ? rawSlab : DEFAULT_STATE.slab;

  const taxMode = input.taxMode === 'inclusive' ? 'inclusive' : 'exclusive';
  const supplyType = input.supplyType === 'inter' ? 'inter' : 'intra';
  const roundRupee = Boolean(input.roundRupee);

  return {
    schemaVersion: 1,
    amount,
    slab,
    taxMode,
    supplyType,
    roundRupee
  };
}

function calculateGst(rawConfig = {}) {
  const config = normalizeConfig(rawConfig);
  const { amount, slab, taxMode, supplyType, roundRupee } = config;

  let taxable = 0;
  let total = 0;
  let totalGst = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (taxMode === 'exclusive') {
    taxable = amount;
    if (roundRupee) {
      if (supplyType === 'intra') {
        cgst = roundNearestRupee((taxable * slab) / 200);
        sgst = cgst;
        totalGst = round2(cgst + sgst);
      } else {
        igst = roundNearestRupee((taxable * slab) / 100);
        totalGst = igst;
      }
      total = round2(taxable + totalGst);
    } else {
      totalGst = round2((taxable * slab) / 100);
      if (supplyType === 'intra') {
        cgst = round2(totalGst / 2);
        sgst = round2(totalGst - cgst);
      } else {
        igst = totalGst;
      }
      total = round2(taxable + totalGst);
    }
  } else {
    total = amount;
    const divisor = 1 + slab / 100;
    if (roundRupee) {
      taxable = roundNearestRupee(total / divisor);
      totalGst = round2(total - taxable);
      if (totalGst < 0) {
        taxable = total;
        totalGst = 0;
      }
      if (supplyType === 'intra') {
        cgst = roundNearestRupee(totalGst / 2);
        sgst = round2(totalGst - cgst);
      } else {
        igst = totalGst;
      }
    } else {
      taxable = round2(total / divisor);
      totalGst = round2(total - taxable);
      if (supplyType === 'intra') {
        cgst = round2(totalGst / 2);
        sgst = round2(totalGst - cgst);
      } else {
        igst = totalGst;
      }
    }
  }

  const cgstRate = supplyType === 'intra' ? slab / 2 : 0;
  const sgstRate = supplyType === 'intra' ? slab / 2 : 0;
  const igstRate = supplyType === 'inter' ? slab : 0;
  const basePct = total > 0 ? (taxable / total) * 100 : 100;
  const gstPct = total > 0 ? (totalGst / total) * 100 : 0;

  return {
    config,
    taxable,
    cgst,
    sgst,
    igst,
    totalGst,
    total,
    cgstRate,
    sgstRate,
    igstRate,
    basePct,
    gstPct
  };
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n) {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]}-${ONES[o]}` : TENS[t];
}

function intToIndianWords(num) {
  const n = Math.floor(Math.max(0, Number(num) || 0));
  if (n === 0) return 'Zero';

  const parts = [];
  const crore = Math.floor(n / 10000000);
  if (crore > 0) parts.push(`${intToIndianWords(crore)} Crore`);

  const lakh = Math.floor((n % 10000000) / 100000);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);

  const thousand = Math.floor((n % 100000) / 1000);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);

  const hundred = Math.floor((n % 1000) / 100);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);

  const rem = n % 100;
  if (rem > 0) parts.push(twoDigitsToWords(rem));

  return parts.join(' ');
}

function amountInWordsIN(amount) {
  const safe = Math.max(0, round2(Number(amount) || 0));
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);
  const rupeeText = `${intToIndianWords(rupees)} ${rupees === 1 ? 'Rupee' : 'Rupees'}`;
  if (paise > 0) {
    return `${rupeeText} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `${rupeeText} Only`;
}

if (typeof module !== 'undefined') {
  module.exports = {
    GST_SLABS,
    MAX_AMOUNT,
    DEFAULT_STATE,
    round2,
    normalizeConfig,
    calculateGst,
    amountInWordsIN
  };
}
