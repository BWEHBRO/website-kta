// Notifikasi melayang dan animasi tombol Simpan
(() => {
  document.head.insertAdjacentHTML(
    'beforeend',
    `<style>
  #pesan{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  #toast{position:fixed;right:20px;bottom:20px;z-index:50;max-width:min(360px,90vw);padding:14px 18px;border-radius:12px;background:#004fc8;color:#fff;font-weight:700;box-shadow:0 12px 30px #0005;opacity:0;transform:translateY(20px);pointer-events:none;transition:.3s}
  #toast.tampil{opacity:1;transform:none}
  #toast.sukses{background:#157f3b}#toast.gagal{background:#c62828}
  .proses::after{content:"";display:inline-block;width:12px;height:12px;margin-left:8px;border:2px solid #fff;border-right-color:transparent;border-radius:50%;vertical-align:-2px;animation:putar .7s linear infinite}
  .beres{background:#157f3b!important;animation:pop .4s}
  @keyframes putar{to{transform:rotate(360deg)}}
  @keyframes pop{50%{transform:scale(1.12)}}
  </style>`,
  );
  document.body.insertAdjacentHTML('beforeend', '<div id="toast" aria-hidden="true"></div>');
  const toast = $('toast');
  let waktu, tombol;

  function selesai(berhasil) {
    if (!tombol) return;
    const b = tombol;
    tombol = null;
    b.classList.remove('proses');
    b.disabled = false;
    b.textContent = berhasil ? 'Tersimpan ✓' : 'Simpan';
    b.classList.toggle('beres', berhasil);
    setTimeout(() => {
      b.textContent = 'Simpan';
      b.classList.remove('beres');
    }, 1800);
  }

  new MutationObserver(() => {
    const t = $('pesan').textContent;
    if (!t) return;
    const sukses = /tersimpan|diperbarui|dihapus|diekspor|terpasang/i.test(t);
    const gagal = /gagal|error|harus|bukan|failed|violat/i.test(t);
    toast.textContent = t;
    toast.className = 'tampil ' + (sukses ? 'sukses' : gagal ? 'gagal' : '');
    clearTimeout(waktu);
    waktu = setTimeout(() => (toast.className = ''), 3500);
    selesai(sukses);
  }).observe($('pesan'), { childList: true });

  $('pesananList').addEventListener('click', (e) => {
    if (e.target.tagName !== 'BUTTON' || e.target.textContent !== 'Simpan') return;
    tombol = e.target;
    tombol.textContent = 'Menyimpan';
    tombol.classList.add('proses');
    // dinonaktifkan setelah klik selesai diproses
    setTimeout(() => tombol && (tombol.disabled = true));
  });
})();
