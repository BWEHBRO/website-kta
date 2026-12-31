// Logo pembayaran dan pengiriman di footer, sesuai pengaturan admin
(async () => {
  const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const { data, error } = await db.from('konten').select('nilai').eq('kunci', 'bayar');
  if (error || !data.length) return;
  const grup = document.querySelectorAll('.foot .partner > div');
  ['pembayaran', 'pengiriman'].forEach((k, i) => {
    const daftar = data[0].nilai[k];
    if (!grup[i] || !daftar) return;
    grup[i].querySelectorAll('.logo').forEach((el) => el.remove());
    daftar.forEach((x) => {
      const kotak = document.createElement('span');
      kotak.className = 'logo';
      if (x.logo) {
        const img = new Image();
        img.src = x.logo;
        img.alt = x.nama;
        kotak.append(img);
      } else kotak.textContent = x.nama;
      grup[i].append(kotak);
    });
  });
})();
