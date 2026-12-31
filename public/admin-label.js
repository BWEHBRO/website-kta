// Tombol "Cetak label" di daftar pesanan
(() => {
  const daftar = $('pesananList');
  const pasang = () =>
    daftar.querySelectorAll('tr[data-nomor]').forEach((tr) => {
      if (tr.querySelector('[data-label]')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'abu';
      b.dataset.label = tr.dataset.nomor;
      b.textContent = 'Cetak label';
      b.style.marginTop = '6px';
      tr.lastElementChild.append(b);
    });
  new MutationObserver(pasang).observe(daftar, { childList: true });
  pasang();

  // tahap capture, agar tombol ini tidak ikut memicu tombol Simpan
  daftar.addEventListener(
    'click',
    async (e) => {
      const nomor = e.target.dataset.label;
      if (!nomor) return;
      e.stopImmediatePropagation();
      const jendela = window.open('', '_blank');
      if (!jendela) return info('Izinkan pop-up di browser untuk mencetak.');
      const { data: p, error } = await db.from('pesanan').select('*').eq('nomor', nomor).single();
      if (error) {
        jendela.close();
        return info(error.message);
      }
      jendela.document.write(`<!doctype html><html lang="id"><meta charset="utf-8"><title>Label ${aman(p.nomor)}</title>
<style>@page{size:A6;margin:6mm}body{font:12px/1.45 Arial,sans-serif;margin:0;color:#000}.k{border:2px solid #000;padding:10px}
h1{font-size:15px;margin:0 0 6px;display:flex;justify-content:space-between}.b{border-top:1px solid #000;padding-top:6px;margin-top:6px}
.n{font-size:17px;font-weight:bold}table{width:100%;border-collapse:collapse}td{padding:2px 0;vertical-align:top}</style>
<div class="k">
<h1><span>${aman(p.nomor)}</span><span>${aman(p.resi)}</span></h1>
<div class="b">Penerima:<div class="n">${aman(p.nama)}</div>${aman(p.wa)}<br>${aman(p.alamat)}</div>
<div class="b">Pengirim:<br><b>PT Kemala Terang Abadi</b><br>Jl. Tamansari 1 No.6, Maphar, Jakarta Barat 11160<br>Telp. 021-625-3530</div>
<div class="b"><table>${p.barang.map((x) => `<tr><td>${aman(x.nama)} ${aman(x.merek)}</td><td align="right">${aman(x.qty)} pcs</td></tr>`).join('')}</table></div>
</div></html>`);
      jendela.document.close();
      jendela.focus();
      jendela.print();
    },
    true,
  );
})();
