(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  const Pages = {};
  App.pages = App.pages || {};
  App.modals = App.modals || {};

  const AUDIT_MODULES = [
    { key: "all", label: "Semua" },
    { key: "Pendaftaran", label: "Pendaftaran" },
    { key: "Pelayanan", label: "Pelayanan" },
    { key: "Billing", label: "Billing" },
    { key: "Klaim", label: "Klaim" },
    { key: "Kasir", label: "Kasir" },
    { key: "Administrasi", label: "Administrasi" },
    { key: "Autentikasi", label: "Login" }
  ];

  function auditMatches(entry) {
    const filter = App.ui.auditFilter || "all";
    const search = (App.ui.auditSearch || "").toLowerCase();
    if (filter !== "all" && entry.module !== filter) return false;
    if (!search) return true;
    return [
      entry.id, entry.action, entry.description, entry.userName, entry.role, entry.module, entry.episodeId
    ].join(" ").toLowerCase().indexOf(search) !== -1;
  }

  Pages.audit = function () {
    const state = Store.getState();
    const logs = U.sortBy(state.audit, function (entry) { return entry.timestamp; }, "desc").filter(auditMatches);
    const total = state.audit.length;
    const claims = state.audit.filter(function (entry) { return entry.module === "Klaim"; }).length;
    const payments = state.audit.filter(function (entry) { return entry.module === "Kasir"; }).length;
    return C.pageHeader(
      "Audit trail",
      "Seluruh perubahan penjamin, alokasi, klaim, kuitansi, pembayaran, dan keputusan tercatat dengan pengguna dan waktu.",
      '<button class="btn" data-action="export-state">' + U.icon("download", 15) + 'Unduh JSON</button><button class="btn" data-action="guide">' + U.icon("help", 15) + "Panduan</button>",
      "Tata kelola & kepatuhan"
    ) +
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Total entri audit</span><span class="kpi-icon">' + U.icon("history", 17) + '</span></div><div class="kpi-value">' + total + '</div><div class="kpi-meta"><span>tersimpan di browser</span></div></div>' +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Aktivitas klaim</span><span class="kpi-icon amber">' + U.icon("filecheck", 17) + '</span></div><div class="kpi-value">' + claims + '</div><div class="kpi-meta"><span>pengajuan, verifikasi, grouper</span></div></div>' +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Aktivitas kasir</span><span class="kpi-icon blue">' + U.icon("wallet", 17) + '</span></div><div class="kpi-value">' + payments + '</div><div class="kpi-meta"><span>penerimaan & keputusan</span></div></div>' +
      '<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Role tercatat</span><span class="kpi-icon violet">' + U.icon("users", 17) + '</span></div><div class="kpi-value">' + new Set(state.audit.map(function (entry) { return entry.role; })).size + '</div><div class="kpi-meta"><span>lintas kewenangan</span></div></div>' +
      "</div>" +
      '<div class="filter-bar"><div class="filter-group"><span class="filter-label">Modul</span>' +
      AUDIT_MODULES.map(function (module) {
        return '<button type="button" class="chip ' + ((App.ui.auditFilter || "all") === module.key ? "active" : "") + '" data-action="audit-filter" data-filter="' + module.key + '">' + U.escapeHtml(module.label) + "</button>";
      }).join("") +
      '</div><form class="search-box" data-form="audit-search">' + U.icon("search", 15) + '<input type="search" name="q" value="' + U.escapeAttr(App.ui.auditSearch || "") + '" placeholder="Cari aksi, pengguna, episode..."><button type="submit" class="sr-only">Cari</button></form></div>' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Jejak aktivitas</div><div class="card-subtitle">' + logs.length + " dari " + total + ' entri · klik baris untuk detail before/after</div></div><span class="pill">' + U.icon("shield", 14) + "Immutable log" + '</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>Pengguna / Role</th><th>Modul</th><th>Aksi</th><th>Deskripsi</th><th>Episode</th><th></th></tr></thead><tbody>' +
      (logs.length ? logs.slice(0, 120).map(function (entry) {
        return '<tr data-action="audit-detail" data-id="' + entry.id + '" style="cursor:pointer"><td class="nowrap"><span class="strong">' + U.formatDateTime(entry.timestamp) + "</span></td>" +
          '<td><span class="strong">' + U.escapeHtml(entry.userName) + '</span><span class="sub">' + U.escapeHtml(entry.role) + "</span></td>" +
          "<td>" + U.badge(entry.module, moduleTone(entry.module), false) + "</td>" +
          '<td><span class="audit-action">' + U.escapeHtml(entry.action) + "</span></td>" +
          '<td><span class="audit-desc">' + U.escapeHtml(entry.description) + "</span></td>" +
          '<td><span class="audit-id">' + U.escapeHtml(entry.episodeId || "-") + "</span></td>" +
          '<td class="actions">' + U.icon("chevronRight", 14) + "</td></tr>";
      }).join("") : '<tr><td colspan="7">' + C.emptyState("history", "Tidak ada entri", "Tidak ada audit yang cocok dengan filter atau pencarian.") + "</td></tr>") +
      "</tbody></table></div></div>";
  };

  function moduleTone(module) {
    return module === "Klaim" ? "amber" : module === "Kasir" ? "blue" : module === "Pendaftaran" ? "teal" : module === "Pelayanan" ? "violet" : module === "Autentikasi" ? "slate" : "slate";
  }

  App.modals.auditDetail = function (id) {
    const entry = Store.getState().audit.find(function (item) { return item.id === id; });
    if (!entry) return;
    C.openModal({
      title: "Detail audit " + entry.id,
      subtitle: U.formatDateTime(entry.timestamp) + " · " + entry.userName + " · " + entry.role,
      size: "md",
      body: '<div class="form-grid"><div class="form-group"><label class="field-label">Modul</label><div class="input" style="display:flex;align-items:center">' + U.badge(entry.module, moduleTone(entry.module), false) + '</div></div><div class="form-group"><label class="field-label">Aksi</label><div class="input" style="display:flex;align-items:center"><span class="audit-action">' + U.escapeHtml(entry.action) + '</span></div></div><div class="form-group"><label class="field-label">Episode</label><div class="input" style="display:flex;align-items:center"><span class="mono">' + U.escapeHtml(entry.episodeId || "-") + '</span></div></div><div class="form-group"><label class="field-label">IP / sumber</label><div class="input" style="display:flex;align-items:center"><span class="mono">' + U.escapeHtml(entry.ip || "-") + "</span></div></div></div>" +
        '<div class="form-section mt-3"><div class="form-section-title">Deskripsi</div><p class="text-sm">' + U.escapeHtml(entry.description) + "</p>" + (entry.reason ? '<div class="alert alert-amber mt-2">' + U.icon("info", 17) + "<div><strong>Alasan</strong><span class=\"text-sm\">" + U.escapeHtml(entry.reason) + "</span></div></div>" : "") + "</div>" +
        '<div class="form-grid mt-3"><div class="form-group"><label class="field-label">Before</label><pre class="input" style="min-height:150px;overflow:auto;font-family:var(--mono);font-size:10px">' + U.escapeHtml(U.safeJson(entry.before)) + '</pre></div><div class="form-group"><label class="field-label">After</label><pre class="input" style="min-height:150px;overflow:auto;font-family:var(--mono);font-size:10px">' + U.escapeHtml(U.safeJson(entry.after)) + "</pre></div></div>",
      footer: '<button type="button" class="btn btn-primary" data-action="close-modal">Tutup</button>'
    });
  };

  function roleMatrix() {
    const nav = window.SIMRS_CONST.NAV;
    const roles = Object.keys(window.SIMRS_CONST.ROLE_META);
    return '<div class="table-wrap"><table class="role-matrix"><thead><tr><th>Role</th>' + nav.map(function (item) { return "<th>" + U.escapeHtml(item.label) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      roles.map(function (role) {
        const meta = window.SIMRS_CONST.ROLE_META[role];
        return "<tr><td><span class=\"badge badge-" + meta.tone + "\">" + U.icon(meta.icon, 11) + U.escapeHtml(meta.label) + "</span></td>" + nav.map(function (item) {
          const allowed = item.roles.indexOf(role) !== -1;
          return '<td class="' + (allowed ? "permission-tick" : "permission-empty") + '">' + U.icon(allowed ? "check" : "x", 13) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }

  Pages.admin = function () {
    const state = Store.getState();
    const settings = state.settings || {};
    const active = state.episodes.filter(function (episode) { return episode.status === "active"; }).length;
    return C.pageHeader(
      "Administrasi sistem",
      "Konfigurasi demo, hak akses role, skenario awal, dan reset data lokal.",
      '<button class="btn" data-action="export-state">' + U.icon("download", 15) + 'Unduh state</button><button class="btn btn-danger" data-action="reset-demo">' + U.icon("refresh", 15) + "Reset demo</button>",
      "Administrasi"
    ) +
      '<div class="admin-grid">' +
      '<div class="side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Matriks akses role</div><div class="card-subtitle">Menu yang tersedia setelah login simulasi</div></div>' + U.badge("6 role", "teal") + '</div><div class="card-body" style="padding:0">' + roleMatrix() + "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Konfigurasi demo</div><div class="card-subtitle">Perubahan langsung memengaruhi guardrail klaim</div></div>' + U.icon("settings", 17) + '</div><div class="card-body">' +
      settingRow("requireCodingBeforeClaim", "Wajib validasi koding sebelum klaim BPJS", "Klaim BPJS diblokir sampai Coder memvalidasi ICD-10/ICD-9 setelah klaim JR final dan dua kuitansi terbentuk. Klaim non-BPJS tidak memakai guard ini.", Boolean(settings.requireCodingBeforeClaim)) +
      settingRow("allowBpjsClaimAboveBase", "Izinkan pengajuan BPJS di atas dasar eligible", "Nilai pengajuan dapat berbeda dari total item sisa. Persetujuan tetap dibatasi total episode.", Boolean(settings.allowBpjsClaimAboveBase)) +
      "</div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Skenario demo</div><div class="card-subtitle">Data awal yang selalu tersedia setelah reset</div></div>' + U.icon("route", 17) + '</div><div class="card-body"><div class="task-list">' +
      '<div class="task-item"><span class="task-icon amber">' + U.icon("route", 15) + '</span><div class="task-copy"><strong>CoB Jasa Raharja → BPJS</strong><span>Budi Hartono · total Rp40 jt · JR Rp20 jt · BPJS Rp15 jt · unresolved Rp5 jt</span></div><button class="btn btn-sm" data-action="select-episode-go" data-episode="EP-2026-0001" data-route="dashboard">Buka</button></div>' +
      '<div class="task-item"><span class="task-icon blue">' + U.icon("shield", 15) + '</span><div class="task-copy"><strong>Single payor BPJS</strong><span>Siti Aminah · total Rp10 jt · alur tanpa CoB</span></div><button class="btn btn-sm" data-action="select-episode-go" data-episode="EP-2026-0002" data-route="dashboard">Buka</button></div>' +
      "</div></div></div>" +
      "</div>" +
      '<aside class="side-stack">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Kesehatan sistem</div><div class="card-subtitle">Status penyimpanan demo</div></div>' + U.badge("Lokal", "blue") + '</div><div class="card-body"><div class="summary-list">' +
      '<div class="summary-row"><span>Penyimpanan</span><strong>localStorage browser</strong></div>' +
      '<div class="summary-row"><span>Kunci data</span><strong class="mono" style="font-size:9px">' + U.escapeHtml(Store.STORAGE_KEY) + "</strong></div>" +
      '<div class="summary-row"><span>Episode total</span><strong>' + state.episodes.length + "</strong></div>" +
      '<div class="summary-row"><span>Episode aktif</span><strong>' + active + "</strong></div>" +
      '<div class="summary-row"><span>Entri audit</span><strong>' + state.audit.length + "</strong></div>" +
      '<div class="summary-row"><span>Pengguna simulasi</span><strong>' + Store.getUsers().length + "</strong></div>" +
      "</div></div></div>" +
      '<div class="card"><div class="card-head"><div><div class="card-title">Pembersihan data</div><div class="card-subtitle">Kembalikan ke seed awal</div></div>' + U.icon("refresh", 17) + '</div><div class="card-body"><div class="alert alert-red">' + U.icon("alertTriangle", 18) + "<div><strong>Reset bersifat destruktif</strong><span class=\"text-sm\">Seluruh episode, klaim, pembayaran, dan audit trail yang Anda buat akan diganti dengan data demo awal.</span></div></div><button class=\"btn btn-danger btn-block mt-3\" data-action=\"reset-demo\">" + U.icon("refresh", 15) + "Reset seluruh data demo</button></div></div>" +
      '<div class="card"><div class="card-body"><div class="flex items-start gap-2">' + U.icon("info", 18) + '<div><strong style="font-size:11px;color:var(--navy-800)">Tentang prototype</strong><p class="text-xs muted mt-1">Mini SIMRS demo multiple penjamin. Tidak terhubung ke API Jasa Raharja, BPJS, atau e-Klaim. Semua nilai dan status merupakan simulasi.</p></div></div></div></div>' +
      "</aside></div>";
  };

  function settingRow(key, title, desc, on) {
    return '<div class="setting-row"><div><strong>' + U.escapeHtml(title) + "</strong><p>" + U.escapeHtml(desc) + '</p></div><button type="button" class="switch ' + (on ? "on" : "") + '" data-action="toggle-setting" data-setting="' + key + '" aria-label="' + U.escapeAttr(title) + '" aria-pressed="' + (on ? "true" : "false") + '"></button></div>';
  }

  App.pages.audit = Pages.audit;
  App.pages.admin = Pages.admin;
})();
