(function () {
  "use strict";

  const U = window.U;
  const Store = window.Store;
  const C = window.C;
  App.modals = App.modals || {};

  App.modals.addItem = function (episode) {
    C.openModal({
      title: "Tambah layanan rawat inap",
      subtitle: "Item baru masuk ke episode yang sama. Total biaya RS akan dihitung ulang.",
      body: '<form id="add-item-form" data-form="save-item"><input type="hidden" name="episodeId" value="' + U.escapeAttr(episode.id) + '">' +
        '<div class="form-grid"><div class="form-group"><label class="field-label" for="item-code">Kode item <span class="req">*</span></label><input class="input" id="item-code" name="code" value="TND-NEW" required></div><div class="form-group"><label class="field-label" for="item-category">Kategori</label><select class="select" id="item-category" name="category"><option>Tindakan Medis</option><option>Akomodasi</option><option>Farmasi</option><option>Penunjang</option><option>Tindakan Keperawatan</option><option>Rehabilitasi</option><option>Administrasi</option></select></div><div class="form-group span-2"><label class="field-label" for="item-name">Nama layanan <span class="req">*</span></label><input class="input" id="item-name" name="name" value="Tindakan medis tambahan" required></div><div class="form-group"><label class="field-label" for="item-unit">Satuan</label><input class="input" id="item-unit" name="unit" value="Tindakan"></div><div class="form-group"><label class="field-label" for="item-date">Tanggal layanan</label><input class="input" id="item-date" name="serviceDate" type="date" value="' + U.todayISO() + '"></div><div class="form-group"><label class="field-label" for="item-qty">Qty</label><input class="input" id="item-qty" name="qty" type="number" min="1" step="1" value="1" data-item-qty></div><div class="form-group"><label class="field-label" for="item-price">Tarif satuan</label><input class="input" id="item-price" name="unitPrice" type="number" min="0" step="1000" value="500000" data-item-price></div><div class="form-group span-2"><div class="summary-total"><span>Nilai bersih item</span><strong id="item-net-preview">Rp500.000</strong></div></div></div>' +
        '<div class="alert alert-blue mt-2">' + U.icon("info", 18) + "<div><strong>Guardrail</strong><span class=\"text-sm\">Item hanya dapat ditambahkan sebelum klaim diproses. Setelah klaim berjalan, perubahan billing memerlukan koreksi terotorisasi.</span></div></div></form>",
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="add-item-form" class="btn btn-primary">' + U.icon("plus", 15) + "Tambah layanan</button>"
    });
  };

  App.modals.addGuarantor = function (episode) {
    const firstPayer = Store.getPayerForOrder(episode, 1);
    C.openModal({
      title: "Tambah penjamin kedua",
      subtitle: "Aktifkan CoB di tengah perawatan tanpa membuat episode baru.",
      size: "md",
      body: '<form id="add-guarantor-form" data-form="save-guarantor"><input type="hidden" name="episodeId" value="' + U.escapeAttr(episode.id) + '">' +
        '<div class="alert alert-amber mb-3">' + U.icon("alertTriangle", 19) + "<div><strong>Tarif awal tidak berubah</strong><span class=\"text-sm\">Penjamin pertama tetap " + U.escapeHtml(firstPayer ? firstPayer.name : "-") + ". Transaksi yang sudah tercatat tidak dihitung ulang otomatis. Perubahan tarif/histori membutuhkan otorisasi supervisor.</span></div></div>" +
        '<div class="form-grid"><div class="form-group"><label class="field-label" for="g-payer">Penjamin kedua <span class="req">*</span></label><select class="select" id="g-payer" name="payerId">' + Store.getPayers().filter(function (payer) {
          return firstPayer && payer.id !== firstPayer.id;
        }).map(function (payer) {
          return '<option value="' + payer.id + '" ' + (payer.id === "bpjs" ? "selected" : "") + ">" + U.escapeHtml(payer.name) + "</option>";
        }).join("") + '</select></div><div class="form-group"><label class="field-label" for="g-card">No. peserta / kartu <span class="req">*</span></label><input class="input" id="g-card" name="cardNo" value="0001234567890" required></div><div class="form-group"><label class="field-label" for="g-policy">No. polis</label><input class="input" id="g-policy" name="policyNo" value="-"></div><div class="form-group"><label class="field-label" for="g-cardtype">Tipe kartu</label><select class="select" id="g-cardtype" name="useCard"><option>Kartu BPJS</option><option>Kartu Asuransi</option><option>Kartu Jaminan</option></select></div><div class="form-group"><label class="field-label" for="g-tariff">Group tarif</label><input class="input" id="g-tariff" name="tariffGroup" value="Tarif INA-CBG — ' + U.escapeAttr(episode.admission.class) + '"></div><div class="form-group"><label class="field-label" for="g-cob">Tipe COB</label><select class="select" id="g-cob" name="cobType">' + window.SIMRS_CONST.COB_TYPES.map(function (type) {
          return '<option value="' + type.value + '" ' + (type.value === "C" ? "selected" : "") + ">" + U.escapeHtml(type.label) + "</option>";
        }).join("") + '</select></div><div class="form-group"><label class="field-label" for="g-from">Berlaku dari</label><input class="input" id="g-from" name="validFrom" type="date" value="' + U.todayISO() + '"></div><div class="form-group"><label class="field-label" for="g-to">Berlaku sampai</label><input class="input" id="g-to" name="validTo" type="date" value="2027-12-31"></div><div class="form-group"><label class="field-label" for="g-effective">Waktu efektif CoB</label><input class="input" id="g-effective" name="effectiveAt" type="datetime-local" value="' + new Date().toISOString().slice(0, 16) + '"></div><div class="form-group span-2"><label class="field-label" for="g-reason">Alasan penambahan <span class="req">*</span></label><textarea class="textarea" id="g-reason" name="reason" required placeholder="Contoh: dokumen kepesertaan baru diterima, koordinasi pembiayaan disetujui."></textarea></div></div></form>',
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="add-guarantor-form" class="btn btn-primary">' + U.icon("userplus", 15) + "Aktifkan CoB"
    });
  };

  App.modals.editDiagnosis = function (episode) {
    C.openModal({
      title: "Edit diagnosis & prosedur",
      subtitle: "Perubahan data klinis akan tercatat di audit trail.",
      body: '<form id="edit-diagnosis-form" data-form="save-diagnosis"><input type="hidden" name="episodeId" value="' + U.escapeAttr(episode.id) + '"><div class="form-grid"><div class="form-group span-2"><label class="field-label" for="dx-diagnosis">Diagnosis utama</label><input class="input" id="dx-diagnosis" name="diagnosis" value="' + U.escapeAttr(episode.admission.diagnosis) + '" required></div><div class="form-group"><label class="field-label" for="dx-icd10">ICD-10</label><input class="input" id="dx-icd10" name="icd10" value="' + U.escapeAttr(episode.admission.icd10) + '"></div><div class="form-group"><label class="field-label" for="dx-icd9">ICD-9 / prosedur</label><input class="input" id="dx-icd9" name="icd9" value="' + U.escapeAttr(episode.admission.icd9) + '"></div><div class="form-group span-2"><label class="field-label" for="dx-procedure">Nama prosedur</label><input class="input" id="dx-procedure" name="procedure" value="' + U.escapeAttr(episode.admission.procedure) + '"></div></div><div class="alert alert-blue mt-3">' + U.icon("clipboard", 18) + "<div><strong>Catatan koder</strong><span class=\"text-sm\">Setelah koding dikunci, perubahan diagnosis memerlukan pembukaan kembali koding.</span></div></div></form>",
      footer: '<button type="button" class="btn" data-action="close-modal">Batal</button><button type="submit" form="edit-diagnosis-form" class="btn btn-primary">' + U.icon("check", 15) + "Simpan diagnosis"
    });
  };
})();
