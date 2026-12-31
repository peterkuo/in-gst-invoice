'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "in-gst-invoice",
  "revision": "1.2.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "IN",
    "jurisdiction": "India (CBIC / GST Council)",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Central Board of Indirect Taxes & Customs (CBIC) & GST Council — CGST Act 2017 & IGST Act 2017 (0%, 5%, 12%, 18%, 28% Slabs; 50/50 CGST+SGST Intra-State Split vs 100% IGST Inter-State; Sec. 170 Rounding)",
    "officialUrl": "https://www.cbic.gov.in/",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Kolkata",
    "sources": [
      "CBIC (cbic.gov.in) — GST Rate Schedule (0% Nil/Exempt, 5%, 12%, 18%, 28%), Intra-State 50/50 CGST+SGST/UTGST Split & Inter-State 100% IGST Levy.",
      "Tax Information CBIC (taxinformation.cbic.gov.in) — CGST Act 2017 Sec. 10 Composition Scheme (₹1.5 Cr / ₹75 Lakh Threshold) & Sec. 170 Rounding of Tax."
    ],
    "exclusions": [
      "Does not compute GST Compensation Cess on sin/luxury items (e.g., aerated beverages, tobacco, SUVs).",
      "Does not perform HSN/SAC commodity classification, Reverse Charge Mechanism (RCM) compliance checks, or Composition Scheme return filings."
    ],
    "assumptions": [
      "All INR amounts are computed in exact integer paise (BigInt, 1 INR = 100 paise) and rounded half-up (HALF_UP) to 2 decimal places.",
      "For intra-state supplies, CGST = round2(totalGst / 2) and SGST = totalGst - CGST so taxable + CGST + SGST === grossTotal with zero 1-paisa reconciliation drift."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "in-gst-invoice-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "in2026"
    }
  ],
  "format": {
    "currency": "INR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "amountInr",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "10000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "gstRatePct",
      "type": "enum",
      "options": [
        "0",
        "5",
        "12",
        "18",
        "28"
      ],
      "default": "18",
      "privacy": "private",
      "required": true
    },
    {
      "id": "supplyType",
      "type": "enum",
      "options": [
        "intra_state",
        "inter_state"
      ],
      "default": "intra_state",
      "privacy": "private",
      "required": true
    },
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "exclusive",
        "inclusive"
      ],
      "default": "exclusive",
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "in2026": {
      "zero": "0",
      "one": "1",
      "two": "2",
      "fifty": "50",
      "hundred": "100",
      "tenThousand": "10000",
      "gstRateTable": {
        "0": "0",
        "5": "5",
        "12": "12",
        "18": "18",
        "28": "28"
      },
      "validSupplyTable": {
        "intra_state": "1",
        "inter_state": "1"
      },
      "validModeTable": {
        "exclusive": "1",
        "inclusive": "1"
      }
    }
  },
  "nodes": [
    {
      "id": "guardAmount",
      "op": "round.clamp",
      "args": [
        "$in.amountInr"
      ],
      "hardMin": "0",
      "hardMax": "100000000000",
      "errorField": "amountInr"
    },
    {
      "id": "gstRateRaw",
      "op": "lookup.exact",
      "args": [
        "$p.gstRateTable",
        "$in.gstRatePct"
      ]
    },
    {
      "id": "gstRateNum",
      "op": "round.clamp",
      "args": [
        "$n.gstRateRaw"
      ],
      "hardMin": "0",
      "hardMax": "28",
      "errorField": "gstRatePct"
    },
    {
      "id": "supplyValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validSupplyTable",
        "$in.supplyType"
      ]
    },
    {
      "id": "guardSupplyType",
      "op": "round.clamp",
      "args": [
        "$n.supplyValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "supplyType"
    },
    {
      "id": "modeValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validModeTable",
        "$in.mode"
      ]
    },
    {
      "id": "guardMode",
      "op": "round.clamp",
      "args": [
        "$n.modeValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "mode"
    },
    {
      "id": "isExclusive",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        "exclusive"
      ],
      "requires": [
        "$n.guardMode"
      ]
    },
    {
      "id": "isIntraState",
      "op": "logic.eq",
      "args": [
        "$in.supplyType",
        "intra_state"
      ],
      "requires": [
        "$n.guardSupplyType"
      ]
    },
    {
      "id": "exclTotalGst",
      "op": "math.mulDivRound",
      "args": [
        "$n.guardAmount",
        "$n.gstRateNum",
        "$p.hundred",
        "HALF_UP"
      ]
    },
    {
      "id": "exclGrossTotal",
      "op": "math.add",
      "args": [
        "$n.guardAmount",
        "$n.exclTotalGst"
      ]
    },
    {
      "id": "inclDivisor",
      "op": "math.add",
      "args": [
        "$p.hundred",
        "$n.gstRateNum"
      ]
    },
    {
      "id": "inclTaxable",
      "op": "math.mulDivRound",
      "args": [
        "$n.guardAmount",
        "$p.hundred",
        "$n.inclDivisor",
        "HALF_UP"
      ]
    },
    {
      "id": "inclTotalGst",
      "op": "math.sub",
      "args": [
        "$n.guardAmount",
        "$n.inclTaxable"
      ]
    },
    {
      "id": "taxableValueInr",
      "op": "logic.if",
      "args": [
        "$n.isExclusive",
        "$n.guardAmount",
        "$n.inclTaxable"
      ]
    },
    {
      "id": "totalGstInr",
      "op": "logic.if",
      "args": [
        "$n.isExclusive",
        "$n.exclTotalGst",
        "$n.inclTotalGst"
      ]
    },
    {
      "id": "grossTotalInr",
      "op": "logic.if",
      "args": [
        "$n.isExclusive",
        "$n.exclGrossTotal",
        "$n.guardAmount"
      ]
    },
    {
      "id": "halfGst",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalGstInr",
        "$p.one",
        "$p.two",
        "HALF_UP"
      ]
    },
    {
      "id": "remGst",
      "op": "math.sub",
      "args": [
        "$n.totalGstInr",
        "$n.halfGst"
      ]
    },
    {
      "id": "zeroVal",
      "op": "math.sub",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "cgstInr",
      "op": "logic.if",
      "args": [
        "$n.isIntraState",
        "$n.halfGst",
        "$n.zeroVal"
      ]
    },
    {
      "id": "sgstInr",
      "op": "logic.if",
      "args": [
        "$n.isIntraState",
        "$n.remGst",
        "$n.zeroVal"
      ]
    },
    {
      "id": "igstInr",
      "op": "logic.if",
      "args": [
        "$n.isIntraState",
        "$n.zeroVal",
        "$n.totalGstInr"
      ]
    },
    {
      "id": "halfRateBps",
      "op": "math.mul",
      "args": [
        "$n.gstRateNum",
        "$p.fifty"
      ]
    },
    {
      "id": "fullRateBps",
      "op": "math.mul",
      "args": [
        "$n.gstRateNum",
        "$p.hundred"
      ]
    },
    {
      "id": "cgstRateBps",
      "op": "logic.if",
      "args": [
        "$n.isIntraState",
        "$n.halfRateBps",
        "$n.zeroVal"
      ]
    },
    {
      "id": "sgstRateBps",
      "op": "logic.if",
      "args": [
        "$n.isIntraState",
        "$n.halfRateBps",
        "$n.zeroVal"
      ]
    },
    {
      "id": "igstRateBps",
      "op": "logic.if",
      "args": [
        "$n.isIntraState",
        "$n.zeroVal",
        "$n.fullRateBps"
      ]
    },
    {
      "id": "sec170TaxWholeRupees",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalGstInr",
        "$p.one",
        "$p.hundred",
        "HALF_UP"
      ]
    },
    {
      "id": "sec170RoundedTaxInr",
      "op": "math.mul",
      "args": [
        "$n.sec170TaxWholeRupees",
        "$p.hundred"
      ]
    },
    {
      "id": "hasPositiveGross",
      "op": "logic.gt",
      "args": [
        "$n.grossTotalInr",
        "$p.zero"
      ]
    },
    {
      "id": "safeGrossDenom",
      "op": "logic.if",
      "args": [
        "$n.hasPositiveGross",
        "$n.grossTotalInr",
        "$p.one"
      ]
    },
    {
      "id": "rawGstShareBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalGstInr",
        "$p.tenThousand",
        "$n.safeGrossDenom",
        "HALF_UP"
      ]
    },
    {
      "id": "gstShareOfGrossBps",
      "op": "logic.if",
      "args": [
        "$n.hasPositiveGross",
        "$n.rawGstShareBps",
        "$n.zeroVal"
      ]
    }
  ],
  "outputs": [
    {
      "id": "grossTotalInr",
      "ref": "$n.grossTotalInr",
      "type": "money",
      "primary": true
    },
    {
      "id": "taxableValueInr",
      "ref": "$n.taxableValueInr",
      "type": "money",
      "primary": false
    },
    {
      "id": "totalGstInr",
      "ref": "$n.totalGstInr",
      "type": "money",
      "primary": false
    },
    {
      "id": "cgstInr",
      "ref": "$n.cgstInr",
      "type": "money",
      "primary": false
    },
    {
      "id": "sgstInr",
      "ref": "$n.sgstInr",
      "type": "money",
      "primary": false
    },
    {
      "id": "igstInr",
      "ref": "$n.igstInr",
      "type": "money",
      "primary": false
    },
    {
      "id": "cgstRateBps",
      "ref": "$n.cgstRateBps",
      "type": "integer",
      "primary": false
    },
    {
      "id": "sgstRateBps",
      "ref": "$n.sgstRateBps",
      "type": "integer",
      "primary": false
    },
    {
      "id": "igstRateBps",
      "ref": "$n.igstRateBps",
      "type": "integer",
      "primary": false
    },
    {
      "id": "sec170RoundedTaxInr",
      "ref": "$n.sec170RoundedTaxInr",
      "type": "money",
      "primary": false
    },
    {
      "id": "gstShareOfGrossBps",
      "ref": "$n.gstShareOfGrossBps",
      "type": "integer",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
