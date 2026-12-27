'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { api, getUser, fmtTime } from '../../lib/api';
import { usePoll } from '../../lib/usePoll';
import { MEALS, ticketNo, boardGroup, FIRST_CLASS_SEATS } from '../../lib/seats';
const LABEL = { pending: 'Waiting for approval', approved: 'Approved', checked_in: 'Checked in online', desk: 'Bags dropped', security: 'Through security', boarded: 'Boarded', rejected: 'Rejected' };
const HINT = {
  pending: 'Staff are reviewing your booking. This page updates by itself.',
  approved: 'Approved. Check in as soon as check-in opens for your flight.',
  checked_in: 'Next: go to the check-in desk with your passport and your bags.',
  desk: 'Next: go through security.',
  security: 'Next: wait at your gate. Boarding is called over the speaker.',
  boarded: 'You are on board. Enjoy your flight!',
};
export default function Trips() {
  const r = useRouter();
  const [u, setU] = useState(null);
  useEffect(() => { const x = getUser(); if (!x) r.push('/'); else setU(x); }, []);
  const fn = useCallback(() => (u ? api('me', u) : Promise.resolve(null)), [u]);
  const [d, load, loadError] = usePoll(fn, 4000);
  async function checkin(id) { try { await api('checkin', { ...u, booking_id: id }); load(); } catch (e) { alert(e.message); } }
  const bks = d?.bookings || [];
  return (
    <main>
      <h1>My trips</h1>
      {loadError && <div className="card"><p className="err" role="alert">{loadError}</p><button type="button" className="ghost" onClick={load}>Try again</button></div>}
      {d && !bks.length && <p className="muted">No trips yet. Book a flight to get started.</p>}
      {bks.map((b) => {
        const dep = new Date(b.flights.depart_at);
        const firstClass = FIRST_CLASS_SEATS.includes(b.seat);
        return (
          <div key={b.id}>
            <div className="card">
              <div className="row">
                <div><b>{b.flights.code}</b> to {b.flights.destination}, seat {b.seat}{' '}
                  {firstClass && <span className="chip first-class-chip">First Class</span>}<br /><span className="muted">{b.passenger_name}, ref {b.ref}</span>
                  {b.status === 'rejected' && <><br /><span className="err">{b.reject_reason}. Your money was refunded.</span></>}
                </div>
                <div>
                  <span className={'chip ' + b.status}>{LABEL[b.status]}</span>{' '}
                  {b.status === 'approved' && <button onClick={() => checkin(b.id)}>Check in</button>}
                </div>
              </div>
              {HINT[b.status] && <div className="hint">{HINT[b.status]}</div>}
            </div>
            {['checked_in', 'desk', 'security', 'boarded'].includes(b.status) && (
              <div className="pass">
                <div className="top"><span>Flight Center</span><span>{firstClass ? 'First Class Boarding Pass' : 'Boarding pass'}</span></div>
                <div className="body">
                  <div className="grid">
                    <div><small>Passenger</small><span className="big sm">{b.passenger_name}</span></div>
                    <div><small>Flight</small><span className="big">{b.flights.code}</span></div>
                    <div><small>From</small><span className="big sm">{b.flights.origin}</span></div>
                    <div><small>To</small><span className="big sm">{b.flights.destination}</span></div>
                    <div><small>Seat</small><span className="big">{b.seat}</span></div>
                    <div><small>Cabin</small><span className="big sm">{firstClass ? 'First Class' : 'Standard'}</span></div>
                    <div><small>Gate</small><span className="big">{b.flights.gate}</span></div>
                    <div><small>Boarding time</small><span className="big">{fmtTime(dep.getTime() - 20 * 60000)}</span></div>
                    <div><small>Departs</small><span className="big">{fmtTime(dep)}</span></div>
                    <div><small>Boarding group</small><span className="big">{boardGroup(b.seat)}</span></div>
                    <div><small>Bags, meal</small><span className="big sm">{b.bags}, {MEALS[b.meal]?.label}</span></div>
                  </div>
                  <QRCodeSVG value={b.ref} size={140} />
                </div>
                <div className="ref">Ticket {ticketNo(b.ref)}, reference {b.ref}. Gate closes 10 minutes before departure.</div>
              </div>
            )}
          </div>
        );
      })}
    </main>
  );
}
