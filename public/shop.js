const WA = '6289529984374'; // nomor WhatsApp toko
const dbToko = window.supabase ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }) : null;
// elemen yang tidak ada di halaman ini diganti objek kosong
const $ = (i) => document.getElementById(i) || { value: '' };
const baca = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || d;
  } catch (e) {
    return d;
  }
};
const simpan = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};
let cart = baca('kta-rfq', {}),
  user = baca('kta-user', null),
  orders = baca('kta-orders', []);

// ---------- harga ----------
const daftarHarga = typeof HARGA === 'undefined' ? {} : HARGA;
const rp = (v) => 'Rp' + v.toLocaleString('id-ID');
const harga = (n) => {
  const x = daftarHarga[n];
  return x ? Math.round(x.harga * (1 - (x.diskon || 0) / 100)) : 0;
};
const teksHarga = (n) => (daftarHarga[n] ? rp(harga(n)) : 'Harga: hubungi kami');
const total = () => Object.entries(cart).reduce((t, [n, q]) => t + harga(n) * q, 0);

document.querySelectorAll('.card').forEach((c) => {
  const n = c.dataset.name,
    x = daftarHarga[n];
  const diskon = x && x.diskon ? `<span class="diskon">-${x.diskon}%</span> <s>${rp(x.harga)}</s> ` : '';
  c.querySelector('p').insertAdjacentHTML('beforeend', `<br>${diskon}<b class="harga">${teksHarga(n)}</b>`);
  c.querySelector('.btn').textContent = 'Tambah ke keranjang';
});

// ---------- tampilan ----------
function filter() {
  const q = $('q').value.toLowerCase(),
    kategori = $('cat').value;
  let n = 0;
  document.querySelectorAll('.card').forEach((c) => {
    const teks = (c.dataset.name + ' ' + (c.dataset.part || '')).toLowerCase();
    c.hidden = !(teks.includes(q) && (!kategori || c.dataset.cat === kategori));
    if (!c.hidden) n++;
  });
  $('kosong').hidden = n > 0;
  $('jumlah').textContent = n + ' produk';
  document.querySelectorAll('[data-pilih]').forEach((b) => b.classList.toggle('on', b.dataset.pilih === kategori));
}
function render() {
  const items = Object.entries(cart);
  $('jml').textContent = items.reduce((t, x) => t + x[1], 0) || '';
  $('list').innerHTML = items.length
    ? items
        .map(([n, q]) => `<div class="row"><span>${n}<br>${teksHarga(n)}</span><span><button data-n="${n}" data-d="-1" aria-label="Kurangi">−</button> ${q} <button data-n="${n}" data-d="1" aria-label="Tambah">+</button></span></div>`)
        .join('') + `<h3>Total ${rp(total())}</h3>`
    : '<p>Keranjang masih kosong.</p>';
  $('checkout').hidden = !items.length;
  simpan('kta-rfq', cart);
}
function akun() {
  $('masuk').hidden = !!user;
  $('profil').hidden = !user;
  $('halo').textContent = user ? `Halo, ${user.nama} (${user.wa})` : '';
  const milik = user ? orders.filter((o) => o.wa === user.wa) : [];
  $('riwayat').innerHTML = milik.map((o) => `<div class="row"><span><b>${o.id}</b><br>${o.isi}</span><span><button data-lacak="${o.id}">Cek status</button></span></div>`).join('');
}

// ---------- pesanan ----------
async function pesan() {
  if (!user) {
    alert('Silakan masuk dulu.');
    location.href = 'akun.html';
    return;
  }
  const alamat = $('alamat').value.trim();
  if (alamat.length < 5) {
    alert('Isi alamat pengiriman yang lengkap.');
    return;
  }
  const merek = baca('kta-merek', {});
  const barang = Object.entries(cart).map(([nama, qty]) => ({ nama, qty, merek: merek[nama] || '' }));
  const isi = barang.map((b) => `${b.qty}x ${b.nama}${b.merek ? ' (' + b.merek + ')' : ''}`).join(', ');

  $('pesan').disabled = true;
  $('info').textContent = 'Mengirim pesanan...';
  try {
    const { data: nomor, error } = await dbToko.rpc('buat_pesanan', {
      p_nama: user.nama,
      p_wa: user.wa,
      p_alamat: alamat,
      p_catatan: $('catatan').value || '',
      p_barang: barang,
    });
    if (error) throw error;
    orders.unshift({ id: nomor, wa: user.wa, isi });
    simpan('kta-orders', orders);
    cart = {};
    render();
    const teks = `Halo, saya sudah membuat pesanan ${nomor}\nNama: ${user.nama}\n${isi}`;
    $('info').innerHTML = `Pesanan tersimpan dengan nomor <b>${nomor}</b>.<br><a class="btn" style="color:#fff" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(teks)}">Konfirmasi lewat WhatsApp</a>`;
  } catch (e) {
    console.error(e);
    $('info').textContent = 'Pesanan gagal dikirim: ' + (e.message || 'periksa koneksi');
  }
  $('pesan').disabled = false;
}
async function lacak(id) {
  if (!id) return;
  $('nomor').value = id;
  $('hasil').textContent = 'Mencari...';
  const { data, error } = dbToko ? await dbToko.rpc('lacak_pesanan', { p_nomor: id }) : { error: true };
  if (error) $('hasil').textContent = 'Status belum bisa dicek. Coba lagi nanti.';
  else if (!data.length) $('hasil').textContent = 'Nomor pesanan tidak ditemukan.';
  else $('hasil').textContent = `${id}: ${data[0].status}${data[0].resi ? ', resi ' + data[0].resi : ''}`;
}

// ---------- klik ----------
document.addEventListener('click', (e) => {
  const t = e.target,
    card = t.closest('.card');
  if (t.dataset.pilih !== undefined) {
    $('cat').value = t.dataset.pilih;
    filter();
  }
  if (card && t.matches('.btn')) {
    const n = card.dataset.name;
    cart[n] = (cart[n] || 0) + 1;
    render();
    t.textContent = 'Ditambahkan ✓';
    setTimeout(() => (t.textContent = 'Tambah ke keranjang'), 1200);
  }
  if (t.dataset.d) {
    const n = t.dataset.n;
    cart[n] += +t.dataset.d;
    if (cart[n] < 1) delete cart[n];
    render();
  }
  if (t.id === 'pesan') pesan();
  if (t.id === 'login') {
    const nama = $('nama').value.trim(),
      wa = $('wa').value.replace(/\D/g, '');
    if (!nama || wa.length < 9) {
      alert('Isi nama dan nomor WhatsApp yang benar.');
      return;
    }
    user = { nama, wa };
    simpan('kta-user', user);
    akun();
  }
  if (t.id === 'logout') {
    user = null;
    simpan('kta-user', null);
    akun();
  }
  if (t.id === 'cek') lacak($('nomor').value.trim().toUpperCase());
  if (t.dataset.lacak) lacak(t.dataset.lacak);
});

$('q').oninput = $('cat').onchange = filter;
$('cari').onclick = filter;
$('q').value = new URLSearchParams(location.search).get('q') || '';
filter();
render();
akun();
