// Tata letak admin: judul halaman, ringkasan, panel form produk, dan label status
(() => {
  const KET = {
    Pesanan: 'Proses pesanan, ongkir, resi, dan laporan',
    Produk: 'Kelola barang, harga, dan foto',
    'Isi Website': 'Teks, gambar, dan pembayaran',
    'Merek Truk': 'Daftar merek untuk filter',
    Kategori: 'Kelompok barang',
  };
  const panel = $('panel'),
    form = $('form');
  const excel = $('excel')?.closest('.kotak');
  excel?.classList.add('lipat');
  ($('tab') || panel.firstChild).insertAdjacentHTML(
    $('tab') ? 'afterend' : 'beforebegin',
    `<div id="kepala"><div><h1></h1><p></p></div><div id="aksi">
      <button type="button" class="abu" id="bukaImpor">Impor Excel</button><button type="button" id="tambahBaru">+ Tambah produk</button></div></div>
    <div id="ringkas">${['Total produk', 'Produk tampil', 'Pesanan baru', 'Total pesanan'].map((j) => `<div><small>${j}</small><b>-</b></div>`).join('')}</div>`,
  );

  const tutup = () => form.classList.remove('buka');
  $('tambahBaru').onclick = () => {
    $('batal').click();
    form.classList.add('buka');
  };
  $('bukaImpor').onclick = () => excel?.classList.toggle('lipat');
  $('batal').addEventListener('click', (e) => e.isTrusted && tutup());
  document.addEventListener('click', (e) => e.target.dataset?.ubah && form.classList.add('buka'));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && tutup());

  function judul() {
    const aktif = document.querySelector('#tab button:not(.abu)')?.textContent || 'Produk';
    $('kepala').querySelector('h1').textContent = aktif;
    $('kepala').querySelector('p').textContent = KET[aktif] || '';
    $('aksi').hidden = aktif !== 'Produk';
    if (aktif !== 'Produk') tutup();
  }
  $('tab')?.addEventListener('click', () => setTimeout(judul));

  async function ringkas() {
    const hitung = (tabel) => db.from(tabel).select('*', { count: 'exact', head: true });
    const hasil = await Promise.all([hitung('produk'), hitung('produk').eq('aktif', true), hitung('pesanan').eq('status', 'Menunggu konfirmasi'), hitung('pesanan')]);
    $('ringkas')
      .querySelectorAll('b')
      .forEach((b, i) => (b.textContent = hasil[i].count?.toLocaleString('id-ID') ?? '-'));
  }

  const label = () =>
    $('daftar')
      .querySelectorAll('tr')
      .forEach((tr) => {
        const sel = tr.cells[5];
        if (!sel || sel.querySelector('.label')) return;
        const teks = sel.textContent.trim();
        sel.innerHTML = `<span class="label ${teks === 'Tampil' ? '' : 'mati'}">${aman(teks)}</span>`;
      });
  new MutationObserver(label).observe($('daftar'), { childList: true });

  new MutationObserver(() => {
    const t = $('pesan').textContent;
    if (/Produk tersimpan/.test(t)) tutup();
    if (/tersimpan|dihapus|diperbarui/.test(t)) ringkas();
  }).observe($('pesan'), { childList: true });

  const mulaiTampil = () => {
    if (!panel.hidden) {
      judul();
      ringkas();
      label();
    }
  };
  new MutationObserver(mulaiTampil).observe(panel, { attributeFilter: ['hidden'] });
  mulaiTampil();
})();
