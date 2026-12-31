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
