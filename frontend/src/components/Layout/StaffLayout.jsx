import { Outlet } from 'react-router-dom';
import Nav from '../Nav';

const items = [
  { to: '/', label: 'Home' },
  { to: '/deposit', label: 'Deposit' },
  { to: '/scan', label: 'Scan / Claim' },
  { to: '/active', label: 'Active Bags' },
];

export default function StaffLayout() {
  return (
    <div className="min-h-screen bg-sand">
      <Nav items={items} />
      <main className="max-w-3xl mx-auto p-4 pb-16">
        <Outlet />
      </main>
    </div>
  );
}
