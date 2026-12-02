// Takvim ısı haritası: düz SVG, hafta sütunları x gün satırları.
// color verilirse (paylaşım kartı) SVG yerine düz kutular çizilir: html2canvas SVG'yi yanlış boyutta ve kırpık çiziyordu.
const ALPHA = [0.08, 0.3, 0.52, 0.76, 1];

export default function Heatmap({ calendar, label, color }) {
  if (!calendar.length) return null;
  const pad = new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay();
  const max = Math.max(1, ...calendar.map((d) => d.count));
  const cols = Math.ceil((pad + calendar.length) / 7);
  const C = 10, G = 2;
  const levelOf = (d) => (d.count ? Math.min(4, Math.ceil(Math.sqrt(d.count / max) * 4)) : 0);
  if (color) {
    return (
      <div className="heatmap hm-grid" role="img" aria-label={label} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: pad }, (_, i) => <i key={i} style={{ opacity: 0 }} />)}
        {calendar.map((d) => <i key={d.date} style={{ background: levelOf(d) ? color : '#fff', opacity: ALPHA[levelOf(d)] }} />)}
      </div>
    );
  }
  return (
    <svg className="heatmap" viewBox={`0 0 ${cols * (C + G)} ${7 * (C + G)}`} role="img" aria-label={label}>
      {calendar.map((d, i) => {
        const idx = pad + i;
        return <rect key={d.date} className={`hm l${levelOf(d)}`} x={Math.floor(idx / 7) * (C + G)} y={(idx % 7) * (C + G)} width={C} height={C} rx="2" />;
      })}
    </svg>
  );
}
