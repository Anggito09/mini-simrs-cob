(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  const Pages = {};
  App.pages = App.pages || {};
  App.helpers = App.helpers || {};

  function payerToken(episode, order) {
    const payer = Store.getPayerForOrder(episode, order);
    const guarantor = Store.getGuarantor(episode, order);
    if (!payer) return "";
    return '<span class="payer-token">' + C.payerLogo(payer) +
      "<span><strong>" + U.escapeHtml(payer.name) + '</strong><span class="sub">' + U.escapeHtml(guarantor ? (guarantor.role === "first" ? "First Payor" : "Second Payor") : "") + "</span></span></span>";
  }

  function claimAmount(episode, order) {
    const claim = Store.getClaim(episode, order);
    return claim && Store.isClaimFinal(claim) ? Number(claim.approvedAmount || 0) : 0;
  }

  App.helpers.episodeSteps = function (episode) {
    const settlement = Store.getSettlement(episode);
    const gate = Store.codingGate(episode);
    const codingDone = gate.ready;
    const claim1 = Store.getClaim(episode, 1);
    const claim2 = Store.getClaim(episode, 2);
    const hasSecond = Boolean(Store.getGuarantor(episode, 2));
    const payer1 = Store.getPayerForOrder(episode, 1);
    const payer2 = Store.getPayerForOrder(episode, 2);
    const receipts = (episode.receipts || []).length;
    const claim1Final = Store.isClaimFinal(claim1);
    const claim2Final = Store.isClaimFinal(claim2);
    const hasItems = (episode.items || []).length > 0;
    const firstIsBpjs = Boolean(payer1 && payer1.kind === "bpjs");
    const secondIsBpjs = Boolean(payer2 && payer2.kind === "bpjs");
    const firstCodingReady = !gate.enforced || !firstIsBpjs || codingDone;
    const secondCodingReady = !gate.enforced || !secondIsBpjs || codingDone;
    const steps = [
      { label: "Pendaftaran", state: "done" },
      { label: "Pelayanan", state: hasItems ? "done" : "active" }
    ];
    if (hasSecond) {
      if (firstIsBpjs && gate.enforced) {
        steps.push({ label: "Koding BPJS", state: codingDone ? "done" : (hasItems ? "active" : "") });
      }
      steps.push({ label: "Klaim " + (payer1 ? payer1.short : "P1"), state: claim1Final ? "done" : (hasItems && firstCodingReady ? "active" : "") });
      steps.push({ label: "2 Kuitansi", state: receipts >= 2 ? "done" : (claim1Final ? "active" : "") });
      if (secondIsBpjs && !firstIsBpjs && gate.enforced) {
        steps.push({ label: "Koding BPJS", state: codingDone ? "done" : (claim1Final && receipts >= 2 ? "active" : "") });
      }
      steps.push({ label: "Klaim " + (payer2 ? payer2.short : "P2"), state: claim2Final ? "done" : (claim1Final && receipts >= 2 && secondCodingReady ? "active" : "") });
      steps.push({ label: "Kasir & Audit", state: episode.status === "closed" ? "done" : (claim2Final ? "active" : "") });
    } else {
      if (firstIsBpjs && gate.enforced) {
        steps.push({ label: "Koding BPJS", state: codingDone ? "done" : (hasItems ? "active" : "") });
      }
      steps.push({ label: "Klaim " + (payer1 ? payer1.short : "P1"), state: claim1Final ? "done" : (hasItems && firstCodingReady ? "active" : "") });
      steps.push({ label: "Kasir", state: episode.status === "closed" ? "done" : (settlement.finalized ? "active" : "") });
      steps.push({ label: "Audit", state: episode.status === "closed" ? "done" : (settlement.finalized && settlement.allPaid && settlement.unresolved === 0 ? "active" : "") });
    }
    return steps;
  };

  App.helpers.nextAction = function (episode) {
    if (!episode) return null;
    const settlement = Store.getSettlement(episode);
    const gate = Store.codingGate(episode);
    const codingDone = gate.ready;
    const claim1 = Store.getClaim(episode, 1);
    const claim2 = Store.getClaim(episode, 2);
    const hasSecond = Boolean(Store.getGuarantor(episode, 2));
    const payer1 = Store.getPayerForOrder(episode, 1);
    const payer2 = Store.getPayerForOrder(episode, 2);
    const claim1Final = Store.isClaimFinal(claim1);
    const scheme = Store.coordinationScheme(episode);
    const isKapj = Boolean(scheme && scheme.kapj);
    if (!(episode.items || []).length) {
      return { title: "Catat pelayanan", desc: "Tambahkan item layanan sebelum koding dan klaim diproses.", route: "inpatient", role: "pendaftaran", icon: "stethoscope", tone: "blue" };
    }
    if (gate.enforced && payer1 && payer1.kind === "bpjs" && !codingDone) {
      return { title: "Validasi koding BPJS", desc: "Lengkapi ICD-10/ICD-9 dan kunci koding sebelum klaim BPJS diajukan.", route: "billing", role: "coder", icon: "clipboard", tone: "violet" };
    }
    if (!claim1Final) {
      return { title: "Proses klaim " + (payer1 ? payer1.name : "penjamin 1"), desc: "Ajukan klaim, catat hasil verifikasi, dan bentuk dua kuitansi.", route: "claims", order: 1, role: "verifikator", icon: "filecheck", tone: "amber" };
    }
    if (hasSecond && (episode.receipts || []).length < 2) {
      return { title: "Lengkapi dua kuitansi", desc: "Kuitansi dijamin dan tidak dijamin dibentuk dari hasil verifikasi penjamin pertama.", route: "claims", order: 1, role: "verifikator", icon: "receipt", tone: "amber" };
    }
    if (gate.enforced && hasSecond && payer2 && payer2.kind === "bpjs" && !codingDone) {
      return { title: "Validasi koding BPJS", desc: "Hasil " + (payer1 ? payer1.name : "penjamin pertama") + " dan dua kuitansi sudah tersedia. Kunci koding BPJS sebelum tahap klaim BPJS.", route: "billing", role: "coder", icon: "clipboard", tone: "violet" };
    }
    if (hasSecond && !Store.isClaimFinal(claim2)) {
      return { title: "Proses klaim " + (payer2 ? payer2.name : "penjamin 2"), desc: isKapj ? "Catat klaim selisih KAPJ: BPJS 75% tarif JKN, asuransi tambahan menanggung selisih sesuai polis." : "Validasi item sisa, buat bundle, grouper, lalu catat persetujuan.", route: "claims", order: 2, role: "verifikator", icon: "filecheck", tone: isKapj ? "teal" : "blue" };
    }
    if (settlement.unresolved > 0) {
      return { title: "Tindak lanjut sisa Rp" + U.number(settlement.unresolved), desc: "Tentukan status selisih. Jangan otomatis membebankan ke pasien.", route: "cashier", role: "verifikator", icon: "alertTriangle", tone: "amber" };
    }
    if (settlement.totalReceivable > 0) {
      return { title: "Catat penerimaan pembayaran", desc: "Terima dana aktual per penjamin dan rekonsiliasi piutang.", route: "cashier", role: "kasir", icon: "wallet", tone: "teal" };
    }
    if (settlement.canClose) {
      return { title: "Tutup episode", desc: "Semua saldo dan keputusan sudah final. Tutup episode melalui Administrasi.", route: "admin", role: "admin", icon: "circleCheck", tone: "teal" };
    }
    return { title: "Episode selesai", desc: "Seluruh alur penjamin dan rekonsiliasi telah selesai.", route: "audit", role: "admin", icon: "check", tone: "teal" };
  };

  function kpiCards() {
    const state = Store.getState();
    const episodes = state.episodes.filter(function (episode) { return episode.status === "active"; });
    const totalBilling = U.sum(episodes, function (episode) { return Store.totalItems(episode); });
    const approved = U.sum(episodes, function (episode) { return Store.approvedTotal(episode); });
    const unresolved = U.sum(episodes, function (episode) {
      const settlement = Store.getSettlement(episode);
      return settlement.unresolved + settlement.patient + settlement.followup;
    });
    return '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Episode aktif</span><span class="kpi-icon">' + U.icon("bed", 17) + '</span></div><div class="kpi-value">' + episodes.length + '</div><div class="kpi-meta"><strong>' + U.sum(episodes, function (ep) { return ep.guarantors.length; }) + " penjamin</strong><span>terdaftar pada episode berjalan</span></div></div>" +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Tagihan berjalan</span><span class="kpi-icon blue">' + U.icon("receipt", 17) + '</span></div><div class="kpi-value">' + U.currency(totalBilling) + '</div><div class="kpi-meta"><span>Satu total biaya per episode</span></div></div>' +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Nilai disetujui</span><span class="kpi-icon">' + U.icon("circleCheck", 17) + '</span></div><div class="kpi-value">' + U.currency(approved) + '</div><div class="kpi-meta"><strong>' + (totalBilling ? Math.round((approved / totalBilling) * 100) : 0) + "%</strong><span>dari total tagihan aktif</span></div></div>" +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Perlu perhatian</span><span class="kpi-icon amber">' + U.icon("alertTriangle", 17) + '</span></div><div class="kpi-value">' + U.currency(unresolved) + '</div><div class="kpi-meta"><span>belum terselesaikan / tindak lanjut</span></div></div>' +
      "</div>";
  }

  function dashboardSpotlight(episode) {
    if (!episode) {
      return '<div class="episode-spotlight">' + C.emptyState("bed", "Belum ada episode", "Buat episode rawat inap terlebih dahulu untuk memulai simulasi.", '<button class="btn btn-primary" data-action="navigate" data-route="registration">' + U.icon("plus", 15) + "Buat episode</button>") + "</div>";
    }
    const settlement = Store.getSettlement(episode);
    const status = Store.episodeStatus(episode);
    const steps = App.helpers.episodeSteps(episode);
    const next = App.helpers.nextAction(episode);
    const hasSecond = Boolean(Store.getGuarantor(episode, 2));
    const claim1 = Store.getClaim(episode, 1);
    const claim2 = Store.getClaim(episode, 2);
    const p1 = claim1 && Store.isClaimFinal(claim1) ? claim1.approvedAmount : 0;
    const p2 = claim2 && Store.isClaimFinal(claim2) ? claim2.approvedAmount : 0;
    return '<div class="episode-spotlight">' +
      '<div class="spotlight-head"><div class="patient-line">' + C.patientAvatar(episode) +
      '<div class="patient-copy"><div class="flex items-center gap-2 flex-wrap"><h3>' + U.escapeHtml(episode.patient.name) + "</h3>" + U.badge(episode.cobStatus === "single" ? "Single Penjamin" : "CoB · 2 Penjamin", episode.cobStatus === "single" ? "slate" : "teal") + U.badge(status.label, status.tone) + "</div>" +
      '<div class="patient-meta"><span>' + U.icon("file", 12) + U.escapeHtml(episode.patient.rm) + "</span><span>" + U.icon("bed", 12) + U.escapeHtml(episode.admission.ward + " · " + episode.admission.room) + "</span><span>" + U.icon("calendar", 12) + U.formatDate(episode.admission.date) + "</span></div></div></div>" +
      '<div class="text-right"><span class="text-xs muted">Total biaya RS</span><strong class="text-xl" style="display:block;color:var(--navy-900);margin-top:3px">' + U.currency(settlement.total) + "</strong></div></div>" +
      '<div class="payer-strip">' + payerToken(episode, 1) + (hasSecond ? payerToken(episode, 2) : '<span class="pill">' + U.icon("shield", 14) + "Single payor</span>") + '<span class="pill">' + U.icon("route", 14) + "Skema: " + U.escapeHtml((Store.coordinationScheme(episode) || {}).short || "Umum") + '</span><span class="pill">' + U.icon("building", 14) + "Sumber tarif: " + U.escapeHtml(episode.tariffSource) + "</span></div>" +
      C.stepper(steps) +
      '<div class="spotlight-actions">' +
      '<button class="btn btn-primary" data-action="navigate" data-route="billing">' + U.icon("receipt", 15) + "Buka billing</button>" +
      (next ? '<button class="btn btn-soft" data-action="navigate" data-route="' + next.route + '"' + (next.order ? ' data-order="' + next.order + '"' : "") + ">" + U.icon(next.icon, 15) + U.escapeHtml(next.title) + "</button>" : "") +
      '<span class="text-xs muted" style="margin-left:auto">Disetujui: <strong style="color:var(--navy-800)">' + U.currency(settlement.approved) + "</strong></span></div>" +
      "</div>";
  }

  function allocationCard(episode) {
    if (!episode) return '<div class="card"><div class="card-body">' + C.emptyState("activity", "Belum ada data", "Alokasi penjamin akan tampil setelah episode dibuat.") + "</div></div>";
    const settlement = Store.getSettlement(episode);
    const claim1 = Store.getClaim(episode, 1);
    const claim2 = Store.getClaim(episode, 2);
    const p1 = claim1 && Store.isClaimFinal(claim1) ? Number(claim1.approvedAmount || 0) : 0;
    const p2 = claim2 && Store.isClaimFinal(claim2) ? Number(claim2.approvedAmount || 0) : 0;
    const patient = settlement.patient;
    const followup = settlement.followup;
    const unresolved = settlement.unresolved;
    const unallocated = Math.max(0, settlement.total - p1 - p2 - patient - followup - unresolved);
    const segments = [
      { label: "Disetujui penjamin 1", value: p1, color: "var(--teal-600)" },
      { label: "Disetujui penjamin 2", value: p2, color: "var(--blue-600)" },
      { label: settlement.decision === "patient" ? "Tanggungan pasien" : settlement.decision === "payer" ? "Tagihan susulan" : "Belum terselesaikan", value: patient + followup + unresolved, color: "var(--amber-600)" },
      { label: "Belum dialokasikan", value: unallocated, color: "#e8eff2" }
    ];
    const payer1 = Store.getPayerForOrder(episode, 1);
    const payer2 = Store.getPayerForOrder(episode, 2);
    return '<div class="card donut-card"><div class="card-head"><div><div class="card-title">Alokasi biaya episode</div><div class="card-subtitle">Satu total biaya, dipisahkan per penjamin</div></div>' + U.badge(settlement.finalized ? "Final" : "Berjalan", settlement.finalized ? "teal" : "blue") + "</div>" +
      '<div class="card-body"><div class="donut-wrap">' + C.donut(segments, "Total RS", U.currencyShort(settlement.total)) +
      '<div class="legend">' +
      legendRow(payer1 ? payer1.name : "Penjamin 1", p1, "teal") +
      (payer2 ? legendRow(payer2.name, p2, "blue") : "") +
      legendRow(patient > 0 ? "Tanggungan pasien" : followup > 0 ? "Tagihan susulan" : "Belum terselesaikan", patient + followup + unresolved, "amber") +
      (unallocated > 0 ? legendRow("Belum dialokasikan", unallocated, "violet") : "") +
      "</div></div>" +
      '<div class="divider"></div>' +
      '<div class="summary-row"><span>Pengajuan vs disetujui</span><strong>' + U.currency(settlement.approved) + " disetujui</strong></div>" +
      '<div class="summary-row"><span>Belum terselesaikan</span><strong style="color:' + (unresolved > 0 ? "var(--amber-700)" : "var(--teal-700)") + '">' + (settlement.finalized ? U.currency(unresolved) : "Menunggu klaim") + "</strong></div>" +
      "</div></div>";
  }

  function legendRow(label, value, tone) {
    return '<div class="legend-row"><span class="legend-dot ' + tone + '"></span><span class="legend-label">' + U.escapeHtml(label) + '</span><span class="legend-value">' + U.currency(value) + "</span></div>";
  }

  function taskList(episode) {
    const next = App.helpers.nextAction(episode);
    const tasks = [];
    if (episode) {
      const settlement = Store.getSettlement(episode);
      const gate = Store.codingGate(episode);
      const claim1 = Store.getClaim(episode, 1);
      const claim2 = Store.getClaim(episode, 2);
      const payer1 = Store.getPayerForOrder(episode, 1);
      const payer2 = Store.getPayerForOrder(episode, 2);
      const hasSecond = Boolean(Store.getGuarantor(episode, 2));
      const claim1Final = Store.isClaimFinal(claim1);
      const scheme = Store.coordinationScheme(episode);
      const isKapj = Boolean(scheme && scheme.kapj);
      if (gate.enforced && payer1 && payer1.kind === "bpjs" && !gate.ready) {
        tasks.push({ icon: "clipboard", tone: "violet", title: "Validasi koding BPJS", desc: "ICD-10, ICD-9, dan kesiapan klaim BPJS", role: "Coder" });
      }
      if (!claim1Final) {
        tasks.push({ icon: "filecheck", tone: "amber", title: "Klaim " + (payer1 || {}).name, desc: "Ajukan dan catat hasil verifikasi", role: "Verifikator" });
      }
      if (hasSecond && claim1Final && (episode.receipts || []).length < 2) {
        tasks.push({ icon: "receipt", tone: "amber", title: "Lengkapi dua kuitansi", desc: "Kuitansi dijamin dan tidak dijamin dari hasil penjamin pertama", role: "Verifikator" });
      }
      if (gate.enforced && hasSecond && payer2 && payer2.kind === "bpjs" && !gate.ready) {
        tasks.push({ icon: "clipboard", tone: "violet", title: "Validasi koding BPJS", desc: "Dilakukan setelah hasil " + (payer1 ? payer1.name : "penjamin pertama") + " dan dua kuitansi tersedia", role: "Coder" });
      }
      if (hasSecond && !Store.isClaimFinal(claim2)) {
        tasks.push({ icon: "filecheck", tone: isKapj ? "teal" : "blue", title: (isKapj ? "Klaim selisih " : "Bundle & klaim ") + (payer2 || {}).name, desc: isKapj ? "BPJS 75% tarif JKN, asuransi menanggung selisih sesuai polis" : "Gunakan hanya item sisa yang eligible", role: "Verifikator" });
      }
      if (settlement.unresolved > 0) {
        tasks.push({ icon: "alertTriangle", tone: "amber", title: "Tindak lanjut selisih " + U.currency(settlement.unresolved), desc: "Belum otomatis menjadi tanggungan pasien", role: "Verifikator / Kasir" });
      }
      if (settlement.totalReceivable > 0) {
        tasks.push({ icon: "wallet", tone: "teal", title: "Catat penerimaan dana", desc: "Piutang penjamin " + U.currency(settlement.totalReceivable), role: "Kasir" });
      }
      if (!tasks.length) {
        tasks.push({ icon: "circleCheck", tone: "teal", title: "Alur episode selesai", desc: "Seluruh saldo dan keputusan sudah final", role: "Admin" });
      }
    }
    return '<div class="card"><div class="card-head"><div><div class="card-title">Antrean tindakan</div><div class="card-subtitle">Rekomendasi langkah berikutnya</div></div>' + U.icon("activity", 18) + "</div>" +
      '<div class="card-body" style="padding-top:10px"><div class="task-list">' +
      (tasks.length ? tasks.slice(0, 4).map(function (task) {
        return '<div class="task-item"><span class="task-icon ' + task.tone + '">' + U.icon(task.icon, 16) + '</span><div class="task-copy"><strong>' + U.escapeHtml(task.title) + "</strong><span>" + U.escapeHtml(task.desc) + '</span><span class="task-role">' + U.icon("userplus", 11) + U.escapeHtml(task.role) + "</span></div></div>";
      }).join("") : C.emptyState("check", "Tidak ada antrean", "Semua tindakan telah selesai.")) +
      "</div></div>" +
      (next ? '<div class="card-footer"><span class="text-xs muted">Langkah saat ini</span><button class="link-btn" data-action="navigate" data-route="' + next.route + '"' + (next.order ? ' data-order="' + next.order + '"' : "") + ">" + U.escapeHtml(next.title) + U.icon("arrowRight", 12) + "</button></div>" : "") +
      "</div>";
  }

  function recentAudit() {
    const state = Store.getState();
    const logs = U.sortBy(state.audit, function (entry) { return entry.timestamp; }, "desc").slice(0, 5);
    return '<div class="card"><div class="card-head"><div><div class="card-title">Aktivitas terbaru</div><div class="card-subtitle">Jejak audit lintas role</div></div><button class="link-btn" data-action="navigate" data-route="audit">Lihat semua' + U.icon("arrowRight", 12) + "</button></div>" +
      '<div class="card-body" style="padding-top:4px">' +
      (logs.length ? logs.map(function (entry) {
        return '<div class="task-item"><span class="task-icon">' + U.icon(entry.module === "Klaim" ? "filecheck" : entry.module === "Kasir" ? "wallet" : entry.module === "Pelayanan" ? "stethoscope" : entry.module === "Pendaftaran" ? "userplus" : "history", 16) + '</span><div class="task-copy"><strong>' + U.escapeHtml(entry.description) + '</strong><span>' + U.formatDateTime(entry.timestamp) + " · " + U.escapeHtml(entry.userName) + " · " + U.escapeHtml(entry.role) + "</span></div></div>";
      }).join("") : C.emptyState("history", "Belum ada aktivitas", "Audit trail akan muncul setelah ada tindakan.")) +
      "</div></div>";
  }

  function episodeQueue() {
    const episodes = Store.getState().episodes;
    return '<div class="card"><div class="card-head"><div><div class="card-title">Episode rawat inap</div><div class="card-subtitle">Daftar episode demo dan status alokasi</div></div><span class="pill">' + U.icon("users", 14) + episodes.length + " episode</span></div>" +
      '<div class="table-wrap"><table class="data-table queue-table"><thead><tr><th>Pasien</th><th>Penjamin</th><th>Total RS</th><th>Disetujui</th><th>Status</th><th></th></tr></thead><tbody>' +
      episodes.map(function (episode) {
        const settlement = Store.getSettlement(episode);
        const status = Store.episodeStatus(episode);
        return "<tr><td><div class=\"patient-cell\">" + C.avatar(episode.patient.name, "sm") + "<div><strong>" + U.escapeHtml(episode.patient.name) + "</strong><span>" + U.escapeHtml(episode.id + " · " + episode.patient.rm) + "</span></div></div></td>" +
          "<td>" + episode.guarantors.map(function (g) { return U.badge((Store.payerById(g.payerId) || {}).short || g.payerId, (Store.payerById(g.payerId) || {}).tone || "slate", false); }).join(" ") + "</td>" +
          '<td class="strong nowrap">' + U.currency(settlement.total) + "</td>" +
          '<td class="nowrap">' + U.currency(settlement.approved) + "</td>" +
          "<td>" + U.badge(status.label, status.tone) + "</td>" +
          '<td class="actions"><button class="btn btn-sm" data-action="select-episode-go" data-episode="' + episode.id + '" data-route="billing">Buka</button></td></tr>';
      }).join("") +
      "</tbody></table></div></div>";
  }

  const FINANCE_COLORS = ["var(--teal-600)", "var(--blue-600)", "var(--amber-600)", "var(--violet-600)", "var(--coral-600)", "#0ea5e9", "#64748b"];

  function financeReportData() {
    const state = Store.getState();
    const episodes = state.episodes || [];
    const categoryMap = {};
    const payerMap = {};
    const methodMap = {};
    let total = 0;
    let submitted = 0;
    let approved = 0;
    let received = 0;
    let approvedReceivable = 0;
    let pending = 0;
    let patientReceivable = 0;
    let followupReceivable = 0;
    let unresolved = 0;
    let patient = 0;
    let followup = 0;
    let claimCount = 0;
    let paymentCount = 0;

    const rows = episodes.map(function (episode) {
      const settlement = Store.getSettlement(episode);
      const episodePayments = episode.payments || [];
      const episodeReceived = U.sum(episodePayments, function (payment) { return Number(payment.amount || 0); });
      total += settlement.total;
      approved += settlement.approved;
      received += episodeReceived;
      patientReceivable += settlement.patientReceivable;
      followupReceivable += settlement.followupReceivable;
      unresolved += settlement.unresolved;
      patient += settlement.patient;
      followup += settlement.followup;
      paymentCount += episodePayments.length;

      (episode.items || []).forEach(function (item) {
        const key = item.category || "Lainnya";
        const value = Number(item.net || (Number(item.qty || 0) * Number(item.unitPrice || 0)));
        categoryMap[key] = (categoryMap[key] || 0) + value;
      });

      (episode.claims || []).forEach(function (claim) {
        const payer = Store.payerById(claim.payerId);
        if (!payer) return;
        claimCount += 1;
        if (!payerMap[payer.id]) {
          payerMap[payer.id] = { payer: payer, submitted: 0, approved: 0, paid: 0, pending: 0, outstanding: 0, receivable: 0 };
        }
        const claimSubmitted = Number(claim.submittedAmount || 0);
        const claimApproved = Store.isClaimFinal(claim) ? Number(claim.approvedAmount || 0) : 0;
        const claimPaid = Store.paidForClaim(episode, claim.order);
        const claimPending = Store.isClaimFinal(claim) ? Math.max(Number(claim.pendingAmount || 0), Math.max(0, claimSubmitted - claimApproved)) : 0;
        const claimOutstanding = Math.max(0, claimApproved - claimPaid);
        submitted += claimSubmitted;
        approvedReceivable += claimOutstanding;
        pending += claimPending;
        payerMap[payer.id].submitted += claimSubmitted;
        payerMap[payer.id].approved += claimApproved;
        payerMap[payer.id].paid += claimPaid;
        payerMap[payer.id].pending += claimPending;
        payerMap[payer.id].outstanding += claimOutstanding;
        payerMap[payer.id].receivable += claimPending + claimOutstanding;
      });

      episodePayments.forEach(function (payment) {
        const method = payment.method || "Lainnya";
        methodMap[method] = (methodMap[method] || 0) + Number(payment.amount || 0);
      });

      return {
        episode: episode,
        settlement: settlement,
        received: episodeReceived,
        status: Store.episodeStatus(episode)
      };
    });

    const categories = Object.keys(categoryMap).map(function (label) {
      return { label: label, value: categoryMap[label] };
    }).filter(function (item) { return item.value > 0; }).sort(function (a, b) { return b.value - a.value; });

    const payers = Object.keys(payerMap).map(function (key) { return payerMap[key]; }).sort(function (a, b) {
      return (b.receivable + b.approved) - (a.receivable + a.approved);
    });

    const methods = Object.keys(methodMap).map(function (label) {
      return { label: label, value: methodMap[label] };
    }).sort(function (a, b) { return b.value - a.value; });

    const dates = episodes.map(function (episode) { return episode.admission && episode.admission.date; }).filter(Boolean).sort();
    const from = dates.length ? U.formatDate(dates[0]) : "-";
    const to = dates.length ? U.formatDate(dates[dates.length - 1]) : "-";
    const waiting = Math.max(0, total - approved - unresolved - patient - followup);

    return {
      episodes: episodes,
      rows: rows,
      total: total,
      submitted: submitted,
      approved: approved,
      received: received,
      approvedReceivable: approvedReceivable,
      pending: pending,
      patientReceivable: patientReceivable,
      followupReceivable: followupReceivable,
      receivable: approvedReceivable + pending + patientReceivable + followupReceivable,
      unresolved: unresolved,
      waiting: waiting,
      categories: categories,
      payers: payers,
      methods: methods,
      claimCount: claimCount,
      paymentCount: paymentCount,
      range: dates.length ? (from === to ? from : from + " - " + to) : "Belum ada data"
    };
  }

  function financeMetricCard(label, value, meta, icon, tone, primary, progress) {
    const pct = progress === null || progress === undefined ? null : Math.max(0, Math.min(100, Number(progress)));
    return '<article class="finance-kpi ' + (primary ? "primary " : "") + tone + '">' +
      '<div class="finance-kpi-top"><span class="finance-kpi-label">' + U.escapeHtml(label) + '</span><span class="finance-kpi-icon">' + icon + '</span></div>' +
      '<strong class="finance-kpi-value">' + value + '</strong>' +
      '<div class="finance-kpi-meta"><span>' + meta + '</span>' + (pct === null ? "" : "<strong>" + Math.round(pct) + "%</strong>") + '</div>' +
      (pct === null ? "" : '<div class="finance-kpi-track"><span style="width:' + pct + '%"></span></div>') +
      '</article>';
  }

  function financeReportMeta(data) {
    const items = [
      { label: "Periode laporan", value: data.range, icon: "calendar" },
      { label: "Cakupan data", value: data.episodes.length + " episode &middot; " + data.claimCount + " klaim", icon: "bed" },
      { label: "Penerimaan tercatat", value: data.paymentCount + " transaksi", icon: "wallet" },
      { label: "Sumber data", value: "Live dari browser", icon: "shield" }
    ];
    return '<div class="finance-meta">' + items.map(function (item) {
      return '<div class="finance-meta-item"><span class="finance-meta-icon">' + U.icon(item.icon, 15) + '</span><div><span>' + U.escapeHtml(item.label) + '</span><strong>' + item.value + '</strong></div></div>';
    }).join("") + '</div>';
  }

  function financeFlowRow(label, value, total, tone, icon, note) {
    const pct = total ? U.percent(value, total) : 0;
    const width = value > 0 ? Math.max(2, pct) : 0;
    return '<div class="finance-flow-row"><div class="finance-flow-head"><span class="finance-flow-label"><span class="finance-flow-icon ' + tone + '">' + U.icon(icon, 14) + '</span>' + U.escapeHtml(label) + '</span><strong>' + U.currency(value) + '</strong></div>' +
      '<div class="finance-flow-track"><span class="' + tone + '" style="width:' + width + '%"></span></div>' +
      '<div class="finance-flow-sub">' + U.escapeHtml(note) + '</div></div>';
  }

  function financeFlowCard(data) {
    return '<div class="card finance-card"><div class="card-head"><div><div class="card-title">Alur nilai klaim</div><div class="card-subtitle">Dari tagihan rumah sakit hingga dana yang masuk kas</div></div><span class="pill">' + U.icon("activity", 14) + "Live" + '</span></div>' +
      '<div class="card-body">' +
      '<div class="finance-flow">' +
      financeFlowRow("Total tagihan", data.total, data.total, "blue", "receipt", data.episodes.length + " episode dalam laporan") +
      financeFlowRow("Nilai diajukan", data.submitted, data.total, "violet", "filecheck", "Nilai yang diajukan ke penjamin") +
      financeFlowRow("Disetujui penjamin", data.approved, data.total, "teal", "circleCheck", "Nilai yang telah disetujui penjamin") +
      financeFlowRow("Dana diterima", data.received, data.total, "teal", "wallet", "Penerimaan aktual yang sudah tercatat") +
      financeFlowRow("Piutang berjalan", data.receivable, data.total, "amber", "clock", "Disetujui belum dibayar + sisa tidak diakui") +
      financeFlowRow("Menunggu klaim final", data.waiting, data.total, "slate", "alertTriangle", "Belum memiliki keputusan akhir") +
      "</div>" +
      '<div class="finance-flow-note">' + U.icon("info", 15) + '<span>Rumus saldo: total tagihan ' + U.currency(data.total) + " - disetujui " + U.currency(data.approved) + " = " + U.currency(Math.max(0, data.total - data.approved)) + ".</span></div>" +
      "</div></div>";
  }

  function financeCategoryCard(data) {
    if (!data.categories.length) {
      return '<div class="card finance-card"><div class="card-head"><div><div class="card-title">Komposisi biaya layanan</div><div class="card-subtitle">Berdasarkan kategori tindakan</div></div></div><div class="card-body">' + C.emptyState("receipt", "Belum ada biaya", "Tambahkan item layanan pada episode untuk melihat komposisi biaya.") + "</div></div>";
    }
    const segments = data.categories.map(function (item, index) {
      return { label: item.label, value: item.value, color: FINANCE_COLORS[index % FINANCE_COLORS.length] };
    });
    return '<div class="card finance-card"><div class="card-head"><div><div class="card-title">Komposisi biaya layanan</div><div class="card-subtitle">Berdasarkan kategori tindakan</div></div><span class="pill">' + data.categories.length + " kategori" + '</span></div>' +
      '<div class="card-body"><div class="finance-donut-wrap">' + C.donut(segments, "Total tagihan", U.currencyShort(data.total)) +
      '<div class="finance-category-list">' + data.categories.map(function (item, index) {
        const color = FINANCE_COLORS[index % FINANCE_COLORS.length];
        const pct = data.total ? U.percent(item.value, data.total) : 0;
        return '<div class="finance-category-row"><span class="finance-color" style="background:' + color + '"></span><span class="finance-category-name">' + U.escapeHtml(item.label) + '</span><strong>' + U.currency(item.value) + '</strong><span class="finance-category-pct">' + Math.round(pct) + "%</span></div>";
      }).join("") + "</div></div></div></div>";
  }

  function financeEpisodeTable(data) {
    return '<div class="card finance-card"><div class="card-head"><div><div class="card-title">Rincian keuangan per episode</div><div class="card-subtitle">Konsolidasi tagihan, persetujuan, penerimaan, dan piutang</div></div><span class="pill">' + U.icon("list", 14) + data.rows.length + " episode" + '</span></div>' +
      '<div class="table-wrap"><table class="data-table finance-table"><thead><tr><th>Episode / Pasien</th><th>Tanggal</th><th>Penjamin</th><th>Total tagihan</th><th>Disetujui</th><th>Diterima</th><th>Piutang</th><th>Status</th><th></th></tr></thead><tbody>' +
      (data.rows.length ? data.rows.map(function (row) {
        const episode = row.episode;
        const settlement = row.settlement;
        const payers = (episode.guarantors || []).map(function (guarantor) {
          const payer = Store.payerById(guarantor.payerId);
          return U.badge(payer ? payer.short : guarantor.payerId, payer ? payer.tone : "slate", false);
        }).join(" ");
        const episodePending = U.sum((episode.claims || []).filter(function (claim) { return Store.isClaimFinal(claim); }), function (claim) {
          return Math.max(Number(claim.pendingAmount || 0), Math.max(0, Number(claim.submittedAmount || 0) - Number(claim.approvedAmount || 0)));
        });
        const receivable = settlement.totalReceivable + episodePending;
        return '<tr><td><div class="finance-patient">' + C.avatar(episode.patient.name, "sm") + '<div><strong>' + U.escapeHtml(episode.patient.name) + '</strong><span>' + U.escapeHtml(episode.id + " · " + episode.patient.rm) + "</span></div></div></td>" +
          '<td class="nowrap">' + U.escapeHtml(U.formatDate(episode.admission.date)) + "</td>" +
          "<td>" + payers + "</td>" +
          '<td class="strong nowrap">' + U.currency(settlement.total) + "</td>" +
          '<td class="nowrap">' + U.currency(settlement.approved) + "</td>" +
          '<td class="nowrap" style="color:var(--teal-700);font-weight:700">' + U.currency(row.received) + "</td>" +
          '<td class="nowrap ' + (receivable > 0 ? "finance-outstanding" : "muted") + '">' + U.currency(receivable) + "</td>" +
          "<td>" + U.badge(row.status.label, row.status.tone) + "</td>" +
          '<td class="actions"><button class="btn btn-sm" data-action="select-episode-go" data-episode="' + episode.id + '" data-route="billing">Buka</button></td></tr>';
      }).join("") : '<tr><td colspan="9">' + C.emptyState("receipt", "Belum ada episode", "Laporan akan terisi setelah episode dan biaya layanan dibuat.") + "</td></tr>") +
      "</tbody>" +
      (data.rows.length ? '<tfoot><tr><td colspan="3">Total konsolidasi</td><td>' + U.currency(data.total) + "</td><td>" + U.currency(data.approved) + "</td><td>" + U.currency(data.received) + "</td><td>" + U.currency(data.receivable) + '</td><td colspan="2"></td></tr></tfoot>' : "") +
      "</table></div></div>";
  }

  function financeReconciliationCard(data) {
    const rows = [
      { label: "Piutang penjamin", value: data.approvedReceivable + data.pending, note: "Disetujui " + U.currency(data.approvedReceivable) + " + sisa tidak diakui " + U.currency(data.pending), icon: "wallet", tone: "amber" },
      { label: "Menunggu klaim final", value: data.waiting, note: "Belum memiliki keputusan akhir", icon: "clock", tone: "blue" },
      { label: "Belum terselesaikan", value: data.unresolved, note: "Selisih belum diputuskan", icon: "alertTriangle", tone: "violet" },
      { label: "Tanggungan pasien", value: data.patientReceivable, note: "Keputusan eksplisit di kasir", icon: "users", tone: "teal" },
      { label: "Tagihan susulan", value: data.followupReceivable, note: "Ditagihkan kembali ke penjamin", icon: "building", tone: "slate" }
    ];
    return '<div class="card finance-card"><div class="card-head"><div><div class="card-title">Status rekonsiliasi</div><div class="card-subtitle">Posisi saldo lintas episode</div></div>' + U.icon("shield", 18) + '</div>' +
      '<div class="card-body finance-recon-list">' + rows.map(function (row) {
        return '<div class="finance-recon-row"><span class="finance-recon-icon ' + row.tone + '">' + U.icon(row.icon, 15) + '</span><div class="finance-recon-copy"><strong>' + U.escapeHtml(row.label) + '</strong><span>' + U.escapeHtml(row.note) + '</span></div><strong class="finance-recon-value">' + U.currency(row.value) + "</strong></div>";
      }).join("") + "</div></div>";
  }

  function financeMethodCard(data) {
    const body = data.methods.length ? '<div class="finance-method-list">' + data.methods.map(function (method) {
      const pct = data.received ? U.percent(method.value, data.received) : 0;
      return '<div class="finance-method-row"><div class="finance-method-head"><span>' + U.icon("creditCard", 14) + U.escapeHtml(method.label) + '</span><strong>' + U.currency(method.value) + '</strong></div><div class="finance-method-track"><span style="width:' + Math.max(method.value > 0 ? 2 : 0, pct) + '%"></span></div></div>';
    }).join("") + "</div>" : '<div class="finance-mini-empty">' + U.icon("wallet", 20) + '<div><strong>Belum ada penerimaan</strong><span>Transaksi kasir akan tampil di sini setelah dana diterima.</span></div></div>';
    return '<div class="card finance-card"><div class="card-head"><div><div class="card-title">Penerimaan per metode</div><div class="card-subtitle">Distribusi dana aktual</div></div><span class="pill">' + U.currency(data.received) + '</span></div><div class="card-body">' + body + "</div></div>";
  }

  Pages.dashboard = function () {
    const data = financeReportData();
    const approvedRate = data.total ? U.percent(data.approved, data.total) : 0;
    const collectionRate = data.total ? U.percent(data.received, data.total) : 0;
    const receivableRate = data.total ? U.percent(data.receivable, data.total) : 0;
    return C.pageHeader(
      "Laporan keuangan",
      "Konsolidasi tagihan, persetujuan penjamin, penerimaan kas, piutang, dan saldo yang belum final.",
      '<button class="btn" data-action="export-finance">' + U.icon("download", 15) + 'Ekspor CSV</button><button class="btn" data-action="guide">' + U.icon("help", 15) + "Panduan laporan</button>",
      "Laporan konsolidasi · " + U.formatDateLong(new Date())
    ) +
      financeReportMeta(data) +
      '<div class="finance-kpi-grid">' +
      financeMetricCard("Total tagihan", U.currency(data.total), data.episodes.length + " episode &middot; " + data.claimCount + " klaim", U.icon("receipt", 18), "blue", true, null) +
      financeMetricCard("Nilai disetujui", U.currency(data.approved), "Dari total tagihan berjalan", U.icon("circleCheck", 18), "teal", false, approvedRate) +
      financeMetricCard("Dana diterima", U.currency(data.received), "Penerimaan aktual tercatat", U.icon("wallet", 18), "teal", false, collectionRate) +
      financeMetricCard("Saldo belum selesai", U.currency(data.receivable), "Termasuk pending " + U.currency(data.pending), U.icon("clock", 18), "amber", false, receivableRate) +
      "</div>" +
      '<div class="finance-report-grid">' + financeFlowCard(data) + financeCategoryCard(data) + "</div>" +
      '<div class="finance-report-grid finance-report-grid-wide">' + financeEpisodeTable(data) + '<aside class="side-stack">' + financeReconciliationCard(data) + financeMethodCard(data) + "</aside></div>";
  };

  function optionPayers(selected) {
    return Store.getPayers().map(function (payer) {
      return '<option value="' + payer.id + '" ' + (selected === payer.id ? "selected" : "") + ">" + U.escapeHtml(payer.name) + "</option>";
    }).join("");
  }

  function optionCobTypes(selected) {
    return window.SIMRS_CONST.COB_TYPES.map(function (type) {
      return '<option value="' + type.value + '" ' + (selected === type.value ? "selected" : "") + ">" + U.escapeHtml(type.label) + "</option>";
    }).join("");
  }

  function optionSchemes(selected) {
    return (window.SIMRS_CONST.COORDINATION_SCHEMES || []).map(function (scheme) {
      return '<option value="' + scheme.value + '" ' + (selected === scheme.value ? "selected" : "") + ">" + U.escapeHtml(scheme.label) + "</option>";
    }).join("");
  }

  Pages.registration = function () {
    const today = U.todayISO();
    return C.pageHeader(
      "Pendaftaran rawat inap",
      "Buat episode baru dengan satu atau dua penjamin. CoB dapat ditetapkan sejak awal tanpa mengubah total biaya rumah sakit.",
      '<button class="btn" data-action="guide">' + U.icon("help", 15) + "Alur pendaftaran</button>",
      "Admisi & Penjamin"
    ) +
      '<div class="preset-grid">' +
      '<button class="preset-card" data-action="registration-preset" data-preset="jr-bpjs"><span class="preset-icon">' + U.icon("route", 16) + '</span><span><strong>CoB Jasa Raharja → BPJS</strong><span>Paket 40 jt · JR first · BPJS second · COB C</span></span></button>' +
      '<button class="preset-card" data-action="registration-preset" data-preset="single-bpjs"><span class="preset-icon">' + U.icon("shield", 16) + '</span><span><strong>Single BPJS</strong><span>Paket 10 jt · alur lama tanpa panel CoB</span></span></button>' +
      '<button class="preset-card" data-action="registration-preset" data-preset="bpjs-private"><span class="preset-icon">' + U.icon("users", 16) + '</span><span><strong>KAPJ BPJS + Asuransi</strong><span>Paket 40 jt · BPJS first · asuransi tambahan</span></span></button>' +
      '<button class="preset-card" data-action="registration-preset" data-preset="private-primary"><span class="preset-icon">' + U.icon("building", 16) + '</span><span><strong>Asuransi Mandiri</strong><span>Asuransi sebagai penjamin utama sesuai polis</span></span></button>' +
      "</div>" +
      '<div class="registration-layout">' +
      '<form class="card" id="registration-form" data-form="create-episode" autocomplete="off"><div class="card-body">' +
      '<div class="form-section"><div class="form-section-title"><span class="step-no">1</span>Identitas pasien</div>' +
      '<div class="form-grid three">' +
      '<div class="form-group span-2"><label class="field-label" for="reg-name">Nama pasien <span class="req">*</span></label><input class="input" id="reg-name" name="patientName" value="Ahmad Fauzi" required></div>' +
      '<div class="form-group"><label class="field-label" for="reg-rm">No. rekam medis</label><input class="input" id="reg-rm" name="rm" value="RM-2026-1044"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-nik">NIK</label><input class="input" id="reg-nik" name="nik" value="3273010101900012"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-gender">Jenis kelamin</label><select class="select" id="reg-gender" name="gender"><option>Laki-laki</option><option>Perempuan</option></select></div>' +
      '<div class="form-group"><label class="field-label" for="reg-dob">Tanggal lahir</label><input class="input" id="reg-dob" name="birthDate" type="date" value="1990-01-01"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-phone">Telepon</label><input class="input" id="reg-phone" name="phone" value="0813-2200-1188"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-blood">Golongan darah</label><select class="select" id="reg-blood" name="bloodType"><option>O</option><option>A</option><option>B</option><option>AB</option><option>-</option></select></div>' +
      '<div class="form-group span-3"><label class="field-label" for="reg-address">Alamat</label><input class="input" id="reg-address" name="address" value="Jl. Pasteur No. 88, Bandung"></div>' +
      "</div></div>" +
      '<div class="form-section"><div class="form-section-title"><span class="step-no">2</span>Admisi rawat inap</div>' +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="reg-date">Tanggal masuk</label><input class="input" id="reg-date" name="admissionDate" type="date" value="' + today + '"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-time">Jam masuk</label><input class="input" id="reg-time" name="admissionTime" type="time" value="10:30"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-class">Kelas</label><select class="select" id="reg-class" name="patientClass"><option>VIP</option><option>Kelas 1</option><option>Kelas 2</option><option>Kelas 3</option></select></div>' +
      '<div class="form-group"><label class="field-label" for="reg-ward">Ruang</label><input class="input" id="reg-ward" name="ward" value="Rawat Inap Melati"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-room">Kamar / Bed</label><input class="input" id="reg-room" name="room" value="VIP-205"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-doctor">DPJP</label><input class="input" id="reg-doctor" name="doctor" value="dr. Andi Pratama, Sp.PD"></div>' +
      '<div class="form-group span-2"><label class="field-label" for="reg-diagnosis">Diagnosis awal</label><input class="input" id="reg-diagnosis" name="diagnosis" value="Observasi cedera pasca kecelakaan"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-icd">ICD-10 awal</label><input class="input" id="reg-icd" name="icd10" value="T14.9"></div>' +
      "</div></div>" +
      '<div class="form-section"><div class="form-section-title"><span class="step-no">3</span>Penjamin & CoB</div>' +
      '<div class="form-grid three mb-3">' +
      '<div class="form-group span-2"><label class="field-label" for="reg-scheme">Mekanisme koordinasi penjamin</label><select class="select" id="reg-scheme" name="coordinationScheme">' + optionSchemes("jasa_raharja") + '</select><span class="field-help">Urutan penjamin tidak dibuat permanen. Pilih skema sesuai jenis perlindungan, penyebab pelayanan, polis, dan perjanjian kerja sama.</span></div>' +
      '<div class="form-group"><label class="field-label" for="reg-jkn-tariff">Tarif JKN (dasar KAPJ)</label><input class="input" id="reg-jkn-tariff" name="jknTariff" type="number" min="0" step="1000" value="20000000"><span class="field-help">Dipakai untuk skema KAPJ: BPJS 75%, asuransi maks 175%, tagihan RS maks 250% tarif JKN.</span></div>' +
      "</div>" +
      '<div class="alert alert-blue mb-3" id="reg-scheme-note">' + U.icon("info", 18) + '<div><strong>Penjamin pertama bisa berbeda</strong><span class="text-sm">Jasa Raharja menjadi penjamin pertama pada kecelakaan lalu lintas; asuransi swasta dapat menjadi penjamin utama sesuai polis; BPJS tetap menjadi penjamin pertama pada skema JKN/KAPJ. Urutan pada form ini mengikuti skema yang dipilih.</span></div></div>' +
      '<div class="check-row mb-3"><input type="checkbox" id="reg-cob" name="cobEnabled" checked><label for="reg-cob">Aktifkan Multiple Penjamin / CoB<small>Data penjamin pertama dan kedua diisi dalam satu episode. Tarif awal mengikuti penjamin pertama.</small></label></div>' +
      '<div class="payer-form-card"><div class="payer-form-head">' + C.payerLogo("jr") + "<strong>Penjamin 1 — First Payor</strong><span>Wajib</span></div>" +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="reg-payer1">Nama penjamin</label><select class="select" id="reg-payer1" name="payer1Id" data-payer-select="1">' + optionPayers("jr") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="reg-card1">No. peserta / No. kartu</label><input class="input" id="reg-card1" name="payer1Card" value="JR-2026-99001"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-policy1">No. polis / jaminan</label><input class="input" id="reg-policy1" name="payer1Policy" value="POL-JR-2026-441"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-cardtype1">Tipe kartu</label><select class="select" id="reg-cardtype1" name="payer1CardType"><option>Kartu Jaminan</option><option>Kartu BPJS</option><option>Kartu Asuransi</option></select></div>' +
      '<div class="form-group"><label class="field-label" for="reg-tariff1">Group tarif perusahaan</label><input class="input" id="reg-tariff1" name="payer1TariffGroup" value="Tarif Jasa Raharja — VIP"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-type1">Tipe COB</label><select class="select" id="reg-type1" name="payer1CobType">' + optionCobTypes("C") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="reg-from1">Tanggal aktif</label><input class="input" id="reg-from1" name="payer1ValidFrom" type="date" value="' + today + '"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-to1">Tanggal expired</label><input class="input" id="reg-to1" name="payer1ValidTo" type="date" value="2027-12-31"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-ket1">Keterangan</label><input class="input" id="reg-ket1" name="payer1Notes" value="Penjamin pertama"></div>' +
      "</div></div>" +
      '<div class="payer-form-card" id="payer-two-block"><div class="payer-form-head">' + C.payerLogo("bpjs") + "<strong>Penjamin 2 — Second Payor</strong><span>CoB</span></div>" +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="reg-payer2">Nama penjamin</label><select class="select" id="reg-payer2" name="payer2Id" data-payer-select="2">' + optionPayers("bpjs") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="reg-card2">No. peserta / No. kartu</label><input class="input" id="reg-card2" name="payer2Card" value="0001234567890"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-policy2">No. polis / jaminan</label><input class="input" id="reg-policy2" name="payer2Policy" value="-"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-cardtype2">Tipe kartu</label><select class="select" id="reg-cardtype2" name="payer2CardType"><option>Kartu BPJS</option><option>Kartu Jaminan</option><option>Kartu Asuransi</option></select></div>' +
      '<div class="form-group"><label class="field-label" for="reg-tariff2">Group tarif perusahaan</label><input class="input" id="reg-tariff2" name="payer2TariffGroup" value="Tarif INA-CBG — VIP"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-type2">Tipe COB</label><select class="select" id="reg-type2" name="payer2CobType">' + optionCobTypes("C") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="reg-from2">Tanggal aktif</label><input class="input" id="reg-from2" name="payer2ValidFrom" type="date" value="' + today + '"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-to2">Tanggal expired</label><input class="input" id="reg-to2" name="payer2ValidTo" type="date" value="2027-12-31"></div>' +
      '<div class="form-group"><label class="field-label" for="reg-ket2">Keterangan</label><input class="input" id="reg-ket2" name="payer2Notes" value="COB tipe C — BPJS second payor"></div>' +
      "</div></div>" +
      '<div class="form-grid mt-3">' +
      '<div class="form-group"><label class="field-label" for="reg-package">Paket layanan demo</label><select class="select" id="reg-package" name="packagePreset"><option value="40">Rawat inap Rp40.000.000 (8 item)</option><option value="10">Rawat inap Rp10.000.000 (5 item)</option><option value="none">Kosong — input manual di pelayanan</option></select><span class="field-help">Total ini menjadi total biaya RS dan dapat diubah kembali di menu pelayanan.</span></div>' +
      '<div class="form-group"><label class="field-label" for="reg-note">Catatan admisi</label><input class="input" id="reg-note" name="notes" value="Data dummy simulasi CoB"></div>' +
      "</div></div>" +
      '<div class="form-actions"><button type="button" class="btn" data-action="navigate" data-route="dashboard">Batal</button><button type="submit" class="btn btn-primary">' + U.icon("check", 15) + "Simpan & buka rawat inap</button></div>" +
      "</div></form>" +
      '<aside class="sticky-side side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Ringkasan pendaftaran</div><div class="card-subtitle">Validasi sebelum menyimpan</div></div>' + U.icon("clipboard", 18) + "</div><div class=\"card-body\"><div class=\"summary-list\">" +
      '<div class="summary-row"><span>Episode</span><strong>Baru · rawat inap</strong></div>' +
      '<div class="summary-row"><span>Mekanisme</span><strong id="reg-summary-scheme">Jasa Raharja → BPJS</strong></div>' +
      '<div class="summary-row"><span>Penjamin pertama</span><strong>Wajib · menentukan tarif</strong></div>' +
      '<div class="summary-row"><span>Penjamin kedua</span><strong>CoB / opsional</strong></div>' +
      '<div class="summary-row"><span>Kuitansi penjamin</span><strong>Dibentuk setelah verifikasi</strong></div>' +
      '<div class="summary-row"><span>Selisih klaim</span><strong>Belum terselesaikan</strong></div>' +
      "</div><div class=\"summary-total\"><span>Total paket demo</span><strong>Rp40.000.000</strong></div>" +
      '<div class="alert alert-blue mt-3">' + U.icon("info", 18) + "<div><strong>Penjamin berbeda</strong><span class=\"text-sm\">Sistem menolak penjamin yang sama dipilih dua kali. Tarif awal tetap mengikuti penjamin pertama.</span></div></div>" +
      '<div class="alert alert-amber mt-2">' + U.icon("alertTriangle", 18) + "<div><strong>Tarif tidak berubah otomatis</strong><span class=\"text-sm\">Jika penjamin kedua ditambahkan di tengah perawatan, transaksi lama tidak dihitung ulang tanpa otorisasi.</span></div></div>" +
      '<div class="divider"></div><div class="text-xs muted">Setelah disimpan, episode langsung berstatus aktif dan siap menerima item pelayanan.</div></div></div>' +
      '<div class="card"><div class="card-body"><div class="flex items-center gap-2"><span class="task-icon violet">' + U.icon("shield", 16) + '</span><div><strong style="font-size:11px;color:var(--navy-800)">Prinsip data</strong><p class="text-xs muted mt-1">Data pasien pada demo ini fiktif dan disimpan di browser Anda.</p></div></div></div></div>' +
      "</aside></div>";
  };

  function itemStatusBadge(episode, item) {
    const allocation = Store.itemAllocation(episode, item);
    return U.badge(allocation.label, allocation.tone);
  }

  function inpatientBanner(episode) {
    const status = Store.episodeStatus(episode);
    const total = Store.totalItems(episode);
    const hasSecond = Boolean(Store.getGuarantor(episode, 2));
    return '<div class="episode-banner"><div class="banner-main">' + C.patientAvatar(episode) +
      '<div class="patient-copy"><div class="flex items-center gap-2 flex-wrap"><h2>' + U.escapeHtml(episode.patient.name) + "</h2>" + U.badge(episode.cobStatus === "single" ? "Single Penjamin" : "CoB · 2 Penjamin", episode.cobStatus === "single" ? "slate" : "teal") + U.badge(status.label, status.tone) + "</div>" +
      '<div class="banner-info"><span>' + U.icon("file", 12) + U.escapeHtml(episode.id + " · " + episode.patient.rm) + "</span><span>" + U.icon("calendar", 12) + U.formatDate(episode.admission.date) + " " + U.escapeHtml(episode.admission.time) + "</span><span>" + U.icon("bed", 12) + U.escapeHtml(episode.admission.ward + " · " + episode.admission.room) + "</span><span>" + U.icon("stethoscope", 12) + U.escapeHtml(episode.admission.doctor) + "</span></div>" +
      '<div class="payer-strip">' + episode.guarantors.map(function (g) {
        const payer = Store.payerById(g.payerId);
        return payer ? '<span class="pill">' + C.payerLogo(payer) + U.escapeHtml(payer.short + " · " + (g.role === "first" ? "First" : "Second")) + "</span>" : "";
      }).join("") + "</div></div></div>" +
      '<div class="banner-side"><div class="banner-total"><span>Total biaya RS</span><strong>' + U.currency(total) + "</strong></div>" +
      '<div class="flex gap-1 flex-wrap">' +
      (hasSecond ? "" : '<button class="btn btn-sm btn-soft" data-action="open-add-guarantor">' + U.icon("userplus", 14) + "Tambah penjamin 2</button>") +
      '<button class="btn btn-sm" data-action="open-edit-diagnosis">' + U.icon("edit", 14) + "Edit diagnosis</button>" +
      '<button class="btn btn-sm btn-primary" data-action="open-add-item">' + U.icon("plus", 14) + "Tambah layanan</button>" +
      "</div></div></div>";
  }

  Pages.inpatient = function () {
    const episode = Store.getSelectedEpisode();
    if (!episode) {
      return C.pageHeader("Rawat inap", "Belum ada episode terpilih.", "", "Pelayanan") + '<div class="card">' + C.emptyState("bed", "Tidak ada episode", "Buat episode dari menu pendaftaran untuk mulai mencatat pelayanan.", '<button class="btn btn-primary" data-action="navigate" data-route="registration">Buat episode</button>') + "</div>";
    }
    const claimsStarted = episode.claims.some(function (claim) { return claim.status !== "not_started"; });
    const canEdit = Store.canDo("add_item") && !claimsStarted && episode.status !== "closed";
    const canGuarantor = Store.canDo("add_guarantor") && !claimsStarted && !Store.getGuarantor(episode, 2) && episode.status !== "closed";
    const total = Store.totalItems(episode);
    return C.pageHeader(
      "Pelayanan rawat inap",
      "Seluruh tindakan, obat, dan biaya dicatat pada episode yang sama. Penambahan penjamin tidak membuat episode baru.",
      '<button class="btn" data-action="navigate" data-route="billing">' + U.icon("receipt", 15) + "Billing & koding</button>",
      "Episode " + episode.id
    ) +
      inpatientBanner(episode) +
      (claimsStarted ? '<div class="alert alert-amber mb-3">' + U.icon("lock", 19) + "<div><strong>Billing dikunci</strong><span class=\"text-sm\">Klaim sudah mulai diproses. Penambahan item atau penjamin memerlukan koreksi terotorisasi agar nilai klaim tidak berubah diam-diam.</span></div></div>" : "") +
      '<div class="inpatient-grid">' +
      '<div class="side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Rincian layanan</div><div class="card-subtitle">' + (episode.items || []).length + " transaksi · total episode " + U.currency(total) + '</div></div><span class="pill">' + U.icon("receipt", 14) + "Billing tunggal</span></div>" +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode / layanan</th><th>Tanggal</th><th>Qty</th><th class="num">Tarif</th><th class="num">Nilai bersih</th><th>Alokasi</th></tr></thead><tbody>' +
      (episode.items.length ? episode.items.map(function (item) {
        return "<tr><td><span class=\"strong\">" + U.escapeHtml(item.name) + "</span><span class=\"sub\">" + U.escapeHtml(item.code + " · " + item.category) + "</span></td>" +
          "<td>" + U.formatDate(item.serviceDate) + "</td>" +
          "<td>" + U.escapeHtml(item.qty + " " + item.unit) + "</td>" +
          '<td class="num">' + U.currency(item.unitPrice) + "</td>" +
          '<td class="num item-total">' + U.currency(item.net) + "</td>" +
          "<td>" + itemStatusBadge(episode, item) + "</td></tr>";
      }).join("") : '<tr><td colspan="6">' + C.emptyState("receipt", "Belum ada layanan", "Tambahkan tindakan pertama untuk episode ini.", (Store.canDo("add_item") && !claimsStarted ? '<button class="btn btn-sm btn-primary" data-action="open-add-item">Tambah layanan</button>' : "")) + "</td></tr>") +
      "</tbody></table></div>" +
      '<div class="table-footer"><div class="total"><span>Total biaya RS</span><strong>' + U.currency(total) + "</strong></div>" +
      (canEdit ? '<button class="btn btn-sm btn-primary" data-action="open-add-item">' + U.icon("plus", 14) + "Tambah layanan</button>" : '<span class="text-xs muted">' + U.escapeHtml(!Store.canDo("add_item") ? "Role Anda tidak dapat menambah layanan." : "Billing telah dikunci.") + "</span>") +
      "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Status koding & klinis</div><div class="card-subtitle">Kesiapan data untuk klaim</div></div>' + U.badge(episode.coding.status === "verified" ? "Terkunci" : "Belum validasi", episode.coding.status === "verified" ? "teal" : "amber") + "</div>" +
      '<div class="card-body"><div class="code-pair"><div class="code-chip"><span>ICD-10</span><strong>' + U.escapeHtml(episode.admission.icd10 || "-") + '</strong></div><div class="code-chip"><span>ICD-9</span><strong>' + U.escapeHtml(episode.admission.icd9 || "-") + '</strong></div></div><p class="text-sm muted mt-2">' + U.escapeHtml(episode.admission.diagnosis) + "</p>" +
      '<div class="flex gap-1 mt-3"><button class="btn btn-sm" data-action="navigate" data-route="billing">' + U.icon("clipboard", 14) + "Buka koding</button>" + (canGuarantor ? '<button class="btn btn-sm btn-soft" data-action="open-add-guarantor">' + U.icon("userplus", 14) + "Tambah penjamin</button>" : "") + "</div></div></div>" +
      "</div>" +
      '<aside class="side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Data admisi</div><div class="card-subtitle">Identitas & penjamin</div></div>' + U.icon("userplus", 17) + "</div><div class=\"card-body\">" +
      C.infoRow("No. episode", '<span class="mono">' + U.escapeHtml(episode.id) + "</span>") +
      C.infoRow("No. registrasi", '<span class="mono">' + U.escapeHtml(episode.regNo) + "</span>") +
      C.infoRow("Rekam medis", U.escapeHtml(episode.patient.rm)) +
      C.infoRow("NIK", U.escapeHtml(episode.patient.nik)) +
      C.infoRow("Usia", U.ageFromDob(episode.patient.birthDate)) +
      C.infoRow("Kelas", U.escapeHtml(episode.admission.class)) +
      C.infoRow("Diagnosis", U.escapeHtml(episode.admission.diagnosis)) +
      "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Penjamin episode</div><div class="card-subtitle">Urutan & masa berlaku</div></div>' + U.badge(episode.guarantors.length + " penjamin", episode.guarantors.length > 1 ? "teal" : "slate") + "</div><div class=\"card-body\"><div class=\"guarantor-list\">" +
      episode.guarantors.map(function (g) {
        const payer = Store.payerById(g.payerId);
        return '<div class="guarantor-card">' + C.payerLogo(payer) + '<div class="copy"><strong>' + U.escapeHtml(payer.name) + "</strong><span>" + U.escapeHtml(g.cardNo) + " · " + U.escapeHtml(g.role === "first" ? "First Payor" : "Second Payor") + "</span>" + U.badge("Tervalidasi", "teal") + "</div></div>";
      }).join("") +
      "</div>" + (Store.getGuarantor(episode, 2) ? "" : '<div class="alert alert-blue mt-3">' + U.icon("plus", 18) + "<div><strong>CoB belum aktif</strong><span class=\"text-sm\">Tambahkan penjamin kedua sebelum klaim diproses. Tarif awal tidak akan berubah otomatis.</span></div></div>") + "</div></div>" +
      '<div class="card"><div class="card-body"><div class="flex items-center justify-between gap-2"><div><strong style="font-size:11px;color:var(--navy-800)">Sumber tarif</strong><p class="text-xs muted mt-1">' + U.escapeHtml(episode.tariffSource) + '</p></div>' + U.badge(episode.cobStatus === "single" ? "Single" : "CoB", episode.cobStatus === "single" ? "slate" : "teal") + "</div></div></div>" +
      "</aside></div>";
  };

  function billingSummary(episode) {
    const settlement = Store.getSettlement(episode);
    const claim1 = Store.getClaim(episode, 1);
    const claim2 = Store.getClaim(episode, 2);
    const p1 = claim1 && Store.isClaimFinal(claim1) ? claim1.approvedAmount : 0;
    const p2 = claim2 && Store.isClaimFinal(claim2) ? claim2.approvedAmount : 0;
    return '<div class="stat-strip">' +
      '<div class="stat-card"><span>' + U.icon("receipt", 12) + "Total biaya RS</span><strong>" + U.currency(settlement.total) + "</strong><small>Satu billing episode</small></div>" +
      '<div class="stat-card"><span>' + U.icon("circleCheck", 12) + "Disetujui penjamin</span><strong>" + U.currency(settlement.approved) + "</strong><small>" + U.currency(p1) + " + " + U.currency(p2) + "</small></div>" +
      '<div class="stat-card amber"><span>' + U.icon("alertTriangle", 12) + "Belum terselesaikan</span><strong>" + (settlement.finalized ? U.currency(settlement.unresolved) : "Belum final") + "</strong><small>" + (settlement.finalized ? "Bukan otomatis tanggungan pasien" : "Menunggu klaim selesai") + "</small></div>" +
      '<div class="stat-card"><span>' + U.icon("wallet", 12) + "Piutang penjamin</span><strong>" + U.currency(settlement.claimReceivable) + "</strong><small>Setelah persetujuan</small></div>" +
      "</div>";
  }

  function receiptCard(receipt) {
    const isCovered = receipt.type === "covered";
    const isRejected = receipt.type === "rejected";
    const cls = isCovered ? "covered" : isRejected ? "rejected" : "bpjs";
    return '<div class="receipt ' + cls + '"><div class="receipt-head"><strong>' + U.escapeHtml(receipt.label) + '</strong><span class="audit-id">' + U.escapeHtml(receipt.id) + "</span></div><div class=\"receipt-body\"><div class=\"receipt-title\">" + U.escapeHtml(receipt.title || (isCovered ? "Rincian dijamin penjamin" : isRejected ? "Rincian tidak dijamin penjamin" : "Kuitansi klaim")) + '</div><div class="receipt-sub">' + U.escapeHtml(receipt.subtitle || "") + '</div><div class="receipt-amount">' + U.currency(receipt.amount) + '</div><div class="receipt-note">' + U.escapeHtml(receipt.note || "Kuitansi tagihan, bukan bukti penerimaan kas.") + '</div><div class="receipt-actions"><button type="button" class="btn btn-sm btn-soft" data-action="print-receipt" data-receipt="' + U.escapeAttr(receipt.id) + '">' + U.icon("print", 14) + "Cetak kuitansi</button></div></div></div>";
  }

  function receiptsPanel(episode) {
    const receipts = episode.receipts || [];
    if (!receipts.length) {
      return '<div class="card"><div class="card-head"><div><div class="card-title">Kuitansi & dokumen</div><div class="card-subtitle">Dibentuk setelah verifikasi penjamin pertama</div></div></div><div class="card-body">' + C.emptyState("file", "Belum ada kuitansi", "Setelah hasil verifikasi Jasa Raharja disimpan, sistem membentuk kuitansi dijamin dan tidak dijamin.", '<button class="btn btn-sm btn-soft" data-action="navigate" data-route="claims" data-order="1">Buka klaim penjamin 1</button>') + "</div></div>";
    }
    return '<div class="card"><div class="card-head"><div><div class="card-title">Kuitansi & dokumen</div><div class="card-subtitle">' + receipts.length + " dokumen tagihan terbentuk</div></div>" + U.badge("Bukan bukti bayar", "amber") + "</div><div class=\"card-body\">" +
      '<div class="alert alert-blue mb-3">' + U.icon("info", 18) + "<div><strong>Dua kuitansi setelah verifikasi</strong><span class=\"text-sm\">Nilai kuitansi menunjukkan alokasi/tagihan, bukan penerimaan kas. Pembayaran aktual dicatat terpisah di Kasir.</span></div></div>" +
      '<div class="receipt-grid">' + receipts.map(receiptCard).join("") + "</div></div></div>";
  }

  function codingPanel(episode) {
    const canCode = Store.canDo("save_coding");
    const gate = Store.codingGate(episode);
    const scheme = Store.coordinationScheme(episode);
    const isKapj = Boolean(scheme && scheme.kapj);
    const verified = episode.coding.status === "verified";
    const locked = gate.required && gate.enforced && !gate.canVerify && !verified;
    const fieldsDisabled = verified || locked;
    const verifier = episode.coding.verifiedBy ? Store.userById(episode.coding.verifiedBy) : null;
    const title = gate.required ? "Koding BPJS & kesiapan klaim" : "Koding & kesiapan klaim";
    const subtitle = gate.required && gate.claim && gate.claim.order > 1 ? "Divalidasi setelah hasil penjamin pertama dan dua kuitansi" : "ICD-10, ICD-9, dan validasi koder";
    const statusText = verified ? "Tervalidasi" : locked ? "Menunggu tahap sebelumnya" : gate.required && !gate.enforced ? "Opsional" : "Pending";
    const statusTone = verified ? "teal" : locked ? "slate" : gate.required && !gate.enforced ? "blue" : "amber";
    const firstBpjs = gate.required && gate.claim && Number(gate.claim.order) === 1;
    const notice = verified ?
      '<div class="alert alert-teal mb-3">' + U.icon("circleCheck", 18) + "<div><strong>Koding BPJS terkunci</strong><span class=\"text-sm\">" + U.escapeHtml(verifier ? verifier.name : "Koder") + " A� " + U.formatDateTime(episode.coding.verifiedAt) + "</span></div></div>" :
      locked ?
        '<div class="alert alert-amber mb-3">' + U.icon("lock", 18) + "<div><strong>Koding BPJS belum dapat dimulai</strong><span class=\"text-sm\">" + (gate.previousFinal ? "Dua kuitansi penjamin pertama belum terbentuk. Selesaikan verifikasi dan pembentukan kuitansi terlebih dahulu." : "Klaim penjamin pertama harus final terlebih dahulu. Koding BPJS dilakukan setelah hasil penjamin pertama dan dua kuitansi tersedia.") + "</span></div></div>" :
        gate.required && !gate.enforced ?
          '<div class="alert alert-blue mb-3">' + U.icon("info", 18) + "<div><strong>Koding BPJS opsional</strong><span class=\"text-sm\">Admin menonaktifkan kewajiban koding sebelum klaim BPJS. Coder tetap dapat menyimpan koding, tetapi klaim BPJS tidak diblokir oleh status koding.</span></div></div>" :
          gate.required && gate.canVerify ?
            '<div class="alert alert-blue mb-3">' + U.icon("info", 18) + "<div><strong>Koding BPJS siap divalidasi</strong><span class=\"text-sm\">" + (firstBpjs ? (isKapj ? "KAPJ: BPJS adalah penjamin pertama. Validasi koding sebelum klaim BPJS diajukan; asuransi tambahan memproses selisih setelahnya." : "BPJS adalah penjamin pertama pada episode ini. Validasi koding sebelum klaim BPJS diajukan.") : "Klaim penjamin pertama sudah final dan dua kuitansi telah terbentuk. Coder dapat mengunci koding untuk tahap BPJS.") + "</span></div></div>" :
            "";
    const hint = verified ? "" : locked ?
      (gate.previousFinal ? "Menunggu dua kuitansi penjamin pertama." : "Menunggu klaim penjamin pertama final.") :
      !gate.required ? "Koding tidak memblokir klaim penjamin pada episode ini." :
        gate.enforced ? (canCode ? "Simpan untuk mengunci koding BPJS." : "Hanya Coder/Admin yang dapat memvalidasi.") :
          (canCode ? "Koding BPJS opsional. Simpan untuk mengunci." : "Hanya Coder/Admin yang dapat memvalidasi.");
    return '<div class="card"><div class="card-head"><div><div class="card-title">' + title + '</div><div class="card-subtitle">' + subtitle + '</div></div>' + U.badge(statusText, statusTone) + "</div><div class=\"card-body\">" +
      notice +
      '<form data-form="save-coding"><div class="form-grid"><div class="form-group"><label class="field-label" for="code-icd10">ICD-10</label><input class="input" id="code-icd10" name="icd10" value="' + U.escapeAttr(episode.coding.icd10 || episode.admission.icd10) + '" ' + (fieldsDisabled ? "disabled" : "") + '></div><div class="form-group"><label class="field-label" for="code-icd9">ICD-9 / prosedur</label><input class="input" id="code-icd9" name="icd9" value="' + U.escapeAttr(episode.coding.icd9 || episode.admission.icd9) + '" ' + (fieldsDisabled ? "disabled" : "") + '></div><div class="form-group span-2"><label class="field-label" for="code-notes">Catatan koder</label><textarea class="textarea" id="code-notes" name="notes" ' + (fieldsDisabled ? "disabled" : "") + '>' + U.escapeHtml(episode.coding.notes || "") + "</textarea></div></div>" +
      (verified ? '<div class="form-actions"><button type="button" class="btn btn-sm" data-action="reopen-coding">' + U.icon("refresh", 14) + "Buka kembali koding</button></div>" : '<div class="form-actions"><span class="text-xs muted" style="margin-right:auto">' + U.escapeHtml(hint) + '</span><button type="submit" class="btn btn-primary btn-sm" ' + (canCode && !locked ? "" : "disabled") + ">" + U.icon("check", 14) + "Validasi & kunci koding</button></div>") +
      "</form></div></div>";
  }

  Pages.billing = function () {
    const episode = Store.getSelectedEpisode();
    if (!episode) {
      return C.pageHeader("Billing & koding", "Tidak ada episode terpilih.", "", "Keuangan") + '<div class="card">' + C.emptyState("receipt", "Belum ada episode", "Pilih atau buat episode terlebih dahulu.") + "</div>";
    }
    const settlement = Store.getSettlement(episode);
    const hasSecond = Boolean(Store.getGuarantor(episode, 2));
    const claim1 = Store.getClaim(episode, 1);
    const claim2 = Store.getClaim(episode, 2);
    const payer1 = Store.getPayerForOrder(episode, 1);
    const payer2 = Store.getPayerForOrder(episode, 2);
    const scheme = Store.coordinationScheme(episode);
    const isKapj = Boolean(scheme && scheme.kapj);
    const codingGate = Store.codingGate(episode);
    const codingDone = codingGate.ready;
    const codingTone = !codingGate.required || (!codingDone && !codingGate.enforced) ? "alert-blue" : codingDone ? "alert-teal" : "alert-amber";
    const codingIcon = !codingGate.required || codingDone || !codingGate.enforced ? "circleCheck" : "alertTriangle";
    const codingTitle = !codingGate.required ? "Tidak ada klaim BPJS" : codingDone ? "Koding BPJS siap" : !codingGate.enforced ? "Koding BPJS opsional" : "Koding BPJS belum tervalidasi";
    const codingCopy = !codingGate.required ?
      "Koding BPJS tidak diperlukan pada episode ini. Klaim penjamin tetap mengikuti urutan penjamin." :
      codingDone ?
        "Koding BPJS siap. Klaim non-BPJS tetap mengikuti urutan penjamin." :
        !codingGate.enforced ?
          "Kewajiban koding BPJS dinonaktifkan. Klaim BPJS tidak diblokir oleh status koding, tetapi Coder tetap dapat memvalidasi kapan saja." :
          !codingGate.canVerify ?
            "Koding BPJS baru dapat divalidasi setelah klaim penjamin pertama final dan dua kuitansi terbentuk." :
            "Klaim BPJS diblokir sampai Coder memvalidasi koding BPJS. Klaim JR tidak memerlukan koding BPJS.";
    return C.pageHeader(
      "Billing & koding",
      "Satu total biaya episode dengan rincian alokasi, kuitansi, dan kesiapan klaim per penjamin.",
      '<button class="btn" data-action="navigate" data-route="inpatient">' + U.icon("stethoscope", 15) + 'Lihat pelayanan</button><button class="btn btn-primary" data-action="navigate" data-route="claims">' + U.icon("filecheck", 15) + "Buka klaim</button>",
      "Billing episode " + episode.id
    ) +
      billingSummary(episode) +
      '<div class="alert ' + codingTone + ' mb-3">' + U.icon(codingIcon, 19) + "<div><strong>" + codingTitle + '</strong><span class="text-sm">' + codingCopy + "</span></div></div>" +
      '<div class="billing-grid">' +
      '<div class="side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Rincian biaya per item</div><div class="card-subtitle">Status alokasi mengikuti hasil verifikasi penjamin</div></div><span class="pill">' + U.icon("link", 14) + "Anti-duplikasi</span></div>" +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Item</th><th>Tanggal</th><th class="num">Nilai</th><th>Status alokasi</th></tr></thead><tbody>' +
      episode.items.map(function (item) {
        const allocation = Store.itemAllocation(episode, item);
        return "<tr><td><span class=\"strong\">" + U.escapeHtml(item.name) + "</span><span class=\"sub\">" + U.escapeHtml(item.code + " · " + item.category) + "</span></td><td>" + U.formatDate(item.serviceDate) + '</td><td class="num item-total">' + U.currency(item.net) + "</td><td>" + U.badge(allocation.label, allocation.tone) + "</td></tr>";
      }).join("") +
      "</tbody></table></div>" +
      '<div class="table-footer"><div class="total"><span>Total biaya RS</span><strong>' + U.currency(settlement.total) + '</strong></div><button class="btn btn-sm" data-action="navigate" data-route="inpatient">Lihat rincian asal</button></div></div>' +
      receiptsPanel(episode) +
      C.documentBreakdown(episode) +
      "</div>" +
      '<aside class="side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Alur klaim</div><div class="card-subtitle">Urutan penjamin pada episode</div></div>' + U.badge(hasSecond ? "CoB" : "Single", hasSecond ? "teal" : "slate") + "</div><div class=\"card-body\"><div class=\"claim-workflow\">" +
      claimStepRow(episode, 1, claim1, payer1) +
      (hasSecond ? claimStepRow(episode, 2, claim2, payer2) : "") +
      "</div>" + (hasSecond ? '<div class="alert ' + (isKapj ? "alert-teal" : "alert-blue") + ' mt-3">' + U.icon("route", 18) + "<div><strong>" + (isKapj ? "Alur KAPJ" : "Urutan wajib") + '</strong><span class="text-sm">' + (isKapj ? "BPJS menjadi penjamin pertama sebesar 75% tarif JKN. Asuransi tambahan menanggung selisih biaya setelahnya sesuai polis, bukan mengulang seluruh tagihan." : "Klaim penjamin 2 baru dapat diproses setelah penjamin 1 final. BPJS menerima sisa item yang eligible, bukan total awal.") + "</span></div></div>" : "") + "</div></div>" +
      codingPanel(episode) +
      C.coordinationSchemeCard(episode) +
      '<div class="card"><div class="card-head"><div><div class="card-title">Ringkasan CoB</div><div class="card-subtitle">Rumus yang dipakai sistem</div></div>' + U.icon("activity", 17) + '</div><div class="card-body"><div class="summary-list">' +
      '<div class="summary-row"><span>Total biaya RS</span><strong>' + U.currency(settlement.total) + "</strong></div>" +
      '<div class="summary-row"><span>Disetujui penjamin 1</span><strong>' + U.currency(claim1 && Store.isClaimFinal(claim1) ? claim1.approvedAmount : 0) + "</strong></div>" +
      (hasSecond ? '<div class="summary-row"><span>Disetujui penjamin 2</span><strong>' + U.currency(claim2 && Store.isClaimFinal(claim2) ? claim2.approvedAmount : 0) + "</strong></div>" : "") +
      '<div class="summary-row"><span>Belum terselesaikan</span><strong style="color:var(--amber-700)">' + (settlement.finalized ? U.currency(settlement.unresolved) : "Menunggu klaim") + "</strong></div></div>" +
      '<div class="alert alert-amber mt-3">' + U.icon("alertTriangle", 18) + "<div><strong>Selisih bukan otomatis pasien</strong><span class=\"text-sm\">Keputusan pending, dispute, koreksi, penjamin, atau pasien harus dicatat dengan alasan.</span></div></div></div></div>" +
      "</aside></div>";
  };

  function claimStepRow(episode, order, claim, payer) {
    const final = Store.isClaimFinal(claim);
    const gate = Store.codingGate(episode);
    const previousFinal = order === 1 || Store.isClaimFinal(Store.getClaim(episode, order - 1));
    const codingReady = !gate.enforced || !(payer && payer.kind === "bpjs") || gate.ready;
    const active = !final && previousFinal && codingReady;
    const stepClass = final ? "done" : active ? "active" : "";
    const amount = claim && Store.isClaimFinal(claim) ? U.currency(claim.approvedAmount) : "Belum final";
    return '<div class="workflow-row ' + stepClass + '"><span class="workflow-index">' + (final ? U.icon("check", 11) : order) + '</span><div class="workflow-copy"><strong>' + U.escapeHtml((payer ? payer.name : "Penjamin " + order) + " · " + (order === 1 ? "First" : "Second")) + "</strong><p>" + U.escapeHtml(U.claimStatus(claim ? claim.status : "not_started").label + " · " + amount) + '</p><div class="workflow-action"><button class="link-btn" data-action="navigate" data-route="claims" data-order="' + order + '">Buka klaim' + U.icon("arrowRight", 12) + "</button></div></div></div>";
  }

  App.pages.dashboard = Pages.dashboard;
  App.pages.registration = Pages.registration;
  App.pages.inpatient = Pages.inpatient;
  App.pages.billing = Pages.billing;
})();
