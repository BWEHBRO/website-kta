// Tempel di Google Sheets > Extensions > Apps Script
const EMAIL = 'kemalaterangabadi@gmail.com';

function lembar() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName('Pesanan');
  if (!s) {
    s = ss.insertSheet('Pesanan');
    s.appendRow(['Nomor', 'Waktu', 'Nama', 'WhatsApp', 'Alamat', 'Truk', 'Barang', 'Catatan', 'Status', 'Resi']);
  }
  return s;
}
// cegah teks pembeli dibaca sebagai rumus
const aman = (v) =>
  String(v || '')
    .slice(0, 500)
    .replace(/^([=+\-@])/, "'$1");
const json = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (!d.nama || !d.wa || !d.alamat || !d.isi) return json({ error: 'Data kurang' });
  const id = 'KTA-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  lembar().appendRow([id, new Date(), aman(d.nama), "'" + String(d.wa).slice(0, 20), aman(d.alamat), aman(d.truk), aman(d.isi), aman(d.catatan), 'Menunggu konfirmasi', '']);
  MailApp.sendEmail(EMAIL, 'Pesanan baru ' + id, [d.nama, d.wa, d.alamat, d.truk, d.isi, d.catatan].join('\n'));
  return json({ id: id });
}

function doGet(e) {
  const r = lembar()
    .getDataRange()
    .getValues()
    .find((x, i) => i > 0 && x[0] === e.parameter.id);
  return json(r ? { status: r[8], resi: r[9] } : {});
}
