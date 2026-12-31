// Tombol "Salin resi" dan "Lacak di ekspedisi" di halaman profil
// Format resi dari admin: NAMA EKSPEDISI - NOMOR, contoh: JNE - 1234567890
const SITUS = [
  [/j&t\s*cargo|jnt\s*cargo/i, 'J&T Cargo', 'https://www.jtcargo.id'],
  [/j&t|jnt/i, 'J&T Express', 'https://www.jet.co.id'],
  [/jne/i, 'JNE', 'https://www.jne.co.id'],
  [/indah/i, 'Indah Cargo', 'https://www.indahonline.com'],
  [/dakota/i, 'Dakota Cargo', 'https://www.dakotacargo.co.id'],
];
const hasil = document.getElementById('hasil');

new MutationObserver(() => {
  if (hasil.querySelector('.aksi-resi')) return;
  const teks = hasil.textContent.split(', resi ')[1];
  if (!teks) return;
  const [ekspedisi, ...sisa] = teks.split(' - ');
  const nomor = sisa.length ? sisa.join(' - ').trim() : teks.trim();

  const kotak = document.createElement('span');
  kotak.className = 'aksi-resi';
  kotak.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px';

  const salin = document.createElement('button');
  salin.type = 'button';
  salin.className = 'btn';
  salin.textContent = 'Salin resi';
  salin.onclick = async () => {
    try {
      await navigator.clipboard.writeText(nomor);
      salin.textContent = 'Tersalin ✓';
    } catch (e) {
      prompt('Salin nomor resi:', nomor);
    }
  };
  kotak.append(salin);

  const cocok = sisa.length && SITUS.find(([pola]) => pola.test(ekspedisi));
  if (cocok) {
    const link = document.createElement('a');
    link.className = 'btn';
    link.style.color = '#fff';
    link.href = cocok[2];
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Buka situs ' + cocok[1];
    kotak.append(link);
  }
  hasil.append(kotak);
}).observe(hasil, { childList: true });
