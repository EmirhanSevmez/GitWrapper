// Takvim ısı haritası: düz SVG, hafta sütunları x gün satırları.
// color verilirse (paylaşım kartı) <canvas>'a çizilir: html2canvas SVG'yi kırpıyordu, kutu ızgarası da kesirli piksellerde eğri duruyordu.
// Canvas tek görseldir: kutuyu tam doldurur, kareler eşit kalır.
const ALPHA = [0.08, 0.3, 0.52, 0.76, 1];

export default function Heatmap({ calendar, label, color }) {
  if (!calendar.length) return null;
  const pad = new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay();
  const max = Math.max(1, ...calendar.map((d) => d.count));
  const cols = Math.ceil((pad + calendar.length) / 7);
  const C = 10, G = 2;
  const levelOf = (d) => (d.count ? Math.min(4, Math.ceil(Math.sqrt(d.count / max) * 4)) : 0);
  if (color) return <canvas className="heatmap" role="img" aria-label={label} ref={(el) => {
    if (!el) return;
    const K = 2; // 2x çöz: 1080 genişlikte de net
    el.width = (cols * (C + G) - G) * K;
    el.height = (7 * (C + G) - G) * K;
    const g = el.getContext('2d');
    // Yılın dışında kalan baş ve son yuvalar da boş kare çizilir: ızgara tam dikdörtgen olur, kutuya oturur.
    for (let idx = 0; idx < cols * 7; idx++) {
      const d = calendar[idx - pad], l = d ? levelOf(d) : 0;
      g.globalAlpha = ALPHA[l];
      g.fillStyle = l ? color : '#fff';
      g.beginPath();
      g.roundRect(Math.floor(idx / 7) * (C + G) * K, (idx % 7) * (C + G) * K, C * K, C * K, 2 * K);
      g.fill();
    }
  }} />;
  return (
    <svg className="heatmap" viewBox={`0 0 ${cols * (C + G)} ${7 * (C + G)}`} role="img" aria-label={label}>
      {calendar.map((d, i) => {
        const idx = pad + i;
        return <rect key={d.date} className={`hm l${levelOf(d)}`} x={Math.floor(idx / 7) * (C + G)} y={(idx % 7) * (C + G)} width={C} height={C} rx="2" />;
      })}
    </svg>
  );
}
