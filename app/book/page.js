'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getUser, fmtTime, money } from '../../lib/api';
const ROWS = Array.from({ length: 10 }, (_, i) => i + 1);
export default function Book() {
  const r = useRouter();
  const [u, setU] = useState(null);
  const [me, setMe] = useState(null);
  const [flights, setFlights] = useState([]);
  const [f, setF] = useState(null);
  const [taken, setTaken] = useState([]);
  const [seat, setSeat] = useState('');
  const [pname, setPname] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    const x = getUser(); if (!x) { r.push('/'); return; }
    setU(x); setPname(x.name);
    api('flights').then((d) => setFlights(d.flights));
    api('me', x).then(setMe).catch(() => {});
  }, []);
  async function pick(fl) { setF(fl); setSeat(''); setErr(''); const d = await api('seats', { flight_id: fl.id }); setTaken(d.taken); }
  async function pay() {
    setErr('');
    try { await api('book', { ...u, flight_id: f.id, seat, passenger_name: pname }); r.push('/trips'); }
    catch (x) { setErr(x.message); if (f) pick(f); }
  }
  return (
    <main>
      <h1>Book a flight</h1>
      {me && <p className="muted">Bank balance: <b>{money(me.user.balance)}</b></p>}
      {flights.map((fl) => (
        <div className="card row" key={fl.id}>
          <div><b>{fl.code}</b> &nbsp;{fl.origin} to <b>{fl.destination}</b><br /><span className="muted">Departs {fmtTime(fl.depart_at)}, gate {fl.gate}, {fl.status}</span></div>
          <div><b>{money(fl.price)}</b> <button onClick={() => pick(fl)} disabled={['Departed', 'Cancelled'].includes(fl.status)}>Select</button></div>
        </div>
      ))}
      {f && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{f.code} to {f.destination}: choose a seat</h2>
          <div className="seats">
            {ROWS.flatMap((n) => ['A', 'B', 'C', null, 'D', 'E', 'F'].map((l, i) => {
              if (!l) return <span key={n + 'g'} />;
              const id = n + l; const t = taken.includes(id);
              return <button key={id} disabled={t} className={'seat' + (t ? ' taken' : '') + (seat === id ? ' sel' : '')} onClick={() => setSeat(id)}>{id}</button>;
            }))}
          </div>
          <label>Passenger name, as on ID</label>
          <input value={pname} onChange={(e) => setPname(e.target.value)} />
          {err && <p className="err">{err}</p>}
          <button disabled={!seat || !pname} onClick={pay}>Pay {money(f.price)}{seat ? ` for seat ${seat}` : ''}</button>
        </div>
      )}
      {!f && err && <p className="err">{err}</p>}
    </main>
  );
}
