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

export default function ShareDock({ wrapped, targetRef, storyRef }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [fmtId, setFmtId] = useState('story'); // 'story' 9:16 | 'post' 4:5
  const cache = useRef({}); // PNG önceden üretilir: Safari paylaşımı, tıklamadan sonra uzun beklemeyi kullanıcı hareketi saymaz
  const { year, user } = wrapped;
  const kind = fmtId === 'story' && storyRef ? 'story' : 'post'; // storyRef yoksa 4:5'e düş
  const fileName = `github-wrapped-${year}-${user.login}-${kind}.png`;
  const url = `${location.origin}${location.pathname}?u=${encodeURIComponent(user.login)}&year=${year}`;
  const text = `My ${year} on GitHub, wrapped: ${wrapped.persona.title}.`;

  const png = () => (cache.current[kind] ??= (async () => {
    const node = (kind === 'story' ? storyRef : targetRef)?.current;
    if (!node) throw new Error('no target');
    return renderPng(node);
  })().catch(() => { delete cache.current[kind]; throw fail(IMG_ERR); }));

  // Slayt animasyonu bitince (0.5 sn) ve biçim değişince seçili kartı hazırla.
  useEffect(() => {
    const t = setTimeout(() => png().catch(() => {}), 800);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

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
      {storyRef && (
        <div className="share-dock__fmt" role="group" aria-label="Image format">
          <button type="button" aria-pressed={kind === 'story'} onClick={() => setFmtId('story')}>Story 9:16</button>
          <button type="button" aria-pressed={kind === 'post'} onClick={() => setFmtId('post')}>Post 4:5</button>
        </div>
      )}
      <button type="button" onClick={share} disabled={busy} aria-busy={busy} aria-label="Share your wrapped card">
        {busy ? 'Working...' : 'Share'}
      </button>
      <button type="button" onClick={save} disabled={busy} aria-label="Download your wrapped card as PNG">
        Download image
      </button>
      <button type="button" onClick={copy} disabled={busy} aria-label="Copy link to your wrapped">
        Copy link
      </button>
      <a href={tweet} target="_blank" rel="noopener noreferrer" aria-label="Share on X (Twitter)">
        Share on X
      </a>
      <a href={linkedin} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn">
        LinkedIn
      </a>
      <p className="share-dock__msg" role="status">{msg}</p>
    </div>
  );
}
