# in-gst-invoice 接手紀錄

## 專案定位與地區標記
- **產品名稱**：IN GST CGST/SGST/IGST（中文：印度 GST 州內與跨州發票拆算）
- **Slug / Repo**：`in-gst-invoice` / `peterkuo/in-gst-invoice`（待建倉）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`data-region="IN"`**（India）
- **語系政策**：依 `webapp-kit/languages.md` Beta 期規範，產品內文 UI 提供印度官方語系 `hi`（印地文）與 `en`（英文），其餘瀏覽器首選語系自動回退 `en`；`tools/directory-names.json` 已填齊全部 18 語系簡短在地名稱並註明適用印度。
- **目前版本**：`v002 · Beta`（`version.js` 為 `v002`，頁首純文字低調顯示 `v002 · Beta by TaiOne`）

## 預覽編號、離線單檔與雙導流按鈕
- 已執行 `node tools/icons.mjs` 產生收據分割圖示（`icons/app-180.png`、`192.png`、`512.png`）。
- 已執行 `node tools/prepare-preview.mjs` 確認 `v001` 並產出零 CDN 單檔 `offline.html`（含完整 MIT License）。
- 雙導流按鈕配置：
  - `#moreApps` 固定指向 `https://peterkuo.github.io/webApps/`（`target="_blank" rel="noopener noreferrer"`，無參數），只放於「？」說明彈窗底部（`#feedback` 旁），不放主頁；`offline.html` 保留該連結並列入 `tools/verify.mjs` 精確白名單。
  - `#share` 按鈕依 R053（純個人／日常靜態試算工具）放於「？」說明彈窗頂端。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs in-gst-invoice --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs in-gst-invoice
```

## GitHub 儲存庫與發布狀態（待 GH 發布員統一處理）
- **本機儲存庫**：`C:\projects\webApp\in-gst-invoice`（獨立 Git，分支 `main`）
- **遠端與發布狀態**：**尚未建倉／尚未推送** — **待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（目標 Repo：`peterkuo/in-gst-invoice`，Public，Pages 來源：`main` `/` 根目錄，預計網址：`https://peterkuo.github.io/in-gst-invoice/`，公開清單標記 `data-region="IN"`、`Beta` 標籤）。
- **Local 測試清單**：已透過 `catalog.mjs --add in-gst-invoice "IN GST CGST/SGST/IGST"` 登記。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 180 / 192 / 512 px 圖示）
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，同步產出 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 `calc.js` 5%/12%/18%/28% 含稅/未稅、州內 CGST+SGST vs 跨州 IGST、奇數 Paisa 對帳、Section 170 整數盧比進位、印度 Lakh/Crore 大寫金額、`(A)` 類 `hi`+`en` 語系回退、18 語系 `directory-names.json`、離線單檔白名單與 SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs in-gst-invoice --strict`：PASS（0 error(s), 0 warn(s)）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs in-gst-invoice`：PASS（5/5 gates）
- 無頭 Edge 深度互動與 Hit-Test（`1280x800` 與 `390x844`、`en`/`hi`、`file://offline.html`、供給地切換/含稅未稅切換/稅率級距/快速金額/Reset+Undo/`?` 彈窗與 Section 170 切換）：ALL PASS（0 溢位、0 遮擋、手機按鈕全數 ≥ 44×44px）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均附清晰免責聲明（「僅供本機試算參考，非正式法律／稅務／財務意見」）。
- 法規常數依據：CGST Act, 2017 & IGST Act, 2017，FY 2025–2026 GST Council 稅率級距（5% / 12% / 18% / 28%；不含奢侈品額外 Compensation Cess），並於「？」提供 Section 170 整數盧比進位切換。

## 已知限制與下一步
- 尚未包含特定品項之 Compensation Cess 或 HSN/SAC 代碼查詢。
- 下一步：由「GH 發布員」依排程建倉、推送 `main`、啟用 GitHub Pages、驗收正式站並投遞 `directory-queue`（帶 `data-region="IN"` 與 `Beta` 標籤）。
- 未來轉正（移除 `Beta` 標記）前須補齊全 18 語系 UI 與 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T02:12:04.189Z
- **GitHub 儲存庫**：https://github.com/peterkuo/in-gst-invoice（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/in-gst-invoice/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs in-gst-invoice --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 3 底線修繕紀錄（v002）
- 補齊全域 `[hidden] { display: none !important }`（R105/R143）與 `#toast:not(:popover-open):not(.show) { display: none }`（R098/R154）。
- `app.js` 改用 `.replaceAll('{h}', halfRate)`（R128/R149）。
- 升版 `v002`、重建 `offline.html` 並封存 `history/v001.html`；`verify.mjs` 19/19 PASS、`stability-lint` 0 error（5 warn）、`stability-smoke` 8/8 PASS。
