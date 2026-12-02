// CSS konfeti: kütüphane yok, rastgelelik yok (konumlar indeksten türer). Hareket azaltma açıksa çağıran taraf hiç çizmez.
const COLORS = ['#39d353', '#58a6ff', '#c4a3ff', '#ff8fc7', '#ffb454'];

export default function Confetti({ n = 40 }) {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i * 53) % 900}ms`, animationDuration: `${2200 + ((i * 71) % 1200)}ms` }} />
      ))}
    </div>
  );
}
