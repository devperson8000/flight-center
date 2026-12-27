import { NextResponse } from 'next/server';
import { db } from '../../../lib/db';
import { SEATS, BAG_PRICE, MEALS, FIRST_CLASS_SEATS, FIRST_CLASS_SURCHARGE } from '../../../lib/seats';
export const dynamic = 'force-dynamic';

const ok = (d = {}) => NextResponse.json(d);
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const refGen = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

async function auth(b) {
  if (!b.uid || !b.pin) return null;
  const { data } = await db().from('users').select('*').eq('id', b.uid).eq('pin', b.pin).maybeSingle();
  return data;
}

export async function POST(req, { params }) {
  const b = await req.json().catch(() => ({}));
  const s = db();
  const a = params.action;
  try {
    if (a.startsWith('staff') || a === 'scan') {
      if (!process.env.STAFF_PASSWORD || b.staff !== process.env.STAFF_PASSWORD) return fail('Wrong staff password', 401);
    }

    if (a === 'register') {
      const name = (b.name || '').trim();
      if (name.length < 2) return fail('Enter your full name');
      if (!/^\\d{4}$/.test(b.pin || '')) return fail('PIN must be 4 digits');
      const { data, error } = await s.from('users').insert({ name, pin: b.pin }).select().single();
      if (error) return fail('That name is already taken. Log in instead.');
      await s.rpc('charge', { p_user: data.id, p_amount: 500, p_desc: 'Welcome deposit' });
      return ok({ user: { uid: data.id, pin: data.pin, name: data.name } });
    }
    if (a === 'login') {
      const { data } = await s.from('users').select('*').eq('name', (b.name || '').trim()).eq('pin', b.pin || '').maybeSingle();
      if (!data) return fail('Name or PIN is wrong');
      return ok({ user: { uid: data.id, pin: data.pin, name: data.name } });
    }
    if (a === 'flights') {
      const { data } = await s.from('flights').select('*').order('depart_at');
      return ok({ flights: data });
    }
    if (a === 'seats') {
      const { data } = await s.from('bookings').select('seat').eq('flight_id', b.flight_id).neq('status', 'rejected');
      return ok({ taken: (data || []).map((x) => x.seat) });
    }
    if (a === 'me') {
      const u = await auth(b);
      if (!u) return fail('Please log in again', 401);
      const tx = await s.from('transactions').select('*').eq('user_id', u.id).order('created_at', { ascending: false }).limit(50);
      const bk = await s.from('bookings').select('*, flights(*)').eq('user_id', u.id).order('created_at', { ascending: false });
      return ok({ user: { name: u.name, balance: u.balance, id: u.id }, transactions: tx.data, bookings: bk.data });
    }
    if (a === 'book') {
      const u = await auth(b);
      if (!u) return fail('Please log in again', 401);
      const { data: f } = await s.from('flights').select('*').eq('id', b.flight_id).maybeSingle();
      if (!f) return fail('Flight not found');
      if (['Departed', 'Cancelled'].includes(f.status)) return fail('This flight is closed for booking');
      const name = (b.passenger_name || '').trim();
      const passport = (b.passport || '').trim().toUpperCase();
      if (!name || !SEATS.includes(b.seat)) return fail('Enter the passenger name and pick a seat');
      if (passport.length < 5) return fail('Enter your passport or ID number (at least 5 characters)');
      const bags = Math.min(2, Math.max(0, parseInt(b.bags) || 0));
      const meal = MEALS[b.meal] ? b.meal : 'none';
      const seatSurcharge = FIRST_CLASS_SEATS.includes(b.seat) ? FIRST_CLASS_SURCHARGE : 0;
      const total = f.price + seatSurcharge + bags * BAG_PRICE + MEALS[meal].price;
      const paid = await s.rpc('charge', { p_user: u.id, p_amount: -total, p_desc: `Flight ${f.code} to ${f.destination}, seat ${b.seat}${seatSurcharge ? ' (First Class)' : ''}` });
      if (!paid.data) return fail('Not enough money in your bank account');
      const { data, error } = await s.from('bookings').insert({ ref: refGen(), user_id: u.id, flight_id: f.id, passenger_name: name, seat: b.seat, status: 'pending', price: total, passport, bags, meal }).select().single();
      if (error) {
        await s.rpc('charge', { p_user: u.id, p_amount: total, p_desc: `Refund: seat ${b.seat} was taken` });
        return fail('Someone just took that seat. Pick another.');
      }
      return ok({ booking: data });
    }
    if (a === 'checkin') {
      const u = await auth(b);
      if (!u) return fail('Please log in again', 401);
      const { data } = await s.from('bookings').select('*, flights(status)').eq('id', b.booking_id).eq('user_id', u.id).maybeSingle();
      if (!data || data.status !== 'approved') return fail('This booking is not approved yet');
      if (!['Check-in Open', 'Boarding', 'Final Call', 'Delayed'].includes(data.flights.status)) return fail('Check-in has not opened for this flight yet. Try again soon.');
      await s.from('bookings').update({ status: 'checked_in' }).eq('id', data.id);
      return ok();
    }
    if (a === 'board') {
      const { data } = await s.from('flights').select('*').order('depart_at');
      return ok({ flights: data });
    }

    // ---- staff ----
    if (a === 'staff_check') return ok();
    if (a === 'staff_bookings') {
      const { data } = await s.from('bookings').select('*, flights(code,destination), users(name)').order('created_at', { ascending: false }).limit(200);
      return ok({ bookings: data });
    }
    if (a === 'staff_decide') {
      const { data: bk } = await s.from('bookings').select('*').eq('id', b.id).maybeSingle();
      if (!bk) return fail('Booking not found');
      if (b.approve) {
        await s.from('bookings').update({ status: 'approved' }).eq('id', bk.id);
      } else {
        await s.from('bookings').update({ status: 'rejected', reject_reason: b.reason || 'Not approved' }).eq('id', bk.id);
        if (bk.status !== 'rejected') await s.rpc('charge', { p_user: bk.user_id, p_amount: bk.price, p_desc: `Refund for booking ${bk.ref}` });
      }
      return ok();
    }
    if (a === 'staff_flight') {
      const { data: f } = await s.from('flights').select('*').eq('id', b.id).maybeSingle();
      if (!f) return fail('Flight not found');
      const upd = { gate: b.gate ?? f.gate, status: b.status ?? f.status };
      if (b.shift) upd.depart_at = new Date(new Date(f.depart_at).getTime() + b.shift * 60000).toISOString();
      await s.from('flights').update(upd).eq('id', f.id);
      return ok();
    }
    if (a === 'staff_newflight') {
      const { error } = await s.from('flights').insert({
        code: b.code, origin: b.origin || 'Flight Center', destination: b.destination, gate: b.gate || 'TBA',
        price: Number(b.price) || 100, depart_at: new Date(Date.now() + (Number(b.minutes) || 60) * 60000).toISOString(),
      });
      if (error) return fail(error.message);
      return ok();
    }
    if (a === 'staff_users') {
      const { data } = await s.from('users').select('id,name,balance').order('name');
      return ok({ users: data });
    }
    if (a === 'staff_money') {
      const amt = Math.round(Number(b.amount));
      if (!amt) return fail('Enter an amount');
      const r = await s.rpc('charge', { p_user: b.user_id, p_amount: amt, p_desc: b.note || (amt > 0 ? 'Staff deposit' : 'Staff charge') });
      if (!r.data) return fail('Not enough money for that charge');
      return ok();
    }
    if (a === 'scan') {
      const ref = (b.ref || '').trim().toUpperCase();
      const { data: bk } = await s.from('bookings').select('*, flights(*)').eq('ref', ref).maybeSingle();
      if (!bk) return ok({ valid: false, title: 'Invalid code', detail: 'No booking matches this code.' });
      const who = { name: bk.passenger_name, detail: '' };
      const bad = (title, detail) => ok({ valid: false, title, name: bk.passenger_name, detail });
      const good = (title, detail) => ok({ valid: true, title, name: bk.passenger_name, detail });
      const info = `${bk.flights.code} to ${bk.flights.destination}, seat ${bk.seat}${FIRST_CLASS_SEATS.includes(bk.seat) ? ' (First Class)' : ''}`;
      if (bk.status === 'pending') return bad('Not approved', 'Booking is still waiting for approval.');
      if (bk.status === 'rejected') return bad('Booking rejected', bk.reject_reason || '');
      if (bk.status === 'approved') return bad('Not checked in', 'Passenger has not checked in online.');
      const up = (st) => s.from('bookings').update({ status: st }).eq('id', bk.id);
      if (b.mode === 'desk') {
        if (bk.status === 'checked_in') { await up('desk'); return good('Desk check passed', `Passport ${bk.passport}. Bags: ${bk.bags}. Seat ${bk.seat}${FIRST_CLASS_SEATS.includes(bk.seat) ? ' (First Class)' : ''}. Check the passport matches.`); }
        return bad('Already at desk', 'This passenger has already been through the check-in desk.');
      }
      if (b.mode === 'security') {
        if (bk.status === 'desk') { await up('security'); return good('Security cleared', info); }
        if (bk.status === 'checked_in') return bad('Go to the check-in desk', 'Passenger must show ID and drop bags first.');
        return bad('Already screened', bk.status === 'boarded' ? 'Passenger already boarded.' : 'Passenger already passed security.');
      }
      if (b.mode === 'gate') {
        if (bk.status === 'boarded') return bad('Already boarded', info);
        if (bk.status !== 'security') return bad('Skipped a step', 'Send passenger to the check-in desk and security first.');
        if (!['Boarding', 'Final Call'].includes(bk.flights.status)) return bad('Gate not open', `Flight ${bk.flights.code} is ${bk.flights.status}.`);
        await up('boarded');
        return good('Welcome aboard', info);
      }
      return fail('Unknown scan mode');
    }
    return fail('Unknown action', 404);
  } catch (e) {
    return fail('Server error. Check your Supabase settings.', 500);
  }
}
