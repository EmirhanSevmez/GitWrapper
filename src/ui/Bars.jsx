// Dikey çubuklar (CSS). highlight: vurgulanacak indeks. labelEvery: etiket aralığı. names: ekran okuyucu için tam adlar.
import { useT } from '../i18n/index.js';

export default function Bars({ values, labels, names = labels, highlight, labelEvery = 1, label }) {
  const t = useT();
  const max = Math.max(1, ...values);
  return (
    <div className="bars" role="img" aria-label={t.barsAria(label, names[highlight], values[highlight])}>
      {values.map((v, i) => (
        <div className="bar-col" key={i}>
          <div className="bar-track">
            <div className={`bar${i === highlight ? ' hot' : ''}`} style={{ height: `${Math.max(2, (v / max) * 100)}%`, animationDelay: `${i * 25}ms` }} />
          </div>
          <span className="bar-label" aria-hidden="true">{i % labelEvery === 0 ? labels[i] : ''}</span>
        </div>
      ))}
    </div>
  );
}
