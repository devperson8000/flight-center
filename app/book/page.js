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
  const [loadingFlights, setLoadingFlights] = useState(true);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    const x = getUser(); if (!x) { r.push('/'); return; }
    setU(x); setPname(x.name);
    api('flights').then((d) => setFlights(d.flights || [])).catch((e) => setErr(`Could not load flights: ${e.message}`)).finally(() => setLoadingFlights(false));
    api('me', x).then(setMe).catch((e) => setErr(`Could not load your account: ${e.message}`));
  }, []);
  async function pick(fl) {
    setF(fl); setSeat(''); setErr(''); setTaken([]); setLoadingSeats(true);
    try {
      const d = await api('seats', { flight_id: fl.id });
      setTaken(d.taken || []);
    } catch (e) {
      setErr(`Flight selected, but seat availability could not be loaded: ${e.message}. Please try selecting it again.`);
    } finally {
      setLoadingSeats(false);
      requestAnimationFrame(() => document.getElementById('booking-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }
  const seatSurcharge = FIRST_CLASS_SEATS.includes(seat) ? FIRST_CLASS_SURCHARGE : 0;
  const total = f ? f.price + seatSurcharge + bags * BAG_PRICE + MEALS[meal].price : 0;
  async function pay() {
    if (!f || !seat || !pname.trim() || !passport.trim() || paying) return;
    setErr(''); setPaying(true);
    try {
      await api('book', { ...u, flight_id: f.id, seat, passenger_name: pname, passport, bags, meal });
      r.push('/trips');
    } catch (x) {
      setErr(x.message);
      try { const d = await api('seats', { flight_id: f.id }); setTaken(d.taken || []); }
      catch (refreshError) { setErr(`${x.message} (Could not refresh seat availability: ${refreshError.message})`); }
    } finally { setPaying(false); }
  }
  return (
    <main>
      <h1>Book a flight</h1>
      {me && <p className="muted">Bank balance: <b>{money(me.user.balance)}</b></p>}
      {loadingFlights && <div className="card muted">Loading available flights…</div>}
      {!loadingFlights && !flights.length && <div className="card">No flights are available right now. Please try again shortly.</div>}
      {flights.map((fl) => (
        <div className="card row" key={fl.id}>
          <div><b>{fl.code}</b> &nbsp;{fl.origin} to <b>{fl.destination}</b><br /><span className="muted">Departs {fmtTime(fl.depart_at)}, gate {fl.gate}, {fl.status}</span></div>
          <div><b>From {money(fl.price)}</b> <button type="button" onClick={() => pick(fl)} disabled={['Departed', 'Cancelled'].includes(fl.status) || loadingSeats}>{f?.id === fl.id ? 'Selected' : 'Select'}</button></div>
        </div>
      ))}
      {f && (
        <div className="card" id="booking-details" style={{ scrollMarginTop: 24 }}>
          <h2 style={{ marginTop: 0 }}>{f.code} to {f.destination}</h2>
          <b>1. Choose your seat</b>
          {loadingSeats && <p className="muted">Checking which seats are available…</p>}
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
          {err && <p className="err" role="alert">{err}</p>}
          <button type="button" disabled={!seat || !pname.trim() || !passport.trim() || loadingSeats || paying} onClick={pay}>{paying ? 'Processing booking…' : `Pay ${money(total)}${seat ? ` for seat ${seat}` : ''}`}</button>
        </div>
      )}
      {!f && err && <p className="err">{err}</p>}
    </main>
  );
  function seatBtn(id) {
    const t = taken.includes(id);
    const firstClass = FIRST_CLASS_SEATS.includes(id);
    return <button key={id} disabled={t} className={'seat' + (t ? ' taken' : '') + (seat === id ? ' sel' : '') + (firstClass ? ' first-class' : '')} type="button" onClick={() => setSeat(id)}>{id}{firstClass && <small>First Class</small>}</button>;
  }
}
