// Merapikan panel kategori dan merek truk di halaman shop
(() => {
  const aside = document.querySelector('.shop aside');
  if (!aside) return;
  document.head.insertAdjacentHTML(
    'beforeend',
    `<style>
  .shop aside{display:block!important;max-height:calc(100vh - 32px);overflow-y:auto;padding:6px 14px}
  .grup{border-bottom:1px solid #e1e6ef;padding:4px 0}.grup:last-child{border:0}
  .grup summary{display:flex;justify-content:space-between;cursor:pointer;padding:10px 4px;font-size:13px;font-weight:700;text-transform:uppercase;color:#0b1b36;list-style:none}
  .grup summary::-webkit-details-marker{display:none}
  .grup summary::after{content:"+";font-size:18px;line-height:1}.grup[open] summary::after{content:"−"}
  .grup input{display:block;width:100%;flex:none;margin:0 0 6px;padding:8px 10px;border:1px solid #d5dce8;border-radius:8px;font-size:13px}
  .grup .isi{max-height:260px;overflow-y:auto}
  .shop aside .grup button{display:block;width:100%;margin:0 0 2px;padding:7px 10px;font-size:13px;white-space:normal}
  .shop aside .grup button[hidden]{display:none}
  @media(max-width:700px){.shop aside{position:static;max-height:none}.grup .isi{max-height:220px}}
  </style>`,
  );

  function susun() {
    const judul = [...aside.querySelectorAll(':scope > h3')];
    if (!judul.length) return;
    pengamat.disconnect();
    const hp = window.matchMedia('(max-width:700px)').matches;
    judul.forEach((h) => {
      const grup = document.createElement('details');
      grup.className = 'grup';
      grup.open = !hp; // di HP tertutup agar produk langsung terlihat
      const kepala = document.createElement('summary');
      kepala.textContent = h.textContent;
      const isi = document.createElement('div');
      isi.className = 'isi';
      while (h.nextElementSibling && h.nextElementSibling.tagName === 'BUTTON') isi.append(h.nextElementSibling);
      grup.append(kepala);
      if (isi.children.length > 8) {
        const cari = document.createElement('input');
        cari.type = 'search';
        cari.placeholder = 'Cari ' + h.textContent.toLowerCase();
        cari.setAttribute('aria-label', cari.placeholder);
        cari.oninput = () => {
          const q = cari.value.toLowerCase();
          [...isi.children].forEach((b) => (b.hidden = !b.textContent.toLowerCase().includes(q)));
        };
        grup.append(cari);
      }
      grup.append(isi);
      h.replaceWith(grup);
    });
  }
  // tunggu sampai produk.js selesai mengisi panel
  const pengamat = new MutationObserver(susun);
  pengamat.observe(aside, { childList: true });
  susun();
})();
