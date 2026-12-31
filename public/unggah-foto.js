// Mengecilkan foto lalu mengunggahnya ke Supabase Storage. Mengembalikan URL foto.
// Memakai client `db` yang dibuat di admin.js.
async function kecilkanFoto(file) {
  const gambar = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const skala = Math.min(1, 800 / Math.max(gambar.width, gambar.height));
  const c = document.createElement('canvas');
  c.width = Math.round(gambar.width * skala);
  c.height = Math.round(gambar.height * skala);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; // latar transparan menjadi putih
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(gambar, 0, 0, c.width, c.height);
  const keBlob = (q) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
  let q = 0.82;
  let hasil = await keBlob(q);
  while (hasil.size > 100000 && q > 0.55) {
    q -= 0.09;
    hasil = await keBlob(q);
  }
  return hasil;
}

async function unggahFoto(file, kode) {
  const kecil = await kecilkanFoto(file);
  const aman = String(kode)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 60);
  const nama = `${aman}-${Date.now()}.jpg`;
  // Dikirim sebagai ArrayBuffer supaya tidak dikompres ulang oleh admin-kompres.js
  const { error } = await db.storage.from('foto-produk').upload(nama, await kecil.arrayBuffer(), {
    contentType: 'image/jpeg',
    cacheControl: '31536000', // foto disimpan lama di browser, hemat kuota transfer
  });
  if (error) throw error;
  return db.storage.from('foto-produk').getPublicUrl(nama).data.publicUrl;
}
