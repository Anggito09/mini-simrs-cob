(function () {
  "use strict";

  const STORAGE_KEY = "periksa-simrs-cob-v1";
  const FLOWSHEET_RESET_KEY = "periksa-simrs-flowsheet-empty-v1";
  const FLOWSHEET_SAMPLE_KEY = "periksa-simrs-flowsheet-sample-v12";
  const BILLING_COMPARE_SAMPLE_KEY = "periksa-simrs-billing-compare-sample-v1";
  const SAMPLE_ENTRY_ID = /^(FS-SAMPLE-|FS-\d+-S\d+$)/;
  const SAMPLE_LAB_ID = /^(LAB-SAMPLE-|LAB-\d+-S\d+$)/;
  const FINAL_STATUSES = ["verified", "partial", "approved", "rejected"];
  const BILLING_SAMPLE_LEGACY_CODES = ["AKM-KLS1", "VST-DPJP", "OBT-BMHP", "LAB-DASAR", "ADM-RANAP"];
  const BILLING_SAMPLE_ADDITIONS = [
    { code: "RAD-THORAX", name: "Foto Thorax PA & USG Abdomen", category: "Penunjang", unit: "Paket", qty: 1, unitPrice: 1500000, date: "2026-11-30" },
    { code: "KEP-LUKA", name: "Perawatan Luka & Tindakan Keperawatan", category: "Tindakan Keperawatan", unit: "Paket", qty: 1, unitPrice: 1000000, date: "2026-11-30" },
    { code: "REH-FISIO", name: "Fisioterapi & Rehabilitasi Medik", category: "Rehabilitasi", unit: "Paket", qty: 1, unitPrice: 750000, date: "2026-11-30" }
  ];

  const ROLE_ACTIONS = {
    admin: ["*"],
    pendaftaran: ["create_episode", "add_guarantor"],
    dokter: ["add_item", "edit_diagnosis"],
    coder: ["save_coding", "verify_coding", "validate_bpjs_items", "run_grouper"],
    kasir: ["record_payment", "settlement_note"],
    verifikator: [
      "submit_claim",
      "verify_claim",
      "validate_bpjs_items",
      "run_grouper",
      "submit_eklaim",
      "approve_claim",
      "settlement_decision",
      "settlement_note"
    ]
  };

  let state = null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function applyFlowsheetReset() {
    try {
      if (window.localStorage.getItem(FLOWSHEET_RESET_KEY)) return false;
      window.localStorage.setItem(FLOWSHEET_RESET_KEY, "1");
    } catch (error) {
      return false;
    }
    (state.episodes || []).forEach(function (episode) {
      if (episode && episode.flowsheet) episode.flowsheet.entries = [];
    });
    return true;
  }

  function applyFlowsheetSample() {
    try {
      if (window.localStorage.getItem(FLOWSHEET_SAMPLE_KEY)) return false;
      window.localStorage.setItem(FLOWSHEET_SAMPLE_KEY, "1");
    } catch (error) {
      return false;
    }
    const episodes = state.episodes || [];
    if (!episodes.length) return false;
    const days = [window.U.todayISO(-4), window.U.todayISO(-3), window.U.todayISO(-2), window.U.todayISO(-1), window.U.todayISO()];
    const labDays = days;

    episodes.forEach(function (episode) {
      if (!episode) return;
      if (!episode.flowsheet) episode.flowsheet = { entries: [] };
      if (!Array.isArray(episode.flowsheet.entries)) episode.flowsheet.entries = [];
      if (!Array.isArray(episode.labResults)) episode.labResults = [];

      episode.flowsheet.entries = episode.flowsheet.entries.filter(function (entry) {
        return !SAMPLE_ENTRY_ID.test(String(entry && entry.id));
      });
      episode.labResults = episode.labResults.filter(function (result) {
        return !SAMPLE_LAB_ID.test(String(result && result.id));
      });

      if (!/(0001|0003)$/.test(String(episode.id || ""))) return;

      days.forEach(function (day, index) {
        if (typeof window.buildSampleFlowsheet === "function") {
          episode.flowsheet.entries = episode.flowsheet.entries.concat(window.buildSampleFlowsheet(episode, day, index));
        }
      });
      labDays.forEach(function (day, index) {
        if (typeof window.buildSampleLabs === "function") {
          episode.labResults = episode.labResults.concat(window.buildSampleLabs(episode, day, index));
        }
      });
    });
    return true;
  }

  function applyBillingCompareSample() {
    try {
      if (window.localStorage.getItem(BILLING_COMPARE_SAMPLE_KEY)) return false;
      window.localStorage.setItem(BILLING_COMPARE_SAMPLE_KEY, "1");
    } catch (error) {
      return false;
    }
    const episode = (state.episodes || []).find(function (item) {
      return item && item.id === "EP-2026-0002";
    });
    if (!episode || !Array.isArray(episode.items)) return false;
    const claimActive = (episode.claims || []).some(function (claim) {
      return claim && (
        claim.status !== "not_started" ||
        Number(claim.submittedAmount || 0) > 0 ||
        Number(claim.approvedAmount || 0) > 0 ||
        Number(claim.pendingAmount || 0) > 0 ||
        Boolean(claim.submittedAt) ||
        Boolean(claim.verifiedAt) ||
        (claim.receipts || []).length > 0
      );
    });
    const paymentActive = (episode.payments || []).some(function (payment) {
      return Number((payment && payment.amount) || 0) > 0;
    });
    if (claimActive || paymentActive || (episode.receipts || []).length > 0) return false;
    const legacyCodes = BILLING_SAMPLE_LEGACY_CODES.slice().sort().join("|");
    const currentCodes = episode.items.map(function (item) { return String(item.code || ""); }).sort().join("|");
    if (currentCodes !== legacyCodes) return false;
    BILLING_SAMPLE_ADDITIONS.forEach(function (sample, index) {
      episode.items.push({
        id: "ITM-EP2-" + (episode.items.length + 1),
        code: sample.code,
        name: sample.name,
        category: sample.category,
        unit: sample.unit,
        qty: sample.qty,
        unitPrice: sample.unitPrice,
        discount: 0,
        net: sample.qty * sample.unitPrice,
        serviceDate: sample.date,
        suggestedPrimary: false,
        createdAt: sample.date + "T10:00:00+07:00",
        addedBy: "dokter"
      });
    });
    if (state.sequences) state.sequences.item = Math.max(Number(state.sequences.item || 0), episode.items.length);
    episode.jknTariff = episode.coordinationScheme === "kapj" ? Math.round(totalItems(episode) / 2) : totalItems(episode);
    return true;
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.episodes)) {
          state = parsed;
          ensureStateShape();
          const reset = applyFlowsheetReset();
          const sample = applyFlowsheetSample();
          const billingSample = applyBillingCompareSample();
          if (reset || sample || billingSample) save();
          return state;
        }
      }
    } catch (error) {
      console.warn("State demo tidak dapat dibaca, memuat data awal.", error);
    }
    state = window.createSeedState();
    applyFlowsheetReset();
    applyFlowsheetSample();
    save();
    return state;
  }

  function ensureStateShape() {
    if (!state.session) state.session = { userId: null };
    if (!state.settings) state.settings = {};
    if (!state.episodes) state.episodes = [];
    if (!state.audit) state.audit = [];
    if (!state.farmasi) state.farmasi = { payer: "umum", items: [] };
    if (!state.farmasi.payer) state.farmasi.payer = "umum";
    if (!Array.isArray(state.farmasi.items)) state.farmasi.items = [];
    if (!state.sequences) {
      state.sequences = {
        episode: 3, claim: 3, receipt: 1, payment: 1, item: 9, audit: (state.audit.length + 1), registration: 1103
      };
    }
    state.episodes.forEach(function (episode) {
      if (!episode.claims) episode.claims = [];
      if (!episode.receipts) episode.receipts = [];
      if (!episode.payments) episode.payments = [];
      if (!episode.settlement) {
        episode.settlement = { status: "open", reason: "", notes: "", decidedBy: null, decidedAt: null, targetPayerId: null };
      }
      if (!episode.coding) {
        episode.coding = { status: "pending", icd10: "", icd9: "", notes: "", verifiedBy: null, verifiedAt: null };
      }
      if (!episode.coordinationScheme) {
        episode.coordinationScheme = inferCoordinationScheme(episode).value;
      }
      if (!episode.flowsheet) {
        episode.flowsheet = { entries: [] };
      }
      if (!Array.isArray(episode.flowsheet.entries)) episode.flowsheet.entries = [];
      episode.flowsheet.entries = episode.flowsheet.entries.filter(function (entry) {
        return !/^FS-DEMO-/.test(String(entry && entry.id));
      });
      if (episode.jknTariff === undefined || episode.jknTariff === null) {
        episode.jknTariff = episode.coordinationScheme === "kapj"
          ? Math.round(totalItems(episode) / 2)
          : totalItems(episode);
      }
      const scheme = schemeByValue(episode.coordinationScheme);
      if (!episode.regulationRef) episode.regulationRef = scheme ? scheme.regulation : "";
    });
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn("Penyimpanan lokal tidak tersedia. Demo berjalan di memori.", error);
      return false;
    }
  }

  function reset() {
    state = window.createSeedState();
    save();
    return state;
  }

  function getState() {
    return state;
  }

  function currentUser() {
    if (!state || !state.session || !state.session.userId) return null;
    return (window.SIMRS_CONST.USERS || []).find(function (user) {
      return user.id === state.session.userId;
    }) || null;
  }

  function getUsers() {
    return window.SIMRS_CONST.USERS;
  }

  function getPayers() {
    return window.SIMRS_CONST.PAYERS;
  }

  function payerById(id) {
    return getPayers().find(function (payer) { return payer.id === id; }) || null;
  }

  function getSchemes() {
    return window.SIMRS_CONST.COORDINATION_SCHEMES || [];
  }

  function schemeByValue(value) {
    return getSchemes().find(function (scheme) { return scheme.value === value; }) || null;
  }

  function inferCoordinationScheme(episode) {
    if (!episode) return schemeByValue("self");
    const first = getPayerForOrder(episode, 1);
    const second = getPayerForOrder(episode, 2);
    const payers = [first, second].filter(Boolean);
    const hasBpjs = payers.some(function (payer) { return payer.kind === "bpjs"; });
    const hasJr = payers.some(function (payer) { return payer.id === "jr"; });
    if (hasJr) return schemeByValue("jasa_raharja");
    if (first && first.kind === "bpjs" && second) return schemeByValue("kapj");
    if (first && first.kind === "bpjs") return schemeByValue("jkn");
    if (first && first.id === "corp") return schemeByValue("self");
    if (first) return schemeByValue("private");
    if (hasBpjs) return schemeByValue("jkn");
    return schemeByValue("self");
  }

  function coordinationScheme(episode) {
    if (!episode) return schemeByValue("jkn") || { value: "jkn", label: "JKN Reguler", short: "JKN", kapj: false, regulation: "", summary: "", priority: [] };
    return schemeByValue(episode.coordinationScheme) || inferCoordinationScheme(episode) || schemeByValue("self");
  }

  function kapjBreakdown(episode) {
    const scheme = coordinationScheme(episode);
    if (!scheme || !scheme.kapj) return null;
    const rules = window.SIMRS_CONST.KAPJ_RULES || {};
    const total = totalItems(episode);
    const jknTariff = Number(episode.jknTariff || 0) || Number(rules.defaultJknTariff || 0);
    const bpjsShare = Math.round(jknTariff * Number(rules.bpjsShare || 0.75));
    const insuranceCap = Math.round(jknTariff * Number(rules.maxInsuranceShare || 1.75));
    const maxHospitalBill = Math.round(jknTariff * Number(rules.maxHospitalBill || 2.5));
    const insuranceShare = Math.max(0, Math.min(total - bpjsShare, insuranceCap));
    const excess = Math.max(0, total - maxHospitalBill);
    const uncovered = Math.max(0, total - bpjsShare - insuranceShare);
    return {
      scheme: scheme,
      total: total,
      jknTariff: jknTariff,
      bpjsShare: bpjsShare,
      insuranceCap: insuranceCap,
      insuranceShare: insuranceShare,
      maxHospitalBill: maxHospitalBill,
      excess: excess,
      uncovered: uncovered,
      withinCap: total <= maxHospitalBill
    };
  }

  function documentSummary(episode) {
    const total = totalItems(episode);
    const settlement = getSettlement(episode);
    const documents = ((episode && episode.guarantors) || []).map(function (guarantor) {
      const payer = payerById(guarantor.payerId);
      const claim = getClaim(episode, guarantor.order);
      const final = isClaimFinal(claim);
      const submitted = claim ? Number(claim.submittedAmount || 0) : 0;
      const approved = final ? Number(claim.approvedAmount || 0) : 0;
      const paid = paidForClaim(episode, guarantor.order);
      return {
        order: guarantor.order,
        role: guarantor.role,
        payer: payer,
        claim: claim,
        final: final,
        status: claim ? claim.status : "not_started",
        submitted: submitted,
        approved: approved,
        pending: final ? Math.max(0, submitted - approved) : 0,
        paid: paid,
        outstanding: Math.max(0, approved - paid)
      };
    });
    return {
      total: total,
      documents: documents,
      settlement: settlement,
      patient: settlement.patient
    };
  }

  function userById(id) {
    return getUsers().find(function (user) { return user.id === id; }) || null;
  }

  function login(userId) {
    const user = userById(userId);
    if (!user) return false;
    state.session.userId = userId;
    log({
      module: "Autentikasi",
      action: "LOGIN",
      description: user.name + " masuk sebagai " + (window.SIMRS_CONST.ROLE_META[user.role] || {}).label + ".",
      before: null,
      after: { userId: user.id, role: user.role }
    });
    save();
    return true;
  }

  function logout() {
    const user = currentUser();
    if (user) {
      log({
        module: "Autentikasi",
        action: "LOGOUT",
        description: user.name + " keluar dari sesi simulasi.",
        before: { userId: user.id, role: user.role },
        after: null
      });
    }
    state.session.userId = null;
    save();
  }

  function switchRole(userId) {
    const previous = currentUser();
    const next = userById(userId);
    if (!next) return false;
    state.session.userId = userId;
    log({
      module: "Autentikasi",
      action: "SWITCH_ROLE",
      description: "Simulasi role beralih dari " + (previous ? previous.name : "tanpa sesi") + " ke " + next.name + ".",
      before: previous ? { userId: previous.id, role: previous.role } : null,
      after: { userId: next.id, role: next.role }
    });
    save();
    return true;
  }

  function log(entry) {
    if (!state) return null;
    const seq = state.sequences.audit++;
    const user = currentUser();
    const record = {
      id: "AUD-" + String(seq).padStart(5, "0"),
      timestamp: window.U.nowISO(),
      userId: user ? user.id : (entry.userId || "system"),
      userName: user ? user.name : (entry.userName || "Sistem"),
      role: user ? user.role : (entry.role || "system"),
      module: entry.module || "Umum",
      action: entry.action || "ACTION",
      description: entry.description || "",
      episodeId: entry.episodeId || null,
      before: entry.before !== undefined ? entry.before : null,
      after: entry.after !== undefined ? entry.after : null,
      reason: entry.reason || "",
      ip: "127.0.0.1"
    };
    state.audit.push(record);
    if (state.audit.length > 800) state.audit = state.audit.slice(-800);
    return record;
  }

  function nextEpisodeId() {
    return "EP-2026-" + String(state.sequences.episode++).padStart(4, "0");
  }

  function nextRegistrationNo() {
    return "REG-2026-" + String(state.sequences.registration++).padStart(4, "0");
  }

  function nextClaimId() {
    return "CLM-2026-" + String(state.sequences.claim++).padStart(4, "0");
  }

  function nextReceiptNo() {
    return "RCPT-2026-" + String(state.sequences.receipt++).padStart(4, "0");
  }

  function nextPaymentNo() {
    return "PAY-2026-" + String(state.sequences.payment++).padStart(4, "0");
  }

  function nextItemId() {
    return "ITM-" + String(state.sequences.item++).padStart(4, "0");
  }

  function nextReference(prefix) {
    const stamp = new Date();
    const y = stamp.getFullYear();
    const m = String(stamp.getMonth() + 1).padStart(2, "0");
    const d = String(stamp.getDate()).padStart(2, "0");
    return prefix + "-" + y + m + d + "-" + String(Math.floor(1000 + Math.random() * 9000));
  }

  function getSelectedEpisode() {
    if (!state) return null;
    return getEpisode(state.selectedEpisodeId) || state.episodes[0] || null;
  }

  function getEpisode(id) {
    if (!state) return null;
    return state.episodes.find(function (episode) { return episode.id === id; }) || null;
  }

  function selectEpisode(id) {
    const episode = getEpisode(id);
    if (!episode) return false;
    state.selectedEpisodeId = id;
    save();
    return true;
  }

  function getGuarantor(episode, order) {
    if (!episode || !episode.guarantors) return null;
    return episode.guarantors.find(function (guarantor) { return guarantor.order === Number(order); }) || null;
  }

  function getPayerForOrder(episode, order) {
    const guarantor = getGuarantor(episode, order);
    return guarantor ? payerById(guarantor.payerId) : null;
  }

  function getClaim(episode, order) {
    if (!episode || !episode.claims) return null;
    return episode.claims.find(function (claim) { return claim.order === Number(order); }) || null;
  }

  function isClaimFinal(claim) {
    return Boolean(claim && FINAL_STATUSES.indexOf(claim.status) !== -1);
  }

  function allClaimsFinal(episode) {
    if (!episode || !episode.claims || !episode.claims.length) return false;
    return episode.claims.every(isClaimFinal);
  }

  function totalItems(episode) {
    return (episode.items || []).reduce(function (total, item) {
      return total + Number(item.net || 0);
    }, 0);
  }

  function approvedTotal(episode) {
    return (episode.claims || []).reduce(function (total, claim) {
      return total + (isClaimFinal(claim) ? Number(claim.approvedAmount || 0) : 0);
    }, 0);
  }

  function paymentsForClaim(episode, claimOrder) {
    return (episode.payments || []).filter(function (payment) {
      return payment.type === "claim" && Number(payment.claimOrder) === Number(claimOrder);
    });
  }

  function paidForClaim(episode, claimOrder) {
    return window.U.sum(paymentsForClaim(episode, claimOrder), function (payment) {
      return payment.amount;
    });
  }

  function paidForPatient(episode) {
    return window.U.sum((episode.payments || []).filter(function (payment) {
      return payment.type === "patient";
    }), function (payment) { return payment.amount; });
  }

  function paidForFollowup(episode) {
    return window.U.sum((episode.payments || []).filter(function (payment) {
      return payment.type === "followup";
    }), function (payment) { return payment.amount; });
  }

  function getSettlement(episode) {
    const total = totalItems(episode);
    const approved = approvedTotal(episode);
    const finalized = allClaimsFinal(episode);
    const gap = Math.max(0, total - approved);
    const decision = (episode.settlement || {}).status || "open";
    const patient = finalized && decision === "patient" ? gap : 0;
    const followup = finalized && decision === "payer" ? gap : 0;
    const unresolved = finalized && ["open", "pending", "dispute", "correction"].indexOf(decision) !== -1 ? gap : 0;

    let claimReceivable = 0;
    (episode.claims || []).forEach(function (claim) {
      if (isClaimFinal(claim)) {
        claimReceivable += Math.max(0, Number(claim.approvedAmount || 0) - paidForClaim(episode, claim.order));
      }
    });
    const patientReceivable = Math.max(0, patient - paidForPatient(episode));
    const followupReceivable = Math.max(0, followup - paidForFollowup(episode));
    const totalReceivable = claimReceivable + patientReceivable + followupReceivable;
    const allPaid = totalReceivable <= 0;
    const canClose = finalized && unresolved === 0 && allPaid && episode.status !== "closed" && total > 0;

    return {
      total: total,
      approved: approved,
      gap: gap,
      finalized: finalized,
      unresolved: unresolved,
      patient: patient,
      followup: followup,
      decision: decision,
      claimReceivable: claimReceivable,
      patientReceivable: patientReceivable,
      followupReceivable: followupReceivable,
      totalReceivable: totalReceivable,
      allPaid: allPaid,
      canClose: canClose
    };
  }

  function episodeStatus(episode) {
    if (!episode) return { label: "Tidak ditemukan", tone: "slate" };
    if (episode.status === "closed") return { label: "Selesai", tone: "teal" };
    const settlement = getSettlement(episode);
    if (!settlement.finalized) return { label: "Dalam proses", tone: "blue" };
    if (settlement.unresolved > 0) return { label: "Belum terselesaikan", tone: "amber" };
    if (settlement.totalReceivable > 0) return { label: "Menunggu pembayaran", tone: "violet" };
    if (settlement.patient > 0) return { label: "Tanggungan pasien", tone: "amber" };
    if (settlement.followup > 0) return { label: "Tagihan susulan", tone: "amber" };
    return { label: "Siap ditutup", tone: "teal" };
  }

  function availableItemsForClaim(episode, order) {
    if (!episode) return [];
    const scheme = coordinationScheme(episode);
    if (scheme && scheme.kapj) return (episode.items || []).slice();
    if (Number(order) === 1) return (episode.items || []).slice();
    const previous = (episode.claims || []).filter(function (claim) {
      return Number(claim.order) < Number(order);
    });
    if (!previous.length || !previous.every(isClaimFinal)) return [];
    return (episode.items || []).filter(function (item) {
      return previous.every(function (claim) {
        return claim.itemDecisions[item.id] !== "covered";
      });
    });
  }

  function itemAllocation(episode, item) {
    const scheme = coordinationScheme(episode);
    if (scheme && scheme.kapj) {
      if (!allClaimsFinal(episode)) {
        return { status: "pending", label: "KAPJ — menunggu verifikasi", tone: "slate" };
      }
      return { status: "kapj", label: "KAPJ — BPJS + asuransi", tone: "teal" };
    }
    const claims = episode.claims || [];
    for (let i = 0; i < claims.length; i += 1) {
      const claim = claims[i];
      if (isClaimFinal(claim) && claim.itemDecisions[item.id] === "covered") {
        const payer = payerById(claim.payerId);
        return {
          status: "covered",
          label: payer ? payer.short : claim.payerId,
          tone: payer ? payer.tone : "teal",
          claimOrder: claim.order
        };
      }
    }
    const pending = claims.some(function (claim) {
      return !isClaimFinal(claim) && claim.status !== "not_started" && claim.itemDecisions[item.id] !== "rejected";
    });
    if (pending) return { status: "pending", label: "Menunggu klaim", tone: "slate" };
    const finalized = allClaimsFinal(episode);
    if (finalized) {
      const decision = (episode.settlement || {}).status || "open";
      if (decision === "patient") return { status: "patient", label: "Tanggungan pasien", tone: "red" };
      if (decision === "payer") return { status: "followup", label: "Tagihan susulan", tone: "amber" };
      return { status: "unresolved", label: "Belum terselesaikan", tone: "amber" };
    }
    return { status: "unallocated", label: "Belum dialokasikan", tone: "slate" };
  }

  function canAccessRoute(role, route) {
    const nav = (window.SIMRS_CONST.NAV || []).find(function (item) { return item.route === route; });
    if (!nav) return true;
    return nav.roles.indexOf(role) !== -1;
  }

  function roleCan(role, action) {
    if (!role) return false;
    const allowed = ROLE_ACTIONS[role] || [];
    return allowed.indexOf("*") !== -1 || allowed.indexOf(action) !== -1;
  }

  function canDo(action) {
    const user = currentUser();
    return Boolean(user && roleCan(user.role, action));
  }

  function codingGate(episode) {
    const bpjsClaim = ((episode && episode.claims) || []).find(function (claim) {
      return claim.kind === "bpjs";
    }) || null;
    const settings = getState().settings || {};
    if (!bpjsClaim) {
      return { required: false, enforced: false, ready: true, canVerify: true, previousFinal: true, receiptsReady: true, waitingFirst: false, claim: null };
    }
    const enforced = Boolean(settings.requireCodingBeforeClaim);
    const previous = bpjsClaim.order > 1 ? getClaim(episode, bpjsClaim.order - 1) : null;
    const previousFinal = bpjsClaim.order === 1 || isClaimFinal(previous);
    const previousReceipts = bpjsClaim.order > 1 ? (episode.receipts || []).filter(function (receipt) {
      return Number(receipt.claimOrder) === bpjsClaim.order - 1;
    }).length : 0;
    const receiptsReady = bpjsClaim.order === 1 || previousReceipts >= 2;
    const verified = Boolean(episode.coding && episode.coding.status === "verified");
    return {
      required: true,
      enforced: enforced,
      ready: verified,
      canVerify: enforced ? previousFinal && receiptsReady : true,
      previousFinal: previousFinal,
      receiptsReady: receiptsReady,
      previousReceipts: previousReceipts,
      waitingFirst: !previousFinal || !receiptsReady,
      claim: bpjsClaim
    };
  }

  function getClaimBase(episode, claim) {
    if (!claim) return 0;
    if (claim.kind === "bpjs") {
      const available = availableItemsForClaim(episode, claim.order);
      const selected = available.filter(function (item) {
        return claim.eligibilityItemIds.indexOf(item.id) !== -1;
      });
      return window.U.sum(selected, function (item) { return item.net; });
    }
    return window.U.sum(availableItemsForClaim(episode, claim.order), function (item) { return item.net; });
  }

  function claimPayable(episode, claim) {
    return isClaimFinal(claim) ? Math.max(0, Number(claim.approvedAmount || 0) - paidForClaim(episode, claim.order)) : 0;
  }

  function paymentOptions(episode) {
    const settlement = getSettlement(episode);
    const options = [];
    (episode.claims || []).forEach(function (claim) {
      if (!isClaimFinal(claim)) return;
      const outstanding = claimPayable(episode, claim);
      if (outstanding > 0) {
        const payer = payerById(claim.payerId);
        options.push({
          key: "claim-" + claim.order,
          type: "claim",
          claimOrder: claim.order,
          payerId: claim.payerId,
          label: payer.name + " — " + (claim.order === 1 ? "Penjamin 1" : "Penjamin " + claim.order),
          outstanding: outstanding
        });
      }
    });
    if (settlement.patientReceivable > 0) {
      options.push({
        key: "patient",
        type: "patient",
        payerId: "patient",
        label: "Pasien — Tanggungan pasien",
        outstanding: settlement.patientReceivable
      });
    }
    if (settlement.followupReceivable > 0) {
      const target = payerById(episode.settlement.targetPayerId);
      options.push({
        key: "followup",
        type: "followup",
        payerId: episode.settlement.targetPayerId || "followup",
        label: "Tagihan susulan — " + (target ? target.name : "penjamin"),
        outstanding: settlement.followupReceivable
      });
    }
    return options;
  }

  function addAuditAndSave(entry) {
    const record = log(entry);
    save();
    return record;
  }

  function receiptFor(episode, id) {
    return (episode.receipts || []).find(function (receipt) { return receipt.id === id; }) || null;
  }

  function claimProgress(episode) {
    const claim1 = getClaim(episode, 1);
    const claim2 = getClaim(episode, 2);
    return {
      codingDone: Boolean(episode.coding && episode.coding.status === "verified"),
      claim1Final: isClaimFinal(claim1),
      claim2Final: claim2 ? isClaimFinal(claim2) : true,
      hasSecond: Boolean(getGuarantor(episode, 2)),
      hasReceipts: (episode.receipts || []).length > 0
    };
  }

  function getLabResults(episode, date) {
    if (!episode) return [];
    let list = Array.isArray(episode.labResults) ? episode.labResults.slice() : [];
    if (date) {
      list = list.filter(function (result) { return result.date === date; });
    }
    return list.sort(function (a, b) {
      return String(a.time || "").localeCompare(String(b.time || ""));
    });
  }

  function getFlowsheet(episode) {
    if (!episode) return { entries: [] };
    if (!episode.flowsheet) episode.flowsheet = { entries: [] };
    if (!Array.isArray(episode.flowsheet.entries)) episode.flowsheet.entries = [];
    return episode.flowsheet;
  }

  function flowsheetEntries(episode, date) {
    const entries = getFlowsheet(episode).entries.slice();
    const filtered = date
      ? entries.filter(function (entry) { return entry.date === date; })
      : entries;
    return filtered.sort(function (a, b) {
      return String(a.date + " " + a.time).localeCompare(String(b.date + " " + b.time));
    });
  }

  function flowsheetDates(episode) {
    const seen = {};
    getFlowsheet(episode).entries.forEach(function (entry) {
      if (entry.date) seen[entry.date] = true;
    });
    return Object.keys(seen).sort();
  }

  function addFlowsheetEntry(episode, entry) {
    const sheet = getFlowsheet(episode);
    const seq = sheet.entries.length + 1;
    const record = Object.assign({
      id: "FS-" + String(episode.id).replace(/[^0-9]/g, "").slice(-6) + "-" + String(seq).padStart(3, "0"),
      createdAt: window.U.nowISO()
    }, entry);
    sheet.entries.push(record);
    return record;
  }

  function updateFlowsheetEntry(episode, id, entry) {
    const sheet = getFlowsheet(episode);
    const existing = sheet.entries.find(function (item) { return item.id === id; });
    if (!existing) return null;
    Object.assign(existing, entry);
    return existing;
  }

  function deleteFlowsheetEntry(episode, id) {
    const sheet = getFlowsheet(episode);
    const before = sheet.entries.length;
    sheet.entries = sheet.entries.filter(function (entry) { return entry.id !== id; });
    return before !== sheet.entries.length;
  }

  function flowsheetTotals(entry) {
    const intakeRows = Array.isArray(entry && entry.intake) ? entry.intake : [];
    const intakeRowsTotal = intakeRows.reduce(function (total, row) {
      return total + Number(row && row.volume ? row.volume : 0);
    }, 0);
    const ngt = Number((entry && entry.ngt && entry.ngt.volume) || 0);
    const output = (entry && entry.output) || {};
    const outputTotal = ["urine", "drainWsd", "ngtVomit", "drain2", "bab", "iwl"].reduce(function (total, key) {
      return total + Number(output[key] || 0);
    }, 0);
    const intake = intakeRowsTotal + ngt;
    return {
      intake: intake,
      intakeRows: intakeRowsTotal,
      ngt: ngt,
      output: outputTotal,
      balance: intake - outputTotal
    };
  }

  window.Store = {
    STORAGE_KEY: STORAGE_KEY,
    load: load,
    save: save,
    reset: reset,
    getState: getState,
    currentUser: currentUser,
    getUsers: getUsers,
    getPayers: getPayers,
    payerById: payerById,
    getSchemes: getSchemes,
    schemeByValue: schemeByValue,
    inferCoordinationScheme: inferCoordinationScheme,
    coordinationScheme: coordinationScheme,
    kapjBreakdown: kapjBreakdown,
    documentSummary: documentSummary,
    userById: userById,
    login: login,
    logout: logout,
    switchRole: switchRole,
    log: log,
    addAuditAndSave: addAuditAndSave,
    nextEpisodeId: nextEpisodeId,
    nextRegistrationNo: nextRegistrationNo,
    nextClaimId: nextClaimId,
    nextReceiptNo: nextReceiptNo,
    nextPaymentNo: nextPaymentNo,
    nextItemId: nextItemId,
    nextReference: nextReference,
    getSelectedEpisode: getSelectedEpisode,
    getEpisode: getEpisode,
    selectEpisode: selectEpisode,
    getGuarantor: getGuarantor,
    getPayerForOrder: getPayerForOrder,
    getClaim: getClaim,
    isClaimFinal: isClaimFinal,
    allClaimsFinal: allClaimsFinal,
    totalItems: totalItems,
    approvedTotal: approvedTotal,
    paidForClaim: paidForClaim,
    paidForPatient: paidForPatient,
    paidForFollowup: paidForFollowup,
    getSettlement: getSettlement,
    episodeStatus: episodeStatus,
    availableItemsForClaim: availableItemsForClaim,
    itemAllocation: itemAllocation,
    canAccessRoute: canAccessRoute,
    roleCan: roleCan,
    canDo: canDo,
    codingGate: codingGate,
    getClaimBase: getClaimBase,
    claimPayable: claimPayable,
    paymentOptions: paymentOptions,
    receiptFor: receiptFor,
    claimProgress: claimProgress,
    getFlowsheet: getFlowsheet,
    getLabResults: getLabResults,
    flowsheetEntries: flowsheetEntries,
    flowsheetDates: flowsheetDates,
    addFlowsheetEntry: addFlowsheetEntry,
    updateFlowsheetEntry: updateFlowsheetEntry,
    deleteFlowsheetEntry: deleteFlowsheetEntry,
    flowsheetTotals: flowsheetTotals
  };
})();
