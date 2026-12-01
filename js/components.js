(function () {
  "use strict";

  window.App = window.App || { ui: {} };
  App.ui = App.ui || {};

  const U = window.U;
  const Store = window.Store;

  function payerLogo(payerOrId, extraClass) {
    const payer = typeof payerOrId === "string" ? Store.payerById(payerOrId) : payerOrId;
    const info = payer || { id: "patient", name: "Pasien", badge: "PSN", tone: "teal" };
    const cls = info.id === "bpjs" ? "bpjs" : info.id === "jr" ? "jr" : info.id === "private" ? "private" : info.id === "mandiri" ? "mandiri" : info.id === "corp" ? "corp" : "patient";
    return '<span class="payer-logo ' + cls + (extraClass ? " " + extraClass : "") + '">' + U.escapeHtml(info.badge || info.name.slice(0, 4)) + "</span>";
  }

  function avatar(userOrName, size) {
    const name = typeof userOrName === "string" ? userOrName : (userOrName ? userOrName.name : "");
    return '<span class="avatar ' + (size || "") + '">' + U.escapeHtml(U.initials(name)) + "</span>";
  }

  function toast(message, type, title) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const node = document.createElement("div");
    node.className = "toast " + (type || "success");
    const iconName = type === "error" ? "circleX" : type === "warn" ? "alertTriangle" : type === "info" ? "info" : "circleCheck";
    node.innerHTML =
      U.icon(iconName, 18) +
      '<div class="copy">' +
      (title ? "<strong>" + U.escapeHtml(title) + "</strong>" : "") +
      "<span>" + U.escapeHtml(message) + "</span></div>" +
      '<button type="button" class="close" aria-label="Tutup notifikasi" onclick="this.parentElement.remove()">' + U.icon("x", 14) + "</button>";
    while (root.children.length >= 3) root.firstElementChild.remove();
    root.appendChild(node);
    window.setTimeout(function () {
      node.classList.add("removing");
      window.setTimeout(function () { node.remove(); }, 220);
    }, 4300);
  }

  function openModal(options) {
    App.ui.modal = options || {};
    document.body.classList.add("modal-open");
    renderModal();
  }

  function closeModal() {
    App.ui.modal = null;
    document.body.classList.remove("modal-open");
    const root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
  }

  function renderModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    const modal = App.ui.modal;
    if (!modal) {
      root.innerHTML = "";
      return;
    }
    root.innerHTML =
      '<div class="modal-backdrop" data-action="modal-backdrop">' +
      '<div class="modal ' + (modal.size || "") + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head">' +
      '<div><h3 id="modal-title">' + U.escapeHtml(modal.title || "Detail") + "</h3>" +
      (modal.subtitle ? "<p>" + U.escapeHtml(modal.subtitle) + "</p>" : "") +
      "</div>" +
      '<button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">' + U.icon("x", 18) + "</button>" +
      "</div>" +
      '<div class="modal-body">' + (modal.body || "") + "</div>" +
      (modal.footer ? '<div class="modal-foot">' + modal.footer + "</div>" : "") +
      "</div></div>";
  }

  function confirmModal(opts) {
    openModal({
      title: opts.title,
      subtitle: opts.subtitle,
      size: "sm",
      body: '<div class="alert ' + (opts.danger ? "alert-red" : "alert-amber") + '">' + U.icon(opts.danger ? "alertTriangle" : "info", 19) +
        "<div><strong>" + U.escapeHtml(opts.messageTitle || "Konfirmasi") + "</strong>" +
        '<span class="text-sm">' + U.escapeHtml(opts.message) + "</span></div></div>" +
        (opts.detail ? '<div class="mt-3">' + opts.detail + "</div>" : ""),
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button>' +
        '<button type="button" class="btn ' + (opts.danger ? "btn-danger" : "btn-primary") + '" data-action="' + opts.action + '"' +
        (opts.payload ? ' data-payload="' + U.escapeAttr(JSON.stringify(opts.payload)) + '"' : "") + ">" +
        U.escapeHtml(opts.confirmLabel || "Lanjutkan") + "</button>"
    });
  }

  function guideModal() {
    openModal({
      title: "Panduan simulasi CoB",
      subtitle: "Alur end-to-end yang dapat Anda coba dengan data dummy.",
      size: "md",
      body:
        '<div class="alert alert-teal">' + U.icon("route", 20) + "<div><strong>Prinsip utama</strong><span class=\"text-sm\">Satu episode, satu total biaya RS, tetapi pengajuan, persetujuan, pembayaran, dan saldo dipisahkan per penjamin.</span></div></div>" +
        '<div class="form-section"><div class="form-section-title"><span class="step-no">1</span>Pilih skenario</div>' +
        '<p class="text-sm muted">Gunakan episode <strong>Budi Hartono</strong> untuk skenario CoB Rp40 juta (Jasa Raharja → BPJS), atau <strong>Siti Aminah</strong> untuk single payor BPJS Rp10 juta. Anda juga dapat membuat episode CoB baru dari menu Pendaftaran.</p></div>' +
        '<div class="form-section"><div class="form-section-title"><span class="step-no">2</span>Jalankan role secara bergantian</div>' +
        '<p class="text-sm muted">Verifikator memproses klaim JR terlebih dahulu. Setelah hasil JR dan dua kuitansi terbentuk, Coder memvalidasi koding BPJS, lalu Verifikator melanjutkan tahap BPJS. Kasir menerima pembayaran dan Admin mengawasi audit serta keputusan akhir. Gunakan pemilih <strong>Simulasi role</strong> di kanan atas untuk berpindah role tanpa logout.</p></div>' +
        '<div class="form-section"><div class="form-section-title"><span class="step-no">3</span>Perhatikan guardrail</div>' +
        '<p class="text-sm muted">Klaim BPJS hanya memakai item sisa yang eligible. Nilai pengajuan BPJS tidak wajib sama dengan sisa. Selisih klaim <strong>tidak otomatis</strong> menjadi tanggungan pasien; keputusan harus dicatat melalui Kasir.</p></div>' +
        '<div class="form-section"><div class="form-section-title"><span class="step-no">4</span>Uji skenario utama</div>' +
        '<p class="text-sm muted">Total Rp40.000.000 → JR disetujui Rp20.000.000 → BPJS diajukan dari item sisa eligible Rp20.000.000 → BPJS disetujui Rp15.000.000 → <strong>Rp5.000.000 berstatus Belum Terselesaikan</strong>.</p></div>',
      footer: '<button type="button" class="btn btn-primary" data-action="close-modal">Mengerti</button>'
    });
  }

  function pageHeader(title, subtitle, actionsHtml, eyebrow) {
    return '<div class="page-header"><div class="page-heading">' +
      (eyebrow ? '<div class="eyebrow">' + U.escapeHtml(eyebrow) + "</div>" : "") +
      '<h1 class="page-title">' + U.escapeHtml(title) + "</h1>" +
      (subtitle ? '<p class="page-subtitle">' + subtitle + "</p>" : "") +
      "</div>" +
      (actionsHtml ? '<div class="header-actions">' + actionsHtml + "</div>" : "") +
      "</div>";
  }

  function emptyState(iconName, title, description, actionsHtml) {
    return '<div class="empty-state"><div class="empty-icon">' + U.icon(iconName || "file", 22) + "</div>" +
      "<h3>" + U.escapeHtml(title) + "</h3>" +
      "<p>" + U.escapeHtml(description) + "</p>" +
      (actionsHtml ? '<div class="mt-2">' + actionsHtml + "</div>" : "") +
      "</div>";
  }

  function roleBadge(role) {
    const meta = U.roleMeta(role);
    return '<span class="badge badge-' + (meta.tone || "slate") + '">' + U.icon(meta.icon, 11) + U.escapeHtml(meta.label) + "</span>";
  }

  function claimRoleLabel(episode, order) {
    const payer = Store.getPayerForOrder(episode, order);
    return payer ? payer.name : "Penjamin " + order;
  }

  function navItem(item, activeRoute, currentRole) {
    if (item.roles.indexOf(currentRole) === -1) return "";
    return '<button type="button" class="nav-link ' + (item.route === activeRoute ? "active" : "") + '" data-action="navigate" data-route="' + item.route + '">' +
      U.icon(item.icon, 18) +
      "<span>" + U.escapeHtml(item.label) + "</span>" +
      (item.route === "claims" ? '<span class="nav-badge">JR · BPJS</span>' : "") +
      "</button>";
  }

  function layout(content, route) {
    const user = Store.currentUser();
    const state = Store.getState();
    const selected = Store.getSelectedEpisode();
    const roleMeta = U.roleMeta(user.role);
    const nav = window.SIMRS_CONST.NAV;
    const groups = ["Operasional", "Klaim & Keuangan", "Sistem"];
    let navHtml = "";
    groups.forEach(function (group) {
      const items = nav.filter(function (item) { return item.group === group; });
      const visible = items.filter(function (item) { return item.roles.indexOf(user.role) !== -1; });
      if (!visible.length) return;
      navHtml += '<div class="nav-group"><div class="nav-group-label">' + U.escapeHtml(group) + "</div>";
      items.forEach(function (item) { navHtml += navItem(item, route, user.role); });
      navHtml += "</div>";
    });

    const activeMeta = nav.find(function (item) { return item.route === route; }) || { label: "Dashboard" };
    const episodeOptions = state.episodes.map(function (episode) {
      const status = Store.episodeStatus(episode);
      return '<option value="' + U.escapeAttr(episode.id) + '" ' + (selected && selected.id === episode.id ? "selected" : "") + ">" +
        U.escapeHtml(episode.patient.name + " · " + episode.id + " · " + status.label) + "</option>";
    }).join("");

    const contextPayer = selected ? selected.guarantors.map(function (g) {
      return (Store.payerById(g.payerId) || {}).short || g.payerId;
    }).join(" + ") : "Belum ada episode";

    return '<div class="app-shell">' +
      '<aside class="sidebar" id="sidebar">' +
      '<div class="sidebar-context"><div class="sidebar-context-top"><span class="dot"></span>Episode aktif</div>' +
      (selected ? "<strong>" + U.escapeHtml(selected.patient.name) + "</strong><small>" + U.escapeHtml(contextPayer + " · " + selected.id) + "</small>" : "<strong>Belum ada episode</strong><small>Buat episode baru</small>") +
      "</div>" +
      '<nav class="sidebar-nav">' + navHtml + "</nav>" +
      '<div class="sidebar-footer">' +
      '<button type="button" class="sidebar-help" data-action="guide" style="text-align:left;width:100%;cursor:pointer;color:inherit">' + U.icon("sparkles", 18) + "<div><strong>Butuh panduan?</strong><span>Lihat alur simulasi lengkap</span></div></button>" +
      '<div class="sidebar-user">' + avatar(user) +
      '<div class="sidebar-user-copy"><strong>' + U.escapeHtml(user.name) + "</strong><span>" + U.escapeHtml(roleMeta.label) + "</span></div>" +
      '<button type="button" class="icon-btn" data-action="logout" aria-label="Keluar">' + U.icon("logout", 17) + "</button>" +
      "</div></div></aside>" +
      '<div class="sidebar-backdrop" id="sidebar-backdrop" data-action="close-sidebar"></div>' +
      '<div class="app-main">' +
      '<header class="topbar">' +
      '<div class="topbar-left">' +
      '<button type="button" class="icon-btn mobile-menu" data-action="open-sidebar" aria-label="Buka menu">' + U.icon("menu", 20) + "</button>" +
      '<div class="topbar-title"><strong>' + U.escapeHtml(activeMeta.label) + "</strong><span>" + U.escapeHtml(selected ? selected.patient.name + " · " + selected.regNo : "Demo Multiple Penjamin / CoB") + "</span></div>" +
      '<div class="topbar-divider"></div>' +
      '<label class="episode-picker">' + U.icon("bed", 15) + '<span class="sr-only">Pilih episode</span><select data-action="select-episode" aria-label="Pilih episode">' + episodeOptions + "</select></label>" +
      "</div>" +
      '<div class="topbar-right">' +
      '<label class="role-switch"><span>Simulasi role</span><select data-action="switch-role" aria-label="Simulasi role">' +
      window.SIMRS_CONST.USERS.map(function (item) {
        return '<option value="' + item.id + '" ' + (item.id === user.id ? "selected" : "") + ">" + U.escapeHtml((window.SIMRS_CONST.ROLE_META[item.role] || {}).label || item.role) + "</option>";
      }).join("") + "</select></label>" +
      '<button type="button" class="icon-btn" data-action="guide" aria-label="Panduan">' + U.icon("help", 19) + "</button>" +
      '<button type="button" class="icon-btn" data-action="logout" aria-label="Keluar">' + U.icon("logout", 18) + "</button>" +
      "</div></header>" +
      '<main class="page" id="page-content">' + content + "</main>" +
      "</div></div>";
  }

  function loginPage() {
    const roles = ["admin", "pendaftaran", "dokter", "coder", "kasir", "verifikator"];
    return '<div class="login">' +
      '<section class="login-brand"><div class="login-brand-inner">' +
      '<div class="login-hero"><span class="login-kicker"><span class="dot"></span>Simulasi Multiple Penjamin · CoB</span>' +
      "<h1>Satu episode.<br><em>Dua penjamin.</em><br>Tanpa kehilangan jejak.</h1>" +
      "<p>Prototype fungsional alur rawat inap, klaim Jasa Raharja, validasi item BPJS, dua kuitansi, kasir, hingga audit trail. Semua angka dan status dapat diuji.</p>" +
      '<div class="login-points">' +
      '<div class="login-point">' + U.icon("check", 16) + "<span>Pemisahan nilai pengajuan, persetujuan, dan pembayaran aktual.</span></div>" +
      '<div class="login-point">' + U.icon("check", 16) + "<span>BPJS tidak otomatis meng-claim seluruh sisa Jasa Raharja.</span></div>" +
      '<div class="login-point">' + U.icon("check", 16) + "<span>Rp5 juta pada skenario utama tetap berstatus belum terselesaikan.</span></div>" +
      "</div>" +
      '<div class="login-flow"><span class="flow-chip">Pendaftaran</span>' + U.icon("chevronRight", 11) + '<span class="flow-chip">Pelayanan</span>' + U.icon("chevronRight", 11) + '<span class="flow-chip">Klaim JR</span>' + U.icon("chevronRight", 11) + '<span class="flow-chip">2 Kuitansi</span>' + U.icon("chevronRight", 11) + '<span class="flow-chip">Koding BPJS</span>' + U.icon("chevronRight", 11) + '<span class="flow-chip">BPJS</span>' + U.icon("chevronRight", 11) + '<span class="flow-chip">Kasir</span></div>' +
      "</div></div>" +
      '<div class="login-meta"><span>Data dummy · lokal di browser · reset kapan saja</span><span>Versi demo 1.0</span></div></section>' +
      '<section class="login-panel"><div class="login-panel-inner">' +
      '<div class="eyebrow">Login simulasi</div>' +
      "<h2>Masuk sebagai siapa?</h2>" +
      '<p class="sub">Pilih role untuk melihat menu dan kewenangan yang berbeda. Anda dapat berganti role kapan pun dari header.</p>' +
      '<div class="role-grid">' +
      roles.map(function (role) {
        const meta = window.SIMRS_CONST.ROLE_META[role];
        const user = window.SIMRS_CONST.USERS.find(function (item) { return item.role === role; });
        return '<button type="button" class="role-card" data-action="login" data-user="' + user.id + '">' +
          '<span class="role-icon ' + (meta.tone || "") + '">' + U.icon(meta.icon, 17) + "</span>" +
          "<span><strong>" + U.escapeHtml(meta.label) + "</strong><span>" + U.escapeHtml(meta.description) + "</span></span>" +
          '<span class="arrow">' + U.icon("arrowRight", 15) + "</span></button>";
      }).join("") +
      "</div>" +
      '<div class="login-note">' + U.icon("shield", 17) + "<span><strong>Aman untuk demo.</strong> Tidak ada data pasien nyata. Semua perubahan disimpan di penyimpanan lokal browser dan dapat di-reset dari menu Administrasi.</span></div>" +
      '<div class="login-footer"><span>Mini CoB Prototype</span><span>Admin · Pendaftaran · Dokter · Coder · Kasir · Verifikator</span></div>' +
      "</div></section></div>";
  }

  function stepper(steps) {
    return '<div class="stepper" style="--steps:' + steps.length + '">' + steps.map(function (step) {
      return '<div class="step ' + (step.state || "") + '">' +
        '<span class="step-dot">' + (step.state === "done" ? U.icon("check", 10) : "") + "</span>" +
        '<span class="step-label">' + U.escapeHtml(step.label) + "</span></div>";
    }).join("") + "</div>";
  }

  function donut(segments, centerLabel, centerValue) {
    const total = segments.reduce(function (sum, seg) { return sum + Number(seg.value || 0); }, 0);
    let acc = 0;
    const stops = segments.map(function (seg) {
      acc += U.percent(seg.value, total);
      return (seg.color || "var(--teal-600)") + " " + (acc - U.percent(seg.value, total)) + "% " + acc + "%";
    }).join(", ");
    const background = total > 0 ? "conic-gradient(" + stops + ", #e8eff2 " + acc + "% 100%)" : "conic-gradient(#e8eff2 0 100%)";
    return '<div class="donut" style="background:' + background + '"><div class="donut-center"><span>' + U.escapeHtml(centerLabel) + "</span><strong>" + U.escapeHtml(centerValue) + "</strong></div></div>";
  }

  function infoRow(label, value) {
    return '<div class="info-row"><span>' + U.escapeHtml(label) + "</span><strong>" + value + "</strong></div>";
  }

  function patientAvatar(episode, size) {
    return '<span class="avatar ' + (size || "lg") + '">' + U.escapeHtml(U.initials(episode.patient.name)) + "</span>";
  }

  App.components = {
    payerLogo: payerLogo,
    avatar: avatar,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    renderModal: renderModal,
    confirmModal: confirmModal,
    guideModal: guideModal,
    pageHeader: pageHeader,
    emptyState: emptyState,
    roleBadge: roleBadge,
    claimRoleLabel: claimRoleLabel,
    layout: layout,
    loginPage: loginPage,
    stepper: stepper,
    donut: donut,
    infoRow: infoRow,
    patientAvatar: patientAvatar
  };
  window.C = App.components;
})();
