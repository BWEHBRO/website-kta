// Ekspor laporan Excel dan isian ongkir di menu Pesanan
(() => {
  // ISI DATA PEMBAYARAN DI SINI
  const REKENING = `BCA: 7132368999
a.n. PT Kemala Terang Abadi`;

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
      const teks = `Halo ${p.nama}, tagihan pesanan ${p.nomor}\nBarang: ${rp(p.total)}\nOngkir: ${rp(p.ongkir || 0)}\nTotal: ${rp(bayar)}\n\nPembayaran ke:\n${REKENING}\n\nSetelah membayar, mohon kirim bukti pembayaran. Terima kasih.`;
      tr.cells[3].insertAdjacentHTML(
        'beforeend',
        `<div class="ongkir">
        Ongkir: ${p.ongkir == null ? 'belum diisi' : rp(p.ongkir)}<br><b>Bayar: ${rp(bayar)}</b><br>
        <button type="button" class="abu" data-ongkir="${aman(p.nomor)}">Isi ongkir</button>
        ${p.ongkir == null ? '' : `<a target="_blank" rel="noopener" href="https://wa.me/${aman(p.wa.replace(/^0/, '62'))}?text=${encodeURIComponent(teks)}">Kirim tagihan</a>`}
      </div>`,
      );
    });
  }
  new MutationObserver(tampilOngkir).observe(daftar, { childList: true });
  tampilOngkir();

  daftar.addEventListener(
    'click',
    async (e) => {
      const nomor = e.target.dataset.ongkir;
      if (!nomor) return;
      e.stopImmediatePropagation();
      const isi = prompt('Ongkir untuk ' + nomor + ' (angka saja):');
      if (isi === null) return;
      if (!/^\d{1,9}$/.test(isi.trim())) return info('Ongkir harus angka saja.');
      const { error } = await db
        .from('pesanan')
        .update({ ongkir: Number(isi) })
        .eq('nomor', nomor);
      info(error ? error.message : 'Ongkir tersimpan.');
      tampilOngkir();
    },
    true,
  );
})();
