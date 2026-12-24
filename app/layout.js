import './globals.css';
import Nav from '../components/Nav';
export const metadata = { title: 'Flight Center', description: 'Book, check in and board your Flight Center flight.' };
export const viewport = { width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }) {
  return (<html lang="en"><body><Nav />{children}</body></html>);
}
