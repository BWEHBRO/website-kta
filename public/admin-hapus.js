// Tombol Hapus, hanya untuk pesanan yang sudah berstatus Dibatalkan
(() => {
  const daftar = $('pesananList');
  const pasang = () =>
    daftar.querySelectorAll('tr[data-nomor]').forEach((tr) => {
      // yang dibaca adalah status tersimpan, bukan pilihan yang belum disimpan
      const tersimpan = [...tr.querySelectorAll('select option')].find((o) => o.defaultSelected);
      if (tersimpan?.value !== 'Dibatalkan' || tr.querySelector('[data-hapus-pesanan]')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'merah';
      b.dataset.hapusPesanan = tr.dataset.nomor;
      b.textContent = 'Hapus';
      tr.lastElementChild.append(b);
    });
  new MutationObserver(pasang).observe(daftar, { childList: true });
  pasang();

  // setelah status disimpan, muat ulang agar tombol Hapus menyesuaikan
  new MutationObserver(() => {
    if (/diperbarui/.test($('pesan').textContent)) muatPesanan();
  }).observe($('pesan'), { childList: true });

  daftar.closest('table').addEventListener(
    'click',
    async (e) => {
      const nomor = e.target.dataset.hapusPesanan;
      if (!nomor) return;
      e.stopPropagation(); // agar tidak dianggap tombol Simpan
      if (!confirm(`Hapus pesanan ${nomor}? Data tidak bisa dikembalikan.`)) return;
      const { data, error } = await db.from('pesanan').delete().eq('nomor', nomor).eq('status', 'Dibatalkan').select('nomor');
      if (error) return info('Gagal menghapus: ' + error.message);
      if (!data.length) return info('Gagal menghapus: pesanan tidak ditemukan atau statusnya sudah berubah.');
      info(`Pesanan ${nomor} dihapus.`);
      muatPesanan();
    },
    true,
  );
})();
