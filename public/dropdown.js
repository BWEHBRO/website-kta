// Menu Kategori dan Merek truk menjadi dropdown. Tombol asli disembunyikan dan tetap dipakai untuk menyaring.
(() => {
  const aside = document.querySelector('.shop aside');
  if (!aside) return;

  document.head.insertAdjacentHTML(
    'beforeend',
    `<style>
  body .shop aside.pakai-dropdown > :not(.pilihan) { display: none !important; }
  body .shop aside .pilihan { display: grid; gap: 12px; grid-column: 1/-1; width: 100%; }
  .pilihan label { display: block; font-size: 13px; font-weight: 700; color: #667085; }
  .pilihan select { display: block; width: 100%; margin-top: 4px; padding: 11px; font: 600 14px inherit; font-family: inherit;
    color: #0b1b36; background: #fff; border: 1px solid #d5dce8; border-radius: 8px; }
  @media (max-width: 700px) { body .shop aside .pilihan { grid-template-columns: 1fr 1fr; gap: 8px; } }
  </style>`,
  );

  const kotak = document.createElement('div');
  kotak.className = 'pilihan';
  const menu = [
    ['data-pilih', 'Kategori'],
    ['data-merek', 'Merek truk'],
  ].map(([atribut, judul]) => {
    const label = document.createElement('label');
    const select = document.createElement('select');
    label.append(judul, select);
    kotak.append(label);
    // memilih di dropdown = menekan tombol aslinya
    select.onchange = () => aside.querySelectorAll(`button[${atribut}]`)[select.selectedIndex]?.click();
    return { atribut, label, select, isi: '' };
  });

  function samakan() {
    let ada = false;
    menu.forEach((m) => {
      const tombol = [...aside.querySelectorAll(`button[${m.atribut}]`)];
      m.label.hidden = !tombol.length;
      if (!tombol.length) return;
      ada = true;
      const isi = tombol.map((b) => b.textContent).join('|');
      if (isi !== m.isi) {
        m.isi = isi;
        m.select.replaceChildren(...tombol.map((b) => new Option(b.textContent.trim())));
      }
      m.select.selectedIndex = Math.max(
        0,
        tombol.findIndex((b) => b.classList.contains('on')),
      );
    });
    if (!ada) return;
    if (kotak.parentElement !== aside) aside.prepend(kotak);
    // hanya ditambahkan sekali, supaya pengamat tidak terpicu terus
    if (!aside.classList.contains('pakai-dropdown')) aside.classList.add('pakai-dropdown');
  }

  new MutationObserver(samakan).observe(aside, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  samakan();
})();
