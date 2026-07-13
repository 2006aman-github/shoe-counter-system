import { useEffect, useState } from 'react';
import { listLogsRequest } from '../../api/admin';
import Loader from '../../components/Loader';

export default function AuditLogs() {
  const [logs, setLogs] = useState(null);
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    listLogsRequest({ action: action || undefined, page }).then((res) => {
      setLogs(res.data.data.logs);
      setPagination(res.data.data.pagination);
    });
  }, [action, page]);

  return (
    <div className="pt-4 space-y-4">
      <h1 className="text-3xl font-bold">Audit Logs</h1>

      <select
        className="rounded-xl border-2 border-maroon-100 px-3 py-2"
        value={action}
        onChange={(e) => {
          setAction(e.target.value);
          setPage(1);
        }}
      >
        <option value="">All actions</option>
        {['LOGIN', 'LOGOUT', 'DEPOSIT', 'CLAIM', 'FAILED_SCAN', 'ADMIN_DELETE', 'ADMIN_ARCHIVE', 'DAY_OPEN', 'DAY_CLOSE'].map((a) => (
          <option key={a} value={a}>{a}</option>
        ))}
      </select>

      {logs === null && <Loader />}

      {logs && (
        <div className="overflow-x-auto card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-maroon-100 text-ink/60">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">User</th>
                <th className="py-2 pr-4">Bag</th>
                <th className="py-2 pr-4">IP</th>
                <th className="py-2 pr-4">Message</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id} className="border-b border-maroon-50">
                  <td className="py-2 pr-4 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="py-2 pr-4 font-semibold">{log.action}</td>
                  <td className="py-2 pr-4">{log.user?.displayName || log.username || '-'}</td>
                  <td className="py-2 pr-4">{log.bagNumber || '-'}</td>
                  <td className="py-2 pr-4">{log.ip || '-'}</td>
                  <td className="py-2 pr-4">{log.message || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && (
        <div className="flex items-center justify-between">
          <button
            className="px-4 py-2 rounded-xl border-2 border-maroon-100 disabled:opacity-40"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <p className="text-ink/60">Page {pagination.page} of {pagination.pages || 1}</p>
          <button
            className="px-4 py-2 rounded-xl border-2 border-maroon-100 disabled:opacity-40"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
