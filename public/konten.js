// Menampilkan isi website yang diatur dari admin
(async () => {
  const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const { data, error } = await db.from('konten').select('nilai').eq('kunci', 'profil');
  if (error || !data.length) return;
  const k = data[0].nilai;
  const aman = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const q = (s) => document.querySelector(s);
  const baris = (v) =>
    String(v)
      .split('\n')
      .filter((x) => x.trim());

  if (k.judul && q('.utama h1')) {
    const b = baris(k.judul),
      akhir = b.pop();
    q('.utama h1').innerHTML = b.map((x) => aman(x) + '<br>').join('') + `<span>${aman(akhir)}</span>`;
  }
  if (k.sub && q('.utama .teks')) q('.utama .teks').textContent = k.sub;
  if (k.latar?.length && q('.utama')) q('.utama').style.background = `linear-gradient(90deg,#000e 30%,#0008), url("${k.latar[0]}") center/cover`;
  if (k.tentang && q('#tentang p')) q('#tentang p').textContent = k.tentang;
  document.querySelectorAll('.alt .two ul').forEach((ul, i) => {
    const v = [k.visi, k.misi][i];
    if (v)
      ul.innerHTML = baris(v)
        .map((x) => `<li>${aman(x)}</li>`)
        .join('');
  });
  if (k.slider?.length && q('.track')) q('.track').innerHTML = k.slider.map((u) => `<img src="${aman(u)}" alt="Foto perusahaan">`).join('');
  if (k.mitra?.length)
    document.querySelectorAll('.logo-group').forEach((g) => {
      g.innerHTML = k.mitra.map((u) => `<div class="logo-card"><img src="${aman(u)}" alt="Logo mitra"></div>`).join('');
    });

  const kontak = q('.foot .cols > div:nth-child(2) p');
  if (kontak && k.alamat && k.telp && k.wa && k.email) {
    const wa = k.wa.replace(/\D/g, '').replace(/^0/, '62');
    kontak.innerHTML = `${aman(k.alamat)}<br>Telp. <a href="tel:${aman(k.telp.replace(/[^\d+]/g, ''))}">${aman(k.telp)}</a><br>WhatsApp <a href="https://wa.me/${wa}">${aman(k.wa)}</a><br><a href="mailto:${aman(k.email)}">${aman(k.email)}</a>`;
  }
})();
