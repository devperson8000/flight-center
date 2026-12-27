'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export default function Nav() {
  const p = usePathname();
  if (p === '/board' || p === '/staff/scan') return null;
  const links = [['/','Home'],['/book','Book a flight'],['/trips','My trips'],['/bank','Bank'],['/board','Departures'],['/staff','Staff']];
  return (
    <nav>
      <b>✦ FLIGHT CENTER</b>
      {links.map(([href,label]) => <Link key={href} href={href} aria-current={p === href ? 'page' : undefined}>{label}</Link>)}
    </nav>
  );
}
