'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getUser, fmtTime, money } from '../../lib/api';
import { SEAT_ROWS, SEAT_COLS, BAG_PRICE, MEALS, FIRST_CLASS_SEATS, FIRST_CLASS_SURCHARGE } from '../../lib/seats';
export default function Book() {
  const r = useRouter();
  const [u, setU] = useState(null);
  const [me, setMe] = useState(null);
  const [flights, setFlights] = useState([]);
  const [f, setF] = useState(null);
  const [taken, setTaken] = useState([]);
  const [seat, setSeat] = useState('');
  const [pname, setPname] = useState('');
  const [passport, setPassport] = useState('');
  const [bags, setBags] = useState(0);
  const [meal, setMeal] = useState('none');
  const [err, setErr] = useState('');
  useEffect(() => {
    const x = getUser(); if (!x) { r.push('/'); return; }
    setU(x); setPname(x.name);
    api('flights').then((d) => setFlights(d.flights));
    api('me', x).then(setMe).catch(() => {});
  }, []);
  async function pick(fl) { setF(fl); setSeat(''); setErr(''); const d = await api('seats', { flight_id: fl.id }); setTaken(d.taken); }
  const seatSurcharge = FIRST_CLASS_SEATS.includes(seat) ? FIRST_CLASS_SURCHARGE : 0;
  const total = f ? f.price + seatSurcharge + bags * BAG_PRICE + MEALS[meal].price : 0;
  async function pay() {
    setErr('');
    try { await api('book', { ...u, flight_id: f.id, seat, passenger_name: pname, passport, bags, meal }); r.push('/trips'); }
    catch (x) { setErr(x.message); pick(f); }
  }
  return (
    <main>
      <h1>Book a flight</h1>
      {me && <p className="muted">Bank balance: <b>{money(me.user.balance)}</b></p>}
      {flights.map((fl) => (
        <div className="card row" key={fl.id}>
          <div><b>{fl.code}</b> &nbsp;{fl.origin} to <b>{fl.destination}</b><br /><span className="muted">Departs {fmtTime(fl.depart_at)}, gate {fl.gate}, {fl.status}</span></div>
          <div><b>From {money(fl.price)}</b> <button onClick={() => pick(fl)} disabled={['Departed', 'Cancelled'].includes(fl.status)}>Select</button></div>
        </div>
      ))}
      {f && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{f.code} to {f.destination}</h2>
          <b>1. Choose your seat</b>
          <p className="muted">First Class is in the front row (seats 1A and 1B), with extra legroom and a more premium position. First Class costs an extra {money(FIRST_CLASS_SURCHARGE)}. Seats 2A–3B are standard seats.</p>
          <div className="seat-legend">
            <span className="chip first-class-chip">★ First Class +{money(FIRST_CLASS_SURCHARGE)}</span>
            <span className="chip">Standard seat</span>
            <span className="chip unavailable-chip">Unavailable</span>
          </div>
          <div className="plane">
            <div className="cockpit">Front of plane</div>
            <div className="seats">
              {Array.from({ length: SEAT_ROWS }, (_, i) => i + 1).flatMap((n) => [
                ...SEAT_COLS.slice(0, 1).map((l) => seatBtn(n + l)),
                <span key={n + 'g'} className="muted" style={{ alignSelf: 'center', fontSize: 12 }}>{n}</span>,
                ...SEAT_COLS.slice(1).map((l) => seatBtn(n + l)),
              ])}
            </div>
          </div>
          {seat && <p className="hint">{FIRST_CLASS_SEATS.includes(seat) ? `You selected First Class seat ${seat}. The ${money(FIRST_CLASS_SURCHARGE)} upgrade is included in your total.` : `You selected standard seat ${seat}.`}</p>}
          <b>2. Passenger</b>
          <label>Name, as on your passport or ID</label>
          <input value={pname} onChange={(e) => setPname(e.target.value)} />
          <label>Passport or ID number (staff check this against your real document)</label>
          <input value={passport} onChange={(e) => setPassport(e.target.value.toUpperCase())} />
          <b>3. Extras</b>
          <label>Checked bags ({money(BAG_PRICE)} each, max 2)</label>
          <select value={bags} onChange={(e) => setBags(Number(e.target.value))}><option value={0}>No checked bags</option><option value={1}>1 bag</option><option value={2}>2 bags</option></select>
          <label>In-flight meal</label>
          <select value={meal} onChange={(e) => setMeal(e.target.value)}>{Object.entries(MEALS).map(([k, m]) => <option key={k} value={k}>{m.label}{m.price ? ` (${money(m.price)})` : ''}</option>)}</select>
          <div className="price-summary">
            <div><span>Flight fare</span><b>{f ? money(f.price) : money(0)}</b></div>
            <div><span>{FIRST_CLASS_SEATS.includes(seat) ? 'First Class seat upgrade' : 'Standard seat'}</span><b>{money(seatSurcharge)}</b></div>
            <div><span>Checked bags</span><b>{money(bags * BAG_PRICE)}</b></div>
            <div><span>Meal</span><b>{money(MEALS[meal].price)}</b></div>
            <div className="price-total"><span>Total</span><b>{money(total)}</b></div>
          </div>
          {err && <p className="err">{err}</p>}
          <button disabled={!seat || !pname || !passport} onClick={pay}>Pay {money(total)}{seat ? ` for seat ${seat}` : ''}</button>
        </div>
      )}
      {!f && err && <p className="err">{err}</p>}
    </main>
  );
  function seatBtn(id) {
    const t = taken.includes(id);
    const firstClass = FIRST_CLASS_SEATS.includes(id);
    return <button key={id} disabled={t} className={'seat' + (t ? ' taken' : '') + (seat === id ? ' sel' : '') + (firstClass ? ' first-class' : '')} onClick={() => setSeat(id)}>{id}{firstClass && <small>First Class</small>}</button>;
  }
}
