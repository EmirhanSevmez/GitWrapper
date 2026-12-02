const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'this', 'that', 'into']);

/**
 * Saf fonksiyon. commits: GitHub commit-arama öğeleri ({sha, commit:{author:{date}, message}}).
 * Saat commit'in kendi ofsetli tarihinden okunur (yerel saat). Yıl dışı commit'ler ve aynı sha atlanır.
 * Dönen: { byHour, messages } (sözleşmedeki biçimde).
 */
export function analyzeCommits(commits, year) {
  const byHour = Array(24).fill(0);
  const seen = new Set();
  const subjects = [];
  for (const c of commits) {
    const iso = c.commit?.author?.date || '';
    if (!iso.startsWith(String(year)) || (c.sha && seen.has(c.sha))) continue;
    if (c.sha) seen.add(c.sha);
    byHour[Number(iso.slice(11, 13))]++;
    const subject = (c.commit.message || '').split('\n')[0].trim();
    if (subject && !/^merge /i.test(subject)) subjects.push(subject);
  }
  const words = new Map();
  for (const s of subjects) for (const w of s.toLowerCase().match(/\p{L}{3,}/gu) || []) if (!STOP.has(w)) words.set(w, (words.get(w) || 0) + 1);
  const topWords = [...words].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([word, count]) => ({ word, count }));
  const byLen = [...subjects].sort((a, b) => a.length - b.length);
  return { byHour, messages: { shortest: byLen[0] ?? null, longest: byLen.at(-1) ?? null, topWords } };
}
