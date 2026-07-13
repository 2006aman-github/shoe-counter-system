import { useState } from 'react';
import { searchClaimsRequest } from '../../api/admin';
import Loader from '../../components/Loader';

export default function Search() {
  const [filters, setFilters] = useState({ bagNumber: '', status: '', dayCode: '' });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSearch = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const { data } = await searchClaimsRequest(params);
      setResults(data.data.results);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-4 space-y-4">
      <h1 className="text-3xl font-bold">Search</h1>

      <form onSubmit={runSearch} className="card grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Bag number"
          value={filters.bagNumber}
          onChange={(e) => setFilters((f) => ({ ...f, bagNumber: e.target.value }))}
        />
        <select
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">Any status</option>
          <option value="ACTIVE">Active</option>
          <option value="CLAIMED">Claimed</option>
          <option value="ARCHIVED">Archived</option>
          <option value="DELETED">Deleted</option>
        </select>
        <input
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Day code (e.g. 2026-07-12-01)"
          value={filters.dayCode}
          onChange={(e) => setFilters((f) => ({ ...f, dayCode: e.target.value }))}
        />
        <button type="submit" className="rounded-xl bg-maroon-500 text-white font-semibold px-4 py-2">
          Search
        </button>
      </form>

      {loading && <Loader />}

      {results && (
        <div className="overflow-x-auto card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-maroon-100 text-ink/60">
                <th className="py-2 pr-4">Bag</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Day</th>
                <th className="py-2 pr-4">Deposited</th>
                <th className="py-2 pr-4">Claimed</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r._id} className="border-b border-maroon-50">
                  <td className="py-2 pr-4 font-semibold">{r.bagNumber}</td>
                  <td className="py-2 pr-4">{r.status}</td>
                  <td className="py-2 pr-4">{r.dayCode}</td>
                  <td className="py-2 pr-4">
                    {r.depositedBy?.displayName} · {new Date(r.depositedAt).toLocaleString()}
                  </td>
                  <td className="py-2 pr-4">
                    {r.claimedBy ? `${r.claimedBy.displayName} · ${new Date(r.claimedAt).toLocaleString()}` : '-'}
                  </td>
                </tr>
              ))}
              {results.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-ink/60">No results.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
