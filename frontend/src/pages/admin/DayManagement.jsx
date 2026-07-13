import { useEffect, useState, useCallback } from 'react';
import {
  currentDayRequest,
} from '../../api/dashboard';
import {
  openDayRequest,
  closeDayRequest,
  remainingBagsRequest,
  resolveRemainingRequest,
} from '../../api/admin';
import { extractErrorMessage } from '../../api/axiosClient';
import ConfirmModal from '../../components/ConfirmModal';
import Loader from '../../components/Loader';

export default function DayManagement() {
  const [day, setDay] = useState(undefined); // undefined = loading, null = no open day
  const [remaining, setRemaining] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [confirmOpen, setConfirmOpen] = useState(null); // 'OPEN' | 'CLOSE' | 'RESOLVE'
  const [resolveAction, setResolveAction] = useState('ARCHIVE');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await currentDayRequest();
    setDay(data.data.day);
    if (data.data.day) {
      const remRes = await remainingBagsRequest(data.data.day._id);
      setRemaining(remRes.data.data.remaining);
    } else {
      setRemaining([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openDay = async () => {
    setBusy(true);
    setError('');
    try {
      await openDayRequest();
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
      setConfirmOpen(null);
    }
  };

  const closeDay = async () => {
    setBusy(true);
    setError('');
    try {
      await closeDayRequest();
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
      setConfirmOpen(null);
    }
  };

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resolveSelected = async () => {
    setBusy(true);
    setError('');
    try {
      await resolveRemainingRequest(Array.from(selected), resolveAction, 'End-of-day resolution');
      setSelected(new Set());
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
      setConfirmOpen(null);
    }
  };

  if (day === undefined) return <Loader />;

  return (
    <div className="pt-4 space-y-6">
      <h1 className="text-3xl font-bold">Day Management</h1>

      {error && (
        <div className="bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl px-4 py-3 text-lg">
          {error}
        </div>
      )}

      {!day && (
        <div className="card space-y-4">
          <p className="text-lg">No day is currently open.</p>
          <button className="btn-primary max-w-xs" onClick={() => setConfirmOpen('OPEN')}>
            Open Day
          </button>
        </div>
      )}

      {day && (
        <>
          <div className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="label-lg">Current Day</p>
              <p className="text-2xl font-bold">{day.dayCode}</p>
              <p className="text-ink/60">Opened {new Date(day.openedAt).toLocaleString()}</p>
            </div>
            <button className="btn-danger max-w-xs" onClick={() => setConfirmOpen('CLOSE')}>
              Close Day
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold">Remaining Active Bags ({remaining.length})</h2>
              {selected.size > 0 && (
                <div className="flex gap-2">
                  <select
                    className="rounded-xl border-2 border-maroon-100 px-3 py-2"
                    value={resolveAction}
                    onChange={(e) => setResolveAction(e.target.value)}
                  >
                    <option value="ARCHIVE">Archive</option>
                    <option value="DELETE">Delete</option>
                  </select>
                  <button
                    className="px-4 py-2 rounded-xl bg-maroon-500 text-white font-semibold"
                    onClick={() => setConfirmOpen('RESOLVE')}
                  >
                    Resolve {selected.size} selected
                  </button>
                </div>
              )}
            </div>

            {remaining.length === 0 && (
              <div className="card text-center text-ink/60">No bags remain checked out.</div>
            )}

            <div className="space-y-2">
              {remaining.map((r) => (
                <label key={r._id} className="card flex items-center gap-4 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-6 h-6"
                    checked={selected.has(r._id)}
                    onChange={() => toggleSelect(r._id)}
                  />
                  <div className="flex-1">
                    <p className="text-xl font-bold">Bag {r.bag?.bagNumber}</p>
                    <p className="text-ink/60 text-sm">
                      Deposited by {r.depositedBy?.displayName} at {r.depositedAtCounter?.name} ·{' '}
                      {new Date(r.depositedAt).toLocaleString()}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        open={confirmOpen === 'OPEN'}
        title="Open Day"
        message="This generates a new Day ID. All previous QR codes will stop working. Continue?"
        confirmLabel={busy ? 'Opening...' : 'Open Day'}
        onConfirm={openDay}
        onCancel={() => setConfirmOpen(null)}
      />
      <ConfirmModal
        open={confirmOpen === 'CLOSE'}
        title="Close Day"
        message={`This will lock today's transactions. ${remaining.length} bag(s) are still checked out. Have you physically verified the room?`}
        confirmLabel={busy ? 'Closing...' : 'Yes, Close Day'}
        danger
        onConfirm={closeDay}
        onCancel={() => setConfirmOpen(null)}
      />
      <ConfirmModal
        open={confirmOpen === 'RESOLVE'}
        title={`${resolveAction === 'DELETE' ? 'Delete' : 'Archive'} Selected Records`}
        message={`This will ${resolveAction === 'DELETE' ? 'permanently delete' : 'archive'} ${selected.size} record(s) and free up their bags. This cannot be undone. An audit log entry will be kept regardless.`}
        confirmLabel={busy ? 'Processing...' : 'Confirm'}
        danger
        onConfirm={resolveSelected}
        onCancel={() => setConfirmOpen(null)}
      />
    </div>
  );
}
