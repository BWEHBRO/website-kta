// Atur rekening serta logo pembayaran dan pengiriman (menu Isi Website)
(() => {
  const GRUP = [
    ['pembayaran', 'Logo pembayaran'],
    ['pengiriman', 'Logo pengiriman'],
  ];
  const isiAwal = () => ({
    rekening: 'BCA: 7132368999\na.n. PT Kemala Terang Abadi',
    pembayaran: ['BCA', 'Mandiri', 'BNI', 'QRIS'].map((nama) => ({ nama, logo: '' })),
    pengiriman: ['JNE', 'J&T Cargo', 'Indah Cargo', 'Dakota Cargo'].map((nama) => ({ nama, logo: '' })),
  });
  let data = isiAwal(),
    terbaca = false;

  $('panel').insertAdjacentHTML(
    'beforeend',
    `<div class="kotak" data-tab="Isi Website" id="bayarKotak">
    <h2>Pembayaran dan pengiriman</h2>
    <label>Rekening untuk pesan tagihan<textarea id="rekening" rows="4" style="display:block;width:100%;padding:10px;font:inherit;font-weight:400"></textarea></label>
    ${GRUP.map(([k, judul]) => `<p><b>${judul}</b></p><div id="b-${k}"></div><button type="button" class="abu" data-tambah="${k}">+ Tambah</button>`).join('')}
    <p><button type="button" id="simpanBayar">Simpan pembayaran dan pengiriman</button></p></div>`,
  );
  const kotak = $('bayarKotak');
  const tabAktif = document.querySelector('#tab button:not(.abu)');
  kotak.hidden = !!tabAktif && tabAktif.textContent !== 'Isi Website';

  function gambar() {
    GRUP.forEach(([k]) => {
      $('b-' + k).innerHTML = data[k]
        .map(
          (x, i) => `<div data-k="${k}" data-i="${i}" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px">
        ${x.logo ? `<img src="${aman(x.logo)}" alt="" style="width:70px;height:36px;object-fit:contain">` : '<small style="width:70px">Teks saja</small>'}
        <input class="nama" value="${aman(x.nama)}" placeholder="Nama" aria-label="Nama" style="display:inline-block;width:170px">
        <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Logo" style="display:inline-block;width:auto;margin:0">
        <button type="button" class="merah" data-hapus="1">Hapus</button></div>`,
        )
        .join('');
    });
  }

  async function muat() {
    const { data: baris, error } = await db.from('konten').select('nilai').eq('kunci', 'bayar');
    if (error) return info('Pembayaran: ' + error.message);
    terbaca = true;
    data = { ...isiAwal(), ...(baris[0]?.nilai || {}) };
    $('rekening').value = data.rekening;
    gambar();
  }

  kotak.addEventListener('input', (e) => {
    const b = e.target.closest('[data-i]');
    if (b && e.target.classList.contains('nama')) data[b.dataset.k][b.dataset.i].nama = e.target.value;
  });
  kotak.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    const b = e.target.closest('[data-i]');
    if (!file || !b) return;
    const item = data[b.dataset.k][b.dataset.i];
    info('Mengunggah logo...');
    const nama = `web-logo-${Date.now()}.${file.name.split('.').pop().toLowerCase()}`;
    const { error } = await db.storage.from('foto-produk').upload(nama, file);
    if (error) return info('Gagal: ' + error.message);
    item.logo = db.storage.from('foto-produk').getPublicUrl(nama).data.publicUrl;
    gambar();
    info('Logo terunggah. Klik Simpan.');
  });
  kotak.addEventListener('click', (e) => {
    const { tambah, hapus } = e.target.dataset;
    if (tambah) data[tambah].push({ nama: '', logo: '' });
    else if (hapus) {
      const b = e.target.closest('[data-i]');
      data[b.dataset.k].splice(Number(b.dataset.i), 1);
    } else return;
    gambar();
  });
  $('simpanBayar').onclick = async () => {
    if (!terbaca) return info('Data belum terbaca, jadi tidak disimpan.');
    data.rekening = $('rekening').value.trim();
    GRUP.forEach(([k]) => (data[k] = data[k].filter((x) => x.nama.trim() || x.logo)));
    const { error } = await db.from('konten').upsert({ kunci: 'bayar', nilai: data });
    if (error) return info('Gagal: ' + error.message);
    gambar();
    info('Pembayaran dan pengiriman tersimpan.');
  };

  // pesan "Kirim tagihan" memakai rekening yang tersimpan di sini
  $('pesananList').addEventListener(
    'click',
    (e) => {
      const a = e.target.closest('a[href*="wa.me"]');
      if (!a || !terbaca || !data.rekening) return;
      const url = new URL(a.href);
      const teks = url.searchParams.get('text');
      if (!teks) return;
      url.searchParams.set(
        'text',
        teks.replace(/(Pembayaran ke:\n)[\s\S]*?(\n\nSetelah)/, (_, awal, akhir) => awal + data.rekening + akhir),
      );
      a.href = url.href;
    },
    true,
  );

  const panel = $('panel');
  new MutationObserver(() => !panel.hidden && muat()).observe(panel, { attributeFilter: ['hidden'] });
  if (!panel.hidden) muat();
})();
