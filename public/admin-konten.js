const TEKS = [
  ['judul', 'Judul utama (boleh beberapa baris)', 3],
  ['sub', 'Kalimat di bawah judul', 2],
  ['tentang', 'Tentang kami', 5],
  ['visi', 'Visi (satu poin per baris)', 4],
  ['misi', 'Misi (satu poin per baris)', 5],
  ['alamat', 'Alamat', 2],
  ['telp', 'Telepon', 1],
  ['wa', 'WhatsApp', 1],
  ['email', 'Email', 1],
];
const GAMBAR = [
  ['latar', 'Gambar latar atas', false],
  ['slider', 'Foto Tentang Kami (slider)', true],
  ['mitra', 'Logo kerja sama', true],
];
let isi = {},
  terbaca = false;

$('panel').insertAdjacentHTML(
  'beforeend',
  `
<form id="kontenForm" class="kotak" data-tab="Isi Website"><h2>Isi halaman profil</h2>
<p>Kolom yang dikosongkan memakai isi asli halaman.</p>
${TEKS.map(([k, l, n]) => `<label>${l}<textarea name="${k}" rows="${n}" style="display:block;width:100%;padding:10px;font:inherit;font-weight:400"></textarea></label>`).join('')}
${GAMBAR.map(([k, l, banyak]) => `<p><b>${l}</b></p><div id="g-${k}"></div><input type="file" data-gambar="${k}" accept="image/jpeg,image/png,image/webp" ${banyak ? 'multiple' : ''}>`).join('')}
<p><button id="simpanKonten">Simpan perubahan</button></p></form>
<div class="kotak" data-tab="Merek Truk"><h2>Merek truk</h2>
<form id="merekForm"><input name="nama" placeholder="Nama merek baru" required><p><button>Tambah</button></p></form><div id="merekList"></div></div>`,
);

// ---------- menu dashboard ----------
const namaTab = ['Pesanan', 'Produk', 'Isi Website', 'Merek Truk'];
[...$('panel').children].forEach((el) => {
  el.dataset.tab ||= el.querySelector('#pesananList') ? 'Pesanan' : 'Produk';
});
$('panel').insertAdjacentHTML('afterbegin', `<nav id="tab" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px">${namaTab.map((t) => `<button type="button" class="abu">${t}</button>`).join('')}</nav>`);
function buka(t) {
  [...$('panel').children].forEach((el) => {
    if (el.dataset.tab) el.hidden = el.dataset.tab !== t;
  });
  [...$('tab').children].forEach((b) => (b.className = b.textContent === t ? '' : 'abu'));
  if (t === 'Isi Website') muatKonten();
  if (t === 'Merek Truk') daftarMerek();
}
$('tab').onclick = (e) => e.target.tagName === 'BUTTON' && buka(e.target.textContent);
buka('Pesanan');

// ---------- isi website ----------
function tampilGambar() {
  GAMBAR.forEach(([k]) => {
    $('g-' + k).innerHTML =
      (isi[k] || [])
        .map(
          (u, i) =>
            `<span style="display:inline-block;margin:0 8px 8px 0;text-align:center"><img src="${aman(u)}" alt="" style="width:110px;height:80px;object-fit:contain;display:block"><button type="button" class="merah" data-k="${k}" data-i="${i}">Hapus</button></span>`,
        )
        .join('') || '<small>Memakai gambar asli.</small>';
  });
}
const DEFAULTS = {
  judul: 'Partner terbaik\nkebutuhan\nsuku cadang truk',
  sub: 'PT Kemala Terang Abadi berpengalaman lebih dari 15 tahun menyediakan komponen untuk armada Anda.',
  tentang: 'PT Kemala Terang Abadi adalah supplier segala suku cadang truk dengan kualitas terbaik. Kami berusaha menjadi partner yang baik dengan menjaga ketersediaan stok dan kualitas, sehingga kepuasan customer dapat tercapai.',
  visi: 'Menjadi supplier suku cadang truk yang terkemuka dan terpercaya di Indonesia.\nMenyediakan spare part yang berkualitas.',
  misi: 'Memberikan pelayanan suku cadang truk yang cepat dan tepat, sesuai kebutuhan pelanggan.\nMenyediakan produk spare part berkualitas demi memenuhi permintaan pelanggan.\nMenjadi mitra yang handal dan dapat diandalkan memenuhi kebutuhan sparepart di mana pun dan kapan pun.',
  alamat: 'Jl. Tamansari 1 No.6, Maphar, Jakarta Barat 11160',
  telp: '021-625-3530',
  wa: '089529984374',
  email: 'kemalaterangabadi@gmail.com',
};

async function muatKonten() {
  const { data, error } = await db.from('konten').select('nilai').eq('kunci', 'profil');
  if (error) return info('Isi website: ' + error.message);
  terbaca = true;
  isi = data[0]?.nilai || {};
  TEKS.forEach(([k]) => {
    $('kontenForm').elements[k].value = isi[k] || DEFAULTS[k] || '';
  });
  tampilGambar();
}
$('kontenForm').onchange = async (e) => {
  const k = e.target.dataset.gambar;
  if (!k) return;
  info('Mengunggah gambar...');
  for (const file of e.target.files) {
    const nama = `web-${Date.now()}.${file.name.split('.').pop().toLowerCase()}`;
    const { error } = await db.storage.from('foto-produk').upload(nama, file);
    if (error) return info(error.message);
    const url = db.storage.from('foto-produk').getPublicUrl(nama).data.publicUrl;
    isi[k] = k === 'latar' ? [url] : [...(isi[k] || []), url];
  }
  e.target.value = '';
  tampilGambar();
  info('Gambar terunggah. Klik "Simpan perubahan".');
};
$('kontenForm').onclick = (e) => {
  const { k, i } = e.target.dataset;
  if (!k) return;
  isi[k].splice(+i, 1);
  tampilGambar();
};
$('kontenForm').onsubmit = async (e) => {
  e.preventDefault();
  if (!terbaca) return alert('Isi website belum terbaca, jadi tidak disimpan.');
  const btn = $('simpanKonten');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';
  TEKS.forEach(([k]) => (isi[k] = e.target.elements[k].value.trim()));
  const { error } = await db.from('konten').upsert({ kunci: 'profil', nilai: isi });
  btn.disabled = false;
  btn.textContent = 'Simpan perubahan';
  const msg = error ? 'Gagal menyimpan: ' + error.message : 'Isi website tersimpan!';
  info(msg);
  alert(msg);
};

// ---------- merek truk ----------
async function daftarMerek() {
  const { data, error } = await db.from('merek').select('id,nama').order('urutan');
  if (error) return info(error.message);
  $('merekList').innerHTML = data.map((m) => `<p>${aman(m.nama)} <button type="button" class="merah" data-id="${m.id}">Hapus</button></p>`).join('');
}
$('merekForm').onsubmit = async (e) => {
  e.preventDefault();
  const { error } = await db.from('merek').insert({ nama: e.target.elements.nama.value.trim(), urutan: $('merekList').children.length + 1 });
  if (error) return info(error.message);
  e.target.reset();
  daftarMerek();
  muatMerek();
};
$('merekList').onclick = async (e) => {
  if (!e.target.dataset.id || !confirm('Hapus merek ini?')) return;
  const { error } = await db.from('merek').delete().eq('id', e.target.dataset.id);
  if (error) return info(error.message);
  daftarMerek();
  muatMerek();
};

new MutationObserver(() => {
  if (!$('panel').hidden) {
    muatKonten();
    daftarMerek();
  }
}).observe($('panel'), { attributeFilter: ['hidden'] });

if (!$('panel').hidden) {
  muatKonten();
  daftarMerek();
}
