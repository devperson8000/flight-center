'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getUser, money } from '../../lib/api';
import { usePoll } from '../../lib/usePoll';
export default function Bank() {
  const r = useRouter();
  const [u, setU] = useState(null);
  useEffect(() => { const x = getUser(); if (!x) r.push('/'); else setU(x); }, []);
  const fn = useCallback(() => (u ? api('me', u) : Promise.resolve(null)), [u]);
  const [d, load, loadError] = usePoll(fn, 3000);
  if (!d) return <main><h1>Bank</h1>{loadError ? <div className="card"><p className="err" role="alert">{loadError}</p><button type="button" onClick={load}>Try again</button></div> : <p className="muted">Loading your account…</p>}</main>;
  return (
    <main>
      <h1>Flight Center Bank</h1>
      <div className="card" style={{ background: 'var(--board)', color: '#fff' }}>
        <span style={{ color: '#8ba0b5' }}>Available balance</span>
        <div style={{ fontSize: 44, fontWeight: 700, color: 'var(--yellow)' }}>{money(d.user.balance)}</div>
        <div style={{ color: '#8ba0b5' }}>{d.user.name}, account FC-{d.user.id.slice(0, 8).toUpperCase()}</div>
      </div>
      <h2>Transactions</h2>
      {d.transactions.map((t) => (
        <div className="card row" key={t.id}>
          <div>{t.description}<br /><span className="muted">{new Date(t.created_at).toLocaleString()}</span></div>
          <b style={{ color: t.amount > 0 ? 'var(--ok)' : 'var(--ink)' }}>{t.amount > 0 ? '+' : '-'}{money(Math.abs(t.amount))}</b>
        </div>
      ))}
    </main>
  );
}
