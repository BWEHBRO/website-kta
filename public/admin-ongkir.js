// Isian ongkir langsung di kartu pesanan (menggantikan kotak pop-up)
(() => {
  const tabel = $('pesananList').closest('table');
  const rp = (v) => 'Rp' + Number(v).toLocaleString('id-ID');
  const angka = (v) => Number(String(v).replace(/\D/g, ''));

  async function bukaForm(tombol) {
    const nomor = tombol.dataset.ongkir;
    const kotak = tombol.closest('.ongkir');
    const { data, error } = await db.from('pesanan').select('total,ongkir').eq('nomor', nomor).single();
    if (error) return info('Gagal: ' + error.message);
    if (kotak.querySelector('.form-ongkir')) return;
    tombol.hidden = true;
    kotak.insertAdjacentHTML(
      'beforeend',
      `<div class="form-ongkir" style="margin-top:8px;padding:10px;border:1px solid #004fc8;border-radius:10px;background:#f5f8ff">
      <small>Ongkir (Rp)</small>
      <input inputmode="numeric" maxlength="11" placeholder="Contoh: 75.000" style="width:100%;margin:4px 0">
      <small>Total bayar: <b></b></small>
      <p style="display:flex;gap:6px;margin:8px 0 0"><button type="button" data-aksi="simpan">Simpan ongkir</button><button type="button" class="abu" data-aksi="batal">Batal</button></p></div>`,
    );
    const form = kotak.querySelector('.form-ongkir');
    const input = form.querySelector('input');
    const hitung = () => {
      const n = angka(input.value);
      input.value = input.value.trim() ? n.toLocaleString('id-ID') : '';
      form.querySelector('b').textContent = rp(Number(data.total) + n);
    };
    input.value = data.ongkir == null ? '' : String(data.ongkir);
    input.oninput = hitung;
    input.onkeydown = (e) => e.key === 'Enter' && simpan(nomor, form);
    hitung();
    input.focus();
  }

  async function simpan(nomor, form) {
    const input = form.querySelector('input');
    if (!input.value) return info('Ongkir harus diisi angka.');
    const { error } = await db
      .from('pesanan')
      .update({ ongkir: angka(input.value) })
      .eq('nomor', nomor);
    if (error) return info('Gagal: ' + error.message);
    info('Ongkir tersimpan.');
    muatPesanan();
  }

  // ditangkap lebih dulu di tingkat tabel
  tabel.addEventListener(
    'click',
    (e) => {
      const t = e.target;
      const form = t.closest('.form-ongkir');
      if (!t.dataset.ongkir && !form) return;
      e.stopPropagation();
      if (t.dataset.ongkir) bukaForm(t);
      else if (t.dataset.aksi === 'simpan') simpan(t.closest('tr').dataset.nomor, form);
      else if (t.dataset.aksi === 'batal') {
        form.parentElement.querySelector('[data-ongkir]').hidden = false;
        form.remove();
      }
    },
    true,
  );
})();
