(function () {
  "use strict";

  const PAYERS = [
    {
      id: "jr",
      name: "Jasa Raharja",
      short: "Jasa Raharja",
      kind: "other",
      tone: "amber",
      badge: "JR",
      cardLabel: "No. Jaminan",
      policyLabel: "No. Polis",
      defaultCard: "JR-2026-88231",
      defaultPolicy: "POL-JR-77120",
      defaultCategory: "Badan Penyelenggara Jaminan Kecelakaan Lalu Lintas"
    },
    {
      id: "bpjs",
      name: "BPJS Kesehatan",
      short: "BPJS",
      kind: "bpjs",
      tone: "blue",
      badge: "BPJS",
      cardLabel: "No. Peserta",
      policyLabel: "No. Kartu",
      defaultCard: "0001234567890",
      defaultPolicy: "0001234567890",
      defaultCategory: "Badan Penyelenggara Jaminan Sosial"
    },
    {
      id: "private",
      name: "PT Asuransi Sehat Bersama",
      short: "Asuransi Swasta",
      kind: "other",
      tone: "violet",
      badge: "ASR",
      cardLabel: "No. Peserta",
      policyLabel: "No. Polis",
      defaultCard: "ASB-2026-00421",
      defaultPolicy: "POL-ASB-99821",
      defaultCategory: "Asuransi Kesehatan Swasta"
    },
    {
      id: "mandiri",
      name: "Mandiri Inhealth",
      short: "Mandiri Inhealth",
      kind: "other",
      tone: "teal",
      badge: "MIH",
      cardLabel: "No. Peserta",
      policyLabel: "No. Polis",
      defaultCard: "MIH-7712-0098",
      defaultPolicy: "POL-MIH-2210",
      defaultCategory: "Asuransi Kesehatan Swasta"
    },
    {
      id: "corp",
      name: "PT Nusantara Sejahtera",
      short: "Perusahaan",
      kind: "other",
      tone: "slate",
      badge: "CORP",
      cardLabel: "No. Karyawan",
      policyLabel: "No. Polis",
      defaultCard: "NS-2026-1187",
      defaultPolicy: "POL-NS-2026",
      defaultCategory: "Penjamin Perusahaan"
    }
  ];

  const USERS = [
    {
      id: "admin",
      name: "Siti Rahma",
      role: "admin",
      title: "Supervisor / Admin",
      initials: "SR"
    },
    {
      id: "pendaftaran",
      name: "Rina Kartika",
      role: "pendaftaran",
      title: "Petugas Pendaftaran",
      initials: "RK"
    },
    {
      id: "dokter",
      name: "dr. Andi Pratama, Sp.PD",
      role: "dokter",
      title: "Dokter / Perawat",
      initials: "AP"
    },
    {
      id: "coder",
      name: "Maya Putri",
      role: "coder",
      title: "Casemix / Coder",
      initials: "MP"
    },
    {
      id: "kasir",
      name: "Budi Santoso",
      role: "kasir",
      title: "Kasir",
      initials: "BS"
    },
    {
      id: "verifikator",
      name: "Dewi Anggraini",
      role: "verifikator",
      title: "Verifikator Klaim",
      initials: "DA"
    }
  ];

  const ROLE_META = {
    admin: {
      label: "Admin",
      title: "Supervisor / Admin",
      icon: "shield",
      description: "Kontrol penuh, override, konfigurasi, dan audit.",
      tone: "slate"
    },
    pendaftaran: {
      label: "Pendaftaran",
      title: "Petugas Pendaftaran",
      icon: "userplus",
      description: "Buat episode, pilih penjamin, tambah CoB.",
      tone: "teal"
    },
    dokter: {
      label: "Dokter/Perawat",
      title: "Dokter / Perawat",
      icon: "stethoscope",
      description: "Catat layanan, diagnosis, dan tindakan pasien.",
      tone: "blue"
    },
    coder: {
      label: "Coder",
      title: "Casemix / Coder",
      icon: "clipboard",
      description: "Validasi koding, diagnosis, dan kesiapan klaim.",
      tone: "violet"
    },
    kasir: {
      label: "Kasir",
      title: "Kasir",
      icon: "wallet",
      description: "Terima pembayaran dan kelola saldo per penjamin.",
      tone: "amber"
    },
    verifikator: {
      label: "Verifikator Klaim",
      title: "Verifikator Klaim",
      icon: "filecheck",
      description: "Proses klaim JR/BPJS, grouper, dan keputusan selisih.",
      tone: "coral"
    }
  };

  const NAV = [
    { route: "dashboard", label: "Laporan Keuangan", icon: "coin", group: "Operasional", roles: ["admin", "pendaftaran", "dokter", "coder", "kasir", "verifikator"] },
    { route: "registration", label: "Pendaftaran", icon: "userplus", group: "Operasional", roles: ["admin", "pendaftaran"] },
    { route: "inpatient", label: "Rawat Inap", icon: "bed", group: "Operasional", roles: ["admin", "pendaftaran", "dokter", "coder", "kasir", "verifikator"] },
    { route: "flowsheet", label: "Flowsheet", icon: "activity", group: "Operasional", roles: ["admin", "dokter", "verifikator"] },
    { route: "billing", label: "Billing & Koding", icon: "receipt", group: "Klaim & Keuangan", roles: ["admin", "dokter", "coder", "verifikator", "kasir"] },
    { route: "claims", label: "Klaim & Verifikasi", icon: "filecheck", group: "Klaim & Keuangan", roles: ["admin", "coder", "verifikator"] },
    { route: "cashier", label: "Kasir", icon: "wallet", group: "Klaim & Keuangan", roles: ["admin", "kasir", "verifikator"] },
    { route: "audit", label: "Audit Trail", icon: "history", group: "Sistem", roles: ["admin", "verifikator", "kasir"] },
    { route: "admin", label: "Administrasi", icon: "settings", group: "Sistem", roles: ["admin"] }
  ];

  const COB_TYPES = [
    { value: "A", label: "COB A — Cost Sharing", help: "Biaya dibagi berdasarkan proporsi/persetujuan penjamin." },
    { value: "B", label: "COB B — BPJS First Payor", help: "BPJS diproses lebih dahulu, lalu sisa dapat diajukan ke penjamin lain." },
    { value: "C", label: "COB C — BPJS Second Payor", help: "Penjamin lain lebih dahulu, BPJS menerima sisa item yang eligible." }
  ];

  const COORDINATION_SCHEMES = [
    {
      value: "jkn",
      label: "JKN Reguler",
      short: "JKN",
      kapj: false,
      regulation: "Aturan Program JKN — BPJS Kesehatan",
      summary: "BPJS Kesehatan menjadi penjamin utama sesuai hak kelas perawatan dan tarif program JKN.",
      priority: [
        { payerKind: "bpjs", role: "primary", label: "BPJS Kesehatan" }
      ]
    },
    {
      value: "kapj",
      label: "KAPJ — JKN + Asuransi Tambahan",
      short: "KAPJ",
      kapj: true,
      regulation: "KMK HK.01.07/MENKES/1117/2025",
      summary: "BPJS Kesehatan menjadi penjamin pertama sebesar 75% tarif JKN. Asuransi kesehatan tambahan menanggung selisih biaya dengan batas 175% tarif JKN dan total tagihan RS paling banyak 250% tarif JKN.",
      priority: [
        { payerKind: "bpjs", role: "primary", label: "BPJS Kesehatan" },
        { payerKind: "asuransi", role: "supplementary", label: "Asuransi Kesehatan Tambahan" }
      ]
    },
    {
      value: "private",
      label: "Asuransi Swasta Mandiri",
      short: "Asuransi Mandiri",
      kapj: false,
      regulation: "Polis dan perjanjian kerja sama asuransi",
      summary: "Asuransi swasta menjadi penjamin utama sesuai manfaat, limit, dan ketentuan polis. BPJS tidak otomatis menjadi penjamin kedua hanya karena peserta masih aktif JKN.",
      priority: [
        { payerKind: "asuransi", role: "primary", label: "Asuransi Swasta" }
      ]
    },
    {
      value: "jasa_raharja",
      label: "Jasa Raharja → BPJS",
      short: "JR → BPJS",
      kapj: false,
      regulation: "PMK 141/PMK.02/2018",
      summary: "Jasa Raharja menjadi penjamin pertama untuk kecelakaan lalu lintas. Sisa biaya yang tidak dijamin dan memenuhi ketentuan dapat diajukan ke BPJS Kesehatan.",
      priority: [
        { payerKind: "jasa_raharja", role: "primary", label: "Jasa Raharja" },
        { payerKind: "bpjs", role: "secondary", label: "BPJS Kesehatan" }
      ]
    },
    {
      value: "jkk",
      label: "Kecelakaan Kerja — JKK",
      short: "JKK",
      kapj: false,
      regulation: "Program JKK — BPJS Ketenagakerjaan",
      summary: "Kasus kecelakaan kerja yang memenuhi ketentuan program JKK menjadi tanggungan BPJS Ketenagakerjaan sesuai skema JKK.",
      priority: [
        { payerKind: "jkk", role: "primary", label: "BPJS Ketenagakerjaan (JKK)" }
      ]
    },
    {
      value: "self",
      label: "Umum / Pasien",
      short: "Umum",
      kapj: false,
      regulation: "Tarif rumah sakit",
      summary: "Tidak ada penjamin yang menanggung penuh. Pasien menjadi penanggung biaya sesuai tarif rumah sakit.",
      priority: [
        { payerKind: "patient", role: "primary", label: "Pasien / Umum" }
      ]
    }
  ];

  const KAPJ_RULES = {
    bpjsShare: 0.75,
    maxInsuranceShare: 1.75,
    maxHospitalBill: 2.5,
    defaultJknTariff: 20000000
  };

  const ITEM_40 = [
    { code: "AKM-VIP", name: "Akomodasi Rawat Inap VIP", category: "Akomodasi", unit: "Kamar/hari", qty: 5, unitPrice: 1600000, suggestedPrimary: true, date: "2026-11-26" },
    { code: "VST-SP", name: "Visite & Tindakan Medis", category: "Tindakan Medis", unit: "Hari", qty: 5, unitPrice: 1200000, suggestedPrimary: true, date: "2026-11-26" },
    { code: "OBT-BMHP", name: "Obat & BMHP", category: "Farmasi", unit: "Paket", qty: 1, unitPrice: 6000000, suggestedPrimary: true, date: "2026-11-27" },
    { code: "LAB-PKT", name: "Paket Pemeriksaan Laboratorium", category: "Penunjang", unit: "Paket", qty: 1, unitPrice: 4000000, suggestedPrimary: false, date: "2026-11-27" },
    { code: "RAD-PKT", name: "Pemeriksaan Radiologi", category: "Penunjang", unit: "Paket", qty: 1, unitPrice: 3000000, suggestedPrimary: false, date: "2026-11-28" },
    { code: "KEP-INT", name: "Tindakan Keperawatan Intensif", category: "Tindakan Keperawatan", unit: "Paket", qty: 1, unitPrice: 4000000, suggestedPrimary: false, date: "2026-11-28" },
    { code: "REH-MED", name: "Rehabilitasi Medik", category: "Rehabilitasi", unit: "Paket", qty: 1, unitPrice: 5000000, suggestedPrimary: false, date: "2026-11-29" },
    { code: "ADM-LAY", name: "Administrasi & Layanan Lain", category: "Administrasi", unit: "Paket", qty: 1, unitPrice: 4000000, suggestedPrimary: false, date: "2026-11-30" }
  ];

  const ITEM_10 = [
    { code: "AKM-KLS1", name: "Akomodasi Rawat Inap Kelas 1", category: "Akomodasi", unit: "Kamar/hari", qty: 3, unitPrice: 1200000, suggestedPrimary: true, date: "2026-11-29" },
    { code: "VST-DPJP", name: "Visite & Tindakan Dokter", category: "Tindakan Medis", unit: "Hari", qty: 3, unitPrice: 700000, suggestedPrimary: true, date: "2026-11-29" },
    { code: "OBT-BMHP", name: "Obat & BMHP", category: "Farmasi", unit: "Paket", qty: 1, unitPrice: 2100000, suggestedPrimary: true, date: "2026-11-29" },
    { code: "LAB-DASAR", name: "Pemeriksaan Laboratorium Dasar", category: "Penunjang", unit: "Paket", qty: 1, unitPrice: 1200000, suggestedPrimary: true, date: "2026-11-30" },
    { code: "ADM-RANAP", name: "Administrasi Rawat Inap", category: "Administrasi", unit: "Paket", qty: 1, unitPrice: 1000000, suggestedPrimary: true, date: "2026-11-30" }
  ];

  function uid(prefix, n) {
    return prefix + "-" + String(n).padStart(4, "0");
  }

  function buildItems(seedItems, idPrefix) {
    return seedItems.map(function (item, index) {
      const net = Math.round(item.qty * item.unitPrice);
      return {
        id: idPrefix + "-" + (index + 1),
        code: item.code,
        name: item.name,
        category: item.category,
        unit: item.unit,
        qty: item.qty,
        unitPrice: item.unitPrice,
        discount: 0,
        net: net,
        serviceDate: item.date,
        suggestedPrimary: Boolean(item.suggestedPrimary),
        createdAt: item.date + "T10:00:00+07:00",
        addedBy: "dokter"
      };
    });
  }

  function buildClaim(id, order, payerId, kind) {
    return {
      id: id,
      order: order,
      payerId: payerId,
      kind: kind,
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
      bundle: {
        base: 0,
        grouperCode: "",
        grouperAmount: 0,
        eklaimNo: "",
        submittedAt: null
      },
      receipts: []
    };
  }

  function buildAudit(id, timestamp, userId, role, module, action, description, episodeId, before, after, reason) {
    const user = USERS.find(function (item) { return item.id === userId; }) || USERS[0];
    return {
      id: id,
      timestamp: timestamp,
      userId: userId,
      userName: user.name,
      role: role,
      module: module,
      action: action,
      description: description,
      episodeId: episodeId || null,
      before: before || null,
      after: after || null,
      reason: reason || "",
      ip: "127.0.0.1"
    };
  }

  function buildDemoFlowsheet(episode) {
    const date = (episode && episode.admission && episode.admission.date) || "2026-11-30";
    const times = ["06:00", "10:00", "14:00", "18:00", "22:00"];
    const seeds = [
      { sbp: 128, dbp: 82, pulse: 88, temp: 37.2, rr: 20, spo2: 98, urine: 350, iwl: 500, cvp: 8, painScale: 3, incubatorTemp: 36.5, abdominalCircumference: 88, sedationScale: "2" },
      { sbp: 134, dbp: 86, pulse: 92, temp: 37.6, rr: 22, spo2: 97, urine: 400, iwl: 500, cvp: 9, painScale: 2, incubatorTemp: 36.6, abdominalCircumference: 89, sedationScale: "2" },
      { sbp: 126, dbp: 80, pulse: 84, temp: 37.4, rr: 20, spo2: 98, urine: 380, iwl: 500, cvp: 7, painScale: 2, incubatorTemp: 36.7, abdominalCircumference: 90, sedationScale: "3" },
      { sbp: 130, dbp: 84, pulse: 90, temp: 37.8, rr: 21, spo2: 96, urine: 420, iwl: 500, cvp: 8, painScale: 4, incubatorTemp: 36.8, abdominalCircumference: 91, sedationScale: "2" },
      { sbp: 122, dbp: 78, pulse: 80, temp: 37.1, rr: 19, spo2: 99, urine: 360, iwl: 500, cvp: 6, painScale: 1, incubatorTemp: 36.4, abdominalCircumference: 87, sedationScale: "1" }
    ];
    return seeds.map(function (seed, index) {
      return {
        id: "FS-DEMO-" + (index + 1),
        date: date,
        time: times[index],
        recordedAt: date + "T" + times[index] + ":00+07:00",
        recordedBy: "dokter",
        vitals: {
          sbp: seed.sbp,
          dbp: seed.dbp,
          map: Math.round((seed.sbp + 2 * seed.dbp) / 3),
          pulse: seed.pulse,
          temp: seed.temp,
          rr: seed.rr,
          spo2: seed.spo2,
          cvp: seed.cvp,
          painScale: seed.painScale,
          incubatorTemp: seed.incubatorTemp,
          abdominalCircumference: seed.abdominalCircumference,
          sedationScale: seed.sedationScale,
          gcsE: 4,
          gcsM: 6,
          gcsV: 5,
          capillary: 2,
          consciousness: "Compos mentis",
          ekg: "Sinus rhythm",
          iabp: ""
        },
        motor: {
          upperRight: "5",
          upperLeft: "5",
          lowerRight: "5",
          lowerLeft: "5"
        },
        ventilation: {
          type: index < 2 ? "Ventilator" : "Nasal kanul",
          peep: index < 2 ? 5 : null,
          rate: seed.rr,
          tidalVolume: index < 2 ? 450 : null,
          minuteVolume: index < 2 ? 6.3 : null,
          expiratoryTidalVolume: index < 2 ? 450 : null,
          inspiratoryTime: index < 2 ? 1 : null,
          pp: index < 2 ? 18 : null,
          pressureFlow: index < 2 ? "18/40" : "",
          fio2: index < 2 ? "40%" : "2 LPM",
          ettSize: index < 2 ? "7.5" : "",
          ettLimit: index < 2 ? "21" : "",
          intubationAt: index === 0 ? date + "T06:00" : "",
          extubationAt: ""
        },
        intake: [
          { name: "Ring AS", volume: 500, hours: 8 },
          { name: "Infus RL", volume: 500, hours: 8 }
        ],
        ngt: { name: "Diet cair", volume: 200, hours: 4 },
        output: { urine: seed.urine, drainWsd: 0, ngtVomit: 0, drain2: 0, bab: 0, babNote: "", iwl: seed.iwl },
        hemodialisa: index === 1 ? [{ time: "10:00", volume: 500, note: "HD 4 jam" }] : [],
        pendarahan: index === 3 ? [{ time: "18:00", volume: 150, note: "Drainase luka" }] : [],
        notes: index % 2 === 0 ? "Observasi pasca tindakan. Pasien tenang, keluhan nyeri ringan." : ""
      };
    });
  }

  function buildDemoLabs(episode) {
    const date = (episode && episode.admission && episode.admission.date) || "2026-11-26";
    const items = (episode && episode.items) || [];
    const item = items.find(function (entry) {
      return /^LAB-/.test(String(entry.code || "")) || /laboratorium/i.test(String(entry.name || ""));
    });
    const panels = [
      { time: "10:00", results: { trombosit: 401, leukosit: 8.6, hematokrit: 41.2, hemoglobin: 13.8 } },
      { time: "22:00", results: { trombosit: 388, leukosit: 9.1, hematokrit: 40.4, hemoglobin: 13.4 } }
    ];
    return panels.map(function (panel, index) {
      return {
        id: "LAB-" + String(episode.id).replace(/[^0-9]/g, "").slice(-6) + "-" + (index + 1),
        itemId: item ? item.id : null,
        panel: item ? item.name : "Pemeriksaan Laboratorium",
        date: date,
        time: panel.time,
        recordedAt: date + "T" + panel.time + ":00",
        results: panel.results
      };
    });
  }

  function buildSampleFlowsheet(episode, date) {
    const day = date || (episode && episode.admission && episode.admission.date) || "2026-12-07";
    const suffix = String((episode && episode.id) || "").replace(/[^0-9]/g, "").slice(-6) || "000001";
    const seeds = [
      { time: "06:00", sbp: 124, dbp: 76, pulse: 82, temp: 36.7, rr: 18, spo2: 98, cvp: 7, pain: 3, abd: 86, sed: "2", urine: 320, drain: 0, bab: 0, note: "Pasien tenang, keluhan nyeri ringan pada luka operasi." },
      { time: "08:00", sbp: 132, dbp: 80, pulse: 88, temp: 37.0, rr: 19, spo2: 98, cvp: 8, pain: 4, abd: 87, sed: "2", urine: 380, drain: 0, bab: 0, note: "Observasi tanda vital stabil, tidak ada sesak." },
      { time: "10:00", sbp: 128, dbp: 78, pulse: 86, temp: 37.1, rr: 18, spo2: 97, cvp: 8, pain: 3, abd: 88, sed: "2", urine: 410, drain: 0, bab: 0, note: "Mobilisasi miring kanan-kiri, kulit utuh." },
      { time: "12:00", sbp: 126, dbp: 76, pulse: 84, temp: 37.2, rr: 18, spo2: 98, cvp: 7, pain: 3, abd: 88, sed: "2", urine: 360, drain: 0, bab: 0, note: "Oral hygiene dilakukan, pasien kooperatif." },
      { time: "14:00", sbp: 130, dbp: 80, pulse: 90, temp: 37.4, rr: 20, spo2: 97, cvp: 8, pain: 4, abd: 89, sed: "2", urine: 390, drain: 0, bab: 0, note: "Pemberian obat sesuai jadwal, tidak ada reaksi alergi." },
      { time: "16:00", sbp: 134, dbp: 82, pulse: 92, temp: 37.5, rr: 20, spo2: 97, cvp: 9, pain: 4, abd: 90, sed: "2", urine: 350, drain: 50, bab: 0, note: "Drainase luka dibersihkan, jumlah 50 ml." },
      { time: "18:00", sbp: 128, dbp: 78, pulse: 88, temp: 37.3, rr: 19, spo2: 98, cvp: 8, pain: 3, abd: 89, sed: "2", urine: 400, drain: 0, bab: 100, note: "Pasien makan oral, toleransi baik." },
      { time: "20:00", sbp: 122, dbp: 74, pulse: 82, temp: 37.0, rr: 18, spo2: 98, cvp: 7, pain: 2, abd: 87, sed: "1", urine: 370, drain: 0, bab: 0, note: "Istirahat, nyeri berkurang." },
      { time: "22:00", sbp: 120, dbp: 72, pulse: 78, temp: 36.8, rr: 17, spo2: 99, cvp: 6, pain: 2, abd: 86, sed: "1", urine: 340, drain: 0, bab: 0, note: "Tidur tenang, tidak ada keluhan." }
    ];
    return seeds.map(function (seed, index) {
      return {
        id: "FS-" + suffix + "-S" + String(index + 1).padStart(2, "0"),
        date: day,
        time: seed.time,
        recordedAt: day + "T" + seed.time + ":00+07:00",
        recordedBy: "perawat",
        vitals: {
          sbp: seed.sbp,
          dbp: seed.dbp,
          map: Math.round((seed.sbp + 2 * seed.dbp) / 3),
          pulse: seed.pulse,
          temp: seed.temp,
          rr: seed.rr,
          spo2: seed.spo2,
          cvp: seed.cvp,
          painScale: seed.pain,
          incubatorTemp: null,
          abdominalCircumference: seed.abd,
          sedationScale: seed.sed,
          gcsE: 4,
          gcsM: 6,
          gcsV: 5,
          capillary: 2,
          consciousness: "Compos mentis",
          ekg: index === 5 ? "Sinus takikardi" : "Sinus rhythm",
          ekgPhoto: "",
          iabp: "",
          reflexLeft: "+",
          reflexRight: "+"
        },
        motor: { upperRight: "5", upperLeft: "5", lowerRight: "5", lowerLeft: "5" },
        ventilation: {
          type: "Nasal kanul",
          peep: null,
          rate: seed.rr,
          tidalVolume: null,
          minuteVolume: null,
          expiratoryTidalVolume: null,
          inspiratoryTime: null,
          pp: null,
          pressureFlow: "",
          fio2: "2 LPM",
          ettSize: "",
          ettLimit: "",
          intubationAt: "",
          extubationAt: ""
        },
        intake: [
          { name: "Infus RL", volume: 500, hours: 8 },
          { name: "Ring AS", volume: 500, hours: 8 }
        ],
        ngt: { name: "Diet cair", volume: 200, hours: 4 },
        output: {
          urine: seed.urine,
          drainWsd: seed.drain,
          ngtVomit: 0,
          drain2: 0,
          bab: seed.bab,
          babNote: seed.bab ? "Lembek" : "",
          iwl: 500
        },
        hemodialisa: [],
        pendarahan: [],
        notes: seed.note
      };
    });
  }

  function buildSampleLabs(episode, date) {
    const day = date || (episode && episode.admission && episode.admission.date) || "2026-12-07";
    const suffix = String((episode && episode.id) || "").replace(/[^0-9]/g, "").slice(-6) || "000001";
    const panels = [
      { time: "06:00", results: { trombosit: 268, leukosit: 8.9, hematokrit: 40.2, hemoglobin: 13.6 } },
      { time: "18:00", results: { trombosit: 251, leukosit: 9.4, hematokrit: 39.4, hemoglobin: 13.2 } }
    ];
    return panels.map(function (panel, index) {
      return {
        id: "LAB-" + suffix + "-S" + (index + 1),
        itemId: null,
        panel: "Pemeriksaan Laboratorium",
        date: day,
        time: panel.time,
        recordedAt: day + "T" + panel.time + ":00",
        results: panel.results
      };
    });
  }

  function createSeedState() {
    const episode1Items = buildItems(ITEM_40, "ITM-EP1");
    const episode2Items = buildItems(ITEM_10, "ITM-EP2");

    const ep1 = {
      id: "EP-2026-0001",
      regNo: "REG-2026-1101",
      patient: {
        name: "Budi Hartono",
        rm: "RM-2026-1042",
        nik: "3273011804870004",
        gender: "Laki-laki",
        birthDate: "1987-04-18",
        phone: "0812-3456-7890",
        address: "Jl. Cihampelas No. 114, Bandung",
        bloodType: "O"
      },
      admission: {
        date: "2026-11-26",
        time: "14:20",
        ward: "Rawat Inap Melati",
        room: "VIP-204",
        class: "VIP",
        doctor: "dr. Andi Pratama, Sp.PD",
        diagnosis: "Fraktur femur tertutup — kecelakaan lalu lintas",
        icd10: "S72.3",
        procedure: "ORIF femur",
        icd9: "79.35"
      },
      status: "active",
      cobStatus: "cob_active",
      coordinationScheme: "jasa_raharja",
      regulationRef: "PMK 141/PMK.02/2018",
      tariffSource: "Jasa Raharja",
      jknTariff: 20000000,
      guarantors: [
        {
          order: 1,
          payerId: "jr",
          role: "first",
          cardNo: "JR-2026-88231",
          policyNo: "POL-JR-77120",
          useCard: "Kartu Jaminan",
          tariffGroup: "Tarif Jasa Raharja — VIP",
          payerCategory: "Badan Penyelenggara Jaminan Kecelakaan Lalu Lintas",
          cobType: "C",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-26T14:20:00+07:00",
          notes: "Penjamin pertama — kecelakaan lalu lintas."
        },
        {
          order: 2,
          payerId: "bpjs",
          role: "second",
          cardNo: "0001234567890",
          policyNo: "0001234567890",
          useCard: "Kartu BPJS",
          tariffGroup: "Tarif INA-CBG — Kelas VIP",
          payerCategory: "Badan Penyelenggara Jaminan Sosial",
          cobType: "C",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-26T14:20:00+07:00",
          notes: "COB C — BPJS Second Payor. Didaftarkan bersamaan saat admisi."
        }
      ],
      items: episode1Items,
      coding: {
        status: "pending",
        icd10: "S72.3",
        icd9: "79.35",
        notes: "Menunggu validasi koder setelah hasil JR dan dua kuitansi sebelum klaim BPJS diajukan.",
        verifiedBy: null,
        verifiedAt: null
      },
      claims: [
        buildClaim("CLM-2026-0001-1", 1, "jr", "other"),
        buildClaim("CLM-2026-0001-2", 2, "bpjs", "bpjs")
      ],
      receipts: [],
      payments: [],
      settlement: {
        status: "open",
        reason: "",
        notes: "",
        decidedBy: null,
        decidedAt: null,
        targetPayerId: null
      },
      createdAt: "2026-11-26T14:20:00+07:00",
      createdBy: "pendaftaran",
      closedAt: null
    };

    const ep2 = {
      id: "EP-2026-0002",
      regNo: "REG-2026-1102",
      patient: {
        name: "Siti Aminah",
        rm: "RM-2026-1043",
        nik: "3273015509910002",
        gender: "Perempuan",
        birthDate: "1991-09-15",
        phone: "0857-1122-3344",
        address: "Jl. Sukajadi No. 27, Bandung",
        bloodType: "A"
      },
      admission: {
        date: "2026-11-29",
        time: "09:10",
        ward: "Rawat Inap Anggrek",
        room: "KLS1-108",
        class: "Kelas 1",
        doctor: "dr. Andi Pratama, Sp.PD",
        diagnosis: "Demam tifoid dengan dehidrasi ringan",
        icd10: "A01.0",
        procedure: "Perawatan suportif",
        icd9: "99.18"
      },
      status: "active",
      cobStatus: "single",
      coordinationScheme: "jkn",
      regulationRef: "Aturan Program JKN — BPJS Kesehatan",
      tariffSource: "BPJS Kesehatan",
      jknTariff: 10000000,
      guarantors: [
        {
          order: 1,
          payerId: "bpjs",
          role: "first",
          cardNo: "0009876543210",
          policyNo: "0009876543210",
          useCard: "Kartu BPJS",
          tariffGroup: "Tarif INA-CBG — Kelas 1",
          payerCategory: "Badan Penyelenggara Jaminan Sosial",
          cobType: "",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-29T09:10:00+07:00",
          notes: "Episode single payor BPJS untuk pembanding alur lama."
        }
      ],
      items: episode2Items,
      coding: {
        status: "pending",
        icd10: "A01.0",
        icd9: "99.18",
        notes: "Menunggu validasi koder.",
        verifiedBy: null,
        verifiedAt: null
      },
      claims: [buildClaim("CLM-2026-0002-1", 1, "bpjs", "bpjs")],
      receipts: [],
      payments: [],
      settlement: {
        status: "open",
        reason: "",
        notes: "",
        decidedBy: null,
        decidedAt: null,
        targetPayerId: null
      },
      createdAt: "2026-11-29T09:10:00+07:00",
      createdBy: "pendaftaran",
      closedAt: null
    };

    const ep3 = {
      id: "EP-2026-0003",
      regNo: "REG-2026-1103",
      patient: {
        name: "Rina Wijaya",
        rm: "RM-2026-1044",
        nik: "3273014207940003",
        gender: "Perempuan",
        birthDate: "1994-07-02",
        phone: "0815-7788-9900",
        address: "Jl. Dago No. 51, Bandung",
        bloodType: "B"
      },
      admission: {
        date: "2026-11-30",
        time: "11:15",
        ward: "Rawat Inap Melati",
        room: "VIP-205",
        class: "VIP",
        doctor: "dr. Andi Pratama, Sp.PD",
        diagnosis: "Pasca operasi elektif dengan komplikasi",
        icd10: "T81.4",
        procedure: "Perawatan luka operasi",
        icd9: "86.59"
      },
      status: "active",
      cobStatus: "cob_active",
      coordinationScheme: "kapj",
      regulationRef: "KMK HK.01.07/MENKES/1117/2025",
      tariffSource: "BPJS Kesehatan",
      jknTariff: 20000000,
      guarantors: [
        {
          order: 1,
          payerId: "bpjs",
          role: "first",
          cardNo: "0005556667770",
          policyNo: "0005556667770",
          useCard: "Kartu BPJS",
          tariffGroup: "Tarif JKN — Kelas VIP",
          payerCategory: "Badan Penyelenggara Jaminan Sosial",
          cobType: "B",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-30T11:15:00+07:00",
          notes: "KAPJ — BPJS Kesehatan sebagai penjamin pertama sebesar 75% tarif JKN."
        },
        {
          order: 2,
          payerId: "private",
          role: "supplementary",
          cardNo: "ASB-2026-00421",
          policyNo: "POL-ASB-99821",
          useCard: "Kartu Asuransi",
          tariffGroup: "Tarif Asuransi Tambahan — VIP",
          payerCategory: "Asuransi Kesehatan Tambahan",
          cobType: "B",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-30T11:15:00+07:00",
          notes: "KAPJ — asuransi tambahan menanggung selisih biaya sesuai polis dan batas 175% tarif JKN."
        }
      ],
      items: buildItems(ITEM_40, "ITM-EP3"),
      coding: {
        status: "pending",
        icd10: "T81.4",
        icd9: "86.59",
        notes: "KAPJ: koding JKN diperlukan sebelum klaim BPJS. Asuransi tambahan mengikuti polis.",
        verifiedBy: null,
        verifiedAt: null
      },
      claims: [
        buildClaim("CLM-2026-0003-1", 1, "bpjs", "bpjs"),
        buildClaim("CLM-2026-0003-2", 2, "private", "other")
      ],
      receipts: [],
      payments: [],
      settlement: {
        status: "open",
        reason: "",
        notes: "",
        decidedBy: null,
        decidedAt: null,
        targetPayerId: null
      },
      createdAt: "2026-11-30T11:15:00+07:00",
      createdBy: "pendaftaran",
      closedAt: null
    };

    ep1.flowsheet = { entries: [] };
    ep2.flowsheet = { entries: [] };
    ep3.flowsheet = { entries: [] };

    ep1.labResults = buildDemoLabs(ep1);
    ep2.labResults = buildDemoLabs(ep2);
    ep3.labResults = buildDemoLabs(ep3);

    return {
      version: 1,
      session: { userId: null },
      selectedEpisodeId: ep1.id,
      settings: {
        requireCodingBeforeClaim: true,
        allowBpjsClaimAboveBase: true,
        showDemoHints: true,
        autoSelectCobBpjs: true
      },
      episodes: [ep1, ep2, ep3],
      audit: [
        buildAudit(
          "AUD-00001",
          "2026-11-26T14:20:00+07:00",
          "pendaftaran",
          "pendaftaran",
          "Pendaftaran",
          "CREATE_EPISODE",
          "Membuat episode CoB rawat inap untuk Budi Hartono dengan Jasa Raharja sebagai First Payor dan BPJS Kesehatan sebagai Second Payor.",
          ep1.id,
          null,
          { total: 0, penjamin: 2, tariffSource: "Jasa Raharja" }
        ),
        buildAudit(
          "AUD-00002",
          "2026-11-26T15:05:00+07:00",
          "dokter",
          "dokter",
          "Pelayanan",
          "ADD_SERVICE_BATCH",
          "Menambahkan 8 item pelayanan rawat inap. Total biaya episode menjadi Rp40.000.000.",
          ep1.id,
          { total: 0 },
          { total: 40000000, items: 8 }
        ),
        buildAudit(
          "AUD-00003",
          "2026-11-29T09:10:00+07:00",
          "pendaftaran",
          "pendaftaran",
          "Pendaftaran",
          "CREATE_EPISODE",
          "Membuat episode single payor BPJS untuk Siti Aminah.",
          ep2.id,
          null,
          { total: 0, penjamin: 1, tariffSource: "BPJS Kesehatan" }
        ),
        buildAudit(
          "AUD-00004",
          "2026-11-29T09:40:00+07:00",
          "dokter",
          "dokter",
          "Pelayanan",
          "ADD_SERVICE_BATCH",
          "Menambahkan 5 item pelayanan rawat inap. Total biaya episode menjadi Rp10.000.000.",
          ep2.id,
          { total: 0 },
          { total: 10000000, items: 5 }
        ),
        buildAudit(
          "AUD-00005",
          "2026-11-30T11:15:00+07:00",
          "pendaftaran",
          "pendaftaran",
          "Pendaftaran",
          "CREATE_EPISODE",
          "Membuat episode KAPJ untuk Rina Wijaya: BPJS Kesehatan penjamin pertama dan asuransi tambahan penjamin selisih sesuai KMK 1117/2025.",
          ep3.id,
          null,
          { total: 0, penjamin: 2, tariffSource: "BPJS Kesehatan", scheme: "kapj", jknTariff: 20000000 }
        ),
        buildAudit(
          "AUD-00006",
          "2026-11-30T11:45:00+07:00",
          "dokter",
          "dokter",
          "Pelayanan",
          "ADD_SERVICE_BATCH",
          "Menambahkan 8 item pelayanan rawat inap. Total biaya episode menjadi Rp40.000.000.",
          ep3.id,
          { total: 0 },
          { total: 40000000, items: 8 }
        )
      ],
      sequences: {
        episode: 4,
        claim: 5,
        receipt: 1,
        payment: 1,
        item: 25,
        audit: 7,
        registration: 1104
      },
      meta: {
        seededAt: "2026-12-01T08:00:00+07:00",
        feature: "Multiple Penjamin / CoB"
      }
    };
  }

  window.SIMRS_CONST = {
    PAYERS: PAYERS,
    USERS: USERS,
    ROLE_META: ROLE_META,
    NAV: NAV,
    COB_TYPES: COB_TYPES,
    COORDINATION_SCHEMES: COORDINATION_SCHEMES,
    KAPJ_RULES: KAPJ_RULES,
    ITEM_40: ITEM_40,
    ITEM_10: ITEM_10
  };
  window.createSeedState = createSeedState;
  window.buildDemoFlowsheet = buildDemoFlowsheet;
  window.buildDemoLabs = buildDemoLabs;
  window.buildSampleFlowsheet = buildSampleFlowsheet;
  window.buildSampleLabs = buildSampleLabs;
})();
