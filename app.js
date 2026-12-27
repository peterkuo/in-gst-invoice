'use strict';

const el = id => document.getElementById(id);
const storageKey = 'in-gst-invoice.language';
const stateKey = 'in-gst-invoice.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function formatInr(amount) {
  return '₹' + inrFormatter.format(Number(amount) || 0);
}

function formatRate(rate) {
  return Number.isInteger(rate) ? String(rate) : String(rate);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'in-gst-invoice', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const code = currentLang();
    const t = messages[code];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function renderLegend(res, t) {
  const legend = el('barLegend');
  if (!legend) return;
  const items = [
    { cls: 'dot-base', text: t.barBase.replace('{p}', res.basePct.toFixed(1)) }
  ];
  if (res.config.supplyType === 'intra') {
    const halfPct = (res.gstPct / 2).toFixed(1);
    items.push({ cls: 'dot-cgst', text: t.barCgst.replace('{p}', halfPct) });
    items.push({ cls: 'dot-sgst', text: t.barSgst.replace('{p}', halfPct) });
  } else {
    items.push({ cls: 'dot-igst', text: t.barIgst.replace('{p}', res.gstPct.toFixed(1)) });
  }
  legend.replaceChildren(...items.map(item => {
    const span = document.createElement('span');
    span.className = 'bar-leg-item';
    const dot = document.createElement('i');
    dot.className = 'bar-dot ' + item.cls;
    const txt = document.createElement('span');
    txt.textContent = item.text;
    span.append(dot, txt);
    return span;
  }));
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = calculateGst(state);
  state = res.config;

  const isExcl = state.taxMode === 'exclusive';
  const isIntra = state.supplyType === 'intra';
  const halfRate = formatRate(state.slab / 2);
  const fullRate = formatRate(state.slab);

  // Hero card
  el('heroLabel').textContent = isExcl ? t.heroLabelExclusive : t.heroLabelInclusive;
  const pill = el('statusPill');
  pill.dataset.supply = state.supplyType;
  pill.textContent = isIntra
    ? t.pillIntra.replaceAll('{h}', halfRate)
    : t.pillInter.replace('{r}', fullRate);

  el('heroAmount').textContent = formatInr(isExcl ? res.total : res.taxable);
  el('heroSub').textContent = isExcl
    ? t.heroSubExclusive.replace('{base}', formatInr(res.taxable)).replace('{gst}', formatInr(res.totalGst))
    : t.heroSubInclusive.replace('{total}', formatInr(res.total)).replace('{gst}', formatInr(res.totalGst));

  // Proportion bar
  el('segBase').style.width = res.basePct.toFixed(2) + '%';
  if (isIntra) {
    const half = (res.gstPct / 2).toFixed(2) + '%';
    el('segCgst').style.width = half;
    el('segSgst').style.width = half;
    el('segIgst').style.width = '0%';
  } else {
    el('segCgst').style.width = '0%';
    el('segSgst').style.width = '0%';
    el('segIgst').style.width = res.gstPct.toFixed(2) + '%';
  }
  renderLegend(res, t);

  // Segmented active states
  for (const btn of document.querySelectorAll('[data-supply]')) {
    if (!btn.classList.contains('mode-btn')) continue;
    btn.setAttribute('aria-pressed', String(btn.dataset.supply === state.supplyType));
  }
  for (const btn of document.querySelectorAll('[data-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.taxMode));
  }
  for (const btn of document.querySelectorAll('[data-slab]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.slab) === state.slab));
  }
  for (const sub of document.querySelectorAll('[data-slab-sub]')) {
    const r = Number(sub.dataset.slabSub);
    sub.textContent = isIntra
      ? t.slabSubIntra.replaceAll('{h}', formatRate(r / 2))
      : t.slabSubInter.replace('{r}', formatRate(r));
  }
  for (const btn of document.querySelectorAll('[data-round-mode]')) {
    const wantRupee = btn.dataset.roundMode === 'rupee';
    btn.setAttribute('aria-pressed', String(wantRupee === state.roundRupee));
  }

  // Amount label & input sync
  el('amountLabel').textContent = isExcl ? t.amountLabelExclusive : t.amountLabelInclusive;
  const input = el('amountInput');
  if (document.activeElement !== input) {
    input.value = state.amount === 0 ? '' : String(state.amount);
  }

  // Breakdown cells
  el('bdBase').textContent = formatInr(res.taxable);
  el('bdCgstLabel').textContent = t.bdCgst.replaceAll('{h}', halfRate);
  el('bdSgstLabel').textContent = t.bdSgst.replaceAll('{h}', halfRate);
  el('bdIgstLabel').textContent = t.bdIgst.replace('{r}', fullRate);
  el('bdTotalGstLabel').textContent = t.bdTotalGst.replace('{r}', fullRate);

  el('bdCgst').textContent = isIntra ? formatInr(res.cgst) : t.notApplicable;
  el('bdSgst').textContent = isIntra ? formatInr(res.sgst) : t.notApplicable;
  el('bdIgst').textContent = isIntra ? t.notApplicable : formatInr(res.igst);

  el('cellCgst').classList.toggle('is-dimmed', !isIntra);
  el('cellSgst').classList.toggle('is-dimmed', !isIntra);
  el('cellIgst').classList.toggle('is-dimmed', isIntra);

  el('bdTotalGst').textContent = formatInr(res.totalGst);
  el('bdTotal').textContent = formatInr(res.total);
  el('amountWords').textContent = amountInWordsIN(res.total);
}

// Event wiring
for (const btn of document.querySelectorAll('.mode-btn[data-supply]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, supplyType: btn.dataset.supply });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('.mode-btn[data-mode]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, taxMode: btn.dataset.mode });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('.slab-btn[data-slab]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, slab: Number(btn.dataset.slab) });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-preset]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, amount: Number(btn.dataset.preset) });
    el('amountInput').value = String(state.amount);
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-round-mode]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, roundRupee: btn.dataset.roundMode === 'rupee' });
    saveState();
    render();
  };
}

const amountInput = el('amountInput');
amountInput.oninput = () => {
  const raw = amountInput.value.trim();
  const num = raw === '' ? 0 : Number(raw);
  if (Number.isFinite(num) && num >= 0) {
    state = normalizeConfig({ ...state, amount: num });
    saveState();
    render();
  }
};
amountInput.onblur = () => {
  amountInput.value = state.amount === 0 ? '0' : String(state.amount);
};

el('clearInputBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig({ ...state, amount: 0 });
  amountInput.value = '';
  saveState();
  render();
  amountInput.focus();
};

el('copySummary').onclick = async () => {
  const code = currentLang();
  const t = messages[code];
  const res = calculateGst(state);
  const isIntra = state.supplyType === 'intra';
  const half = formatRate(state.slab / 2);
  const full = formatRate(state.slab);
  const lines = [
    t.summaryHeader
      .replace('{supply}', isIntra ? t.supplyIntra : t.supplyInter)
      .replace('{mode}', state.taxMode === 'exclusive' ? t.modeExclusive : t.modeInclusive)
      .replace('{slab}', full),
    t.summaryBase.replace('{base}', formatInr(res.taxable)),
    isIntra
      ? t.summaryIntra.replaceAll('{h}', half).replace('{cgst}', formatInr(res.cgst)).replace('{sgst}', formatInr(res.sgst))
      : t.summaryInter.replace('{r}', full).replace('{igst}', formatInr(res.igst)),
    t.summaryTotal
      .replace('{gst}', formatInr(res.totalGst))
      .replace('{total}', formatInr(res.total))
      .replace('{words}', amountInWordsIN(res.total))
  ];
  const text = lines.join('\n');
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
      return;
    }
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.copied : t.copyFallback);
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  el('amountInput').value = String(state.amount);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  el('amountInput').value = String(state.amount);
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
