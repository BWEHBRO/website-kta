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
