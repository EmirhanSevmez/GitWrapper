// Takvim ısı haritası: düz SVG, hafta sütunları x gün satırları.
// color verilirse renkler satır içi özniteliktir (html2canvas SVG'yi ayrı görsel çizer, sayfa CSS'i uygulanmaz); yoksa CSS sınıfı.
const ALPHA = [0.08, 0.3, 0.52, 0.76, 1];

export default function Heatmap({ calendar, label, color }) {
  if (!calendar.length) return null;
  const pad = new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay();
  const max = Math.max(1, ...calendar.map((d) => d.count));
  const cols = Math.ceil((pad + calendar.length) / 7);
  const C = 10, G = 2;
  return (
    <svg className="heatmap" viewBox={`0 0 ${cols * (C + G)} ${7 * (C + G)}`} role="img" aria-label={label}>
      {calendar.map((d, i) => {
        const idx = pad + i;
        const level = d.count ? Math.min(4, Math.ceil(Math.sqrt(d.count / max) * 4)) : 0;
        const paint = color ? { fill: level ? color : '#fff', fillOpacity: ALPHA[level] } : { className: `hm l${level}` };
        return <rect key={d.date} {...paint} x={Math.floor(idx / 7) * (C + G)} y={(idx % 7) * (C + G)} width={C} height={C} rx="2" />;
      })}
    </svg>
  );
}
