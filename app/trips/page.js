'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { api, getUser, fmtTime } from '../../lib/api';
import { usePoll } from '../../lib/usePoll';
const LABEL = { pending: 'Waiting for approval', approved: 'Approved', checked_in: 'Checked in', security: 'Through security', boarded: 'Boarded', rejected: 'Rejected' };
export default function Trips() {
  const r = useRouter();
  const [u, setU] = useState(null);
  useEffect(() => { const x = getUser(); if (!x) r.push('/'); else setU(x); }, []);
  const fn = useCallback(() => (u ? api('me', u) : Promise.resolve(null)), [u]);
  const [d, load] = usePoll(fn, 4000);
  async function checkin(id) { try { await api('checkin', { ...u, booking_id: id }); load(); } catch (e) { alert(e.message); } }
  const bks = d?.bookings || [];
  return (
    <main>
      <h1>My trips</h1>
      {d && !bks.length && <p className="muted">No trips yet. Book a flight to get started.</p>}
      {bks.map((b) => (
        <div key={b.id}>
          <div className="card row">
            <div><b>{b.flights.code}</b> to {b.flights.destination}, seat {b.seat}<br /><span className="muted">{b.passenger_name}, ref {b.ref}</span>
              {b.status === 'rejected' && <><br /><span className="err">{b.reject_reason}. Your money was refunded.</span></>}</div>
            <div>
              <span className={'chip ' + b.status}>{LABEL[b.status]}</span>{' '}
              {b.status === 'approved' && <button onClick={() => checkin(b.id)}>Check in</button>}
            </div>
          </div>
          {['checked_in', 'security', 'boarded'].includes(b.status) && (
            <div className="pass">
              <div className="top"><span>Flight Center</span><span>Boarding pass</span></div>
              <div className="body">
                <div className="grid">
                  <div><small>Passenger</small><span className="big">{b.passenger_name}</span></div>
                  <div><small>Flight</small><span className="big">{b.flights.code}</span></div>
                  <div><small>To</small><span className="big">{b.flights.destination}</span></div>
                  <div><small>Seat</small><span className="big">{b.seat}</span></div>
                  <div><small>Gate</small><span className="big">{b.flights.gate}</span></div>
                  <div><small>Departs</small><span className="big">{fmtTime(b.flights.depart_at)}</span></div>
                </div>
                <QRCodeSVG value={b.ref} size={140} />
              </div>
              <div className="ref">Booking reference {b.ref}. Show this QR code at security and at your gate.</div>
            </div>
          )}
        </div>
      ))}
    </main>
  );
}
