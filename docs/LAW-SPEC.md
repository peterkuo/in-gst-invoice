# LAW-SPEC: India GST Invoice Calculator (CGST/SGST 50/50 Split vs IGST & Composition Scheme) (`in-gst-invoice`)

## 1. Metadata & Effective Window
- **App Slug**: `in-gst-invoice`
- **Jurisdiction**: India (IN — CBIC / GST Council)
- **Statute / Scheme**: CGST Act 2017 & IGST Act 2017 — Intra-State 50/50 CGST + SGST Split vs Inter-State 100% IGST; Add/Extract GST Math; Composition Scheme Turnover Threshold ₹1.5 Crore (₹75 Lakh Special States)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: INR (₹); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Central Board of Indirect Taxes & Customs (CBIC / cbic.gov.in) | GST Rates, CGST/SGST Intra-State Split & IGST Inter-State Levy | https://www.cbic.gov.in/ |
| S2 | GST Council / Tax Information CBIC | Composition Scheme Section 10 CGST Act (₹1.5 Crore / ₹75 Lakh Threshold; 1%/5%/6% Rates) | https://taxinformation.cbic.gov.in/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `amountInr` | number | `>= 0` | `10000` | Taxable value (add mode) or GST-inclusive total (extract mode). |
| `gstRatePct` | enum | `0` \| `5` \| `12` \| `18` \| `28` | `18` | Statutory GST slab rate (`18%` standard default). |
| `supplyType` | enum | `intra_state` \| `inter_state` | `intra_state` | `intra_state`: 50% CGST + 50% SGST; `inter_state`: 100% IGST. |
| `mode` | enum | `exclusive` \| `inclusive` | `exclusive` | `exclusive`: add GST to net; `inclusive`: extract GST from gross. |

### 3.2 Core Statutory Constants (CGST / IGST Act, S1, S2)
1. **Intra-State Split**: `CGST = totalGst / 2`, `SGST = totalGst / 2`, `IGST = 0`.
2. **Inter-State**: `IGST = totalGst`, `CGST = 0`, `SGST = 0`.
3. **Composition Limit**: **`₹1,50,00,000`** (`₹1.5 Cr`) general states / **`₹75,00,000`** special-category states.

### 3.3 Exact Calculation Algorithm
```text
if mode == 'exclusive':
  taxableValueInr = round2(amountInr)
  totalGstInr = round2(taxableValueInr * (gstRatePct / 100))
  grossTotalInr = round2(taxableValueInr + totalGstInr)
else:
  grossTotalInr = round2(amountInr)
  taxableValueInr = round2(grossTotalInr / (1 + gstRatePct / 100))
  totalGstInr = round2(grossTotalInr - taxableValueInr)
cgstInr = (supplyType == 'intra_state') ? round2(totalGstInr / 2) : 0
sgstInr = (supplyType == 'intra_state') ? round2(totalGstInr - cgstInr) : 0
igstInr = (supplyType == 'inter_state') ? totalGstInr : 0
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Intra-state 18% exclusive on ₹10,000 -> CGST ₹900, SGST ₹900, total GST ₹1,800, gross ₹11,800)**: `mode=exclusive, supplyType=intra_state, amountInr=10000, gstRatePct=18, cgstInr=900, sgstInr=900, igstInr=0, grossTotalInr=11800` (S1).
2. **Case 2 (Inter-state 18% exclusive on ₹10,000 -> IGST ₹1,800, CGST ₹0, SGST ₹0, gross ₹11,800)**: `mode=exclusive, supplyType=inter_state, amountInr=10000, gstRatePct=18, cgstInr=0, sgstInr=0, igstInr=1800, grossTotalInr=11800` (S1).
3. **Case 3 (Inclusive extraction: ₹11,800 gross at 18% -> taxable ₹10,000, GST ₹1,800)**: `mode=inclusive, supplyType=inter_state, amountInr=11800, gstRatePct=18, taxableValueInr=10000, totalGstInr=1800` (S1).
4. **Case 4 (Intra-state 5% slab on ₹20,000 -> CGST ₹500, SGST ₹500, gross ₹21,000)**: `mode=exclusive, supplyType=intra_state, amountInr=20000, gstRatePct=5, cgstInr=500, sgstInr=500, grossTotalInr=21000` (S1).
5. **Case 5 (Zero-rated / exempt 0% on ₹50,000 -> GST ₹0, gross ₹50,000)**: `mode=exclusive, amountInr=50000, gstRatePct=0, totalGstInr=0, grossTotalInr=50000` (S1).

## 5. Uncertainties & Open Questions
- Runtime discrepancy (`MISMATCH`, `HIGH`): `calc.js` (`calculateGst`) matches Cases 1–4 (`11,800`, `11,800`, `10,000/1,800`, `21,000`), but `GST_SLABS` in `calc.js` and buttons in `index.html` omit `0%`, causing Case 5 (`slab=0`, `₹50,000`) to fall back to `18%` (`₹9,000` GST / `₹59,000` total instead of `₹0` / `₹50,000`).

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified India GST invoice calculation (CGST/SGST 50/50 intra-state vs 100% IGST inter-state, exclusive/inclusive math) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T4-B6 IN | `implementation-bug` | MISMATCH (HIGH): calc.js matches Cases 1-4, but GST_SLABS omits 0% so Case 5 falls back to 18% (₹59,000 vs ₹50,000). | S1, S2 |
