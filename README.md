# IN GST CGST/SGST/IGST (`in-gst-invoice`)

**Live App**: https://peterkuo.github.io/in-gst-invoice/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable GST invoice calculator for India (`IN` region only). Splits **5% / 12% / 18% / 28%** GST amounts in either **Exclusive (+ GST)** or **Inclusive (Extract GST)** mode into **Intra-state (CGST + SGST/UTGST)** or **Inter-state (IGST)** components with Indian numbering (`en-IN` Lakhs/Crores) and amount in words.

> **Disclaimer**: For local estimation reference only (India GST slabs FY 2025–2026) — not official tax, financial, or legal advice. Models standard GST Council rates under the CGST Act, 2017 and IGST Act, 2017 (excludes Compensation Cess). Confirm HSN/SAC classifications and filings with a Chartered Accountant or the official GST portal.

## Features

- **Intra-state vs. Inter-state Split**: Instant toggle between **Intra-state** (`CGST + SGST/UTGST`, 50/50 split) and **Inter-state** (`IGST`).
- **Exclusive & Inclusive Modes**: Calculate invoice total from a taxable base (`+ GST`), or extract taxable base and tax components from a GST-inclusive bill.
- **Standard FY 2025–2026 GST Slabs**: One-tap buttons for **5%**, **12%**, **18%**, and **28%** with Indian Rupee formatting (`₹1,18,000.00`) and invoice amount in words (`Rupees ... Only`).
- **Rounding Basis Option in Help (`?`)**: Choose between exact paise precision (`₹0.01`) and nearest-rupee rounding (`CGST Act Sec. 170`).
- **100% Local & Offline**: All preferences and inputs stay in browser `localStorage` on your device. Zero tracking of inputs, zero runtime CDN dependencies.
- **Languages (`Beta`)**: Supports Hindi (`hi`) and English (`en`) UI per `(A)`-class region-specific rules (`IN`), with unsupported primary languages falling back to `en`.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/in-gst-invoice/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
