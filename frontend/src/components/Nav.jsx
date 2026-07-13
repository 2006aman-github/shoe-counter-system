import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

function Item({ to, label }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `flex-1 text-center py-3 text-sm font-semibold rounded-xl transition-colors ${
          isActive ? 'bg-maroon-500 text-white' : 'text-ink/60'
        }`
      }
    >
      {label}
    </NavLink>
  );
}

export default function Nav({ items }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-maroon-100">
      <div className="max-w-3xl mx-auto flex items-center gap-1 p-2">
        {items.map((it) => (
          <Item key={it.to} {...it} />
        ))}
        <button
          className="px-4 py-3 text-sm font-semibold text-maroon-600"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
        >
          Log out
        </button>
      </div>
    </nav>
  );
}
