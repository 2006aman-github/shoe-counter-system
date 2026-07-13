import { useEffect, useState } from 'react';
import { staffDashboardRequest } from '../../api/dashboard';
import Loader from '../../components/Loader';

export default function ActiveBags() {
  const [bags, setBags] = useState(null);

  useEffect(() => {
    staffDashboardRequest().then((res) => setBags(res.data.data.recentActiveBags));
  }, []);

  if (bags === null) return <Loader />;

  return (
    <div className="pt-4 space-y-4">
      <h1 className="text-3xl font-bold">Active Bags ({bags.length})</h1>
      {bags.length === 0 && (
        <div className="card text-center text-ink/60">No bags are currently checked out.</div>
      )}
      <div className="space-y-3">
        {bags.map((b) => (
          <div key={b._id} className="card flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold">Bag {b.bag?.bagNumber}</p>
              <p className="text-ink/60">
                {b.depositedBy?.displayName} · {b.depositedAtCounter?.name}
              </p>
            </div>
            <p className="text-ink/50 text-sm">
              {new Date(b.depositedAt).toLocaleTimeString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
