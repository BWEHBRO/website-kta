// Pilihan merek truk per barang, hanya untuk halaman keranjang
(() => {
  const daftar = document.getElementById('list');
  if (!daftar) return; // halaman lain: tidak melakukan apa pun

  // dropdown merek tunggal yang lama disembunyikan kalau masih ada
  const lama = document.getElementById('truk')?.closest('p');
  if (lama) lama.hidden = true;

  let pilihan = {};
  try {
    pilihan = JSON.parse(localStorage.getItem('kta-merek')) || {};
  } catch (e) {}

  function pasang() {
    daftar.querySelectorAll('.row').forEach((baris) => {
      if (baris.querySelector('select')) return;
      const nama = baris.querySelector('[data-n]').dataset.n;
      const s = document.createElement('select');
      s.setAttribute('aria-label', 'Merek truk untuk ' + nama);
      s.add(new Option('Pilih merek truk', ''));
      [...(window.DAFTAR_MEREK || []), 'Lainnya'].forEach((m) => s.add(new Option(m)));
      s.value = pilihan[nama] || '';
      s.onchange = () => {
        pilihan[nama] = s.value;
        localStorage.setItem('kta-merek', JSON.stringify(pilihan));
      };
      baris.firstElementChild.append(document.createElement('br'), s);
      const foto = window.FOTO_DB?.[nama];
      if (foto) {
        const img = new Image();
        img.src = foto;
        img.alt = nama;
        img.className = 'thumb';
        baris.firstElementChild.prepend(img);
      }
    });
  }
  new MutationObserver(pasang).observe(daftar, { childList: true });
  pasang();
})();
