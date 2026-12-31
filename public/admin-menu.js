// Menu dua garis untuk tampilan HP di halaman admin
(() => {
  document.head.insertAdjacentHTML(
    'beforeend',
    `<style>
  #burger{display:none}
  @media(max-width:850px){
    header{padding:0 14px;gap:10px}
    header b{flex:1;font-size:13px}
    header:has(#burger:not([hidden])) #burger{display:block;position:relative;width:40px;height:40px;padding:0;background:transparent}
    #burger::before,#burger::after{content:"";position:absolute;left:8px;width:24px;height:2px;background:currentColor;transition:.25s}
    #burger::before{top:15px}
    #burger::after{top:23px}
    #burger[aria-expanded=true]::before{top:19px;transform:rotate(45deg)}
    #burger[aria-expanded=true]::after{top:19px;transform:rotate(-45deg)}
    #panel #tab{display:none!important;position:fixed;top:64px;left:0;right:0;bottom:auto;width:auto;z-index:19;flex-direction:column;margin:0!important;padding:6px 16px 14px;border-radius:0;background:#0b1b36;box-shadow:0 14px 28px #0006}
    #panel #tab.buka{display:flex!important}
    #panel #tab button{border-radius:0;border-bottom:1px solid #ffffff1f;padding:15px 6px}
  }
  </style>`,
  );

  const tombol = document.createElement('button');
  tombol.id = 'burger';
  tombol.type = 'button';
  tombol.setAttribute('aria-label', 'Menu admin');
  tombol.setAttribute('aria-expanded', 'false');
  document.querySelector('header').append(tombol);

  const panel = document.getElementById('panel');
  const atur = (buka) => {
    document.getElementById('tab')?.classList.toggle('buka', buka);
    tombol.setAttribute('aria-expanded', buka);
  };
  // tombol hanya ada setelah login
  const cek = () => (tombol.hidden = panel.hidden);
  new MutationObserver(cek).observe(panel, { attributeFilter: ['hidden'] });
  cek();

  document.addEventListener('click', (e) => {
    if (e.target === tombol) atur(tombol.getAttribute('aria-expanded') !== 'true');
    else if (e.target.closest('#tab button') || !e.target.closest('#tab')) atur(false);
  });
})();
