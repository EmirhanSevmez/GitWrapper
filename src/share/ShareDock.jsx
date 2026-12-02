import { useEffect, useRef, useState } from 'react';
import './share.css';

async function renderPng(node) {
  const { default: html2canvas } = await import('html2canvas');
  // Hikâye kartı zaten 1080x1920 (scale 1); 4:5 ekran kartı 2x çizilir.
  const canvas = await html2canvas(node, { useCORS: true, scale: node.offsetWidth >= 1000 ? 1 : 2, backgroundColor: null });
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) throw new Error('empty canvas');
  return blob;
}

const IMG_ERR = 'Could not create the image. Please try again.';
const fail = (msg) => Object.assign(new Error(msg), { shown: true });

export default function ShareDock({ wrapped, targetRef, storyRef, kind, onKind, roast, onRoast }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const cache = useRef({}); // PNG önceden üretilir: Safari paylaşımı, tıklamadan sonra uzun beklemeyi kullanıcı hareketi saymaz
  const { year, user } = wrapped;
  const fileName = `github-wrapped-${year}-${user.login}-${kind}.png`;
  const url = `${location.origin}${location.pathname}?u=${encodeURIComponent(user.login)}&year=${year}`;
  const facts = [
    `${new Intl.NumberFormat('en-US').format(wrapped.totals.commits)} commits`,
    wrapped.streak.longest > 1 && `a ${wrapped.streak.longest}-day streak`,
    wrapped.languages[0] && `mostly ${wrapped.languages[0].name}`,
  ].filter(Boolean).join(', ');
  const text = `My ${year} on GitHub: ${wrapped.persona.title}. ${facts}.`;

  const key = `${kind}${roast ? '-roast' : ''}`;
  const png = () => (cache.current[key] ??= (async () => {
    const node = (kind === 'story' ? storyRef : targetRef)?.current;
    if (!node) throw new Error('no target');
    return renderPng(node);
  })().catch(() => { delete cache.current[key]; throw fail(IMG_ERR); }));

  // Slayt animasyonu bitince (0.5 sn) ve biçim değişince seçili kartı hazırla.
  useEffect(() => {
    const t = setTimeout(() => png().catch(() => {}), 800);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const run = (fn, errText) => async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      setMsg((await fn()) || '');
    } catch (e) {
      if (e?.name !== 'AbortError') setMsg(e?.shown ? e.message : errText); // AbortError: kullanıcı paylaşımı kapattı
    } finally {
      setBusy(false);
    }
  };

  const download = (b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const share = run(async () => {
    const b = await png();
    const file = new File([b], fileName, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text, url });
      return '';
    }
    download(b);
    return 'Image downloaded.';
  }, 'Sharing failed. Try "Download image" instead.');

  const save = run(async () => {
    download(await png());
    return 'Image downloaded.';
  }, IMG_ERR);

  const copy = run(async () => {
    await navigator.clipboard.writeText(url);
    return 'Link copied.';
  }, 'Could not copy the link. Copy it from the address bar instead.');

  const tweet = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  return (
    <div className="share-dock">
      <div className="share-dock__fmt" role="group" aria-label="Image format">
        <button type="button" aria-pressed={kind === 'story'} onClick={() => onKind('story')}>Story<small>9:16</small></button>
        <button type="button" aria-pressed={kind === 'post'} onClick={() => onKind('post')}>Post<small>4:5</small></button>
      </div>
      <label className="share-dock__roast"><input type="checkbox" checked={roast} onChange={(e) => onRoast(e.target.checked)} />Roast mode<small>a less flattering card</small></label>
      <div className="share-dock__main">
        <button type="button" className="share-dock__go" onClick={share} disabled={busy} aria-busy={busy} aria-label="Share your wrapped card">
          {busy ? 'Working...' : 'Share image'}
        </button>
        <button type="button" onClick={save} disabled={busy} aria-label="Download your wrapped card as PNG">Download</button>
      </div>
      <div className="share-dock__links">
        <button type="button" onClick={copy} disabled={busy} aria-label="Copy link to your wrapped">Copy link</button>
        <a href={tweet} target="_blank" rel="noopener noreferrer" aria-label="Share on X (Twitter)">Post on X</a>
        <a href={linkedin} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn">LinkedIn</a>
      </div>
      <p className="share-dock__msg" role="status">{msg}</p>
    </div>
  );
}
