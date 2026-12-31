// Perkecil foto otomatis sebelum diunggah dari halaman admin
(() => {
  async function kecilkan(file, maks, target) {
    const gambar = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const skala = Math.min(1, maks / Math.max(gambar.width, gambar.height));
    const c = document.createElement('canvas');
    c.width = Math.round(gambar.width * skala);
    c.height = Math.round(gambar.height * skala);
    c.getContext('2d').drawImage(gambar, 0, 0, c.width, c.height);
    const keBlob = (q) => new Promise((ok) => c.toBlob(ok, file.type, q));
    let q = 0.82;
    let hasil = await keBlob(q);
    // PNG tidak memakai kualitas, agar latar transparan tetap ada
    while (file.type !== 'image/png' && hasil && hasil.size > target && q > 0.55) {
      q -= 0.09;
      hasil = await keBlob(q);
    }
    return hasil && hasil.size < file.size ? hasil : file;
  }

  const asal = db.storage.from.bind(db.storage);
  db.storage.from = (bucket) => {
    const api = asal(bucket);
    const unggah = api.upload.bind(api);
    api.upload = async (nama, file, opsi) => {
      if (bucket !== 'foto-produk' || !file.type?.startsWith('image/')) return unggah(nama, file, opsi);
      const web = nama.startsWith('web-'); // gambar halaman profil dibuat lebih besar
      let kecil = file;
      try {
        kecil = await kecilkan(file, web ? 1920 : 800, web ? 400000 : 100000);
      } catch (e) {
        console.error(e); // format tidak terbaca: unggah file asli
      }
      console.log(`${file.name}: ${Math.round(file.size / 1024)} KB → ${Math.round(kecil.size / 1024)} KB`);
      return unggah(nama, kecil, { ...opsi, contentType: file.type });
    };
    return api;
  };
})();
