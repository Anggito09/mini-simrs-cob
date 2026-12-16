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
    if (!ui.tarif) ui.tarif = "all";
    if (!ui.golongan) ui.golongan = "all";
    if (typeof ui.checked !== "boolean") ui.checked = true;
    return ui;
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

    const currentRow = rows.find(function (row) { return row.isCurrent; }) || rows[0];

    return {
      current: current,
      rows: rows,
      currentRow: currentRow,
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

  function visibleRows(data, ui) {
    return data.rows.filter(function (row) {
      const tarifOk = ui.tarif === "all" || row.meta.key === ui.tarif;
      const groupOk = ui.golongan === "all" || row.meta.golongan === ui.golongan;
      return tarifOk && groupOk;
    });
  }

  function targetClass(data, ui) {
    const chosen = findClass(ui.printTarget);
    if (chosen && chosen.key !== data.current.key) return chosen;
    if (ui.tarif && ui.tarif !== "all") {
      const fromFilter = findClass(ui.tarif);
      if (fromFilter && fromFilter.key !== data.current.key) return fromFilter;
    }
    if (data.current.key !== "vip") return findClass("vip") || data.current;
    return findClass("kelas2") || data.current;
  }

  function targetRow(data, ui) {
    const target = targetClass(data, ui);
    return data.rows.find(function (row) { return row.meta.key === target.key; }) || data.rows[0];
  }

  function detailColumns(data, rows) {
    const columns = rows.map(function (row) { return row.meta; });
    if (!columns.some(function (meta) { return meta.key === data.current.key; })) {
      columns.push(data.current);
    }
    return columns.sort(function (a, b) { return Number(a.roomRate || 0) - Number(b.roomRate || 0); });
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

  function payerToken(episode, guarantor) {
    const payer = Store.payerById(guarantor.payerId);
    if (!payer) return "";
    return '<span class="payer-token">' + C.payerLogo(payer) +
      "<span><strong>" + U.escapeHtml(payer.name) + '</strong><span class="sub">' +
      U.escapeHtml(guarantor.role === "first" ? "Penjamin 1" : guarantor.role === "supplementary" ? "Penjamin selisih" : "Penjamin 2") +
      "</span></span></span>";
  }

  function contextCard(episode, data) {
    const guarantors = (episode.guarantors || []).map(function (guarantor) {
      return payerToken(episode, guarantor);
    }).join("");
    return '<div class="card bc-filter-card">' +
      '<div class="card-head bc-filter-head">' +
      '<div class="bc-patient">' + C.patientAvatar(episode, "lg") +
      '<div class="bc-patient-copy"><span class="bc-kicker">Pasien rawat inap</span><strong>' + U.escapeHtml(episode.patient.name) + "</strong><span>" +
      U.escapeHtml(episode.patient.rm + " · " + episode.regNo) + "</span></div></div>" +
      '<div class="bc-facts">' +
      '<span class="pill">' + U.icon("bed", 13) + U.escapeHtml(episode.admission.room + " · " + episode.admission.ward) + "</span>" +
      '<span class="pill">' + U.icon("calendar", 13) + U.escapeHtml(U.formatDate(episode.admission.date)) + "</span>" +
      '<span class="pill">' + U.icon("clock", 13) + data.nights + " hari rawat</span>" +
      "</div>" +
      '<div class="bc-guarantors">' + guarantors + "</div>" +
      "</div>" +
      '<div class="card-body">' + filterBody(episode, data) + "</div></div>";
  }

  function filterBody(episode, data) {
    const ui = uiState();
    const current = data.current;
    const episodes = Store.getState().episodes || [];
    return '<div class="form-grid four bc-form-grid">' +
      '<div class="form-group"><label class="field-label" for="bc-tarif">Grup Tarif</label>' +
      '<select class="select" id="bc-tarif" data-action="billing-compare-tarif">' +
      '<option value="all" ' + (ui.tarif === "all" ? "selected" : "") + ">Semua kelas</option>" +
      classList().map(function (meta) {
        return '<option value="' + U.escapeAttr(meta.key) + '" ' + (ui.tarif === meta.key ? "selected" : "") + ">" + U.escapeHtml(meta.label) + "</option>";
      }).join("") +
      "</select><p class=\"bc-hint\">Kelas yang ingin dibandingkan.</p></div>" +
      '<div class="form-group"><label class="field-label" for="bc-golongan">Golongan Kelas (Untuk Kebutuhan Tarif Kamar)</label>' +
      '<select class="select" id="bc-golongan" data-action="billing-compare-golongan">' +
      '<option value="all" ' + (ui.golongan === "all" ? "selected" : "") + ">Semua</option>" +
      groupList().map(function (group) {
        return '<option value="' + U.escapeAttr(group.value) + '" ' + (ui.golongan === group.value ? "selected" : "") + ">" + U.escapeHtml(group.label) + "</option>";
      }).join("") +
      "</select><p class=\"bc-hint\">Filter golongan tarif kamar.</p></div>" +
      '<div class="form-group"><label class="field-label" for="bc-grup-kelas">Grup Kelas</label>' +
      '<input class="input" id="bc-grup-kelas" value="' + U.escapeAttr(current.group) + '" readonly aria-label="Grup kelas pasien saat ini">' +
      '<p class="bc-hint">Kelas saat ini: ' + U.escapeHtml(current.label) + ".</p></div>" +
      '<div class="form-group"><label class="field-label" for="bc-registrasi">No Registrasi</label>' +
      '<select class="select" id="bc-registrasi" data-action="billing-compare-episode">' +
      episodes.map(function (item) {
        return '<option value="' + U.escapeAttr(item.id) + '" ' + (item.id === episode.id ? "selected" : "") + ">" +
          U.escapeHtml(item.regNo + " · " + item.patient.name) + "</option>";
      }).join("") +
      "</select><p class=\"bc-hint\">Pilih episode yang sudah memiliki tarif.</p></div>" +
      "</div>" +
      '<div class="bc-form-actions">' +
      '<button type="button" class="btn btn-amber" data-action="billing-compare-check">' + U.icon("search", 15) + "Cek Billing Perbandingan</button>" +
      '<button type="button" class="btn btn-blue" data-action="billing-compare-reset">' + U.icon("refresh", 15) + "Reload</button>" +
      '<span class="bc-form-note">' + U.icon("info", 14) + "Perbandingan hanya simulasi. Billing episode tetap " + U.currency(data.total) + ".</span>" +
      "</div>";
  }

  function sampleCategories(data) {
    const groups = [
      { key: "kamar", label: "Kamar", amount: 0 },
      { key: "tindakan", label: "Tindakan medis", amount: 0 },
      { key: "tindakanLain", label: "Tindakan lain", amount: 0 },
      { key: "lab", label: "Lab", amount: 0 },
      { key: "radiologi", label: "Radiologi", amount: 0 },
      { key: "obat", label: "Obat", amount: 0 },
      { key: "lainnya", label: "Lainnya", amount: 0 }
    ];
    const byKey = {};
    groups.forEach(function (group) { byKey[group.key] = group; });
    (data.items || []).forEach(function (item) {
      const category = String(item.category || "").toLowerCase();
      const label = String(item.name || "") + " " + String(item.code || "");
      let key = "lainnya";
      if (category === "akomodasi") key = "kamar";
      else if (category === "tindakan medis") key = "tindakan";
      else if (category === "tindakan keperawatan" || category === "rehabilitasi") key = "tindakanLain";
      else if (category === "farmasi") key = "obat";
      else if (category === "penunjang") {
        if (/radiologi|radio|thorax|rontgen|ct scan|usg|mri|x-ray/i.test(label)) key = "radiologi";
        else if (/laboratorium|lab|darah|urin|kultur|kimia/i.test(label)) key = "lab";
      }
      byKey[key].amount += itemAmount(item, data.current, data);
    });
    return groups;
  }

  function samplesHtml() {
    const episodes = (Store.getState().episodes || []).slice(0, 3);
    if (!episodes.length) return "";
    return '<div class="card bc-samples">' +
      '<div class="card-head"><div><div class="card-title">Contoh langsung pasien</div><div class="card-subtitle">Tarif sudah tercatat lengkap: kamar, tindakan medis, tindakan lain, lab, radiologi, dan obat. Klik kartu untuk melihat rincian serta perbandingan kelas.</div></div><span class="pill">' + U.icon("sparkles", 14) + episodes.length + " contoh</span></div>" +
      '<div class="card-body"><div class="bc-sample-grid">' +
      episodes.map(function (episode, index) { return sampleCard(episode, index); }).join("") +
      "</div></div></div>";
  }

  function sampleCard(episode, index) {
    const data = buildComparison(episode);
    const current = data.current;
    const targets = data.rows.filter(function (row) {
      return row.meta.key === "kelas2" || row.meta.key === "vip";
    });
    return '<button type="button" class="bc-sample" data-action="billing-compare-sample" data-episode="' + U.escapeAttr(episode.id) + '">' +
      '<span class="bc-sample-top"><span class="bc-sample-kicker">Contoh ' + (index + 1) + "</span>" +
      U.badge(current.label, "teal") + "</span>" +
      '<span class="bc-sample-patient"><strong>' + U.escapeHtml(episode.patient.name) + "</strong><span>" + U.escapeHtml(episode.patient.rm + " · " + episode.regNo) + "</span></span>" +
      '<span class="bc-sample-current"><span>Billing kelas saat ini</span><strong>' + U.currency(data.total) + "</strong></span>" +
      '<span class="bc-sample-breakdown">' +
      sampleCategories(data).map(function (group) {
        return '<span class="bc-sample-cat"><em>' + U.escapeHtml(group.label) + "</em><strong>" +
          (group.amount > 0 ? U.currency(group.amount) : "—") + "</strong></span>";
      }).join("") +
      "</span>" +
      '<span class="bc-sample-compare">' +
      targets.map(function (row) {
        return '<span class="bc-sample-row"><span>' + U.escapeHtml(row.meta.label) + "</span><strong>" + U.currency(row.total) +
          '</strong><em class="' + diffClass(row.diff) + '">' + signedCurrency(row.diff) + "</em></span>";
      }).join("") +
      "</span>" +
      '<span class="bc-sample-link">' + U.icon("arrowRight", 14) + "Lihat rincian</span></button>";
  }

  function dualCard(row, index, data, isTarget) {
    return '<div class="bc-dual-card ' + (isTarget ? "is-target" : "is-current") + '">' +
      '<div class="bc-dual-head"><span class="bc-dual-no">Billing ' + index + "</span>" +
      U.badge(row.meta.label, isTarget ? "violet" : "teal") + "</div>" +
      '<div class="bc-dual-title">' + (isTarget ? "Simulasi kelas pembanding" : "Billing aktual kelas saat ini") + "</div>" +
      '<div class="bc-dual-total"><span>Total billing</span><strong>' + U.currency(row.total) + "</strong></div>" +
      '<div class="bc-dual-lines">' +
      "<div><span>Tarif kamar</span><strong>" + U.currency(row.rate) + "/hari</strong></div>" +
      "<div><span>Lama rawat</span><strong>" + row.nights + " hari</strong></div>" +
      "<div><span>Akomodasi</span><strong>" + U.currency(row.accommodation) + "</strong></div>" +
      "<div><span>Tindakan, obat & penunjang</span><strong>" + U.currency(row.other) + "</strong></div>" +
      "</div>" +
      (isTarget ? '<div class="bc-dual-diff"><span>Selisih vs billing aktual</span><strong class="' + diffClass(row.diff) + '">' + signedCurrency(row.diff) + ' <em>' + signedPercent(row.diffPct) + "</em></strong></div>" : "") +
      '<div class="bc-dual-foot">' + U.icon("print", 12) + (isTarget ? "Dokumen 2 · simulasi kelas" : "Dokumen 1 · billing aktual") + "</div>" +
      "</div>";
  }

  function dualBillingHtml(data) {
    const ui = uiState();
    const target = targetRow(data, ui);
    if (!target || target.isCurrent) return "";
    const options = data.rows.filter(function (row) { return !row.isCurrent; }).map(function (row) {
      return '<option value="' + U.escapeAttr(row.meta.key) + '" ' + (row.meta.key === target.meta.key ? "selected" : "") + ">" + U.escapeHtml(row.meta.label) + "</option>";
    }).join("");
    return '<div class="card bc-dual">' +
      '<div class="card-head"><div><div class="card-title">Dua billing siap dicetak</div><div class="card-subtitle">Billing kelas saat ini dan simulasi kelas pembanding, misalnya Kelas I ke VIP.</div></div>' +
      '<div class="bc-dual-actions"><label class="bc-target-pick"><span>Bandingkan dengan</span><select class="select" data-action="billing-compare-target">' + options + "</select></label>" +
      '<button type="button" class="btn btn-sm btn-soft" data-action="billing-compare-print-open">' + U.icon("print", 14) + "Cetak 2 billing</button></div></div>" +
      '<div class="card-body"><div class="bc-dual-grid">' +
      dualCard(data.currentRow, 1, data, false) +
      '<div class="bc-dual-arrow">' + U.icon("arrowRight", 20) + "</div>" +
      dualCard(target, 2, data, true) +
      "</div>" +
      '<div class="bc-note">' + U.icon("info", 16) + '<span>Dua dokumen ini memakai identitas pasien dan rincian layanan yang sama. Dokumen 1 memakai tarif kelas saat ini, dokumen 2 memakai tarif kamar kelas pembanding. Keduanya dapat dicetak atau disimpan sebagai PDF.</span></div>' +
      "</div></div>";
  }

  function printToolbar(data, target) {
    const options = data.rows.filter(function (row) { return !row.isCurrent; }).map(function (row) {
      return '<option value="' + U.escapeAttr(row.meta.key) + '" ' + (row.meta.key === target.meta.key ? "selected" : "") + ">" + U.escapeHtml(row.meta.label) + "</option>";
    }).join("");
    return '<div class="fs-print-toolbar"><div class="fs-print-controls">' +
      '<label class="fs-print-date"><span>Billing 2</span><select class="bc-print-select" data-action="billing-compare-print-target">' + options + "</select></label>" +
      '<span class="fs-print-hint">' + U.icon("print", 14) + " 2 dokumen · gunakan “Save as PDF” untuk menyimpan</span>" +
      "</div></div>";
  }

  function printSheet(episode, data, row, index) {
    const meta = row.meta;
    const payerNames = (episode.guarantors || []).map(function (guarantor) {
      const payer = Store.payerById(guarantor.payerId);
      return payer ? payer.name : "";
    }).filter(Boolean).join(" + ");
    const items = data.items || [];
    return '<section class="fs-print-page bc-print-sheet">' +
      '<header class="bc-print-head">' +
      '<div class="bc-print-brand"><span class="bc-print-mark">SIMRS</span><div><strong>SIMRS · Multiple Penjamin CoB</strong><span>Rumah Sakit Simulasi · Bandung</span></div></div>' +
      '<div class="bc-print-doc"><strong>BILLING PASIEN RAWAT INAP</strong><span>Dokumen ' + index + " dari 2 · " + (row.isCurrent ? "Billing aktual" : "Simulasi kelas pembanding") + "</span></div>" +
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
        const isAccommodation = item.category === "Akomodasi";
        const itemName = isAccommodation ? "Akomodasi Rawat Inap" : item.name;
        const itemSub = isAccommodation ? "Akomodasi · tarif kamar " + meta.label : item.code + " · " + item.category;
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
      '<div class="bc-print-note">Dokumen ' + index + " dari 2. " + (row.isCurrent ? "Billing aktual sesuai kelas rawat inap pasien saat ini." : "Simulasi billing jika pasien dirawat pada kelas pembanding. Tidak mengubah billing episode.") + " Total billing aktual episode: " + U.currency(data.total) + ".</div>" +
      '<div class="fs-print-sign">' +
      "<div><span>Petugas Kasir / Verifikator</span><strong>&nbsp;</strong><em>(................................)</em></div>" +
      "<div><span>Penjamin / Asuransi</span><strong>&nbsp;</strong><em>(................................)</em></div>" +
      "</div>" +
      '<div class="fs-print-foot">Dicetak ' + U.escapeHtml(U.formatDateTime(U.nowISO())) + " &middot; Mini SIMRS · Billing Perbandingan</div>" +
      "</section>";
  }

  function printModalBody(episode, data) {
    const target = targetRow(data, uiState());
    return printToolbar(data, target) +
      '<div class="fs-print-preview">' +
      printSheet(episode, data, data.currentRow, 1) +
      printSheet(episode, data, target, 2) +
      "</div>";
  }

  function refreshPrintModal() {
    const episode = Store.getSelectedEpisode();
    if (!episode || !App.ui.modal) return;
    const data = buildComparison(episode);
    App.ui.modal.body = printModalBody(episode, data);
    C.renderModal();
    document.body.classList.add("fs-print-mode");
  }

  function openPrint() {
    const episode = Store.getSelectedEpisode();
    if (!episode) return;
    const data = buildComparison(episode);
    const target = targetRow(data, uiState());
    uiState().printTarget = target.meta.key;
    C.openModal({
      title: "Preview Cetak 2 Billing",
      subtitle: "Dua dokumen: billing kelas saat ini dan billing kelas pembanding.",
      size: "xl",
      body: printModalBody(episode, data),
      footer: '<button type="button" class="btn" data-action="close-modal">Tutup</button>' +
        '<button type="button" class="btn btn-primary" data-action="billing-compare-print">' + U.icon("print", 15) + "Cetak / Simpan PDF</button>"
    });
    document.body.classList.add("fs-print-mode");
  }

  function summaryHtml(data, rows) {
    const current = data.currentRow;
    const sorted = rows.slice().sort(function (a, b) { return a.total - b.total; });
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];
    const topDiff = highest.total - current.total;
    const topPct = current.total ? (topDiff / current.total) * 100 : 0;
    return '<div class="stat-strip bc-stats">' +
      '<div class="stat-card"><span>' + U.icon("receipt", 12) + "Billing kelas saat ini</span><strong>" + U.currency(current.total) +
      "</strong><small>" + U.escapeHtml(current.meta.label + " · " + data.nights + " hari · " + data.itemCount + " item") + "</small></div>" +
      '<div class="stat-card"><span>' + U.icon("arrowLeft", 12) + "Billing terendah</span><strong>" + U.currency(lowest.total) +
      "</strong><small>" + U.escapeHtml(lowest.meta.label + " · " + signedCurrency(lowest.total - current.total) + " dari kelas saat ini") + "</small></div>" +
      '<div class="stat-card amber"><span>' + U.icon("arrowRight", 12) + "Billing tertinggi</span><strong>" + U.currency(highest.total) +
      "</strong><small>" + U.escapeHtml(highest.meta.label + " · " + signedCurrency(highest.total - current.total) + " dari kelas saat ini") + "</small></div>" +
      '<div class="stat-card"><span>' + U.icon("coin", 12) + 'Selisih ke kelas tertinggi</span><strong class="' + diffClass(topDiff) + '">' + signedCurrency(topDiff) +
      "</strong><small>Setara " + U.escapeHtml(signedPercent(topPct)) + " dari billing saat ini</small></div>" +
      "</div>";
  }

  function comparisonTable(data, rows) {
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Perbandingan total billing per kelas</div><div class="card-subtitle">Akomodasi dihitung ulang sesuai tarif kamar tiap kelas. Layanan lain mengikuti tarif episode.</div></div>' +
      U.badge(data.nights + " hari rawat", "slate") + "</div>" +
      '<div class="table-wrap"><table class="data-table bc-table"><thead><tr>' +
      "<th>Kelas</th><th class=\"num\">Tarif kamar / hari</th><th class=\"num\">Hari</th><th class=\"num\">Akomodasi</th><th class=\"num\">Tindakan, obat &amp; penunjang</th><th class=\"num\">Total billing</th><th class=\"num\">Selisih vs kelas saat ini</th><th>Keterangan</th>" +
      "</tr></thead><tbody>" +
      rows.map(function (row) {
        const badge = row.isCurrent ?
          U.badge("Kelas saat ini", "teal") :
          U.badge(row.meta.roomRate > data.current.roomRate ? "Naik kelas" : "Turun kelas", row.meta.roomRate > data.current.roomRate ? "amber" : "blue");
        return '<tr class="' + (row.isCurrent ? "bc-row-current" : "") + '">' +
          '<td><span class="bc-class-cell"><strong>' + U.escapeHtml(row.meta.label) + '</strong><span>Golongan ' + U.escapeHtml(row.meta.golongan) + " · " + (row.isCurrent ? "tarif aktual " : "referensi ") + U.currency(row.isCurrent ? row.rate : row.meta.roomRate) + "/hari</span></span></td>" +
          '<td class="num">' + U.currency(row.rate) + "</td>" +
          '<td class="num">' + row.nights + "</td>" +
          '<td class="num">' + U.currency(row.accommodation) + "</td>" +
          '<td class="num">' + U.currency(row.other) + "</td>" +
          '<td class="num item-total">' + U.currency(row.total) + "</td>" +
          '<td class="num"><span class="' + diffClass(row.diff) + '">' + (row.isCurrent ? "—" : signedCurrency(row.diff)) + "</span>" +
          (row.isCurrent ? "" : '<span class="bc-cell-sub">' + signedPercent(row.diffPct) + "</span>") + "</td>" +
          "<td>" + badge + "</td></tr>";
      }).join("") +
      "</tbody></table></div>" +
      '<div class="table-footer"><div class="total"><span>Billing aktual episode</span><strong>' + U.currency(data.total) + "</strong></div>" +
      '<span class="text-xs muted">Nilai aktual tidak berubah oleh simulasi kelas.</span></div>' +
      "</div>";
  }

  function detailTable(data, rows) {
    const columns = detailColumns(data, rows);
    const header = '<th>Item &amp; kategori</th><th class="num">Qty</th>' + columns.map(function (meta) {
      return '<th class="num">' + U.escapeHtml(meta.short || meta.label) + (meta.key === data.current.key ? ' <span class="bc-th-current">saat ini</span>' : "") + "</th>";
    }).join("");
    const items = data.items || [];
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Rincian harga per item</div><div class="card-subtitle">Subtotal tiap item pada setiap kelas. Baris akomodasi berubah mengikuti tarif kamar.</div></div><span class="pill">' + U.icon("list", 14) + items.length + " item</span></div>" +
      '<div class="table-wrap"><table class="data-table bc-detail-table"><thead><tr>' + header + "</tr></thead><tbody>" +
      items.map(function (item) {
        return "<tr><td><span class=\"strong\">" + U.escapeHtml(item.name) + '</span><span class="sub">' + U.escapeHtml(item.code + " · " + item.category) + "</span></td>" +
          '<td class="num">' + U.escapeHtml(item.qty + " " + item.unit) + "</td>" +
          columns.map(function (meta) {
            const amount = itemAmount(item, meta, data);
            const unit = isAccommodation(item) && Number(item.qty || 0) > 0 ? Math.round(amount / Number(item.qty || 1)) : 0;
            return '<td class="num">' + U.currency(amount) +
              (isAccommodation(item) ? '<span class="bc-cell-sub">@ ' + U.currency(unit) + "/hari</span>" : "") + "</td>";
          }).join("") + "</tr>";
      }).join("") +
      "</tbody><tfoot><tr>" +
      '<td>Total</td><td class="num">' + data.nights + " hari</td>" +
      columns.map(function (meta) {
        const row = data.rows.find(function (entry) { return entry.meta.key === meta.key; });
        return '<td class="num">' + U.currency(row ? row.total : 0) + "</td>";
      }).join("") +
      "</tr></tfoot></table></div></div>";
  }

  function resultHtml(episode, data, rows) {
    if (!rows.length) {
      return '<div class="card">' + C.emptyState("filter", "Kelas tidak ditemukan", "Kombinasi Grup Tarif dan Golongan Kelas tidak menghasilkan kelas pembanding. Pilih Semua pada salah satu filter.", '<button class="btn btn-sm" data-action="billing-compare-reset">' + U.icon("refresh", 14) + "Reload filter</button>") + "</div>";
    }
    return summaryHtml(data, rows) +
      (data.hasAccommodation ? "" : '<div class="alert alert-amber mb-3">' + U.icon("alertTriangle", 19) + '<div><strong>Belum ada item akomodasi</strong><span class="text-sm">Episode ini belum memiliki item kamar/akomodasi, sehingga perbandingan antar kelas belum menunjukkan selisih tarif kamar.</span></div></div>') +
      dualBillingHtml(data) +
      '<div class="mt-3">' + comparisonTable(data, rows) + "</div>" +
      '<div class="mt-3">' + detailTable(data, rows) + "</div>" +
      '<div class="bc-note">' + U.icon("info", 16) + '<span>Perbedaan total billing berasal dari tarif kamar sesuai golongan kelas. Tarif tindakan, obat, dan penunjang mengikuti tarif yang tercatat pada episode. Angka ini adalah simulasi untuk kebutuhan verifikasi penjamin/asuransi, bukan dokumen klaim final.</span></div>';
  }

  function introHtml() {
    return '<div class="card"><div class="card-body">' +
      C.emptyState("coin", "Siap membandingkan billing", "Pilih nomor registrasi dan filter kelas, lalu klik Cek Billing Perbandingan untuk melihat total billing pasien pada setiap kelas.", '<button class="btn btn-amber" data-action="billing-compare-check">' + U.icon("search", 15) + "Cek Billing Perbandingan</button>") +
      "</div></div>";
  }

  Pages["billing-compare"] = function () {
    const episode = Store.getSelectedEpisode();
    const ui = uiState();
    if (!episode) {
      return C.pageHeader("Billing Perbandingan Pasien Rawat Inap", "Belum ada episode terpilih.", "", "Klaim & Keuangan") +
        '<div class="card">' + C.emptyState("receipt", "Tidak ada episode", "Buat episode rawat inap terlebih dahulu dari menu Pendaftaran.", '<button class="btn btn-primary" data-action="navigate" data-route="registration">Buka pendaftaran</button>') + "</div>";
    }
    if (!classList().length) {
      return C.pageHeader("Billing Perbandingan Pasien Rawat Inap", "Master kelas tarif belum tersedia.", "", "Klaim & Keuangan") +
        '<div class="card">' + C.emptyState("alertTriangle", "Master tarif kelas kosong", "Konfigurasi BILLING_CLASSES pada data awal belum termuat. Muat ulang aplikasi atau reset data demo.") + "</div>";
    }

    const data = buildComparison(episode);
    const rows = visibleRows(data, ui);

    return C.pageHeader(
      "Billing Perbandingan Pasien Rawat Inap",
      "Bandingkan total billing pasien pada kelas rawat inap yang berbeda. Cocok untuk asuransi yang ingin melihat total tagihan jika pasien dirawat di kelas II atau VIP.",
      '<button class="btn" data-action="navigate" data-route="billing">' + U.icon("receipt", 15) + "Billing aktual</button>" +
      '<button class="btn btn-soft" data-action="billing-compare-print-open">' + U.icon("print", 15) + "Cetak 2 billing</button>" +
      '<button class="btn" data-action="navigate" data-route="claims">' + U.icon("filecheck", 15) + "Buka klaim</button>",
      "Klaim & Keuangan"
    ) +
      samplesHtml() +
      contextCard(episode, data) +
      (ui.checked ? resultHtml(episode, data, rows) : introHtml());
  };

  function selectEpisode(id) {
    if (!Store.getEpisode(id)) return;
    Store.selectEpisode(id);
    uiState().checked = true;
    App.render();
  }

  function checkComparison() {
    const episode = Store.getSelectedEpisode();
    if (!episode) {
      C.toast("Pilih episode rawat inap terlebih dahulu.", "error", "Billing perbandingan");
      return;
    }
    if (!(episode.items || []).length) {
      C.toast("Episode belum memiliki item tarif untuk dibandingkan.", "warn", "Belum ada tarif");
      return;
    }
    const data = buildComparison(episode);
    const ui = uiState();
    ui.checked = true;
    App.render();
    const rows = visibleRows(data, ui);
    if (!rows.length) {
      C.toast("Filter tidak menghasilkan kelas pembanding. Pilih Semua pada Grup Tarif atau Golongan Kelas.", "warn", "Kelas tidak ditemukan");
      return;
    }
    const kelas2 = data.rows.find(function (row) { return row.meta.key === "kelas2"; });
    const vip = data.rows.find(function (row) { return row.meta.key === "vip"; });
    const parts = [];
    if (kelas2) parts.push("Kelas II " + U.currency(kelas2.total));
    if (vip) parts.push("VIP " + U.currency(vip.total));
    C.toast(episode.patient.name + ": " + parts.join(" · ") + ". Billing saat ini " + U.currency(data.total) + ".", "success", "Billing perbandingan siap");
  }

  function resetComparison() {
    const ui = uiState();
    ui.tarif = "all";
    ui.golongan = "all";
    ui.printTarget = "";
    ui.checked = false;
    App.render();
    C.toast("Filter dikembalikan ke semua kelas. Klik Cek Billing Perbandingan untuk menghitung ulang.", "info", "Reload selesai");
  }

  function handleAction(action, element, event) {
    if (event) event.preventDefault();
    if (action === "billing-compare-check") {
      checkComparison();
      return;
    }
    if (action === "billing-compare-reset") {
      resetComparison();
      return;
    }
    if (action === "billing-compare-sample") {
      selectEpisode(element.dataset.episode);
      return;
    }
    if (action === "billing-compare-open") {
      uiState().checked = true;
      App.navigate("billing-compare");
      return;
    }
    if (action === "billing-compare-print-open") {
      openPrint();
      return;
    }
    if (action === "billing-compare-print") {
      window.print();
    }
  }

  function handleChange(target) {
    const action = target.dataset.action;
    if (action === "billing-compare-episode") {
      if (Store.selectEpisode(target.value)) {
        App.ui.claimOrder = 1;
        uiState().checked = true;
        App.render();
      }
      return true;
    }
    if (action === "billing-compare-tarif") {
      const ui = uiState();
      ui.tarif = target.value || "all";
      ui.printTarget = ui.tarif === "all" ? "" : ui.tarif;
      App.render();
      return true;
    }
    if (action === "billing-compare-golongan") {
      uiState().golongan = target.value || "all";
      App.render();
      return true;
    }
    if (action === "billing-compare-target") {
      uiState().printTarget = target.value;
      App.render();
      return true;
    }
    if (action === "billing-compare-print-target") {
      uiState().printTarget = target.value;
      refreshPrintModal();
      return true;
    }
    return false;
  }

  App.billingCompare = {
    handleAction: handleAction,
    handleChange: handleChange
  };
  App.pages["billing-compare"] = Pages["billing-compare"];
})();
