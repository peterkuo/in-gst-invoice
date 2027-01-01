'use strict';

(() => {
  const calc = globalThis.inGstInvoiceCalc;
  const shell = globalThis.calcKitShell;
  const desc = globalThis.CalculatorDescriptor;
  if (!calc || !shell || !desc) return;

  const { STORAGE_KEYS, PRESETS } = calc;
  const FIELD_IDS = (desc.inputs || []).map(f => f.id);
  const DEFAULT_STATE = Object.freeze(
    Object.fromEntries((desc.inputs || []).map(f => [f.id, String(f.default)]))
  );

  function createDefaultState() {
    return { ...DEFAULT_STATE };
  }

  const stateSchema = {
    isValidV2: raw => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
      for (const k of FIELD_IDS) {
        if (!Object.prototype.hasOwnProperty.call(raw, k)) return false;
        if (typeof raw[k] !== 'string') return false;
      }
      return calc.compute(raw).ok === true;
    },
    runtimeToV2: rt => Object.fromEntries(FIELD_IDS.map(k => [k, String(rt[k] ?? '')])),
    v2ToRuntime: v2 => Object.fromEntries(FIELD_IDS.map(k => [k, String(v2[k] ?? '')]))
  };

  const storage = shell.createStorageAdapter(STORAGE_KEYS, stateSchema);
  let currentLang = 'en';
  let runtime = createDefaultState();
  let drafts = {};
  let undoSnapshot = null;
  let undoTimer = null;
  let lastResult = null;

  const inrFormatter = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function getDict() {
    const m = typeof messages !== 'undefined' ? messages : {};
    return m[currentLang] || m.en || {};
  }

  function formatInrPaise(paise) {
    const n = Number(paise);
    if (!Number.isFinite(n)) return '—';
    const neg = n < 0;
    const val = Math.abs(n) / 100;
    return `${neg ? '-' : ''}₹${inrFormatter.format(val)}`;
  }

  function formatBpsPct(bps) {
    const n = Number(bps);
    if (!Number.isFinite(n)) return '0%';
    const pct = n / 100;
    return `${Number.isInteger(pct) ? pct : pct.toFixed(2).replace(/0$/, '')}%`;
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

  function amountInWordsIN(paise) {
    const safe = Math.max(0, Math.round(Number(paise) || 0));
    const rupees = Math.floor(safe / 100);
    const remPaise = safe % 100;
    const rupeeText = `${intToIndianWords(rupees)} ${rupees === 1 ? 'Rupee' : 'Rupees'}`;
    if (remPaise > 0) {
      return `${rupeeText} and ${twoDigitsToWords(remPaise)} Paise Only`;
    }
    return `${rupeeText} Only`;
  }

  function setLang(lang, persist = true) {
    currentLang = (lang === 'hi' || lang === 'zh-TW') ? lang : 'en';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = 'ltr';
    const sel = document.getElementById('langSelect');
    if (sel) sel.value = currentLang;
    if (persist) storage.safeSet(STORAGE_KEYS.lang, currentLang);
    const d = getDict();
    if (d.title) document.title = d.title;
    document.querySelectorAll('[data-text]').forEach(el => {
      const k = el.dataset.text;
      if (k && d[k]) el.textContent = d[k];
    });
    document.querySelectorAll('[data-title]').forEach(el => {
      const k = el.dataset.title;
      if (k && d[k]) el.title = d[k];
    });
    render();
  }

  function armUndo(prevRuntime, prevDrafts) {
    undoSnapshot = { runtime: { ...prevRuntime }, drafts: { ...prevDrafts } };
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => { undoSnapshot = null; renderAlerts(); }, 8000);
  }

  function syncInputsToDom() {
    const st = storage.getState();
    FIELD_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const val = Object.prototype.hasOwnProperty.call(drafts, id) ? drafts[id] : runtime[id];
      if (el.value !== String(val)) el.value = String(val);
      el.setAttribute('aria-invalid', Object.prototype.hasOwnProperty.call(drafts, id) ? 'true' : 'false');
    });

    const toggle = document.getElementById('saveToggle');
    if (toggle) toggle.checked = st.storageOptIn;
    const hasSavedControls = st.storageOptIn || st.storageCorruptError || st.conflictPending || st.clearFailedError;
    const clearBtn = document.getElementById('clearSavedBtn');
    const confirmBtn = document.getElementById('confirmClearBtn');
    const cancelBtn = document.getElementById('cancelClearBtn');
    if (clearBtn) clearBtn.hidden = !hasSavedControls || st.pendingClearConfirm;
    if (confirmBtn) confirmBtn.hidden = !hasSavedControls || !st.pendingClearConfirm;
    if (cancelBtn) cancelBtn.hidden = !hasSavedControls || !st.pendingClearConfirm;
  }

  function renderAlerts() {
    const host = document.getElementById('alertHost');
    if (!host) return;
    host.textContent = '';
    const d = getDict();
    const st = storage.getState();

    if (undoSnapshot) {
      const box = document.createElement('div');
      box.className = 'alert alert-warn';
      const p = document.createElement('span');
      p.textContent = d.undoNotice;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-sm';
      btn.textContent = d.undoBtn;
      btn.onclick = () => {
        if (!undoSnapshot) return;
        runtime = { ...undoSnapshot.runtime };
        drafts = { ...undoSnapshot.drafts };
        undoSnapshot = null;
        clearTimeout(undoTimer);
        if (storage.getState().storageOptIn && Object.keys(drafts).length === 0) {
          storage.writeStateV2(runtime, false);
        }
        render();
      };
      box.append(p, btn);
      host.appendChild(box);
    }

    if (st.clearFailedError) {
      const box = document.createElement('div');
      box.className = 'alert alert-danger';
      const p = document.createElement('span');
      p.textContent = d.clearFailedNotice;
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn-sm btn-danger';
      retryBtn.textContent = d.retryClear;
      retryBtn.onclick = () => { storage.clearAllAppStorage(); render(); };
      box.append(p, retryBtn);
      host.appendChild(box);
    }

    if (st.storageCorruptError) {
      const box = document.createElement('div');
      box.className = 'alert alert-danger';
      const p = document.createElement('span');
      p.textContent = d.corruptNotice;
      if (!st.pendingRecoverConfirm) {
        const startBtn = document.createElement('button');
        startBtn.type = 'button';
        startBtn.className = 'btn-sm';
        startBtn.textContent = d.recoverDefaults;
        startBtn.onclick = () => { storage.setPendingRecoverConfirm(true); renderAlerts(); };
        box.append(p, startBtn);
      } else {
        const clearOnlyBtn = document.createElement('button');
        clearOnlyBtn.type = 'button';
        clearOnlyBtn.className = 'btn-sm btn-danger';
        clearOnlyBtn.textContent = d.clearCorruptOnly;
        clearOnlyBtn.onclick = () => { storage.clearAllAppStorage(); render(); };
        const clearResetBtn = document.createElement('button');
        clearResetBtn.type = 'button';
        clearResetBtn.className = 'btn-sm btn-danger';
        clearResetBtn.textContent = d.resetInputsToo;
        clearResetBtn.onclick = () => {
          armUndo(runtime, drafts);
          if (storage.clearAllAppStorage()) {
            runtime = createDefaultState();
            drafts = {};
          }
          render();
        };
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-sm';
        cancelBtn.textContent = d.cancelBtn;
        cancelBtn.onclick = () => { storage.setPendingRecoverConfirm(false); renderAlerts(); };
        box.append(p, clearOnlyBtn, clearResetBtn, cancelBtn);
      }
      host.appendChild(box);
    }

    if (st.conflictPending) {
      const box = document.createElement('div');
      box.className = 'alert alert-warn';
      const p = document.createElement('span');
      p.textContent = d.conflictNotice;
      const reloadBtn = document.createElement('button');
      reloadBtn.type = 'button';
      reloadBtn.className = 'btn-sm';
      reloadBtn.textContent = d.reloadLatest;
      reloadBtn.onclick = () => {
        const loaded = storage.reloadLatestFromStorage();
        if (loaded.ok) { runtime = loaded.runtime; drafts = {}; }
        render();
      };
      const overwriteBtn = document.createElement('button');
      overwriteBtn.type = 'button';
      overwriteBtn.className = 'btn-sm';
      overwriteBtn.textContent = d.overwriteSaved;
      overwriteBtn.onclick = () => {
        storage.clearConflict();
        storage.writeStateV2(runtime, true, true);
        render();
      };
      box.append(p, reloadBtn, overwriteBtn);
      host.appendChild(box);
    }
  }

  function render() {
    const mBox = document.getElementById('manualCopyBox');
    const mArea = document.getElementById('manualCopyArea');
    if (mBox) mBox.hidden = true;
    if (mArea) mArea.value = '';

    syncInputsToDom();
    renderAlerts();

    const d = getDict();
    const res = calc.evaluateRuntimeWithDrafts(runtime, drafts);
    lastResult = res;

    const statusEl = document.getElementById('statusBanner');
    const actionBtns = ['copyBtn', 'csvBtn', 'printBtn'].map(id => document.getElementById(id));
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const OUTPUT_IDS = [
      'msGrossVal', 'msTaxableVal', 'msTotalGstVal',
      'kpiGrossVal', 'kpiTaxableVal', 'kpiTotalGstVal', 'kpiSplitVal',
      'rowTaxableVal', 'rowCgstVal', 'rowSgstVal', 'rowIgstVal',
      'rowTotalGstVal', 'rowSec170Val', 'rowGstShareVal', 'rowGrossVal', 'rowWordsVal'
    ];

    if (!res.ok) {
      if (res.errorField) {
        const badEl = document.getElementById(res.errorField);
        if (badEl) badEl.setAttribute('aria-invalid', 'true');
      }
      if (statusEl) {
        statusEl.className = 'status-banner status-danger';
        statusEl.textContent = d.errInvalidInput + (res.errorField ? ' (' + res.errorField + ')' : '');
      }
      OUTPUT_IDS.forEach(id => setText(id, '—'));
      actionBtns.forEach(b => { if (b) b.disabled = true; });
      return;
    }
    actionBtns.forEach(b => { if (b) b.disabled = false; });

    const isIntra = runtime.supplyType === 'intra_state';
    const isZero = runtime.gstRatePct === '0';

    setText('msGrossVal', formatInrPaise(res.grossTotalInr));
    setText('msTaxableVal', formatInrPaise(res.taxableValueInr));
    setText('msTotalGstVal', formatInrPaise(res.totalGstInr));

    setText('kpiGrossVal', formatInrPaise(res.grossTotalInr));
    setText('kpiTaxableVal', formatInrPaise(res.taxableValueInr));
    setText('kpiTotalGstVal', formatInrPaise(res.totalGstInr));
    setText(
      'kpiSplitVal',
      isIntra
        ? `CGST ${formatInrPaise(res.cgstInr)} + SGST ${formatInrPaise(res.sgstInr)}`
        : `IGST ${formatInrPaise(res.igstInr)}`
    );

    setText('rowCgstLabel', `${d.rowCgst} (${formatBpsPct(res.cgstRateBps)})`);
    setText('rowSgstLabel', `${d.rowSgst} (${formatBpsPct(res.sgstRateBps)})`);
    setText('rowIgstLabel', `${d.rowIgst} (${formatBpsPct(res.igstRateBps)})`);

    setText('rowTaxableVal', formatInrPaise(res.taxableValueInr));
    setText('rowCgstVal', isIntra ? formatInrPaise(res.cgstInr) : d.notApplicable);
    setText('rowSgstVal', isIntra ? formatInrPaise(res.sgstInr) : d.notApplicable);
    setText('rowIgstVal', isIntra ? d.notApplicable : formatInrPaise(res.igstInr));
    setText('rowTotalGstVal', formatInrPaise(res.totalGstInr));
    setText('rowSec170Val', formatInrPaise(res.sec170RoundedTaxInr));
    setText('rowGstShareVal', `${(Number(res.gstShareOfGrossBps) / 100).toFixed(2)}%`);
    setText('rowGrossVal', formatInrPaise(res.grossTotalInr));
    setText('rowWordsVal', amountInWordsIN(res.grossTotalInr));

    if (statusEl) {
      statusEl.className = 'status-banner ' + (isZero ? 'status-warn' : 'status-ok');
      statusEl.textContent = isZero ? d.stExempt : (isIntra ? d.stIntra : d.stInter);
    }
  }

  function showToast(text) {
    const el = document.getElementById('toastStatus');
    if (!el) return;
    el.textContent = text;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.textContent = ''; }, 3000);
  }

  function onFieldInput(id, raw) {
    const trimmed = String(raw).trim();
    const candidate = { ...runtime, ...drafts, [id]: trimmed };
    const check = calc.compute(candidate);
    if (check.ok) {
      drafts = {};
      runtime = candidate;
      storage.setDirty(true);
      if (storage.getState().storageOptIn) {
        storage.writeStateV2(runtime, false);
      }
    } else {
      drafts = { ...drafts, [id]: raw };
    }
    render();
  }

  function buildSummaryText() {
    if (!lastResult || !lastResult.ok) return '';
    const r = lastResult;
    const d = getDict();
    const isIntra = runtime.supplyType === 'intra_state';
    const splitLine = isIntra
      ? `CGST (${formatBpsPct(r.cgstRateBps)}): ${formatInrPaise(r.cgstInr)} | SGST/UTGST (${formatBpsPct(r.sgstRateBps)}): ${formatInrPaise(r.sgstInr)}`
      : `IGST (${formatBpsPct(r.igstRateBps)}): ${formatInrPaise(r.igstInr)}`;
    return [
      d.title,
      `${d.lblSupply}: ${isIntra ? d.supplyIntra : d.supplyInter} | ${d.lblMode}: ${runtime.mode === 'exclusive' ? d.modeExclusive : d.modeInclusive} | GST ${runtime.gstRatePct}%`,
      `${d.kpiTaxable}: ${formatInrPaise(r.taxableValueInr)} | ${splitLine} | ${d.kpiTotalGst}: ${formatInrPaise(r.totalGstInr)} | ${d.kpiGross}: ${formatInrPaise(r.grossTotalInr)}`,
      amountInWordsIN(r.grossTotalInr)
    ].join('\n');
  }

  function exportCsv() {
    if (!lastResult || !lastResult.ok) return;
    const r = lastResult;
    const d = getDict();
    const isIntra = runtime.supplyType === 'intra_state';
    const colItem = currentLang === 'zh-TW' ? '項目' : (currentLang === 'hi' ? 'मद' : 'Metric');
    const colVal = currentLang === 'zh-TW' ? '數值' : (currentLang === 'hi' ? 'मान' : 'Value');
    const rows = [
      [colItem, colVal],
      ['Rule Set', calc.LAW_META.ruleSetId],
      [d.lblSupply, isIntra ? d.supplyIntra : d.supplyInter],
      [d.lblMode, runtime.mode === 'exclusive' ? d.modeExclusive : d.modeInclusive],
      [d.lblRate, `${runtime.gstRatePct}%`],
      [d.rowTaxable, formatInrPaise(r.taxableValueInr)],
      [`${d.rowCgst} (${formatBpsPct(r.cgstRateBps)})`, isIntra ? formatInrPaise(r.cgstInr) : '₹0.00'],
      [`${d.rowSgst} (${formatBpsPct(r.sgstRateBps)})`, isIntra ? formatInrPaise(r.sgstInr) : '₹0.00'],
      [`${d.rowIgst} (${formatBpsPct(r.igstRateBps)})`, isIntra ? '₹0.00' : formatInrPaise(r.igstInr)],
      [d.rowTotalGst, formatInrPaise(r.totalGstInr)],
      [d.rowSec170, formatInrPaise(r.sec170RoundedTaxInr)],
      [d.rowGstShare, `${(Number(r.gstShareOfGrossBps) / 100).toFixed(2)}%`],
      [d.rowGross, formatInrPaise(r.grossTotalInr)],
      [d.rowWords, amountInWordsIN(r.grossTotalInr)]
    ];
    shell.exportCsvFile('in-gst-invoice-2026.csv', rows);
    showToast(d.csvDone);
  }

  function boot() {
    const relEl = document.getElementById('activeVersion');
    if (relEl && typeof RELEASE === 'string') relEl.textContent = RELEASE;

    const savedLang = storage.safeGet(STORAGE_KEYS.lang);
    const initialLang = (savedLang.ok && (savedLang.value === 'en' || savedLang.value === 'hi' || savedLang.value === 'zh-TW'))
      ? savedLang.value
      : 'en';

    const booted = storage.bootFromStorage();
    if (booted.restored && booted.runtime) runtime = booted.runtime;

    FIELD_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', e => onFieldInput(id, e.target.value));
        el.addEventListener('change', e => onFieldInput(id, e.target.value));
      }
    });

    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        if (!PRESETS[key]) return;
        armUndo(runtime, drafts);
        runtime = { ...createDefaultState(), ...PRESETS[key] };
        drafts = {};
        if (storage.getState().storageOptIn) storage.writeStateV2(runtime, false);
        render();
      });
    });

    document.getElementById('resetBtn')?.addEventListener('click', () => {
      armUndo(runtime, drafts);
      runtime = createDefaultState();
      drafts = {};
      if (storage.getState().storageOptIn) storage.writeStateV2(runtime, false);
      render();
    });

    document.getElementById('langSelect')?.addEventListener('change', e => setLang(e.target.value, true));

    document.getElementById('saveToggle')?.addEventListener('change', e => {
      if (e.target.checked) {
        if (storage.getState().storageCorruptError) { e.target.checked = false; render(); return; }
        storage.setPendingClearConfirm(false);
        storage.writeStateV2(runtime, true);
      } else {
        e.target.checked = true;
        storage.setPendingClearConfirm(true);
      }
      render();
    });

    document.getElementById('clearSavedBtn')?.addEventListener('click', () => {
      storage.setPendingClearConfirm(true);
      render();
    });
    document.getElementById('confirmClearBtn')?.addEventListener('click', () => {
      storage.clearAllAppStorage();
      render();
    });
    document.getElementById('cancelClearBtn')?.addEventListener('click', () => {
      storage.setPendingClearConfirm(false);
      render();
    });

    const mBox = document.getElementById('manualCopyBox');
    const mArea = document.getElementById('manualCopyArea');
    document.getElementById('closeManualCopyBtn')?.addEventListener('click', () => {
      if (mBox) mBox.hidden = true;
      if (mArea) mArea.value = '';
    });

    document.getElementById('copyBtn')?.addEventListener('click', async () => {
      const text = buildSummaryText();
      if (!text) return;
      const ok = await shell.copyTextWithFallback(text, mBox, mArea);
      showToast(ok ? getDict().copied : getDict().copyFailed);
    });

    document.getElementById('csvBtn')?.addEventListener('click', exportCsv);

    document.getElementById('shareBtn')?.addEventListener('click', async () => {
      const url = shell.getCleanShareUrl('in-gst-invoice', location);
      const ok = await shell.copyTextWithFallback(url, mBox, mArea);
      showToast(ok ? getDict().shared : getDict().copyFailed);
    });

    document.getElementById('printBtn')?.addEventListener('click', () => window.print());

    const dialog = document.getElementById('aboutDialog');
    document.getElementById('aboutBtn')?.addEventListener('click', () => dialog?.showModal?.());
    document.getElementById('closeAboutBtn')?.addEventListener('click', () => dialog?.close?.());

    window.addEventListener('storage', e => {
      if (storage.handleCrossTabStorageEvent(e)) render();
    });

    globalThis.webAppCanReload = () => {
      const st = storage.getState();
      return !st.dirtyUnsaved && !st.conflictPending && Object.keys(drafts).length === 0;
    };
    setLang(initialLang, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
