import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { staffDashboardRequest } from '../../api/dashboard';
import Loader from '../../components/Loader';
import { useAuth } from '../../hooks/useAuth';

export default function StaffDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    staffDashboardRequest()
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;

  const dayOpen = !!data?.day;

  return (
    <div className="space-y-6 pt-4">
      <div>
        <h1 className="text-3xl font-bold">Welcome, {user.displayName}</h1>
        <p className="text-ink/60 mt-1">
          {dayOpen ? `Day ${data.day.dayCode} is open` : 'No day is open yet'}
        </p>
      </div>

      {!dayOpen && (
        <div className="card bg-marigold-400/20 border-2 border-marigold-500">
          <p className="text-lg font-semibold">
            Ask an admin to open the day before recording deposits or claims.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        <Link to="/deposit" className="btn-primary">Deposit Footwear</Link>
        <Link to="/scan" className="btn-secondary">Scan QR / Enter Slip</Link>
        <Link to="/active" className="btn-secondary">
          View Active Bags ({data?.activeBagCount ?? 0})
        </Link>
      </div>
    </div>
  );
}
