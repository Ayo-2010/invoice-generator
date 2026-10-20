(function () {
  'use strict';

  var STORE = 'invoice-generator.draft';

  var businessNameEl = document.getElementById('businessName');
  var businessEmailEl = document.getElementById('businessEmail');
  var businessAddressEl = document.getElementById('businessAddress');
  var clientNameEl = document.getElementById('clientName');
  var clientAddressEl = document.getElementById('clientAddress');
  var invoiceNumberEl = document.getElementById('invoiceNumber');
  var issueDateEl = document.getElementById('issueDate');
  var dueDateEl = document.getElementById('dueDate');
  var currencyEl = document.getElementById('currency');
  var taxRateEl = document.getElementById('taxRate');
  var discountEl = document.getElementById('discount');
  var itemsBody = document.getElementById('items');
  var addItemBtn = document.getElementById('addItem');
  var notesEl = document.getElementById('notes');
  var saveBtn = document.getElementById('saveBtn');
  var clearBtn = document.getElementById('clearBtn');
  var printBtn = document.getElementById('printBtn');
  var statusEl = document.getElementById('status');

  var sheetBusinessName = document.getElementById('sheetBusinessName');
  var sheetBusinessEmail = document.getElementById('sheetBusinessEmail');
  var sheetBusinessAddress = document.getElementById('sheetBusinessAddress');
  var sheetClientName = document.getElementById('sheetClientName');
  var sheetClientAddress = document.getElementById('sheetClientAddress');
  var sheetNumber = document.getElementById('sheetNumber');
  var sheetIssue = document.getElementById('sheetIssue');
  var sheetDue = document.getElementById('sheetDue');
  var sheetItems = document.getElementById('sheetItems');
  var sheetNotes = document.getElementById('sheetNotes');
  var subtotalEl = document.getElementById('subtotal');
  var discountAmountEl = document.getElementById('discountAmount');
  var taxEl = document.getElementById('tax');
  var totalEl = document.getElementById('total');

  var statusTimer = null;

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function isoDate(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function defaultState() {
    var today = new Date();
    var due = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 14);
    return {
      businessName: '',
      businessEmail: '',
      businessAddress: '',
      clientName: '',
      clientAddress: '',
      invoiceNumber: 'INV-0001',
      issueDate: isoDate(today),
      dueDate: isoDate(due),
      currency: '$',
      taxRate: '',
      discount: '',
      notes: '',
      items: [{ description: '', quantity: 1, unitPrice: 0 }]
    };
  }

  var state = defaultState();

  function toNumber(value) {
    var n = parseFloat(value);
    return isFinite(n) ? n : 0;
  }

  function formatMoney(value) {
    var rounded = Math.round((value + Number.EPSILON) * 100) / 100;
    var text = Math.abs(rounded).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (rounded < 0 ? '-' : '') + state.currency + text;
  }

  function formatDate(value) {
    if (!value) return '—';
    var parts = String(value).split('-');
    if (parts.length !== 3) return value;
    var dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    if (isNaN(dt.getTime())) return value;
    return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function setStatus(message) {
    statusEl.textContent = message;
    statusEl.hidden = false;
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(function () {
      statusEl.hidden = true;
    }, 3200);
  }

  function computeTotals() {
    var subtotal = state.items.reduce(function (sum, item) {
      return sum + toNumber(item.quantity) * toNumber(item.unitPrice);
    }, 0);
    var discountAmount = subtotal * (toNumber(state.discount) / 100);
    var taxable = subtotal - discountAmount;
    var tax = taxable * (toNumber(state.taxRate) / 100);
    return {
      subtotal: subtotal,
      discount: discountAmount,
      tax: tax,
      total: taxable + tax
    };
  }

  function renderItemRows() {
    itemsBody.textContent = '';
    state.items.forEach(function (item) {
      var tr = document.createElement('tr');

      var tdDesc = document.createElement('td');
      var desc = document.createElement('input');
      desc.type = 'text';
      desc.value = item.description;
      desc.setAttribute('aria-label', 'Description');
      desc.addEventListener('input', function () {
        item.description = desc.value;
        renderSheet();
      });
      tdDesc.appendChild(desc);

      var tdQty = document.createElement('td');
      tdQty.className = 'num';
      var qty = document.createElement('input');
      qty.type = 'number';
      qty.min = '0';
      qty.step = '1';
      qty.value = item.quantity;
      qty.setAttribute('aria-label', 'Quantity');
      qty.addEventListener('input', function () {
        item.quantity = qty.value;
        renderSheet();
      });
      tdQty.appendChild(qty);

      var tdPrice = document.createElement('td');
      tdPrice.className = 'num';
      var price = document.createElement('input');
      price.type = 'number';
      price.min = '0';
      price.step = '0.01';
      price.value = item.unitPrice;
      price.setAttribute('aria-label', 'Unit price');
      price.addEventListener('input', function () {
        item.unitPrice = price.value;
        renderSheet();
      });
      tdPrice.appendChild(price);

      var tdRemove = document.createElement('td');
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = '✕';
      remove.setAttribute('aria-label', 'Remove line');
      remove.addEventListener('click', function () {
        var index = state.items.indexOf(item);
        if (index !== -1) state.items.splice(index, 1);
        if (!state.items.length) state.items.push({ description: '', quantity: 1, unitPrice: 0 });
        renderItemRows();
        renderSheet();
      });
      tdRemove.appendChild(remove);

      tr.appendChild(tdDesc);
      tr.appendChild(tdQty);
      tr.appendChild(tdPrice);
      tr.appendChild(tdRemove);
      itemsBody.appendChild(tr);
    });
  }

  function renderSheet() {
    sheetBusinessName.textContent = state.businessName || 'Your business';
    sheetBusinessEmail.textContent = state.businessEmail || '';
    sheetBusinessAddress.textContent = state.businessAddress || '';
    sheetClientName.textContent = state.clientName || 'Client name';
    sheetClientAddress.textContent = state.clientAddress || '';
    sheetNumber.textContent = state.invoiceNumber || 'INV-0001';
    sheetIssue.textContent = formatDate(state.issueDate);
    sheetDue.textContent = formatDate(state.dueDate);
    sheetNotes.textContent = state.notes || '';

    sheetItems.textContent = '';
    state.items.forEach(function (item) {
      var tr = document.createElement('tr');

      var tdDesc = document.createElement('td');
      tdDesc.textContent = item.description || 'Item description';

      var tdQty = document.createElement('td');
      tdQty.className = 'num';
      tdQty.textContent = String(toNumber(item.quantity));

      var tdPrice = document.createElement('td');
      tdPrice.className = 'num';
      tdPrice.textContent = formatMoney(toNumber(item.unitPrice));

      var tdAmount = document.createElement('td');
      tdAmount.className = 'num';
      tdAmount.textContent = formatMoney(toNumber(item.quantity) * toNumber(item.unitPrice));

      tr.appendChild(tdDesc);
      tr.appendChild(tdQty);
      tr.appendChild(tdPrice);
      tr.appendChild(tdAmount);
      sheetItems.appendChild(tr);
    });

    var totals = computeTotals();
    subtotalEl.textContent = formatMoney(totals.subtotal);
    discountAmountEl.textContent = formatMoney(totals.discount);
    taxEl.textContent = formatMoney(totals.tax);
    totalEl.textContent = formatMoney(totals.total);
  }

  function applyStateToInputs() {
    businessNameEl.value = state.businessName;
    businessEmailEl.value = state.businessEmail;
    businessAddressEl.value = state.businessAddress;
    clientNameEl.value = state.clientName;
    clientAddressEl.value = state.clientAddress;
    invoiceNumberEl.value = state.invoiceNumber;
    issueDateEl.value = state.issueDate;
    dueDateEl.value = state.dueDate;
    currencyEl.value = state.currency;
    taxRateEl.value = state.taxRate;
    discountEl.value = state.discount;
    notesEl.value = state.notes;
  }

  function bindText(key, el) {
    el.addEventListener('input', function () {
      state[key] = el.value;
      renderSheet();
    });
  }

  bindText('businessName', businessNameEl);
  bindText('businessEmail', businessEmailEl);
  bindText('businessAddress', businessAddressEl);
  bindText('clientName', clientNameEl);
  bindText('clientAddress', clientAddressEl);
  bindText('invoiceNumber', invoiceNumberEl);
  bindText('issueDate', issueDateEl);
  bindText('dueDate', dueDateEl);
  bindText('taxRate', taxRateEl);
  bindText('discount', discountEl);
  bindText('notes', notesEl);

  currencyEl.addEventListener('change', function () {
    state.currency = currencyEl.value;
    renderSheet();
  });

  addItemBtn.addEventListener('click', function () {
    state.items.push({ description: '', quantity: 1, unitPrice: 0 });
    renderItemRows();
    renderSheet();
    var rows = itemsBody.querySelectorAll('tr');
    if (rows.length) {
      var input = rows[rows.length - 1].querySelector('input');
      if (input) input.focus();
    }
  });

  function sanitizeLoaded(data) {
    var fresh = defaultState();
    if (!data || typeof data !== 'object') return fresh;
    Object.keys(fresh).forEach(function (key) {
      if (key === 'items') return;
      if (typeof fresh[key] === 'string' && typeof data[key] === 'string') {
        fresh[key] = data[key];
      }
    });
    if (Array.isArray(data.items) && data.items.length) {
      fresh.items = data.items.slice(0, 100).map(function (item) {
        return {
          description: typeof item.description === 'string' ? item.description : '',
          quantity: isFinite(parseFloat(item.quantity)) ? parseFloat(item.quantity) : 0,
          unitPrice: isFinite(parseFloat(item.unitPrice)) ? parseFloat(item.unitPrice) : 0
        };
      });
    }
    return fresh;
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
      setStatus('Draft saved at ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '.');
    } catch (e) {
      setStatus('Draft could not be saved in this browser.');
    }
  }

  function clearDraft() {
    state = defaultState();
    try {
      localStorage.removeItem(STORE);
    } catch (e) {
      return;
    }
    applyStateToInputs();
    renderItemRows();
    renderSheet();
    setStatus('Draft cleared.');
  }

  function loadDraft() {
    var raw;
    try {
      raw = localStorage.getItem(STORE);
    } catch (e) {
      return false;
    }
    if (!raw) return false;
    try {
      state = sanitizeLoaded(JSON.parse(raw));
      return true;
    } catch (e) {
      return false;
    }
  }

  saveBtn.addEventListener('click', saveDraft);
  clearBtn.addEventListener('click', clearDraft);

  printBtn.addEventListener('click', function () {
    renderSheet();
    window.print();
  });

  document.addEventListener('keydown', function (event) {
    if (!(event.ctrlKey || event.metaKey)) return;
    var key = (event.key || '').toLowerCase();
    if (key === 's') {
      event.preventDefault();
      saveDraft();
    }
  });

  loadDraft();
  applyStateToInputs();
  renderItemRows();
  renderSheet();
})();
