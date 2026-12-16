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
    { route: "farmasi", label: "Farmasi", icon: "pill", group: "Operasional", roles: ["admin", "pendaftaran", "dokter", "coder", "kasir", "verifikator"] },
    { route: "billing", label: "Billing & Koding", icon: "receipt", group: "Klaim & Keuangan", roles: ["admin", "dokter", "coder", "verifikator", "kasir"] },
    { route: "billing-compare", label: "Billing Perbandingan", icon: "coin", group: "Klaim & Keuangan", roles: ["admin", "coder", "verifikator", "kasir"] },
    { route: "claims", label: "Klaim & Verifikasi", icon: "filecheck", group: "Klaim & Keuangan", roles: ["admin", "coder", "verifikator"] },
    { route: "cashier", label: "Kasir", icon: "wallet", group: "Klaim & Keuangan", roles: ["admin", "kasir", "verifikator"] },
    { route: "audit", label: "Audit Trail", icon: "history", group: "Sistem", roles: ["admin", "verifikator", "kasir"] },
    { route: "admin", label: "Administrasi", icon: "settings", group: "Sistem", roles: ["admin"] }
  ];

  const COB_TYPES = [
    { value: "A", label: "COB A â€” Cost Sharing", help: "Biaya dibagi berdasarkan proporsi/persetujuan penjamin." },
    { value: "B", label: "COB B â€” BPJS First Payor", help: "BPJS diproses lebih dahulu, lalu sisa dapat diajukan ke penjamin lain." },
    { value: "C", label: "COB C â€” BPJS Second Payor", help: "Penjamin lain lebih dahulu, BPJS menerima sisa item yang eligible." }
  ];

  const COORDINATION_SCHEMES = [
    {
      value: "jkn",
      label: "JKN Reguler",
      short: "JKN",
      kapj: false,
      regulation: "Aturan Program JKN â€” BPJS Kesehatan",
      summary: "BPJS Kesehatan menjadi penjamin utama sesuai hak kelas perawatan dan tarif program JKN.",
      priority: [
        { payerKind: "bpjs", role: "primary", label: "BPJS Kesehatan" }
      ]
    },
    {
      value: "kapj",
      label: "KAPJ â€” JKN + Asuransi Tambahan",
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
      label: "Jasa Raharja â†’ BPJS",
      short: "JR â†’ BPJS",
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
      label: "Kecelakaan Kerja â€” JKK",
      short: "JKK",
      kapj: false,
      regulation: "Program JKK â€” BPJS Ketenagakerjaan",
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

  const BILLING_CLASSES = [
    { key: "kelas3", label: "Kelas III", short: "Kelas 3", group: "III", golongan: "C", roomRate: 350000 },
    { key: "kelas2", label: "Kelas II", short: "Kelas 2", group: "II", golongan: "B", roomRate: 550000 },
    { key: "kelas1", label: "Kelas I", short: "Kelas 1", group: "I", golongan: "A", roomRate: 850000 },
    { key: "vip", label: "VIP", short: "VIP", group: "VIP", golongan: "A", roomRate: 1600000 }
  ];

  const BILLING_CLASS_GROUPS = [
    { value: "A", label: "Golongan A — Kelas I & VIP" },
    { value: "B", label: "Golongan B — Kelas II" },
    { value: "C", label: "Golongan C — Kelas III" }
  ];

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
    { code: "RAD-THORAX", name: "Foto Thorax PA & USG Abdomen", category: "Penunjang", unit: "Paket", qty: 1, unitPrice: 1500000, suggestedPrimary: false, date: "2026-11-30" },
    { code: "KEP-LUKA", name: "Perawatan Luka & Tindakan Keperawatan", category: "Tindakan Keperawatan", unit: "Paket", qty: 1, unitPrice: 1000000, suggestedPrimary: false, date: "2026-11-30" },
    { code: "REH-FISIO", name: "Fisioterapi & Rehabilitasi Medik", category: "Rehabilitasi", unit: "Paket", qty: 1, unitPrice: 750000, suggestedPrimary: false, date: "2026-11-30" },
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

  const LAB_PROFILES = [
    {
      ph: 7.38, po2: 110, pco2: 38, hco3: 24, be: 0, satO2: 97,
      natrium: 138, kalium: 4.1, klorida: 102, kalsium: 1.12, magnesium: 2.0,
      eritrosit: 4.2, led: 28, mcv: 88, mch: 29, mchc: 33, rdw: 13.5, hematologiLengkap: "Normal",
      limfosit: 22, monosit: 8, neutrofilSegmen: 76, neutrofilBatang: 0, eosinofil: 2, basofil: 0, hitungJenis: "Normal",
      masaPembekuan: 9, masaPerdarahan: 3, aptt: 32, antiHiv1: "Non reaktif", antiHiv2: "Non reaktif",
      ureum: 42, kreatinin: 1.2, glukosa: 168, proteinTotal: 6.2, albumin: 3.1, globulin: 3.1,
      sgot: 48, sgpt: 52, ck: 210, ckmb: 18, ft4: 1.2, tshs: 2.1, crp: 12, itRatio: 0.12, pct: 0.8, laktat: 1.8,
      kolesterolTotal: 180, hdl: 42, ldl: 110, trigliserida: 140, tshNeonatus: 1.8,
      apTest: "Negatif", kultur: "Tidak ada pertumbuhan", radiologi: "Cor normal, pulmo bersih"
    },
    {
      ph: 7.40, po2: 105, pco2: 40, hco3: 24, be: 0, satO2: 98,
      natrium: 139, kalium: 4.0, klorida: 101, kalsium: 1.15, magnesium: 2.1,
      eritrosit: 4.4, led: 24, mcv: 89, mch: 30, mchc: 34, rdw: 13.2, hematologiLengkap: "Normal",
      limfosit: 24, monosit: 7, neutrofilSegmen: 74, neutrofilBatang: 1, eosinofil: 1, basofil: 0, hitungJenis: "Normal",
      masaPembekuan: 9, masaPerdarahan: 3, aptt: 31, antiHiv1: "Non reaktif", antiHiv2: "Non reaktif",
      ureum: 38, kreatinin: 1.1, glukosa: 152, proteinTotal: 6.4, albumin: 3.2, globulin: 3.2,
      sgot: 42, sgpt: 46, ck: 180, ckmb: 16, ft4: 1.3, tshs: 2.0, crp: 8, itRatio: 0.1, pct: 0.6, laktat: 1.5,
      kolesterolTotal: 176, hdl: 44, ldl: 106, trigliserida: 130, tshNeonatus: 1.9,
      apTest: "Negatif", kultur: "Tidak ada pertumbuhan", radiologi: "Cor normal, pulmo bersih"
    },
    {
      ph: 7.41, po2: 95, pco2: 38, hco3: 23, be: 0, satO2: 98,
      natrium: 140, kalium: 4.2, klorida: 103, kalsium: 1.18, magnesium: 2.0,
      eritrosit: 4.6, led: 20, mcv: 90, mch: 31, mchc: 35, rdw: 13.0, hematologiLengkap: "Normal",
      limfosit: 26, monosit: 6, neutrofilSegmen: 72, neutrofilBatang: 0, eosinofil: 2, basofil: 0, hitungJenis: "Normal",
      masaPembekuan: 9, masaPerdarahan: 2, aptt: 30, antiHiv1: "Non reaktif", antiHiv2: "Non reaktif",
      ureum: 32, kreatinin: 0.9, glukosa: 142, proteinTotal: 6.5, albumin: 3.4, globulin: 3.1,
      sgot: 38, sgpt: 40, ck: 160, ckmb: 14, ft4: 1.2, tshs: 1.9, crp: 5, itRatio: 0.08, pct: 0.4, laktat: 1.2,
      kolesterolTotal: 170, hdl: 45, ldl: 100, trigliserida: 125, tshNeonatus: 2.0,
      apTest: "Negatif", kultur: "Tidak ada pertumbuhan", radiologi: "Cor normal, pulmo bersih"
    },
    {
      ph: 7.08, po2: 68, pco2: 62, hco3: 18, be: -8, satO2: 88,
      natrium: 132, kalium: 5.8, klorida: 98, kalsium: 0.92, magnesium: 2.4,
      eritrosit: 3.1, led: 45, mcv: 92, mch: 31, mchc: 32, rdw: 15.2, hematologiLengkap: "Anisositosis",
      limfosit: 12, monosit: 4, neutrofilSegmen: 82, neutrofilBatang: 6, eosinofil: 0, basofil: 0, hitungJenis: "Left shift",
      masaPembekuan: 7, masaPerdarahan: 4, aptt: 52, antiHiv1: "Non reaktif", antiHiv2: "Non reaktif",
      ureum: 68, kreatinin: 2.4, glukosa: 88, proteinTotal: 5.1, albumin: 2.4, globulin: 2.7,
      sgot: 96, sgpt: 88, ck: 420, ckmb: 38, ft4: 0.8, tshs: 3.2, crp: 48, itRatio: 0.32, pct: 4.2, laktat: 6.8,
      kolesterolTotal: 120, hdl: 30, ldl: 70, trigliserida: 100, tshNeonatus: 2.2,
      apTest: "Negatif", kultur: "E. coli", radiologi: "Infiltrat pulmo bilateral"
    }
  ];

  const IMPROVING_LAB_PROFILES = [
    Object.assign({}, LAB_PROFILES[0], {
      ph: 7.34, po2: 92, pco2: 44, hco3: 22, be: -2, satO2: 94,
      natrium: 135, kalium: 4.8, klorida: 100, kalsium: 1.02, magnesium: 2.2,
      hemoglobin: 10.8, hematokrit: 32, eritrosit: 3.8, trombosit: 170, leukosit: 15.6, led: 35,
      mcv: 89, mch: 30, mchc: 33, rdw: 14.2, limfosit: 18, monosit: 8,
      neutrofilSegmen: 80, neutrofilBatang: 2, eosinofil: 1, basofil: 0, hitungJenis: "Left shift",
      ureum: 48, kreatinin: 1.4, glukosa: 156, proteinTotal: 6.0, albumin: 2.9, globulin: 3.1,
      sgot: 56, sgpt: 58, ck: 240, ckmb: 20, ft4: 1.1, tshs: 2.4,
      crp: 22, itRatio: 0.18, pct: 1.2, laktat: 2.8, kolesterolTotal: 170, hdl: 40, ldl: 104, trigliserida: 130,
      tshNeonatus: 1.9, apTest: "Negatif", kultur: "Tidak ada pertumbuhan", radiologi: "Infiltrat ringan"
    }),
    Object.assign({}, LAB_PROFILES[1], {
      ph: 7.36, po2: 95, pco2: 42, hco3: 23, be: -1, satO2: 96,
      hemoglobin: 11.6, hematokrit: 34.5, eritrosit: 4.0, trombosit: 205, leukosit: 12.4, led: 30,
      limfosit: 20, monosit: 7, neutrofilSegmen: 78, neutrofilBatang: 1,
      crp: 14, itRatio: 0.14, pct: 0.7, laktat: 1.9,
      kultur: "Tidak ada pertumbuhan", radiologi: "Infiltrat ringan"
    }),
    Object.assign({}, LAB_PROFILES[2], {
      ph: 7.40, po2: 100, pco2: 39, hco3: 24, be: 0, satO2: 98,
      hemoglobin: 12.2, hematokrit: 37, eritrosit: 4.3, trombosit: 240, leukosit: 10.8, led: 24,
      limfosit: 24, monosit: 6, neutrofilSegmen: 74, neutrofilBatang: 0,
      crp: 8, itRatio: 0.1, pct: 0.4, laktat: 1.4,
      kultur: "Tidak ada pertumbuhan", radiologi: "Cor normal, pulmo bersih"
    }),
    Object.assign({}, LAB_PROFILES[2], {
      ph: 7.42, po2: 105, pco2: 38, hco3: 24, be: 0, satO2: 99,
      hemoglobin: 13.0, hematokrit: 40, eritrosit: 4.5, trombosit: 280, leukosit: 8.2, led: 18,
      limfosit: 26, monosit: 6, neutrofilSegmen: 72, neutrofilBatang: 0,
      crp: 4, itRatio: 0.06, pct: 0.2, laktat: 1.1,
      kultur: "Tidak ada pertumbuhan", radiologi: "Cor normal, pulmo bersih"
    })
  ];

  function buildDemoLabs(episode) {
    const date = (episode && episode.admission && episode.admission.date) || "2026-11-26";
    const items = (episode && episode.items) || [];
    const item = items.find(function (entry) {
      return /^LAB-/.test(String(entry.code || "")) || /laboratorium/i.test(String(entry.name || ""));
    });
    const panels = [
      { time: "10:00", results: Object.assign({}, LAB_PROFILES[0], { trombosit: 401, leukosit: 8.6, hematokrit: 41.2, hemoglobin: 13.8 }) },
      { time: "22:00", results: Object.assign({}, LAB_PROFILES[0], { trombosit: 388, leukosit: 9.1, hematokrit: 40.4, hemoglobin: 13.4 }) }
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

  function shiftISODate(value, days) {
    const parts = String(value || "").split("-").map(Number);
    if (!parts[0] || !parts[1] || !parts[2]) return value;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() + days);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function isDyingEpisode(episode) {
    const id = String((episode && episode.id) || "");
    const name = String((episode && episode.patient && episode.patient.name) || "");
    return /0003$/.test(id) || /Rina Wijaya/i.test(name);
  }

  function expandHourlyProfile(profile) {
    const expanded = Object.assign({}, profile);
    ["sbp", "dbp", "pulse", "temp", "rr", "spo2", "cvp", "pain", "abd", "urine", "drain"].forEach(function (key) {
      const source = profile[key] || [];
      expanded[key] = [];
      for (let index = 0; index < 24; index++) {
        const baseIndex = Math.min(source.length - 1, Math.floor(index / 2));
        const base = Number(source[baseIndex]);
        if (index % 2 === 0) {
          expanded[key].push(base);
          continue;
        }
        const next = Number(source[Math.min(source.length - 1, baseIndex + 1)]);
        const mid = (base + next) / 2;
        expanded[key].push(Number.isInteger(base) && Number.isInteger(next) ? Math.round(mid) : Math.round(mid * 10) / 10);
      }
    });
    expanded.sed = [];
    expanded.notes = [];
    for (let index = 0; index < 24; index++) {
      const sourceIndex = Math.min((profile.sed || []).length - 1, Math.floor(index / 2));
      expanded.sed.push((profile.sed || [])[sourceIndex] || "");
      const noteIndex = Math.min((profile.notes || []).length - 1, Math.floor(index / 2));
      expanded.notes.push((profile.notes || [])[noteIndex] || "");
    }
    return expanded;
  }

  function buildSampleSoap(phase, index, dying, finalDay) {
    if (dying && finalDay && phase === 3 && index === 22) {
      return {
        subjective: "Keluarga mendampingi pasien; pasien tidak sadar dan napas melemah.",
        objective: "Pasien tidak responsif, nadi tidak teraba, napas berhenti, refleks negatif; henti jantung pukul 04:20.",
        assessment: "Pasien meninggal dunia pukul 04:20.",
        plan: "Dokumentasi kematian, verifikasi dokter, edukasi keluarga, pemulasaraan jenazah.",
        instruction: "Keluarga mendampingi; pemulasaraan sesuai SOP.",
        death: true,
        doctor: "dr. Andi Pratama, Sp.AN",
        verifier: "Ns. Rina Kartika"
      };
    }
    if (index % 8 !== 0) {
      return { subjective: "", objective: "", assessment: "", plan: "", instruction: "", doctor: "", verifier: "" };
    }
    if (dying) {
      return {
        subjective: index === 0 ? "Keluarga menyampaikan pasien makin lemah dan tidak sadar." : "Tidak ada keluhan baru dari keluarga.",
        objective: "GCS menurun, akral dingin, urine sedikit, tanda perfusi buruk.",
        assessment: "Syok berat dengan penurunan kesadaran, perburukan multi organ.",
        plan: "Resusitasi cairan, vasopresor, monitoring ketat, komunikasi keluarga.",
        instruction: "Lanjutkan terapi suportif dan evaluasi tanda vital tiap jam.",
        doctor: "dr. Andi Pratama, Sp.AN",
        verifier: "Ns. Rina Kartika"
      };
    }
    const texts = [
      {
        subjective: "Pasien mengeluh nyeri luka operasi, skala nyeri 4.",
        objective: "KU sedang, luka operasi kering, tanda vital stabil, urine cukup.",
        assessment: "Post laparotomi hari ke-1, nyeri akut terkontrol.",
        plan: "Analgetik, mobilisasi bertahap, monitoring balance cairan.",
        instruction: "Lanjutkan antibiotik dan analgetik sesuai jadwal."
      },
      {
        subjective: "Nyeri luka berkurang, pasien sudah mulai duduk.",
        objective: "KU baik, tanda vital stabil, intake oral bertahap.",
        assessment: "Pemulihan post operasi, risiko infeksi terkendali.",
        plan: "Lanjutkan mobilisasi, edukasi diet, monitoring luka.",
        instruction: "Ganti balutan sesuai jadwal, evaluasi laboratorium besok."
      },
      {
        subjective: "Pasien nyaman, tidak ada keluhan berarti.",
        objective: "KU baik, tanda vital stabil, luka operasi baik.",
        assessment: "Kondisi membaik, siap pindah ruang rawat.",
        plan: "Edukasi perawatan luka dan tanda bahaya.",
        instruction: "Rencana pindah ruang rawat biasa."
      },
      {
        subjective: "Pasien dan keluarga sudah memahami edukasi pulang.",
        objective: "KU baik, tanda vital stabil, luka operasi kering.",
        assessment: "Kondisi stabil, siap rawat jalan.",
        plan: "Kontrol poliklinik, edukasi obat pulang.",
        instruction: "Pasien boleh pulang dengan kontrol 1 minggu."
      }
    ];
    const text = texts[Math.min(3, Math.max(0, Number(phase) || 0))];
    return Object.assign({}, text, { doctor: "dr. Andi Pratama, Sp.PD", verifier: "Ns. Rina Kartika" });
  }
  function buildSampleFlowsheet(episode, date, dayIndex) {
    const day = date || (episode && episode.admission && episode.admission.date) || U.todayISO();
    const phase = Math.max(0, Math.min(3, Number(dayIndex) || 0));
    const suffix = String((episode && episode.id) || "").replace(/[^0-9]/g, "").slice(-6) || "000001";
    const times = [];
    for (let hour = 6; hour < 30; hour++) times.push(String(hour % 24).padStart(2, "0") + ":00");
    const dyingProfiles = [
      {
        sbp: [112, 118, 124, 120, 116, 122, 128, 126, 120, 114, 110, 116],
        dbp: [66, 70, 74, 72, 68, 72, 76, 74, 70, 66, 64, 68],
        pulse: [108, 104, 100, 98, 102, 106, 110, 104, 98, 94, 92, 96],
        temp: [37.8, 38.0, 38.2, 38.0, 37.8, 37.6, 37.7, 37.9, 38.0, 37.6, 37.4, 37.3],
        rr: [22, 20, 20, 18, 18, 20, 22, 20, 18, 18, 17, 18],
        spo2: [96, 97, 97, 98, 98, 97, 96, 97, 98, 98, 99, 98],
        cvp: [10, 11, 10, 9, 9, 10, 11, 10, 9, 8, 8, 9],
        pain: [2, 2, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2],
        abd: [92, 92, 93, 93, 92, 92, 91, 91, 90, 90, 89, 89],
        sed: ["3", "3", "3", "3", "2", "2", "2", "2", "2", "2", "2", "2"],
        urine: [80, 90, 100, 110, 120, 130, 120, 110, 110, 100, 90, 80],
        drain: [40, 45, 50, 45, 40, 35, 30, 30, 25, 20, 20, 15],
        notes: [
          "Midazolam 5 mg/jam IV; Fentanil 50 mcg/jam IV",
          "Meropenem 1 g IV / 8 jam",
          "HD 4 jam, UF 1.200 ml, toleransi baik",
          "Omeprazole 40 mg IV / 24 jam",
          "Norepinefrin 0,05 mcg/kgBB/menit",
          "Cek AGD: pH 7,38 pCO2 38 pO2 110",
          "Paracetamol 1 g IV / 8 jam",
          "Metoclopramide 10 mg IV / 8 jam",
          "Insulin sliding scale, GD 168 mg/dL",
          "Midazolam 5 mg/jam IV; Fentanil 50 mcg/jam IV",
          "Koreksi Kalium 20 mEq dalam NaCl 0,9% 100 ml",
          "Evaluasi balance cairan, lanjut HD besok"
        ]
      },
      {
        sbp: [118, 124, 128, 126, 122, 120, 126, 124, 120, 116, 114, 118],
        dbp: [70, 74, 76, 74, 72, 70, 74, 72, 70, 68, 66, 70],
        pulse: [100, 96, 94, 92, 88, 86, 90, 88, 84, 82, 80, 84],
        temp: [37.4, 37.5, 37.6, 37.4, 37.2, 37.1, 37.3, 37.4, 37.2, 37.0, 36.9, 37.0],
        rr: [20, 20, 18, 18, 18, 17, 18, 18, 17, 17, 16, 17],
        spo2: [97, 97, 98, 98, 98, 99, 98, 98, 99, 99, 99, 98],
        cvp: [9, 9, 8, 8, 8, 7, 8, 8, 7, 7, 7, 7],
        pain: [3, 3, 3, 2, 2, 2, 3, 2, 2, 1, 1, 2],
        abd: [90, 90, 89, 89, 88, 88, 87, 87, 86, 86, 85, 86],
        sed: ["2", "2", "2", "1", "1", "1", "1", "1", "1", "1", "1", "1"],
        urine: [120, 130, 140, 150, 140, 150, 160, 150, 160, 150, 140, 150],
        drain: [30, 30, 25, 20, 20, 15, 15, 10, 10, 0, 0, 0],
        notes: [
          "Midazolam 3 mg/jam IV; Fentanil 30 mcg/jam IV",
          "Persiapan ekstubasi, cek AGD",
          "Ekstubasi ETT no. 7,5, nasal kanul 3 LPM",
          "Meropenem 1 g IV / 8 jam",
          "Paracetamol 500 mg oral / 8 jam",
          "Fisioterapi dada, batuk efektif",
          "Omeprazole 40 mg IV / 24 jam",
          "Diet TKTP 1.700 kkal, toleransi baik",
          "Metoclopramide 10 mg IV / 8 jam",
          "Observasi pasca ekstubasi, tidak ada stridor",
          "Cek darah rutin pagi",
          "Posisi semi fowler, suction bersih"
        ]
      },
      {
        sbp: [124, 132, 128, 126, 130, 134, 128, 122, 120, 118, 116, 120],
        dbp: [76, 80, 78, 76, 80, 82, 78, 74, 72, 70, 70, 72],
        pulse: [82, 88, 86, 84, 90, 92, 88, 82, 78, 76, 74, 78],
        temp: [36.7, 37.0, 37.1, 37.2, 37.4, 37.5, 37.3, 37.0, 36.8, 36.7, 36.6, 36.7],
        rr: [18, 19, 18, 18, 20, 20, 19, 18, 17, 16, 16, 17],
        spo2: [98, 98, 97, 98, 97, 97, 98, 98, 99, 99, 99, 99],
        cvp: [7, 8, 8, 7, 8, 9, 8, 7, 6, 6, 6, 6],
        pain: [3, 4, 3, 3, 4, 4, 3, 2, 2, 2, 1, 2],
        abd: [86, 87, 88, 88, 89, 90, 89, 87, 86, 86, 85, 86],
        sed: ["2", "2", "2", "2", "2", "2", "2", "1", "1", "1", "1", "1"],
        urine: [130, 150, 160, 150, 160, 170, 160, 150, 150, 140, 140, 150],
        drain: [0, 0, 0, 0, 25, 20, 15, 10, 0, 0, 0, 0],
        notes: [
          "Meropenem 1 g IV / 8 jam (hari ke-3)",
          "Paracetamol 500 mg oral / 8 jam",
          "Mobilisasi duduk di tepi tempat tidur",
          "Diet TKTP 1.900 kkal, habis 75%",
          "Omeprazole 40 mg IV / 24 jam",
          "Fisioterapi napas, SpO2 98% udara ruangan",
          "Metoclopramide 10 mg IV / 8 jam",
          "Insulin sliding scale, GD 142 mg/dL",
          "Observasi tanda vital stabil",
          "Posisi miring kanan, kulit utuh",
          "Cek darah rutin pagi",
          "Pasien tidur tenang, tidak ada keluhan"
        ]
      },
      {
        sbp: [92, 84, 78, 72, 68, 64, 60, 58, 54, 48, 38, 0],
        dbp: [54, 48, 44, 40, 38, 36, 34, 32, 30, 28, 20, 0],
        pulse: [128, 136, 142, 148, 152, 150, 144, 132, 118, 92, 44, 0],
        temp: [38.7, 38.9, 39.0, 38.9, 38.7, 38.4, 38.0, 37.4, 36.8, 36.0, 35.2, 34.0],
        rr: [32, 26, 28, 30, 32, 34, 36, 34, 30, 24, 10, 0],
        spo2: [88, 92, 90, 88, 85, 82, 78, 72, 64, 52, 38, 0],
        cvp: [4, 5, 6, 7, 8, 9, 10, 11, 12, 10, 8, 0],
        pain: [6, 6, 5, 5, 4, 4, 3, 3, 2, 1, 0, 0],
        abd: [96, 98, 100, 102, 104, 105, 106, 108, 110, 112, 114, 114],
        sed: ["4", "6", "6", "6", "6", "6", "6", "6", "6", "6", "6", "6"],
        urine: [20, 10, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0],
        drain: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        notes: [
          "Dyspnea berat, RR 32, SpO2 88% dengan NRM 15 LPM",
          "Re-intubasi emergensi ETT 7,5; ventilator PC 20/PEEP 8/FiO2 100%",
          "Norepinefrin 0,2 mcg/kgBB/menit; MAP 60 mmHg",
          "AGD: pH 7,08 pCO2 62 pO2 68 HCO3 18; asidosis metabolik berat",
          "Oliguria, urine 5 ml/jam; evaluasi cairan dan perfusi",
          "DIC: trombosit 88, INR 2,4; perdarahan GI 250 ml",
          "Transfusi PRC 2 kantong dan FFP 2 kantong",
          "Diskusi keluarga: DNR, fokus kenyamanan pasien",
          "Vasopressor dinaikkan; akral dingin, mottling",
          "Bradikardi 44x/menit, SpO2 38%, tidak responsif",
          "Henti napas, asistol; resusitasi tidak dilakukan sesuai DNR",
          "Pasien meninggal 04:20; keluarga mendampingi"
        ]
      }
    ];
    const improvingProfiles = [
      {
        sbp: [98, 102, 106, 104, 110, 112, 116, 114, 118, 120, 118, 116],
        dbp: [58, 60, 62, 60, 64, 66, 68, 66, 70, 72, 70, 68],
        pulse: [118, 114, 110, 108, 104, 100, 96, 94, 90, 88, 86, 84],
        temp: [38.6, 38.5, 38.4, 38.3, 38.2, 38.0, 37.9, 37.8, 37.6, 37.5, 37.4, 37.3],
        rr: [26, 24, 24, 22, 22, 20, 20, 20, 18, 18, 18, 18],
        spo2: [92, 93, 94, 94, 95, 96, 96, 97, 97, 98, 98, 98],
        cvp: [6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10],
        pain: [4, 4, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1],
        abd: [88, 88, 87, 87, 86, 86, 85, 85, 84, 84, 83, 83],
        sed: ["2", "2", "2", "2", "2", "2", "1", "1", "1", "1", "1", "1"],
        urine: [60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 150, 160],
        drain: [20, 20, 15, 15, 10, 10, 5, 5, 0, 0, 0, 0],
        notes: [
          "Demam tinggi, menggigil; kultur darah diambil",
          "Cairan resusitasi RL 500 ml",
          "Norepinefrin 0,05 mcg/kgBB/menit",
          "Paracetamol 500 mg oral / 8 jam",
          "Hangatkan pasien, observasi perfusi",
          "Meropenem 1 g IV / 8 jam",
          "Urine output meningkat",
          "Tanda vital membaik",
          "Nafsu makan mulai pulih",
          "Diet cair 1.200 kkal",
          "Mobilisasi bertahap",
          "Pasien tidur tenang"
        ]
      },
      {
        sbp: [110, 114, 118, 116, 120, 122, 124, 122, 126, 124, 122, 120],
        dbp: [66, 68, 70, 68, 72, 74, 76, 74, 78, 76, 74, 72],
        pulse: [100, 98, 96, 94, 92, 90, 88, 86, 84, 82, 80, 80],
        temp: [37.8, 37.7, 37.6, 37.5, 37.4, 37.3, 37.2, 37.2, 37.1, 37.0, 37.0, 36.9],
        rr: [22, 20, 20, 20, 18, 18, 18, 18, 18, 17, 17, 17],
        spo2: [95, 96, 96, 97, 97, 98, 98, 98, 99, 99, 99, 99],
        cvp: [8, 8, 9, 9, 9, 10, 10, 10, 9, 9, 9, 9],
        pain: [3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1, 1],
        abd: [87, 86, 86, 85, 85, 84, 84, 83, 83, 82, 82, 82],
        sed: ["2", "2", "2", "2", "1", "1", "1", "1", "1", "1", "1", "1"],
        urine: [90, 100, 110, 120, 130, 140, 150, 150, 160, 160, 160, 170],
        drain: [10, 10, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0],
        notes: [
          "Sesak berkurang, SpO2 96% nasal kanul 3 LPM",
          "Cek AGD: pH 7,36 pCO2 42",
          "Norepinefrin diturunkan",
          "Meropenem hari ke-2",
          "Urine output 0,8 ml/kgBB/jam",
          "Diet TKTP 1.500 kkal",
          "Mobilisasi duduk",
          "Tidak ada demam 24 jam",
          "Fisioterapi napas",
          "Pasien lebih segar",
          "Observasi tanda vital stabil",
          "Rencana lepas O2"
        ]
      },
      {
        sbp: [120, 124, 126, 124, 128, 130, 128, 126, 128, 126, 124, 122],
        dbp: [74, 76, 78, 76, 80, 82, 80, 78, 80, 78, 76, 74],
        pulse: [88, 86, 84, 82, 80, 78, 78, 76, 74, 74, 72, 72],
        temp: [37.2, 37.1, 37.0, 37.0, 36.9, 36.9, 36.8, 36.8, 36.7, 36.7, 36.6, 36.6],
        rr: [18, 18, 18, 17, 17, 17, 17, 16, 16, 16, 16, 16],
        spo2: [98, 98, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99],
        cvp: [8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7],
        pain: [2, 2, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        abd: [84, 84, 83, 83, 82, 82, 81, 81, 80, 80, 80, 80],
        sed: ["1", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1"],
        urine: [140, 150, 160, 160, 170, 170, 160, 160, 150, 150, 140, 140],
        drain: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        notes: [
          "Nasal kanul 2 LPM, SpO2 99%",
          "Diet TKTP 1.700 kkal habis 80%",
          "Mobilisasi ke kursi",
          "Lepas kateter urin",
          "Cek darah rutin: leukosit turun",
          "Nyeri terkontrol",
          "Pasien berjalan dengan pendamping",
          "Edukasi mobilisasi",
          "Tidur nyenyak",
          "Tanda vital stabil",
          "Rencana pindah ruang",
          "Persiapan pulang"
        ]
      },
      {
        sbp: [124, 128, 130, 128, 132, 134, 132, 130, 132, 130, 128, 126],
        dbp: [76, 78, 80, 78, 82, 84, 82, 80, 82, 80, 78, 76],
        pulse: [80, 78, 76, 76, 74, 74, 72, 72, 72, 70, 70, 70],
        temp: [36.8, 36.7, 36.7, 36.6, 36.6, 36.5, 36.5, 36.5, 36.4, 36.4, 36.4, 36.4],
        rr: [16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16],
        spo2: [99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99],
        cvp: [7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7],
        pain: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        abd: [82, 82, 81, 81, 80, 80, 80, 80, 79, 79, 79, 79],
        sed: ["1", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1"],
        urine: [150, 160, 170, 170, 180, 180, 170, 170, 160, 160, 150, 150],
        drain: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        notes: [
          "SpO2 99% udara ruangan",
          "Diet TKTP 1.900 kkal habis",
          "Mobilisasi mandiri",
          "Pasien ceria, tidak nyeri",
          "Cek darah rutin pagi",
          "Rencana pulang besok",
          "Edukasi obat pulang",
          "Keluarga diberi edukasi",
          "Tanda vital stabil",
          "Luka operasi kering",
          "Pasien tidur tenang",
          "Siap pindah rawat jalan"
        ]
      }
    ];
    const isDying = isDyingEpisode(episode);
    const finalDay = day === window.U.todayISO();
    const p = expandHourlyProfile((isDying ? dyingProfiles : improvingProfiles)[phase]);

    return times.map(function (time, index) {
      const dying = isDying && phase === 3;
      const isDeathEntry = dying && finalDay && phase === 3 && index === 22;
      const ventilated = phase === 0 || (phase === 1 && index < 2) || (dying && index >= 1);
      const ventType = dying
        ? (index >= 1 ? "Ventilator" : "HFNC")
        : (ventilated ? "Ventilator" : (phase >= 2 && index >= 8 ? "Room air" : "Nasal kanul"));
      const fio2 = dying
        ? (index >= 1 ? "100%" : "15 LPM")
        : (ventilated
          ? (phase === 0 ? (index < 6 ? "40%" : "35%") : "35%")
          : (phase === 1 ? (index < 8 ? "3 LPM" : "2 LPM") : (index >= 8 || phase >= 3 ? "-" : "2 LPM")));
      const gcsE = dying ? (index === 0 ? 3 : 1) : (phase === 0 ? 3 : (phase === 1 && index < 2 ? 3 : 4));
      const gcsM = dying ? (index === 0 ? 5 : (index >= 8 ? 2 : 4)) : (phase === 0 ? 5 : (phase === 1 && index < 2 ? 5 : 6));
      const gcsV = dying ? (index === 0 ? 3 : 1) : (phase === 0 ? 1 : (phase === 1 && index < 2 ? 1 : (index < 4 ? 4 : 5)));
      const motor = dying ? (index >= 8 ? "2" : (index >= 1 ? "4" : "5")) : (phase === 0 || (phase === 1 && index < 2) ? "4" : "5");
      const bab = dying ? (index === 6 ? 100 : 0) : (phase > 0 && index === 6 ? 100 : 0);
      const hd = phase === 0 && index === 4 ? [{ time: "10:00", volume: 1200, note: "HD 4 jam, UF 1.200 ml" }] : [];
      let pd = [];
      if (phase === 0 && index === 0) pd = [{ time: "06:00", volume: 100, note: "Drain luka operasi" }];
      if (phase === 0 && index === 12) pd = [{ time: "18:00", volume: 75, note: "Drain luka operasi" }];
      if (phase === 1 && index === 2) pd = [{ time: "08:00", volume: 50, note: "Drain luka operasi" }];
      if (phase === 2 && index === 8) pd = [{ time: "14:00", volume: 25, note: "Drain luka operasi" }];
      if (dying && index === 12) pd = [{ time: "18:00", volume: 250, note: "Perdarahan GI / melena" }];
      const entryDate = Number(time.slice(0, 2)) < 6 ? shiftISODate(day, 1) : day;
      const entryTime = isDeathEntry ? "04:20" : time;

      return {
        id: "FS-SAMPLE-" + suffix + "-D" + (phase + 1) + "-" + entryTime.replace(":", ""),
        date: entryDate,
        time: entryTime,
        recordedAt: entryDate + "T" + entryTime + ":00+07:00",
        recordedBy: "Ns. Rina Kartika",
        vitals: {
          sbp: p.sbp[index],
          dbp: p.dbp[index],
          map: Math.round((p.sbp[index] + 2 * p.dbp[index]) / 3),
          pulse: p.pulse[index],
          temp: p.temp[index],
          rr: p.rr[index],
          spo2: p.spo2[index],
          cvp: p.cvp[index],
          painScale: p.pain[index],
          incubatorTemp: null,
          abdominalCircumference: p.abd[index],
          sedationScale: p.sed[index],
          gcsE: gcsE,
          gcsM: gcsM,
          gcsV: gcsV,
          capillary: dying ? (index === 0 ? 4 : 5) : 2,
          consciousness: dying ? (index === 0 ? "Somnolen" : "Koma") : ((phase === 0 && index < 3) || (phase === 1 && index < 2) ? "Somnolen" : "Compos mentis"),
          ekg: dying ? (index >= 10 ? "Asistol" : (index >= 7 ? "Bradikardi" : "Sinus takikardi")) : (phase === 0 && index < 6 ? "Sinus takikardi" : "Sinus rhythm"),
          ekgPhoto: "",
          iabp: "",
          reflexLeft: dying && index >= 8 ? "-" : "+",
          reflexRight: dying && index >= 8 ? "-" : "+"
        },
        motor: { upperRight: motor, upperLeft: motor, lowerRight: motor, lowerLeft: motor },
        ventilation: {
          type: ventType,
          peep: ventilated ? (dying ? 8 : 5) : null,
          rate: ventilated ? (dying ? 24 : p.rr[index]) : p.rr[index],
          tidalVolume: ventilated ? 450 : null,
          minuteVolume: ventilated ? Math.round((dying ? 24 : p.rr[index]) * 450 / 100) / 10 : null,
          expiratoryTidalVolume: ventilated ? 450 : null,
          inspiratoryTime: ventilated ? 1.0 : null,
          pp: ventilated ? (dying ? 20 : 18) : null,
          pressureFlow: ventilated ? (dying ? "PC 20 / PEEP 8" : "PC 18 / PEEP 5") : "",
          fio2: fio2,
          ettSize: "7,5",
          ettLimit: "22 cm",
          intubationAt: dying ? day + "T08:00" : U.todayISO(-2) + "T04:30",
          extubationAt: dying ? "" : (phase > 0 ? U.todayISO(-1) + "T10:00" : "")
        },
        intake: dying
          ? [{ name: "NaCl 0.9%", volume: 25, hours: 1 }]
          : (phase === 0
            ? [{ name: "RL", volume: 65, hours: 1 }, { name: "NaCl 0.9%", volume: 60, hours: 1 }]
            : [{ name: "RL", volume: 65, hours: 1 }, { name: "Ring AS", volume: 65, hours: 1 }]),
        ngt: dying
          ? { name: "", volume: 0, hours: 0 }
          : (phase === 0
            ? { name: "", volume: 0, hours: 0 }
            : { name: "Olime", volume: index % 2 === 0 ? 50 : 0, hours: 1 }),
        output: {
          urine: Math.round(p.urine[index] / 2),
          drainWsd: Math.round(p.drain[index] / 2),
          ngtVomit: 0,
          drain2: 0,
          bab: bab,
          babNote: dying && bab ? "Melena" : (bab ? "Lembek" : ""),
          iwl: 20
        },
        hemodialisa: hd,
        pendarahan: pd,
        notes: dying && phase === 3 && !finalDay && index >= 22 ? "Henti napas, asistol; resusitasi tidak dilakukan sesuai DNR" : p.notes[index],
        soap: buildSampleSoap(phase, index, isDying, finalDay)
      };
    });
  }

  function buildSampleLabs(episode, date, dayIndex) {
    const day = date || (episode && episode.admission && episode.admission.date) || U.todayISO();
    const phase = Math.max(0, Math.min(3, Number(dayIndex) || 0));
    const suffix = String((episode && episode.id) || "").replace(/[^0-9]/g, "").slice(-6) || "000001";
    const isDying = isDyingEpisode(episode);
    const sourceProfiles = isDying ? LAB_PROFILES : IMPROVING_LAB_PROFILES;
    if (Number(dayIndex) >= 4 && isDying) {
      const criticalTimes = ["00:00", "02:00", "04:00"];
      const criticalValues = {
        trombosit: [88, 64, 42],
        leukosit: [22.8, 26.4, 30.2],
        hematokrit: [28.5, 24.1, 18.2],
        hemoglobin: [8.9, 7.6, 5.8],
        laktat: [6.8, 8.2, 12.4]
      };
      return criticalTimes.map(function (time, index) {
        return {
          id: "LAB-SAMPLE-" + suffix + "-D" + (phase + 1) + "-A" + (index + 1),
          itemId: null,
          panel: "Pemeriksaan Laboratorium",
          date: day,
          time: time,
          recordedAt: day + "T" + time + ":00",
          results: Object.assign({}, sourceProfiles[phase], {
            trombosit: criticalValues.trombosit[index],
            leukosit: criticalValues.leukosit[index],
            hematokrit: criticalValues.hematokrit[index],
            hemoglobin: criticalValues.hemoglobin[index],
            laktat: criticalValues.laktat[index]
          })
        };
      });
    }
    const dyingPanels = [
      [
        { time: "06:00", results: { trombosit: 182, leukosit: 14.6, hematokrit: 34.2, hemoglobin: 11.4 } },
        { time: "18:00", results: { trombosit: 196, leukosit: 13.2, hematokrit: 35.1, hemoglobin: 11.8 } }
      ],
      [
        { time: "06:00", results: { trombosit: 214, leukosit: 11.8, hematokrit: 36.8, hemoglobin: 12.1 } },
        { time: "18:00", results: { trombosit: 232, leukosit: 10.7, hematokrit: 37.9, hemoglobin: 12.5 } }
      ],
      [
        { time: "06:00", results: { trombosit: 268, leukosit: 8.9, hematokrit: 40.2, hemoglobin: 13.6 } },
        { time: "18:00", results: { trombosit: 251, leukosit: 9.4, hematokrit: 39.4, hemoglobin: 13.2 } }
      ],
      [
        { time: "06:00", results: { trombosit: 88, leukosit: 22.8, hematokrit: 28.5, hemoglobin: 8.9 } },
        { time: "18:00", results: { trombosit: 64, leukosit: 26.4, hematokrit: 24.1, hemoglobin: 7.6 } }
      ]
    ];
    const improvingPanels = [
      [
        { time: "06:00", results: { trombosit: 170, leukosit: 15.6, hematokrit: 32.0, hemoglobin: 10.8 } },
        { time: "18:00", results: { trombosit: 182, leukosit: 14.8, hematokrit: 33.0, hemoglobin: 11.2 } }
      ],
      [
        { time: "06:00", results: { trombosit: 205, leukosit: 12.4, hematokrit: 34.5, hemoglobin: 11.6 } },
        { time: "18:00", results: { trombosit: 220, leukosit: 11.6, hematokrit: 35.8, hemoglobin: 12.0 } }
      ],
      [
        { time: "06:00", results: { trombosit: 240, leukosit: 10.8, hematokrit: 37.0, hemoglobin: 12.2 } },
        { time: "18:00", results: { trombosit: 255, leukosit: 9.8, hematokrit: 38.0, hemoglobin: 12.6 } }
      ],
      [
        { time: "06:00", results: { trombosit: 280, leukosit: 8.2, hematokrit: 40.0, hemoglobin: 13.0 } },
        { time: "18:00", results: { trombosit: 290, leukosit: 7.8, hematokrit: 40.5, hemoglobin: 13.2 } }
      ]
    ];
    const panels = isDying ? dyingPanels : improvingPanels;
    return panels[phase].map(function (panel, index) {
      return {
        id: "LAB-SAMPLE-" + suffix + "-D" + (phase + 1) + "-" + (index + 1),
        itemId: null,
        panel: "Pemeriksaan Laboratorium",
        date: day,
        time: panel.time,
        recordedAt: day + "T" + panel.time + ":00",
        results: Object.assign({}, sourceProfiles[phase], panel.results)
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
        diagnosis: "Fraktur femur tertutup â€” kecelakaan lalu lintas",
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
          tariffGroup: "Tarif Jasa Raharja â€” VIP",
          payerCategory: "Badan Penyelenggara Jaminan Kecelakaan Lalu Lintas",
          cobType: "C",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-26T14:20:00+07:00",
          notes: "Penjamin pertama â€” kecelakaan lalu lintas."
        },
        {
          order: 2,
          payerId: "bpjs",
          role: "second",
          cardNo: "0001234567890",
          policyNo: "0001234567890",
          useCard: "Kartu BPJS",
          tariffGroup: "Tarif INA-CBG â€” Kelas VIP",
          payerCategory: "Badan Penyelenggara Jaminan Sosial",
          cobType: "C",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-26T14:20:00+07:00",
          notes: "COB C â€” BPJS Second Payor. Didaftarkan bersamaan saat admisi."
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
      regulationRef: "Aturan Program JKN â€” BPJS Kesehatan",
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
          tariffGroup: "Tarif INA-CBG â€” Kelas 1",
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
          tariffGroup: "Tarif JKN â€” Kelas VIP",
          payerCategory: "Badan Penyelenggara Jaminan Sosial",
          cobType: "B",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-30T11:15:00+07:00",
          notes: "KAPJ â€” BPJS Kesehatan sebagai penjamin pertama sebesar 75% tarif JKN."
        },
        {
          order: 2,
          payerId: "private",
          role: "supplementary",
          cardNo: "ASB-2026-00421",
          policyNo: "POL-ASB-99821",
          useCard: "Kartu Asuransi",
          tariffGroup: "Tarif Asuransi Tambahan â€” VIP",
          payerCategory: "Asuransi Kesehatan Tambahan",
          cobType: "B",
          validFrom: "2026-01-01",
          validTo: "2027-12-31",
          status: "validated",
          effectiveAt: "2026-11-30T11:15:00+07:00",
          notes: "KAPJ â€” asuransi tambahan menanggung selisih biaya sesuai polis dan batas 175% tarif JKN."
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
      farmasi: {
        payer: "umum",
        items: [
          { id: "1298177200", code: "1298177200", name: "Paracetamol 500 mg", unit: "Tablet", category: "Analgesik / Antipiretik", qty: 2, hargaPT: 4000, hargaRS: 5000 },
          { id: "1298177400", code: "1298177400", name: "Ceftriaxone 1 g", unit: "Vial", category: "Antibiotik", qty: 1, hargaPT: 40000, hargaRS: 50000 },
          { id: "1298177500", code: "1298177500", name: "Omeprazole 40 mg", unit: "Vial", category: "Gastrointestinal", qty: 1, hargaPT: 12000, hargaRS: 15000 }
        ]
      },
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
    BILLING_CLASSES: BILLING_CLASSES,
    BILLING_CLASS_GROUPS: BILLING_CLASS_GROUPS,
    ITEM_40: ITEM_40,
    ITEM_10: ITEM_10
  };
  window.createSeedState = createSeedState;
  window.buildDemoFlowsheet = buildDemoFlowsheet;
  window.buildDemoLabs = buildDemoLabs;
  window.buildSampleFlowsheet = buildSampleFlowsheet;
  window.buildSampleLabs = buildSampleLabs;
})();
