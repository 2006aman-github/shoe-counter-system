import { useEffect, useState } from 'react';
import { listCountersRequest, createCounterRequest, updateCounterRequest } from '../../api/admin';
import { extractErrorMessage } from '../../api/axiosClient';
import Loader from '../../components/Loader';

export default function Counters() {
  const [counters, setCounters] = useState(null);
  const [form, setForm] = useState({ counterId: '', name: '', location: '' });
  const [error, setError] = useState('');

  const load = () => listCountersRequest().then((res) => setCounters(res.data.data.counters));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await createCounterRequest(form);
      setForm({ counterId: '', name: '', location: '' });
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const toggleActive = async (c) => {
    await updateCounterRequest(c._id, { isActive: !c.isActive });
    await load();
  };

  if (!counters) return <Loader />;

  return (
    <div className="pt-4 space-y-6">
      <h1 className="text-3xl font-bold">Counters</h1>

      <form onSubmit={submit} className="card grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Counter ID (e.g. C2)"
          value={form.counterId}
          onChange={(e) => setForm((f) => ({ ...f, counterId: e.target.value }))}
        />
        <input
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
        <input
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Location (optional)"
          value={form.location}
          onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
        />
        <button type="submit" className="rounded-xl bg-maroon-500 text-white font-semibold px-4 py-2">
          Add Counter
        </button>
      </form>

      {error && (
        <div className="bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl px-4 py-3 text-lg">
          {error}
        </div>
      )}

      <div className="space-y-2">
        {counters.map((c) => (
          <div key={c._id} className="card flex items-center justify-between">
            <div>
              <p className="text-xl font-bold">{c.counterId} — {c.name}</p>
              <p className="text-ink/60">{c.location || 'No location set'}</p>
            </div>
            <button
              className={`px-4 py-2 rounded-xl font-semibold ${c.isActive ? 'bg-leaf-500 text-white' : 'bg-ink/10 text-ink/60'}`}
              onClick={() => toggleActive(c)}
            >
              {c.isActive ? 'Active' : 'Inactive'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
