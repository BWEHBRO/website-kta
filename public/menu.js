let u = null;
try {
  u = JSON.parse(localStorage.getItem('kta-user'));
} catch (e) {}

const masuk = document.querySelector('.topbar .masuk');
const daftar = document.querySelector('.topbar .daftar');

if (u && u.nama && masuk) {
  masuk.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  masuk.className = 'avatar';
  masuk.title = 'Profil ' + u.nama;
  masuk.setAttribute('aria-label', 'Profil ' + u.nama);
  daftar?.remove();
}

// muat ulang setelah masuk atau keluar agar menu ikut berubah
document.addEventListener('click', (e) => {
  if (e.target.id === 'login' || e.target.id === 'logout') {
    setTimeout(() => location.reload(), 100);
  }
});
