// Perbarui riwayat dan status pesanan otomatis di halaman profil
(() => {
  const daftar = document.getElementById('riwayat');

  async function tampilStatus() {
    if (!dbToko) return;
    for (const tombol of [...daftar.querySelectorAll('[data-lacak]')].slice(0, 10)) {
      const { data, error } = await dbToko.rpc('lacak_pesanan', { p_nomor: tombol.dataset.lacak });
      if (error) continue; // gangguan koneksi: biarkan riwayat
      if (!data.length) {
        // pesanan sudah dihapus admin: keluarkan dari riwayat
        orders = baca('kta-orders', []).filter((o) => o.id !== tombol.dataset.lacak);
        simpan('kta-orders', orders);
        tombol.closest('.row').remove();
        continue;
      }
      let label = tombol.parentElement.querySelector('.status');
      if (!label) {
        label = document.createElement('b');
        label.className = 'status';
        label.style.marginRight = '10px';
        tombol.before(label);
      }
      label.textContent = data[0].status;
    }
  }
  function segarkan() {
    orders = baca('kta-orders', []);
    akun();
    tampilStatus();
  }

  window.addEventListener('storage', segarkan); // pesanan baru dari tab lain
  window.addEventListener('pageshow', segarkan); // kembali lewat tombol Back
  document.addEventListener('visibilitychange', () => document.hidden || segarkan());
  setInterval(() => document.hidden || tampilStatus(), 60000); // cek status tiap 1 menit
})();
