(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  const DEFAULT_ROUTE = "dashboard";

  App.ui = App.ui || {};
  App.ui.claimOrder = 1;
  App.ui.auditFilter = "all";
  App.ui.auditSearch = "";
  App.ui.sidebarOpen = false;
  let lastRoute = "";

  function parseHash() {
    const raw = (window.location.hash || "").replace(/^#\/?/, "");
    const parts = raw.split("?");
    const route = parts[0] || DEFAULT_ROUTE;
    const params = new URLSearchParams(parts[1] || "");
    return { route: route, params: params };
  }

  function navigate(route, options) {
    const params = new URLSearchParams();
    if (options && options.order) params.set("order", options.order);
    const query = params.toString();
    const target = "#/" + route + (query ? "?" + query : "");
    if (options && options.order) App.ui.claimOrder = Number(options.order);
    if (window.location.hash === target) {
      render();
    } else {
      window.location.hash = target;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function render() {
    const app = document.getElementById("app");
    if (!app) return;
    const user = Store.currentUser();
    if (!user) {
      App.ui.modal = null;
      document.body.classList.remove("modal-open");
      const modalRoot = document.getElementById("modal-root");
      if (modalRoot) modalRoot.innerHTML = "";
      app.innerHTML = C.loginPage();
      lastRoute = "login";
      return;
    }

    const parsed = parseHash();
    let route = parsed.route;
    if (!App.pages[route]) route = "dashboard";
    if (parsed.params.get("order")) {
      App.ui.claimOrder = Number(parsed.params.get("order"));
    }
    if (route !== "claims") {
      App.ui.claimOrder = App.ui.claimOrder || 1;
    }

    if (!Store.canAccessRoute(user.role, route)) {
      const navItem = window.SIMRS_CONST.NAV.find(function (item) { return item.route === route; });
      const allowedRole = navItem ? navItem.roles.find(function (role) { return role !== "admin"; }) || "admin" : "admin";
      const suggested = window.SIMRS_CONST.USERS.find(function (item) { return item.role === allowedRole; });
      app.innerHTML = C.layout(
        '<div class="access-denied"><div class="icon-wrap">' + U.icon("lock", 28) + '</div><h2>Akses modul dibatasi</h2><p>Role <strong>' + U.escapeHtml(U.roleMeta(user.role).label) + '</strong> tidak memiliki akses ke modul ' + U.escapeHtml(navItem ? navItem.label : route) + '. Untuk demo, beralih ke role yang berwenang atau kembali ke dashboard.</p><div class="flex gap-2 mt-3 flex-wrap justify-center">' +
          (suggested ? '<button class="btn btn-primary" data-action="switch-role-user" data-user="' + suggested.id + '">' + U.icon("refresh", 15) + "Beralih ke " + U.escapeHtml(U.roleMeta(suggested.role).label) + "</button>" : "") +
          '<button class="btn" data-action="navigate" data-route="dashboard">Kembali ke dashboard</button></div></div>',
        "dashboard"
      );
      C.renderModal();
      return;
    }

    try {
      const content = App.pages[route]();
      app.innerHTML = C.layout(content, route);
      C.renderModal();
      if (lastRoute !== route) window.scrollTo({ top: 0, behavior: "smooth" });
      lastRoute = route;
    } catch (error) {
      console.error(error);
      app.innerHTML = C.layout(
        '<div class="access-denied"><div class="icon-wrap">' + U.icon("alertTriangle", 28) + '</div><h2>Terjadi kendala render</h2><p>' + U.escapeHtml(error.message || "Halaman tidak dapat dimuat.") + '</p><div class="mt-3"><button class="btn btn-primary" data-action="navigate" data-route="dashboard">Kembali ke dashboard</button></div></div>',
        "dashboard"
      );
    }
  }

  function requirePermission(action, message) {
    if (Store.canDo(action)) return true;
    const role = Store.currentUser();
    C.toast(message || "Role " + (role ? U.roleMeta(role.role).label : "-") + " tidak memiliki kewenangan untuk aksi ini.", "error", "Akses ditolak");
    return false;
  }

  function num(value) {
    const parsed = Number(String(value === undefined || value === null ? "" : value).replace(/[^0-9.-]/g, ""));
    return isNaN(parsed) ? 0 : parsed;
  }

  function field(data, key) {
    return String(data.get(key) || "").trim();
  }

  function closeAndRender(message, type, title) {
    C.closeModal();
    Store.save();
    if (message) C.toast(message, type || "success", title);
    render();
  }

  function episodeById(id) {
    return Store.getEpisode(id) || Store.getSelectedEpisode();
  }

  function blockedBilling(episode) {
    if (!episode) return "Episode tidak ditemukan.";
    if (episode.status === "closed") return "Episode sudah ditutup.";
    if (episode.claims.some(function (claim) { return claim.status !== "not_started"; })) return "Klaim sudah diproses. Perubahan billing memerlukan koreksi terotorisasi.";
    if (episode.coding && episode.coding.status === "verified") return "Koding sudah dikunci. Buka kembali koding sebelum mengubah layanan.";
    return "";
  }

  function addEpisodeItem(episode, data) {
    const payer = Store.getPayerForOrder(episode, 1);
    const item = {
      id: Store.nextItemId(),
      code: field(data, "code") || "ITEM",
      name: field(data, "name") || "Layanan",
      category: field(data, "category") || "Tindakan Medis",
      unit: field(data, "unit") || "Tindakan",
      qty: Math.max(1, num(field(data, "qty"))),
      unitPrice: Math.max(0, num(field(data, "unitPrice"))),
      discount: 0,
      net: Math.max(1, num(field(data, "qty"))) * Math.max(0, num(field(data, "unitPrice"))),
      serviceDate: field(data, "serviceDate") || U.todayISO(),
      suggestedPrimary: false,
      createdAt: U.nowISO(),
      addedBy: Store.currentUser().id
    };
    if (!item.name) return null;
    episode.items.push(item);
    return { item: item, payer: payer };
  }

  function receipt(type, claimOrder, payerId, label, title, subtitle, amount, note) {
    return {
      id: Store.nextReceiptNo(),
      type: type,
      claimOrder: claimOrder,
      payerId: payerId,
      label: label,
      title: title,
      subtitle: subtitle,
      amount: amount,
      note: note || "Kuitansi tagihan, bukan bukti penerimaan kas.",
      createdAt: U.nowISO(),
      status: "issued"
    };
  }

  function createEpisodeFromForm(data) {
    const cobEnabled = data.get("cobEnabled") === "on" || data.get("cobEnabled") === "true";
    const payer1Id = field(data, "payer1Id") || "bpjs";
    const payer2Id = field(data, "payer2Id");
    if (cobEnabled && payer1Id === payer2Id) {
      C.toast("Penjamin 1 dan penjamin 2 tidak boleh sama.", "error", "Validasi CoB gagal");
      return;
    }
    const payer1 = Store.payerById(payer1Id);
    if (!payer1) return;
    const payer2 = cobEnabled ? Store.payerById(payer2Id) : null;
    if (cobEnabled && !payer2) return;
    const now = U.nowISO();
    const admissionDate = field(data, "admissionDate") || U.todayISO();
    const admissionTime = field(data, "admissionTime") || "00:00";
    const packagePreset = field(data, "packagePreset") || "40";
    const sourceItems = packagePreset === "40" ? window.SIMRS_CONST.ITEM_40 : packagePreset === "10" ? window.SIMRS_CONST.ITEM_10 : [];
    const items = sourceItems.map(function (template) {
      const net = Math.round(template.qty * template.unitPrice);
      return {
        id: Store.nextItemId(),
        code: template.code,
        name: template.name,
        category: template.category,
        unit: template.unit,
        qty: template.qty,
        unitPrice: template.unitPrice,
        discount: 0,
        net: net,
        serviceDate: admissionDate,
        suggestedPrimary: Boolean(template.suggestedPrimary),
        createdAt: now,
        addedBy: Store.currentUser().id
      };
    });
    const guarantors = [{
      order: 1,
      payerId: payer1.id,
      role: "first",
      cardNo: field(data, "payer1Card") || payer1.defaultCard,
      policyNo: field(data, "payer1Policy") || payer1.defaultPolicy,
      useCard: field(data, "payer1CardType") || "Kartu Jaminan",
      tariffGroup: field(data, "payer1TariffGroup") || "Tarif " + payer1.name,
      payerCategory: payer1.defaultCategory,
      cobType: field(data, "payer1CobType") || "",
      validFrom: field(data, "payer1ValidFrom") || admissionDate,
      validTo: field(data, "payer1ValidTo") || "2027-12-31",
      status: "validated",
      effectiveAt: admissionDate + "T" + admissionTime + ":00",
      notes: field(data, "payer1Notes") || ""
    }];
    if (payer2) {
      guarantors.push({
        order: 2,
        payerId: payer2.id,
        role: "second",
        cardNo: field(data, "payer2Card") || payer2.defaultCard,
        policyNo: field(data, "payer2Policy") || payer2.defaultPolicy,
        useCard: field(data, "payer2CardType") || "Kartu BPJS",
        tariffGroup: field(data, "payer2TariffGroup") || "Tarif " + payer2.name,
        payerCategory: payer2.defaultCategory,
        cobType: field(data, "payer2CobType") || "C",
        validFrom: field(data, "payer2ValidFrom") || admissionDate,
        validTo: field(data, "payer2ValidTo") || "2027-12-31",
        status: "validated",
        effectiveAt: admissionDate + "T" + admissionTime + ":00",
        notes: field(data, "payer2Notes") || ""
      });
    }
    const claims = guarantors.map(function (guarantor) {
      const payer = Store.payerById(guarantor.payerId);
      return {
        id: Store.nextClaimId(),
        order: guarantor.order,
        payerId: guarantor.payerId,
        kind: payer.kind === "bpjs" ? "bpjs" : "other",
        status: "not_started",
        submittedAmount: 0,
        approvedAmount: 0,
        pendingAmount: 0,
        reference: "",
        submittedAt: null,
        verifiedAt: null,
        itemDecisions: {},
        eligibilityItemIds: [],
        notes: "",
        bundle: { base: 0, grouperCode: "", grouperAmount: 0, eklaimNo: "", submittedAt: null },
        receipts: []
      };
    });
    const episode = {
      id: Store.nextEpisodeId(),
      regNo: Store.nextRegistrationNo(),
      patient: {
        name: field(data, "patientName"),
        rm: field(data, "rm") || "RM-2026-" + Math.floor(1000 + Math.random() * 9000),
        nik: field(data, "nik"),
        gender: field(data, "gender") || "Laki-laki",
        birthDate: field(data, "birthDate"),
        phone: field(data, "phone"),
        address: field(data, "address"),
        bloodType: field(data, "bloodType") || "-"
      },
      admission: {
        date: admissionDate,
        time: admissionTime,
        ward: field(data, "ward") || "Rawat Inap",
        room: field(data, "room") || "-",
        class: field(data, "patientClass") || "Kelas 1",
        doctor: field(data, "doctor") || "-",
        diagnosis: field(data, "diagnosis") || "-",
        icd10: field(data, "icd10") || "-",
        procedure: "",
        icd9: ""
      },
      status: "active",
      cobStatus: payer2 ? "cob_active" : "single",
      tariffSource: payer1.name,
      guarantors: guarantors,
      items: items,
      coding: {
        status: "pending",
        icd10: field(data, "icd10") || "-",
        icd9: "",
        notes: "Menunggu validasi koder.",
        verifiedBy: null,
        verifiedAt: null
      },
      claims: claims,
      receipts: [],
      payments: [],
      settlement: { status: "open", reason: "", notes: "", decidedBy: null, decidedAt: null, targetPayerId: null },
      createdAt: now,
      createdBy: Store.currentUser().id,
      closedAt: null
    };
    Store.getState().episodes.push(episode);
    Store.selectEpisode(episode.id);
    Store.log({
      module: "Pendaftaran",
      action: "CREATE_EPISODE",
      description: "Membuat episode " + (payer2 ? "CoB 2 penjamin" : "single payor") + " untuk " + episode.patient.name + " dengan " + payer1.name + (payer2 ? " dan " + payer2.name : "") + ".",
      episodeId: episode.id,
      before: null,
      after: { total: U.sum(items, function (item) { return item.net; }), penjamin: guarantors.length, tariffSource: payer1.name }
    });
    Store.addAuditAndSave({
      module: "Pelayanan",
      action: "ADD_SERVICE_BATCH",
      description: "Menambahkan " + items.length + " item paket layanan senilai " + U.currency(U.sum(items, function (item) { return item.net; })) + ".",
      episodeId: episode.id,
      before: { total: 0 },
      after: { total: U.sum(items, function (item) { return item.net; }), items: items.length }
    });
    render();
    C.toast("Episode " + episode.id + " berhasil dibuat. Lanjutkan input pelayanan.", "success", "Pendaftaran tersimpan");
    navigate("inpatient");
  }

  function submitClaimForm(data) {
    if (!requirePermission("submit_claim")) return;
    const episode = Store.getSelectedEpisode();
    const order = num(field(data, "order"));
    const claim = Store.getClaim(episode, order);
    const payer = Store.getPayerForOrder(episode, order);
    const amount = num(field(data, "amount"));
    if (!claim) return;
    if (claim.kind === "bpjs" && Store.getState().settings.requireCodingBeforeClaim && episode.coding.status !== "verified") {
      C.toast("Validasi koding BPJS terlebih dahulu sebelum mengajukan klaim BPJS.", "error", "Koding BPJS belum siap");
      return;
    }
    if (order > 1 && !Store.isClaimFinal(Store.getClaim(episode, order - 1))) {
      C.toast("Klaim penjamin 1 harus final terlebih dahulu.", "error", "Urutan klaim");
      return;
    }
    if (amount <= 0) {
      C.toast("Nilai pengajuan harus lebih dari nol.", "error", "Validasi gagal");
      return;
    }
    if (claim.status !== "not_started") {
      C.toast("Klaim sudah pernah diajukan.", "warn", "Tidak dapat diulang");
      return;
    }
    const before = { status: claim.status, submittedAmount: claim.submittedAmount };
    claim.status = "submitted";
    claim.submittedAmount = amount;
    claim.reference = field(data, "reference") || Store.nextReference("REF");
    claim.notes = field(data, "notes");
    claim.submittedAt = U.nowISO();
    Store.log({
      module: "Klaim",
      action: "SUBMIT_CLAIM",
      description: "Mengajukan klaim " + payer.name + " senilai " + U.currency(amount) + " untuk episode " + episode.id + ".",
      episodeId: episode.id,
      before: before,
      after: { status: claim.status, submittedAmount: claim.submittedAmount, reference: claim.reference }
    });
    closeAndRender("Klaim " + payer.name + " diajukan. Nilai disetujui belum tercatat.", "success", "Klaim terkirim");
  }

  function saveClaimVerification(data) {
    if (!requirePermission("verify_claim")) return;
    const episode = Store.getSelectedEpisode();
    const order = num(field(data, "order"));
    const claim = Store.getClaim(episode, order);
    const payer = Store.getPayerForOrder(episode, order);
    if (!claim || claim.status !== "submitted") {
      C.toast("Klaim tidak dalam status menunggu verifikasi.", "error", "Tidak dapat diverifikasi");
      return;
    }
    const approved = num(field(data, "approved"));
    if (approved < 0 || approved > claim.submittedAmount) {
      C.toast("Nilai disetujui harus antara 0 dan nilai pengajuan " + U.currency(claim.submittedAmount) + ".", "error", "Validasi gagal");
      return;
    }
    const covered = data.getAll("coveredItems");
    const available = Store.availableItemsForClaim(episode, order);
    const selectedSum = U.sum(available.filter(function (item) { return covered.indexOf(item.id) !== -1; }), function (item) { return item.net; });
    const before = {
      status: claim.status,
      approvedAmount: claim.approvedAmount,
      decisions: Object.assign({}, claim.itemDecisions)
    };
    claim.itemDecisions = {};
    available.forEach(function (item) {
      claim.itemDecisions[item.id] = covered.indexOf(item.id) !== -1 ? "covered" : "rejected";
    });
    claim.approvedAmount = approved;
    claim.pendingAmount = Math.max(0, claim.submittedAmount - approved);
    claim.status = approved <= 0 ? "rejected" : approved < claim.submittedAmount ? "partial" : "verified";
    claim.reference = field(data, "reference") || claim.reference;
    claim.notes = field(data, "notes");
    claim.verifiedAt = U.nowISO();

    if (order === 1 && Store.getGuarantor(episode, 2)) {
      const coveredReceipt = receipt(
        "covered", 1, claim.payerId,
        "Kuitansi Jaminan — " + payer.name,
        "Rincian biaya dijamin penjamin pertama",
        "Snapshot item dan nilai yang diakui " + payer.name,
        approved,
        "Kuitansi tagihan/piutang penjamin. Bukan bukti dana diterima."
      );
      const rejectedAmount = Math.max(0, Store.totalItems(episode) - approved);
      const rejectedReceipt = receipt(
        "rejected", 1, claim.payerId,
        "Kuitansi Non-Jaminan — " + payer.name,
        "Rincian biaya tidak dijamin penjamin pertama",
        "Kandidat sisa untuk penjamin kedua setelah validasi eligibility",
        rejectedAmount,
        "Belum otomatis dijamin BPJS. Wajib validasi item eligible."
      );
      episode.receipts.push(coveredReceipt, rejectedReceipt);
    } else if (approved > 0) {
      episode.receipts.push(receipt(
        "covered", order, claim.payerId,
        "Kuitansi Jaminan — " + payer.name,
        "Rincian biaya diakui " + payer.name,
        "Kuitansi tagihan penjamin",
        approved,
        "Kuitansi tagihan/piutang penjamin. Bukan bukti dana diterima."
      ));
    }

    if (claim.pendingAmount > 0 && episode.settlement.status === "open") {
      episode.settlement.status = "open";
    }
    Store.log({
      module: "Klaim",
      action: "VERIFY_CLAIM",
      description: "Menyimpan hasil verifikasi " + payer.name + ": disetujui " + U.currency(approved) + ", pending " + U.currency(claim.pendingAmount) + ".",
      episodeId: episode.id,
      before: before,
      after: {
        status: claim.status,
        approvedAmount: approved,
        pendingAmount: claim.pendingAmount,
        selectedItemTotal: selectedSum,
        mappingDifference: selectedSum - approved,
        receipts: order === 1 && Store.getGuarantor(episode, 2) ? 2 : 1
      },
      reason: field(data, "notes")
    });
    const message = order === 1 && Store.getGuarantor(episode, 2)
      ? "Hasil verifikasi tersimpan. Dua kuitansi terbentuk: dijamin " + U.currency(approved) + " dan tidak dijamin " + U.currency(Math.max(0, Store.totalItems(episode) - approved)) + "."
      : "Hasil verifikasi " + payer.name + " tersimpan.";
    closeAndRender(message, "success", "Verifikasi tersimpan");
  }

  function requireBpjsStage(episode) {
    const gate = Store.codingGate(episode);
    if (!gate.required || !gate.enforced) return true;
    if (!gate.canVerify) {
      C.toast(
        gate.previousFinal ? "Dua kuitansi penjamin pertama belum terbentuk." : "Klaim penjamin pertama harus final terlebih dahulu.",
        "error",
        "Tahap BPJS belum dapat dimulai"
      );
      return false;
    }
    if (!gate.ready) {
      C.toast("Validasi koding BPJS terlebih dahulu sebelum memproses tahap BPJS.", "error", "Koding BPJS belum siap");
      return false;
    }
    return true;
  }

  function saveBpjsEligibility(data) {
    if (!requirePermission("validate_bpjs_items")) return;
    const episode = Store.getSelectedEpisode();
    if (!requireBpjsStage(episode)) return;
    const order = num(field(data, "order"));
    const claim = Store.getClaim(episode, order);
    if (!claim || claim.kind !== "bpjs") return;
    if (["grouped", "submitted", "approved", "partial", "rejected"].indexOf(claim.status) !== -1) {
      C.toast("Item sudah masuk bundle dan tidak dapat diubah tanpa koreksi.", "warn", "Terkunci");
      return;
    }
    if (order > 1 && !Store.isClaimFinal(Store.getClaim(episode, order - 1))) {
      C.toast("Klaim penjamin 1 harus final terlebih dahulu.", "error", "Urutan klaim");
      return;
    }
    const selected = data.getAll("eligibleItems");
    const available = Store.availableItemsForClaim(episode, order);
    const valid = selected.filter(function (id) {
      return available.some(function (item) { return item.id === id; });
    });
    if (!valid.length) {
      C.toast("Pilih minimal satu item eligible BPJS.", "error", "Validasi item");
      return;
    }
    const before = { eligibility: claim.eligibilityItemIds.slice() };
    claim.eligibilityItemIds = valid;
    claim.status = "eligibility";
    const base = Store.getClaimBase(episode, claim);
    Store.log({
      module: "Klaim",
      action: "VALIDATE_BPJS_ITEMS",
      description: "Memvalidasi " + valid.length + " item eligible BPJS dengan dasar " + U.currency(base) + ".",
      episodeId: episode.id,
      before: before,
      after: { eligibilityItemIds: valid.slice(), base: base },
      reason: "Validasi eligibility item sisa penjamin pertama"
    });
    Store.addAuditAndSave({
      module: "Billing",
      action: "ALLOCATE_ITEM_ELIGIBILITY",
      description: "Item sisa ditandai eligible untuk BPJS. Tidak ada item penjamin sebelumnya yang dimasukkan ulang.",
      episodeId: episode.id,
      before: { eligible: before.eligibility.length },
      after: { eligible: valid.length, base: base }
    });
    C.toast("Validasi item BPJS tersimpan. Dasar bundle " + U.currency(base) + ".", "success", "Item tervalidasi");
    render();
  }

  function saveBpjsGroup(data) {
    if (!requirePermission("run_grouper")) return;
    const episode = Store.getSelectedEpisode();
    if (!requireBpjsStage(episode)) return;
    const order = num(field(data, "order"));
    const claim = Store.getClaim(episode, order);
    if (!claim || claim.kind !== "bpjs") return;
    if (!claim.eligibilityItemIds.length) {
      C.toast("Validasi item BPJS terlebih dahulu.", "error", "Bundle belum dapat dibuat");
      return;
    }
    if (["submitted", "approved", "partial", "rejected"].indexOf(claim.status) !== -1) {
      C.toast("Bundle telah dikirim. Perubahan memerlukan versi klaim baru.", "warn", "Terkunci");
      return;
    }
    const base = Store.getClaimBase(episode, claim);
    const submitted = num(field(data, "submittedAmount"));
    if (submitted <= 0) {
      C.toast("Nilai pengajuan BPJS harus lebih dari nol.", "error", "Validasi gagal");
      return;
    }
    if (!Store.getState().settings.allowBpjsClaimAboveBase && submitted > base) {
      C.toast("Nilai pengajuan melebihi dasar eligible. Aktifkan izin di Administrasi atau turunkan nilai.", "error", "Melebihi dasar bundle");
      return;
    }
    const before = { status: claim.status, submittedAmount: claim.submittedAmount, bundle: Object.assign({}, claim.bundle) };
    claim.bundle.base = base;
    claim.bundle.grouperCode = field(data, "grouperCode") || "INA-CBG";
    claim.bundle.grouperAmount = num(field(data, "grouperAmount")) || submitted;
    claim.bundle.submittedAt = U.nowISO();
    claim.submittedAmount = submitted;
    claim.notes = field(data, "notes");
    claim.status = "grouped";
    Store.log({
      module: "Klaim",
      action: "BPJS_BUNDLE_GROUPER",
      description: "Membuat bundle BPJS dari dasar eligible " + U.currency(base) + ", grouper " + claim.bundle.grouperCode + ", nilai pengajuan " + U.currency(submitted) + ".",
      episodeId: episode.id,
      before: before,
      after: { status: claim.status, base: base, grouperCode: claim.bundle.grouperCode, grouperAmount: claim.bundle.grouperAmount, submittedAmount: submitted },
      reason: submitted > base ? "Nilai pengajuan di atas dasar eligible — overlap tetap dicegah pada level item." : ""
    });
    closeAndRender("Bundle BPJS dan grouper tersimpan. BPJS dipilih otomatis sebagai penjamin klaim.", "success", "Bundle siap dikirim");
  }

  function saveBpjsApproval(data) {
    if (!requirePermission("approve_claim")) return;
    const episode = Store.getSelectedEpisode();
    if (!requireBpjsStage(episode)) return;
    const order = num(field(data, "order"));
    const claim = Store.getClaim(episode, order);
    const payer = Store.getPayerForOrder(episode, order);
    if (!claim || claim.status !== "submitted") {
      C.toast("e-Klaim harus terkirim sebelum input persetujuan.", "error", "Status tidak sesuai");
      return;
    }
    const previous = order > 1 ? Store.getClaim(episode, order - 1) : null;
    const previousApproved = previous && Store.isClaimFinal(previous) ? previous.approvedAmount : 0;
    const maxApproved = Math.min(claim.submittedAmount, Math.max(0, Store.totalItems(episode) - previousApproved));
    const approved = num(field(data, "approved"));
    if (approved < 0 || approved > maxApproved) {
      C.toast("Nilai disetujui harus antara 0 dan " + U.currency(maxApproved) + " agar total alokasi tidak melebihi tagihan RS.", "error", "Validasi gagal");
      return;
    }
    const before = { status: claim.status, approvedAmount: claim.approvedAmount, pendingAmount: claim.pendingAmount };
    claim.approvedAmount = approved;
    claim.pendingAmount = Math.max(0, claim.submittedAmount - approved);
    claim.status = approved <= 0 ? "rejected" : approved < claim.submittedAmount ? "partial" : "approved";
    claim.reference = field(data, "reference") || Store.nextReference("BPJS");
    claim.notes = field(data, "notes");
    claim.verifiedAt = U.nowISO();
    if (approved > 0) {
      claim.eligibilityItemIds.forEach(function (id) {
        claim.itemDecisions[id] = "covered";
      });
      episode.receipts.push(receipt(
        "bpjs", order, claim.payerId,
        "Kuitansi Bundle — " + payer.name,
        "Kuitansi pengajuan/klaim BPJS",
        "Bundle " + (claim.bundle.grouperCode || "-") + " · " + U.escapeHtml(claim.bundle.eklaimNo || ""),
        approved,
        "Kuitansi tagihan BPJS. Nilai disetujui tidak sama dengan dana yang diterima."
      ));
    }
    const settlement = Store.getSettlement(episode);
    if (settlement.finalized && settlement.gap > 0 && episode.settlement.status === "open") {
      episode.settlement.status = "open";
    }
    Store.log({
      module: "Klaim",
      action: "APPROVE_BPJS_CLAIM",
      description: "Mencatat persetujuan BPJS sebesar " + U.currency(approved) + " dengan pending " + U.currency(claim.pendingAmount) + ". Sisa episode " + U.currency(Store.getSettlement(episode).gap) + " berstatus belum terselesaikan.",
      episodeId: episode.id,
      before: before,
      after: { status: claim.status, approvedAmount: approved, pendingAmount: claim.pendingAmount, maxApproved: maxApproved },
      reason: field(data, "pendingReason") || field(data, "notes")
    });
    if (claim.pendingAmount > 0) {
      Store.addAuditAndSave({
        module: "Kasir",
        action: "FLAG_UNRESOLVED_BALANCE",
        description: "Menandai sisa " + U.currency(Store.getSettlement(episode).unresolved) + " sebagai belum terselesaikan. Tidak dipindahkan otomatis ke pasien.",
        episodeId: episode.id,
        before: { unresolved: 0 },
        after: { unresolved: Store.getSettlement(episode).unresolved, decision: episode.settlement.status }
      });
    }
    closeAndRender(
      "Persetujuan BPJS " + U.currency(approved) + " tersimpan. Sisa " + U.currency(Store.getSettlement(episode).unresolved) + " tetap berstatus belum terselesaikan.",
      claim.pendingAmount > 0 ? "warn" : "success",
      "Hasil BPJS tersimpan"
    );
  }

  function savePayment(data) {
    if (!requirePermission("record_payment")) return;
    const episode = Store.getSelectedEpisode();
    const options = Store.paymentOptions(episode);
    const key = field(data, "source");
    const option = options.find(function (item) { return item.key === key; });
    if (!option) {
      C.toast("Sumber pembayaran tidak valid atau saldo sudah lunas.", "error", "Validasi gagal");
      return;
    }
    const amount = num(field(data, "amount"));
    if (amount <= 0) {
      C.toast("Nominal pembayaran harus lebih dari nol.", "error", "Validasi gagal");
      return;
    }
    if (amount > option.outstanding) {
      C.toast("Nominal melebihi saldo piutang " + U.currency(option.outstanding) + ".", "error", "Kelebihan bayar");
      return;
    }
    const payment = {
      id: Store.nextPaymentNo(),
      type: option.type,
      claimOrder: option.claimOrder || null,
      payerId: option.payerId,
      label: option.label,
      amount: amount,
      paidAt: field(data, "paidAt") || U.todayISO(),
      method: field(data, "method") || "Transfer bank",
      reference: field(data, "reference") || Store.nextReference("TRX"),
      notes: field(data, "notes") || "",
      receiptNo: Store.nextReference("KW"),
      recordedBy: Store.currentUser().id,
      createdAt: U.nowISO()
    };
    episode.payments.push(payment);
    const afterSettlement = Store.getSettlement(episode);
    Store.log({
      module: "Kasir",
      action: "RECORD_PAYMENT",
      description: "Menerima pembayaran " + U.currency(amount) + " dari " + option.label + " dengan metode " + payment.method + ".",
      episodeId: episode.id,
      before: { outstanding: option.outstanding, totalReceived: U.sum(episode.payments, function (item) { return item.amount; }) - amount },
      after: { amount: amount, reference: payment.reference, totalReceived: U.sum(episode.payments, function (item) { return item.amount; }), remainingReceivable: afterSettlement.totalReceivable },
      reason: payment.notes
    });
    closeAndRender(
      "Penerimaan " + U.currency(amount) + " tercatat. Sisa piutang episode " + U.currency(afterSettlement.totalReceivable) + ".",
      "success",
      "Pembayaran diterima"
    );
  }

  function saveSettlement(data) {
    if (!Store.canDo("settlement_note") && !Store.canDo("settlement_decision")) {
      C.toast("Role Anda tidak dapat menetapkan tindak lanjut selisih.", "error", "Akses ditolak");
      return;
    }
    const episode = Store.getSelectedEpisode();
    const settlement = Store.getSettlement(episode);
    const status = field(data, "status");
    const reason = field(data, "reason");
    if (!settlement.finalized) {
      C.toast("Seluruh klaim harus final sebelum keputusan selisih.", "error", "Klaim belum selesai");
      return;
    }
    if (!reason) {
      C.toast("Alasan keputusan wajib diisi.", "error", "Validasi gagal");
      return;
    }
    if (["patient", "payer"].indexOf(status) !== -1 && !Store.canDo("settlement_decision")) {
      C.toast("Keputusan tanggungan pasien/penjamin memerlukan Verifikator atau Admin.", "error", "Otorisasi diperlukan");
      return;
    }
    if (status === "payer" && !field(data, "targetPayerId")) {
      C.toast("Pilih penjamin tujuan tagihan susulan.", "error", "Validasi gagal");
      return;
    }
    const before = Object.assign({}, episode.settlement);
    episode.settlement = {
      status: status,
      reason: reason,
      notes: field(data, "notes"),
      decidedBy: Store.currentUser().id,
      decidedAt: U.nowISO(),
      targetPayerId: status === "payer" ? field(data, "targetPayerId") : null
    };
    const after = Store.getSettlement(episode);
    Store.log({
      module: "Kasir",
      action: "SETTLE_UNRESOLVED",
      description: "Menetapkan tindak lanjut selisih " + U.currency(after.gap) + " sebagai status " + status + ".",
      episodeId: episode.id,
      before: before,
      after: { status: status, targetPayerId: episode.settlement.targetPayerId, unresolved: after.unresolved, patient: after.patient, followup: after.followup },
      reason: reason
    });
    if (status === "patient") {
      Store.addAuditAndSave({
        module: "Kasir",
        action: "ASSIGN_PATIENT_LIABILITY",
        description: "Selisih " + U.currency(after.patient) + " ditetapkan sebagai tanggungan pasien setelah keputusan eksplisit.",
        episodeId: episode.id,
        before: { patientLiability: 0 },
        after: { patientLiability: after.patient },
        reason: reason
      });
    }
    closeAndRender(
      status === "patient" ? "Selisih " + U.currency(after.patient) + " ditetapkan sebagai tanggungan pasien." :
        status === "payer" ? "Selisih " + U.currency(after.followup) + " ditetapkan sebagai tagihan susulan penjamin." :
          "Status selisih diperbarui menjadi " + status + ". Nilai tetap belum terselesaikan sampai ada keputusan akhir.",
      status === "patient" ? "warn" : "success",
      "Keputusan tersimpan"
    );
  }

  function saveCoding(data) {
    if (!requirePermission("verify_coding")) return;
    const episode = Store.getSelectedEpisode();
    if (episode.coding.status === "verified") {
      C.toast("Koding sudah terkunci.", "warn", "Tidak ada perubahan");
      return;
    }
    const gate = Store.codingGate(episode);
    if (gate.required && !gate.canVerify) {
      C.toast(
        gate.previousFinal ? "Dua kuitansi penjamin pertama belum terbentuk." : "Klaim penjamin pertama harus final terlebih dahulu.",
        "error",
        "Koding BPJS belum dapat divalidasi"
      );
      return;
    }
    const before = Object.assign({}, episode.coding);
    episode.coding.status = "verified";
    episode.coding.icd10 = field(data, "icd10");
    episode.coding.icd9 = field(data, "icd9");
    episode.coding.notes = field(data, "notes");
    episode.coding.verifiedBy = Store.currentUser().id;
    episode.coding.verifiedAt = U.nowISO();
    episode.admission.icd10 = episode.coding.icd10 || episode.admission.icd10;
    episode.admission.icd9 = episode.coding.icd9 || episode.admission.icd9;
    Store.log({
      module: "Billing",
      action: "VERIFY_CODING",
      description: "Memvalidasi koding episode " + episode.id + " dengan ICD-10 " + episode.coding.icd10 + " dan ICD-9 " + episode.coding.icd9 + ".",
      episodeId: episode.id,
      before: before,
      after: Object.assign({}, episode.coding),
      reason: "Kesiapan klaim"
    });
    Store.addAuditAndSave({
      module: "Klaim",
      action: "CODING_READY",
      description: "Koding episode dinyatakan siap untuk klaim BPJS setelah hasil penjamin pertama dan dua kuitansi tersedia.",
      episodeId: episode.id,
      before: { codingStatus: "pending" },
      after: { codingStatus: "verified" }
    });
    closeAndRender("Koding BPJS tervalidasi dan dikunci. Lanjutkan ke tahapan klaim BPJS.", "success", "Koding BPJS siap");
  }

  function handleRegistrationPreset(preset) {
    const cob = document.getElementById("reg-cob");
    const payer1 = document.getElementById("reg-payer1");
    const payer2 = document.getElementById("reg-payer2");
    const packageSelect = document.getElementById("reg-package");
    const block = document.getElementById("payer-two-block");
    if (!cob || !payer1 || !payer2 || !packageSelect) return;
    if (preset === "jr-bpjs") {
      cob.checked = true;
      payer1.value = "jr";
      payer2.value = "bpjs";
      packageSelect.value = "40";
      setInput("reg-card1", "JR-2026-99001");
      setInput("reg-policy1", "POL-JR-2026-441");
      setInput("reg-tariff1", "Tarif Jasa Raharja — VIP");
      setInput("reg-type1", "C");
      setInput("reg-card2", "0001234567890");
      setInput("reg-policy2", "-");
      setInput("reg-tariff2", "Tarif INA-CBG — VIP");
      setInput("reg-type2", "C");
      setInput("reg-diagnosis", "Fraktur femur tertutup — kecelakaan lalu lintas");
      setInput("reg-icd", "S72.3");
    } else if (preset === "single-bpjs") {
      cob.checked = false;
      payer1.value = "bpjs";
      packageSelect.value = "10";
      setInput("reg-card1", "0009876543210");
      setInput("reg-policy1", "0009876543210");
      setInput("reg-tariff1", "Tarif INA-CBG — Kelas 1");
      setInput("reg-type1", "B");
      setInput("reg-diagnosis", "Demam tifoid dengan dehidrasi ringan");
      setInput("reg-icd", "A01.0");
      document.getElementById("reg-class").value = "Kelas 1";
    } else if (preset === "bpjs-private") {
      cob.checked = true;
      payer1.value = "bpjs";
      payer2.value = "private";
      packageSelect.value = "40";
      setInput("reg-card1", "0009876543210");
      setInput("reg-policy1", "0009876543210");
      setInput("reg-tariff1", "Tarif INA-CBG — VIP");
      setInput("reg-type1", "B");
      setInput("reg-card2", "ASB-2026-00421");
      setInput("reg-policy2", "POL-ASB-99821");
      setInput("reg-tariff2", "Tarif Asuransi Swasta — VIP");
      setInput("reg-type2", "B");
      setInput("reg-diagnosis", "Pasca operasi elektif dengan komplikasi");
      setInput("reg-icd", "T81.4");
    }
    if (block) block.classList.toggle("hidden", !cob.checked);
    updatePayerTwoRequired(cob.checked);
    updateRegistrationTotal(packageSelect.value);
    C.toast("Preset skenario diterapkan. Anda masih dapat mengubah seluruh field.", "info", "Preset aktif");
  }

  function setInput(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
  }

  function updatePayerTwoRequired(enabled) {
    ["reg-payer2", "reg-card2", "reg-policy2"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.required = Boolean(enabled);
    });
  }

  function updateRegistrationTotal(value) {
    const total = value === "40" ? 40000000 : value === "10" ? 10000000 : 0;
    const node = document.querySelector(".summary-total strong");
    if (node) node.textContent = U.currency(total);
  }

  function confirmResetDemo() {
    C.confirmModal({
      title: "Reset seluruh data demo?",
      subtitle: "Tindakan ini tidak dapat dibatalkan.",
      messageTitle: "Semua data lokal akan diganti",
      message: "Episode, klaim, pembayaran, dan audit trail yang Anda buat akan hilang dan diganti data seed awal. Sesi login juga berakhir.",
      confirmLabel: "Reset demo",
      action: "confirm-reset-demo",
      danger: true
    });
  }

  function doResetDemo() {
    Store.reset();
    App.ui.claimOrder = 1;
    App.ui.auditFilter = "all";
    App.ui.auditSearch = "";
    C.closeModal();
    const toastRoot = document.getElementById("toast-root");
    if (toastRoot) toastRoot.innerHTML = "";
    window.location.hash = "#/dashboard";
    render();
    C.toast("Data demo telah dikembalikan ke kondisi awal. Silakan login kembali.", "success", "Reset selesai");
  }

  function confirmCloseEpisode() {
    const episode = Store.getSelectedEpisode();
    const settlement = Store.getSettlement(episode);
    if (!Store.canDo("close_episode")) {
      C.toast("Hanya Admin yang dapat menutup episode.", "error", "Akses ditolak");
      return;
    }
    if (!settlement.canClose) {
      C.toast("Episode belum dapat ditutup. Selesaikan klaim, selisih, dan pembayaran terlebih dahulu.", "error", "Belum memenuhi syarat");
      return;
    }
    C.confirmModal({
      title: "Tutup episode " + episode.id + "?",
      messageTitle: "Seluruh saldo telah final",
      message: "Episode akan ditandai selesai. Tindakan ini tercatat di audit trail dan tidak menghapus data.",
      confirmLabel: "Tutup episode",
      action: "confirm-close-episode"
    });
  }

  function doCloseEpisode() {
    if (!requirePermission("close_episode")) return;
    const episode = Store.getSelectedEpisode();
    const settlement = Store.getSettlement(episode);
    if (!settlement.canClose) {
      C.toast("Masih ada saldo atau keputusan yang belum final.", "error", "Tidak dapat ditutup");
      return;
    }
    const before = { status: episode.status, closedAt: episode.closedAt };
    episode.status = "closed";
    episode.closedAt = U.nowISO();
    Store.log({
      module: "Administrasi",
      action: "CLOSE_EPISODE",
      description: "Menutup episode " + episode.id + " setelah seluruh klaim, selisih, dan pembayaran final.",
      episodeId: episode.id,
      before: before,
      after: { status: episode.status, closedAt: episode.closedAt },
      reason: "Rekonsiliasi selesai"
    });
    closeAndRender("Episode ditutup dan seluruh riwayat tetap tersedia di audit trail.", "success", "Episode selesai");
  }

  function exportState() {
    const state = Store.getState();
    Store.addAuditAndSave({
      module: "Administrasi",
      action: "EXPORT_STATE",
      description: "Mengunduh snapshot data demo dalam format JSON.",
      before: null,
      after: { episodes: state.episodes.length, audit: state.audit.length }
    });
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "simrs-cob-export-" + U.todayISO() + ".json";
    link.click();
    URL.revokeObjectURL(url);
    C.toast("Snapshot state berhasil diunduh.", "success", "Export selesai");
    render();
  }

  function toggleSetting(key) {
    if (!requirePermission("toggle_setting")) return;
    const state = Store.getState();
    const before = Boolean(state.settings[key]);
    state.settings[key] = !before;
    Store.log({
      module: "Administrasi",
      action: "UPDATE_SETTING",
      description: "Mengubah pengaturan " + key + " menjadi " + state.settings[key] + ".",
      before: { key: key, value: before },
      after: { key: key, value: state.settings[key] },
      reason: "Konfigurasi demo"
    });
    Store.save();
    C.toast("Pengaturan " + key + " diperbarui.", "success", "Konfigurasi");
    render();
  }

  function toggleSidebar(open) {
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    if (!sidebar || !backdrop) return;
    if (open) {
      sidebar.classList.add("open");
      backdrop.classList.add("open");
    } else {
      sidebar.classList.remove("open");
      backdrop.classList.remove("open");
    }
  }

  function handleLogin(userId) {
    if (!userId) return;
    Store.login(userId);
    C.toast("Selamat datang, " + Store.currentUser().name + ".", "success", "Login simulasi");
    navigate("dashboard");
    render();
  }

  function handleLogout() {
    Store.logout();
    App.ui.modal = null;
    C.closeModal();
    window.location.hash = "#/dashboard";
    render();
    C.toast("Sesi demo berakhir.", "info", "Logout");
  }

  function handleRoleSwitch(userId) {
    if (!userId) return;
    Store.switchRole(userId);
    const user = Store.currentUser();
    C.toast("Beralih sebagai " + U.roleMeta(user.role).label + " — " + user.name + ".", "info", "Simulasi role");
    const parsed = parseHash();
    if (!Store.canAccessRoute(user.role, parsed.route)) {
      window.location.hash = "#/dashboard";
    }
    render();
  }

  function handleSwitchRoleUser(userId) {
    if (!userId) return;
    Store.switchRole(userId);
    const user = Store.currentUser();
    C.toast("Beralih sebagai " + U.roleMeta(user.role).label + ".", "info", "Simulasi role");
    const parsed = parseHash();
    if (!Store.canAccessRoute(user.role, parsed.route)) {
      window.location.hash = "#/dashboard";
    }
    render();
  }

  function openAddItem() {
    if (!requirePermission("add_item")) return;
    const episode = Store.getSelectedEpisode();
    const block = blockedBilling(episode);
    if (block) {
      C.toast(block, "error", "Billing terkunci");
      return;
    }
    App.modals.addItem(episode);
  }

  function openEditDiagnosis() {
    if (!requirePermission("edit_diagnosis")) return;
    const episode = Store.getSelectedEpisode();
    const block = blockedBilling(episode);
    if (block && block !== "Koding sudah dikunci. Buka kembali koding sebelum mengubah layanan.") {
      C.toast(block, "error", "Tidak dapat mengubah");
      return;
    }
    App.modals.editDiagnosis(episode);
  }

  function openAddGuarantor() {
    if (!requirePermission("add_guarantor")) return;
    const episode = Store.getSelectedEpisode();
    if (Store.getGuarantor(episode, 2)) {
      C.toast("Episode sudah memiliki dua penjamin.", "info", "CoB aktif");
      return;
    }
    if (episode.claims.some(function (claim) { return claim.status !== "not_started"; })) {
      C.toast("Penjamin kedua harus ditambahkan sebelum klaim diproses.", "error", "Billing terkunci");
      return;
    }
    if (episode.status === "closed") {
      C.toast("Episode sudah ditutup.", "error", "Tidak dapat diubah");
      return;
    }
    App.modals.addGuarantor(episode);
  }

  function handleFormSubmit(event) {
    const form = event.target.closest("form[data-form]");
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    const type = form.dataset.form;
    if (type === "audit-search") {
      App.ui.auditSearch = field(data, "q");
      render();
      return;
    }
    if (type === "create-episode") {
      createEpisodeFromForm(data);
      return;
    }
    if (type === "save-item") {
      if (!requirePermission("add_item")) return;
      const episode = episodeById(field(data, "episodeId"));
      const block = blockedBilling(episode);
      if (block) {
        C.toast(block, "error", "Billing terkunci");
        return;
      }
      const beforeTotal = Store.totalItems(episode);
      const result = addEpisodeItem(episode, data);
      if (!result) {
        C.toast("Nama layanan wajib diisi.", "error", "Validasi gagal");
        return;
      }
      Store.log({
        module: "Pelayanan",
        action: "ADD_SERVICE_ITEM",
        description: "Menambahkan layanan " + result.item.name + " senilai " + U.currency(result.item.net) + ".",
        episodeId: episode.id,
        before: { total: beforeTotal },
        after: { total: Store.totalItems(episode), item: result.item.name, value: result.item.net }
      });
      closeAndRender("Layanan " + result.item.name + " ditambahkan. Total episode menjadi " + U.currency(Store.totalItems(episode)) + ".", "success", "Layanan tersimpan");
      return;
    }
    if (type === "save-guarantor") {
      if (!requirePermission("add_guarantor")) return;
      const episode = episodeById(field(data, "episodeId"));
      if (Store.getGuarantor(episode, 2)) {
        C.toast("Episode sudah memiliki penjamin kedua.", "warn", "CoB aktif");
        return;
      }
      if (episode.claims.some(function (claim) { return claim.status !== "not_started"; })) {
        C.toast("Penjamin tidak dapat ditambahkan setelah klaim berjalan.", "error", "Terkunci");
        return;
      }
      const payer = Store.payerById(field(data, "payerId"));
      const first = Store.getPayerForOrder(episode, 1);
      if (!payer || !first || payer.id === first.id) {
        C.toast("Penjamin kedua harus berbeda dari penjamin pertama.", "error", "Validasi gagal");
        return;
      }
      const reason = field(data, "reason");
      if (!reason) {
        C.toast("Alasan penambahan penjamin wajib diisi.", "error", "Validasi gagal");
        return;
      }
      const before = { guarantors: episode.guarantors.length, cobStatus: episode.cobStatus, tariffSource: episode.tariffSource };
      episode.guarantors.push({
        order: 2,
        payerId: payer.id,
        role: "second",
        cardNo: field(data, "cardNo") || payer.defaultCard,
        policyNo: field(data, "policyNo") || "-",
        useCard: field(data, "useCard") || "Kartu BPJS",
        tariffGroup: field(data, "tariffGroup") || "Tarif " + payer.name,
        payerCategory: payer.defaultCategory,
        cobType: field(data, "cobType") || "C",
        validFrom: field(data, "validFrom"),
        validTo: field(data, "validTo"),
        status: "validated",
        effectiveAt: field(data, "effectiveAt") || U.nowISO(),
        notes: reason
      });
      episode.cobStatus = "cob_active";
      episode.claims.push({
        id: Store.nextClaimId(),
        order: 2,
        payerId: payer.id,
        kind: payer.kind === "bpjs" ? "bpjs" : "other",
        status: "not_started",
        submittedAmount: 0,
        approvedAmount: 0,
        pendingAmount: 0,
        reference: "",
        submittedAt: null,
        verifiedAt: null,
        itemDecisions: {},
        eligibilityItemIds: [],
        notes: "",
        bundle: { base: 0, grouperCode: "", grouperAmount: 0, eklaimNo: "", submittedAt: null },
        receipts: []
      });
      Store.log({
        module: "Pendaftaran",
        action: "ADD_SECOND_PAYOR",
        description: "Menambahkan " + payer.name + " sebagai penjamin kedua pada episode " + episode.id + ". Tarif awal tetap " + episode.tariffSource + ".",
        episodeId: episode.id,
        before: before,
        after: { guarantors: episode.guarantors.length, cobStatus: episode.cobStatus, tariffSource: episode.tariffSource, effectiveAt: episode.guarantors[1].effectiveAt },
        reason: reason
      });
      closeAndRender("CoB aktif. " + payer.name + " ditambahkan sebagai penjamin kedua tanpa mengubah tarif awal.", "success", "Penjamin kedua aktif");
      return;
    }
    if (type === "save-diagnosis") {
      if (!requirePermission("edit_diagnosis")) return;
      const episode = episodeById(field(data, "episodeId"));
      if (episode.claims.some(function (claim) { return claim.status !== "not_started"; })) {
        C.toast("Diagnosis tidak dapat diubah setelah klaim berjalan.", "error", "Terkunci");
        return;
      }
      const before = Object.assign({}, episode.admission);
      episode.admission.diagnosis = field(data, "diagnosis");
      episode.admission.icd10 = field(data, "icd10");
      episode.admission.icd9 = field(data, "icd9");
      episode.admission.procedure = field(data, "procedure");
      episode.coding.icd10 = episode.admission.icd10;
      episode.coding.icd9 = episode.admission.icd9;
      Store.log({
        module: "Pelayanan",
        action: "UPDATE_DIAGNOSIS",
        description: "Memperbarui diagnosis episode " + episode.id + " menjadi " + episode.admission.diagnosis + ".",
        episodeId: episode.id,
        before: before,
        after: Object.assign({}, episode.admission),
        reason: "Perubahan data klinis"
      });
      closeAndRender("Diagnosis dan kode klinis diperbarui.", "success", "Data tersimpan");
      return;
    }
    if (type === "save-coding") {
      saveCoding(data);
      return;
    }
    if (type === "submit-claim") {
      submitClaimForm(data);
      return;
    }
    if (type === "save-claim-verification") {
      saveClaimVerification(data);
      return;
    }
    if (type === "save-bpjs-eligibility") {
      saveBpjsEligibility(data);
      return;
    }
    if (type === "save-bpjs-group") {
      saveBpjsGroup(data);
      return;
    }
    if (type === "save-bpjs-approval") {
      saveBpjsApproval(data);
      return;
    }
    if (type === "save-payment") {
      savePayment(data);
      return;
    }
    if (type === "save-settlement") {
      saveSettlement(data);
      return;
    }
  }

  function handleClick(event) {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === "modal-backdrop") {
      if (event.target === actionEl) C.closeModal();
      return;
    }
    if (action === "close-modal") {
      C.closeModal();
      return;
    }
    if (action === "login") {
      event.preventDefault();
      handleLogin(actionEl.dataset.user);
      return;
    }
    if (action === "logout") {
      event.preventDefault();
      handleLogout();
      return;
    }
    if (action === "open-sidebar") {
      toggleSidebar(true);
      return;
    }
    if (action === "close-sidebar") {
      toggleSidebar(false);
      return;
    }
    if (action === "switch-role-user") {
      event.preventDefault();
      handleSwitchRoleUser(actionEl.dataset.user);
      return;
    }
    if (action === "navigate") {
      event.preventDefault();
      if (actionEl.dataset.order) App.ui.claimOrder = Number(actionEl.dataset.order);
      navigate(actionEl.dataset.route || "dashboard");
      return;
    }
    if (action === "select-episode-go") {
      event.preventDefault();
      if (actionEl.dataset.episode) {
        Store.selectEpisode(actionEl.dataset.episode);
        App.ui.claimOrder = 1;
      }
      navigate(actionEl.dataset.route || "dashboard");
      return;
    }
    if (action === "guide") {
      C.guideModal();
      return;
    }
    if (action === "registration-preset") {
      handleRegistrationPreset(actionEl.dataset.preset);
      return;
    }
    if (action === "open-add-item") {
      openAddItem();
      return;
    }
    if (action === "open-edit-diagnosis") {
      openEditDiagnosis();
      return;
    }
    if (action === "open-add-guarantor") {
      openAddGuarantor();
      return;
    }
    if (action === "reopen-coding") {
      if (!requirePermission("verify_coding")) return;
      const episode = Store.getSelectedEpisode();
      const user = Store.currentUser();
      if (!["admin", "coder"].includes(user.role)) {
        C.toast("Hanya Coder/Admin yang dapat membuka kembali koding.", "error", "Akses ditolak");
        return;
      }
      const before = Object.assign({}, episode.coding);
      episode.coding.status = "pending";
      episode.coding.verifiedBy = null;
      episode.coding.verifiedAt = null;
      Store.log({
        module: "Billing",
        action: "REOPEN_CODING",
        description: "Membuka kembali koding episode " + episode.id + " untuk koreksi.",
        episodeId: episode.id,
        before: before,
        after: Object.assign({}, episode.coding)
      });
      closeAndRender("Koding dibuka kembali. Validasi ulang sebelum klaim.", "warn", "Koding dibuka");
      return;
    }
    if (action === "claim-tab") {
      event.preventDefault();
      App.ui.claimOrder = Number(actionEl.dataset.order || 1);
      navigate("claims", { order: App.ui.claimOrder });
      return;
    }
    if (action === "open-submit-claim") {
      if (!requirePermission("submit_claim")) return;
      App.modals.submitClaim(Store.getSelectedEpisode(), Number(actionEl.dataset.order || App.ui.claimOrder || 1));
      return;
    }
    if (action === "open-verify-claim") {
      if (!requirePermission("verify_claim")) return;
      App.modals.verifyClaim(Store.getSelectedEpisode(), Number(actionEl.dataset.order || App.ui.claimOrder || 1));
      return;
    }
    if (action === "open-bpjs-group") {
      if (!requirePermission("run_grouper")) return;
      const episode = Store.getSelectedEpisode();
      if (!requireBpjsStage(episode)) return;
      App.modals.bpjsGroup(episode, Number(actionEl.dataset.order || App.ui.claimOrder || 1));
      return;
    }
    if (action === "open-bpjs-approval") {
      if (!requirePermission("approve_claim")) return;
      const episode = Store.getSelectedEpisode();
      if (!requireBpjsStage(episode)) return;
      App.modals.bpjsApprove(episode, Number(actionEl.dataset.order || App.ui.claimOrder || 1));
      return;
    }
    if (action === "submit-eklaim") {
      if (!requirePermission("submit_eklaim")) return;
      submitEklaim(Number(actionEl.dataset.order || App.ui.claimOrder || 1));
      return;
    }
    if (action === "focus-bpjs-eligibility") {
      const section = document.getElementById("bpjs-eligibility-section");
      if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "center" });
        section.style.boxShadow = "0 0 0 3px rgba(20,184,166,.18)";
        window.setTimeout(function () { section.style.boxShadow = ""; }, 1400);
      }
      return;
    }
    if (action === "open-payment") {
      if (!requirePermission("record_payment")) return;
      App.modals.payment(Store.getSelectedEpisode());
      return;
    }
    if (action === "open-settlement") {
      if (!Store.canDo("settlement_note") && !Store.canDo("settlement_decision")) {
        C.toast("Role Anda tidak dapat menindaklanjuti selisih.", "error", "Akses ditolak");
        return;
      }
      App.modals.settlement(Store.getSelectedEpisode());
      return;
    }
    if (action === "audit-filter") {
      App.ui.auditFilter = actionEl.dataset.filter || "all";
      render();
      return;
    }
    if (action === "audit-detail") {
      App.modals.auditDetail(actionEl.dataset.id);
      return;
    }
    if (action === "toggle-setting") {
      toggleSetting(actionEl.dataset.setting);
      return;
    }
    if (action === "reset-demo") {
      if (!requirePermission("reset_demo")) return;
      confirmResetDemo();
      return;
    }
    if (action === "confirm-reset-demo") {
      doResetDemo();
      return;
    }
    if (action === "close-episode") {
      confirmCloseEpisode();
      return;
    }
    if (action === "confirm-close-episode") {
      doCloseEpisode();
      return;
    }
    if (action === "export-state") {
      exportState();
      return;
    }
  }

  function submitEklaim(order) {
    if (!requirePermission("submit_eklaim")) return;
    const episode = Store.getSelectedEpisode();
    if (!requireBpjsStage(episode)) return;
    const claim = Store.getClaim(episode, order);
    const payer = Store.getPayerForOrder(episode, order);
    if (!claim || claim.status !== "grouped") {
      C.toast("Bundle & grouper harus selesai sebelum e-Klaim dikirim.", "error", "Status tidak sesuai");
      return;
    }
    const before = { status: claim.status, eklaimNo: claim.bundle.eklaimNo };
    claim.status = "submitted";
    claim.bundle.eklaimNo = Store.nextReference("EKL");
    claim.bundle.submittedAt = U.nowISO();
    Store.log({
      module: "Klaim",
      action: "SUBMIT_EKLAIM",
      description: "Mengirim bundle BPJS ke e-Klaim. Nomor " + claim.bundle.eklaimNo + ", nilai " + U.currency(claim.submittedAmount) + ".",
      episodeId: episode.id,
      before: before,
      after: { status: claim.status, eklaimNo: claim.bundle.eklaimNo },
      reason: "BPJS otomatis dipilih sebagai penjamin CoB"
    });
    Store.addAuditAndSave({
      module: "Klaim",
      action: "AUTO_SELECT_BPJS_PAYOR",
      description: "Sistem memilih " + payer.name + " sebagai penjamin klaim CoB sesuai urutan penjamin episode.",
      episodeId: episode.id,
      before: null,
      after: { payerId: payer.id, order: order, eklaimNo: claim.bundle.eklaimNo }
    });
    closeAndRender("e-Klaim terkirim. Nomor " + claim.bundle.eklaimNo + ". Menunggu hasil persetujuan BPJS.", "success", "e-Klaim terkirim");
  }

  function handleChange(event) {
    const target = event.target;
    if (target.matches("[data-action='switch-role']")) {
      handleRoleSwitch(target.value);
      return;
    }
    if (target.matches("[data-action='select-episode']")) {
      Store.selectEpisode(target.value);
      App.ui.claimOrder = 1;
      render();
      return;
    }
    if (target.id === "reg-cob") {
      const block = document.getElementById("payer-two-block");
      if (block) block.classList.toggle("hidden", !target.checked);
      updatePayerTwoRequired(target.checked);
      return;
    }
    if (target.id === "reg-package") {
      updateRegistrationTotal(target.value);
      return;
    }
    if (target.matches("[data-payment-source]")) {
      const option = target.options[target.selectedIndex];
      const amount = document.getElementById("pay-amount");
      if (amount) {
        amount.value = option.dataset.outstanding || amount.value;
        amount.max = option.dataset.outstanding || amount.max;
      }
      return;
    }
    if (target.matches("[data-bpjs-eligible]")) {
      updateBpjsBaseTotal();
      return;
    }
    if (target.matches("[data-claim-item-check]") || target.matches("[data-verify-approved]")) {
      updateVerifyDifference();
      return;
    }
    if (target.matches("[data-item-qty]") || target.matches("[data-item-price]")) {
      const form = target.closest("form");
      if (!form) return;
      const qty = num(form.querySelector("[data-item-qty]") ? form.querySelector("[data-item-qty]").value : 0);
      const price = num(form.querySelector("[data-item-price]") ? form.querySelector("[data-item-price]").value : 0);
      const preview = document.getElementById("item-net-preview");
      if (preview) preview.textContent = U.currency(qty * price);
    }
  }

  function handleInput(event) {
    const target = event.target;
    if (target.matches("[data-bpjs-eligible]")) updateBpjsBaseTotal();
    if (target.matches("[data-verify-approved]")) updateVerifyDifference();
  }

  function updateBpjsBaseTotal() {
    const list = document.getElementById("bpjs-eligible-list");
    if (!list) return;
    let total = 0;
    list.querySelectorAll("input[data-bpjs-eligible]:checked").forEach(function (input) {
      const row = input.closest(".item-check");
      const amountText = row ? row.querySelector(".amount").textContent : "0";
      total += num(amountText);
    });
    const node = document.getElementById("bpjs-base-total");
    if (node) node.textContent = U.currency(total);
  }

  function updateVerifyDifference() {
    const approvedInput = document.querySelector("[data-verify-approved]");
    if (!approvedInput) return;
    const approved = num(approvedInput.value);
    let selected = 0;
    document.querySelectorAll("[data-claim-item-check]:checked").forEach(function (input) {
      const row = input.closest(".item-check");
      const amountText = row ? row.querySelector(".amount").textContent : "0";
      selected += num(amountText);
    });
    const selectedNode = document.getElementById("verify-selected-total");
    const approvedNode = document.getElementById("verify-approved-display");
    const diffNode = document.getElementById("verify-difference");
    if (selectedNode) selectedNode.textContent = U.currency(selected);
    if (approvedNode) approvedNode.textContent = U.currency(approved);
    if (diffNode) {
      diffNode.textContent = U.currency(Math.abs(selected - approved));
      diffNode.style.color = selected === approved ? "var(--teal-700)" : "var(--amber-700)";
    }
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && App.ui.modal) C.closeModal();
    if (event.key === "Escape") toggleSidebar(false);
  }

  function init() {
    Store.load();
    if (!window.location.hash) window.location.hash = "#/dashboard";
    document.addEventListener("click", handleClick);
    document.addEventListener("submit", handleFormSubmit);
    document.addEventListener("change", handleChange);
    document.addEventListener("input", handleInput);
    document.addEventListener("keydown", handleKeydown);
    window.addEventListener("hashchange", function () {
      toggleSidebar(false);
      render();
    });
    render();
  }

  window.App.render = render;
  window.App.navigate = navigate;
  window.App.handleClick = handleClick;
  document.addEventListener("DOMContentLoaded", init);
})();
