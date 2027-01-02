const KOLOM = ['nama', 'nomor_part', 'kategori', 'merek_truk', 'harga', 'diskon'];
const PER_KIRIM = 500;
let siap = [];

$('panel').insertAdjacentHTML(
  'afterbegin',
  `<div class="kotak">
  <h2>Unggah Excel</h2>
  <p><button type="button" id="contoh" class="abu">Unduh template</button></p>
  <input type="file" id="excel" accept=".xlsx,.xls,.csv">
  <div id="pratinjau" class="tabel"></div>
  <button type="button" id="impor" hidden>Simpan ke database</button>
  <h2>Unggah banyak foto</h2>
  <p>Nama file = salah satu nomor part barang, contoh: ABC-123.jpg</p>
  <input type="file" id="banyak" accept="image/jpeg,image/png,image/webp" multiple>
</div>`,
);

$('contoh').onclick = () => {
  const buku = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(buku, XLSX.utils.aoa_to_sheet([KOLOM]), 'Produk');
  XLSX.writeFile(buku, 'template-produk.xlsx');
};

// satu sel boleh berisi banyak nomor part (baris baru, koma, titik koma, garis miring, atau spasi)
const pecahNomor = (v) =>
  String(v)
    .split(/[\r\n;,/]+/)
    .flatMap((s) => {
      s = s.trim();
      return /^\d{6,}(\s+\d{6,})+$/.test(s) ? s.split(/\s+/) : [s];
    })
    .filter(Boolean);

$('excel').onchange = async (e) => {
  siap = [];
  $('impor').hidden = true;
  $('pratinjau').innerHTML = '';
  const file = e.target.files[0];
  if (!file) return;
  try {
    const buku = XLSX.read(await file.arrayBuffer());
    const baris = XLSX.utils.sheet_to_json(buku.Sheets[buku.SheetNames[0]], { defval: '' });
    if (!baris.length) throw new Error('File kosong.');
    const hilang = KOLOM.filter((k) => !(k in baris[0]));
    if (hilang.length) throw new Error('Kolom tidak ada: ' + hilang.join(', '));
    const { data: merek, error } = await db.from('merek').select('nama');
    if (error) throw error;
    const dikenal = merek.map((m) => m.nama),
      namaAda = new Set(),
      salah = [];
    let kembar = 0;
    const angka = (v) => (String(v).trim() === '' ? null : Number(v));

    siap = baris.map((b, i) => {
      const nomor = pecahNomor(b.nomor_part);
      const x = {
        nama: String(b.nama).trim(),
        nomor_part: nomor.join(' / ') || null,
        kategori: String(b.kategori).trim(),
        merek_truk: String(b.merek_truk)
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean),
        harga: angka(b.harga),
        diskon: angka(b.diskon) ?? 0,
      };
      const no = `Baris ${i + 2}: `;
      if (!x.nama || !x.kategori) salah.push(no + 'nama dan kategori wajib diisi');
      // nomor part pertama ditambahkan ke nama; kalau masih kembar diberi (2), (3), ...
      if (nomor[0] && !x.nama.includes(nomor[0])) x.nama += ' ' + nomor[0];
      const asli = x.nama;
      for (let n = 2; namaAda.has(x.nama); n++) x.nama = asli + '\u200B'.repeat(n - 1);
      if (x.nama !== asli) kembar++;
      namaAda.add(x.nama);
      if (x.harga !== null && !(Number.isInteger(x.harga) && x.harga >= 0)) salah.push(no + 'harga harus angka saja');
      if (!(Number.isInteger(x.diskon) && x.diskon >= 0 && x.diskon <= 100)) salah.push(no + 'diskon harus 0-100');
      x.merek_truk.filter((m) => !dikenal.includes(m)).forEach((m) => salah.push(no + 'merek tidak dikenal: ' + m));
      return x;
    });
    if (salah.length) {
      siap = [];
      const sisa = salah.length - 50;
      $('pratinjau').innerHTML =
        '<p><b>Perbaiki dulu:</b></p>' +
        salah
          .slice(0, 50)
          .map((s) => aman(s))
          .join('<br>') +
        (sisa > 0 ? `<p>dan ${sisa} kesalahan lain.</p>` : '');
      return;
    }
    const catatan = kembar ? ` ${kembar} barang bernama kembar diberi nomor urut.` : '';
    $('pratinjau').innerHTML = `<p>${siap.length} barang siap disimpan.${catatan}</p><table><tr>${KOLOM.map((k) => `<th>${k}</th>`).join('')}</tr>${siap
      .slice(0, 10)
      .map((x) => `<tr>${KOLOM.map((k) => `<td>${aman(Array.isArray(x[k]) ? x[k].join('; ') : x[k])}</td>`).join('')}</tr>`)
      .join('')}</table>`;
    $('impor').hidden = false;
  } catch (err) {
    $('pratinjau').textContent = err.message;
  }
};

$('impor').onclick = async () => {
  if (!confirm(`Simpan ${siap.length} barang? Barang bernama sama akan ditimpa.`)) return;
  $('impor').disabled = true;
  let tersimpan = 0;
  for (let i = 0; i < siap.length; i += PER_KIRIM) {
    const potongan = siap.slice(i, i + PER_KIRIM);
    info(`Menyimpan ${i + potongan.length} dari ${siap.length}...`);
    const { error } = await db.from('produk').upsert(potongan, { onConflict: 'nama' });
    if (error) {
      $('impor').disabled = false;
      muatProduk();
      return info(`Berhenti: ${tersimpan} tersimpan. ${error.message}. Klik Simpan lagi, aman diulang.`);
    }
    tersimpan += potongan.length;
  }
  $('impor').disabled = false;
  $('impor').hidden = true;
  $('excel').value = '';
  $('pratinjau').innerHTML = '';
  info(`${tersimpan} barang tersimpan.`);
  muatProduk();
};

$('banyak').onchange = async (e) => {
  const input = e.target;
  const files = [...input.files];
  const gagal = [];
  let berhasil = 0;
  input.disabled = true;
  for (const [i, file] of files.entries()) {
    info(`Mengunggah ${i + 1} dari ${files.length}: ${file.name}`);
    try {
      const part = file.name.replace(/\.[^.]+$/, '').trim();
      const { data: hasil, error: salahCari } = await db
        .from('produk')
        .select('id,nomor_part')
        .ilike('nomor_part', `%${part.replace(/[\\%_]/g, '\\$&')}%`);
      if (salahCari) throw salahCari;
      // cocok kalau salah satu nomor part sama persis dengan nama file
      const cocok = hasil.filter((p) => p.nomor_part.toLowerCase().split(' / ').includes(part.toLowerCase()));
      if (!cocok.length) throw new Error('nomor part tidak ditemukan');
      const url = await unggahFoto(file, part);
      const { error } = await db
        .from('produk')
        .update({ foto_url: url })
        .in(
          'id',
          cocok.map((p) => p.id),
        );
      if (error) throw error;
      berhasil++;
    } catch (err) {
      gagal.push(`${file.name} (${err.message})`);
    }
  }
  input.disabled = false;
  input.value = '';
  info(`${berhasil} foto terpasang.` + (gagal.length ? ` ${gagal.length} gagal: ` + gagal.slice(0, 20).join(', ') : ''));
  muatProduk();
};
