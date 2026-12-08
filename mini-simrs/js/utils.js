(function () {
  "use strict";

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/>',
    bed: '<path d="M3 20V9a2 2 0 0 1 2-2h9a4 4 0 0 1 4 4v2h3v7"/><path d="M3 16h18"/><path d="M7 11h4v4H7z"/><path d="M3 20v1"/><path d="M21 20v1"/>',
    receipt: '<path d="M6 3h12a1 1 0 0 1 1 1v18l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1z"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/>',
    filecheck: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/>',
    wallet: '<path d="M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6"/><path d="M16 13h3"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/><path d="M12 7v5l3 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    stethoscope: '<path d="M4 3v5a4 4 0 0 0 8 0V3"/><path d="M8 12v2a6 6 0 0 0 12 0v-1"/><circle cx="20" cy="9" r="2"/><path d="M4 3h2"/><path d="M10 3h2"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 9h6"/><path d="M9 13h6"/><path d="M9 17h4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
    chevronDown: '<polyline points="6 9 12 15 18 9"/>',
    chevronRight: '<polyline points="9 18 15 12 9 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4 2c-.9.7-1.6 1.2-1.6 2.5"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
    pill: '<path d="m10.5 20.5-7-7a4.95 4.95 0 0 1 7-7l7 7a4.95 4.95 0 0 1-7 7Z"/><path d="m8.5 8.5 7 7"/>',
    chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/>',
    arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 6 5 12 11 18"/>',
    alertTriangle: '<path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M16 8.5c-.7-.7-1.8-1.2-3.2-1.2-2 0-3.3 1-3.3 2.5 0 1.8 1.6 2.2 3.4 2.7 1.8.5 3.2 1 3.2 2.6 0 1.6-1.4 2.6-3.5 2.6-1.4 0-2.7-.5-3.5-1.4"/><line x1="12" y1="5" x2="12" y2="19"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7" rx="1"/><path d="M6 18H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2"/>',
    filter: '<polygon points="22 3 2 3 10 12.5 10 19 14 21 14 12.5 22 3"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.5 9a9 9 0 0 1 14.8-3.3L23 10"/><path d="M20.5 15a9 9 0 0 1-14.8 3.3L1 14"/>',
    info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    building: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 21v-4h6v4"/><path d="M7 7h.01"/><path d="M12 7h.01"/><path d="M17 7h.01"/><path d="M7 11h.01"/><path d="M12 11h.01"/><path d="M17 11h.01"/>',
    creditCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    sparkles: '<path d="m12 3 1.9 4.6L18 9.5l-4.1 1.9L12 16l-1.9-4.6L6 9.5l4.1-1.9z"/><path d="m19 16 .7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    circleCheck: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.7 2.7L16 9"/>',
    circleX: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/>',
    circleAlert: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="13"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    back: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    route: '<circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h5a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h5"/>'
  };

  function escapeHtml(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, "&#096;");
  }

  function icon(name, size) {
    const path = ICONS[name] || ICONS.info;
    const px = size || 20;
    return '<svg class="icon" width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }

  function currency(value) {
    const number = Number(value || 0);
    return "Rp" + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(number);
  }

  function currencyShort(value) {
    const number = Number(value || 0);
    if (Math.abs(number) >= 1000000000) {
      return "Rp" + (number / 1000000000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " M";
    }
    if (Math.abs(number) >= 1000000) {
      return "Rp" + (number / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " jt";
    }
    if (Math.abs(number) >= 1000) {
      return "Rp" + (number / 1000).toLocaleString("id-ID", { maximumFractionDigits: 0 }) + " rb";
    }
    return currency(number);
  }

  function number(value) {
    return new Intl.NumberFormat("id-ID").format(Number(value || 0));
  }

  function percent(value, total) {
    if (!total) return 0;
    return Math.max(0, Math.min(100, (Number(value) / Number(total)) * 100));
  }

  function parseDate(value) {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  function formatDate(value, options) {
    const date = parseDate(value);
    if (!date) return "-";
    const opts = options || { day: "2-digit", month: "short", year: "numeric" };
    return new Intl.DateTimeFormat("id-ID", opts).format(date);
  }

  function formatDateLong(value) {
    return formatDate(value, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  function formatDateTime(value) {
    const date = parseDate(value);
    if (!date) return "-";
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    }).format(date).replace(/\./g, ":");
  }

  function formatTime(value) {
    const date = parseDate(value);
    if (!date) return "-";
    return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" }).format(date);
  }

  function todayISO(offsetDays) {
    const date = new Date();
    if (offsetDays) date.setDate(date.getDate() + offsetDays);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function ageFromDob(dob) {
    const date = parseDate(dob);
    if (!date) return "-";
    const now = new Date();
    let age = now.getFullYear() - date.getFullYear();
    const m = now.getMonth() - date.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < date.getDate())) age -= 1;
    return age + " th";
  }

  function initials(name) {
    if (!name) return "?";
    const clean = String(name).replace(/^(dr\.|drg\.|Ns\.|apt\.)\s+/i, "");
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function sum(list, selector) {
    return (list || []).reduce(function (total, item) {
      const value = selector ? selector(item) : item;
      return total + Number(value || 0);
    }, 0);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, Number(value || 0)));
  }

  function sortBy(list, selector, direction) {
    return (list || []).slice().sort(function (a, b) {
      const av = selector(a);
      const bv = selector(b);
      if (av < bv) return direction === "desc" ? 1 : -1;
      if (av > bv) return direction === "desc" ? -1 : 1;
      return 0;
    });
  }

  function safeJson(value) {
    try {
      return JSON.stringify(value, null, 2);
    } catch (error) {
      return String(value);
    }
  }

  function badge(label, tone, dot) {
    return '<span class="badge badge-' + escapeAttr(tone || "slate") + '">' +
      (dot === false ? "" : '<span class="badge-dot"></span>') +
      escapeHtml(label) + "</span>";
  }

  const CLAIM_STATUS = {
    not_started: { label: "Belum dimulai", tone: "slate" },
    submitted: { label: "Menunggu verifikasi", tone: "amber" },
    eligibility: { label: "Item tervalidasi", tone: "blue" },
    grouped: { label: "Bundle & grouper", tone: "violet" },
    verified: { label: "Disetujui", tone: "teal" },
    approved: { label: "Disetujui", tone: "teal" },
    partial: { label: "Disetujui sebagian", tone: "amber" },
    rejected: { label: "Ditolak", tone: "red" }
  };

  function claimStatus(status) {
    return CLAIM_STATUS[status] || { label: status || "Tidak diketahui", tone: "slate" };
  }

  function claimStatusBadge(status) {
    const meta = claimStatus(status);
    return badge(meta.label, meta.tone);
  }

  function roleMeta(role) {
    return (window.SIMRS_CONST.ROLE_META || {})[role] || { label: role, icon: "user", tone: "slate" };
  }

  function payerMeta(payerId) {
    return (window.SIMRS_CONST.PAYERS || []).find(function (payer) { return payer.id === payerId; }) || {
      id: payerId, name: payerId, short: payerId, kind: "other", tone: "slate", badge: "?"
    };
  }

  function claimStepLabel(claim) {
    if (!claim) return "-";
    if (claim.kind === "bpjs") {
      if (claim.status === "not_started") return "Validasi item";
      if (claim.status === "eligibility") return "Bundle & grouper";
      if (claim.status === "grouped") return "Kirim e-Klaim";
      if (claim.status === "submitted") return "Input hasil BPJS";
      return "Selesai";
    }
    if (claim.status === "not_started") return "Ajukan klaim";
    if (claim.status === "submitted") return "Input hasil verifikasi";
    return "Selesai";
  }

  function plural(count, singular, pluralWord) {
    return Number(count) + " " + (Number(count) === 1 ? singular : (pluralWord || singular));
  }

  window.U = {
    ICONS: ICONS,
    icon: icon,
    escapeHtml: escapeHtml,
    escapeAttr: escapeAttr,
    currency: currency,
    currencyShort: currencyShort,
    number: number,
    percent: percent,
    formatDate: formatDate,
    formatDateLong: formatDateLong,
    formatDateTime: formatDateTime,
    formatTime: formatTime,
    todayISO: todayISO,
    nowISO: nowISO,
    ageFromDob: ageFromDob,
    parseDate: parseDate,
    initials: initials,
    sum: sum,
    clamp: clamp,
    sortBy: sortBy,
    safeJson: safeJson,
    badge: badge,
    claimStatus: claimStatus,
    claimStatusBadge: claimStatusBadge,
    roleMeta: roleMeta,
    payerMeta: payerMeta,
    claimStepLabel: claimStepLabel,
    plural: plural
  };
})();
