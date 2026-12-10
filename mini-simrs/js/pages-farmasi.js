(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  const Pages = {};
  App.pages = App.pages || {};

  const DRUGS = [
    { code: "1298177200", name: "Paracetamol 500 mg", unit: "Tablet", category: "Analgesik / Antipiretik", hargaPT: 4000, hargaRS: 5000 },
    { code: "1298177201", name: "Paracetamol 650 mg", unit: "Tablet", category: "Analgesik / Antipiretik", hargaPT: 5000, hargaRS: 6500 },
    { code: "1298177202", name: "Paracetamol Sirup 120 mg/5 ml", unit: "Botol", category: "Analgesik / Antipiretik", hargaPT: 9000, hargaRS: 12000 },
    { code: "1298177300", name: "Amoxicillin 500 mg", unit: "Kapsul", category: "Antibiotik", hargaPT: 3500, hargaRS: 4500 },
    { code: "1298177301", name: "Amoxicillin Sirup 250 mg/5 ml", unit: "Botol", category: "Antibiotik", hargaPT: 14000, hargaRS: 18000 },
    { code: "1298177400", name: "Ceftriaxone 1 g", unit: "Vial", category: "Antibiotik", hargaPT: 40000, hargaRS: 50000 },
    { code: "1298177401", name: "Cefotaxime 1 g", unit: "Vial", category: "Antibiotik", hargaPT: 38000, hargaRS: 47500 },
    { code: "1298177500", name: "Omeprazole 40 mg", unit: "Vial", category: "Gastrointestinal", hargaPT: 12000, hargaRS: 15000 },
    { code: "1298177501", name: "Omeprazole 20 mg", unit: "Kapsul", category: "Gastrointestinal", hargaPT: 2500, hargaRS: 3500 },
    { code: "1298177600", name: "Metoclopramide 10 mg", unit: "Ampul", category: "Antiemetik", hargaPT: 4500, hargaRS: 6000 },
    { code: "1298177601", name: "Ondansetron 4 mg", unit: "Ampul", category: "Antiemetik", hargaPT: 18000, hargaRS: 22500 },
    { code: "1298177700", name: "Ketorolac 30 mg", unit: "Ampul", category: "Analgesik", hargaPT: 9500, hargaRS: 12000 },
    { code: "1298177701", name: "Tramadol 50 mg", unit: "Kapsul", category: "Analgesik", hargaPT: 6000, hargaRS: 7500 },
    { code: "1298177800", name: "Furosemide 20 mg", unit: "Ampul", category: "Diuretik", hargaPT: 5000, hargaRS: 6500 },
    { code: "1298177801", name: "Spironolactone 25 mg", unit: "Tablet", category: "Diuretik", hargaPT: 3000, hargaRS: 4000 },
    { code: "1298177900", name: "Norepinefrin 4 mg", unit: "Ampul", category: "Kardiovaskular", hargaPT: 85000, hargaRS: 105000 },
    { code: "1298177901", name: "Midazolam 5 mg", unit: "Ampul", category: "Sedasi", hargaPT: 22000, hargaRS: 27500 },
    { code: "1298178000", name: "Insulin Glargine 100 IU/ml", unit: "Pen", category: "Antidiabetik", hargaPT: 145000, hargaRS: 180000 },
    { code: "1298178001", name: "Metformin 500 mg", unit: "Tablet", category: "Antidiabetik", hargaPT: 1500, hargaRS: 2000 },
    { code: "1298178100", name: "NaCl 0.9% 500 ml", unit: "Botol", category: "Cairan Infus", hargaPT: 18000, hargaRS: 22500 },
    { code: "1298178101", name: "Ringer Lactate 500 ml", unit: "Botol", category: "Cairan Infus", hargaPT: 20000, hargaRS: 25000 },
    { code: "1298178200", name: "Albumin 20% 50 ml", unit: "Vial", category: "Produk Darah", hargaPT: 620000, hargaRS: 775000 },
    { code: "1298178201", name: "Vitamin B Complex", unit: "Tablet", category: "Vitamin", hargaPT: 1200, hargaRS: 1600 },
    { code: "1298178300", name: "Dexamethasone 5 mg", unit: "Ampul", category: "Kortikosteroid", hargaPT: 6500, hargaRS: 8500 }
  ];

  const CLASSES = [
    { key: "kelas1", label: "Kelas 1", margin: 0.25 },
    { key: "kelas2", label: "Kelas 2", margin: 0.25 },
    { key: "kelas3", label: "Kelas 3", margin: 0.25 },
    { key: "vip", label: "VIP", margin: 0.3 },
    { key: "icu", label: "ICU", margin: 0.35 }
  ];

  const PAYERS = [
    { value: "umum", label: "Umum/Pribadi", short: "Umum", adjustment: 0.05 },
    { value: "bpjs", label: "BPJS Kesehatan", short: "BPJS", adjustment: -0.05 },
    { value: "asuransi", label: "Asuransi Swasta", short: "Asuransi", adjustment: 0.15 }
  ];

  function uiState() {
    App.ui.farmasi = App.ui.farmasi || {};
    const ui = App.ui.farmasi;
    if (!ui.selected) ui.selected = {};
    if (!ui.page) ui.page = 1;
    if (!ui.pageSize) ui.pageSize = 10;
    if (typeof ui.search !== "string") ui.search = "";
    return ui;
  }

  function farmasiState() {
    const state = Store.getState();
    if (!state.farmasi) state.farmasi = { payer: "umum", items: [] };
    if (!state.farmasi.payer) state.farmasi.payer = "umum";
    if (!Array.isArray(state.farmasi.items)) state.farmasi.items = [];
    return state.farmasi;
  }

  function findDrug(code) {
    return DRUGS.find(function (drug) { return drug.code === code; }) || null;
  }

  function normalizeQty(value) {
    const number = Math.floor(Number(value));
    if (isNaN(number) || number < 1) return 1;
    return number;
  }

  function totalRS(items) {
    return U.sum(items, function (item) { return Number(item.qty || 0) * Number(item.hargaRS || 0); });
  }

  function totalPT(items) {
    return U.sum(items, function (item) { return Number(item.qty || 0) * Number(item.hargaPT || 0); });
  }

  function classUnitPrice(item, margin, adjustment) {
    return Math.round(Number(item.hargaPT || 0) * (1 + margin + Number(adjustment || 0)));
  }

  function classTotal(items, margin, adjustment) {
    return U.sum(items, function (item) { return Number(item.qty || 0) * classUnitPrice(item, margin, adjustment); });
  }

  function payerAdjustment() {
    const payer = PAYERS.find(function (item) { return item.value === farmasiState().payer; }) || PAYERS[0];
    return payer.adjustment || 0;
  }

  function signedPercent(value) {
    const rounded = Math.round(Number(value || 0) * 100);
    return (rounded > 0 ? "+" : "") + rounded + "%";
  }

  function selectedIds() {
    const selected = uiState().selected;
    return Object.keys(selected).filter(function (id) { return Boolean(selected[id]); });
  }

  function pagedItems() {
    const ui = uiState();
    const items = farmasiState().items;
    const pages = Math.max(1, Math.ceil(items.length / ui.pageSize));
    if (ui.page > pages) ui.page = pages;
    if (ui.page < 1) ui.page = 1;
    const start = (ui.page - 1) * ui.pageSize;
    return {
      items: items.slice(start, start + ui.pageSize),
      start: start,
      pages: pages
    };
  }

  function setCurrency(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = U.currency(value);
  }

  function refreshTotals() {
    const items = farmasiState().items;
    const adjustment = payerAdjustment();
    setCurrency("farmasi-total-rs", totalRS(items));
    setCurrency("farmasi-total-pt", totalPT(items));
    document.querySelectorAll("[data-row-total]").forEach(function (node) {
      const item = items.find(function (entry) { return entry.id === node.dataset.rowTotal; });
      if (item) node.textContent = U.currency(Number(item.qty || 0) * Number(item.hargaRS || 0));
    });
    document.querySelectorAll("[data-class-total]").forEach(function (node) {
      const meta = CLASSES.find(function (item) { return item.key === node.dataset.classTotal; });
      if (meta) node.textContent = U.currency(classTotal(items, meta.margin, adjustment));
    });
  }

  function syncSelectionUi() {
    const selected = selectedIds();
    const button = document.getElementById("farmasi-bulk-remove");
    if (button) {
      button.disabled = selected.length === 0;
      button.innerHTML = U.icon("trash", 14) + "Hapus" + (selected.length ? " (" + selected.length + ")" : "");
    }
    const master = document.getElementById("farmasi-select-page");
    if (!master) return;
    const page = pagedItems().items;
    const count = page.filter(function (item) { return uiState().selected[item.id]; }).length;
    master.checked = count > 0 && count === page.length;
    master.indeterminate = count > 0 && count < page.length;
  }

  function filterSearch(input) {
    const ui = uiState();
    const term = String(input.value || "").trim().toLowerCase();
    ui.search = term;
    ui.selectedDrug = null;
    const box = document.getElementById("farmasi-suggest");
    const empty = document.getElementById("farmasi-no-match");
    if (!box) return;
    let visible = 0;
    box.querySelectorAll("[data-drug-name]").forEach(function (node) {
      const haystack = (node.dataset.drugName + " " + node.dataset.drugCode).toLowerCase();
      const match = Boolean(term) && haystack.indexOf(term) !== -1;
      node.hidden = !match;
      if (match) visible++;
    });
    box.classList.toggle("open", Boolean(term));
    if (empty) empty.hidden = visible > 0 || !term;
  }

  function pickDrug(code) {
    const drug = findDrug(code);
    if (!drug) return;
    const ui = uiState();
    ui.selectedDrug = drug.code;
    ui.search = drug.name;
    const input = document.getElementById("farmasi-search-input");
    if (input) input.value = drug.name;
    const box = document.getElementById("farmasi-suggest");
    if (box) box.classList.remove("open");
  }

  function addDrug() {
    const ui = uiState();
    const state = farmasiState();
    let drug = findDrug(ui.selectedDrug);
    if (!drug && ui.search) {
      const term = String(ui.search).toLowerCase();
      const matches = DRUGS.filter(function (item) {
        return (item.name + " " + item.code).toLowerCase().indexOf(term) !== -1;
      });
      if (matches.length === 1) drug = matches[0];
    }
    if (!drug) {
      C.toast(ui.search ? "Pilih salah satu obat dari daftar saran." : "Cari atau pilih obat terlebih dahulu.", "warn", "Obat belum dipilih");
      return;
    }
    const existing = state.items.find(function (item) { return item.id === drug.code; });
    if (existing) {
      existing.qty = normalizeQty(Number(existing.qty || 0) + 1);
    } else {
      state.items.push({
        id: drug.code,
        code: drug.code,
        name: drug.name,
        unit: drug.unit,
        category: drug.category,
        qty: 1,
        hargaPT: drug.hargaPT,
        hargaRS: drug.hargaRS
      });
    }
    ui.search = "";
    ui.selectedDrug = null;
    ui.page = Math.max(1, Math.ceil(state.items.length / ui.pageSize));
    Store.save();
    App.render();
    C.toast(drug.name + " " + (existing ? "ditambahkan ke daftar." : "masuk ke daftar obat."), "success", "Obat ditambahkan");
  }

  function removeSelected() {
    const ids = selectedIds();
    if (!ids.length) return;
    const ui = uiState();
    const state = farmasiState();
    const before = state.items.length;
    state.items = state.items.filter(function (item) { return ids.indexOf(item.id) === -1; });
    ui.selected = {};
    Store.save();
    App.render();
    C.toast((before - state.items.length) + " obat dihapus dari daftar simulasi.", "success", "Daftar diperbarui");
  }

  function changeQty(id, direction) {
    const item = farmasiState().items.find(function (entry) { return entry.id === id; });
    if (!item) return;
    item.qty = normalizeQty(Number(item.qty || 0) + direction);
    Store.save();
    App.render();
  }

  function setPage(page) {
    const ui = uiState();
    ui.page = Math.max(1, Number(page) || 1);
    App.render();
  }

  function handleAction(action, element, event) {
    if (action === "farmasi-pick-drug") {
      if (event) event.preventDefault();
      pickDrug(element.dataset.code);
      return;
    }
    if (action === "farmasi-add") {
      if (event) event.preventDefault();
      addDrug();
      return;
    }
    if (action === "farmasi-remove-selected") {
      if (event) event.preventDefault();
      removeSelected();
      return;
    }
    if (action === "farmasi-qty") {
      if (event) event.preventDefault();
      changeQty(element.dataset.id, Number(element.dataset.dir || 0));
      return;
    }
    if (action === "farmasi-page") {
      if (event) event.preventDefault();
      setPage(element.dataset.page);
    }
  }

  function handleChange(target) {
    const action = target.dataset.action;
    if (action === "farmasi-payer") {
      farmasiState().payer = target.value;
      Store.save();
      App.render();
      return true;
    }
    if (action === "farmasi-check") {
      uiState().selected[target.dataset.id] = target.checked;
      syncSelectionUi();
      return true;
    }
    if (action === "farmasi-select-page") {
      const ui = uiState();
      pagedItems().items.forEach(function (item) {
        if (target.checked) {
          ui.selected[item.id] = true;
        } else {
          delete ui.selected[item.id];
        }
      });
      App.render();
      return true;
    }
    if (action === "farmasi-per-page") {
      const ui = uiState();
      ui.pageSize = Math.max(5, Number(target.value) || 10);
      ui.page = 1;
      App.render();
      return true;
    }
    if (action === "farmasi-qty-input") {
      const item = farmasiState().items.find(function (entry) { return entry.id === target.dataset.id; });
      if (!item) return true;
      item.qty = normalizeQty(target.value);
      target.value = item.qty;
      Store.save();
      refreshTotals();
      return true;
    }
    return false;
  }

  function handleInput(target) {
    const action = target.dataset.action;
    if (action === "farmasi-search") {
      filterSearch(target);
      return true;
    }
    if (action === "farmasi-qty-input") {
      if (target.value === "") return true;
      const item = farmasiState().items.find(function (entry) { return entry.id === target.dataset.id; });
      if (!item) return true;
      item.qty = normalizeQty(target.value);
      refreshTotals();
      return true;
    }
    return false;
  }

  function handleKeydown(event) {
    if (event.key !== "Enter") return false;
    if (!event.target.matches("[data-action='farmasi-search']")) return false;
    event.preventDefault();
    addDrug();
    return true;
  }

  function suggestionHtml() {
    return '<div class="farmasi-suggest" id="farmasi-suggest">' +
      DRUGS.map(function (drug) {
        return '<button type="button" class="farmasi-suggest-item" data-action="farmasi-pick-drug" data-code="' + U.escapeAttr(drug.code) + '" data-drug-name="' + U.escapeAttr(drug.name) + '" data-drug-code="' + U.escapeAttr(drug.code) + '" hidden>' +
          '<span class="farmasi-suggest-copy"><strong>' + U.escapeHtml(drug.name) + '</strong><span>' + U.escapeHtml(drug.code + " - " + drug.category) + '</span></span>' +
          '<span class="farmasi-suggest-price">' + U.currency(drug.hargaRS) + '</span></button>';
      }).join("") +
      '<div class="farmasi-no-match" id="farmasi-no-match" hidden>Tidak ada obat yang cocok.</div></div>';
  }

  function qtyStepper(item) {
    return '<div class="qty-stepper">' +
      '<button type="button" class="qty-btn" data-action="farmasi-qty" data-dir="-1" data-id="' + U.escapeAttr(item.id) + '" aria-label="Kurangi qty">' + U.icon("minus", 12) + '</button>' +
      '<input class="qty-input" type="number" min="1" step="1" value="' + U.escapeAttr(item.qty) + '" data-action="farmasi-qty-input" data-id="' + U.escapeAttr(item.id) + '" aria-label="Qty ' + U.escapeAttr(item.name) + '">' +
      '<button type="button" class="qty-btn" data-action="farmasi-qty" data-dir="1" data-id="' + U.escapeAttr(item.id) + '" aria-label="Tambah qty">' + U.icon("plus", 12) + '</button></div>';
  }

  Pages.farmasi = function () {
    const state = farmasiState();
    const ui = uiState();
    const items = state.items;
    const page = pagedItems();
    const selected = selectedIds();
    const payer = PAYERS.find(function (item) { return item.value === state.payer; }) || PAYERS[0];
    const adjustment = payer.adjustment || 0;
    const start = items.length ? page.start + 1 : 0;
    const end = Math.min(page.start + ui.pageSize, items.length);
    const allPageSelected = page.items.length > 0 && page.items.every(function (item) { return ui.selected[item.id]; });
    const somePageSelected = page.items.some(function (item) { return ui.selected[item.id]; });
    const pageButtons = [];
    for (let number = 1; number <= page.pages; number++) {
      if (page.pages > 7 && number !== 1 && number !== page.pages && Math.abs(number - ui.page) > 1) {
        if (pageButtons[pageButtons.length - 1] !== "ellipsis") pageButtons.push("ellipsis");
        continue;
      }
      pageButtons.push(number);
    }

    const toolbarHtml = '<div class="card farmasi-toolbar">' +
      '<div class="farmasi-toolbar-field"><label class="field-label" for="farmasi-payer">Penjamin</label><select class="select" id="farmasi-payer" data-action="farmasi-payer">' +
      PAYERS.map(function (item) { return '<option value="' + U.escapeAttr(item.value) + '" ' + (item.value === state.payer ? "selected" : "") + ">" + U.escapeHtml(item.label) + "</option>"; }).join("") +
      '</select></div>' +
      '<div class="farmasi-toolbar-field farmasi-search-field"><label class="field-label" for="farmasi-search-input">Cari Obat</label><div class="farmasi-search">' +
      U.icon("search", 15) +
      '<input class="input" id="farmasi-search-input" type="search" data-action="farmasi-search" autocomplete="off" placeholder="Cari nama atau kode obat..." value="' + U.escapeAttr(ui.search) + '">' +
      suggestionHtml() +
      '</div></div>' +
      '<button type="button" class="btn btn-primary farmasi-add-button" data-action="farmasi-add">' + U.icon("plus", 15) + "Tambah Obat</button>" +
      '</div>';

    const tableRows = page.items.length ? page.items.map(function (item) {
      return '<tr class="' + (ui.selected[item.id] ? "is-selected" : "") + '">' +
        '<td class="farmasi-check-col"><input type="checkbox" data-action="farmasi-check" data-id="' + U.escapeAttr(item.id) + '" ' + (ui.selected[item.id] ? "checked" : "") + ' aria-label="Pilih ' + U.escapeAttr(item.name) + '"></td>' +
        '<td><span class="farmasi-code">' + U.escapeHtml(item.code) + '</span></td>' +
        '<td><span class="strong">' + U.escapeHtml(item.name) + '</span><span class="sub">' + U.escapeHtml(item.category || "Obat") + '</span></td>' +
        '<td>' + U.escapeHtml(item.unit) + '</td>' +
        '<td class="num">' + qtyStepper(item) + '</td>' +
        '<td class="num">' + U.currency(item.hargaRS) + '</td>' +
        '<td class="num">' + U.currency(item.hargaPT) + '</td>' +
        '<td class="num item-total" data-row-total="' + U.escapeAttr(item.id) + '">' + U.currency(Number(item.qty || 0) * Number(item.hargaRS || 0)) + '</td>' +
        '</tr>';
    }).join("") :
      '<tr><td colspan="8">' + C.emptyState("pill", "Belum ada obat", "Cari obat di atas, lalu klik Tambah Obat untuk mulai simulasi harga.", "") + "</td></tr>";

    const listHtml = '<div class="card farmasi-list-card">' +
      '<div class="card-head"><div><div class="card-title">Daftar Obat</div><div class="card-subtitle">' + items.length + ' obat dalam simulasi. Atur qty untuk melihat perubahan total.</div></div>' +
      '<button type="button" class="btn btn-danger" id="farmasi-bulk-remove" data-action="farmasi-remove-selected" ' + (selected.length ? "" : "disabled") + '>' + U.icon("trash", 14) + "Hapus" + (selected.length ? " (" + selected.length + ")" : "") + "</button></div>" +
      '<div class="table-wrap farmasi-table-wrap"><table class="data-table farmasi-table"><thead><tr>' +
      '<th class="farmasi-check-col"><input type="checkbox" id="farmasi-select-page" data-action="farmasi-select-page" ' + (allPageSelected ? "checked" : "") + ' aria-label="Pilih semua obat di halaman ini"></th>' +
      '<th>Kode</th><th>Barang</th><th>Satuan Jual</th><th class="num">Qty</th><th class="num">Harga Standar RS</th><th class="num">Harga Standar PT</th><th class="num">Subtotal RS</th>' +
      '</tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
      '<div class="farmasi-pagination"><span class="farmasi-page-info">Menampilkan ' + start + ' - ' + end + ' dari ' + items.length + ' obat</span>' +
      '<div class="farmasi-pager">' +
      '<button type="button" class="farmasi-page-btn" data-action="farmasi-page" data-page="' + (ui.page - 1) + '" ' + (ui.page <= 1 ? "disabled" : "") + ' aria-label="Halaman sebelumnya">' + U.icon("chevronLeft", 14) + '</button>' +
      pageButtons.map(function (number) {
        if (number === "ellipsis") return '<span class="farmasi-page-ellipsis">...</span>';
        return '<button type="button" class="farmasi-page-btn ' + (number === ui.page ? "active" : "") + '" data-action="farmasi-page" data-page="' + number + '">' + number + '</button>';
      }).join("") +
      '<button type="button" class="farmasi-page-btn" data-action="farmasi-page" data-page="' + (ui.page + 1) + '" ' + (ui.page >= page.pages ? "disabled" : "") + ' aria-label="Halaman berikutnya">' + U.icon("chevronRight", 14) + '</button>' +
      '</div>' +
      '<label class="farmasi-perpage">Items per page<select class="select" data-action="farmasi-per-page">' +
      [10, 25, 50].map(function (size) { return '<option value="' + size + '" ' + (ui.pageSize === size ? "selected" : "") + ">" + size + "</option>"; }).join("") +
      '</select></label></div></div>';

    const summaryHtml = '<aside class="farmasi-side"><div class="card farmasi-summary">' +
      '<div class="card-head"><div><div class="card-title">Ringkasan</div><div class="card-subtitle">Harga jual dan harga beli simulasi</div></div>' + U.badge(payer.label, "teal") + '</div>' +
      '<div class="card-body">' +
      '<div class="farmasi-summary-total"><span>Total Harga Standar RS</span><strong id="farmasi-total-rs">' + U.currency(totalRS(items)) + '</strong></div>' +
      '<div class="farmasi-summary-total is-pt"><span>Total Harga Standar PT</span><strong id="farmasi-total-pt">' + U.currency(totalPT(items)) + '</strong></div>' +
      '<div class="farmasi-class-head"><span>Harga Jual Per Kelas</span><span>Margin + Penjamin</span></div>' +
      '<div class="farmasi-class-list">' +
      CLASSES.map(function (meta) {
        return '<div class="farmasi-class-row"><div><strong>' + U.escapeHtml(meta.label) + '</strong><span>' + Math.round(meta.margin * 100) + '% ' + signedPercent(adjustment) + '</span></div><span data-class-total="' + U.escapeAttr(meta.key) + '">' + U.currency(classTotal(items, meta.margin, adjustment)) + '</span></div>';
      }).join("") +
      '</div>' +
      '<div class="farmasi-note">' + U.icon("info", 15) + '<span>Harga jual per kelas dihitung dari Harga Standar PT ditambah margin kelas dan penyesuaian penjamin: ' + PAYERS.map(function (item) { return item.short + " " + signedPercent(item.adjustment); }).join(", ") + '. Harga Standar RS adalah harga jual acuan.</span></div>' +
      '</div></div></aside>';

    return '<div class="farmasi-layout"><div class="farmasi-main">' +
      '<section class="farmasi-hero"><span class="farmasi-hero-kicker">Farmasi</span><h1>Simulasi Harga Obat</h1><p>Hitung harga jual per kelas dari harga beli, atur qty, dan bandingkan total harga standar RS dengan PT.</p></section>' +
      toolbarHtml + listHtml +
      '</div>' + summaryHtml + '</div>';
  };

  App.farmasi = {
    handleAction: handleAction,
    handleChange: handleChange,
    handleInput: handleInput,
    handleKeydown: handleKeydown,
    filterSearch: filterSearch
  };
  App.pages.farmasi = Pages.farmasi;
})();
