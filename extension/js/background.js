const HOST = 'com.my_system.printer_switcher';

let queue = Promise.resolve();

function scheduleEvaluate() {
  queue = queue
    .then(evaluateActiveTab)
    .catch((e) => console.error('evaluateActiveTab failed:', e));
}

function sendNative(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendNativeMessage(HOST, message, (response) => {
      const error = chrome.runtime.lastError ? chrome.runtime.lastError.message : null;
      resolve({ response, error });
    });
  });
}

function pickPrinter(url, rules, defaultPrinter) {
  const target = (url || '').toLowerCase();
  for (const rule of rules) {
    if (rule.urlContains && rule.printer && target.includes(rule.urlContains.toLowerCase())) {
      return rule.printer;
    }
  }
  return defaultPrinter || null;
}

async function setBadge(tabId, text, color, title) {
  try {
    await chrome.action.setBadgeText({ text, tabId });
    if (text) await chrome.action.setBadgeBackgroundColor({ color, tabId });
    await chrome.action.setTitle({ title, tabId });
  } catch (_) {
  }
}

async function evaluateActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab || tab.id === undefined) return;

  const { printerRules = [], defaultPrinter = '' } =
    await chrome.storage.local.get(['printerRules', 'defaultPrinter']);

  const target = pickPrinter(tab.url, printerRules, defaultPrinter);
  if (!target) {
    await setBadge(tab.id, '', '', 'Configure Printers');
    return;
  }

  const { lastPrinter } = await chrome.storage.session.get('lastPrinter');
  if (lastPrinter === target) {
    await setBadge(tab.id, 'OK', '#28a745', `Printer: ${target}`);
    return;
  }

  const { response, error } = await sendNative({ printer: target });
  if (response && response.status === 'ok') {
    await chrome.storage.session.set({ lastPrinter: target });
    await setBadge(tab.id, 'OK', '#28a745', `Printer: ${target}`);
  } else {
    const reason = error || (response && response.message) || 'No response from host';
    console.warn(`Could not set printer "${target}": ${reason}`);
    await setBadge(tab.id, 'ERR', '#dc3545', `Could not set "${target}": ${reason}`);
  }
}

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});

chrome.tabs.onActivated.addListener(scheduleEvaluate);

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url || changeInfo.status === 'complete') scheduleEvaluate();
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId !== chrome.windows.WINDOW_ID_NONE) scheduleEvaluate();
});

chrome.runtime.onStartup.addListener(scheduleEvaluate);
chrome.runtime.onInstalled.addListener(scheduleEvaluate);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.printerRules || changes.defaultPrinter)) {
    chrome.storage.session.remove('lastPrinter').then(scheduleEvaluate);
  }
});
