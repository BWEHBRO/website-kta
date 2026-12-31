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
    .update({ status: baris.querySelector('select').value, resi: baris.querySelector('input').value.trim() || null })
    .eq('nomor', baris.dataset.nomor);
  info(error ? error.message : `Pesanan ${baris.dataset.nomor} diperbarui.`);
};
$('segarkan').onclick = muatPesanan;
new MutationObserver(() => {
  if (!$('panel').hidden) muatPesanan();
}).observe($('panel'), { attributeFilter: ['hidden'] });
