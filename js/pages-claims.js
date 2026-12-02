(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  const Pages = {};
  App.pages = App.pages || {};
  App.modals = App.modals || {};

  function payerOf(episode, order) {
    return Store.getPayerForOrder(episode, order);
  }

  function claimOf(episode, order) {
    return Store.getClaim(episode, order);
  }

  function claimRequested(episode) {
    if (!App.ui.claimOrder) return 1;
    if (!claimOf(episode, App.ui.claimOrder)) return 1;
    return Number(App.ui.claimOrder);
  }

  function claimTabs(episode, activeOrder) {
    return '<div class="claim-tabs">' + episode.guarantors.map(function (guarantor) {
      const payer = Store.payerById(guarantor.payerId);
      const claim = claimOf(episode, guarantor.order);
      const status = U.claimStatus(claim ? claim.status : "not_started");
      return '<button type="button" class="claim-tab ' + (guarantor.order === activeOrder ? "active" : "") + '" data-action="claim-tab" data-order="' + guarantor.order + '">' +
        C.payerLogo(payer) +
        '<span class="copy"><strong>' + U.escapeHtml(payer.name) + "</strong><span>" + (guarantor.order === 1 ? "First Payor" : "Second Payor") + " · " + U.escapeHtml(status.label) + "</span></span>" +
        '<span class="tab-amount">' + (claim && Store.isClaimFinal(claim) ? U.currency(claim.approvedAmount) : U.currencyShort(claim ? claim.submittedAmount : 0)) + "</span>" +
        "</button>";
    }).join("") + "</div>";
  }

  function claimHeader(episode, order) {
    const payer = payerOf(episode, order);
    const guarantor = Store.getGuarantor(episode, order);
    const claim = claimOf(episode, order);
    const status = U.claimStatus(claim ? claim.status : "not_started");
    const isBpjs = payer && payer.kind === "bpjs";
    return '<div class="claim-header"><div class="claim-header-main">' + C.payerLogo(payer) +
      "<div><div class=\"flex items-center gap-2 flex-wrap\"><h2>" + U.escapeHtml(payer.name) + "</h2>" + U.badge(guarantor && guarantor.role === "first" ? "First Payor" : "Second Payor", "slate", false) + U.badge(status.label, status.tone) + "</div>" +
      "<p>" + (isBpjs ? "Klaim BPJS" : "Klaim penjamin") + " · " + U.escapeHtml(claim ? claim.id : "-") + " · " + U.escapeHtml(guarantor ? (guarantor.cobType ? "COB " + guarantor.cobType : "Single payor") : "") + "</p></div></div>" +
      '<div class="text-right"><span class="text-xs muted">Nilai disetujui</span><strong style="display:block;font-size:18px;color:var(--navy-900);margin-top:2px">' + U.currency(claim && Store.isClaimFinal(claim) ? claim.approvedAmount : 0) + '</strong><span class="text-xs muted">' + U.escapeHtml(claim && Store.isClaimFinal(claim) ? "final" : "belum final") + "</span></div></div>";
  }

  function amountGrid(episode, order) {
    const claim = claimOf(episode, order);
    const submitted = claim ? Number(claim.submittedAmount || 0) : 0;
    const approved = claim && Store.isClaimFinal(claim) ? Number(claim.approvedAmount || 0) : 0;
    const diff = Math.max(0, submitted - approved);
    return '<div class="claim-amount-grid">' +
      '<div class="claim-amount"><span>Nilai pengajuan</span><strong>' + U.currency(submitted) + "</strong></div>" +
      '<div class="claim-amount"><span>Nilai disetujui</span><strong>' + U.currency(approved) + "</strong></div>" +
      '<div class="claim-amount"><span>Selisih pengajuan</span><strong>' + U.currency(diff) + "</strong></div>" +
      "</div>";
  }

  function coddingBlock(episode) {
    const gate = Store.codingGate(episode);
    if (!gate.required || !gate.enforced || gate.ready) return "";
    if (!gate.canVerify) {
      return '<div class="alert alert-amber">' + U.icon("lock", 19) + '<div><strong>Koding BPJS menunggu tahap sebelumnya</strong><span class="text-sm">Selesaikan klaim penjamin pertama sampai final dan pastikan dua kuitansi sudah terbentuk. Setelah itu Coder memvalidasi koding BPJS.</span></div></div>';
    }
    return '<div class="alert alert-amber">' + U.icon("lock", 19) + "<div><strong>Koding BPJS belum tervalidasi</strong><span class=\"text-sm\">Klaim BPJS belum dapat diajukan. Minta Coder memvalidasi ICD-10/ICD-9 untuk tahap BPJS.</span></div></div>" +
      '<div class="mt-2"><button class="btn btn-sm btn-soft" data-action="switch-role-user" data-user="coder">' + U.icon("refresh", 14) + 'Beralih ke Coder · validasi koding BPJS</button></div>';
  }

  function previousClaimBlock(episode, order) {
    if (order <= 1) return "";
    const prev = claimOf(episode, order - 1);
    if (Store.isClaimFinal(prev)) return "";
    const payer = payerOf(episode, order - 1);
    return '<div class="alert alert-amber">' + U.icon("lock", 19) + "<div><strong>Menunggu penjamin sebelumnya</strong><span class=\"text-sm\">Klaim " + U.escapeHtml(payer ? payer.name : "penjamin 1") + " harus final dan dua kuitansi terbentuk sebelum klaim ini dimulai.</span></div></div>" +
      '<div class="mt-2"><button class="btn btn-sm btn-soft" data-action="claim-tab" data-order="' + (order - 1) + '">' + U.icon("arrowLeft", 14) + "Buka klaim penjamin 1</button></div>";
  }

  function roleHint(action, label) {
    if (Store.canDo(action)) return "";
    return '<span class="text-xs muted">' + U.icon("lock", 12) + " " + U.escapeHtml(label) + "</span>";
  }

  function workflowRows(episode, order, claim) {
    const payer = payerOf(episode, order);
    const isBpjs = payer && payer.kind === "bpjs";
    const scheme = Store.coordinationScheme(episode);
    const kapj = Store.kapjBreakdown(episode);
    const isKapjSupplement = Boolean(kapj && !isBpjs && order > 1);
    const final = Store.isClaimFinal(claim);
    let rows = [];
    if (isBpjs) {
      rows = [
        { title: "Validasi item eligible", desc: kapj ? "Referensi item episode untuk perhitungan KAPJ" : "Hanya item sisa yang belum dialokasikan", done: ["eligibility", "grouped", "submitted", "approved", "partial", "rejected"].indexOf(claim.status) !== -1, action: "open-bpjs-eligibility" },
        { title: "Bundle & grouper", desc: kapj ? "BPJS dihitung 75% tarif JKN sesuai KAPJ" : "Susun bundle dan hasilkan kode INA-CBG", done: ["grouped", "submitted", "approved", "partial", "rejected"].indexOf(claim.status) !== -1, action: "open-bpjs-group" },
        { title: "Kirim e-Klaim", desc: "Simpan nomor klaim dan status kirim", done: ["submitted", "approved", "partial", "rejected"].indexOf(claim.status) !== -1, action: "submit-eklaim" },
        { title: "Hasil persetujuan BPJS", desc: kapj ? "Catat 75% tarif JKN dan selisih asuransi" : "Catat nilai disetujui dan pending", done: final, action: "open-bpjs-approval" }
      ];
    } else {
      rows = [
        { title: "Ajukan klaim", desc: "Simpan nilai pengajuan dan referensi", done: claim.status !== "not_started", action: "open-submit-claim" },
        { title: isKapjSupplement ? "Verifikasi selisih KAPJ" : "Verifikasi & pemetaan item", desc: isKapjSupplement ? "Catat selisih biaya sesuai polis dan batas KAPJ" : "Tandai item dijamin dan tidak dijamin", done: final, action: "open-verify-claim" },
        { title: "Bentuk kuitansi", desc: isKapjSupplement ? "Kuitansi penjamin selisih" : "Kuitansi dijamin dan tidak dijamin", done: (episode.receipts || []).some(function (receipt) { return receipt.claimOrder === order; }), action: "" }
      ];
    }
    return '<div class="claim-workflow">' + rows.map(function (row, index) {
      const active = !row.done && (index === 0 || rows[index - 1].done);
      const cls = row.done ? "done" : active ? "active" : "";
      let btn = "";
      if (active && row.action) {
        const action = row.action;
        if (action === "submit-eklaim") {
          btn = '<button class="btn btn-sm btn-primary" data-action="submit-eklaim" ' + (Store.canDo("submit_eklaim") ? "" : "disabled") + ">" + U.icon("arrowRight", 14) + "Kirim e-Klaim</button>" + roleHint("submit_eklaim", "Verifikator/Admin");
        } else if (action === "open-bpjs-eligibility") {
          btn = '<button class="btn btn-sm btn-primary" data-action="focus-bpjs-eligibility">' + U.icon("check", 14) + "Validasi item" + "</button>" + roleHint("validate_bpjs_items", "Coder/Verifikator");
        } else {
          btn = '<button class="btn btn-sm btn-primary" data-action="' + action + '" data-order="' + order + '" ' + (Store.canDo(action === "open-submit-claim" ? "submit_claim" : action === "open-verify-claim" ? "verify_claim" : action === "open-bpjs-group" ? "run_grouper" : "approve_claim") ? "" : "disabled") + ">" + U.icon("arrowRight", 14) + U.escapeHtml(row.title) + "</button>";
        }
      }
      return '<div class="workflow-row ' + cls + '"><span class="workflow-index">' + (row.done ? U.icon("check", 11) : (index + 1)) + '</span><div class="workflow-copy"><strong>' + U.escapeHtml(row.title) + "</strong><p>" + U.escapeHtml(row.desc) + '</p><div class="workflow-action">' + btn + "</div></div></div>";
    }).join("") + "</div>";
  }

  function itemDecisionList(episode, claim, kind) {
    const scheme = Store.coordinationScheme(episode);
    if (kind === "other" && scheme && scheme.kapj && Number(claim.order) > 1) {
      return '<div class="alert alert-teal">' + U.icon("route", 18) + "<div><strong>Verifikasi berbasis selisih KAPJ</strong><span class=\"text-sm\">Nilai yang diakui asuransi tambahan dihitung dari selisih biaya, bukan pemetaan ulang item. Total item episode tetap menjadi referensi yang sama.</span></div></div>";
    }
    const items = (episode.items || []).filter(function (item) {
      if (kind === "bpjs") return claim.eligibilityItemIds.indexOf(item.id) !== -1;
      return claim.itemDecisions[item.id] === "covered";
    });
    if (!items.length) return '<div class="text-xs muted">Belum ada item dipetakan.</div>';
    return '<div class="item-check-list">' + items.map(function (item) {
      return '<div class="item-check"><span style="color:var(--teal-600)">' + U.icon("check", 13) + '</span><div class="copy"><strong>' + U.escapeHtml(item.name) + '</strong><span>' + U.escapeHtml(item.code + " · " + item.category) + '</span></div><span class="amount">' + U.currency(item.net) + "</span></div>";
    }).join("") + "</div>";
  }

  function receiptsForClaim(episode, order) {
    return (episode.receipts || []).filter(function (receipt) {
      return Number(receipt.claimOrder) === Number(order);
    });
  }

  function receiptPrintButton(receipt) {
    return '<div class="receipt-actions"><button type="button" class="btn btn-sm btn-soft" data-action="print-receipt" data-receipt="' + U.escapeAttr(receipt.id) + '">' + U.icon("print", 14) + "Cetak kuitansi</button></div>";
  }

  function claimReceiptsPanel(episode, order) {
    const receipts = receiptsForClaim(episode, order);
    if (!receipts.length) return "";
    const scheme = Store.coordinationScheme(episode);
    const isKapj = Boolean(scheme && scheme.kapj);
    const firstPayer = Store.getPayerForOrder(episode, 1);
    const secondPayer = Store.getPayerForOrder(episode, 2);
    return '<div class="card"><div class="card-head"><div><div class="card-title">Kuitansi terbentuk</div><div class="card-subtitle">' + receipts.length + " dokumen tagihan A� bukan bukti penerimaan kas</div></div>" + U.badge("Snapshot", "teal") + '</div><div class="card-body"><div class="receipt-grid">' + receipts.map(function (receipt) {
      const covered = receipt.type === "covered" || receipt.type === "bpjs";
      return '<div class="receipt ' + (covered ? (receipt.type === "bpjs" ? "bpjs" : "covered") : "rejected") + '"><div class="receipt-head"><strong>' + U.escapeHtml(receipt.label) + '</strong><span class="audit-id">' + U.escapeHtml(receipt.id) + '</span></div><div class="receipt-body"><div class="receipt-title">' + U.escapeHtml(receipt.title) + '</div><div class="receipt-sub">' + U.escapeHtml(receipt.subtitle) + '</div><div class="receipt-amount">' + U.currency(receipt.amount) + '</div><div class="receipt-note">' + U.escapeHtml(receipt.note) + '</div>' + receiptPrintButton(receipt) + '</div></div>';
    }).join("") + "</div>" +
      (order === 1 && secondPayer ? '<div class="alert alert-amber mt-3">' + U.icon("alertTriangle", 18) + "<div><strong>Langkah berikutnya</strong><span class=\"text-sm\">" + (isKapj ? "Hasil BPJS dan dua kuitansi sudah terbentuk. Koding BPJS tetap divalidasi, lalu asuransi tambahan memproses selisih biaya KAPJ sesuai polis." : "Hasil " + U.escapeHtml(firstPayer ? firstPayer.name : "penjamin pertama") + " dan dua kuitansi sudah terbentuk. Coder memvalidasi koding BPJS, lalu Verifikator memproses item sisa yang eligible di klaim penjamin kedua.") + "</span></div></div><div class=\"mt-2 flex gap-1 flex-wrap\"><button class=\"btn btn-sm btn-primary\" data-action=\"navigate\" data-route=\"billing\">" + U.icon("clipboard", 14) + "Buka billing & koding</button><button class=\"btn btn-sm\" data-action=\"claim-tab\" data-order=\"2\">" + U.icon("arrowRight", 14) + "Buka klaim " + U.escapeHtml(secondPayer ? secondPayer.name : "penjamin 2") + "</button></div>" : "") +
      "</div></div>";
  }

  function nonBpjsPanel(episode, order) {
    const claim = claimOf(episode, order);
    const payer = payerOf(episode, order);
    if (!claim) return "";
    const final = Store.isClaimFinal(claim);
    const scheme = Store.coordinationScheme(episode);
    const kapj = Store.kapjBreakdown(episode);
    const isKapjSupplement = Boolean(kapj && order > 1);
    const base = isKapjSupplement ? kapj.insuranceShare : U.sum(Store.availableItemsForClaim(episode, order), function (item) { return item.net; });
    return '<div class="claim-main">' +
      claimHeader(episode, order) +
      (order > 1 && !Store.isClaimFinal(claimOf(episode, order - 1)) ? previousClaimBlock(episode, order) : "") +
      '<div class="card"><div class="card-body">' + amountGrid(episode, order) + "</div></div>" +
      (isKapjSupplement ? '<div class="alert alert-teal mb-3">' + U.icon("route", 19) + "<div><strong>Penjamin selisih — KAPJ</strong><span class=\"text-sm\">Asuransi tambahan menanggung selisih biaya setelah pembayaran BPJS. Dasar selisih saat ini " + U.currency(base) + ", dengan batas " + U.currency(kapj.insuranceCap) + " (175% tarif JKN). Total tagihan RS maksimal " + U.currency(kapj.maxHospitalBill) + " (250% tarif JKN).</span></div></div>" : "") +
      '<div class="card"><div class="card-head"><div><div class="card-title">Tahapan klaim ' + U.escapeHtml(payer.name) + '</div><div class="card-subtitle">' + (order === 1 ? "First payor" : (isKapjSupplement ? "Penjamin selisih — KAPJ" : "Second payor")) + " · dasar klaim " + U.currency(base) + '</div></div>' + U.badge(final ? "Final" : "Berjalan", final ? "teal" : "amber") + "</div><div class=\"card-body\">" + workflowRows(episode, order, claim) + "</div></div>" +
      (final ? '<div class="card"><div class="card-head"><div><div class="card-title">Hasil verifikasi</div><div class="card-subtitle">Snapshot item yang diakui dan ditolak</div></div>' + U.badge(U.claimStatus(claim.status).label, U.claimStatus(claim.status).tone) + '</div><div class="card-body"><div class="form-grid"><div><div class="field-label mb-2">Item dijamin / diakui</div>' + itemDecisionList(episode, claim, "other") + '</div><div><div class="field-label mb-2">Catatan verifikasi</div><div class="alert">' + U.icon("info", 18) + "<div><span class=\"text-sm\">" + U.escapeHtml(claim.notes || "Tidak ada catatan tambahan.") + '</span><span class="text-xs muted" style="display:block;margin-top:3px">Ref: ' + U.escapeHtml(claim.reference || "-") + " · " + U.formatDateTime(claim.verifiedAt) + "</span></div></div>" + (claim.pendingAmount > 0 ? '<div class="alert alert-amber mt-2">' + U.icon("alertTriangle", 18) + "<div><strong>Nilai tidak diakui " + U.currency(claim.pendingAmount) + "</strong><span class=\"text-sm\">Menjadi kandidat penjamin berikutnya, bukan otomatis tanggungan pasien.</span></div></div>" : "") + "</div></div></div></div>" : "") +
      claimReceiptsPanel(episode, order) +
      "</div>";
  }

  function availableItemsForBpjs(episode, claim) {
    return Store.availableItemsForClaim(episode, claim.order);
  }

  function bpjsEligibilitySection(episode, order, claim) {
    const available = availableItemsForBpjs(episode, claim);
    const kapj = Store.kapjBreakdown(episode);
    const locked = ["grouped", "submitted", "approved", "partial", "rejected"].indexOf(claim.status) !== -1;
    if (!available.length) {
      return '<div class="alert alert-amber">' + U.icon("alertTriangle", 19) + "<div><strong>Tidak ada item sisa eligible</strong><span class=\"text-sm\">Seluruh item telah dialokasikan ke penjamin sebelumnya, atau belum ada item yang ditolak penjamin pertama. BPJS tidak dapat menerima item yang sama.</span></div></div>";
    }
    const selected = claim.eligibilityItemIds.length ? claim.eligibilityItemIds : available.map(function (item) { return item.id; });
    const base = U.sum(available.filter(function (item) { return selected.indexOf(item.id) !== -1; }), function (item) { return item.net; });
    return '<div class="alert ' + (kapj ? "alert-teal" : "alert-blue") + ' mb-3">' + U.icon(kapj ? "route" : "shield", 18) + "<div><strong>" + (kapj ? "KAPJ — item episode sebagai referensi" : "Sumber item: sisa penjamin sebelumnya") + '</strong><span class="text-sm">' + (kapj ? "Pada KAPJ, BPJS tetap penjamin pertama dan item tidak dialokasikan eksklusif ke salah satu penjamin. BPJS dihitung 75% tarif JKN; asuransi tambahan menanggung selisih sesuai polis." : "Hanya item yang tidak dijamin penjamin 1 dan eligible BPJS. Item yang sudah masuk klaim sebelumnya tidak dapat dipilih kembali.") + "</span></div></div>" +
      (locked ? '<div class="item-check-list">' + available.map(function (item) {
        const isSelected = claim.eligibilityItemIds.indexOf(item.id) !== -1;
        return '<div class="item-check"><span style="color:' + (isSelected ? "var(--teal-600)" : "var(--slate-300)") + '">' + U.icon(isSelected ? "check" : "x", 13) + '</span><div class="copy"><strong>' + U.escapeHtml(item.name) + '</strong><span>' + U.escapeHtml(item.code + " · " + item.category) + '</span></div><span class="amount">' + U.currency(item.net) + "</span></div>";
      }).join("") + "</div>" : '<form data-form="save-bpjs-eligibility"><input type="hidden" name="order" value="' + order + '"><div class="item-check-list" id="bpjs-eligible-list">' + available.map(function (item) {
        return '<label class="item-check"><input type="checkbox" name="eligibleItems" value="' + U.escapeAttr(item.id) + '" data-bpjs-eligible ' + (selected.indexOf(item.id) !== -1 ? "checked" : "") + '><span class="copy"><strong>' + U.escapeHtml(item.name) + '</strong><span>' + U.escapeHtml(item.code + " · " + item.category) + '</span></span><span class="amount">' + U.currency(item.net) + "</span></label>";
      }).join("") + "</div>" +
        '<div class="summary-list mt-3"><div class="summary-row"><span>Dasar eligible terpilih</span><strong id="bpjs-base-total">' + U.currency(base) + "</strong></div></div>" +
        '<div class="form-actions"><span class="text-xs muted" style="margin-right:auto">' + U.escapeHtml(Store.canDo("validate_bpjs_items") ? "Centang item yang memenuhi ketentuan BPJS." : "Hanya Coder/Verifikator yang dapat memvalidasi.") + '</span><button type="submit" class="btn btn-primary btn-sm" ' + (Store.canDo("validate_bpjs_items") ? "" : "disabled") + ">" + U.icon("check", 14) + "Simpan validasi item</button></div></form>");
  }

  function bpjsGrouperSection(episode, order, claim) {
    const base = Store.getClaimBase(episode, claim);
    const hasEligibility = claim.eligibilityItemIds.length > 0;
    const grouped = ["grouped", "submitted", "approved", "partial", "rejected"].indexOf(claim.status) !== -1;
    return '<div class="alert ' + (hasEligibility ? "alert-teal" : "alert-amber") + '">' + U.icon(hasEligibility ? "circleCheck" : "alertTriangle", 19) + "<div><strong>" + (hasEligibility ? "Validasi item tersimpan" : "Validasi item belum disimpan") + '</strong><span class="text-sm">' + (hasEligibility ? "Dasar bundle BPJS saat ini " + U.currency(base) + ". BPJS tidak wajib mengajukan seluruh dasar ini; nilai pengajuan dapat berbeda." : "Simpan minimal satu item eligible sebelum membuat bundle.") + "</span></div></div>" +
      (grouped ? '<div class="summary-list mt-3"><div class="summary-row"><span>Dasar bundle</span><strong>' + U.currency(claim.bundle.base) + "</strong></div><div class=\"summary-row\"><span>Kode grouper</span><strong class=\"mono\">" + U.escapeHtml(claim.bundle.grouperCode || "-") + '</strong></div><div class="summary-row"><span>Nilai pengajuan</span><strong>' + U.currency(claim.submittedAmount) + '</strong></div><div class="summary-row"><span>Status</span><strong>' + U.escapeHtml(U.claimStatus(claim.status).label) + "</strong></div></div>" : "") +
      '<div class="form-actions"><button class="btn btn-sm btn-primary" data-action="open-bpjs-group" data-order="' + order + '" ' + (hasEligibility && Store.canDo("run_grouper") ? "" : "disabled") + ">" + U.icon("activity", 14) + (grouped ? "Perbarui bundle & grouper" : "Bundle & jalankan grouper") + "</button>" + roleHint("run_grouper", "Coder/Verifikator") + "</div>";
  }

  function bpjsSubmitSection(episode, order, claim) {
    if (["grouped"].indexOf(claim.status) === -1) {
      return '<div class="alert alert-blue">' + U.icon("info", 19) + "<div><strong>Kirim setelah grouper</strong><span class=\"text-sm\">e-Klaim dapat dikirim setelah bundle dan grouper selesai.</span></div></div>";
    }
    return '<div class="alert alert-blue">' + U.icon("link", 19) + "<div><strong>Bundle siap dikirim</strong><span class=\"text-sm\">Grouper " + U.escapeHtml(claim.bundle.grouperCode || "-") + " · nilai " + U.currency(claim.bundle.grouperAmount) + ". Sistem otomatis memilih BPJS sebagai penjamin klaim CoB.</span></div></div>" +
      '<div class="form-actions"><button class="btn btn-sm btn-primary" data-action="submit-eklaim" data-order="' + order + '" ' + (Store.canDo("submit_eklaim") ? "" : "disabled") + ">" + U.icon("filecheck", 14) + "Kirim e-Klaim" + "</button>" + roleHint("submit_eklaim", "Verifikator/Admin") + "</div>";
  }

  function bpjsApprovalSection(episode, order, claim) {
    if (["submitted"].indexOf(claim.status) === -1) {
      if (Store.isClaimFinal(claim)) {
        return '<div class="alert alert-teal">' + U.icon("circleCheck", 19) + "<div><strong>Persetujuan final tersimpan</strong><span class=\"text-sm\">Disetujui " + U.currency(claim.approvedAmount) + " · pending " + U.currency(claim.pendingAmount) + " · referensi " + U.escapeHtml(claim.reference || "-") + ".</span></div></div>";
      }
      return '<div class="alert alert-blue">' + U.icon("info", 19) + "<div><strong>Menunggu e-Klaim</strong><span class=\"text-sm\">Hasil persetujuan BPJS dicatat setelah e-Klaim terkirim.</span></div></div>";
    }
    return '<div class="alert alert-amber">' + U.icon("clock", 19) + "<div><strong>e-Klaim terkirim</strong><span class=\"text-sm\">Nomor e-Klaim " + U.escapeHtml(claim.bundle.eklaimNo || "-") + ". Catat nilai yang disetujui BPJS. Nilai pending tidak otomatis menjadi tanggungan pasien.</span></div></div>" +
      '<div class="form-actions"><button class="btn btn-sm btn-primary" data-action="open-bpjs-approval" data-order="' + order + '" ' + (Store.canDo("approve_claim") ? "" : "disabled") + ">" + U.icon("check", 14) + "Input hasil BPJS" + "</button>" + roleHint("approve_claim", "Verifikator/Admin") + "</div>";
  }

  function bpjsPanel(episode, order) {
    const claim = claimOf(episode, order);
    const payer = payerOf(episode, order);
    if (!claim) return "";
    const final = Store.isClaimFinal(claim);
    const blocker = order > 1 && !Store.isClaimFinal(claimOf(episode, order - 1)) ? previousClaimBlock(episode, order) : coddingBlock(episode);
    if (blocker) {
      return '<div class="claim-main">' + claimHeader(episode, order) + blocker + "</div>";
    }
    const previousApproved = order > 1 && Store.isClaimFinal(claimOf(episode, order - 1)) ? Number(claimOf(episode, order - 1).approvedAmount || 0) : 0;
    const maxApprove = Math.min(claim.submittedAmount || 0, Math.max(0, Store.totalItems(episode) - previousApproved));
    const settlement = Store.getSettlement(episode);
    return '<div class="claim-main">' +
      claimHeader(episode, order) +
      '<div class="card"><div class="card-body">' + amountGrid(episode, order) +
      '<div class="summary-list mt-3"><div class="summary-row"><span>Dasar bundle BPJS</span><strong>' + U.currency(claim.status === "not_started" ? Store.getClaimBase(episode, claim) : claim.bundle.base) + "</strong></div><div class=\"summary-row\"><span>Nilai disetujui BPJS</span><strong>" + U.currency(final ? claim.approvedAmount : 0) + "</strong></div><div class=\"summary-row\"><span>Batas persetujuan (anti-overlap)</span><strong>" + U.currency(maxApprove) + "</strong></div></div></div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Validasi item BPJS</div><div class="card-subtitle">Hanya item sisa yang eligible</div></div>' + U.badge(final ? "Final" : "Berjalan", final ? "teal" : "blue") + '</div><div class="card-body" id="bpjs-eligibility-section">' + bpjsEligibilitySection(episode, order, claim) + "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Bundle & grouper</div><div class="card-subtitle">Buat dasar klaim dari item terpilih</div></div>' + U.badge(claim.bundle.grouperCode ? "Grouper" : "Belum", claim.bundle.grouperCode ? "violet" : "slate") + '</div><div class="card-body">' + bpjsGrouperSection(episode, order, claim) + "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">e-Klaim</div><div class="card-subtitle">Kirim bundle ke BPJS</div></div>' + U.badge(claim.bundle.eklaimNo ? "Terkirim" : "Belum", claim.bundle.eklaimNo ? "blue" : "slate") + '</div><div class="card-body">' + bpjsSubmitSection(episode, order, claim) + "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Hasil persetujuan</div><div class="card-subtitle">Nilai diakui dan selisih</div></div>' + U.badge(final ? U.claimStatus(claim.status).label : "Menunggu", final ? U.claimStatus(claim.status).tone : "slate") + '</div><div class="card-body">' + bpjsApprovalSection(episode, order, claim) + (final ? '<div class="divider"></div><div class="alert alert-amber">' + U.icon("alertTriangle", 19) + "<div><strong>Sisa belum terselesaikan</strong><span class=\"text-sm\">" + U.currency(settlement.unresolved) + " berstatus belum terselesaikan. Bukan otomatis menjadi tanggungan pasien. Tindak lanjut dilakukan di Kasir.</span></div></div><div class=\"mt-2\"><button class=\"btn btn-sm btn-soft\" data-action=\"navigate\" data-route=\"cashier\">" + U.icon("wallet", 14) + "Buka Kasir & tindak lanjut</button></div>" : "") + "</div></div>" +
      claimReceiptsPanel(episode, order) +
      "</div>";
  }

  Pages.claims = function () {
    const episode = Store.getSelectedEpisode();
    if (!episode) {
      return C.pageHeader("Klaim & verifikasi", "Belum ada episode terpilih.", "", "Klaim") + '<div class="card">' + C.emptyState("filecheck", "Tidak ada episode", "Pilih episode atau buat episode baru terlebih dahulu.") + "</div>";
    }
    const order = claimRequested(episode);
    const payer = payerOf(episode, order);
    const claim = claimOf(episode, order);
    const settlement = Store.getSettlement(episode);
    const isBpjs = payer && payer.kind === "bpjs";
    const hasSecond = Boolean(Store.getGuarantor(episode, 2));
    const codingGate = Store.codingGate(episode);
    const codingLabel = episode.coding.status === "verified" ? "Tervalidasi" : (codingGate.required && !codingGate.enforced ? "Opsional" : "Pending");
    const next = App.helpers.nextAction(episode);
    const scheme = Store.coordinationScheme(episode);
    const isKapj = Boolean(scheme && scheme.kapj);
    const flowText = episode.cobStatus === "single"
      ? "Tidak ada panel CoB. Klaim BPJS diproses langsung dari seluruh item sesuai ketentuan."
      : isKapj
        ? "KAPJ: BPJS menjadi penjamin pertama sebesar 75% tarif JKN. Asuransi kesehatan tambahan menanggung selisih biaya setelahnya sesuai polis dan batas 175% tarif JKN."
        : "Penjamin 1 diproses lebih dahulu. Setelah verifikasi, dua kuitansi terbentuk. Penjamin 2 hanya menerima item sisa yang eligible.";
    return C.pageHeader(
      "Klaim & verifikasi",
      "Proses pengajuan, pemetaan item, dua kuitansi, bundle BPJS, grouper, dan hasil persetujuan dalam satu tempat.",
      '<button class="btn" data-action="navigate" data-route="billing">' + U.icon("receipt", 15) + 'Billing</button><button class="btn btn-primary" data-action="navigate" data-route="cashier">' + U.icon("wallet", 15) + "Kasir</button>",
      "Episode " + episode.id
    ) +
      '<div class="alert ' + (isKapj ? "alert-teal" : "alert-blue") + ' mb-3">' + U.icon("route", 19) + "<div><strong>" + U.escapeHtml(episode.cobStatus === "single" ? "Alur single payor" : (isKapj ? "Alur KAPJ dua penjamin" : "Alur CoB dua penjamin")) + '</strong><span class="text-sm">' + flowText + " Total episode " + U.currency(settlement.total) + ".</span></div></div>" +
      claimTabs(episode, order) +
      '<div class="claim-layout">' +
      (isBpjs ? bpjsPanel(episode, order) : nonBpjsPanel(episode, order)) +
      '<aside class="claim-side">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Ringkasan episode</div><div class="card-subtitle">Satu total biaya</div></div>' + U.badge(hasSecond ? "CoB" : "Single", hasSecond ? "teal" : "slate") + '</div><div class="card-body"><div class="summary-list">' +
      '<div class="summary-row"><span>Total biaya RS</span><strong>' + U.currency(settlement.total) + "</strong></div>" +
      '<div class="summary-row"><span>Disetujui penjamin</span><strong>' + U.currency(settlement.approved) + "</strong></div>" +
      '<div class="summary-row"><span>Belum terselesaikan</span><strong style="color:var(--amber-700)">' + (settlement.finalized ? U.currency(settlement.unresolved) : "Menunggu klaim") + "</strong></div>" +
      '<div class="summary-row"><span>Koding BPJS</span><strong>' + U.escapeHtml(codingLabel) + "</strong></div>" +
      "</div>" + (next ? '<div class="divider"></div><div class="field-label mb-2">Langkah berikutnya</div><div class="alert">' + U.icon(next.icon, 18) + "<div><strong>" + U.escapeHtml(next.title) + "</strong><span class=\"text-sm\">" + U.escapeHtml(next.desc) + "</span></div></div>" : "") + "</div></div>" +
      C.coordinationSchemeCard(episode) +
      '<div class="card"><div class="card-head"><div><div class="card-title">Guardrail klaim</div><div class="card-subtitle">Aturan yang dijaga sistem</div></div>' + U.icon("shield", 17) + '</div><div class="card-body"><div class="task-list">' +
      guardrailItem("check", "Item tidak boleh dobel", "Item yang sudah dialokasikan tidak muncul lagi di penjamin berikutnya.") +
      guardrailItem("check", "Nilai pengajuan ≠ pembayaran", "Kuitansi adalah tagihan, bukan bukti dana diterima.") +
      guardrailItem("check", "BPJS tidak otomatis seluruh sisa", "Hanya item eligible dan hasil grouper yang menentukan.") +
      guardrailItem("alertTriangle", "Selisih bukan otomatis pasien", "Butuh keputusan eksplisit di modul Kasir.") +
      "</div></div></div>" +
      "</aside></div>";
  };

  function guardrailItem(iconName, title, desc) {
    return '<div class="task-item"><span class="task-icon">' + U.icon(iconName, 15) + '</span><div class="task-copy"><strong>' + U.escapeHtml(title) + '</strong><span>' + U.escapeHtml(desc) + '</span></div></div>';
  }

  App.modals.submitClaim = function (episode, order) {
    const payer = payerOf(episode, order);
    const scheme = Store.coordinationScheme(episode);
    const kapj = Store.kapjBreakdown(episode);
    const base = U.sum(Store.availableItemsForClaim(episode, order), function (item) { return item.net; });
    const amount = kapj && order > 1 ? kapj.insuranceShare : (order === 1 ? Store.totalItems(episode) : base);
    C.openModal({
      title: "Ajukan klaim ke " + payer.name,
      subtitle: "Simpan nilai pengajuan dan referensi dokumen. Nilai ini belum berarti disetujui.",
      body: '<form id="submit-claim-form" data-form="submit-claim"><input type="hidden" name="order" value="' + order + '">' +
        '<div class="alert alert-blue mb-3">' + U.icon("info", 18) + "<div><strong>Nilai pengajuan</strong><span class=\"text-sm\">Sistem menyarankan " + U.currency(amount) + " berdasarkan " + (kapj && order > 1 ? "selisih KAPJ setelah pembayaran BPJS" : order === 1 ? "total biaya episode" : "item sisa yang belum dialokasikan") + ". Nilai pengajuan tidak wajib full; isi nilai yang benar-benar diajukan ke penjamin.</span></div></div>" +
        '<div class="form-grid"><div class="form-group"><label class="field-label" for="submit-amount">Nilai pengajuan <span class="req">*</span></label><input class="input" id="submit-amount" name="amount" type="number" min="0" step="1000" value="' + amount + '" required></div><div class="form-group"><label class="field-label" for="submit-ref">Nomor referensi</label><input class="input" id="submit-ref" name="reference" value="' + U.escapeAttr(Store.nextReference("REF")) + '"></div><div class="form-group span-2"><label class="field-label" for="submit-notes">Catatan pengajuan</label><textarea class="textarea" id="submit-notes" name="notes" placeholder="Kelengkapan dokumen, tanggal pengiriman, dsb."></textarea></div></div></form>',
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="submit-claim-form" class="btn btn-primary">' + U.icon("filecheck", 15) + "Ajukan klaim</button>"
    });
  };

  App.modals.verifyClaim = function (episode, order) {
    const claim = claimOf(episode, order);
    const payer = payerOf(episode, order);
    const available = Store.availableItemsForClaim(episode, order);
    const kapj = Store.kapjBreakdown(episode);
    const isKapjSupplement = Boolean(kapj && order > 1 && payer.kind !== "bpjs");
    const suggestedApproved = isKapjSupplement
      ? kapj.insuranceShare
      : claim.order === 1 && payer.id === "jr" && Store.totalItems(episode) === 40000000
        ? 20000000
        : claim.order === 2
          ? U.sum(available, function (item) { return item.net; })
          : Number(claim.submittedAmount || 0);
    const maxApproved = isKapjSupplement
      ? Math.min(Number(claim.submittedAmount || 0), kapj.insuranceShare)
      : Number(claim.submittedAmount || 0);
    const defaultApproved = Math.min(maxApproved, Number(claim.approvedAmount || suggestedApproved || 0));
    const selected = available.filter(function (item) {
      if (claim.itemDecisions[item.id]) return claim.itemDecisions[item.id] === "covered";
      return claim.order === 1 ? Boolean(item.suggestedPrimary) : true;
    });
    const selectedTotal = isKapjSupplement ? kapj.insuranceShare : U.sum(selected, function (item) { return item.net; });
    const approved = claim.approvedAmount || defaultApproved;
    const mappingBlock = isKapjSupplement
      ? '<div class="alert alert-teal mt-3">' + U.icon("route", 18) + '<div><strong>Verifikasi berbasis selisih KAPJ</strong><span class="text-sm">Asuransi tambahan tidak mengambil alih item BPJS. Nilai yang disetujui adalah selisih biaya setelah pembayaran BPJS, dengan batas 175% tarif JKN. Item episode tetap menjadi referensi yang sama.</span></div></div><div class="summary-list mt-3"><div class="summary-row"><span>Total biaya RS</span><strong>' + U.currency(kapj.total) + '</strong></div><div class="summary-row"><span>Pembayaran BPJS (75% tarif JKN)</span><strong>' + U.currency(kapj.bpjsShare) + '</strong></div><div class="summary-row"><span>Selisih KAPJ disarankan</span><strong id="verify-selected-total">' + U.currency(selectedTotal) + '</strong></div><div class="summary-row"><span>Nilai disetujui diisi</span><strong id="verify-approved-display">' + U.currency(approved) + '</strong></div><div class="summary-row"><span>Selisih dengan usulan</span><strong id="verify-difference">' + U.currency(Math.abs(selectedTotal - approved)) + '</strong></div></div>'
      : '<div class="field-label mt-3 mb-2">Item yang dijamin / diakui</div><div class="item-check-list">' + available.map(function (item) {
        const checked = selected.some(function (selectedItem) { return selectedItem.id === item.id; });
        return '<label class="item-check"><input type="checkbox" name="coveredItems" value="' + U.escapeAttr(item.id) + '" data-claim-item-check ' + (checked ? "checked" : "") + '><span class="copy"><strong>' + U.escapeHtml(item.name) + '</strong><span>' + U.escapeHtml(item.code + " · " + item.category) + '</span></span><span class="amount">' + U.currency(item.net) + "</span></label>";
      }).join("") + "</div>" +
        '<div class="summary-list mt-3"><div class="summary-row"><span>Total item dicentang</span><strong id="verify-selected-total">' + U.currency(selectedTotal) + '</strong></div><div class="summary-row"><span>Nilai disetujui diisi</span><strong id="verify-approved-display">' + U.currency(approved) + '</strong></div><div class="summary-row"><span>Selisih pemetaan</span><strong id="verify-difference">' + U.currency(Math.abs(selectedTotal - approved)) + '</strong></div></div>';
    C.openModal({
      title: "Verifikasi klaim " + payer.name,
      subtitle: isKapjSupplement ? "Catat selisih biaya KAPJ sesuai polis dan batas 175% tarif JKN." : "Catat nilai disetujui dan petakan item yang dijamin. Nilai ditolak menjadi kandidat penjamin berikutnya.",
      size: "md",
      body: '<form id="verify-claim-form" data-form="save-claim-verification"><input type="hidden" name="order" value="' + order + '">' +
        '<div class="alert alert-amber mb-3">' + U.icon("alertTriangle", 18) + "<div><strong>Nilai hasil verifikasi</strong><span class=\"text-sm\">Nilai pengajuan " + U.currency(claim.submittedAmount) + ". Penjamin dapat menyetujui sebagian. Disetujui tidak boleh melebihi pengajuan" + (isKapjSupplement ? " atau batas selisih KAPJ " + U.currency(maxApproved) : "") + "; selisih dicatat sebagai pending, bukan otomatis pasien.</span></div></div>" +
        '<div class="form-grid"><div class="form-group"><label class="field-label" for="verify-approved">Nilai disetujui <span class="req">*</span></label><input class="input" id="verify-approved" name="approved" type="number" min="0" max="' + maxApproved + '" step="1000" value="' + approved + '" required data-verify-approved></div><div class="form-group"><label class="field-label" for="verify-ref">Referensi keputusan</label><input class="input" id="verify-ref" name="reference" value="' + U.escapeAttr(claim.reference || Store.nextReference("VER")) + '"></div></div>' +
        mappingBlock +
        '<div class="form-group mt-3"><label class="field-label" for="verify-notes">Catatan verifikasi</label><textarea class="textarea" id="verify-notes" name="notes" placeholder="Alasan item tidak dijamin, nomor dokumen, dsb.">' + U.escapeHtml(claim.notes || "") + "</textarea></div></form>",
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="verify-claim-form" class="btn btn-primary">' + U.icon("check", 15) + "Simpan hasil verifikasi</button>"
    });
  };

  App.modals.bpjsGroup = function (episode, order) {
    const claim = claimOf(episode, order);
    const base = Store.getClaimBase(episode, claim);
    const kapj = Store.kapjBreakdown(episode);
    const suggestedCode = "INA-CBG K-1-16-10";
    const amount = claim.submittedAmount || (kapj ? kapj.bpjsShare : base);
    C.openModal({
      title: "Bundle & grouper BPJS",
      subtitle: kapj ? "KAPJ: BPJS dihitung 75% tarif JKN, asuransi tambahan menanggung selisih." : "BPJS dipilih otomatis sebagai penjamin klaim sesuai urutan CoB.",
      size: "md",
      body: '<form id="bpjs-group-form" data-form="save-bpjs-group"><input type="hidden" name="order" value="' + order + '">' +
        '<div class="alert alert-blue mb-3">' + U.icon("shield", 19) + "<div><strong>Dasar bundle " + U.currency(base) + "</strong><span class=\"text-sm\">" + (kapj ? "KAPJ memakai tarif JKN sebagai dasar. BPJS sebesar 75% tarif JKN, asuransi tambahan menanggung selisih dengan batas 175% tarif JKN, dan tagihan RS maksimal 250% tarif JKN." : "Hanya item sisa eligible. Nilai pengajuan dapat berbeda dari dasar item; sistem tetap mencegah duplikasi item.") + "</span></div></div>" +
        (kapj ? '<div class="summary-list mb-3"><div class="summary-row"><span>Tarif JKN</span><strong>' + U.currency(kapj.jknTariff) + '</strong></div><div class="summary-row"><span>Pembayaran BPJS — 75%</span><strong>' + U.currency(kapj.bpjsShare) + '</strong></div><div class="summary-row"><span>Selisih asuransi — maks 175%</span><strong>' + U.currency(kapj.insuranceShare) + '</strong></div><div class="summary-row"><span>Batas tagihan RS — 250%</span><strong>' + U.currency(kapj.maxHospitalBill) + '</strong></div></div>' : "") +
        '<div class="form-grid"><div class="form-group"><label class="field-label" for="bpjs-base">Dasar bundle</label><input class="input" id="bpjs-base" value="' + U.currency(base) + '" disabled></div><div class="form-group"><label class="field-label" for="bpjs-grouper">Kode grouper</label><input class="input" id="bpjs-grouper" name="grouperCode" value="' + U.escapeAttr(claim.bundle.grouperCode || suggestedCode) + '"></div><div class="form-group"><label class="field-label" for="bpjs-grouper-amount">Nilai grouper</label><input class="input" id="bpjs-grouper-amount" name="grouperAmount" type="number" min="0" step="1000" value="' + (claim.bundle.grouperAmount || (kapj ? kapj.bpjsShare : base)) + '"></div><div class="form-group"><label class="field-label" for="bpjs-submitted">Nilai pengajuan BPJS <span class="req">*</span></label><input class="input" id="bpjs-submitted" name="submittedAmount" type="number" min="0" step="1000" value="' + amount + '" required></div><div class="form-group span-2"><label class="field-label" for="bpjs-notes">Catatan bundle</label><textarea class="textarea" id="bpjs-notes" name="notes" placeholder="Dokumen pendukung, catatan eligibility, dsb.">' + U.escapeHtml(claim.notes || "") + "</textarea></div></div>" +
        '<div class="alert alert-amber mt-3">' + U.icon("info", 18) + "<div><strong>Nilai pengajuan fleksibel</strong><span class=\"text-sm\">" + (kapj ? "Nilai 75% tarif JKN adalah ilustrasi KAPJ. Nilai final tetap mengikuti hasil verifikasi BPJS dan ketentuan polis asuransi tambahan." : "BPJS tidak wajib mengajukan seluruh sisa. Nilai 15 jt, kurang, atau lebih dari 20 jt dapat dicoba, tetapi persetujuan tetap dibatasi total episode agar tidak terjadi double allocation.") + "</span></div></div></form>",
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="bpjs-group-form" class="btn btn-primary">' + U.icon("activity", 15) + "Simpan bundle & grouper</button>"
    });
  };

  App.modals.bpjsApprove = function (episode, order) {
    const claim = claimOf(episode, order);
    const kapj = Store.kapjBreakdown(episode);
    const previous = order > 1 ? Store.getClaim(episode, order - 1) : null;
    const previousApproved = previous && Store.isClaimFinal(previous) ? Number(previous.approvedAmount || 0) : 0;
    const maxApproved = kapj
      ? Math.min(Number(claim.submittedAmount || 0), kapj.bpjsShare)
      : Math.min(claim.submittedAmount || 0, Math.max(0, Store.totalItems(episode) - previousApproved));
    const suggestedApproved = kapj
      ? kapj.bpjsShare
      : Store.totalItems(episode) === 40000000 && order === 2 && previousApproved === 20000000
        ? 15000000
        : claim.submittedAmount;
    const defaultApproved = Math.min(maxApproved, Number(claim.approvedAmount || suggestedApproved || 0));
    C.openModal({
      title: "Input hasil persetujuan BPJS",
      subtitle: kapj ? "KAPJ: BPJS sebesar 75% tarif JKN; selisih ditanggung asuransi tambahan." : "Nilai pengajuan, disetujui, pending, dan pembayaran aktual disimpan terpisah.",
      body: '<form id="bpjs-approve-form" data-form="save-bpjs-approval"><input type="hidden" name="order" value="' + order + '">' +
        '<div class="alert alert-amber mb-3">' + U.icon("alertTriangle", 19) + "<div><strong>Batas persetujuan " + U.currency(maxApproved) + "</strong><span class=\"text-sm\">" + (kapj ? "Pada KAPJ, BPJS membayar 75% tarif JKN sesuai hak kelas. Selisih biaya menjadi tanggungan asuransi tambahan sesuai polis dan batas 175% tarif JKN." : "BPJS tidak wajib menyetujui seluruh pengajuan. Selisih pengajuan menjadi pending/piutang klaim BPJS Kesehatan dan tidak otomatis menjadi tanggungan pasien.") + "</span></div></div>" +
        '<div class="summary-list mb-3"><div class="summary-row"><span>Nilai pengajuan BPJS</span><strong>' + U.currency(claim.submittedAmount) + '</strong></div><div class="summary-row"><span>Dasar bundle</span><strong>' + U.currency(claim.bundle.base) + '</strong></div>' + (kapj ? '<div class="summary-row"><span>Tarif JKN</span><strong>' + U.currency(kapj.jknTariff) + '</strong></div><div class="summary-row"><span>Porsi BPJS 75%</span><strong>' + U.currency(kapj.bpjsShare) + '</strong></div><div class="summary-row"><span>Selisih untuk asuransi</span><strong>' + U.currency(kapj.insuranceShare) + '</strong></div>' : '<div class="summary-row"><span>Sudah diakui penjamin sebelumnya</span><strong>' + U.currency(previousApproved) + "</strong></div>") + "</div>" +
        '<div class="form-grid"><div class="form-group"><label class="field-label" for="bpjs-approved">Nilai disetujui BPJS <span class="req">*</span></label><input class="input" id="bpjs-approved" name="approved" type="number" min="0" max="' + maxApproved + '" step="1000" value="' + defaultApproved + '" required></div><div class="form-group"><label class="field-label" for="bpjs-ref">Referensi hasil</label><input class="input" id="bpjs-ref" name="reference" value="' + U.escapeAttr(claim.reference || Store.nextReference("BPJS")) + '"></div><div class="form-group span-2"><label class="field-label" for="bpjs-pending-reason">Alasan selisih / pending</label><input class="input" id="bpjs-pending-reason" name="pendingReason" placeholder="Contoh: item tidak sesuai kriteria, menunggu dokumen, dispute."></div><div class="form-group span-2"><label class="field-label" for="bpjs-approve-notes">Catatan hasil</label><textarea class="textarea" id="bpjs-approve-notes" name="notes"></textarea></div></div></form>',
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="bpjs-approve-form" class="btn btn-primary">' + U.icon("check", 15) + "Simpan persetujuan</button>"
    });
  };

  App.modals.payment = function (episode) {
    const options = Store.paymentOptions(episode);
    if (!options.length) {
      C.toast("Tidak ada saldo piutang yang dapat dibayar saat ini.", "info", "Tidak ada tagihan");
      return;
    }
    const first = options[0];
    C.openModal({
      title: "Catat penerimaan pembayaran",
      subtitle: "Pembayaran aktual dicatat terpisah dari nilai pengajuan dan persetujuan.",
      body: '<form id="payment-form" data-form="save-payment"><div class="form-grid"><div class="form-group span-2"><label class="field-label" for="pay-source">Sumber pembayaran</label><select class="select" id="pay-source" name="source" data-payment-source>' + options.map(function (option) {
        return '<option value="' + option.key + '" data-outstanding="' + option.outstanding + '">' + U.escapeHtml(option.label + " · sisa " + U.currency(option.outstanding)) + "</option>";
      }).join("") + '</select></div><div class="form-group"><label class="field-label" for="pay-amount">Nominal diterima <span class="req">*</span></label><input class="input" id="pay-amount" name="amount" type="number" min="0" step="1000" value="' + first.outstanding + '" max="' + first.outstanding + '" required></div><div class="form-group"><label class="field-label" for="pay-date">Tanggal terima</label><input class="input" id="pay-date" name="paidAt" type="date" value="' + U.todayISO() + '"></div><div class="form-group"><label class="field-label" for="pay-method">Metode</label><select class="select" id="pay-method" name="method"><option>Transfer bank</option><option>Virtual account</option><option>Kliring</option><option>Tunai</option></select></div><div class="form-group"><label class="field-label" for="pay-ref">No. bukti / referensi</label><input class="input" id="pay-ref" name="reference" value="' + U.escapeAttr(Store.nextReference("TRX")) + '"></div><div class="form-group span-2"><label class="field-label" for="pay-notes">Catatan</label><input class="input" id="pay-notes" name="notes" placeholder="Opsional"></div></div>' +
        '<div class="alert alert-teal mt-3">' + U.icon("info", 18) + "<div><strong>Piutang akan berkurang</strong><span class=\"text-sm\">Jika pembayaran parsial, status menjadi dibayar sebagian. Episode belum lunas selama masih ada saldo atau selisih belum diputuskan.</span></div></div></form>",
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="payment-form" class="btn btn-primary">' + U.icon("wallet", 15) + "Simpan penerimaan</button>"
    });
  };

  App.modals.settlement = function (episode) {
    const settlement = Store.getSettlement(episode);
    const canFinal = Store.canDo("settlement_decision");
    const decision = episode.settlement.status || "open";
    C.openModal({
      title: "Tindak lanjut sisa belum terselesaikan",
      subtitle: "Selisih tidak boleh otomatis menjadi tanggungan pasien.",
      size: "md",
      body: '<form id="settlement-form" data-form="save-settlement">' +
        '<div class="alert alert-amber mb-3">' + U.icon("alertTriangle", 19) + "<div><strong>Selisih " + U.currency(settlement.gap) + "</strong><span class=\"text-sm\">Total RS " + U.currency(settlement.total) + " − nilai diakui " + U.currency(settlement.approved) + " = " + U.currency(settlement.gap) + ". Nilai ini belum menjadi kewajiban pasien sampai ada keputusan.</span></div></div>" +
        '<div class="form-grid"><div class="form-group span-2"><label class="field-label" for="settle-status">Keputusan status</label><select class="select" id="settle-status" name="status">' +
        '<option value="pending" ' + (decision === "pending" ? "selected" : "") + '>Pending — menunggu dokumen / klarifikasi</option>' +
        '<option value="dispute" ' + (decision === "dispute" ? "selected" : "") + '>Sanggahan / banding ke penjamin</option>' +
        '<option value="correction" ' + (decision === "correction" ? "selected" : "") + '>Koreksi klaim / pemetaan ulang</option>' +
        (canFinal ? '<option value="payer" ' + (decision === "payer" ? "selected" : "") + '>Ditanggung penjamin — tagihan susulan</option><option value="patient" ' + (decision === "patient" ? "selected" : "") + '>Tanggungan pasien — setelah otorisasi</option>' : "") +
        '</select><span class="field-help">' + (canFinal ? "Admin/Verifikator dapat menetapkan tanggungan penjamin atau pasien." : "Role Kasir dapat menandai pending, dispute, atau koreksi. Keputusan tanggungan akhir memerlukan Verifikator/Admin.") + "</span></div>" +
        (canFinal ? '<div class="form-group span-2"><label class="field-label" for="settle-target">Penjamin tujuan jika tagihan susulan</label><select class="select" id="settle-target" name="targetPayerId"><option value="">Pilih penjamin</option>' + episode.guarantors.map(function (guarantor) {
          const payer = Store.payerById(guarantor.payerId);
          return '<option value="' + payer.id + '" ' + (episode.settlement.targetPayerId === payer.id ? "selected" : "") + ">" + U.escapeHtml(payer.name) + "</option>";
        }).join("") + "</select></div>" : "") +
        '<div class="form-group span-2"><label class="field-label" for="settle-reason">Alasan / dasar keputusan <span class="req">*</span></label><textarea class="textarea" id="settle-reason" name="reason" required placeholder="Contoh: menunggu sanggahan, dokumen tambahan, keputusan manajemen.">' + U.escapeHtml(episode.settlement.reason || "") + "</textarea></div><div class=\"form-group span-2\"><label class=\"field-label\" for=\"settle-notes\">Catatan tindak lanjut</label><input class=\"input\" id=\"settle-notes\" name=\"notes\" value=\"" + U.escapeAttr(episode.settlement.notes || "") + '"></div></div></form>',
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="settlement-form" class="btn btn-primary">' + U.icon("check", 15) + "Simpan keputusan"
    });
  };

  function cashierPayerRows(episode) {
    return episode.guarantors.map(function (guarantor) {
      const payer = Store.payerById(guarantor.payerId);
      const claim = claimOf(episode, guarantor.order);
      const finalized = claim && Store.isClaimFinal(claim);
      const submitted = claim ? Number(claim.submittedAmount || 0) : 0;
      const approved = finalized ? Number(claim.approvedAmount || 0) : 0;
      const pending = finalized ? Math.max(0, submitted - approved) : 0;
      const paid = Store.paidForClaim(episode, guarantor.order);
      const outstanding = Math.max(0, approved - paid);
      return '<div class="receivable-row"><div class="receivable-name">' + C.payerLogo(payer) + "<div><strong>" + U.escapeHtml(payer.name) + "</strong><span>" + (guarantor.order === 1 ? "First payor" : "Second payor") + " · " + U.escapeHtml(U.claimStatus(claim ? claim.status : "not_started").label) + "</span></div></div>" +
        '<div class="receivable-amount"><span>Disetujui</span><strong>' + U.currency(approved) + "</strong></div>" +
        '<div class="receivable-amount"><span>Diterima</span><strong>' + U.currency(paid) + "</strong></div>" +
        '<div class="receivable-amount"><span>Piutang disetujui</span><strong style="color:' + (outstanding > 0 ? "var(--amber-700)" : "var(--teal-700)") + '">' + U.currency(outstanding) + "</strong></div></div>" +
        (pending > 0 ? '<div class="receivable-pending-row">' + U.icon("clock", 14) + '<div><strong>' + U.escapeHtml(payer.kind === "bpjs" ? "Piutang BPJS Kesehatan" : "Klaim belum diakui penjamin") + '</strong><span>' + (payer.kind === "bpjs" ? "Sisa pengajuan " : "Pengajuan ") + U.currency(submitted) + ' - disetujui ' + U.currency(approved) + ' = ' + U.currency(pending) + (payer.kind === "bpjs" ? '. Tersimpan sebagai piutang BPJS Kesehatan; tidak otomatis menjadi tanggungan pasien.' : '. Belum otomatis menjadi tanggungan pasien.') + '</span></div><div class="amount">' + U.currency(pending) + "</div></div>" : "");
    }).join("");
  }

  function paymentHistory(episode) {
    const payments = U.sortBy(episode.payments || [], function (payment) { return payment.paidAt + payment.id; }, "desc");
    if (!payments.length) {
      return '<div class="empty-state" style="min-height:150px"><div class="empty-icon">' + U.icon("wallet", 21) + "</div><h3>Belum ada penerimaan</h3><p>Pembayaran aktual dari penjamin atau pasien akan tampil di sini.</p></div>";
    }
    return '<div class="payment-history">' + payments.map(function (payment) {
      return '<div class="payment-row"><span class="icon-wrap">' + U.icon(payment.type === "patient" ? "users" : "wallet", 15) + '</span><div class="copy"><strong>' + U.escapeHtml(payment.label) + "</strong><span>" + U.formatDate(payment.paidAt) + " · " + U.escapeHtml(payment.method) + " · " + U.escapeHtml(payment.reference || "-") + '</span></div><div class="amount">+' + U.currency(payment.amount) + "</div></div>";
    }).join("") + "</div>";
  }

  function bpjsReceivableCard(episode, settlement) {
    const bpjsClaim = (episode.claims || []).find(function (claim) {
      const payer = Store.payerById(claim.payerId);
      return payer && payer.kind === "bpjs";
    });
    if (!bpjsClaim || !Store.isClaimFinal(bpjsClaim)) return "";
    const payer = Store.payerById(bpjsClaim.payerId);
    const submitted = Number(bpjsClaim.submittedAmount || 0);
    const approved = Number(bpjsClaim.approvedAmount || 0);
    const pending = Math.max(0, submitted - approved);
    const paid = Store.paidForClaim(episode, bpjsClaim.order);
    const approvedOutstanding = Math.max(0, approved - paid);
    const claimReceivable = pending + approvedOutstanding;
    const bpjsReceipt = (episode.receipts || []).filter(function (receipt) {
      return Number(receipt.claimOrder) === Number(bpjsClaim.order) && receipt.type === "bpjs";
    }).slice(-1)[0];
    const target = settlement.decision === "payer" ? Store.payerById(episode.settlement.targetPayerId) : null;
    const pendingReason = bpjsClaim.pendingReason ? '<div class="text-xs muted mt-2">Alasan pending: ' + U.escapeHtml(bpjsClaim.pendingReason) + '</div>' : "";
    let outcome = "Sisa episode " + U.currency(settlement.gap) + " belum tertutup dan dicatat sebagai piutang BPJS Kesehatan. Nilai ini tidak otomatis menjadi tanggungan pasien.";
    if (settlement.gap <= 0) outcome = "Seluruh biaya episode telah diakui penjamin.";
    else if (settlement.decision === "patient") outcome = "Sisa episode " + U.currency(settlement.gap) + " telah ditetapkan sebagai tanggungan pasien melalui keputusan eksplisit.";
    else if (settlement.decision === "payer") outcome = "Sisa episode " + U.currency(settlement.gap) + " telah ditetapkan sebagai tagihan susulan ke " + (target ? target.name : "penjamin") + ".";
    return '<div class="card"><div class="card-head"><div><div class="card-title">Piutang BPJS Kesehatan</div><div class="card-subtitle">Sisa tidak diakui dan tagihan disetujui</div></div><span class="pill">' + U.icon("wallet", 14) + U.currency(pending) + '</span></div><div class="card-body"><div class="summary-list">' +
      '<div class="summary-row"><span>Nilai diajukan ' + U.escapeHtml(payer.name) + '</span><strong>' + U.currency(submitted) + '</strong></div>' +
      '<div class="summary-row"><span>Disetujui BPJS</span><strong>' + U.currency(approved) + '</strong></div>' +
      '<div class="summary-row"><span>Piutang BPJS Kesehatan (sisa tidak diakui)</span><strong style="color:var(--amber-700)">' + U.currency(pending) + '</strong></div>' +
      '<div class="summary-row"><span>Disetujui belum diterima</span><strong style="color:var(--amber-700)">' + U.currency(approvedOutstanding) + '</strong></div>' +
      '<div class="summary-row"><span>Total kewajiban BPJS</span><strong style="color:var(--amber-700)">' + U.currency(claimReceivable) + '</strong></div>' +
      '<div class="summary-row"><span>Sisa episode belum tertutup</span><strong style="color:' + (settlement.gap > 0 ? "var(--amber-700)" : "var(--teal-700)") + '">' + U.currency(settlement.gap) + '</strong></div>' +
      '</div><div class="alert alert-amber mt-3">' + U.icon("alertTriangle", 18) + '<div><strong>Piutang BPJS Kesehatan</strong><span class="text-sm">' + U.escapeHtml(outcome) + '</span></div></div>' +
      '<div class="text-xs muted mt-2">Sisa tidak diakui disimpan sebagai piutang BPJS Kesehatan. Nilai disetujui yang belum diterima dicatat terpisah dari pembayaran aktual.</div>' + pendingReason +
      '<div class="flex gap-1 mt-2 flex-wrap"><button class="btn btn-sm btn-amber" data-action="open-settlement">' + U.icon("alertTriangle", 14) + 'Tindak lanjut selisih</button>' +
      (bpjsReceipt ? '<button class="btn btn-sm" data-action="print-receipt" data-receipt="' + U.escapeAttr(bpjsReceipt.id) + '">' + U.icon("print", 14) + 'Cetak kuitansi BPJS</button>' : '') +
      '</div></div></div>';
  }

  function cashierStatusCard(episode, settlement) {
    if (!settlement.finalized) {
      return '<div class="unresolved-box"><div class="label">' + U.icon("clock", 13) + "Menunggu klaim</div><div class=\"amount\">" + U.currency(settlement.gap) + "</div><p>Selisih sementara belum final. Selesaikan seluruh klaim penjamin sebelum menetapkan tindak lanjut.</p><div class=\"formula\">Total RS " + U.currency(settlement.total) + " − disetujui " + U.currency(settlement.approved) + " = " + U.currency(settlement.gap) + "</div></div>";
    }
    if (settlement.decision === "patient") {
      return '<div class="unresolved-box red"><div class="label">' + U.icon("users", 13) + "Tanggungan pasien</div><div class=\"amount\">" + U.currency(settlement.patient) + "</div><p>Keputusan eksplisit telah dicatat. Nilai ini menjadi tagihan pasien terpisah dan dapat dibayar di kasir.</p><div class=\"formula\">Keputusan: " + U.escapeHtml(episode.settlement.reason || "-") + "</div>" + (settlement.patientReceivable > 0 ? '<div class="mt-2"><button class="btn btn-sm btn-primary" data-action="open-payment">' + U.icon("wallet", 14) + "Catat pembayaran pasien</button></div>" : "") + "</div>";
    }
    if (settlement.decision === "payer") {
      const target = Store.payerById(episode.settlement.targetPayerId);
      return '<div class="unresolved-box"><div class="label">' + U.icon("building", 13) + "Tagihan susulan penjamin</div><div class=\"amount\">" + U.currency(settlement.followup) + "</div><p>Selisih ditetapkan sebagai tagihan susulan ke " + U.escapeHtml(target ? target.name : "penjamin") + ". Bukan tanggungan pasien.</p><div class=\"formula\">Keputusan: " + U.escapeHtml(episode.settlement.reason || "-") + "</div>" + (settlement.followupReceivable > 0 ? '<div class="mt-2"><button class="btn btn-sm btn-primary" data-action="open-payment">' + U.icon("wallet", 14) + "Catat penerimaan susulan</button></div>" : "") + "</div>";
    }
    if (settlement.unresolved > 0) {
      return '<div class="unresolved-box"><div class="label">' + U.icon("alertTriangle", 13) + "Belum terselesaikan</div><div class=\"amount\">" + U.currency(settlement.unresolved) + "</div><p>Status: " + U.escapeHtml(settlement.decision) + ". Nilai ini <strong>tidak otomatis</strong> menjadi tanggungan pasien. Pilih tindak lanjut agar memiliki status akhir.</p><div class=\"formula\">Total " + U.currency(settlement.total) + " − P1 " + U.currency(Store.approvedTotal({ claims: [Store.getClaim(episode, 1)].filter(Boolean) })) + " − P2 " + U.currency(Store.approvedTotal({ claims: [Store.getClaim(episode, 2)].filter(Boolean) })) + " = " + U.currency(settlement.gap) + "</div>" +
        '<div class="flex gap-1 mt-2 flex-wrap"><button class="btn btn-sm btn-amber" data-action="open-settlement">' + U.icon("alertTriangle", 14) + 'Tindak lanjut selisih</button><button class="btn btn-sm" data-action="navigate" data-route="audit">Lihat audit</button></div></div>';
    }
    return '<div class="card"><div class="card-body"><div class="flex items-center gap-2">' + U.icon("circleCheck", 22) + "<div><strong style=\"color:var(--teal-700)\">Tidak ada selisih terbuka</strong><p class=\"text-sm muted mt-1\">Seluruh nilai telah dialokasikan atau diputuskan.</p></div></div></div></div>";
  }

  Pages.cashier = function () {
    const episode = Store.getSelectedEpisode();
    if (!episode) {
      return C.pageHeader("Kasir & rekonsiliasi", "Belum ada episode terpilih.", "", "Keuangan") + '<div class="card">' + C.emptyState("wallet", "Tidak ada episode", "Pilih episode untuk melihat saldo.") + "</div>";
    }
    const settlement = Store.getSettlement(episode);
    const options = Store.paymentOptions(episode);
    const claim1 = Store.getClaim(episode, 1);
    const claim2 = Store.getClaim(episode, 2);
    const canSettle = Store.canDo("settlement_decision") || Store.canDo("settlement_note");
    return C.pageHeader(
      "Kasir & rekonsiliasi",
      "satu billing episode dengan saldo per penjamin, penerimaan aktual, dan status selisih yang belum terselesaikan.",
      '<button class="btn" data-action="navigate" data-route="billing">' + U.icon("receipt", 15) + 'Lihat kuitansi</button><button class="btn btn-primary" data-action="open-payment" ' + (options.length ? "" : "disabled") + ">" + U.icon("wallet", 15) + "Catat penerimaan</button>",
      "Kasir episode " + episode.id
    ) +
      '<div class="stat-strip">' +
      '<div class="stat-card"><span>' + U.icon("receipt", 12) + "Total biaya RS</span><strong>" + U.currency(settlement.total) + "</strong><small>Satu episode</small></div>" +
      '<div class="stat-card"><span>' + U.icon("circleCheck", 12) + "Nilai diakui</span><strong>" + U.currency(settlement.approved) + "</strong><small>P1 + P2</small></div>" +
      '<div class="stat-card"><span>' + U.icon("wallet", 12) + "Dana diterima</span><strong>" + U.currency(U.sum(episode.payments || [], function (payment) { return payment.amount; })) + "</strong><small>" + (episode.payments || []).length + " transaksi</small></div>" +
      '<div class="stat-card ' + (settlement.unresolved > 0 ? "amber" : "") + '"><span>' + U.icon("alertTriangle", 12) + "Belum terselesaikan</span><strong>" + (settlement.finalized ? U.currency(settlement.unresolved) : "Belum final") + "</strong><small>" + (settlement.finalized ? "Bukan otomatis pasien" : "Tunggu klaim final") + "</small></div>" +
      "</div>" +
      '<div class="cashier-layout">' +
      '<div class="side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Piutang per penjamin</div><div class="card-subtitle">Nilai disetujui vs dana aktual</div></div><span class="pill">' + U.icon("wallet", 14) + U.currency(settlement.claimReceivable) + "</span></div><div class=\"card-body\"><div class=\"receivable-row\"><div class=\"receivable-name\"><span class=\"payer-logo\" style=\"background:var(--navy-800)\">RS</span><div><strong>Total tagihan episode</strong><span>" + U.escapeHtml(episode.id) + "</span></div></div><div class=\"receivable-amount\"><span>Total</span><strong>" + U.currency(settlement.total) + "</strong></div><div class=\"receivable-amount\"><span>Diakui</span><strong>" + U.currency(settlement.approved) + "</strong></div><div class=\"receivable-amount\"><span>Piutang</span><strong>" + U.currency(settlement.claimReceivable) + "</strong></div></div>" + cashierPayerRows(episode) + "</div></div>" +
      bpjsReceivableCard(episode, settlement) +
      C.documentBreakdown(episode) +
      '<div class="card"><div class="card-head"><div><div class="card-title">Riwayat penerimaan</div><div class="card-subtitle">Dana aktual yang sudah masuk</div></div><span class="pill">' + (episode.payments || []).length + " transaksi</span></div><div class=\"card-body\">" + paymentHistory(episode) + "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Kuitansi episode</div><div class="card-subtitle">Tagihan per penjamin — bukan bukti bayar</div></div>' + U.badge((episode.receipts || []).length + " dokumen", "teal") + '</div><div class="card-body">' + ((episode.receipts || []).length ? '<div class="receipt-grid">' + episode.receipts.map(function (receipt) {
        return '<div class="receipt ' + (receipt.type === "rejected" ? "rejected" : receipt.type === "bpjs" ? "bpjs" : "covered") + '"><div class="receipt-head"><strong>' + U.escapeHtml(receipt.label) + '</strong><span class="audit-id">' + U.escapeHtml(receipt.id) + '</span></div><div class="receipt-body"><div class="receipt-amount">' + U.currency(receipt.amount) + '</div><div class="receipt-note">' + U.escapeHtml(receipt.note) + "</div>" + receiptPrintButton(receipt) + "</div></div>";
      }).join("") + "</div>" : '<div class="text-xs muted">Belum ada kuitansi. Kuitansi dibentuk dari verifikasi klaim.</div>') + "</div></div>" +
      "</div>" +
      '<aside class="side-stack">' +
      cashierStatusCard(episode, settlement) +
      '<div class="card"><div class="card-head"><div><div class="card-title">Kontrol penyelesaian</div><div class="card-subtitle">Syarat sebelum episode ditutup</div></div>' + U.badge(settlement.canClose ? "Siap" : "Belum", settlement.canClose ? "teal" : "amber") + '</div><div class="card-body"><div class="task-list">' +
      closeCondition("Semua klaim final", settlement.finalized) +
      closeCondition("Tidak ada selisih terbuka", settlement.unresolved === 0) +
      closeCondition("Seluruh piutang diterima", settlement.totalReceivable === 0) +
      closeCondition("Keputusan selisih tercatat", settlement.decision !== "open" || settlement.gap === 0) +
      '</div><div class="divider"></div><button class="btn btn-primary btn-block" data-action="close-episode" ' + (settlement.canClose && Store.canDo("close_episode") ? "" : "disabled") + ">" + U.icon("check", 15) + "Tutup episode" + "</button>" + (!settlement.canClose ? '<p class="text-xs muted mt-2">Episode belum dapat ditutup selama masih ada saldo atau selisih tanpa status akhir.</p>' : "") + "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Status klaim</div><div class="card-subtitle">Snapshot nilai per penjamin</div></div>' + U.icon("filecheck", 17) + '</div><div class="card-body"><div class="summary-list">' +
      claimSummaryRow(episode, 1, claim1) + (Store.getGuarantor(episode, 2) ? claimSummaryRow(episode, 2, claim2) : "") +
      '<div class="summary-row"><span>Pembayaran pasien</span><strong>' + U.currency(Store.paidForPatient(episode)) + "</strong></div>" +
      '<div class="summary-row"><span>Total diterima</span><strong>' + U.currency(U.sum(episode.payments || [], function (payment) { return payment.amount; })) + "</strong></div></div>" +
      (canSettle ? '<div class="mt-3"><button class="btn btn-soft btn-block btn-sm" data-action="open-settlement">' + U.icon("alertTriangle", 14) + "Tindak lanjut selisih" + "</button></div>" : "") + "</div></div>" +
      "</aside></div>";
  };

  function closeCondition(label, pass) {
    return '<div class="task-item"><span class="task-icon ' + (pass ? "" : "amber") + '">' + U.icon(pass ? "check" : "clock", 14) + '</span><div class="task-copy"><strong>' + U.escapeHtml(label) + '</strong><span>' + (pass ? "Terpenuhi" : "Belum terpenuhi") + "</span></div></div>";
  }

  function claimSummaryRow(episode, order, claim) {
    const payer = Store.getPayerForOrder(episode, order);
    return '<div class="summary-row"><span>' + U.escapeHtml(payer ? payer.name : "Penjamin " + order) + '</span><strong>' + U.escapeHtml(claim ? U.claimStatus(claim.status).label : "Belum") + " · " + U.currency(claim && Store.isClaimFinal(claim) ? claim.approvedAmount : 0) + "</strong></div>";
  }

  App.pages.claims = Pages.claims;
  App.pages.cashier = Pages.cashier;
})();
