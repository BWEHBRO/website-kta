const track = document.querySelector('.track');
let i = 0,
  berhenti = false;
track.onmouseenter = () => (berhenti = true);
track.onmouseleave = () => (berhenti = false);
setInterval(() => {
  if (berhenti) return;
  i = (i + 1) % track.children.length;
  track.style.transform = `translateX(-${i * 100}%)`;
}, 3000); // 3000 = geser setiap 3 detik
