const HOST = 'com.my_system.printer_switcher';

const urlInput = document.getElementById('urlInput');
const printerSelect = document.getElementById('printerSelect');
const defaultPrinterSelect = document.getElementById('defaultPrinterSelect');
const addBtn = document.getElementById('addBtn');
const rulesList = document.getElementById('rulesList');
const statusMsg = document.getElementById('statusMsg');
const addBtnLabel = addBtn.textContent;
let editingRuleIndex = null;

document.addEventListener('DOMContentLoaded', () => {
  fetchWindowsPrinters();
  loadRules();
});

function setStatus(text, kind) {
  statusMsg.textContent = text;
  statusMsg.className = 'status' + (kind ? ` status--${kind}` : '');
}

function errorHint(message) {
  if (/not found/i.test(message)) {
    return 'The native host is not installed. Run the PrinterSwitcher installer (or host\\install_host.bat as administrator), then reload this page.';
  }
  if (/forbidden/i.test(message)) {
    return `This extension ID is not allowed by the host. Add "chrome-extension://${chrome.runtime.id}/" to allowed_origins in host_manifest.json.`;
  }
  return message;
}

function addOption(select, value, label) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  select.appendChild(option);
}

function sendNative(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendNativeMessage(HOST, message, (response) => {
      const error = chrome.runtime.lastError ? chrome.runtime.lastError.message : null;
      resolve({ response, error });
    });
  });
}

async function fetchWindowsPrinters() {
  const { response, error } = await sendNative({ action: 'list' });

  if (error || !response || !Array.isArray(response.printers)) {
    const detail = error || (response && response.message) || 'Empty response';
    setStatus(errorHint(detail), 'error');
    printerSelect.replaceChildren();
    addOption(printerSelect, '', 'No printers found');
    defaultPrinterSelect.replaceChildren();
    addOption(defaultPrinterSelect, '', 'No printers found');
    return;
  }

  setStatus(`${response.printers.length} printer(s) found on this computer.`, 'ok');

  printerSelect.replaceChildren();
  addOption(printerSelect, '', 'Select a printer...');
  response.printers.forEach((name) => addOption(printerSelect, name, name));

  await fillDefaultPrinterSelect(response.printers);
}

async function fillDefaultPrinterSelect(printers) {
  const { defaultPrinter = '' } = await chrome.storage.local.get('defaultPrinter');

  defaultPrinterSelect.replaceChildren();
  addOption(defaultPrinterSelect, '', 'None (leave unchanged)');
  printers.forEach((name) => addOption(defaultPrinterSelect, name, name));

  // A saved printer that no longer exists on this computer stays visible instead of silently vanishing.
  if (defaultPrinter && !printers.includes(defaultPrinter)) {
    addOption(defaultPrinterSelect, defaultPrinter, `${defaultPrinter} (not found)`);
  }

  defaultPrinterSelect.value = defaultPrinter;
  defaultPrinterSelect.disabled = false;
}

defaultPrinterSelect.addEventListener('change', async () => {
  await chrome.storage.local.set({ defaultPrinter: defaultPrinterSelect.value });
});

addBtn.addEventListener('click', async () => {
  const urlContains = urlInput.value.trim();
  const printer = printerSelect.value;

  if (!urlContains || !printer) {
    alert('Please enter a URL snippet and select a printer.');
    return;
  }

  const { printerRules = [] } = await chrome.storage.local.get('printerRules');
  if (editingRuleIndex !== null) {
    if (!printerRules[editingRuleIndex]) {
      editingRuleIndex = null;
      addBtn.textContent = addBtnLabel;
      return;
    }
    printerRules[editingRuleIndex] = { urlContains, printer };
  } else {
    printerRules.push({ urlContains, printer });
  }
  await chrome.storage.local.set({ printerRules });

  editingRuleIndex = null;
  addBtn.textContent = addBtnLabel;
  urlInput.value = '';
  printerSelect.value = '';
  loadRules();
});

async function editRule(index) {
  const { printerRules = [] } = await chrome.storage.local.get('printerRules');
  const rule = printerRules[index];
  if (!rule) return;

  urlInput.value = rule.urlContains;
  if (![...printerSelect.options].some((option) => option.value === rule.printer)) {
    addOption(printerSelect, rule.printer, rule.printer);
  }
  printerSelect.value = rule.printer;
  editingRuleIndex = index;
  addBtn.textContent = 'Save changes';
  urlInput.focus();
}

async function deleteRule(index) {
  if (!confirm('Are you sure you want to delete this rule?')) return;

  // Read again so the index always refers to what is currently stored.
  const { printerRules = [] } = await chrome.storage.local.get('printerRules');
  printerRules.splice(index, 1);
  await chrome.storage.local.set({ printerRules });
  loadRules();
}

async function loadRules() {
  const { printerRules = [] } = await chrome.storage.local.get('printerRules');
  rulesList.replaceChildren();

  printerRules.forEach((rule, index) => {
    const tr = document.createElement('tr');

    const urlCell = document.createElement('td');
    urlCell.textContent = rule.urlContains;

    const printerCell = document.createElement('td');
    printerCell.textContent = rule.printer; 

    const actionCell = document.createElement('td');
    const editBtn = document.createElement('button');
    editBtn.className = 'btn-edit';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => editRule(index));
    actionCell.appendChild(editBtn);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteRule(index));
    actionCell.appendChild(deleteBtn);

    tr.append(urlCell, printerCell, actionCell);
    rulesList.appendChild(tr);
  });
}
