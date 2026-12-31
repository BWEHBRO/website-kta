// Verifikasi 2 langkah (TOTP) dan keluar otomatis untuk halaman admin
(() => {
  const BATAS = 15 * 60 * 1000;
  const catat = () => localStorage.setItem('kta-admin-aktif', Date.now());
  const lewat = () => Date.now() - Number(localStorage.getItem('kta-admin-aktif') || 0) > BATAS;
  const keluar = async () => {
    await db.auth.signOut();
    location.reload();
  };
  let sedang = false;

  function lapisan(isi) {
    let el = $('mfa');
    if (!el) {
      document.body.insertAdjacentHTML('beforeend', '<div id="mfa" style="position:fixed;inset:0;z-index:100;background:#0b1b36;display:grid;place-items:center;padding:16px;overflow:auto"></div>');
      el = $('mfa');
    }
    el.innerHTML = `<form class="kotak" style="max-width:360px;width:100%;text-align:center">${isi}
      <input name="kode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="6 angka" required style="text-align:center;font-size:20px;margin:12px 0">
      <p class="galat" style="color:#c62828"></p><button>Verifikasi</button> <button type="button" class="abu batal">Keluar</button></form>`;
    el.querySelector('.batal').onclick = keluar;
    return el.querySelector('form');
  }

  async function periksa() {
    if (sedang) return;
    sedang = true;
    const { data: aal, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) return keluar();
    if (aal.currentLevel === 'aal2') return;
    lapisan('<p>Memeriksa keamanan...</p>');
    const { data: daftar, error: e2 } = await db.auth.mfa.listFactors();
    if (e2) return keluar();
    let id = daftar.totp[0]?.id,
      isi = '<h2>Kode verifikasi</h2><p>Buka aplikasi Authenticator di HP Anda.</p>';
    if (!id) {
      // hapus pendaftaran yang belum selesai, lalu buat yang baru
      for (const f of daftar.all.filter((x) => x.status !== 'verified')) await db.auth.mfa.unenroll({ factorId: f.id });
      const { data, error: e3 } = await db.auth.mfa.enroll({ factorType: 'totp' });
      if (e3) {
        alert(e3.message);
        return keluar();
      }
      id = data.id;
      isi = `<h2>Aktifkan verifikasi 2 langkah</h2><p>Pindai dengan Google Authenticator atau Microsoft Authenticator.</p>
        <img alt="Kode QR" src="${aman(data.totp.qr_code)}" style="width:200px;height:200px;background:#fff">
        <p><small>Atau ketik kunci ini: <b style="word-break:break-all">${aman(data.totp.secret)}</b></small></p>`;
    }
    const form = lapisan(isi);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const { error: salah } = await db.auth.mfa.challengeAndVerify({ factorId: id, code: form.elements.kode.value });
      if (salah) return (form.querySelector('.galat').textContent = 'Kode salah atau kedaluwarsa.');
      catat();
      location.reload();
    };
  }

  db.auth.onAuthStateChange((kejadian, sesi) => {
    if (!sesi) return;
    if (kejadian === 'SIGNED_IN' && !localStorage.getItem('kta-admin-aktif')) catat();
    // ditunda agar tidak memanggil Supabase di dalam callback
    setTimeout(() => (kejadian === 'INITIAL_SESSION' && lewat() ? keluar() : periksa()));
  });
  $('login').addEventListener('submit', catat);
  ['click', 'keydown', 'touchstart'].forEach((n) => document.addEventListener(n, () => !lewat() && catat()));
  setInterval(async () => {
    const {
      data: { session },
    } = await db.auth.getSession();
    if (session && lewat()) keluar();
  }, 30000);
})();
