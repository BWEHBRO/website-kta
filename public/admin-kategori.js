// CRUD kategori di halaman admin
(() => {
  $('panel').insertAdjacentHTML(
    'beforeend',
    `<div class="kotak" data-tab="Kategori" id="kategoriKotak">
    <h2>Kategori</h2>
    <form id="kategoriForm" style="display:flex;gap:8px;margin-bottom:16px">
      <input name="nama" placeholder="Nama kategori baru" aria-label="Nama kategori baru" maxlength="60" required>
      <button>Tambah</button>
    </form>
    <div id="kategoriList"></div></div>`,
  );
  const kotak = $('kategoriKotak');
  const menu = $('tab');
  if (menu) {
    menu.insertAdjacentHTML('beforeend', '<button type="button" class="abu">Kategori</button>');
    kotak.hidden = true;
  }

  async function muatKategori() {
    const { data, error } = await db.from('kategori').select('id,nama').order('nama');
    if (error) return info('Kategori: ' + error.message);
    $('kategoriList').innerHTML =
      data
        .map(
          (k) => `<div data-id="${k.id}" style="display:flex;gap:8px;margin-bottom:8px">
      <input value="${aman(k.nama)}" data-lama="${aman(k.nama)}" aria-label="Nama kategori" readonly>
      <button type="button" class="merah" data-aksi="hapus">Hapus</button></div>`,
        )
        .join('') || '<p>Belum ada kategori.</p>';
    // saran kategori di formulir produk
    if ($('kat')) $('kat').innerHTML = data.map((k) => `<option>${aman(k.nama)}</option>`).join('');
  }
  const pesanGalat = (e) => (e.code === '23505' ? 'Gagal: nama kategori sudah ada.' : 'Gagal: ' + e.message);

  $('kategoriForm').onsubmit = async (e) => {
    e.preventDefault();
    const nama = e.target.elements.nama.value.trim();
    if (!nama) return;
    const { error } = await db.from('kategori').insert({ nama });
    if (error) return info(pesanGalat(error));
    e.target.reset();
    info('Kategori tersimpan.');
    muatKategori();
  };

  $('kategoriList').onclick = async (e) => {
    const aksi = e.target.dataset.aksi;
    if (!aksi) return;
    const baris = e.target.closest('[data-id]');
    const input = baris.querySelector('input');
    let hasil;
    if (aksi === 'ubah') {
      const nama = input.value.trim();
      if (!nama) return info('Gagal: nama tidak boleh kosong.');
      hasil = await db.from('kategori').update({ nama }).eq('id', baris.dataset.id);
    } else {
      if (!confirm(`Hapus kategori ${input.dataset.lama}?`)) return;
      hasil = await db.from('kategori').delete().eq('id', baris.dataset.id);
    }
    if (hasil.error) return info(pesanGalat(hasil.error));
    info(aksi === 'ubah' ? 'Kategori diperbarui.' : 'Kategori dihapus.');
    muatKategori();
    if (typeof muatProduk === 'function') muatProduk();
  };

  // muat ulang saat menu Kategori dibuka (termasuk kategori baru dari Excel)
  menu?.addEventListener('click', (e) => e.target.textContent === 'Kategori' && muatKategori());
  const panel = $('panel');
  new MutationObserver(() => !panel.hidden && muatKategori()).observe(panel, { attributeFilter: ['hidden'] });
  if (!panel.hidden) muatKategori();
})();
