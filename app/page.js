'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getUser } from '../lib/api';
export default function Home() {
  const [u, setU] = useState(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { setU(getUser()); }, []);
  async function submit(e) {
    e.preventDefault(); setErr('');
    try { const d = await api(mode, { name, pin }); localStorage.setItem('fc_user', JSON.stringify(d.user)); setU(d.user); }
    catch (x) { setErr(x.message); }
  }
  if (!u) return (
    <main style={{ maxWidth: 420 }}>
      <h1>Flight Center</h1>
      <p className="muted">Book your flight, get approved, check in, then head to the terminal.</p>
      <form className="card" onSubmit={submit}>
        <label>Full name, as on your ID</label>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        <label>4-digit PIN</label>
        <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" maxLength={4} type="password" />
        {err && <p className="err">{err}</p>}
        <button type="submit">{mode === 'login' ? 'Log in' : 'Create account'}</button>{' '}
        <button type="button" className="ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'New here? Sign up' : 'Have an account? Log in'}
        </button>
      </form>
    </main>
  );
  return (
    <main>
      <h1>Welcome, {u.name}</h1>
      <p className="muted">Do these in order before you go to the terminal.</p>
      <div className="steps">
        <Link href="/book"><strong>1. Book a flight</strong><span className="muted">Pick a flight and seat, pay from your bank.</span></Link>
        <Link href="/trips"><strong>2. Get approved</strong><span className="muted">Staff review every booking.</span></Link>
        <Link href="/trips"><strong>3. Check in</strong><span className="muted">Then get your boarding pass.</span></Link>
        <Link href="/bank"><strong>Your bank</strong><span className="muted">Balance and transactions.</span></Link>
      </div>
      <p><button className="ghost" onClick={() => { localStorage.removeItem('fc_user'); setU(null); }}>Log out</button></p>
    </main>
  );
}
