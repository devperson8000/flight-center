'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getUser, money } from '../lib/api';
export default function Home() {
  const [u, setU] = useState(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setU(getUser()); }, []);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const d = await api(mode, { name, pin }); localStorage.setItem('fc_user', JSON.stringify(d.user)); setU(d.user); }
    catch (x) { setErr(x.message); }
    finally { setBusy(false); }
  }
  if (!u) return (
    <main style={{ maxWidth: 920 }}>
      <section className="hero">
        <div className="eyebrow">Your journey starts here</div>
        <h1>Welcome aboard<br/>Flight Center.</h1>
        <p>Book your seat, manage your trip and move through the terminal. Your whole journey, all in one place.</p>
        <div className="hero-actions"><a className="btn" href="#passenger-login">Passenger sign in</a><Link className="btn ghost" href="/board">View departures ↗</Link></div>
      </section>
      <div className="stat-strip">
        <div className="stat"><strong>01 / Book</strong><span>Choose your flight and seat</span></div>
        <div className="stat"><strong>02 / Check in</strong><span>Get your digital boarding pass</span></div>
        <div className="stat"><strong>03 / Board</strong><span>Scan through to your aircraft</span></div>
      </div>
      <section id="passenger-login" style={{ maxWidth: 460, margin: '30px auto 0' }}>
        <div className="card">
          <div className="eyebrow" style={{color:'#9a6a09'}}>Passenger portal</div>
          <h2 style={{marginTop:5}}> {mode === 'login' ? 'Good to have you back' : 'Create your passenger account'}</h2>
          <p className="muted" style={{fontSize:14}}>Use your name and 4-digit PIN to access your bookings and Flight Center bank.</p>
          <form onSubmit={submit}>
            <label>Full name, as on your ID</label>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Enter your full name" required />
            <label>4-digit PIN</label>
            <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\\D/g,'').slice(0,4))} inputMode="numeric" maxLength={4} type="password" placeholder="••••" required />
            {err && <p className="err">{err}</p>}
            <button type="submit" disabled={busy} style={{width:'100%'}}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in to Flight Center →' : 'Create passenger account →'}</button>
          </form>
          <p style={{textAlign:'center',fontSize:14,marginBottom:0}}>{mode === 'login' ? 'New passenger? ' : 'Already registered? '}<button type="button" className="ghost" onClick={() => {setMode(mode === 'login' ? 'register' : 'login');setErr('');}}>{mode === 'login' ? 'Create an account' : 'Sign in instead'}</button></p>
        </div>
      </section>
    </main>
  );
  return (
    <main>
      <section className="hero">
        <div className="eyebrow">Passenger portal · Flight Center</div>
        <h1>Good to see you,<br/>{u.name.split(' ')[0]}.</h1>
        <p>Your next journey is just a few steps away. Manage your booking, check your pass and keep an eye on your balance.</p>
        <div className="hero-actions"><Link className="btn" href="/book">Find a flight →</Link><Link className="btn ghost" href="/trips">View my trips</Link></div>
      </section>
      <div className="steps">
        <Link href="/book"><span className="eyebrow" style={{color:'#9a6a09'}}>01 · Reservations</span><strong>Book a flight</strong><span className="muted">Choose your destination, cabin and extras.</span></Link>
        <Link href="/trips"><span className="eyebrow" style={{color:'#9a6a09'}}>02 · Your journey</span><strong>My trips & check-in</strong><span className="muted">Track approval and open your boarding pass.</span></Link>
        <Link href="/bank"><span className="eyebrow" style={{color:'#9a6a09'}}>03 · Account</span><strong>Flight Center Bank</strong><span className="muted">View your balance and transactions.</span></Link>
        <Link href="/board"><span className="eyebrow" style={{color:'#9a6a09'}}>04 · Terminal</span><strong>Departures board</strong><span className="muted">See live flight times and gate information.</span></Link>
      </div>
      <p style={{marginTop:22}}><button className="ghost" onClick={() => { localStorage.removeItem('fc_user'); setU(null); }}>Sign out</button></p>
    </main>
  );
}
