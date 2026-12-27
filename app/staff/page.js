'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, fmtTime, money } from '../../lib/api';
import { usePoll } from '../../lib/usePoll';
import { FIRST_CLASS_SEATS } from '../../lib/seats';
const STAT = ['Scheduled', 'Check-in Open', 'Boarding', 'Final Call', 'Delayed', 'Departed', 'Cancelled'];

export default function Staff() {
  const [pw, setPw] = useState(null);
  const [inp, setInp] = useState('');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('approvals');
  useEffect(() => { const p = sessionStorage.getItem('fc_staff'); if (p) setPw(p); }, []);
  async function login(e) {
    e.preventDefault();
    try { await api('staff_check', { staff: inp }); sessionStorage.setItem('fc_staff', inp); setPw(inp); }
    catch (x) { setErr(x.message); }
  }
  if (!pw) return (
    <main style={{ maxWidth: 380 }}>
      <h1>Staff login</h1>
      <form className="card" onSubmit={login}>
        <label>Staff password</label>
        <input type="password" value={inp} onChange={(e) => setInp(e.target.value)} />
        {err && <p className="err">{err}</p>}
        <button>Log in</button>
      </form>
    </main>
  );
  return (
    <main>
      <h1>Staff</h1>
      <div className="tabs">
        <button className={tab === 'approvals' ? '' : 'ghost'} onClick={() => setTab('approvals')}>Approvals</button>
        <button className={tab === 'flights' ? '' : 'ghost'} onClick={() => setTab('flights')}>Flights</button>
        <button className={tab === 'money' ? '' : 'ghost'} onClick={() => setTab('money')}>Money</button>
        <Link className="btn green" href="/staff/scan">Open scanner</Link>
      </div>
      {tab === 'approvals' && <Approvals pw={pw} />}
      {tab === 'flights' && <Flights pw={pw} />}
      {tab === 'money' && <Money pw={pw} />}
    </main>
  );
}

function Approvals({ pw }) {
  const fn = useCallback(() => api('staff_bookings', { staff: pw }), [pw]);
  const [d, load] = usePoll(fn, 4000);
  async function decide(id, approve) {
    let reason;
    if (!approve) { reason = window.prompt('Reason for rejecting (the passenger is refunded):', 'Details do not match ID'); if (reason === null) return; }
    await api('staff_decide', { staff: pw, id, approve, reason }); load();
  }
  const list = d?.bookings || [];
  return (
    <>
      <h2>Waiting for approval</h2>
      {list.filter((b) => b.status === 'pending').map((b) => (
        <div className="card row" key={b.id}>
          <div><b>{b.passenger_name}</b>, {b.flights.code} to {b.flights.destination}, seat {b.seat}{' '}
            {FIRST_CLASS_SEATS.includes(b.seat) && <span className="chip first-class-chip">First Class</span>}<br />
            <span className="muted">Account {b.users.name}, ref {b.ref}, paid {money(b.price)}<br />Passport/ID: <b>{b.passport}</b>, bags {b.bags}, meal {b.meal}</span>
          </div>
          <div><button className="green" onClick={() => decide(b.id, true)}>Approve</button> <button className="red" onClick={() => decide(b.id, false)}>Reject</button></div>
        </div>
      ))}
      {d && !list.some((b) => b.status === 'pending') && <p className="muted">Nothing waiting.</p>}
      <h2>All passengers</h2>
      {list.filter((b) => b.status !== 'pending').map((b) => (
        <div className="card row" key={b.id}>
          <div>{b.passenger_name}, {b.flights.code}, seat {b.seat}{' '}
            {FIRST_CLASS_SEATS.includes(b.seat) && <span className="chip first-class-chip">First Class</span>}
            <span className="muted"> ({b.ref}, bags {b.bags}, meal {b.meal})</span>
          </div>
          <span className={'chip ' + b.status}>{b.status.replace('_', ' ')}</span>
        </div>
      ))}
    </>
  );
}

function Flights({ pw }) {
  const [list, setList] = useState([]);
  const [nf, setNf] = useState({ code: '', destination: '', gate: '', price: '100', minutes: '60' });
  const load = useCallback(() => api('flights').then((d) => setList(d.flights)), []);
  useEffect(() => { load(); }, [load]);
  async function add(e) { e.preventDefault(); try { await api('staff_newflight', { staff: pw, ...nf }); setNf({ code: '', destination: '', gate: '', price: '100', minutes: '60' }); load(); } catch (x) { alert(x.message); } }
  return (
    <>
      {list.map((f) => <FlightRow key={f.id + f.status + f.gate + f.depart_at} f={f} pw={pw} reload={load} />)}
      <h2>Add a flight</h2>
      <form className="card" onSubmit={add}>
        <label>Flight code</label><input value={nf.code} onChange={(e) => setNf({ ...nf, code: e.target.value })} />
        <label>Destination</label><input value={nf.destination} onChange={(e) => setNf({ ...nf, destination: e.target.value })} />
        <label>Gate</label><input value={nf.gate} onChange={(e) => setNf({ ...nf, gate: e.target.value })} />
        <label>Price</label><input value={nf.price} onChange={(e) => setNf({ ...nf, price: e.target.value })} inputMode="numeric" />
        <label>Departs in (minutes)</label><input value={nf.minutes} onChange={(e) => setNf({ ...nf, minutes: e.target.value })} inputMode="numeric" />
        <button>Add flight</button>
      </form>
    </>
  );
}

function FlightRow({ f, pw, reload }) {
  const [gate, setGate] = useState(f.gate);
  const [status, setStatus] = useState(f.status);
  async function save(shift) { await api('staff_flight', { staff: pw, id: f.id, gate, status, shift }); reload(); }
  return (
    <div className="card">
      <b>{f.code}</b> to {f.destination}, departs {fmtTime(f.depart_at)}
      <div className="row" style={{ marginTop: 8 }}>
        <div style={{ flex: 1, minWidth: 100 }}><label>Gate</label><input value={gate} onChange={(e) => setGate(e.target.value)} /></div>
        <div style={{ flex: 2, minWidth: 140 }}><label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>{STAT.map((s) => <option key={s}>{s}</option>)}</select></div>
      </div>
      <button onClick={() => save(0)}>Save</button> <button className="ghost" onClick={() => save(15)}>Delay 15 min</button>
    </div>
  );
}

function Money({ pw }) {
  const fn = useCallback(() => api('staff_users', { staff: pw }), [pw]);
  const [d, load] = usePoll(fn, 5000);
  const [amt, setAmt] = useState({});
  async function go(id, sign) {
    const v = Number(amt[id]); if (!v) return;
    try { await api('staff_money', { staff: pw, user_id: id, amount: sign * v }); setAmt({ ...amt, [id]: '' }); load(); } catch (x) { alert(x.message); }
  }
  return (
    <>
      <h2>Bank accounts</h2>
      {(d?.users || []).map((u) => (
        <div className="card row" key={u.id}>
          <div><b>{u.name}</b><br /><span className="muted">{money(u.balance)}</span></div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input style={{ width: 90, margin: 0 }} placeholder="Amount" inputMode="numeric" value={amt[u.id] || ''} onChange={(e) => setAmt({ ...amt, [u.id]: e.target.value })} />
            <button className="green" onClick={() => go(u.id, 1)}>Add</button>
            <button className="red" onClick={() => go(u.id, -1)}>Charge</button>
          </div>
        </div>
      ))}
    </>
  );
}
