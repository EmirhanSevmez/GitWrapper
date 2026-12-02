import { useMemo } from 'react';

// Sahnenin altında, katkı karelerinden bir şerit. Yükseklikler o slaytın verisinden gelir; slayt değişince kareler yeniden dizilir.
// Üstünde tüm sahneyi kaplayan kare dokusu var; imleç yakınındaki kareler parlar (--mx/--my'yi Story ayarlar). Soru slaytlarında cevabı ele vermemek için haftalık toplam çizilir.
const COLS = 48, ROWS = 5;
const stretch = (a) => Array.from({ length: COLS }, (_, i) => a[Math.floor((i * a.length) / COLS)]);
const weekly = (cal) => Array.from({ length: Math.ceil(cal.length / 7) }, (_, k) => cal.slice(k * 7, k * 7 + 7).reduce((s, d) => s + d.count, 0));

function series(id, w) {
  if (id === 'share') return { values: [] }; // kart ekranı sakin kalır
  if (id === 'hours' && w.byHour) return { values: w.byHour };
  if (id === 'weekdays') return { values: w.byWeekday };
  if (id === 'languages') {
    const cells = w.languages.flatMap((l) => Array(Math.max(1, Math.round(l.share * COLS))).fill(l.color || '#888'));
    return { values: cells.map(() => 1), colors: cells };
  }
  if (id === 'repos') return { values: w.topRepos.map((r) => r.commits) };
  if (id === 'messages' && w.messages?.topWords.length) return { values: w.messages.topWords.map((t) => t.count) };
  return { values: weekly(w.calendar) };
}

export default function Backdrop({ slideId, w }) {
  const cols = useMemo(() => {
    const { values, colors } = series(slideId, w);
    if (!values.length) return Array(COLS).fill({ h: 0 });
    const v = stretch(values), c = colors && stretch(colors), max = Math.max(1, ...v);
    return v.map((x, i) => ({ h: x > 0 ? Math.max(1, Math.ceil((x / max) * ROWS)) : 0, color: c?.[i] }));
  }, [slideId, w]);
  return (
    <div className="backdrop" data-calm={slideId === 'share' || undefined} aria-hidden="true">
      {/* tüm sahne: kare maskeli doku + imleç ışığı (fazladan düğüm yok) */}
      <div className="bd-plane"><div className="bd-ambient" /><div className="bd-spot" /></div>
      <div className="bd-cols">
        {cols.map((c, i) => (
          <span key={i} style={{ '--i': i, color: c.color }}>
            {Array.from({ length: ROWS }, (_, r) => <i key={r} className={ROWS - r <= c.h ? 'on' : undefined} />)}
          </span>
        ))}
      </div>
    </div>
  );
}
