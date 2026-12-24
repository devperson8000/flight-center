'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';

function beep(good) {
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)();
    const o = c.createOscillator(); const g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.type = good ? 'sine' : 'square'; o.frequency.value = good ? 880 : 180; g.gain.value = 0.15;
    o.start(); o.stop(c.currentTime + (good ? 0.18 : 0.5));
  } catch {}
}
if (typeof window !== 'undefined') window.__v = (n) => navigator.vibrate && navigator.vibrate(n);

export default function Scan() {
  const [pw, setPw] = useState(null);
  const [mode, setMode] = useState('security');
  const [res, setRes] = useState(null);
  const [manual, setManual] = useState('');
  const [camErr, setCamErr] = useState('');
  const busy = useRef(false);
  const modeRef = useRef('security');
  const pwRef = useRef(null);
  modeRef.current = mode; pwRef.current = pw;

  async function check(ref) {
    if (busy.current || !ref) return;
    busy.current = true;
    let r;
    try { r = await api('scan', { staff: pwRef.current, ref, mode: modeRef.current }); }
    catch (e) { r = { valid: false, title: 'Scan failed', detail: e.message }; }
    beep(r.valid); window.__v(r.valid ? 80 : [200, 80, 200]);
    setRes(r);
  }
  function dismiss() { setRes(null); setManual(''); setTimeout(() => { busy.current = false; }, 600); }

  useEffect(() => { const p = sessionStorage.getItem('fc_staff'); if (p) setPw(p); }, []);
  useEffect(() => {
    if (!pw) return;
    let scanner; let dead = false;
    (async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        scanner = new Html5Qrcode('reader');
        await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 240 }, (text) => check(text), () => {});
        if (dead) scanner.stop().catch(() => {});
      } catch { setCamErr('Camera not available. Allow camera access or type the booking reference below.'); }
    })();
    return () => { dead = true; try { scanner && scanner.isScanning && scanner.stop().catch(() => {}); } catch {} };
  }, [pw]);

  if (!pw) return <main><h1>Scanner</h1><p>Log in on the <Link href="/staff">staff page</Link> first.</p></main>;
  return (
    <main style={{ textAlign: 'center' }}>
      <div className="tabs" style={{ justifyContent: 'center' }}>
        <button className={mode === 'desk' ? '' : 'ghost'} onClick={() => setMode('desk')}>Check-in desk</button>
        <button className={mode === 'security' ? '' : 'ghost'} onClick={() => setMode('security')}>Security</button>
        <button className={mode === 'gate' ? '' : 'ghost'} onClick={() => setMode('gate')}>Boarding gate</button>
        <Link className="btn ghost" href="/staff">Back</Link>
      </div>
      <p className="muted">Scanning for: <b>{{ desk: 'check-in desk and bag drop', security: 'security check', gate: 'boarding gate' }[mode]}</b></p>
      <div id="reader" />
      {camErr && <p className="err">{camErr}</p>}
      <form onSubmit={(e) => { e.preventDefault(); check(manual); }} style={{ maxWidth: 320, margin: '0 auto' }}>
        <label>Or type the booking reference</label>
        <input value={manual} onChange={(e) => setManual(e.target.value.toUpperCase())} maxLength={6} />
        <button>Check</button>
      </form>
      {res && (
        <div className={'result ' + (res.valid ? 'ok' : 'bad')} onClick={dismiss}>
          {res.valid
            ? <svg viewBox="0 0 100 100" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"><circle cx="50" cy="50" r="44" /><path d="M28 52l16 16 30-34" /></svg>
            : <svg viewBox="0 0 100 100" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"><circle cx="50" cy="50" r="44" /><path d="M32 32l36 36M68 32L32 68" /></svg>}
          <h1>{res.title}</h1>
          {res.name && <p><b>{res.name}</b></p>}
          {res.detail && <p>{res.detail}</p>}
          <p style={{ opacity: 0.75, marginTop: 28, fontSize: 18 }}>Tap anywhere to scan the next pass</p>
        </div>
      )}
    </main>
  );
}
