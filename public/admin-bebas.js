// Nama dan nomor part boleh sama: di database dibedakan dengan karakter tak terlihat
(() => {
  const simpanAsli = $('form').onsubmit;
  $('form').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const part = f.nomor_part.value.trim().split(' / ')[0];
    let nama = f.nama.value.trim();
    // samakan dengan aturan database yang menambahkan nomor part ke nama
    if (part && !nama.includes(part)) nama += ' ' + part;
    for (;;) {
      let q = db.from('produk').select('id').eq('nama', nama);
      if (edit) q = q.neq('id', edit);
      const { data, error } = await q;
      if (error) return info('Gagal menyimpan: ' + error.message);
      if (!data.length) break;
      nama += '\u200B';
    }
    f.nama.value = nama;
    await simpanAsli({ preventDefault() {}, target: e.target });
  };
})();
