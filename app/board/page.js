'use client';
import { useCallback } from 'react';
import { api, fmtTime } from '../../lib/api';
import { usePoll } from '../../lib/usePoll';
export default function Board() {
  const fn = useCallback(() => api('board'), []);
  const [d] = usePoll(fn, 3000);
  return (
    <div className="boardpage">
      <h1>Departures</h1>
      <table>
        <thead><tr><th>Time</th><th>Flight</th><th>Destination</th><th>Gate</th><th>Status</th></tr></thead>
        <tbody>
          {(d?.flights || []).map((f) => (
            <tr key={f.id}><td>{fmtTime(f.depart_at)}</td><td>{f.code}</td><td>{f.destination}</td><td>{f.gate}</td><td className={'st ' + f.status}>{f.status}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
