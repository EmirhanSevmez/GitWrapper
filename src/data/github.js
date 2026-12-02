// GitHub kuralı: 1-39 karakter, alfanümerik ve tek tire; tire başta/sonda olamaz. (Hem tarayıcı hem api/ kullanır.)
export const isValidUsername = (u) => typeof u === 'string' && /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(u);

const MAX_CALLS = 5; // token'sız arama kotası dakikada 10; sayfa başına 100 commit
const TIMEOUT_MS = 8000;

/**
 * Tarayıcıdan commit araması, yalnızca verilen repolarla sınırlı (GitHub'ın kendi atfı: sunucunun topRepos'u; en çok 5).
 * E-posta eşleşmesiyle başkasının commit'leri sayılmasın diye `author:` tek başına kullanılmaz.
 * ASLA fırlatmaz, beklemez: hata/403/zaman aşımında o ana kadar toplananı döner.
 * @returns {Promise<{items: object[], total: number, failed: boolean}>}
 */
export async function searchCommits(login, year, repoNames) {
  const out = { items: [], total: 0, failed: false };
  if (!repoNames.length) return out;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const q = `author:${encodeURIComponent(login)}+author-date:${year}-01-01..${year}-12-31` + repoNames.slice(0, 5).map((r) => `+repo:${encodeURIComponent(r)}`).join('');
  try {
    for (let p = 1; p <= MAX_CALLS; p++) {
      const res = await fetch(`https://api.github.com/search/commits?q=${q}&per_page=100&page=${p}`, { headers: { Accept: 'application/vnd.github+json' }, signal });
      if (!res.ok) throw new Error(String(res.status));
      const page = await res.json();
      out.items = out.items.concat(page.items);
      out.total = page.total_count;
      if (!page.items.length || out.items.length >= out.total) break;
    }
  } catch {
    out.failed = true;
  }
  return out;
}
