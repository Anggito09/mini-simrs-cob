(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  const Pages = {};
  App.pages = App.pages || {};

  function classList() {
    return (window.SIMRS_CONST && window.SIMRS_CONST.BILLING_CLASSES) || [];
  }

  function groupList() {
    return (window.SIMRS_CONST && window.SIMRS_CONST.BILLING_CLASS_GROUPS) || [];
  }

  function findClass(key) {
    return classList().find(function (item) { return item.key === key; }) || null;
  }

  function normalizeClassKey(value) {
    const text = String(value || "").toLowerCase();
    if (/vip/.test(text)) return "vip";
    if (/\b(3|iii)\b/.test(text)) return "kelas3";
    if (/\b(2|ii)\b/.test(text)) return "kelas2";
    if (/\b(1|i)\b/.test(text)) return "kelas1";
    return "kelas1";
  }

  function currentClass(episode) {
    return findClass(normalizeClassKey(episode && episode.admission && episode.admission.class)) || classList()[0];
  }

  function isAccommodation(item) {
    const text = String((item && item.category) || "") + " " + String((item && item.name) || "");
    return /akomodasi|kamar|room/i.test(text);
  }

  function uiState() {
    App.ui.billingCompare = App.ui.billingCompare || {};
    const ui = App.ui.billingCompare;
    if (!findClass(ui.tarif)) ui.tarif = "kelas2";
    if (!ui.golongan) ui.golongan = "all";
    if (typeof ui.regQuery !== "string") ui.regQuery = "";
    return ui;
  }

  function normalizeReg(value) {
    return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function findEpisodeByReg(value) {
    const query = normalizeReg(value);
    if (!query) return null;
    const episodes = (Store.getState() && Store.getState().episodes) || [];
    const exact = episodes.find(function (episode) {
      return normalizeReg(episode.regNo) === query;
    }) || episodes.find(function (episode) {
      return normalizeReg(episode.id) === query;
    });
    if (exact) return exact;
    const suffixMatches = episodes.filter(function (episode) {
      return normalizeReg(episode.regNo).slice(-query.length) === query;
    });
    return suffixMatches.length === 1 ? suffixMatches[0] : null;
  }

  function buildComparison(episode) {
    const classes = classList();
    const current = currentClass(episode);
    const items = (episode && episode.items) || [];
    const accommodationItems = items.filter(isAccommodation);
    const hasAccommodation = accommodationItems.length > 0;
    const nights = Math.max(1, Math.round(U.sum(accommodationItems, function (item) {
      return Number(item.qty || 0);
    })));
    const roomNet = U.sum(accommodationItems, function (item) { return Number(item.net || 0); });
    const total = Store.totalItems(episode);
    const otherTotal = Math.max(0, total - roomNet);
    const currentRoomRate = nights ? roomNet / nights : (Number(current.roomRate || 0) || 1);

    const rows = classes.map(function (meta) {
      const isCurrent = meta.key === current.key;
      const ratio = Number(meta.roomRate || 0) / (currentRoomRate || 1);
      let accommodation = 0;
      if (isCurrent) {
        accommodation = roomNet;
      } else {
        accommodationItems.forEach(function (item) {
          accommodation += Math.round(Number(item.net || 0) * ratio);
        });
      }
      const rowTotal = accommodation + otherTotal;
      return {
        meta: meta,
        nights: nights,
        rate: nights ? Math.round(accommodation / nights) : 0,
        accommodation: accommodation,
        other: otherTotal,
        total: rowTotal,
        diff: rowTotal - total,
        diffPct: total ? ((rowTotal - total) / total) * 100 : 0,
        isCurrent: isCurrent
      };
    });

    return {
      current: current,
      rows: rows,
      currentRow: rows.find(function (row) { return row.isCurrent; }) || rows[0],
      nights: nights,
      currentRoomRate: currentRoomRate,
      total: total,
      roomNet: roomNet,
      otherTotal: otherTotal,
      items: items,
      itemCount: items.length,
      accommodationCount: accommodationItems.length,
      hasAccommodation: hasAccommodation
    };
  }

  function allowedClasses(ui) {
    return classList().filter(function (meta) {
      return ui.golongan === "all" || meta.golongan === ui.golongan;
    });
  }

  function targetClass(data, ui) {
    const allowed = allowedClasses(ui);
    const selected = findClass(ui.tarif);
    if (selected && allowed.some(function (meta) { return meta.key === selected.key; })) return selected;
    return allowed[0] || data.current;
  }

  function targetRow(data, target) {
    return data.rows.find(function (row) { return row.meta.key === target.key; }) || data.currentRow;
  }

  function itemAmount(item, meta, data) {
    if (!isAccommodation(item)) return Number(item.net || 0);
    if (meta.key === data.current.key) return Number(item.net || 0);
    const ratio = Number(meta.roomRate || 0) / (Number(data.currentRoomRate || 0) || 1);
    return Math.round(Number(item.net || 0) * ratio);
  }

  function signedCurrency(value) {
    const number = Number(value || 0);
    if (number === 0) return U.currency(0);
    return (number > 0 ? "+" : "-") + U.currency(Math.abs(number));
  }

  function signedPercent(value) {
    const rounded = Math.round(Number(value || 0) * 10) / 10;
    return (rounded > 0 ? "+" : "") + String(rounded).replace(".", ",") + "%";
  }

  function diffClass(value) {
    const number = Number(value || 0);
    if (number > 0) return "bc-diff-up";
    if (number < 0) return "bc-diff-down";
    return "bc-diff-flat";
  }

  function simpleField(label, control) {
    return '<div class="bc-simple-field"><label>' + U.escapeHtml(label) + "</label>" + control + "</div>";
  }

  function simpleFormHtml() {
    const ui = uiState();
    const allowed = allowedClasses(ui);
    let target = allowed.find(function (meta) { return meta.key === ui.tarif; });
    if (!target) {
      target = allowed[0] || classList()[0];
      ui.tarif = target.key;
    }
    const episode = findEpisodeByReg(ui.regQuery);
    const group = episode ? currentClass(episode).group : "";
    const targetOptions = allowed.map(function (meta) {
      return '<option value="' + U.escapeAttr(meta.key) + '" ' + (meta.key === target.key ? "selected" : "") + ">" + U.escapeHtml(meta.label) + "</option>";
    }).join("");
    const groupOptions = groupList().map(function (groupItem) {
      return '<option value="' + U.escapeAttr(groupItem.value) + '" ' + (ui.golongan === groupItem.value ? "selected" : "") + ">" + U.escapeHtml(groupItem.label) + "</option>";
    }).join("");
    return '<div class="card bc-simple">' +
      '<div class="card-head bc-simple-head"><div class="card-title">' + U.icon("receipt", 16) + "Billing Perbandingan Pasien Rawat Inap</div></div>" +
      '<div class="card-body">' +
      '<div class="bc-simple-grid">' +
      '<div class="bc-simple-col">' +
      simpleField("Grup Tarif", '<select class="select" id="bc-tarif" data-action="billing-compare-tarif">' + targetOptions + "</select>") +
      simpleField("Golongan Kelas (Untuk Kebutuhan Tarif Kamar)", '<select class="select" id="bc-golongan" data-action="billing-compare-golongan">' +
        '<option value="all" ' + (ui.golongan === "all" ? "selected" : "") + ">Semua</option>" + groupOptions + "</select>") +
      "</div>" +
      '<div class="bc-simple-col">' +
      simpleField("Grup Kelas", '<input class="input bc-readonly-input" id="bc-grup-kelas" value="' + U.escapeAttr(group) + '" placeholder="Otomatis dari No Registrasi" readonly tabindex="-1" title="Grup kelas pasien terisi otomatis setelah No Registrasi ditemukan" aria-label="Grup kelas pasien">') +
      simpleField("No Registrasi", '<input class="input" id="bc-no-reg" data-action="billing-compare-reg" value="' + U.escapeAttr(ui.regQuery) + '" placeholder="No Registrasi Ranap" autocomplete="off" spellcheck="false" aria-label="No Registrasi pasien">') +
      "</div>" +
      "</div>" +
      '<div class="bc-simple-actions">' +
      '<button type="button" class="btn btn-amber" data-action="billing-compare-print-open">Cetak Billing Perbandingan</button>' +
      '<button type="button" class="btn btn-blue" data-action="billing-compare-reset">' + U.icon("refresh", 15) + "Reload</button>" +
      "</div>" +
      '<div class="bc-simple-example"><span>Contoh No Registrasi:</span>' +
      '<button type="button" data-action="billing-compare-fill-example" data-reg="REG-2026-1102">REG-2026-1102 · Siti Aminah</button>' +
      '<span class="bc-example-sep">·</span>' +
      '<button type="button" data-action="billing-compare-fill-example" data-reg="REG-2026-1101">REG-2026-1101 · Budi Hartono</button>' +
      "</div>" +
      "</div></div>";
  }

  function updateGroupField(episode) {
    const input = document.getElementById("bc-grup-kelas");
    if (input && episode) input.value = currentClass(episode).group;
  }

  function syncEpisodeContext(episode) {
    const title = document.querySelector(".topbar-title span");
    if (title) title.textContent = episode.patient.name + " · " + episode.regNo;
    const picker = document.querySelector(".episode-picker select");
    if (picker) picker.value = episode.id;
  }

  function resolveEpisodeFromForm() {
    const input = document.getElementById("bc-no-reg");
    const ui = uiState();
    if (input) ui.regQuery = input.value;
    const episode = findEpisodeByReg(ui.regQuery);
    if (!episode) {
      C.toast("No Registrasi \"" + (ui.regQuery || "-") + "\" tidak ditemukan. Periksa kembali nomor registrasi pasien.", "error", "Billing perbandingan");
      return null;
    }
    ui.regQuery = episode.regNo;
    if (input) input.value = episode.regNo;
    Store.selectEpisode(episode.id);
    updateGroupField(episode);
    syncEpisodeContext(episode);
    return episode;
  }

  function printOptionsHtml(episode, data, target) {
    return '<div class="bc-print-patient"><strong>' + U.escapeHtml(episode.patient.name) + "</strong><span>" +
      U.escapeHtml(episode.regNo + " · " + episode.patient.rm + " · " + (episode.admission.class || "-")) + "</span></div>" +
      '<div class="bc-print-options">' +
      '<div class="bc-print-option is-current"><span class="bc-print-option-kicker">Billing asli</span>' +
      '<strong class="bc-print-option-title">' + U.escapeHtml(data.current.label) + "</strong>" +
      '<span class="bc-print-option-meta">Billing aktual episode</span>' +
      '<div class="bc-print-option-total">' + U.currency(data.currentRow.total) + "</div>" +
      '<button type="button" class="btn btn-soft" data-action="billing-compare-print-actual">Cetak billing asli</button></div>' +
      '<div class="bc-print-option is-target"><span class="bc-print-option-kicker">Perbandingan</span>' +
      '<strong class="bc-print-option-title">' + U.escapeHtml(target.meta.label) + "</strong>" +
      '<span class="bc-print-option-meta">Tarif kamar ' + U.currency(target.meta.roomRate) + '/hari</span>' +
      '<div class="bc-print-option-total">' + U.currency(target.total) + "</div>" +
      '<span class="bc-print-option-diff ' + diffClass(target.diff) + '">' + signedCurrency(target.diff) + " (" + signedPercent(target.diffPct) + ")</span>" +
      '<button type="button" class="btn btn-soft" data-action="billing-compare-print-target">Cetak billing perbandingan</button></div>' +
      "</div>" +
      '<div class="bc-print-options-note">' + U.icon("info", 15) + "<span>Preview tidak ditampilkan di halaman. Setelah memilih tombol cetak, dialog cetak browser akan terbuka; pilih printer atau <strong>Save as PDF</strong>.</span></div>";
  }

  function openPrintOptions() {
    const episode = resolveEpisodeFromForm();
    if (!episode) return;
    if (!(episode.items || []).length) {
      C.toast("Episode belum memiliki item tarif untuk dicetak.", "warn", "Belum ada tarif");
      return;
    }
    const ui = uiState();
    const data = buildComparison(episode);
    const target = targetClass(data, ui);
    if (target.key === data.current.key) {
      C.toast("Kelas pembanding harus berbeda dari kelas pasien saat ini (" + data.current.label + ").", "warn", "Pilih kelas lain");
      return;
    }
    const row = targetRow(data, target);
    C.openModal({
      title: "Cetak Billing",
      subtitle: "Pilih billing yang akan dicetak. Preview tidak ditampilkan.",
      size: "md",
      body: printOptionsHtml(episode, data, row),
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button>' +
        '<button type="button" class="btn btn-primary" data-action="billing-compare-print-both">' + U.icon("print", 15) + "Cetak Keduanya</button>"
    });
  }

  function printSheet(episode, data, row, index, total) {
    const meta = row.meta;
    const payerNames = (episode.guarantors || []).map(function (guarantor) {
      const payer = Store.payerById(guarantor.payerId);
      return payer ? payer.name : "";
    }).filter(Boolean).join(" + ");
    const items = data.items || [];
    return '<section class="fs-print-page bc-print-sheet">' +
      '<header class="bc-print-head">' +
      '<div class="bc-print-brand"><span class="bc-print-mark">SIMRS</span><div><strong>SIMRS · Multiple Penjamin CoB</strong><span>Rumah Sakit Simulasi · Bandung</span></div></div>' +
      '<div class="bc-print-doc"><strong>BILLING PASIEN RAWAT INAP</strong><span>Dokumen ' + index + " dari " + total + " · " + (row.isCurrent ? "Billing aktual" : "Simulasi kelas pembanding") + "</span></div>" +
      "</header>" +
      '<div class="bc-print-title">' + (row.isCurrent ? "BILLING KELAS SAAT INI" : "BILLING SIMULASI KELAS PEMBANDING") + " · " + U.escapeHtml(meta.label) + "</div>" +
      '<div class="bc-print-meta">' +
      "<div><span>Nama pasien</span><strong>" + U.escapeHtml(episode.patient.name) + "</strong></div>" +
      "<div><span>No. RM</span><strong>" + U.escapeHtml(episode.patient.rm) + "</strong></div>" +
      "<div><span>No. registrasi</span><strong>" + U.escapeHtml(episode.regNo) + "</strong></div>" +
      "<div><span>Tanggal masuk</span><strong>" + U.escapeHtml(U.formatDate(episode.admission.date)) + "</strong></div>" +
      "<div><span>Ruang / kamar</span><strong>" + U.escapeHtml((episode.admission.room || "-") + " · " + (episode.admission.ward || "-")) + "</strong></div>" +
      "<div><span>Kelas tercatat</span><strong>" + U.escapeHtml(episode.admission.class || "-") + "</strong></div>" +
      "<div><span>Kelas billing</span><strong>" + U.escapeHtml(meta.label) + " · Golongan " + U.escapeHtml(meta.golongan) + "</strong></div>" +
      "<div><span>Penjamin</span><strong>" + U.escapeHtml(payerNames || "Pasien / Umum") + "</strong></div>" +
      "</div>" +
      '<div class="bc-print-classbar"><span class="bc-print-class">' + U.escapeHtml(meta.label) + "</span>" +
      "<span>Tarif kamar " + U.currency(row.rate) + "/hari × " + row.nights + " hari</span>" +
      "<span>Akomodasi " + U.currency(row.accommodation) + "</span>" +
      "<span>Layanan lain " + U.currency(row.other) + "</span></div>" +
      '<table class="bc-print-table"><thead><tr><th class="bc-print-no">No</th><th>Item</th><th class="num">Qty</th><th class="num">Tarif</th><th class="num">Subtotal</th></tr></thead><tbody>' +
      items.map(function (item, itemIndex) {
        const qty = Number(item.qty || 0);
        const amount = itemAmount(item, meta, data);
        const unit = qty > 0 ? Math.round(amount / qty) : amount;
        const isRoom = item.category === "Akomodasi";
        const itemName = isRoom ? "Akomodasi Rawat Inap" : item.name;
        const itemSub = isRoom ? "Akomodasi · tarif kamar " + meta.label : item.code + " · " + item.category;
        return '<tr><td class="bc-print-no">' + (itemIndex + 1) + "</td>" +
          "<td><strong>" + U.escapeHtml(itemName) + '</strong><span class="bc-print-item-sub">' + U.escapeHtml(itemSub) + "</span></td>" +
          '<td class="num">' + U.escapeHtml(qty + " " + item.unit) + "</td>" +
          '<td class="num">' + U.currency(unit) + "</td>" +
          '<td class="num">' + U.currency(amount) + "</td></tr>";
      }).join("") +
      '</tbody><tfoot><tr><td colspan="4">Total billing</td><td class="num">' + U.currency(row.total) + "</td></tr></tfoot></table>" +
      '<div class="bc-print-summary">' +
      "<div><span>Total akomodasi</span><strong>" + U.currency(row.accommodation) + "</strong></div>" +
      "<div><span>Tindakan, obat & penunjang</span><strong>" + U.currency(row.other) + "</strong></div>" +
      '<div class="grand"><span>Total billing</span><strong>' + U.currency(row.total) + "</strong></div></div>" +
      (row.isCurrent ? "" : '<div class="bc-print-diff">Selisih terhadap billing aktual kelas ' + U.escapeHtml(data.current.label) + ": <strong>" + signedCurrency(row.diff) + "</strong> (" + signedPercent(row.diffPct) + ")</div>") +
      '<div class="bc-print-note">Dokumen ' + index + " dari " + total + ". " + (row.isCurrent ? "Billing aktual sesuai kelas rawat inap pasien saat ini." : "Simulasi billing jika pasien dirawat pada kelas pembanding. Tidak mengubah billing episode.") + " Total billing aktual episode: " + U.currency(data.total) + ".</div>" +
      '<div class="fs-print-sign">' +
      "<div><span>Petugas Kasir / Verifikator</span><strong>&nbsp;</strong><em>(................................)</em></div>" +
      "<div><span>Penjamin / Asuransi</span><strong>&nbsp;</strong><em>(................................)</em></div>" +
      "</div>" +
      '<div class="fs-print-foot">Dicetak ' + U.escapeHtml(U.formatDateTime(U.nowISO())) + " &middot; Mini SIMRS · Billing Perbandingan</div>" +
      "</section>";
  }

  function ensurePrintRoot() {
    let root = document.getElementById("billing-print-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "billing-print-root";
      root.className = "bc-print-root";
      document.body.appendChild(root);
    }
    return root;
  }

  function printDocuments(episode, data, docs) {
    const root = ensurePrintRoot();
    root.innerHTML = '<div class="fs-print-preview">' + docs.map(function (doc) {
      return printSheet(episode, data, doc.row, doc.index, doc.total);
    }).join("") + "</div>";
    document.body.classList.add("bc-print-active");
    let cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove("bc-print-active");
      root.innerHTML = "";
      window.removeEventListener("afterprint", cleanup);
    }
    window.addEventListener("afterprint", cleanup);
    window.setTimeout(cleanup, 15000);
    window.print();
  }

  function printSelected(kind) {
    const episode = Store.getSelectedEpisode();
    if (!episode) return;
    const data = buildComparison(episode);
    const target = targetClass(data, uiState());
    if (kind !== "actual" && target.key === data.current.key) {
      C.toast("Kelas pembanding harus berbeda dari kelas pasien saat ini.", "warn", "Pilih kelas lain");
      return;
    }
    const targetData = targetRow(data, target);
    if (kind === "actual") {
      printDocuments(episode, data, [{ row: data.currentRow, index: 1, total: 1 }]);
      return;
    }
    if (kind === "target") {
      printDocuments(episode, data, [{ row: targetData, index: 1, total: 1 }]);
      return;
    }
    printDocuments(episode, data, [
      { row: data.currentRow, index: 1, total: 2 },
      { row: targetData, index: 2, total: 2 }
    ]);
  }

  function resetForm() {
    const ui = uiState();
    ui.tarif = "kelas2";
    ui.golongan = "all";
    ui.regQuery = "";
    App.render();
    C.toast("Form dikembalikan ke pengaturan awal.", "info", "Reload selesai");
  }

  function handleAction(action, element, event) {
    if (event) event.preventDefault();
    if (action === "billing-compare-open") {
      const episode = Store.getSelectedEpisode();
      if (episode) uiState().regQuery = episode.regNo;
      App.navigate("billing-compare");
      return;
    }
    if (action === "billing-compare-print-open") {
      openPrintOptions();
      return;
    }
    if (action === "billing-compare-fill-example") {
      const reg = element && element.dataset ? element.dataset.reg : "";
      const episode = findEpisodeByReg(reg);
      if (!episode) return;
      const ui = uiState();
      ui.regQuery = episode.regNo;
      const input = document.getElementById("bc-no-reg");
      if (input) input.value = episode.regNo;
      Store.selectEpisode(episode.id);
      updateGroupField(episode);
      syncEpisodeContext(episode);
      C.toast("Contoh " + episode.patient.name + " dimuat. Pilih kelas pembanding lalu klik Cetak Billing Perbandingan.", "info", "Contoh pasien");
      return;
    }
    if (action === "billing-compare-print-actual") {
      printSelected("actual");
      return;
    }
    if (action === "billing-compare-print-target") {
      printSelected("target");
      return;
    }
    if (action === "billing-compare-print-both") {
      printSelected("both");
      return;
    }
    if (action === "billing-compare-reset") {
      resetForm();
    }
  }

  function handleChange(target) {
    const action = target.dataset.action;
    if (action === "billing-compare-tarif") {
      uiState().tarif = target.value;
      return true;
    }
    if (action === "billing-compare-golongan") {
      const ui = uiState();
      ui.golongan = target.value || "all";
      if (!allowedClasses(ui).some(function (meta) { return meta.key === ui.tarif; })) {
        const first = allowedClasses(ui)[0];
        if (first) ui.tarif = first.key;
      }
      App.render();
      return true;
    }
    if (action === "billing-compare-reg") {
      const ui = uiState();
      ui.regQuery = target.value;
      const episode = findEpisodeByReg(ui.regQuery);
      if (episode) {
        ui.regQuery = episode.regNo;
        target.value = episode.regNo;
        Store.selectEpisode(episode.id);
        updateGroupField(episode);
        syncEpisodeContext(episode);
      }
      return true;
    }
    return false;
  }

  Pages["billing-compare"] = function () {
    if (!classList().length) {
      return '<div class="card"><div class="card-body">' +
        C.emptyState("alertTriangle", "Master tarif kelas kosong", "Konfigurasi BILLING_CLASSES pada data awal belum termuat. Muat ulang aplikasi atau reset data demo.") +
        "</div></div>";
    }
    return simpleFormHtml();
  };

  App.billingCompare = {
    handleAction: handleAction,
    handleChange: handleChange
  };
  App.pages["billing-compare"] = Pages["billing-compare"];
})();
