import { Outlet } from 'react-router-dom';
import Nav from '../Nav';

const items = [
  { to: '/admin', label: 'Dashboard' },
  { to: '/admin/day', label: 'Day' },
  { to: '/admin/search', label: 'Search' },
  { to: '/admin/logs', label: 'Logs' },
  { to: '/admin/counters', label: 'Counters' },
  { to: '/admin/staff', label: 'Staff' },
  { to: '/admin/settings', label: 'Settings' },
];

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-sand">
      <Nav items={items} />
      <main className="max-w-5xl mx-auto p-4 pb-16">
        <Outlet />
      </main>
    </div>
  );
}
