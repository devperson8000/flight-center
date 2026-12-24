'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export default function Nav() {
  const p = usePathname();
  if (p === '/board' || p === '/staff/scan') return null;
  return (
    <nav>
      <b>Flight Center</b>
      <Link href="/">Home</Link>
      <Link href="/book">Book</Link>
      <Link href="/trips">My trips</Link>
      <Link href="/bank">Bank</Link>
      <Link href="/board">Departures</Link>
      <Link href="/staff">Staff</Link>
    </nav>
  );
}
