import { useEffect, useState } from 'react';
import { adminDashboardRequest } from '../../api/dashboard';
import Loader from '../../components/Loader';

function Stat({ label, value }) {
  return (
    <div className="card">
      <p className="label-lg">{label}</p>
      <p className="text-4xl font-bold mt-2">{value}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    adminDashboardRequest().then((res) => setData(res.data.data));
  }, []);

  if (!data) return <Loader />;

  return (
    <div className="pt-4 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-ink/60 mt-1">
          {data.day ? `Day ${data.day.dayCode} is open` : 'No day is currently open'}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Stat label="Today's Deposits" value={data.todaysDeposits} />
        <Stat label="Today's Claims" value={data.todaysClaims} />
        <Stat label="Remaining Bags" value={data.remainingActive} />
        <Stat label="Counters Online" value={data.countersOnline} />
        <Stat label="Staff Recently Active" value={data.staffRecentlyActive} />
      </div>
    </div>
  );
}
