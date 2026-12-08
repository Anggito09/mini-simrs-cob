(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  const Pages = {};
  App.pages = App.pages || {};
  App.modals = App.modals || {};

  const FLUID_OPTIONS = ["", "Ring AS", "Olime", "Clinimix", "Clinoleic", "Clinoelic", "Putrolit", "Kidmin", "Pu 10%", "RL", "NaCl 0.9%", "Dextrose 5%"];
  const CONSCIOUSNESS_OPTIONS = ["", "Compos mentis", "Somnolen", "Sopor", "Koma", "Delirium"];
  const EKG_OPTIONS = ["", "Sinus rhythm", "Sinus takikardi", "Sinus bradikardi", "Atrial fibrilasi", "PVC", "Lainnya"];
  const GCS_E = [["", "— Pilih —"], ["4", "4 — Spontan"], ["3", "3 — Suara"], ["2", "2 — Nyeri"], ["1", "1 — Tidak membuka"]];
  const GCS_M = [["", "— Pilih —"], ["6", "6 — Mengikuti perintah"], ["5", "5 — Lokalisasi nyeri"], ["4", "4 — Menghindar"], ["3", "3 — Fleksi abnormal"], ["2", "2 — Ekstensi abnormal"], ["1", "1 — Tidak bergerak"]];
  const GCS_V = [["", "— Pilih —"], ["5", "5 — Orientasi baik"], ["4", "4 — Bingung"], ["3", "3 — Kata tidak sesuai"], ["2", "2 — Suara tidak jelas"], ["1", "1 — Tidak bersuara"]];
  const VENT_OPTIONS = ["", "Ventilator", "CPAP", "HFNC", "Nasal kanul", "Masker O2", "Room air"];

  function pairValue(first, second, separator) {
    const a = valueOf(first);
    const b = valueOf(second);
    if (!a && !b) return "";
    if (!a) return b;
    if (!b) return a;
    return a + (separator || " / ") + b;
  }

  function compactPair(first, second) {
    const a = valueOf(first);
    const b = valueOf(second);
    if (!a && !b) return "";
    if (a && b && a !== b) return a + "/" + b;
    return a || b;
  }

  function monitorNumber(value) {
    return numOrNull(value) !== null ? Number(String(value).replace(",", ".")) : null;
  }

  const MONITOR_ROWS = [
    { key: "ekg", label: "EKG MONITORING / GAMBARAN EKG", unit: "", get: function (e) { return e.vitals && e.vitals.ekg; } },
    { key: "cvp", label: "CVP MANOMETER / INVASIVE", unit: "cmH2O", get: function (e) { return e.vitals && e.vitals.cvp; } },
    { key: "map", label: "MAP / ARTERI LINE", unit: "mmHg", get: function (e) { return e.vitals && e.vitals.map; } },
    { key: "iabp", label: "IABP", unit: "", get: function (e) { return e.vitals && e.vitals.iabp; } },
    { key: "capillary", label: "CAPILARY REFILL", unit: "detik", get: function (e) { return e.vitals && e.vitals.capillary; } },
    { key: "spo2", label: "SATURASI O2", unit: "%", get: function (e) { return e.vitals && e.vitals.spo2; } },
    { key: "abdominalCircumference", label: "LINGKAR PERUT", unit: "cm", get: function (e) { return e.vitals && e.vitals.abdominalCircumference; } },
    { key: "painScale", label: "SKALA NYERI", unit: "", get: function (e) { return e.vitals && e.vitals.painScale; } },
    { key: "sedationScale", label: "SKALA SEDASI (Ramsay Sedation Scale)", unit: "", get: function (e) { return e.vitals && e.vitals.sedationScale; } },
    { key: "incubatorTemp", label: "SUHU INCUBATOR", unit: "°C", get: function (e) { return e.vitals && e.vitals.incubatorTemp; } },
    { key: "gcsE", label: "TINGKAT KESADARAN (GCS) — E (1–4)", unit: "", groupStart: true, get: function (e) { return e.vitals && e.vitals.gcsE; } },
    { key: "gcsM", label: "TINGKAT KESADARAN (GCS) — M (1–6)", unit: "", get: function (e) { return e.vitals && e.vitals.gcsM; } },
    { key: "gcsV", label: "TINGKAT KESADARAN (GCS) — V (1–5)", unit: "", get: function (e) { return e.vitals && e.vitals.gcsV; } },
    { key: "consciousness", label: "KESADARAN", unit: "", groupStart: true, get: function (e) { return e.vitals && e.vitals.consciousness; } },
    { key: "reflexRight", label: "REFLEX DAN UKURAN PUPIL — R", unit: "", groupStart: true, get: function (e) { return e.vitals && e.vitals.reflexRight; } },
    { key: "reflexLeft", label: "REFLEX DAN UKURAN PUPIL — L", unit: "", get: function (e) { return e.vitals && e.vitals.reflexLeft; } },
    { key: "motorRight", label: "MOTORIK EKSTREMITAS (DENGAN ANGKA) — R", unit: "", groupStart: true, get: function (e) { return e.motor ? compactPair(e.motor.upperRight, e.motor.lowerRight) : ""; } },
    { key: "motorLeft", label: "MOTORIK EKSTREMITAS (DENGAN ANGKA) — L", unit: "", get: function (e) { return e.motor ? compactPair(e.motor.upperLeft, e.motor.lowerLeft) : ""; } },
    { key: "ventType", label: "TIPE VENTILASI", unit: "", groupStart: true, get: function (e) { return e.ventilation && e.ventilation.type; } },
    { key: "peep", label: "PEEP", unit: "", get: function (e) { return e.ventilation && e.ventilation.peep; } },
    { key: "ventRate", label: "RESP RATE", unit: "x/menit", get: function (e) { return e.ventilation && e.ventilation.rate; } },
    { key: "tidalVolume", label: "TIDAL VOLUME / MINUTE VOLUME", unit: "", get: function (e) { return e.ventilation ? pairValue(e.ventilation.tidalVolume, e.ventilation.minuteVolume) : ""; } },
    { key: "expiratoryTidalVolume", label: "EXPIRASI TIDAL VOLUME", unit: "", get: function (e) { return e.ventilation && e.ventilation.expiratoryTidalVolume; } },
    { key: "inspiratoryTime", label: "INSPIRASI TIME / PP", unit: "", get: function (e) { return e.ventilation ? pairValue(e.ventilation.inspiratoryTime, e.ventilation.pp, " / ") : ""; } },
    { key: "pressureFlow", label: "PRESSURE / FLOW / P.INSPIRASI", unit: "", get: function (e) { return e.ventilation && e.ventilation.pressureFlow; } },
    { key: "fio2", label: "FiO2 / LPM", unit: "", get: function (e) { return e.ventilation && e.ventilation.fio2; } },
    { key: "ett", label: "UKURAN ETT / BATAS", unit: "", get: function (e) { return e.ventilation ? pairValue(e.ventilation.ettSize, e.ventilation.ettLimit) : ""; } },
    { key: "intubationAt", label: "INTUBASI", unit: "", groupStart: true, get: function (e) { return e.ventilation && e.ventilation.intubationAt ? U.formatDate(String(e.ventilation.intubationAt).slice(0, 10)) : ""; } },
    { key: "extubationAt", label: "EXTUBASI", unit: "", get: function (e) { return e.ventilation && e.ventilation.extubationAt ? U.formatDate(String(e.ventilation.extubationAt).slice(0, 10)) : ""; } }
  ];

  const HOUR_ORDER = ["06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "00", "01", "02", "03", "04", "05"];

  function hourLabel(hour) {
    return hour === "00" ? "24" : hour;
  }

  const SERIES = [
    { key: "sbp", label: "Sistol", short: "Sistol", unit: "mmHg", color: "#c0392b", range: [80, 190], shape: "circle", get: function (e) { return e.vitals && e.vitals.sbp; } },
    { key: "dbp", label: "Diastol", short: "Diastol", unit: "mmHg", color: "#e05a47", range: [40, 120], shape: "cross", get: function (e) { return e.vitals && e.vitals.dbp; } },
    { key: "pulse", label: "Nadi", short: "Nadi", unit: "x/menit", color: "#1e8449", range: [50, 150], shape: "open", get: function (e) { return e.vitals && e.vitals.pulse; } },
    { key: "temp", label: "Suhu", short: "Suhu", unit: "°C", color: "#2563eb", range: [35, 41], shape: "square", get: function (e) { return e.vitals && e.vitals.temp; } },
    { key: "rr", label: "RR", short: "RR", unit: "x/menit", color: "#d97706", range: [8, 32], shape: "triangle", get: function (e) { return e.vitals && e.vitals.rr; } },
    { key: "spo2", label: "SpO2", short: "SpO2", unit: "%", color: "#7c3aed", range: [88, 100], shape: "diamond", get: function (e) { return e.vitals && e.vitals.spo2; } }
  ];

  const LAB_PARAMS = [
    { key: "ph", label: "pH", unit: "", groupStart: true },
    { key: "po2", label: "PO2", unit: "mmHg" },
    { key: "pco2", label: "PCO2", unit: "mmHg" },
    { key: "hco3", label: "HCO3", unit: "mmol/L" },
    { key: "be", label: "BE", unit: "mmol/L" },
    { key: "satO2", label: "SAT O2", unit: "%" },
    { keys: ["natrium", "kalium", "klorida"], label: "Na / K / Cl", unit: "", groupStart: true },
    { keys: ["kalsium", "magnesium"], label: "Ca / Mg", unit: "" },
    { keys: ["hemoglobin", "hematokrit", "eritrosit", "trombosit", "leukosit", "led"], label: "Hb / Ht / Eritrosit / Tromb / Leuco / LED", unit: "", groupStart: true },
    { keys: ["mcv", "mch", "mchc", "rdw"], label: "MCV / MCH / MCHC / RDW-CV", unit: "" },
    { key: "hematologiLengkap", label: "Hematologi Lengkap", unit: "" },
    { keys: ["limfosit", "monosit", "neutrofilSegmen", "neutrofilBatang", "eosinofil", "basofil"], label: "Limfosit / Monosit / Neutrofil S / Neutrofil B / Eos / Baso", unit: "" },
    { key: "hitungJenis", label: "Hitung Jenis", unit: "" },
    { keys: ["antiHiv1", "antiHiv2"], label: "Anti HIV Prognas 1 / Anti HIV Prognas", unit: "" },
    { keys: ["masaPembekuan", "masaPerdarahan"], label: "Masa Pembekuan (CT) / Masa Perdarahan (BT)", unit: "menit" },
    { key: "aptt", label: "BL / CLT / APTT", unit: "detik" },
    { keys: ["ureum", "kreatinin"], label: "Ureum / Kreatinin", unit: "", groupStart: true },
    { key: "glukosa", label: "Glukosa", unit: "mg/dL" },
    { keys: ["proteinTotal", "albumin", "globulin"], label: "Protein Total / Albumin / Globulin", unit: "g/dL" },
    { keys: ["sgot", "sgpt"], label: "SGOT / SGPT", unit: "U/L" },
    { keys: ["ck", "ckmb"], label: "CK / CK-MB", unit: "U/L" },
    { keys: ["ft4", "tshs"], label: "FT4 / TsHs", unit: "" },
    { keys: ["crp", "itRatio", "pct"], label: "CRP / IT Ratio / PCT", unit: "" },
    { key: "laktat", label: "Laktat", unit: "mmol/L" },
    { keys: ["kolesterolTotal", "hdl", "ldl", "trigliserida"], label: "Kolesterol / HDL / LDL / Trigliserida", unit: "mg/dL" },
    { key: "tshNeonatus", label: "TSH Neonatus", unit: "" },
    { key: "apTest", label: "AP Test", unit: "" },
    { key: "kultur", label: "Kultur", unit: "" },
    { key: "radiologi", label: "Radiologi / OAE / ECHO", unit: "", groupStart: true }
  ];
  function hourRank(entry) {
    const hour = String(entry && entry.time ? entry.time : "").slice(0, 2);
    const index = HOUR_ORDER.indexOf(hour);
    return index === -1 ? 99 : index;
  }

  function orderedEntries(entries) {
    return entries.slice().sort(function (a, b) {
      const ra = hourRank(a);
      const rb = hourRank(b);
      if (ra !== rb) return ra - rb;
      return String(a.time || "").localeCompare(String(b.time || ""));
    });
  }

  function hourlyMap(entries) {
    const map = {};
    entries.forEach(function (entry) {
      const hour = String(entry.time || "").slice(0, 2);
      if (hour) map[hour] = entry;
    });
    return map;
  }

  function attr(value) {
    return U.escapeAttr(value === null || value === undefined ? "" : value);
  }

  function valueOf(value) {
    return value === null || value === undefined || value === "" ? "" : String(value);
  }

  function numOrNull(value) {
    const text = String(value === undefined || value === null ? "" : value).trim();
    if (text === "") return null;
    const parsed = Number(text.replace(",", "."));
    return isNaN(parsed) ? null : parsed;
  }

  function currentHourTime() {
    const now = new Date();
    return String(now.getHours()).padStart(2, "0") + ":00";
  }

  function numOrZero(value) {
    const parsed = numOrNull(value);
    return parsed === null ? 0 : parsed;
  }

  function formatTick(value) {
    const abs = Math.abs(value);
    if (abs >= 1000) return U.number(Math.round(value));
    if (abs >= 100) return String(Math.round(value));
    return (Math.round(value * 10) / 10).toString().replace(".", ",");
  }

  function optionList(options, selected) {
    return options.map(function (item) {
      const value = Array.isArray(item) ? item[0] : item;
      const label = Array.isArray(item) ? item[1] : item;
      return '<option value="' + U.escapeAttr(value) + '"' + (String(selected) === String(value) ? " selected" : "") + ">" +
        U.escapeHtml(label || "Pilih") + "</option>";
    }).join("");
  }

  function markerSvg(shape, x, y, color) {
    const px = x.toFixed(1);
    const py = y.toFixed(1);
    if (shape === "circle") return '<circle cx="' + px + '" cy="' + py + '" r="4.6" fill="' + color + '" stroke="#ffffff" stroke-width="1.4"/>';
    if (shape === "open") return '<circle cx="' + px + '" cy="' + py + '" r="4.6" fill="#ffffff" stroke="' + color + '" stroke-width="2"/>';
    if (shape === "cross") return '<path d="M' + (x - 4).toFixed(1) + " " + (y - 4).toFixed(1) + " L" + (x + 4).toFixed(1) + " " + (y + 4).toFixed(1) + " M" + (x + 4).toFixed(1) + " " + (y - 4).toFixed(1) + " L" + (x - 4).toFixed(1) + " " + (y + 4).toFixed(1) + '" stroke="' + color + '" stroke-width="2" stroke-linecap="round"/>';
    if (shape === "square") return '<rect x="' + (x - 4).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" width="8" height="8" fill="' + color + '" stroke="#ffffff" stroke-width="1.2"/>';
    if (shape === "triangle") return '<path d="M' + px + " " + (y - 5).toFixed(1) + " L" + (x + 5).toFixed(1) + " " + (y + 4).toFixed(1) + " L" + (x - 5).toFixed(1) + " " + (y + 4).toFixed(1) + ' Z" fill="' + color + '" stroke="#ffffff" stroke-width="1"/>';
    return '<path d="M' + px + " " + (y - 5).toFixed(1) + " L" + (x + 5).toFixed(1) + " " + py + " L" + px + " " + (y + 5).toFixed(1) + " L" + (x - 5).toFixed(1) + " " + py + ' Z" fill="' + color + '" stroke="#ffffff" stroke-width="1"/>';
  }

  function legendSvg(shape, color) {
    return '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">' + markerSvg(shape, 8, 8, color) + "</svg>";
  }

  function niceScale(values, fallback) {
    let lo = fallback[0];
    let hi = fallback[1];
    values.forEach(function (value) {
      if (value < lo) lo = value;
      if (value > hi) hi = value;
    });
    if (hi - lo < 1e-9) hi = lo + 1;
    const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500];
    let step = steps[steps.length - 1];
    for (let i = 0; i < steps.length; i++) {
      if ((hi - lo) / steps[i] <= 5) { step = steps[i]; break; }
    }
    const min = Math.floor(lo / step) * step;
    const max = Math.ceil(hi / step) * step;
    const ticks = [];
    for (let value = max; value >= min - 1e-9; value -= step) {
      ticks.push(Math.round(value * 100) / 100);
    }
    return { min: min, max: max, ticks: ticks };
  }

  function graphPaper(entries) {
    const list = orderedEntries(entries);

    const HOURS = HOUR_ORDER.length;
    const hourW = 40;
    const scaleW = 30;
    const labelW = 20;
    const padT = 50;
    const padB = 56;
    const padR = 18;
    const padL = labelW + SERIES.length * scaleW + 10;
    const innerW = hourW * HOURS;
    const innerH = 400;
    const W = padL + innerW + padR;
    const H = padT + innerH + padB;
    const bottom = padT + innerH;

    function xAt(entry) {
      const time = String(entry && entry.time ? entry.time : "");
      const hour = time.slice(0, 2);
      const rank = HOUR_ORDER.indexOf(hour);
      if (rank === -1) return padL + innerW / 2;
      const minutes = Math.min(Number(time.slice(3, 5)) || 0, 59);
      const frac = 0.5 + (minutes / 60 - 0.5) * 0.7;
      return padL + hourW * (rank + frac);
    }

    const plots = SERIES.map(function (series) {
      const points = [];
      list.forEach(function (entry) {
        const raw = series.get(entry);
        if (raw === null || raw === undefined || raw === "") return;
        const value = Number(raw);
        if (isNaN(value)) return;
        points.push({ x: xAt(entry), value: value, label: entry.time || "" });
      });
      const scale = niceScale(points.map(function (point) { return point.value; }), series.range);
      const span = scale.max - scale.min || 1;
      points.forEach(function (point) {
        point.y = padT + innerH - ((point.value - scale.min) / span) * innerH;
      });
      return { series: series, points: points, scale: scale };
    });

    let hourGrid = "";
    let hourLabels = "";
    for (let i = 0; i < HOURS; i++) {
      const x = padL + hourW * i;
      hourGrid += '<line x1="' + x + '" y1="' + padT + '" x2="' + x + '" y2="' + bottom + '" stroke="#d3e2ea" stroke-width="0.8"/>';
      hourLabels += '<text x="' + (x + hourW / 2).toFixed(1) + '" y="' + (padT - 9) + '" class="fs-hour-label" text-anchor="middle">' + hourLabel(HOUR_ORDER[i]) + "</text>";
    }
    hourGrid += '<line x1="' + (padL + innerW) + '" y1="' + padT + '" x2="' + (padL + innerW) + '" y2="' + bottom + '" stroke="#d3e2ea" stroke-width="0.8"/>';
    for (let row = 1; row < 10; row++) {
      const gy = padT + (innerH * row) / 10;
      hourGrid += '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (padL + innerW) + '" y2="' + gy.toFixed(1) + '" stroke="#e6eff4" stroke-width="0.8"/>';
    }

    let scales = "";
    plots.forEach(function (plot, index) {
      const series = plot.series;
      const left = labelW + index * scaleW;
      const right = left + scaleW;
      const centerX = left + scaleW / 2;
      const nameY = padT - 9;
      const span = plot.scale.max - plot.scale.min || 1;
      scales += '<rect x="' + left + '" y="' + padT + '" width="' + scaleW + '" height="' + innerH + '" fill="#f7fbfd"/>';
      scales += '<line x1="' + right + '" y1="' + padT + '" x2="' + right + '" y2="' + bottom + '" stroke="#d3e2ea" stroke-width="0.8"/>';
      scales += '<text x="' + centerX.toFixed(1) + '" y="' + nameY + '" class="fs-scale-name" text-anchor="start" fill="' + series.color + '" transform="rotate(-90 ' + centerX.toFixed(1) + " " + nameY + ')">' + U.escapeHtml(series.short) + "</text>";
      plot.scale.ticks.forEach(function (tick) {
        const y = padT + innerH - ((tick - plot.scale.min) / span) * innerH;
        scales += '<text x="' + (right - 5) + '" y="' + (y + 3).toFixed(1) + '" class="fs-scale-tick" text-anchor="end" fill="' + series.color + '">' + formatTick(tick) + "</text>";
      });
    });

    let traces = "";
    let legend = "";
    plots.forEach(function (plot) {
      const series = plot.series;
      if (!plot.points.length) {
        legend += '<span class="fs-legend-item">' + legendSvg(series.shape, series.color) + U.escapeHtml(series.label) + " <em>—</em></span>";
        return;
      }
      if (plot.points.length > 1) {
        const path = plot.points.map(function (point, index) {
          return (index === 0 ? "M" : "L") + point.x.toFixed(1) + " " + point.y.toFixed(1);
        }).join(" ");
        traces += '<path d="' + path + '" fill="none" stroke="' + series.color + '" stroke-width="1.6" stroke-opacity="0.85" stroke-linecap="round" stroke-linejoin="round"/>';
      }
      plot.points.forEach(function (point) {
        const labelY = point.y - 9 < padT + 8 ? point.y + 16 : point.y - 9;
        const labelX = point.x < padL + 42 ? point.x - 4 : (point.x > padL + innerW - 42 ? point.x + 4 : point.x);
        const anchor = point.x < padL + 42 ? "start" : (point.x > padL + innerW - 42 ? "end" : "middle");
        traces += '<g class="fs-point" tabindex="0"><title>' + U.escapeHtml(series.label + " " + formatTick(point.value) + " " + series.unit + " · " + point.label) + "</title>" +
          '<text class="fs-point-label" x="' + labelX.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="' + anchor + '">' + formatTick(point.value) + "</text>" +
          markerSvg(series.shape, point.x, point.y, series.color) + "</g>";
      });
      const latest = plot.points[plot.points.length - 1];
      legend += '<span class="fs-legend-item">' + legendSvg(series.shape, series.color) + U.escapeHtml(series.label) +
        " <strong>" + formatTick(latest.value) + " " + U.escapeHtml(series.unit) + "</strong></span>";
    });

    const hint = list.length ? "" : '<text x="' + (padL + innerW / 2) + '" y="' + (padT + innerH / 2) + '" class="fs-graph-hint" text-anchor="middle">Belum ada data — isi lewat "Tambah Data"</text>';
    const nightStart = HOUR_ORDER.indexOf("19");
    const nightBands = nightStart === -1 ? "" :
      '<rect x="' + (padL + hourW * nightStart) + '" y="' + padT + '" width="' + (hourW * (HOURS - nightStart)) + '" height="' + innerH + '" fill="#eef4f9" opacity="0.72"/>' +
      '<text x="' + (padL + hourW * (nightStart + (HOURS - nightStart) / 2)).toFixed(1) + '" y="' + (bottom - 9) + '" class="fs-night-label" text-anchor="middle">MALAM</text>';

    return '<div class="flowsheet-chart-wrap"><svg viewBox="0 0 ' + W + " " + H + '" class="flowsheet-chart fs-graph-paper" role="img" aria-label="Grafik tanda vital">' +
      "<defs>" +
      '<pattern id="fs-gp-small" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e3edf2" stroke-width="0.7"/></pattern>' +
      '<pattern id="fs-gp-bold" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#fs-gp-small)"/><path d="M 50 0 L 0 0 0 50" fill="none" stroke="#c3d6df" stroke-width="1.1"/></pattern>' +
      "</defs>" +
      '<rect x="' + padL + '" y="' + padT + '" width="' + innerW + '" height="' + innerH + '" fill="#fbfdfe"/>' +
      '<rect x="' + padL + '" y="' + padT + '" width="' + innerW + '" height="' + innerH + '" fill="url(#fs-gp-bold)"/>' +
      nightBands +
      hourGrid +
      '<rect x="' + padL + '" y="' + padT + '" width="' + innerW + '" height="' + innerH + '" fill="none" stroke="#b9cdd7" stroke-width="1.2"/>' +
      scales +
      '<text x="10" y="' + (padT + innerH / 2) + '" class="fs-vital-label" text-anchor="middle" transform="rotate(-90 10 ' + (padT + innerH / 2) + ')">TANDA VITAL</text>' +
      hourLabels + traces + hint +
      "</svg></div>" +
      '<div class="fs-legend">' + legend + '<span class="fs-legend-hint">Klik titik grafik untuk melihat nilai</span></div>';
  }

  function monitorSheet(entries) {
    const map = hourlyMap(entries);
    const head = '<tr><th class="fs-vertical-label" aria-hidden="true"></th>' +
      '<th class="fs-sheet-param">Parameter</th>' + hourHeader(map) + "</tr>";
    const body = MONITOR_ROWS.map(function (row, rowIndex) {
      return '<tr' + (row.groupStart ? ' class="fs-group-start"' : "") + ">" +
        (rowIndex === 0 ? '<td class="fs-vertical-label" rowspan="' + MONITOR_ROWS.length + '"><span>MONITORING</span></td>' : "") +
        '<td class="fs-sheet-param">' + U.escapeHtml(row.label) + "</td>" +
        HOUR_ORDER.map(function (hour) {
          const entry = map[hour];
          const value = entry && row.get ? row.get(entry) : "";
          const photo = row.key === "ekg" && entry && entry.vitals && entry.vitals.ekgPhoto ? entry.vitals.ekgPhoto : "";
          const has = (value !== undefined && value !== null && value !== "") || Boolean(photo);
          if (!has) return '<td class="fs-sheet-cell"></td>';
          const numeric = monitorNumber(value);
          const text = numeric !== null ? U.number(numeric) : U.escapeHtml(String(value));
          return '<td class="fs-sheet-cell has-data">' + text +
            (row.unit && value ? '<span class="fs-lab-unit">' + U.escapeHtml(row.unit) + "</span>" : "") +
            (photo ? '<a class="fs-mon-photo-link" href="' + attr(photo) + '" target="_blank" rel="noopener" title="Lihat foto EKG"><img class="fs-mon-photo" src="' + attr(photo) + '" alt="Foto EKG" loading="lazy"></a>' : "") +
            "</td>";
        }).join("") + "</tr>";
    }).join("");
    return '<div class="fs-sheet-block"><table class="fs-sheet-table fs-monitor-table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div>";
  }

  function fluidSheet(entries) {
    const list = orderedEntries(entries);
    const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
    const names = [];
    list.forEach(function (entry) {
      (entry.intake || []).forEach(function (row) {
        const name = String(row && row.name || "").trim();
        if (name && names.indexOf(name) === -1) names.push(name);
      });
    });
    const rowsCount = Math.max(10, names.length);
    const intake = {};
    const ngt = {};
    const output = {};
    const totalIn = {};
    const totalOut = {};
    HOUR_ORDER.forEach(function (hour) {
      intake[hour] = {};
      ngt[hour] = 0;
      output[hour] = { urine: 0, ngtVomit: 0, bab: 0, drainWsd: 0, drain2: 0, iwl: 0 };
      totalIn[hour] = 0;
      totalOut[hour] = 0;
    });
    list.forEach(function (entry) {
      const hour = String(entry.time || "").slice(0, 2);
      if (!hour || !intake[hour]) return;
      (entry.intake || []).forEach(function (row) {
        const name = String(row && row.name || "").trim();
        const volume = Number(row && row.volume || 0);
        if (!name || !volume) return;
        intake[hour][name] = (intake[hour][name] || 0) + volume;
      });
      ngt[hour] += Number(entry.ngt && entry.ngt.volume || 0);
      const o = entry.output || {};
      ["urine", "ngtVomit", "bab", "drainWsd", "drain2", "iwl"].forEach(function (key) {
        output[hour][key] += Number(o[key] || 0);
      });
    });
    HOUR_ORDER.forEach(function (hour) {
      totalIn[hour] = Object.keys(intake[hour]).reduce(function (sum, name) { return sum + intake[hour][name]; }, 0) + ngt[hour];
      totalOut[hour] = ["urine", "ngtVomit", "bab", "drainWsd", "drain2", "iwl"].reduce(function (sum, key) { return sum + output[hour][key]; }, 0);
    });
    const cumIn = {};
    const cumOut = {};
    let runIn = 0;
    let runOut = 0;
    HOUR_ORDER.forEach(function (hour) {
      runIn += totalIn[hour];
      runOut += totalOut[hour];
      cumIn[hour] = runIn;
      cumOut[hour] = runOut;
    });

    const intakeCum = {};
    names.forEach(function (name) {
      intakeCum[name] = {};
      let run = 0;
      HOUR_ORDER.forEach(function (hour) {
        run += intake[hour][name] || 0;
        intakeCum[name][hour] = run;
      });
    });
    const ngtCum = {};
    let runNgt = 0;
    HOUR_ORDER.forEach(function (hour) {
      runNgt += ngt[hour];
      ngtCum[hour] = runNgt;
    });
    const outputCum = {};
    ["urine", "ngtVomit", "bab", "drainWsd", "drain2", "iwl"].forEach(function (key) {
      outputCum[key] = {};
      let run = 0;
      HOUR_ORDER.forEach(function (hour) {
        run += output[hour][key] || 0;
        outputCum[key][hour] = run;
      });
    });

    function pairCells(amount, cumulative) {
      const hasAmount = Number(amount || 0) !== 0;
      const hasCum = Number(cumulative || 0) !== 0;
      return '<td class="fs-sheet-cell fs-cm' + (hasAmount ? " has-data" : "") + '">' + (hasAmount ? U.number(amount) : "") + "</td>" +
        '<td class="fs-sheet-cell fs-ca' + (hasCum ? " has-data" : "") + '">' + (hasCum ? U.number(cumulative) : "") + "</td>";
    }

    const head = '<tr><th class="fs-vertical-label" rowspan="2" aria-hidden="true"></th><th class="fs-sheet-param" rowspan="2">INFUS / THERAPY</th>' +
      HOUR_ORDER.map(function (hour) { return '<th class="fs-sheet-hour fs-hour-group" colspan="2">' + hourLabel(hour) + "</th>"; }).join("") + "</tr>" +
      "<tr>" + HOUR_ORDER.map(function () { return '<th class="fs-sheet-hour fs-cm-head">CM</th><th class="fs-sheet-hour fs-ca-head">CA</th>'; }).join("") + "</tr>";
    const inputSpan = rowsCount + 2;
    const outputSpan = 7;
    let body = "";
    for (let index = 0; index < rowsCount; index++) {
      const name = names[index] || "";
      const label = "Cairan " + (ROMAN[index] || String(index + 1)) + (name ? " — " + name : "");
      body += "<tr" + (index === 0 ? ' class="fs-group-start"' : "") + ">" +
        (index === 0 ? '<td class="fs-vertical-label" rowspan="' + inputSpan + '"><span>CAIRAN INPUT</span></td>' : "") +
        '<td class="fs-sheet-param" title="' + U.escapeAttr(name || label) + '">' + U.escapeHtml(label) + "</td>" +
        HOUR_ORDER.map(function (hour) { return pairCells(name ? (intake[hour][name] || 0) : 0, name ? (intakeCum[name][hour] || 0) : 0); }).join("") + "</tr>";
    }
    body += '<tr class="fs-group-start"><td class="fs-sheet-param">NGT / ORAL / YEYUNOSTOMY</td>' +
      HOUR_ORDER.map(function (hour) { return pairCells(ngt[hour], ngtCum[hour]); }).join("") + "</tr>";
    body += '<tr><td class="fs-sheet-param">JUMLAH 1 JAM / KOMULATIF</td>' +
      HOUR_ORDER.map(function (hour) { return pairCells(totalIn[hour], cumIn[hour]); }).join("") + "</tr>";
    const outputRows = [
      ["urine", "OUTPUT : URINE"],
      ["ngtVomit", "NGT / MUNTAH"],
      ["bab", "BAB"],
      ["drainWsd", "DRAIN / WSD"],
      ["drain2", "DRAIN 2"],
      ["iwl", "IWL"]
    ];
    outputRows.forEach(function (item, index) {
      body += "<tr" + (index === 0 ? ' class="fs-group-start"' : "") + ">" +
        (index === 0 ? '<td class="fs-vertical-label" rowspan="' + outputSpan + '"><span>CAIRAN OUTPUT</span></td>' : "") +
        '<td class="fs-sheet-param">' + U.escapeHtml(item[1]) + "</td>" +
        HOUR_ORDER.map(function (hour) { return pairCells(output[hour][item[0]], outputCum[item[0]][hour]); }).join("") + "</tr>";
    });
    body += '<tr><td class="fs-sheet-param">JUMLAH 1 JAM / KOMULATIF</td>' +
      HOUR_ORDER.map(function (hour) { return pairCells(totalOut[hour], cumOut[hour]); }).join("") + "</tr>";

    const blocks = [["06", "09"], ["10", "13"], ["14", "17"], ["18", "21"], ["22", "01"], ["02", "05"]];
    const summaryRows = blocks.map(function (block) {
      const start = HOUR_ORDER.indexOf(block[0]);
      const end = HOUR_ORDER.indexOf(block[1]);
      let inSum = 0;
      let outSum = 0;
      let urine = 0;
      let bab = 0;
      for (let index = start; index <= end; index++) {
        const hour = HOUR_ORDER[index];
        inSum += totalIn[hour];
        outSum += totalOut[hour];
        urine += output[hour].urine;
        bab += output[hour].bab;
      }
      const balance = inSum - outSum;
      return '<tr><td class="fs-sheet-param">' + block[0] + "–" + block[1] + "</td><td>" + U.number(inSum) +
        "</td><td>" + U.number(outSum) + '</td><td class="' + (balance > 0 ? "pos" : (balance < 0 ? "neg" : "even")) + '">' +
        (balance > 0 ? "+" : "") + U.number(balance) + "</td><td>" + U.number(urine) + "</td><td>" + U.number(bab) + "</td></tr>";
    }).join("");
    const summary = '<div class="fs-fluid-summary-wrap"><div class="fs-fluid-summary-title">Rekap 4 Jam</div>' +
      '<table class="fs-sheet-table fs-fluid-summary"><thead><tr><th>Periode</th><th>Intake (ml)</th><th>Output (ml)</th><th>Balance (ml)</th><th>Diuresis (ml)</th><th>BAB (ml)</th></tr></thead><tbody>' +
      summaryRows + "</tbody></table></div>";

    return '<div class="fs-sheet-block fs-fluid-block"><div class="fs-balance-title">Cairan Masuk &amp; Keluar</div>' +
      '<table class="fs-sheet-table fs-fluid-table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table>" +
      summary + "</div>";
  }

  function patientStrip(episode, date) {
    const payer = Store.getPayerForOrder(episode, 1);
    return '<div class="card flowsheet-patient"><div class="flowsheet-patient-inner">' +
      C.patientAvatar(episode) +
      '<div class="copy"><div class="flex items-center gap-2 flex-wrap"><h3>' + U.escapeHtml(episode.patient.name) + "</h3>" +
      U.badge(episode.patient.gender, "slate") + U.badge(U.ageFromDob(episode.patient.birthDate), "blue") +
      U.badge("Hari rawat " + dayNumber(episode, date), "teal") + "</div>" +
      '<div class="patient-meta">' +
      "<span>" + U.icon("file", 12) + "No. RM " + U.escapeHtml(episode.patient.rm) + "</span>" +
      (episode.patient.nik ? "<span>" + U.icon("creditCard", 12) + "NIK " + U.escapeHtml(episode.patient.nik) + "</span>" : "") +
      "<span>" + U.icon("creditCard", 12) + "No. Reg " + U.escapeHtml(episode.regNo) + "</span>" +
      "<span>" + U.icon("shield", 12) + "Penjamin: " + U.escapeHtml(payer ? payer.name : "-") + "</span>" +
      "<span>" + U.icon("stethoscope", 12) + U.escapeHtml(episode.admission.doctor) + "</span>" +
      "</div></div>" +
      '<div class="flowsheet-patient-date"><div class="fs-date-nav">' +
      '<button type="button" class="icon-btn" data-action="flowsheet-date" data-dir="-1" title="Hari sebelumnya">' + U.icon("arrowLeft", 15) + "</button>" +
      '<label class="fs-date-pick">' + U.icon("calendar", 13) +
      '<input type="date" value="' + attr(date) + '" data-action="flowsheet-date-pick" aria-label="Tanggal flowsheet">' +
      "<strong>" + U.formatDate(date) + "</strong></label>" +
      '<button type="button" class="icon-btn" data-action="flowsheet-date" data-dir="1" title="Hari berikutnya">' + U.icon("arrowRight", 15) + "</button>" +
      "</div>" +
      '<div class="fs-patient-actions">' +
      '<button type="button" class="btn fs-print-btn" data-action="open-flowsheet-print">' + U.icon("print", 15) + "Cetak</button>" +
      '<button class="btn btn-primary" data-action="open-flowsheet-entry">' + U.icon("plus", 15) + "Tambah Data</button>" +
      "</div>" +
      "</div>" +
      "</div></div>";
  }

  function hourHeader(map) {
    return HOUR_ORDER.map(function (hour) {
      const night = Number(hour) >= 19 || Number(hour) <= 5;
      return '<th class="fs-sheet-hour' + (night ? " is-night" : "") + (map[hour] ? " has-data" : "") + '">' + hourLabel(hour) + "</th>";
    }).join("");
  }

  function dayNumber(episode, date) {
    const start = episode && episode.admission && episode.admission.date;
    if (!start) return "-";
    const from = Date.parse(start + "T00:00:00");
    const to = Date.parse(date + "T00:00:00");
    if (isNaN(from) || isNaN(to)) return "-";
    return Math.max(1, Math.round((to - from) / 86400000) + 1);
  }

  function labSheet(entries, episode, date) {
    const labsByHour = {};
    Store.getLabResults(episode, date).forEach(function (result) {
      const hour = String(result.time || "").slice(0, 2);
      if (!hour) return;
      labsByHour[hour] = Object.assign(labsByHour[hour] || {}, result.results || {});
    });
    entries.forEach(function (entry) {
      const hour = String(entry.time || "").slice(0, 2);
      if (hour && entry.labs) labsByHour[hour] = Object.assign(labsByHour[hour] || {}, entry.labs);
    });
    const hasHour = {};
    HOUR_ORDER.forEach(function (hour) { hasHour[hour] = Boolean(labsByHour[hour]); });
    const head = '<tr><th class="fs-vertical-label" aria-hidden="true"></th>' +
      '<th class="fs-sheet-param">Pemeriksaan</th>' + hourHeader(hasHour) + "</tr>";
    const body = LAB_PARAMS.map(function (param, paramIndex) {
      const keys = param.keys || [param.key];
      return '<tr' + (param.groupStart ? ' class="fs-group-start"' : "") + ">" +
        (paramIndex === 0 ? '<td class="fs-vertical-label" rowspan="' + LAB_PARAMS.length + '"><span>LABORATORIUM</span></td>' : "") +
        '<td class="fs-sheet-param">' + U.escapeHtml(param.label) + "</td>" +
        HOUR_ORDER.map(function (hour) {
          const labs = labsByHour[hour] || {};
          const values = keys.map(function (key) {
            const value = labs[key];
            if (value === undefined || value === null || value === "") return null;
            const numeric = monitorNumber(value);
            return numeric !== null ? U.number(numeric) : U.escapeHtml(String(value));
          }).filter(function (value) { return value !== null; });
          const has = values.length > 0;
          return '<td class="fs-sheet-cell' + (has ? " has-data" : "") + '">' +
            (has ? values.join(" / ") + (param.unit && keys.length === 1 ? '<span class="fs-lab-unit">' + U.escapeHtml(param.unit) + "</span>" : "") : "") + "</td>";
        }).join("") + "</tr>";
    }).join("");
    return '<div class="fs-sheet-block"><table class="fs-sheet-table fs-lab-table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div>";
  }

  function balanceSheet(entries) {
    const totals = { intake: 0, intakeRows: 0, ngt: 0, output: 0, urine: 0, drain: 0, ngtVomit: 0, bab: 0, iwl: 0, pendarahan: 0, hemodialisa: 0 };
    entries.forEach(function (entry) {
      const row = Store.flowsheetTotals(entry);
      const output = entry.output || {};
      const pendarahan = (entry.pendarahan || []).reduce(function (sum, item) { return sum + Number(item.volume || 0); }, 0);
      const hemodialisa = (entry.hemodialisa || []).reduce(function (sum, item) { return sum + Number(item.volume || 0); }, 0);
      totals.intake += row.intake;
      totals.intakeRows += row.intakeRows;
      totals.ngt += row.ngt;
      totals.output += row.output + pendarahan + hemodialisa;
      totals.urine += Number(output.urine || 0);
      totals.drain += Number(output.drainWsd || 0) + Number(output.drain2 || 0);
      totals.ngtVomit += Number(output.ngtVomit || 0);
      totals.bab += Number(output.bab || 0);
      totals.iwl += Number(output.iwl || 0);
      totals.pendarahan += pendarahan;
      totals.hemodialisa += hemodialisa;
    });
    const ml = function (value) { return value ? U.number(value) + " ml" : "-"; };
    const balance = totals.intake - totals.output;
    const balanceClass = balance > 0 ? "pos" : (balance < 0 ? "neg" : "even");
    const pairs = [
      ["Intake", ml(totals.intake), "Out Put", ml(totals.output)],
      ["NGT (Diet)", ml(totals.ngt), "Urine", ml(totals.urine)],
      ["Infus", ml(totals.intakeRows), "Drain", ml(totals.drain)],
      ["Produk Darah", "-", "Pendarahan", ml(totals.pendarahan)],
      ["", "", "Hemodialisa", ml(totals.hemodialisa)],
      ["", "", "Bab", ml(totals.bab)],
      ["", "", "IWL", ml(totals.iwl)],
      ["", "", "NGT (Mutah)", ml(totals.ngtVomit)]
    ];
    const rows = pairs.map(function (pair) {
      return '<tr><td class="fs-bal-label">' + U.escapeHtml(pair[0]) + '</td><td class="fs-bal-value">' + pair[1] + "</td>" +
        '<td class="fs-bal-label out">' + U.escapeHtml(pair[2]) + '</td><td class="fs-bal-value">' + pair[3] + "</td></tr>";
    }).join("");
    const summary = '<div class="fs-bal-summary">' +
      '<div class="fs-bal-stat in"><span>Total Intake</span><strong>' + ml(totals.intake) + "</strong></div>" +
      '<div class="fs-bal-diff ' + balanceClass + '"><span>Balance</span><strong>' + (balance > 0 ? "+" : "") + U.number(balance) + " ml</strong></div>" +
      '<div class="fs-bal-stat out"><span>Total Out Put</span><strong>' + ml(totals.output) + "</strong></div>" +
      "</div>";
    return '<div class="fs-sheet-block fs-balance-block"><div class="fs-balance-title">Balance</div>' +
      summary +
      '<table class="fs-sheet-table fs-balance-table"><thead><tr><th colspan="2">Intake</th><th colspan="2">Out Put</th></tr></thead><tbody>' + rows + "</tbody>" +
      '<tfoot class="' + balanceClass + '"><tr><td class="fs-bal-label">Balance</td><td class="fs-bal-value">' + (balance > 0 ? "+" : "") + U.number(balance) + ' ml</td><td colspan="2" class="fs-bal-note">Intake − Output</td></tr></tfoot></table></div>';
  }

  function vitalSummary(entry) {
    const v = entry.vitals || {};
    const parts = [];
    if (v.sbp || v.dbp) parts.push("TD " + valueOf(v.sbp || "-") + "/" + valueOf(v.dbp || "-"));
    if (v.pulse !== null && v.pulse !== undefined && v.pulse !== "") parts.push("Nadi " + v.pulse);
    if (v.temp !== null && v.temp !== undefined && v.temp !== "") parts.push("Suhu " + v.temp + "°C");
    if (v.spo2 !== null && v.spo2 !== undefined && v.spo2 !== "") parts.push("SpO2 " + v.spo2 + "%");
    return parts.join(" · ");
  }

  function entryInitials(entry) {
    const raw = String((entry && (entry.recordedBy || entry.staff || entry.nurse)) || "").trim();
    const user = raw && Store.userById ? Store.userById(raw) : null;
    if (user && user.initials) return user.initials;
    const clean = raw.replace(/^(ns\.|dr\.|drg\.|prof\.)\s*/i, "").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    const current = Store.currentUser ? Store.currentUser() : null;
    return (current && current.initials) || "RK";
  }

  function medicationSheet(entries, episode, date, printMode) {
    const list = orderedEntries(entries);
    const minRows = Math.max(5, list.length);
    let rows = "";
    for (let index = 0; index < minRows; index++) {
      const entry = list[index];
      if (!entry) {
        rows += '<tr><td class="fs-med-no">' + (index + 1) + '</td><td class="fs-med-name">-</td><td class="fs-med-day"><span class="fs-med-empty">-</span></td>' +
          HOUR_ORDER.map(function () { return '<td class="fs-sheet-cell"></td>'; }).join("") + (printMode ? "" : '<td class="fs-med-actions"></td>') + "</tr>";
        continue;
      }
      const hour = String(entry.time || "").slice(0, 2);
      const notes = entry.notes && String(entry.notes).trim();
      const summary = notes ? notes : vitalSummary(entry);
      const tip = entry.time + " · " + (summary || "Catatan pengobatan");
      rows += '<tr><td class="fs-med-no">' + (index + 1) + "</td>" +
        '<td class="fs-med-name">' + U.escapeHtml(summary || "-") + "</td>" +
        '<td class="fs-med-day">' + U.escapeHtml(U.formatDate(entry.date || date, { day: "2-digit", month: "2-digit" })) + "</td>" +
        HOUR_ORDER.map(function (item) {
          if (item === hour) {
            return '<td class="fs-sheet-cell has-data"><span class="fs-mark" role="button" tabindex="0" data-action="flowsheet-med-dot" data-time="' +
              U.escapeAttr(entry.time) + '" data-note="' + U.escapeAttr(summary || "Catatan pengobatan") + '" title="' + U.escapeAttr(tip + " — " + entryInitials(entry)) + '" aria-label="' + U.escapeAttr(tip + " — " + entryInitials(entry)) + '">' + U.escapeHtml(entryInitials(entry)) + '</span></td>';
          }
          return '<td class="fs-sheet-cell"></td>';
        }).join("") +
        (printMode ? "" : '<td class="fs-med-actions">' +
        '<button type="button" class="icon-btn" data-action="edit-flowsheet-entry" data-id="' + U.escapeAttr(entry.id) + '" aria-label="Edit">' + U.icon("edit", 12) + "</button>" +
        '<button type="button" class="icon-btn danger" data-action="delete-flowsheet-entry" data-id="' + U.escapeAttr(entry.id) + '" aria-label="Hapus">' + U.icon("x", 12) + "</button>" +
        "</td></tr>");
    }
    return '<div class="fs-sheet-block fs-med-block">' +
      '<div class="fs-med-title"><span>Catatan Pengobatan</span><span class="fs-title-badge">' + list.length + ' entri</span></div>' +
      '<table class="fs-sheet-table fs-med-table"><thead><tr>' +
      '<th class="fs-med-no">NO</th><th class="fs-med-name">NAMA OBAT / KEKUATAN / RUTE</th><th class="fs-med-day">TGL</th>' +
      hourHeader(hourlyMap(list)) + (printMode ? "" : '<th class="fs-med-actions"></th>') + "</tr></thead><tbody>" + rows + "</tbody></table></div>";
  }

  function soapSheet(entries) {
    const list = orderedEntries(entries).filter(function (entry) {
      const soap = entry.soap || {};
      return ["subjective", "objective", "assessment", "plan", "instruction", "doctor", "verifier"].some(function (key) {
        return String(soap[key] || "").trim();
      });
    });
    const rows = list.map(function (entry) {
      const soap = entry.soap || {};
      const lines = [];
      if (soap.subjective) lines.push("S: " + soap.subjective);
      if (soap.objective) lines.push("O: " + soap.objective);
      if (soap.assessment) lines.push("A: " + soap.assessment);
      if (soap.plan) lines.push("P: " + soap.plan);
      if (soap.instruction) lines.push("Instruksi: " + soap.instruction);
      const stamp = U.formatDate(entry.date, { day: "2-digit", month: "short" }) + " " + (entry.time || "");
      const meta = [stamp];
      if (soap.doctor) meta.push("Dokter: " + soap.doctor);
      if (soap.verifier) meta.push("Verifikator: " + soap.verifier);
      return '<tr><td class="fs-soap-cell">' +
        '<div class="fs-soap-text">' + U.escapeHtml(lines.join("\n")).replace(/\n/g, "<br>") + "</div>" +
        '<div class="fs-soap-meta">' + meta.map(function (item) { return "<span>" + U.escapeHtml(item) + "</span>"; }).join("") + "</div>" +
        "</td></tr>";
    }).join("");
    return '<div class="fs-sheet-block fs-soap-block"><div class="fs-soap-title">Catatan Perkembangan Terintegrasi</div>' +
      '<table class="fs-sheet-table fs-soap-table"><thead><tr><th>SOAP / SCAP</th></tr></thead><tbody>' +
      (rows || '<tr><td class="fs-soap-cell fs-soap-empty">Belum ada catatan SOAP.</td></tr>') +
      "</tbody></table></div>";
  }
  function hasSoap(entries) {
    return entries.some(function (entry) {
      const soap = entry.soap || {};
      return ["subjective", "objective", "assessment", "plan", "instruction", "doctor", "verifier"].some(function (key) {
        return String(soap[key] || "").trim();
      });
    });
  }
  function printDates(episode, date, scope) {
    if (scope !== "three") return [date];
    const list = Store.flowsheetDates(episode).filter(function (item) { return item <= date; });
    const recent = list.slice(-3);
    if (!recent.length || recent[recent.length - 1] !== date) recent.push(date);
    return recent.filter(function (item, index, all) { return all.indexOf(item) === index; }).sort();
  }

  function printHeader(episode, date) {
    const payer = Store.getPayerForOrder(episode, 1);
    const admission = episode.admission || {};
    return '<header class="fs-print-head">' +
      '<div class="fs-print-title"><strong>FLOWSHEET</strong></div>' +
      '<div class="fs-print-meta">' +
      '<div class="wide"><span>Pasien</span><strong>' + U.escapeHtml(episode.patient.name) + "</strong></div>" +
      "<div><span>No. RM</span><strong>" + U.escapeHtml(episode.patient.rm) + "</strong></div>" +
      "<div><span>No. Registrasi</span><strong>" + U.escapeHtml(episode.regNo) + "</strong></div>" +
      "<div><span>Tanggal</span><strong>" + U.escapeHtml(U.formatDateLong(date)) + "</strong></div>" +
      "<div><span>Ruang / Kelas</span><strong>" + U.escapeHtml((admission.room || "-") + " / " + (admission.class || "-")) + "</strong></div>" +
      "<div><span>DPJP</span><strong>" + U.escapeHtml(admission.doctor || "-") + "</strong></div>" +
      "<div><span>Penjamin</span><strong>" + U.escapeHtml(payer ? payer.name : "-") + "</strong></div>" +
      "</div></header>";
  }
  function signatureMark(seed) {
    const paths = [
      "M8 31c13-17 24-19 21-7-2 9 7 12 16 2 8-9 17-13 15-2-2 9 7 11 18 1 10-9 20-12 24-4 3 7 11 8 22 2 9-5 19-7 28-4",
      "M7 30c8-14 20-20 18-8-1 8 7 11 16 3 9-8 18-13 16-2-1 8 7 11 17 3 9-7 18-11 23-5 5 6 13 6 25 1 9-4 19-4 29 0",
      "M6 34c15-21 27-24 23-9-3 11 6 13 15 3 10-11 19-15 17-3-2 10 6 12 18 2 11-9 21-13 25-5 4 7 14 8 26 2"
    ];
    const index = Math.abs(String(seed || "").split("").reduce(function (sum, char) { return sum + char.charCodeAt(0); }, 0)) % paths.length;
    return '<svg class="fs-sign-mark" viewBox="0 0 180 44" aria-hidden="true"><path d="' + paths[index] +
      '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function printSignature(episode) {
    const doctor = episode.admission ? episode.admission.doctor : "";
    const nurse = (episode.admission && episode.admission.nurse) || "Ns. Rina Kartika";
    return '<div class="fs-print-sign">' +
      "<div><span>Dokter DPJP</span>" + signatureMark(doctor) + "<strong>" + (doctor ? U.escapeHtml(doctor) : "&nbsp;") + "</strong><em>(................................)</em></div>" +
      "<div><span>Perawat Penanggung Jawab</span>" + signatureMark(nurse) + "<strong>" + U.escapeHtml(nurse) + "</strong><em>(................................)</em></div>" +
      "</div>" +
      '<div class="fs-print-foot">Dicetak ' + U.escapeHtml(U.formatDateTime(U.nowISO())) + " &middot; Mini SIMRS</div>";
  }
  function printPage(episode, date) {
    const entries = Store.flowsheetEntries(episode, date);
    const main = '<section class="fs-print-page">' +
      printHeader(episode, date) +
      '<div class="fs-print-body">' +
      graphPaper(entries) +
      monitorSheet(entries) +
      fluidSheet(entries) +
      labSheet(entries, episode, date) +
      balanceSheet(entries) +
      medicationSheet(entries, episode, date, true) +
      "</div>" +
      printSignature(episode) +
      "</section>";
    if (!hasSoap(entries)) return main;
    return main +
      '<section class="fs-print-page fs-print-soap-page">' +
      printHeader(episode, date) +
      '<div class="fs-print-body">' + soapSheet(entries) + "</div>" +
      printSignature(episode) +
      "</section>";
  }

  function printToolbar(episode, date, scope) {
    return '<div class="fs-print-toolbar">' +
      '<div class="fs-print-controls">' +
      '<label class="fs-print-date">' + U.icon("calendar", 14) + "<span>Tanggal</span>" +
      '<input type="date" value="' + attr(date) + '" data-action="flowsheet-print-date">' +
      "</label>" +
      '<div class="fs-print-scope" role="group" aria-label="Cakupan cetak">' +
      '<button type="button" class="fs-print-scope-btn' + (scope === "three" ? "" : " active") + '" data-action="flowsheet-print-scope" data-scope="day">Hari terpilih</button>' +
      '<button type="button" class="fs-print-scope-btn' + (scope === "three" ? " active" : "") + '" data-action="flowsheet-print-scope" data-scope="three">3 hari terakhir</button>' +
      "</div>" +
      '<span class="fs-print-hint">' + U.icon("print", 14) + " A4 landscape · gunakan “Save as PDF” untuk menyimpan</span>" +
      "</div></div>";
  }

  function printModalBody(episode, date) {
    const scope = App.ui.flowsheetPrintScope === "three" ? "three" : "day";
    const dates = printDates(episode, date, scope);
    return printToolbar(episode, date, scope) +
      '<div class="fs-print-preview">' +
      dates.map(function (item) { return printPage(episode, item); }).join("") +
      "</div>";
  }

  function refreshPrintModal() {
    const episode = Store.getSelectedEpisode();
    if (!episode || !App.ui.modal) return;
    App.ui.modal.body = printModalBody(episode, App.ui.flowsheetDate || U.todayISO());
    C.renderModal();
    document.body.classList.add("fs-print-mode");
  }

  App.modals.flowsheetPrint = function () {
    const episode = Store.getSelectedEpisode();
    if (!episode) return;
    const date = App.ui.flowsheetDate || U.todayISO();
    C.openModal({
      title: "Preview Cetak Flowsheet",
      subtitle: "Periksa tampilan sebelum mencetak. Format A4 landscape.",
      size: "xl",
      body: printModalBody(episode, date),
      footer: '<button type="button" class="btn" data-action="close-modal">Tutup</button>' +
        '<button type="button" class="btn btn-primary" data-action="flowsheet-print">' + U.icon("print", 15) + "Cetak / Simpan PDF</button>"
    });
    document.body.classList.add("fs-print-mode");
  };

  Pages.flowsheet = function () {
    const episode = Store.getSelectedEpisode();
    if (!episode) {
      return C.pageHeader("Flowsheet", "Belum ada episode terpilih.", "", "Observasi") +
        '<div class="card">' + C.emptyState("activity", "Tidak ada episode", "Buat atau pilih episode rawat inap untuk mulai mencatat flowsheet.", '<button class="btn btn-primary" data-action="navigate" data-route="registration">Buat episode</button>') + "</div>";
    }

    let date = App.ui.flowsheetDate;
    if (!date) date = U.todayISO();
    App.ui.flowsheetDate = date;

    const entries = Store.flowsheetEntries(episode, date);

    const sheet = '<div class="card fs-sheet-card">' +
      '<div class="fs-sheet-top">' + graphPaper(entries) + "</div>" +
      monitorSheet(entries) +
      fluidSheet(entries) +
      labSheet(entries, episode, date) +
      balanceSheet(entries) +
      medicationSheet(entries, episode, date) +
      soapSheet(entries) +
      "</div>";

    return patientStrip(episode, date) + sheet;
  };
  function intakeRow(row) {
    row = row || {};
    return '<div class="intake-row" data-intake-row>' +
      '<select class="select" name="intakeName" aria-label="Nama cairan">' + optionList(FLUID_OPTIONS, row.name || "") + "</select>" +
      '<input class="input" name="intakeVolume" type="number" min="0" step="10" value="' + attr(row.volume) + '" placeholder="Jumlah (ml)">' +
      '<input class="input" name="intakeHours" type="number" min="0" step="1" value="' + attr(row.hours) + '" placeholder="Jam">' +
      '<button type="button" class="icon-btn danger" data-action="flowsheet-remove-intake" aria-label="Hapus cairan">' + U.icon("x", 15) + "</button>" +
      "</div>";
  }

  function pairGroup(label, first, second, separator) {
    return '<div class="form-group"><label class="field-label">' + U.escapeHtml(label) + "</label>" +
      '<div class="fs-pair">' +
      '<input class="input" id="' + first.id + '" name="' + first.name + '" type="' + (first.type || "text") + '"' +
      (first.step ? ' step="' + first.step + '"' : "") + ' value="' + attr(first.value) + '" placeholder="' + U.escapeAttr(first.placeholder || "") + '">' +
      '<span class="fs-pair-sep">' + separator + "</span>" +
      '<input class="input" id="' + second.id + '" name="' + second.name + '" type="' + (second.type || "text") + '"' +
      (second.step ? ' step="' + second.step + '"' : "") + ' value="' + attr(second.value) + '" placeholder="' + U.escapeAttr(second.placeholder || "") + '">' +
      "</div></div>";
  }

  function repeatRow(prefix, row) {
    row = row || {};
    return '<div class="fs-repeat-row" data-repeat-row>' +
      '<input class="input" type="time" name="' + prefix + 'Time" value="' + attr(row.time) + '">' +
      '<input class="input" type="number" min="0" step="10" name="' + prefix + 'Volume" value="' + attr(row.volume) + '" placeholder="Volume (ml)">' +
      '<input class="input" name="' + prefix + 'Note" value="' + attr(row.note) + '" placeholder="Keterangan">' +
      '<button type="button" class="icon-btn danger" data-action="flowsheet-remove-repeat" aria-label="Hapus">' + U.icon("x", 15) + "</button>" +
      "</div>";
  }

  function photoPreviewHtml(data) {
    if (!data) return '<span class="fs-photo-empty">Belum ada foto EKG.</span>';
    return '<a href="' + attr(data) + '" target="_blank" rel="noopener"><img src="' + attr(data) + '" alt="Foto EKG"></a>' +
      '<button type="button" class="icon-btn danger" data-action="flowsheet-remove-ekg-photo" aria-label="Hapus foto EKG">' + U.icon("x", 14) + "</button>";
  }

  function dateTimeSection(date, time, disabled) {
    const off = disabled ? " disabled" : "";
    return '<div class="form-section fs-datetime-section"><div class="form-section-title">' + U.icon("calendar", 15) + "Tanggal & Waktu Input</div>" +
      '<div class="form-grid">' +
      '<div class="form-group"><label class="field-label">Tanggal <span class="req">*</span></label>' +
      '<input class="input" data-fs-date name="date" type="date" value="' + attr(date) + '" required' + off + "></div>" +
      '<div class="form-group"><label class="field-label">Jam <span class="req">*</span></label>' +
      '<input class="input" data-fs-time name="time" type="time" value="' + attr(time) + '" required' + off + "></div>" +
      "</div></div>";
  }

  function formHtml(episode, entry) {
    const v = (entry && entry.vitals) || {};
    const o = (entry && entry.output) || {};
    const ngt = (entry && entry.ngt) || {};
    const vent = (entry && entry.ventilation) || {};
    const motor = (entry && entry.motor) || {};
    const soap = (entry && entry.soap) || {};
    const hdRows = (entry && entry.hemodialisa) || [];
    const pdRows = (entry && entry.pendarahan) || [];
    const rows = (entry && entry.intake && entry.intake.length) ? entry.intake : [{}, {}];
    const date = entry ? entry.date : (App.ui.flowsheetDate || U.todayISO());
    const time = entry ? entry.time : currentHourTime();

    return '<form id="flowsheet-form" data-form="save-flowsheet-entry">' +
      '<input type="hidden" name="entryId" value="' + attr(entry ? entry.id : "") + '">' +
      '<input type="hidden" name="episodeId" value="' + attr(episode.id) + '">' +

      '<div class="fs-form-tabs" role="tablist">' +
      ["Vital & Cairan", "Monitoring", "Abdomen", "HD & Darah", "SOAP"].map(function (label, offset) {
        const group = offset + 1;
        return '<button type="button" class="fs-form-tab' + (group === 1 ? " active" : "") + '" role="tab" data-action="flowsheet-tab" data-tab="' + group + '" title="Kelompok ' + group + '">' +
          '<span class="fs-tab-no">' + group + '</span><span class="fs-tab-label">' + U.escapeHtml(label) + "</span></button>";
      }).join("") +
      "</div>" +

      '<div class="fs-form-panel active" data-panel="1">' +

      dateTimeSection(date, time, false) +

      '<div class="form-section"><div class="form-section-title">' + U.icon("heart", 15) + "Tanda Vital</div>" +
      '<div class="form-grid four">' +
      '<div class="form-group"><label class="field-label" for="fs-sbp">Sistol (mmHg)</label><input class="input" id="fs-sbp" name="sbp" type="number" min="0" max="300" value="' + attr(v.sbp) + '" placeholder="Sistol"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-dbp">Diastol (mmHg)</label><input class="input" id="fs-dbp" name="dbp" type="number" min="0" max="200" value="' + attr(v.dbp) + '" placeholder="Diastol"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-map">MAP (mmHg)</label><input class="input" id="fs-map" name="map" type="number" min="0" max="200" value="' + attr(v.map) + '" placeholder="Otomatis"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-pulse">Nadi (x/menit)</label><input class="input" id="fs-pulse" name="pulse" type="number" min="0" max="300" value="' + attr(v.pulse) + '" placeholder="Nadi"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-temp">Suhu (°C)</label><input class="input" id="fs-temp" name="temp" type="number" min="30" max="45" step="0.1" value="' + attr(v.temp) + '" placeholder="Suhu"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-rr">Respiratory Rate</label><input class="input" id="fs-rr" name="rr" type="number" min="0" max="80" value="' + attr(v.rr) + '" placeholder="RR"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-spo2">Saturasi O2 (%)</label><input class="input" id="fs-spo2" name="spo2" type="number" min="0" max="100" value="' + attr(v.spo2) + '" placeholder="SpO2"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-capillary">Capillary Refill (detik)</label><input class="input" id="fs-capillary" name="capillary" type="number" min="0" max="20" step="0.5" value="' + attr(v.capillary) + '" placeholder="Detik"></div>' +
      "</div></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("info", 15) + "Informasi Lain</div>" +
      '<div class="form-grid four">' +
      '<div class="form-group"><label class="field-label" for="fs-gcs-e">GCS — Eye</label><select class="select" id="fs-gcs-e" name="gcsE">' + optionList(GCS_E, v.gcsE || "") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="fs-gcs-m">GCS — Motorik</label><select class="select" id="fs-gcs-m" name="gcsM">' + optionList(GCS_M, v.gcsM || "") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="fs-gcs-v">GCS — Verbal</label><select class="select" id="fs-gcs-v" name="gcsV">' + optionList(GCS_V, v.gcsV || "") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="fs-consciousness">Kesadaran</label><select class="select" id="fs-consciousness" name="consciousness">' + optionList(CONSCIOUSNESS_OPTIONS, v.consciousness || "") + "</select></div>" +
      '<div class="form-group span-2"><label class="field-label" for="fs-iabp">IABP</label><input class="input" id="fs-iabp" name="iabp" value="' + attr(v.iabp) + '" placeholder="IABP"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-reflex-left">Reflex & Pupil — Kiri</label><input class="input" id="fs-reflex-left" name="reflexLeft" value="' + attr(v.reflexLeft) + '" placeholder="Kiri"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-reflex-right">Reflex & Pupil — Kanan</label><input class="input" id="fs-reflex-right" name="reflexRight" value="' + attr(v.reflexRight) + '" placeholder="Kanan"></div>' +
      "</div></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("plus", 15) + "Cairan Masuk (Intake)</div>" +
      '<div class="intake-head"><span></span><span>Nama cairan</span><span>Jumlah (ml)</span><span>Jam</span><span></span></div>' +
      '<div class="intake-list" id="flowsheet-intake-list">' + rows.map(intakeRow).join("") + "</div>" +
      '<button type="button" class="btn btn-sm btn-soft mt-2" data-action="flowsheet-add-intake">' + U.icon("plus", 14) + "Tambah Cairan</button></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("route", 15) + "NGT / Oral / Yeyunostomy</div>" +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="fs-ngt-name">Tipe cairan</label><select class="select" id="fs-ngt-name" name="ngtName">' + optionList(FLUID_OPTIONS, ngt.name || "") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="fs-ngt-volume">Jumlah cairan (ml)</label><input class="input" id="fs-ngt-volume" name="ngtVolume" type="number" min="0" step="10" value="' + attr(ngt.volume) + '" placeholder="Jumlah"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-ngt-hours">Jumlah jam</label><input class="input" id="fs-ngt-hours" name="ngtHours" type="number" min="0" step="1" value="' + attr(ngt.hours) + '" placeholder="Jam"></div>' +
      "</div></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("activity", 15) + "Cairan Output / Keluar</div>" +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="fs-urine">Urine (ml)</label><input class="input" id="fs-urine" name="urine" type="number" min="0" step="10" value="' + attr(o.urine) + '" placeholder="Urine"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-drain">Drain / WSD (ml)</label><input class="input" id="fs-drain" name="drainWsd" type="number" min="0" step="10" value="' + attr(o.drainWsd) + '" placeholder="Drain / WSD"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-ngt-vomit">NGT / Muntah (ml)</label><input class="input" id="fs-ngt-vomit" name="ngtVomit" type="number" min="0" step="10" value="' + attr(o.ngtVomit) + '" placeholder="NGT / Muntah"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-drain2">Drain 2 (ml)</label><input class="input" id="fs-drain2" name="drain2" type="number" min="0" step="10" value="' + attr(o.drain2) + '" placeholder="Drain 2"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-bab">BAB (ml)</label><input class="input" id="fs-bab" name="bab" type="number" min="0" step="10" value="' + attr(o.bab) + '" placeholder="BAB"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-iwl">IWL (ml)</label><input class="input" id="fs-iwl" name="iwl" type="number" min="0" step="10" value="' + attr(o.iwl) + '" placeholder="IWL"></div>' +
      "</div></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("clipboard", 15) + "Catatan Pengobatan</div>" +
      '<div class="form-grid"><div class="form-group span-2"><label class="field-label" for="fs-notes">Catatan observasi / implementasi</label><textarea class="textarea" id="fs-notes" name="notes" placeholder="Contoh: observasi pasca tindakan, keluhan, tindakan keperawatan.">' + U.escapeHtml(entry ? (entry.notes || "") : "") + "</textarea></div></div></div>" +
      "</div>" +

      '<div class="fs-form-panel" data-panel="2">' +

      dateTimeSection(date, time, true) +

      '<div class="form-section"><div class="form-section-title">' + U.icon("activity", 15) + "EKG Monitoring / Gambaran EKG</div>" +
      '<div class="form-grid">' +
      '<div class="form-group span-2"><label class="field-label" for="fs-ekg">Gambaran EKG</label>' +
      '<input class="input" id="fs-ekg" name="ekg" list="fs-ekg-options" value="' + attr(v.ekg) + '" placeholder="Contoh: Sinus rhythm">' +
      '<datalist id="fs-ekg-options">' + EKG_OPTIONS.filter(Boolean).map(function (item) { return '<option value="' + U.escapeAttr(item) + '"></option>'; }).join("") + "</datalist></div>" +
      '<input type="hidden" name="ekgPhoto" id="fs-ekg-photo-data" value="' + attr(v.ekgPhoto) + '">' +
      "</div></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("activity", 15) + "Parameter Khusus</div>" +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="fs-cvp">CVP (cmH2O)</label><input class="input" id="fs-cvp" name="cvp" type="number" min="0" step="0.1" value="' + attr(v.cvp) + '" placeholder="CVP"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-pain">Skala Nyeri</label><input class="input" id="fs-pain" name="painScale" type="number" min="0" max="10" step="1" value="' + attr(v.painScale) + '" placeholder="Skala Nyeri"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-incubator">Suhu Incubator (°C)</label><input class="input" id="fs-incubator" name="incubatorTemp" type="number" min="25" max="40" step="0.1" value="' + attr(v.incubatorTemp) + '" placeholder="Suhu Incubator"></div>' +
      "</div></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("activity", 15) + "Motorik</div>" +
      '<div class="form-grid four">' +
      '<div class="form-group"><label class="field-label" for="fs-motor-ur">Motorik Atas — Kanan</label><input class="input" id="fs-motor-ur" name="motorUpperRight" value="' + attr(motor.upperRight) + '" placeholder="Right"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-motor-ul">Motorik Atas — Kiri</label><input class="input" id="fs-motor-ul" name="motorUpperLeft" value="' + attr(motor.upperLeft) + '" placeholder="Left"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-motor-lr">Motorik Bawah — Kanan</label><input class="input" id="fs-motor-lr" name="motorLowerRight" value="' + attr(motor.lowerRight) + '" placeholder="Right"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-motor-ll">Motorik Bawah — Kiri</label><input class="input" id="fs-motor-ll" name="motorLowerLeft" value="' + attr(motor.lowerLeft) + '" placeholder="Left"></div>' +
      "</div></div>" +

      '<div class="form-section"><div class="form-section-title">' + U.icon("activity", 15) + "Respiratory</div>" +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="fs-vent-type">Tipe Ventilasi</label><select class="select" id="fs-vent-type" name="ventType">' + optionList(VENT_OPTIONS, vent.type || "") + "</select></div>" +
      '<div class="form-group"><label class="field-label" for="fs-peep">PEEP</label><input class="input" id="fs-peep" name="peep" type="number" min="0" step="0.5" value="' + attr(vent.peep) + '" placeholder="PEEP"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-resp-rate">Resp Rate</label><input class="input" id="fs-resp-rate" name="ventRate" type="number" min="0" value="' + attr(vent.rate) + '" placeholder="Resp Rate"></div>' +
      pairGroup("Tidal Volume / Minute Volume",
        { id: "fs-tidal", name: "tidalVolume", type: "number", value: vent.tidalVolume, placeholder: "Tidal Volume" },
        { id: "fs-minute", name: "minuteVolume", type: "number", value: vent.minuteVolume, placeholder: "Minute Volume" }, "/") +
      '<div class="form-group"><label class="field-label" for="fs-exp-tidal">Expirasi Tidal Volume</label><input class="input" id="fs-exp-tidal" name="expiratoryTidalVolume" type="number" value="' + attr(vent.expiratoryTidalVolume) + '" placeholder="Expirasi Tidal Volume"></div>' +
      pairGroup("Inspirasi Time / PP",
        { id: "fs-insp-time", name: "inspiratoryTime", type: "number", step: "0.1", value: vent.inspiratoryTime, placeholder: "Time" },
        { id: "fs-pp", name: "pp", type: "number", value: vent.pp, placeholder: "PP" }, ":") +
      '<div class="form-group"><label class="field-label" for="fs-pressure">Pressure / Flow / P.Inspirasi</label><input class="input" id="fs-pressure" name="pressureFlow" value="' + attr(vent.pressureFlow) + '" placeholder="Pressure / Flow / P.Inspirasi"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-fio2">FiO2 / LPM</label><input class="input" id="fs-fio2" name="fio2" value="' + attr(vent.fio2) + '" placeholder="FiO2 / LPM"></div>' +
      pairGroup("Ukuran ETT / Batas",
        { id: "fs-ett", name: "ettSize", value: vent.ettSize, placeholder: "Ukuran" },
        { id: "fs-ett-limit", name: "ettLimit", value: vent.ettLimit, placeholder: "Batas" }, "/") +
      '<div class="form-group"><label class="field-label" for="fs-intubasi">Intubasi</label><input class="input" id="fs-intubasi" name="intubationAt" type="datetime-local" value="' + attr(vent.intubationAt) + '"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-extubasi">Extubasi</label><input class="input" id="fs-extubasi" name="extubationAt" type="datetime-local" value="' + attr(vent.extubationAt) + '"></div>' +
      "</div></div>" +
      "</div>" +

      '<div class="fs-form-panel" data-panel="3">' +
      dateTimeSection(date, time, true) +
      '<div class="form-section"><div class="form-section-title">' + U.icon("activity", 15) + "Abdomen & Sedasi</div>" +
      '<div class="form-grid three">' +
      '<div class="form-group"><label class="field-label" for="fs-abdomen">Lingkar Perut (cm)</label><input class="input" id="fs-abdomen" name="abdominalCircumference" type="number" min="0" step="0.5" value="' + attr(v.abdominalCircumference) + '" placeholder="Lingkar Perut"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-sedation">Skala Sedasi (Ramsay)</label><input class="input" id="fs-sedation" name="sedationScale" value="' + attr(v.sedationScale) + '" placeholder="Skala Sedasi"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-bab-note">Keterangan BAB</label><input class="input" id="fs-bab-note" name="babNote" value="' + attr(o.babNote) + '" placeholder="Keterangan BAB"></div>' +
      "</div></div>" +
      "</div>" +

      '<div class="fs-form-panel" data-panel="4">' +
      dateTimeSection(date, time, true) +
      '<div class="form-section"><div class="fs-repeat-head"><div class="form-section-title">' + U.icon("route", 15) + "Hemodialisa</div>" +
      '<button type="button" class="btn btn-primary" data-action="flowsheet-add-hemodialisa">' + U.icon("plus", 15) + "Tambah Hemodialisa</button></div>" +
      '<div class="fs-repeat-cols"><span>Waktu</span><span>Volume (ml)</span><span>Keterangan</span><span></span></div>' +
      '<div class="fs-repeat-list" id="flowsheet-hd-list">' + hdRows.map(function (row) { return repeatRow("hd", row); }).join("") + "</div></div>" +

      '<div class="form-section"><div class="fs-repeat-head"><div class="form-section-title">' + U.icon("route", 15) + "Pendarahan</div>" +
      '<button type="button" class="btn btn-primary" data-action="flowsheet-add-pendarahan">' + U.icon("plus", 15) + "Tambah Pendarahan</button></div>" +
      '<div class="fs-repeat-cols"><span>Waktu</span><span>Volume (ml)</span><span>Keterangan</span><span></span></div>' +
      '<div class="fs-repeat-list" id="flowsheet-pd-list">' + pdRows.map(function (row) { return repeatRow("pd", row); }).join("") + "</div></div>" +
      "</div>" +

      '<div class="fs-form-panel" data-panel="5">' +
      dateTimeSection(date, time, true) +
      '<div class="form-section"><div class="form-section-title">' + U.icon("clipboard", 15) + "Catatan Perkembangan Terintegrasi (SOAP / SCAP)</div>" +
      '<div class="form-grid">' +
      '<div class="form-group"><label class="field-label" for="fs-soap-s">S / SC — Subjective</label><textarea class="textarea" id="fs-soap-s" name="soapSubjective" placeholder="Keluhan, riwayat, hasil anamnesis">' + U.escapeHtml(soap.subjective || "") + "</textarea></div>" +
      '<div class="form-group"><label class="field-label" for="fs-soap-o">O — Objective</label><textarea class="textarea" id="fs-soap-o" name="soapObjective" placeholder="Pemeriksaan fisik, tanda vital, laboratorium">' + U.escapeHtml(soap.objective || "") + "</textarea></div>" +
      '<div class="form-group"><label class="field-label" for="fs-soap-a">A — Assessment</label><textarea class="textarea" id="fs-soap-a" name="soapAssessment" placeholder="Diagnosis kerja, masalah keperawatan">' + U.escapeHtml(soap.assessment || "") + "</textarea></div>" +
      '<div class="form-group"><label class="field-label" for="fs-soap-p">P — Plan</label><textarea class="textarea" id="fs-soap-p" name="soapPlan" placeholder="Rencana terapi dan tindakan">' + U.escapeHtml(soap.plan || "") + "</textarea></div>" +
      "</div></div>" +
      '<div class="form-section"><div class="form-section-title">' + U.icon("check", 15) + "Instruksi & Verifikasi</div>" +
      '<div class="form-grid">' +
      '<div class="form-group span-2"><label class="field-label" for="fs-soap-instruction">Instruksi</label><textarea class="textarea" id="fs-soap-instruction" name="soapInstruction" placeholder="Instruksi dokter / tindakan lanjutan">' + U.escapeHtml(soap.instruction || "") + "</textarea></div>" +
      '<div class="form-group"><label class="field-label" for="fs-soap-doctor">Nama & Paraf Dokter</label><input class="input" id="fs-soap-doctor" name="soapDoctor" value="' + attr(soap.doctor) + '" placeholder="Nama dokter"></div>' +
      '<div class="form-group"><label class="field-label" for="fs-soap-verifier">Verifikator</label><input class="input" id="fs-soap-verifier" name="soapVerifier" value="' + attr(soap.verifier) + '" placeholder="Nama verifikator"></div>' +
      "</div></div>" +
      "</div>" +
      "</form>";
  }

  App.modals = App.modals || {};
  App.modals.flowsheetEntry = function (entryId) {
    const episode = Store.getSelectedEpisode();
    if (!episode) return;
    const entry = entryId
      ? (Store.getFlowsheet(episode).entries.find(function (item) { return item.id === entryId; }) || null)
      : null;
    C.openModal({
      title: entry ? "Edit Data Flowsheet" : "Form Input Flowsheet",
      subtitle: "Form observasi dan implementasi harian ICU / ICCU / PICU / NICU HCU / PERINA",
      size: "lg",
      body: formHtml(episode, entry),
      footer: '<button type="button" class="btn" data-action="close-modal">Cancel</button>' +
        '<button type="submit" form="flowsheet-form" class="btn btn-primary">' + U.icon("check", 15) + (entry ? "Simpan perubahan" : "Confirm") + "</button>"
    });
  };

  function saveForm(data) {
    const episode = Store.getSelectedEpisode();
    if (!episode) return;
    const entryId = String(data.get("entryId") || "").trim();
    const date = String(data.get("date") || "").trim() || U.todayISO();
    const time = String(data.get("time") || "").trim() || "00:00";

    let sbp = numOrNull(data.get("sbp"));
    let dbp = numOrNull(data.get("dbp"));
    let map = numOrNull(data.get("map"));
    if (map === null && sbp !== null && dbp !== null) {
      map = Math.round((sbp + 2 * dbp) / 3);
    }

    const vitals = {
      sbp: sbp,
      dbp: dbp,
      map: map,
      pulse: numOrNull(data.get("pulse")),
      temp: numOrNull(data.get("temp")),
      rr: numOrNull(data.get("rr")),
      spo2: numOrNull(data.get("spo2")),
      cvp: numOrNull(data.get("cvp")),
      painScale: numOrNull(data.get("painScale")),
      incubatorTemp: numOrNull(data.get("incubatorTemp")),
      abdominalCircumference: numOrNull(data.get("abdominalCircumference")),
      sedationScale: String(data.get("sedationScale") || "").trim(),
      gcsE: numOrNull(data.get("gcsE")),
      gcsM: numOrNull(data.get("gcsM")),
      gcsV: numOrNull(data.get("gcsV")),
      capillary: numOrNull(data.get("capillary")),
      consciousness: String(data.get("consciousness") || "").trim(),
      ekg: String(data.get("ekg") || "").trim(),
      ekgPhoto: String(data.get("ekgPhoto") || ""),
      iabp: String(data.get("iabp") || "").trim(),
      reflexLeft: String(data.get("reflexLeft") || "").trim(),
      reflexRight: String(data.get("reflexRight") || "").trim()
    };

    const motor = {
      upperRight: String(data.get("motorUpperRight") || "").trim(),
      upperLeft: String(data.get("motorUpperLeft") || "").trim(),
      lowerRight: String(data.get("motorLowerRight") || "").trim(),
      lowerLeft: String(data.get("motorLowerLeft") || "").trim()
    };

    const ventilation = {
      type: String(data.get("ventType") || "").trim(),
      peep: numOrNull(data.get("peep")),
      rate: numOrNull(data.get("ventRate")),
      tidalVolume: numOrNull(data.get("tidalVolume")),
      minuteVolume: numOrNull(data.get("minuteVolume")),
      expiratoryTidalVolume: numOrNull(data.get("expiratoryTidalVolume")),
      inspiratoryTime: numOrNull(data.get("inspiratoryTime")),
      pp: numOrNull(data.get("pp")),
      pressureFlow: String(data.get("pressureFlow") || "").trim(),
      fio2: String(data.get("fio2") || "").trim(),
      ettSize: String(data.get("ettSize") || "").trim(),
      ettLimit: String(data.get("ettLimit") || "").trim(),
      intubationAt: String(data.get("intubationAt") || "").trim(),
      extubationAt: String(data.get("extubationAt") || "").trim()
    };

    function repeatList(prefix) {
      const times = data.getAll(prefix + "Time");
      const volumes = data.getAll(prefix + "Volume");
      const notes = data.getAll(prefix + "Note");
      const list = [];
      times.forEach(function (value, index) {
        const time = String(value || "").trim();
        const volume = numOrZero(volumes[index]);
        const note = String(notes[index] || "").trim();
        if (!time && !volume && !note) return;
        list.push({ time: time, volume: volume, note: note });
      });
      return list;
    }

    const names = data.getAll("intakeName");
    const volumes = data.getAll("intakeVolume");
    const hours = data.getAll("intakeHours");
    const intake = [];
    names.forEach(function (name, index) {
      const fluid = String(name || "").trim();
      const volume = numOrZero(volumes[index]);
      const hour = numOrZero(hours[index]);
      if (!fluid && !volume && !hour) return;
      intake.push({ name: fluid || "Cairan", volume: volume, hours: hour });
    });

    const ngt = {
      name: String(data.get("ngtName") || "").trim(),
      volume: numOrZero(data.get("ngtVolume")),
      hours: numOrZero(data.get("ngtHours"))
    };

    const output = {
      urine: numOrZero(data.get("urine")),
      drainWsd: numOrZero(data.get("drainWsd")),
      ngtVomit: numOrZero(data.get("ngtVomit")),
      drain2: numOrZero(data.get("drain2")),
      bab: numOrZero(data.get("bab")),
      babNote: String(data.get("babNote") || "").trim(),
      iwl: numOrZero(data.get("iwl"))
    };

    const payload = {
      date: date,
      time: time,
      recordedAt: date + "T" + time + ":00",
      recordedBy: Store.currentUser() ? Store.currentUser().id : "system",
      vitals: vitals,
      motor: motor,
      ventilation: ventilation,
      intake: intake,
      ngt: ngt,
      output: output,
      hemodialisa: repeatList("hd"),
      pendarahan: repeatList("pd"),
      notes: String(data.get("notes") || "").trim(),
      soap: {
        subjective: String(data.get("soapSubjective") || "").trim(),
        objective: String(data.get("soapObjective") || "").trim(),
        assessment: String(data.get("soapAssessment") || "").trim(),
        plan: String(data.get("soapPlan") || "").trim(),
        instruction: String(data.get("soapInstruction") || "").trim(),
        doctor: String(data.get("soapDoctor") || "").trim(),
        verifier: String(data.get("soapVerifier") || "").trim()
      }
    };

    if (entryId) {
      Store.updateFlowsheetEntry(episode, entryId, payload);
      Store.addAuditAndSave({
        module: "Flowsheet",
        action: "UPDATE_FLOWSHEET",
        description: "Memperbarui observasi flowsheet " + entryId + " pada " + U.formatDate(date) + " " + time + ".",
        episodeId: episode.id,
        before: null,
        after: { entryId: entryId, date: date, time: time }
      });
    } else {
      const record = Store.addFlowsheetEntry(episode, payload);
      Store.addAuditAndSave({
        module: "Flowsheet",
        action: "ADD_FLOWSHEET",
        description: "Menambahkan observasi flowsheet pada " + U.formatDate(date) + " " + time + ".",
        episodeId: episode.id,
        before: null,
        after: { entryId: record.id, date: date, time: time }
      });
    }

    App.ui.flowsheetDate = date;
    C.closeModal();
    if (window.App.render) window.App.render();
    C.toast("Data flowsheet " + U.formatDate(date) + " " + time + " tersimpan. Tabel dan grafik diperbarui otomatis.", "success", "Flowsheet tersimpan");
  }

  function removeEntry(id) {
    const episode = Store.getSelectedEpisode();
    if (!episode) return;
    const entry = Store.getFlowsheet(episode).entries.find(function (item) { return item.id === id; });
    if (!entry) return;
    Store.deleteFlowsheetEntry(episode, id);
    Store.addAuditAndSave({
      module: "Flowsheet",
      action: "DELETE_FLOWSHEET",
      description: "Menghapus observasi flowsheet pada " + U.formatDate(entry.date) + " " + entry.time + ".",
      episodeId: episode.id,
      before: { entryId: entry.id, date: entry.date, time: entry.time },
      after: null
    });
    if (window.App.render) window.App.render();
    C.toast("Catatan flowsheet dihapus.", "success", "Terhapus");
  }

  function shiftDate(direction) {
    const current = App.ui.flowsheetDate || U.todayISO();
    const parts = current.split("-");
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(date.getTime())) return;
    date.setDate(date.getDate() + direction);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    App.ui.flowsheetDate = y + "-" + m + "-" + d;
    if (window.App.render) window.App.render();
  }

  App.flowsheet = {
    open: function (entryId) { App.modals.flowsheetEntry(entryId || null); },
    saveForm: saveForm,
    remove: removeEntry,
    shiftDate: shiftDate,
    openPrint: function () { App.modals.flowsheetPrint(); },
    setPrintScope: function (scope) {
      App.ui.flowsheetPrintScope = scope === "three" ? "three" : "day";
      refreshPrintModal();
    },
    setPrintDate: function (value) {
      if (!value) return;
      App.ui.flowsheetDate = value;
      if (window.App.render) window.App.render();
      refreshPrintModal();
    },
    addIntakeRow: function () {
      const list = document.getElementById("flowsheet-intake-list");
      if (!list) return;
      const rows = list.querySelectorAll("[data-intake-row]");
      if (!rows.length) {
        list.insertAdjacentHTML("beforeend", intakeRow({}));
        return;
      }
      const clone = rows[rows.length - 1].cloneNode(true);
      clone.querySelectorAll("input").forEach(function (input) { input.value = ""; });
      clone.querySelectorAll("select").forEach(function (select) { select.selectedIndex = 0; });
      list.appendChild(clone);
    },
    removeIntakeRow: function (button) {
      const row = button.closest("[data-intake-row]");
      if (!row) return;
      const list = row.parentElement;
      if (list && list.querySelectorAll("[data-intake-row]").length > 1) {
        row.remove();
      } else {
        row.querySelectorAll("input").forEach(function (input) { input.value = ""; });
        row.querySelectorAll("select").forEach(function (select) { select.selectedIndex = 0; });
      }
    },
    addRepeatRow: function (listId, prefix) {
      const list = document.getElementById(listId);
      if (!list) return;
      list.insertAdjacentHTML("beforeend", repeatRow(prefix, {}));
      const inputs = list.querySelectorAll("[data-repeat-row]:last-child input");
      if (inputs.length) inputs[0].focus();
    },
    removeRepeatRow: function (button) {
      const row = button.closest("[data-repeat-row]");
      if (row) row.remove();
    },
    syncDateTime: function (source) {
      const form = source && source.closest ? source.closest("form") : null;
      if (!form) return;
      const selector = source.hasAttribute("data-fs-date") ? "[data-fs-date]" : "[data-fs-time]";
      form.querySelectorAll(selector).forEach(function (input) {
        if (input !== source) input.value = source.value;
      });
    },
    readEkgPhoto: function (input) {
      const file = input && input.files && input.files[0];
      if (!file) return;
      if (file.type && file.type.indexOf("image/") !== 0) {
        C.toast("File harus berupa gambar (JPG/PNG).", "error", "Format tidak didukung");
        input.value = "";
        return;
      }
      const hidden = document.getElementById("fs-ekg-photo-data");
      const preview = document.getElementById("fs-ekg-photo-preview");
      const reader = new FileReader();
      reader.onload = function () {
        const source = String(reader.result || "");
        const img = new Image();
        img.onload = function () {
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          const max = 720;
          const ratio = Math.min(1, max / Math.max(width, height));
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
          let data = source;
          try {
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            canvas.getContext("2d").drawImage(img, 0, 0, width, height);
            data = canvas.toDataURL("image/jpeg", 0.7);
          } catch (error) {
            data = source;
          }
          if (hidden) hidden.value = data;
          if (preview) preview.innerHTML = photoPreviewHtml(data);
        };
        img.onerror = function () {
          if (hidden) hidden.value = source;
          if (preview) preview.innerHTML = photoPreviewHtml(source);
        };
        img.src = source;
      };
      reader.readAsDataURL(file);
    },
    removeEkgPhoto: function () {
      const hidden = document.getElementById("fs-ekg-photo-data");
      const preview = document.getElementById("fs-ekg-photo-preview");
      const input = document.getElementById("fs-ekg-photo");
      if (hidden) hidden.value = "";
      if (input) input.value = "";
      if (preview) preview.innerHTML = photoPreviewHtml("");
    }
  };

  App.pages.flowsheet = Pages.flowsheet;
})();
