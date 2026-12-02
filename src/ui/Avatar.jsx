import { useState } from 'react';

// Uzak görsel yüklenmezse baş harf görünür; kart bu yüzden her koşulda düzgün.
export default function Avatar({ user, size = 96 }) {
  const [ok, setOk] = useState(true);
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size / 2 }}>
      <span aria-hidden="true">{(user.login[0] || '?').toUpperCase()}</span>
      {ok && <img src={user.avatarUrl} alt="" crossOrigin="anonymous" onError={() => setOk(false)} width={size} height={size} />}
    </span>
  );
}
