// ===== admin.js =====
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
const info = (t) => ($('pesan').textContent = t);
const aman = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PER_HALAMAN = 50;
let produk = [], // hanya produk di halaman yang sedang tampil
  edit = null,
  halaman = 0,
  cari = '',
  urutanMuat = 0;

const tabelProduk = $('daftar').closest('table');
tabelProduk.insertAdjacentHTML('beforebegin', '<input type="search" id="cariProduk" placeholder="Cari nama atau nomor part">');
tabelProduk.insertAdjacentHTML(
  'afterend',
  `<p><button type="button" id="sebelum" class="abu">Sebelumnya</button>
  <span id="infoHalaman"></span>
  <button type="button" id="sesudah" class="abu">Berikutnya</button></p>`,
);

async function mulai() {
  const {
    data: { session },
  } = await db.auth.getSession();
  let admin = false;
  if (session) {
    const { data } = await db.from('admins').select('user_id').eq('user_id', session.user.id);
    admin = !!data?.length;
    if (!admin) info('Akun ini bukan admin.');
  }
  $('login').hidden = admin;
  $('panel').hidden = !admin;
  $('keluar').hidden = !session;
  if (admin) {
    await muatMerek();
    await muatProduk();
  }
}

async function muatMerek() {
  const { data, error } = await db.from('merek').select('nama').order('urutan');
  if (error) return info(error.message);
  $('merek').innerHTML = data.map((m) => `<label class="cek"><input type="checkbox" name="truk" value="${aman(m.nama)}">${aman(m.nama)}</label>`).join('');
}

async function muatProduk() {
  const nomor = ++urutanMuat;
  const awal = halaman * PER_HALAMAN;
  let q = db.from('produk').select('*', { count: 'exact' });
  // Tanda baca ini merusak sintaks filter, jadi diganti spasi
  const kata = cari.replace(/[,()"\\%*]/g, ' ').trim();
  if (kata) q = q.or(`nama.ilike.%${kata}%,nomor_part.ilike.%${kata}%`);
  const { data, error, count } = await q
    .order('nama')
    .order('id')
    .range(awal, awal + PER_HALAMAN - 1);
  if (nomor !== urutanMuat) return; // sudah ada pencarian yang lebih baru
  if (halaman > 0 && (error?.code === 'PGRST103' || data?.length === 0)) {
    halaman--;
    return muatProduk();
  }
  if (error) return info(error.message);
  produk = data;
  const jumlahHalaman = Math.max(1, Math.ceil(count / PER_HALAMAN));
  $('infoHalaman').textContent = `Halaman ${halaman + 1} dari ${jumlahHalaman} (${count} produk)`;
  $('sebelum').disabled = halaman === 0;
  $('sesudah').disabled = halaman + 1 >= jumlahHalaman;
  $('daftar').innerHTML =
    data
      .map(
        (p) => `<tr>
    <td>${p.foto_url ? `<img src="${aman(p.foto_url)}" alt="" loading="lazy">` : '-'}</td>
    <td>${aman(p.nama)}<br><small>${aman(p.kategori)}</small></td>
    <td>${aman(p.nomor_part)}</td>
    <td>${p.harga == null ? 'Hubungi kami' : 'Rp' + p.harga.toLocaleString('id-ID')}</td>
    <td>${p.diskon}%</td>
    <td>${p.aktif ? 'Tampil' : 'Disembunyikan'}</td>
    <td><button data-ubah="${p.id}">Ubah</button> <button class="merah" data-hapus="${p.id}">Hapus</button></td>
  </tr>`,
      )
      .join('') || `<tr><td colspan="7">${kata ? 'Tidak ditemukan.' : 'Belum ada produk.'}</td></tr>`;
}

let tundaCari;
$('cariProduk').oninput = (e) => {
  clearTimeout(tundaCari);
  tundaCari = setTimeout(() => {
    cari = e.target.value;
    halaman = 0;
    muatProduk();
  }, 300);
};
$('sebelum').onclick = () => {
  halaman--;
  muatProduk();
};
$('sesudah').onclick = () => {
  halaman++;
  muatProduk();
};

function kosongkan() {
  edit = null;
  $('form').reset();
  $('judul').textContent = 'Tambah produk';
}

$('login').onsubmit = async (e) => {
  e.preventDefault();
  info('Memeriksa...');
  const f = e.target.elements;
  const { error } = await db.auth.signInWithPassword({ email: f.email.value, password: f.password.value });
  if (error) return info('Gagal masuk: ' + error.message);
  e.target.reset();
  info('');
  mulai();
};

$('keluar').onclick = async () => {
  await db.auth.signOut();
  location.reload();
};
$('batal').onclick = kosongkan;

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  const data = {
    nama: f.nama.value.trim(),
    nomor_part: f.nomor_part.value.trim() || null,
    kategori: f.kategori.value.trim(),
    harga: f.harga.value === '' ? null : Number(f.harga.value),
    diskon: Number(f.diskon.value || 0),
    merek_truk: [...document.querySelectorAll('[name=truk]:checked')].map((x) => x.value),
    aktif: f.aktif.checked,
  };
  $('simpan').disabled = true;
  info('Menyimpan...');
  try {
    const file = f.foto.files[0];
    if (file) data.foto_url = await unggahFoto(file, data.nomor_part || 'produk');
    const q = edit ? db.from('produk').update(data).eq('id', edit) : db.from('produk').insert(data);
    const { error } = await q;
    if (error) throw error;
    kosongkan();
    info('Produk tersimpan.');
    await muatProduk();
  } catch (err) {
    info('Gagal menyimpan: ' + err.message);
  }
  $('simpan').disabled = false;
};

$('daftar').onclick = async (e) => {
  const { ubah, hapus } = e.target.dataset;
  const p = produk.find((x) => x.id == (ubah || hapus));
  if (!p) return;
  if (ubah) {
    kosongkan();
    edit = p.id;
    const f = $('form').elements;
    ['nama', 'nomor_part', 'kategori', 'harga', 'diskon'].forEach((k) => (f[k].value = p[k] ?? ''));
    f.aktif.checked = p.aktif;
    document.querySelectorAll('[name=truk]').forEach((c) => (c.checked = (p.merek_truk || []).includes(c.value)));
    $('judul').textContent = 'Ubah produk';
    $('form').scrollIntoView();
  } else if (confirm(`Hapus ${p.nama}?`)) {
    const { error } = await db.from('produk').delete().eq('id', p.id);
    info(error ? error.message : 'Produk dihapus.');
    if (edit === p.id) kosongkan();
    muatProduk();
  }
};

mulai();

// ===== unggah-foto.js =====
// Mengecilkan foto lalu mengunggahnya ke Supabase Storage. Mengembalikan URL foto.
// Memakai client `db` yang dibuat di admin.js.
async function kecilkanFoto(file) {
  const gambar = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const skala = Math.min(1, 800 / Math.max(gambar.width, gambar.height));
  const c = document.createElement('canvas');
  c.width = Math.round(gambar.width * skala);
  c.height = Math.round(gambar.height * skala);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; // latar transparan menjadi putih
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(gambar, 0, 0, c.width, c.height);
  const keBlob = (q) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
  let q = 0.82;
  let hasil = await keBlob(q);
  while (hasil.size > 100000 && q > 0.55) {
    q -= 0.09;
    hasil = await keBlob(q);
  }
  return hasil;
}

async function unggahFoto(file, kode) {
  const kecil = await kecilkanFoto(file);
  const aman = String(kode)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 60);
  const nama = `${aman}-${Date.now()}.jpg`;
  // Dikirim sebagai ArrayBuffer supaya tidak dikompres ulang oleh admin-kompres.js
  const { error } = await db.storage.from('foto-produk').upload(nama, await kecil.arrayBuffer(), {
    contentType: 'image/jpeg',
    cacheControl: '31536000', // foto disimpan lama di browser, hemat kuota transfer
  });
  if (error) throw error;
  return db.storage.from('foto-produk').getPublicUrl(nama).data.publicUrl;
}

// ===== admin-aman.js =====
// Verifikasi 2 langkah (TOTP) dan keluar otomatis untuk halaman admin
(() => {
  const BATAS = 15 * 60 * 1000;
  const catat = () => localStorage.setItem('kta-admin-aktif', Date.now());
  const lewat = () => Date.now() - Number(localStorage.getItem('kta-admin-aktif') || 0) > BATAS;
  const keluar = async () => {
    await db.auth.signOut();
    location.reload();
  };
  let sedang = false;

  function lapisan(isi) {
    let el = $('mfa');
    if (!el) {
      document.body.insertAdjacentHTML('beforeend', '<div id="mfa" style="position:fixed;inset:0;z-index:100;background:#0b1b36;display:grid;place-items:center;padding:16px;overflow:auto"></div>');
      el = $('mfa');
    }
    el.innerHTML = `<form class="kotak" style="max-width:360px;width:100%;text-align:center">${isi}
      <input name="kode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="6 angka" required style="text-align:center;font-size:20px;margin:12px 0">
      <p class="galat" style="color:#c62828"></p><button>Verifikasi</button> <button type="button" class="abu batal">Keluar</button></form>`;
    el.querySelector('.batal').onclick = keluar;
    return el.querySelector('form');
  }

  async function periksa() {
    if (sedang) return;
    sedang = true;
    const { data: aal, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) return keluar();
    if (aal.currentLevel === 'aal2') return;
    lapisan('<p>Memeriksa keamanan...</p>');
    const { data: daftar, error: e2 } = await db.auth.mfa.listFactors();
    if (e2) return keluar();
    let id = daftar.totp[0]?.id,
      isi = '<h2>Kode verifikasi</h2><p>Buka aplikasi Authenticator di HP Anda.</p>';
    if (!id) {
      // hapus pendaftaran yang belum selesai, lalu buat yang baru
      for (const f of daftar.all.filter((x) => x.status !== 'verified')) await db.auth.mfa.unenroll({ factorId: f.id });
      const { data, error: e3 } = await db.auth.mfa.enroll({ factorType: 'totp' });
      if (e3) {
        alert(e3.message);
        return keluar();
      }
      id = data.id;
      isi = `<h2>Aktifkan verifikasi 2 langkah</h2><p>Pindai dengan Google Authenticator atau Microsoft Authenticator.</p>
        <img alt="Kode QR" src="${aman(data.totp.qr_code)}" style="width:200px;height:200px;background:#fff">
        <p><small>Atau ketik kunci ini: <b style="word-break:break-all">${aman(data.totp.secret)}</b></small></p>`;
    }
    const form = lapisan(isi);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const { error: salah } = await db.auth.mfa.challengeAndVerify({ factorId: id, code: form.elements.kode.value });
      if (salah) return (form.querySelector('.galat').textContent = 'Kode salah atau kedaluwarsa.');
      catat();
      location.reload();
    };
  }

  db.auth.onAuthStateChange((kejadian, sesi) => {
    if (!sesi) return;
    if (kejadian === 'SIGNED_IN' && !localStorage.getItem('kta-admin-aktif')) catat();
    // ditunda agar tidak memanggil Supabase di dalam callback
    setTimeout(() => (kejadian === 'INITIAL_SESSION' && lewat() ? keluar() : periksa()));
  });
  $('login').addEventListener('submit', catat);
  ['click', 'keydown', 'touchstart'].forEach((n) => document.addEventListener(n, () => !lewat() && catat()));
  setInterval(async () => {
    const {
      data: { session },
    } = await db.auth.getSession();
    if (session && lewat()) keluar();
  }, 30000);
})();

// ===== admin-kompres.js =====
// Perkecil foto otomatis sebelum diunggah dari halaman admin
(() => {
  async function kecilkan(file, maks, target) {
    const gambar = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const skala = Math.min(1, maks / Math.max(gambar.width, gambar.height));
    const c = document.createElement('canvas');
    c.width = Math.round(gambar.width * skala);
    c.height = Math.round(gambar.height * skala);
    c.getContext('2d').drawImage(gambar, 0, 0, c.width, c.height);
    const keBlob = (q) => new Promise((ok) => c.toBlob(ok, file.type, q));
    let q = 0.82;
    let hasil = await keBlob(q);
    // PNG tidak memakai kualitas, agar latar transparan tetap ada
    while (file.type !== 'image/png' && hasil && hasil.size > target && q > 0.55) {
      q -= 0.09;
      hasil = await keBlob(q);
    }
    return hasil && hasil.size < file.size ? hasil : file;
  }

  const asal = db.storage.from.bind(db.storage);
  db.storage.from = (bucket) => {
    const api = asal(bucket);
    const unggah = api.upload.bind(api);
    api.upload = async (nama, file, opsi) => {
      if (bucket !== 'foto-produk' || !file.type?.startsWith('image/')) return unggah(nama, file, opsi);
      const web = nama.startsWith('web-'); // gambar halaman profil dibuat lebih besar
      let kecil = file;
      try {
        kecil = await kecilkan(file, web ? 1920 : 800, web ? 400000 : 100000);
      } catch (e) {
        console.error(e); // format tidak terbaca: unggah file asli
      }
      console.log(`${file.name}: ${Math.round(file.size / 1024)} KB → ${Math.round(kecil.size / 1024)} KB`);
      return unggah(nama, kecil, { ...opsi, contentType: file.type });
    };
    return api;
  };
})();

// ===== excel.js =====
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
  <p>Nama file harus sama dengan nomor part, contoh: ABC-123.jpg</p>
  <input type="file" id="banyak" accept="image/jpeg,image/png,image/webp" multiple>
</div>`,
);

$('contoh').onclick = () => {
  const buku = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(buku, XLSX.utils.aoa_to_sheet([KOLOM]), 'Produk');
  XLSX.writeFile(buku, 'template-produk.xlsx');
};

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
      namaAda = new Map(),
      salah = [];
    const angka = (v) => (String(v).trim() === '' ? null : Number(v));
    // satu sel boleh berisi banyak nomor part
    const pecah = (v) =>
      String(v)
        .split(/[\r\n;,/]+/)
        .flatMap((s) => {
          s = s.trim();
          return /^\d{6,}(\s+\d{6,})+$/.test(s) ? s.split(/\s+/) : [s];
        })
        .filter(Boolean);

    siap = baris.map((b, i) => {
      const nomor = pecah(b.nomor_part);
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
      // nomor part pertama ditambahkan ke nama agar nama yang sama tetap berbeda
      if (nomor[0] && !x.nama.includes(nomor[0])) x.nama += ' ' + nomor[0];
      // nama yang masih kembar diberi nomor urut: (2), (3), dan seterusnya
      const asli = x.nama;
      for (let n = 2; namaAda.has(x.nama); n++) x.nama = `${asli} (${n})`;
      namaAda.set(x.nama, i + 2);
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
    $('pratinjau').innerHTML = `<p>${siap.length} barang siap disimpan.</p><table><tr>${KOLOM.map((k) => `<th>${k}</th>`).join('')}</tr>${siap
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
      const part = file.name.replace(/\.[^.]+$/, '');
      // Cari langsung di database, huruf besar/kecil dianggap sama
      const { data: hasil, error: salahCari } = await db
        .from('produk')
        .select('id,nomor_part')
        .ilike('nomor_part', `%${part.replace(/[\\%_]/g, '\\$&')}%`);
      if (salahCari) throw salahCari;
      // cocok kalau salah satu nomor part barang sama persis dengan nama file
      const cocok = hasil.filter((p) => p.nomor_part.toLowerCase().split(' / ').includes(part.trim().toLowerCase()));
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

// ===== admin-pesanan.js =====
const STATUS_PESANAN = ['Menunggu konfirmasi', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];

$('panel').insertAdjacentHTML(
  'afterbegin',
  `<div class="kotak tabel">
  <h2>Pesanan masuk</h2>
  <button type="button" id="segarkan" class="abu">Muat ulang</button>
  <table><thead><tr><th>Pesanan</th><th>Pembeli</th><th>Barang</th><th>Total</th><th>Status</th><th>Resi</th><th></th></tr></thead><tbody id="pesananList"></tbody></table>
</div>`,
);

async function muatPesanan() {
  const { data, error } = await db.from('pesanan').select('*').order('dibuat', { ascending: false }).limit(100);
  if (error) return info(error.message);
  $('pesananList').innerHTML =
    data
      .map(
        (p) => `<tr data-nomor="${aman(p.nomor)}">
    <td><b>${aman(p.nomor)}</b><br><small>${new Date(p.dibuat).toLocaleString('id-ID')}</small></td>
    <td>${aman(p.nama)}<br><a href="https://wa.me/${aman(p.wa.replace(/^0/, '62'))}" target="_blank" rel="noopener">${aman(p.wa)}</a><br><small>${aman(p.alamat)}<br>${aman(p.catatan)}</small></td>
    <td>${p.barang.map((b) => `${b.qty}x ${aman(b.nama)} ${aman(b.merek)}${b.harga == null ? ' (harga belum ada)' : ''}`).join('<br>')}</td>
    <td>Rp${Number(p.total).toLocaleString('id-ID')}</td>
    <td><select>${STATUS_PESANAN.map((s) => `<option${s === p.status ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
    <td><input value="${aman(p.resi)}" aria-label="Nomor resi"></td>
    <td><button type="button">Simpan</button></td>
  </tr>`,
      )
      .join('') || '<tr><td colspan="7">Belum ada pesanan.</td></tr>';
}

$('pesananList').onclick = async (e) => {
  if (e.target.tagName !== 'BUTTON') return;
  const baris = e.target.closest('tr');
  const { error } = await db
    .from('pesanan')
    .update({ status: baris.querySelector('select').value, resi: baris.querySelector('[aria-label="Nomor resi"]').value.trim() || null })
    .eq('nomor', baris.dataset.nomor);
  info(error ? error.message : `Pesanan ${baris.dataset.nomor} diperbarui.`);
};
$('segarkan').onclick = muatPesanan;
new MutationObserver(() => {
  if (!$('panel').hidden) muatPesanan();
}).observe($('panel'), { attributeFilter: ['hidden'] });

// ===== admin-filter.js =====
// Filter daftar pesanan: kata kunci dan status
(() => {
  const daftar = $('pesananList');
  const gaya = 'display:inline-block;width:auto;margin:0;padding:9px 10px';
  daftar.closest('table').insertAdjacentHTML(
    'beforebegin',
    `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0">
    <input type="search" id="cariPesanan" placeholder="Cari nomor, nama, WA, barang, resi" aria-label="Cari pesanan" style="${gaya};flex:1;min-width:220px">
    <select id="filterStatus" aria-label="Status" style="${gaya}"><option value="">Semua status</option>${STATUS_PESANAN.map((s) => `<option>${s}</option>`).join('')}</select>
    <small id="jumlahPesanan"></small></div>`,
  );

  function saring() {
    const q = $('cariPesanan').value.trim().toLowerCase();
    const status = $('filterStatus').value;
    let n = 0;
    daftar.querySelectorAll('tr[data-nomor]').forEach((tr) => {
      // kolom 1-4: pesanan, pembeli, barang, total; kolom 6: resi
      const teks = [0, 1, 2, 3].map((i) => tr.cells[i].textContent).join(' ') + ' ' + tr.cells[5].querySelector('input').value;
      const cocok = teks.toLowerCase().includes(q) && (!status || tr.cells[4].querySelector('select').value === status);
      tr.hidden = !cocok;
      if (cocok) n++;
    });
    $('jumlahPesanan').textContent = n + ' pesanan';
  }
  $('cariPesanan').oninput = saring;
  $('filterStatus').onchange = saring;
  new MutationObserver(saring).observe(daftar, { childList: true });
  saring();
})();

// ===== admin-laporan.js =====
// Ekspor laporan Excel dan isian ongkir di menu Pesanan
(() => {
  // ISI DATA PEMBAYARAN DI SINI
  const REKENING = `BCA: 7132368999
a.n. PT Kemala Terang Abadi`;
  const LINK_QRIS = ''; // tautan gambar QRIS, kosongkan kalau tidak dipakai

  const daftar = $('pesananList');
  const rp = (v) => 'Rp' + Number(v).toLocaleString('id-ID');
  daftar.closest('table').insertAdjacentHTML(
    'beforebegin',
    `<p>
    Dari <input type="date" id="dari" style="display:inline;width:auto">
    sampai <input type="date" id="sampai" style="display:inline;width:auto">
    <button type="button" id="ekspor">Ekspor Excel</button></p>`,
  );

  $('ekspor').onclick = async () => {
    let semua = [];
    for (let awal = 0; ; awal += 1000) {
      let q = db
        .from('pesanan')
        .select('*')
        .order('dibuat')
        .order('nomor')
        .range(awal, awal + 999);
      if ($('dari').value) q = q.gte('dibuat', new Date($('dari').value + 'T00:00').toISOString());
      if ($('sampai').value) q = q.lte('dibuat', new Date($('sampai').value + 'T23:59:59.999').toISOString());
      const { data, error } = await q;
      if (error) return info(error.message);
      semua = semua.concat(data);
      if (data.length < 1000) break;
    }
    if (!semua.length) return info('Tidak ada pesanan pada tanggal tersebut.');
    const pesanan = semua.map((p) => ({
      Nomor: p.nomor,
      Tanggal: new Date(p.dibuat).toLocaleDateString('id-ID'),
      Nama: p.nama,
      WhatsApp: p.wa,
      Alamat: p.alamat,
      Status: p.status,
      Resi: p.resi || '',
      'Total barang': Number(p.total),
      Ongkir: p.ongkir ?? '',
      'Total bayar': Number(p.total) + (p.ongkir || 0),
    }));
    const barang = semua.flatMap((p) =>
      p.barang.map((b) => ({
        Nomor: p.nomor,
        Status: p.status,
        Barang: b.nama,
        'Merek truk': b.merek,
        Jumlah: b.qty,
        Harga: b.harga ?? '',
        Subtotal: b.harga == null ? '' : b.harga * b.qty,
      })),
    );
    const buku = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(buku, XLSX.utils.json_to_sheet(pesanan), 'Pesanan');
    XLSX.utils.book_append_sheet(buku, XLSX.utils.json_to_sheet(barang), 'Detail barang');
    XLSX.writeFile(buku, 'laporan-pesanan.xlsx');
    info(`${semua.length} pesanan diekspor.`);
  };

  // tampilkan ongkir dan total bayar pada tiap pesanan
  async function tampilOngkir() {
    const baris = [...daftar.querySelectorAll('tr[data-nomor]')];
    if (!baris.length) return;
    const { data, error } = await db
      .from('pesanan')
      .select('nomor,nama,wa,total,ongkir')
      .in(
        'nomor',
        baris.map((tr) => tr.dataset.nomor),
      );
    if (error) return info('Ongkir: ' + error.message);
    baris.forEach((tr) => {
      const p = data.find((x) => x.nomor === tr.dataset.nomor);
      if (!p) return;
      tr.querySelector('.ongkir')?.remove();
      const bayar = Number(p.total) + (p.ongkir || 0);
      const teks = `Halo ${p.nama}, tagihan pesanan ${p.nomor}\nBarang: ${rp(p.total)}\nOngkir: ${rp(p.ongkir || 0)}\nTotal: ${rp(bayar)}\n\nPembayaran ke:\n${REKENING}${LINK_QRIS ? '\nQRIS: ' + LINK_QRIS : ''}\n\nSetelah membayar, mohon kirim bukti pembayaran. Terima kasih.`;
      tr.cells[3].insertAdjacentHTML(
        'beforeend',
        `<div class="ongkir">
        Ongkir: ${p.ongkir == null ? 'belum diisi' : rp(p.ongkir)}<br><b>Bayar: ${rp(bayar)}</b><br>
        <input inputmode="numeric" maxlength="11" data-isi-ongkir aria-label="Ongkir" placeholder="Ongkir, mis. 75000" value="${p.ongkir ?? ''}" style="display:block;width:150px;margin:6px 0">
        <button type="button" class="abu" data-simpan-ongkir="${aman(p.nomor)}">Simpan ongkir</button>
        ${p.ongkir == null ? '' : `<a target="_blank" rel="noopener" href="https://wa.me/${aman(p.wa.replace(/^0/, '62'))}?text=${encodeURIComponent(teks)}">Kirim tagihan</a>`}
      </div>`,
      );
    });
  }
  new MutationObserver(tampilOngkir).observe(daftar, { childList: true });
  tampilOngkir();

  async function simpanOngkir(nomor, kotak) {
    const isi = kotak.querySelector('[data-isi-ongkir]').value.replace(/[.\s]/g, '');
    if (!/^\d{1,9}$/.test(isi)) return info('Ongkir harus angka saja.');
    const { error } = await db
      .from('pesanan')
      .update({ ongkir: Number(isi) })
      .eq('nomor', nomor);
    info(error ? 'Gagal: ' + error.message : 'Ongkir tersimpan.');
    if (!error) tampilOngkir();
  }

  daftar.addEventListener(
    'click',
    (e) => {
      const nomor = e.target.dataset.simpanOngkir;
      if (!nomor) return;
      e.stopImmediatePropagation(); // jangan ikut memicu tombol Simpan status
      simpanOngkir(nomor, e.target.closest('.ongkir'));
    },
    true,
  );
  daftar.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.matches('[data-isi-ongkir]')) return;
    const kotak = e.target.closest('.ongkir');
    simpanOngkir(kotak.querySelector('[data-simpan-ongkir]').dataset.simpanOngkir, kotak);
  });
})();

// ===== admin-label.js =====
// Tombol "Cetak label" di daftar pesanan
(() => {
  const daftar = $('pesananList');
  const pasang = () =>
    daftar.querySelectorAll('tr[data-nomor]').forEach((tr) => {
      if (tr.querySelector('[data-label]')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'abu';
      b.dataset.label = tr.dataset.nomor;
      b.textContent = 'Cetak label';
      b.style.marginTop = '6px';
      tr.lastElementChild.append(b);
    });
  new MutationObserver(pasang).observe(daftar, { childList: true });
  pasang();

  // tahap capture, agar tombol ini tidak ikut memicu tombol Simpan
  daftar.addEventListener(
    'click',
    async (e) => {
      const nomor = e.target.dataset.label;
      if (!nomor) return;
      e.stopImmediatePropagation();
      const jendela = window.open('', '_blank');
      if (!jendela) return info('Izinkan pop-up di browser untuk mencetak.');
      const { data: p, error } = await db.from('pesanan').select('*').eq('nomor', nomor).single();
      if (error) {
        jendela.close();
        return info(error.message);
      }
      jendela.document.write(`<!doctype html><html lang="id"><meta charset="utf-8"><title>Label ${aman(p.nomor)}</title>
<style>@page{size:A6;margin:6mm}body{font:12px/1.45 Arial,sans-serif;margin:0;color:#000}.k{border:2px solid #000;padding:10px}
h1{font-size:15px;margin:0 0 6px;display:flex;justify-content:space-between}.b{border-top:1px solid #000;padding-top:6px;margin-top:6px}
.n{font-size:17px;font-weight:bold}table{width:100%;border-collapse:collapse}td{padding:2px 0;vertical-align:top}</style>
<div class="k">
<h1><span>${aman(p.nomor)}</span><span>${aman(p.resi)}</span></h1>
<div class="b">Penerima:<div class="n">${aman(p.nama)}</div>${aman(p.wa)}<br>${aman(p.alamat)}</div>
<div class="b">Pengirim:<br><b>PT Kemala Terang Abadi</b><br>Jl. Tamansari 1 No.6, Maphar, Jakarta Barat 11160<br>Telp. 021-625-3530</div>
<div class="b"><table>${p.barang.map((x) => `<tr><td>${aman(x.nama)} ${aman(x.merek)}</td><td align="right">${aman(x.qty)} pcs</td></tr>`).join('')}</table></div>
</div></html>`);
      jendela.document.close();
      jendela.focus();
      jendela.print();
    },
    true,
  );
})();

// ===== admin-konten.js =====
const TEKS = [
  ['judul', 'Judul utama (boleh beberapa baris)', 3],
  ['sub', 'Kalimat di bawah judul', 2],
  ['tentang', 'Tentang kami', 5],
  ['visi', 'Visi (satu poin per baris)', 4],
  ['misi', 'Misi (satu poin per baris)', 5],
  ['alamat', 'Alamat', 2],
  ['telp', 'Telepon', 1],
  ['wa', 'WhatsApp', 1],
  ['email', 'Email', 1],
];
const GAMBAR = [
  ['latar', 'Gambar latar atas', false],
  ['slider', 'Foto Tentang Kami (slider)', true],
  ['mitra', 'Logo kerja sama', true],
];
let isi = {},
  terbaca = false;

$('panel').insertAdjacentHTML(
  'beforeend',
  `
<form id="kontenForm" class="kotak" data-tab="Isi Website"><h2>Isi halaman profil</h2>
<p>Kolom yang dikosongkan memakai isi asli halaman.</p>
${TEKS.map(([k, l, n]) => `<label>${l}<textarea name="${k}" rows="${n}" style="display:block;width:100%;padding:10px;font:inherit;font-weight:400"></textarea></label>`).join('')}
${GAMBAR.map(([k, l, banyak]) => `<p><b>${l}</b></p><div id="g-${k}"></div><input type="file" data-gambar="${k}" accept="image/jpeg,image/png,image/webp" ${banyak ? 'multiple' : ''}>`).join('')}
<p><button id="simpanKonten">Simpan perubahan</button></p></form>
<div class="kotak" data-tab="Merek Truk"><h2>Merek truk</h2>
<form id="merekForm" style="display:flex;gap:8px;max-width:480px;margin-bottom:16px"><input name="nama" placeholder="Nama merek baru" required><button>Tambah</button></form>
<div id="merekList"></div></div>`,
);

// ---------- menu dashboard ----------
const namaTab = ['Pesanan', 'Produk', 'Isi Website', 'Merek Truk'];
[...$('panel').children].forEach((el) => {
  el.dataset.tab ||= el.querySelector('#pesananList') ? 'Pesanan' : 'Produk';
});
$('panel').insertAdjacentHTML('afterbegin', `<nav id="tab" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px">${namaTab.map((t) => `<button type="button" class="abu">${t}</button>`).join('')}</nav>`);
function buka(t) {
  [...$('panel').children].forEach((el) => {
    if (el.dataset.tab) el.hidden = el.dataset.tab !== t;
  });
  [...$('tab').children].forEach((b) => (b.className = b.textContent === t ? '' : 'abu'));
}
$('tab').onclick = (e) => e.target.tagName === 'BUTTON' && buka(e.target.textContent);
buka('Pesanan');

// ---------- isi website ----------
function tampilGambar() {
  GAMBAR.forEach(([k]) => {
    $('g-' + k).innerHTML =
      (isi[k] || [])
        .map(
          (u, i) =>
            `<span style="display:inline-block;margin:0 8px 8px 0;text-align:center"><img src="${aman(u)}" alt="" style="width:110px;height:80px;object-fit:contain;display:block"><button type="button" class="merah" data-k="${k}" data-i="${i}">Hapus</button></span>`,
        )
        .join('') || '<small>Memakai gambar asli.</small>';
  });
}
async function muatKonten() {
  const { data, error } = await db.from('konten').select('nilai').eq('kunci', 'profil');
  if (error) return info('Isi website: ' + error.message);
  terbaca = true;
  isi = data[0]?.nilai || {};
  TEKS.forEach(([k]) => ($('kontenForm').elements[k].value = isi[k] || ''));
  tampilGambar();
}
$('kontenForm').onchange = async (e) => {
  const k = e.target.dataset.gambar;
  if (!k) return;
  info('Mengunggah gambar...');
  for (const file of e.target.files) {
    const nama = `web-${Date.now()}.${file.name.split('.').pop().toLowerCase()}`;
    const { error } = await db.storage.from('foto-produk').upload(nama, file);
    if (error) return info(error.message);
    const url = db.storage.from('foto-produk').getPublicUrl(nama).data.publicUrl;
    isi[k] = k === 'latar' ? [url] : [...(isi[k] || []), url];
  }
  e.target.value = '';
  tampilGambar();
  info('Gambar terunggah. Klik "Simpan perubahan".');
};
$('kontenForm').onclick = (e) => {
  const { k, i } = e.target.dataset;
  if (!k) return;
  isi[k].splice(+i, 1);
  tampilGambar();
};
$('kontenForm').onsubmit = async (e) => {
  e.preventDefault();
  if (!terbaca) return info('Isi website belum terbaca, jadi tidak disimpan.');
  TEKS.forEach(([k]) => (isi[k] = e.target.elements[k].value.trim()));
  const { error } = await db.from('konten').upsert({ kunci: 'profil', nilai: isi });
  info(error ? error.message : 'Isi website tersimpan.');
};

// ---------- merek truk ----------
async function daftarMerek() {
  const { data, error } = await db.from('merek').select('id,nama').order('urutan');
  if (error) return info(error.message);
  $('merekList').innerHTML = data.map((m) => `<p>${aman(m.nama)} <button type="button" class="merah" data-id="${m.id}">Hapus</button></p>`).join('');
}
$('merekForm').onsubmit = async (e) => {
  e.preventDefault();
  const { error } = await db.from('merek').insert({ nama: e.target.elements.nama.value.trim(), urutan: $('merekList').children.length + 1 });
  if (error) return info(error.message);
  e.target.reset();
  daftarMerek();
  muatMerek();
};
$('merekList').onclick = async (e) => {
  if (!e.target.dataset.id || !confirm('Hapus merek ini?')) return;
  const { error } = await db.from('merek').delete().eq('id', e.target.dataset.id);
  if (error) return info(error.message);
  daftarMerek();
  muatMerek();
};

new MutationObserver(() => {
  if (!$('panel').hidden) {
    muatKonten();
    daftarMerek();
  }
}).observe($('panel'), { attributeFilter: ['hidden'] });

// ===== admin-notif.js =====
// Notifikasi melayang dan animasi tombol Simpan
(() => {
  document.head.insertAdjacentHTML(
    'beforeend',
    `<style>
  #pesan{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  #toast{position:fixed;right:20px;bottom:20px;z-index:50;max-width:min(360px,90vw);padding:14px 18px;border-radius:12px;background:#004fc8;color:#fff;font-weight:700;box-shadow:0 12px 30px #0005;opacity:0;transform:translateY(20px);pointer-events:none;transition:.3s}
  #toast.tampil{opacity:1;transform:none}
  #toast.sukses{background:#157f3b}#toast.gagal{background:#c62828}
  .proses::after{content:"";display:inline-block;width:12px;height:12px;margin-left:8px;border:2px solid #fff;border-right-color:transparent;border-radius:50%;vertical-align:-2px;animation:putar .7s linear infinite}
  .beres{background:#157f3b!important;animation:pop .4s}
  @keyframes putar{to{transform:rotate(360deg)}}
  @keyframes pop{50%{transform:scale(1.12)}}
  </style>`,
  );
  document.body.insertAdjacentHTML('beforeend', '<div id="toast" aria-hidden="true"></div>');
  const toast = $('toast');
  let waktu, tombol;

  function selesai(berhasil) {
    if (!tombol) return;
    const b = tombol;
    tombol = null;
    b.classList.remove('proses');
    b.disabled = false;
    b.textContent = berhasil ? 'Tersimpan ✓' : 'Simpan';
    b.classList.toggle('beres', berhasil);
    setTimeout(() => {
      b.textContent = 'Simpan';
      b.classList.remove('beres');
    }, 1800);
  }

  new MutationObserver(() => {
    const t = $('pesan').textContent;
    if (!t) return;
    const sukses = /tersimpan|diperbarui|dihapus|diekspor|terpasang/i.test(t);
    const gagal = /gagal|error|harus|bukan|failed|violat/i.test(t);
    toast.textContent = t;
    toast.className = 'tampil ' + (sukses ? 'sukses' : gagal ? 'gagal' : '');
    clearTimeout(waktu);
    waktu = setTimeout(() => (toast.className = ''), 3500);
    selesai(sukses);
  }).observe($('pesan'), { childList: true });

  $('pesananList').addEventListener('click', (e) => {
    if (e.target.tagName !== 'BUTTON' || e.target.textContent !== 'Simpan') return;
    tombol = e.target;
    tombol.textContent = 'Menyimpan';
    tombol.classList.add('proses');
    // dinonaktifkan setelah klik selesai diproses
    setTimeout(() => tombol && (tombol.disabled = true));
  });
})();

// ===== admin-menu.js =====
// Menu dua garis untuk tampilan HP di halaman admin
(() => {
  document.head.insertAdjacentHTML(
    'beforeend',
    `<style>
  #burger{display:none}
  @media(max-width:850px){
    header{padding:0 14px;gap:10px}
    header b{flex:1;font-size:13px}
    header:has(#burger:not([hidden])) #burger{display:block;position:relative;width:40px;height:40px;padding:0;background:transparent}
    #burger::before,#burger::after{content:"";position:absolute;left:8px;width:24px;height:2px;background:currentColor;transition:.25s}
    #burger::before{top:15px}
    #burger::after{top:23px}
    #burger[aria-expanded=true]::before{top:19px;transform:rotate(45deg)}
    #burger[aria-expanded=true]::after{top:19px;transform:rotate(-45deg)}
    #panel #tab{display:none!important;position:fixed;top:64px;left:0;right:0;bottom:auto;width:auto;z-index:19;flex-direction:column;margin:0!important;padding:6px 16px 14px;border-radius:0;background:#0b1b36;box-shadow:0 14px 28px #0006}
    #panel #tab.buka{display:flex!important}
    #panel #tab button{border-radius:0;border-bottom:1px solid #ffffff1f;padding:15px 6px}
  }
  </style>`,
  );

  const tombol = document.createElement('button');
  tombol.id = 'burger';
  tombol.type = 'button';
  tombol.setAttribute('aria-label', 'Menu admin');
  tombol.setAttribute('aria-expanded', 'false');
  document.querySelector('header').append(tombol);

  const panel = document.getElementById('panel');
  const atur = (buka) => {
    document.getElementById('tab')?.classList.toggle('buka', buka);
    tombol.setAttribute('aria-expanded', buka);
  };
  // tombol hanya ada setelah login
  const cek = () => (tombol.hidden = panel.hidden);
  new MutationObserver(cek).observe(panel, { attributeFilter: ['hidden'] });
  cek();

  document.addEventListener('click', (e) => {
    if (e.target === tombol) atur(tombol.getAttribute('aria-expanded') !== 'true');
    else if (e.target.closest('#tab button') || !e.target.closest('#tab')) atur(false);
  });
})();
