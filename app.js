const DEFAULT_PROFILE = {
  totalCapital: null, niftyBudget: null, stockOptionsBudget: 0, mtfBudget: 0,
  deliveryBudget: null, dailyLossLimit: null, perTradeLossLimit: null, maxDeployment: null
};
const STORAGE_KEY = "myPersonalTradingAI_v3";
const today = todayIST();
const state = loadState();

function todayIST() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return p.year + "-" + p.month + "-" + p.day;
}
function loadState() {
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    let saved;
    if (current) {
      saved = JSON.parse(current) || {};
    } else {
      // Migrate previously saved local settings from the earlier dashboard version.
      const legacy = JSON.parse(localStorage.getItem("myPersonalTradingAI_v2") || "{}") || {};
      saved = {
        profile: legacy.profile || {},
        quotes: Array.isArray(legacy.quotes) ? legacy.quotes : [],
        dailyPnl: 0
      };
    }
    const sameDay = saved.dailyDate === today;
    return {
      dailyDate: today,
      dailyPnl: sameDay ? Number(saved.dailyPnl || 0) : 0,
      quotes: Array.isArray(saved.quotes) ? saved.quotes : [],
      quotesImportedAt: saved.quotesImportedAt || "",
      watchlist: Array.isArray(saved.watchlist) ? saved.watchlist : [],
      journal: Array.isArray(saved.journal) ? saved.journal : [],
      profile: { ...DEFAULT_PROFILE, ...(saved.profile || {}) }
    };
  } catch (_) {
    return {
      dailyDate: today, dailyPnl: 0, quotes: [], quotesImportedAt: "",
      watchlist: [], journal: [], profile: { ...DEFAULT_PROFILE }
    };
  }
}
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (_) {
    const msg = document.getElementById("settingsStatus") || document.getElementById("riskState");
    if (msg) msg.textContent = "Could not save: browser storage may be full or unavailable.";
    return false;
  }
}
function byId(id) { return document.getElementById(id); }
function money(value) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) return "Not set";
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2
  }).format(Number(value));
}
function numberOrNull(value) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"]/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
  }[char]));
}
function init() {
  byId("dateStamp").textContent = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium", timeZone: "Asia/Kolkata"
  }).format(new Date());
  byId("pnlInput").value = String(state.dailyPnl);
  byId("tradeDate").value = today;
  fillSettingsForm();
  updateProfileDisplay();
  updateAllocationNotice();
  updatePnl();
  renderQuotes();
  renderWatchlist();
  renderJournal();

  document.querySelectorAll(".tab").forEach(button => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });
  byId("savePnl").addEventListener("click", savePnl);
  byId("csvFile").addEventListener("change", importCsv);
  byId("clearQuotes").addEventListener("click", clearQuotes);
  byId("calculateRisk").addEventListener("click", calculateRisk);
  byId("saveSettings").addEventListener("click", saveSettings);
  byId("addWatch").addEventListener("click", addWatch);
  byId("clearWatchlist").addEventListener("click", clearWatchlist);
  byId("addTrade").addEventListener("click", addTrade);
  byId("clearJournal").addEventListener("click", clearJournal);
  byId("exportData").addEventListener("click", exportData);
  byId("clearLocalData").addEventListener("click", clearLocalData);

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}
function switchTab(name) {
  document.querySelectorAll(".tab").forEach(button => {
    button.classList.toggle("active", button.dataset.tab === name);
  });
  document.querySelectorAll(".panel").forEach(panel => {
    panel.classList.toggle("active", panel.id === "tab-" + name);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function updateProfileDisplay() {
  const p = state.profile;
  byId("totalCapital").textContent = money(p.totalCapital);
  byId("optionsBudget").textContent = money(p.niftyBudget);
  byId("dailyLossLimit").textContent = money(p.dailyLossLimit);
  byId("perTradeLossLimit").textContent = money(p.perTradeLossLimit);
  byId("dailyLossLimitCard").textContent = money(p.dailyLossLimit);
  byId("maxDeployment").textContent = money(p.maxDeployment);
}
function fillSettingsForm() {
  const map = {
    settingTotalCapital: "totalCapital", settingNiftyBudget: "niftyBudget",
    settingStockBudget: "stockOptionsBudget", settingMtfBudget: "mtfBudget",
    settingDeliveryBudget: "deliveryBudget", settingPerTradeLoss: "perTradeLossLimit",
    settingDailyLoss: "dailyLossLimit", settingMaxDeployment: "maxDeployment"
  };
  Object.entries(map).forEach(([id, key]) => {
    byId(id).value = state.profile[key] ?? "";
  });
  byId("settingsStatus").textContent = state.profile.totalCapital === null
    ? "Enter your settings and save them on this device."
    : "Settings loaded from this browser.";
}
function updateAllocationNotice() {
  const p = state.profile;
  const notice = byId("allocationNotice");
  if (p.totalCapital === null || p.niftyBudget === null || p.dailyLossLimit === null) {
    notice.innerHTML = "<strong>Trading profile incomplete</strong><p>Open Settings and enter your capital, options allocation and loss limits. The calculator remains disabled until the essential limits are set.</p>";
    return;
  }
  const combined = Number(p.niftyBudget || 0) + Number(p.stockOptionsBudget || 0) +
    Number(p.mtfBudget || 0) + Number(p.deliveryBudget || 0);
  const overlap = p.totalCapital !== null && combined > Number(p.totalCapital);
  notice.innerHTML = overlap
    ? "<strong>Check capital allocation</strong><p>Your category allocations add up to more than total capital. Confirm whether options and delivery funds overlap. The app will use the limits separately and will not assume extra money exists.</p>"
    : "<strong>Trading profile configured</strong><p>Settings are saved locally on this device. Do not share this browser profile with others.</p>";
}
function savePnl() {
  const value = Number(byId("pnlInput").value);
  if (!Number.isFinite(value)) {
    byId("riskState").textContent = "Enter a valid P&L amount.";
    byId("riskState").classList.add("danger");
    return;
  }
  state.dailyDate = todayIST();
  state.dailyPnl = value;
  saveState();
  updatePnl();
}
function updatePnl() {
  const pnl = Number(state.dailyPnl || 0);
  const limit = Number(state.profile.dailyLossLimit || 0);
  const hit = limit > 0 && pnl <= -limit;
  byId("dailyPnl").textContent = money(pnl);
  byId("dailyPnl").classList.toggle("negative", pnl < 0);
  const node = byId("riskState");
  node.textContent = hit
    ? "DAILY LOSS LIMIT REACHED — do not take new trades for this session."
    : limit > 0
      ? "Loss limit not reached. Include both realised and open losses in this figure."
      : "Set your daily loss limit in Settings before using this tracker.";
  node.classList.toggle("danger", hit || (limit <= 0));
  byId("marketBadge").textContent = hit ? "Daily limit reached" : "Research mode";
  byId("marketBadge").className = hit ? "pill warning" : "pill neutral";
}
function saveSettings() {
  const map = {
    totalCapital: "settingTotalCapital", niftyBudget: "settingNiftyBudget",
    stockOptionsBudget: "settingStockBudget", mtfBudget: "settingMtfBudget",
    deliveryBudget: "settingDeliveryBudget", perTradeLossLimit: "settingPerTradeLoss",
    dailyLossLimit: "settingDailyLoss", maxDeployment: "settingMaxDeployment"
  };
  const next = {};
  for (const [key, id] of Object.entries(map)) {
    const raw = byId(id).value;
    const value = numberOrNull(raw);
    if (raw !== "" && value === null) {
      byId("settingsStatus").textContent = "Please enter valid non-negative amounts.";
      return;
    }
    next[key] = value;
  }
  state.profile = { ...DEFAULT_PROFILE, ...next };
  const ok = saveState();
  updateProfileDisplay();
  updateAllocationNotice();
  updatePnl();
  byId("settingsStatus").textContent = ok
    ? "Saved privately in this browser on this device."
    : "Could not save settings. Check browser storage.";
}
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(field); field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some(value => value.trim() !== "")) rows.push(row);
      row = []; field = "";
    } else field += char;
  }
  row.push(field);
  if (row.some(value => value.trim() !== "")) rows.push(row);
  return rows;
}
async function importCsv(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const rows = parseCsv(await file.text());
    if (rows.length < 2) throw new Error("CSV is empty or has no data rows.");
    const headers = rows[0].map(value => value.trim().toLowerCase().replace(/[^a-z%]/g, ""));
    const column = (...names) => headers.findIndex(value => names.includes(value));
    const ti = column("ticker", "symbol");
    const pi = column("price");
    const cpi = column("change%", "changepercent", "changepct");
    const vi = column("volume");
    const qi = column("quotetime", "tradetime", "timestamp");
    if (ti < 0 || pi < 0) throw new Error("CSV must contain Ticker (or Symbol) and Price columns.");
    const imported = rows.slice(1).map(row => ({
      symbol: (row[ti] || "").trim(),
      price: pi < row.length ? row[pi] : "",
      changePct: cpi >= 0 && cpi < row.length ? row[cpi] : "",
      volume: vi >= 0 && vi < row.length ? row[vi] : "",
      time: qi >= 0 && qi < row.length ? row[qi] : ""
    })).filter(item => item.symbol);
    if (!imported.length) throw new Error("No valid ticker rows were found.");
    state.quotes = imported;
    state.quotesImportedAt = new Date().toISOString();
    saveState();
    renderQuotes();
    byId("importStatus").textContent =
      "Imported " + imported.length + " quote(s). These may be delayed; verify independently.";
  } catch (error) {
    byId("importStatus").textContent = error.message || "Could not read this CSV file.";
    byId("importStatus").classList.add("danger");
  }
}
function renderQuotes() {
  const body = byId("quotesBody");
  if (!state.quotes.length) {
    body.innerHTML = '<tr><td colspan="5" class="empty">No data imported. Do not assume prices are live.</td></tr>';
    byId("quoteImportedAt").textContent = "No import timestamp.";
    return;
  }
  body.innerHTML = state.quotes.map(item =>
    "<tr><td>" + escapeHtml(item.symbol) + "</td><td>" + escapeHtml(item.price) +
    "</td><td>" + escapeHtml(item.changePct) + "</td><td>" + escapeHtml(item.volume) +
    "</td><td>" + escapeHtml(item.time || "Not supplied") + "</td></tr>"
  ).join("");
  byId("quoteImportedAt").textContent = state.quotesImportedAt
    ? "CSV imported on this device: " + new Date(state.quotesImportedAt).toLocaleString("en-IN")
    : "Import date unknown for this snapshot. Re-import before relying on these values.";
}
function clearQuotes() {
  if (!confirm("Clear imported quote data from this browser?")) return;
  state.quotes = [];
  state.quotesImportedAt = "";
  saveState();
  renderQuotes();
  byId("importStatus").textContent = "Imported quotes cleared.";
  byId("csvFile").value = "";
}
function calculateRisk() {
  const underlying = byId("underlying").value.trim().toUpperCase();
  const strike = Number(byId("strike").value);
  const expiry = byId("expiry").value;
  const entry = Number(byId("entryPremium").value);
  const stop = Number(byId("stopPremium").value);
  const target = Number(byId("targetPremium").value);
  const lotSize = Number(byId("lotSize").value);
  const plannedLots = Number(byId("plannedLots").value);
  const result = byId("riskResult");
  const p = state.profile;
  const nifty = /^NIFTY(?:\s*50)?$/.test(underlying);

  if (!underlying || !(strike > 0) || !expiry || expiry < todayIST() ||
      !(entry > 0) || !(stop >= 0 && stop < entry) || !(target > entry) ||
      !(lotSize > 0) || !(plannedLots > 0)) {
    result.innerHTML = '<p class="status-line danger">Complete all fields. Strike must be positive, expiry cannot be in the past, stop must be below entry and target must be above entry.</p>';
    return;
  }
  if (!(Number(p.perTradeLossLimit) > 0 && Number(p.dailyLossLimit) > 0)) {
    result.innerHTML = '<p class="status-line danger">Save a positive per-trade loss limit and daily loss limit in Settings first.</p>';
    return;
  }
  if (Number(state.dailyPnl) <= -Number(p.dailyLossLimit)) {
    result.innerHTML = '<p class="status-line danger">Daily loss limit has already been reached. No new trade should be considered today.</p>';
    return;
  }
  const budget = nifty ? Number(p.niftyBudget || 0) : Number(p.stockOptionsBudget || 0);
  if (budget <= 0) {
    result.innerHTML = '<p class="status-line danger">' +
      (nifty ? "NIFTY options allocation is zero." : "Stock-options allocation is currently ₹0. This contract is WATCH ONLY.") +
      ' Add an approved allocation in Settings before calculating an eligible position.</p>';
    return;
  }
  const caps = [budget];
  if (p.totalCapital !== null) caps.push(Number(p.totalCapital));
  if (p.maxDeployment !== null) caps.push(Number(p.maxDeployment));
  const deployable = Math.max(0, Math.min(...caps));
  const dailyRemaining = Math.max(0, Number(p.dailyLossLimit) + Number(state.dailyPnl));
  const riskAllowed = Math.min(Number(p.perTradeLossLimit), dailyRemaining);
  const riskPerLot = (entry - stop) * lotSize;
  const capitalPerLot = entry * lotSize;
  const lotsByRisk = riskPerLot > 0 ? Math.floor(riskAllowed / riskPerLot) : 0;
  const lotsByCapital = capitalPerLot > 0 ? Math.floor(deployable / capitalPerLot) : 0;
  const maxLots = Math.max(0, Math.min(lotsByRisk, lotsByCapital));
  const plannedRisk = riskPerLot * plannedLots;
  const capitalRequired = capitalPerLot * plannedLots;
  const reward = (target - entry) * lotSize * plannedLots;
  const riskReward = plannedRisk > 0 ? reward / plannedRisk : 0;
  const valid = plannedLots <= maxLots;
  result.innerHTML =
    '<div class="result-grid">' +
    '<div class="result-box"><span>Estimated planned stop risk</span><strong>' + money(plannedRisk) + '</strong></div>' +
    '<div class="result-box"><span>Premium capital required</span><strong>' + money(capitalRequired) + '</strong></div>' +
    '<div class="result-box"><span>Maximum lots by current limits</span><strong>' + maxLots + '</strong></div>' +
    '<div class="result-box"><span>Reward / risk estimate</span><strong>' + riskReward.toFixed(2) + ' : 1</strong></div>' +
    '</div><p class="status-line ' + (valid ? "" : "danger") + '">' +
    (valid
      ? "Size passes the configured cash and stop-risk checks before charges. This is arithmetic only, not a trade recommendation."
      : "Planned lots exceed the available allocation or risk allowance. Reduce the quantity or do not take the trade.") +
    '</p><p class="tiny">Deployable cap: ' + money(deployable) + ' · Remaining daily loss allowance: ' + money(dailyRemaining) +
    ' · Instrument: ' + (nifty ? "NIFTY" : "stock option") + ' · Option: ' + escapeHtml(byId("optionType").value) + '</p>';
}
function addWatch() {
  const symbol = byId("watchSymbol").value.trim().toUpperCase();
  const source = byId("watchSource").value.trim();
  if (!symbol) { byId("watchSymbol").focus(); return; }
  if (source) {
    try { const url = new URL(source); if (!["http:", "https:"].includes(url.protocol)) throw new Error(); }
    catch (_) { byId("watchSource").setCustomValidity("Enter a valid http or https URL."); byId("watchSource").reportValidity(); return; }
  }
  byId("watchSource").setCustomValidity("");
  state.watchlist.unshift({
    id: Date.now() + Math.random(),
    symbol, category: byId("watchCategory").value, bias: byId("watchBias").value,
    trigger: byId("watchTrigger").value.trim(), stop: byId("watchStop").value.trim(),
    target: byId("watchTarget").value.trim(), reason: byId("watchReason").value.trim(),
    source, createdAt: new Date().toISOString()
  });
  saveState();
  renderWatchlist();
  ["watchSymbol","watchTrigger","watchStop","watchTarget","watchReason","watchSource"].forEach(id => byId(id).value = "");
  byId("watchCategory").value = "NIFTY options";
  byId("watchBias").value = "Neutral";
}
function renderWatchlist() {
  const node = byId("watchlistItems");
  if (!state.watchlist.length) { node.innerHTML = '<p class="empty">No watchlist items yet.</p>'; return; }
  node.innerHTML = state.watchlist.map(item => {
    const source = item.source
      ? '<a href="' + escapeHtml(item.source) + '" target="_blank" rel="noopener">Open source ↗</a>'
      : "";
    return '<article class="saved-item"><div class="saved-head"><strong>' + escapeHtml(item.symbol) +
      '</strong><span class="pill neutral">' + escapeHtml(item.bias) + '</span></div><p class="muted small">' +
      escapeHtml(item.category) + ' · ' + new Date(item.createdAt).toLocaleString("en-IN") + '</p>' +
      '<div class="saved-grid"><span>Trigger: ' + escapeHtml(item.trigger || "Not set") +
      '</span><span>Stop: ' + escapeHtml(item.stop || "Not set") +
      '</span><span>Target: ' + escapeHtml(item.target || "Not set") + '</span></div>' +
      (item.reason ? '<p>' + escapeHtml(item.reason) + '</p>' : '') +
      '<div class="saved-actions">' + source + '<button class="ghost" data-remove-watch="' + item.id + '">Remove</button></div></article>';
  }).join("");
  node.querySelectorAll("[data-remove-watch]").forEach(button => {
    button.addEventListener("click", () => {
      state.watchlist = state.watchlist.filter(item => String(item.id) !== button.dataset.removeWatch);
      saveState(); renderWatchlist();
    });
  });
}
function clearWatchlist() {
  if (!confirm("Delete all locally saved watchlist items?")) return;
  state.watchlist = []; saveState(); renderWatchlist();
}
function addTrade() {
  const symbol = byId("tradeSymbol").value.trim().toUpperCase();
  const entry = Number(byId("tradeEntry").value);
  const exit = Number(byId("tradeExit").value);
  const quantity = Number(byId("tradeQuantity").value);
  const charges = Number(byId("tradeCharges").value || 0);
  if (!symbol || !byId("tradeDate").value || !(entry > 0) || !(exit >= 0) ||
      !(quantity > 0) || !(charges >= 0)) {
    alert("Enter a symbol, date, positive entry, valid exit, quantity and non-negative charges.");
    return;
  }
  const gross = (exit - entry) * quantity;
  state.journal.unshift({
    id: Date.now() + Math.random(), date: byId("tradeDate").value, symbol,
    category: byId("tradeCategory").value, entry, exit, quantity, charges,
    gross, net: gross - charges, createdAt: new Date().toISOString()
  });
  saveState(); renderJournal();
  ["tradeSymbol","tradeEntry","tradeExit","tradeQuantity"].forEach(id => byId(id).value = "");
  byId("tradeCharges").value = "0";
}
function renderJournal() {
  const node = byId("journalItems");
  const total = state.journal.reduce((sum, trade) => sum + Number(trade.net || 0), 0);
  const wins = state.journal.filter(trade => Number(trade.net) > 0).length;
  byId("journalNet").textContent = money(total);
  byId("journalNet").classList.toggle("negative", total < 0);
  byId("journalWins").textContent = wins + " / " + state.journal.length;
  if (!state.journal.length) { node.innerHTML = '<p class="empty">No completed trades recorded.</p>'; return; }
  node.innerHTML = state.journal.map(trade =>
    '<article class="saved-item"><div class="saved-head"><strong>' + escapeHtml(trade.symbol) +
    '</strong><strong class="' + (trade.net >= 0 ? "positive" : "negative") + '">' + money(trade.net) +
    '</strong></div><p class="muted small">' + escapeHtml(trade.date) + ' · ' + escapeHtml(trade.category) +
    '</p><div class="saved-grid"><span>Entry: ' + money(trade.entry) +
    '</span><span>Exit: ' + money(trade.exit) +
    '</span><span>Units: ' + escapeHtml(trade.quantity) +
    '</span><span>Charges: ' + money(trade.charges) + '</span></div>' +
    '<button class="ghost" data-remove-trade="' + trade.id + '">Delete record</button></article>'
  ).join("");
  node.querySelectorAll("[data-remove-trade]").forEach(button => {
    button.addEventListener("click", () => {
      state.journal = state.journal.filter(trade => String(trade.id) !== button.dataset.removeTrade);
      saveState(); renderJournal();
    });
  });
}
function clearJournal() {
  if (!confirm("Delete all locally saved trade journal records?")) return;
  state.journal = []; saveState(); renderJournal();
}
function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "MyPersonalTradingAI-local-backup-" + todayIST() + ".json";
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  byId("settingsStatus").textContent = "Backup export started. Keep the file private.";
}
function clearLocalData() {
  if (!confirm("Delete all settings, quotes, watchlist items, P&L and journal records stored in this browser? This cannot be undone unless you have an export backup.")) return;
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  location.reload();
}
init();