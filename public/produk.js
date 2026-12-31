// Shop dimuat per halaman; keranjang hanya mengambil barang yang dipilih
(async () => {
  const PER = 24;
  const aman = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const muat = (src) =>
    new Promise((ok, gagal) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = gagal;
      document.body.append(s);
    });
  window.HARGA = {};
  window.FOTO_DB = {};
  window.DAFTAR_MEREK = [];
  const el = (s) => document.querySelector(s);
  const daftar = el('.shop .list');
  const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const galat = (e) => {
    console.error(e);
    el('main').insertAdjacentHTML('afterbegin', '<p role="alert" style="text-align:center">Data belum bisa dimuat. Muat ulang halaman.</p>');
  };
  const catat = (data) =>
    data.forEach((x) => {
      if (x.harga != null) HARGA[x.nama] = { harga: x.harga, diskon: x.diskon };
      if (x.foto_url) FOTO_DB[x.nama] = x.foto_url;
    });
  let kategori = '',
    merek = '',
    halaman = 0,
    urutan = 0,
    tunda;

  try {
    const m = await db.from('merek').select('nama').eq('aktif', true).order('urutan');
    if (m.error) throw m.error;
    DAFTAR_MEREK = m.data.map((x) => x.nama);
    if (!daftar) {
      let nama = [];
      try {
        nama = Object.keys(JSON.parse(localStorage.getItem('kta-rfq')) || {});
      } catch (e) {}
      if (nama.length) {
        const p = await db.from('produk').select('nama,harga,diskon,foto_url').in('nama', nama);
        if (p.error) throw p.error;
        catat(p.data);
      }
    }
  } catch (e) {
    galat(e);
  }

  await muat('shop.js');
  if (!daftar) {
    if (document.getElementById('checkout')) await muat('merek.js');
    return muat('menu.js');
  }

  window.filter = () => {}; // penyaringan dilakukan di database
  const rupiah = (v) => 'Rp' + v.toLocaleString('id-ID');
  function kartu(x) {
    const akhir = x.harga == null ? null : Math.round((x.harga * (100 - x.diskon)) / 100);
    const harga = akhir == null ? 'Harga: hubungi kami' : `${x.diskon ? `<span class="diskon">-${x.diskon}%</span> <s>${rupiah(x.harga)}</s> ` : ''}<b class="harga">${rupiah(akhir)}</b>`;
    return `<article class="card" data-name="${aman(x.nama)}">
      ${x.foto_url ? `<img src="${aman(x.foto_url)}" alt="${aman(x.nama)}" loading="lazy">` : ''}
      <h3>${aman(x.nama)}</h3>
      ${x.nomor_part ? `<small class="part">No. Part: ${aman(x.nomor_part)}</small>` : ''}
      <p>${aman(x.kategori)}<br>${harga}</p>
      <button class="btn">Tambah ke keranjang</button></article>`;
  }

  daftar.insertAdjacentHTML(
    'afterend',
    `<div id="halaman" style="display:flex;justify-content:center;align-items:center;gap:14px;margin-top:24px">
    <button type="button" class="btn" data-geser="-1">← Sebelumnya</button><span></span><button type="button" class="btn" data-geser="1">Berikutnya →</button></div>`,
  );
  const navigasi = el('#halaman');

  async function tampil() {
    const ini = ++urutan;
    el('#jumlah').textContent = 'Memuat...';
    const cari = el('#q')
      .value.replace(/[,()"\\%*]/g, ' ')
      .trim();
    let q = db.from('produk').select('*', { count: 'exact' }).eq('aktif', true);
    if (cari) q = q.or(`nama.ilike.*${cari}*,nomor_part.ilike.*${cari}*`);
    if (kategori) q = q.eq('kategori', kategori);
    if (merek) q = q.or(`merek_truk.cs.{"${merek}"},merek_truk.eq.{},merek_truk.is.null`);
    const { data, count, error } = await q.order('nama').range(halaman * PER, halaman * PER + PER - 1);
    if (ini !== urutan) return; // abaikan hasil pencarian lama
    if (error) {
      el('#jumlah').textContent = '';
      return galat(error);
    }
    catat(data);
    daftar.innerHTML = data.map(kartu).join('');
    el('#jumlah').textContent = count + ' produk';
    el('#kosong').hidden = count > 0;
    const total = Math.max(1, Math.ceil(count / PER));
    navigasi.querySelector('span').textContent = `Halaman ${halaman + 1} dari ${total}`;
    navigasi.children[0].disabled = halaman === 0;
    navigasi.children[2].disabled = halaman + 1 >= total;
    navigasi.hidden = total < 2;
  }
  const ulang = () => {
    clearTimeout(tunda);
    halaman = 0;
    tampil();
  };

  const k = await db.rpc('kategori_produk');
  if (k.error) galat(k.error);
  const daftarKategori = (k.data || []).map((x) => x.kategori);
  const tombol = (atribut, nilai, teks) => `<button type="button" ${atribut}="${aman(nilai)}">${aman(teks)}</button>`;
  el('.shop aside').innerHTML =
    '<h3>Kategori</h3>' +
    tombol('data-pilih', '', 'Semua kategori') +
    daftarKategori.map((x) => tombol('data-pilih', x, x)).join('') +
    '<h3>Merek truk</h3>' +
    tombol('data-merek', '', 'Semua merek') +
    DAFTAR_MEREK.map((x) => tombol('data-merek', x, x)).join('');
  // Dropdown kategori di atas diisi dari database dan memakai filter yang sama
  const pilihan = el('#cat');
  pilihan.innerHTML = '<option value="">Semua kategori</option>' + daftarKategori.map((x) => `<option value="${aman(x)}">${aman(x)}</option>`).join('');
  pilihan.onchange = () => {
    kategori = pilihan.value;
    tandai();
    ulang();
  };
  const tandai = () => {
    pilihan.value = kategori;
    document.querySelectorAll('[data-pilih]').forEach((b) => b.classList.toggle('on', b.dataset.pilih === kategori));
    document.querySelectorAll('[data-merek]').forEach((b) => b.classList.toggle('on', b.dataset.merek === merek));
  };

  el('#q').oninput = () => {
    clearTimeout(tunda);
    tunda = setTimeout(ulang, 400);
  };
  el('#cari').onclick = ulang;
  document.addEventListener('click', (e) => {
    const d = e.target.dataset;
    if (d.pilih !== undefined) kategori = d.pilih;
    else if (d.merek !== undefined) merek = d.merek;
    else if (d.geser) {
      halaman += Number(d.geser);
      tampil();
      return daftar.scrollIntoView({ behavior: 'smooth' });
    } else return;
    tandai();
    ulang();
  });
  tandai();
  tampil();
  await muat('menu.js');
})();
