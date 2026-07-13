import { useEffect, useState } from "react";
import { listUsersRequest, createUserRequest, updateUserRequest, listCountersRequest } from "../../api/admin";
import { extractErrorMessage } from "../../api/axiosClient";
import Loader from "../../components/Loader";

const emptyForm = { username: "", displayName: "", password: "", role: "staff", assignedCounter: "" };

export default function StaffManagement() {
  const [users, setUsers] = useState(null);
  const [counters, setCounters] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const load = async () => {
    const [u, c] = await Promise.all([listUsersRequest(), listCountersRequest()]);
    setUsers(u.data.data.users);
    setCounters(c.data.data.counters);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const payload = {
        ...form,
        assignedCounter: form.assignedCounter ? String(form.assignedCounter) : undefined,
      };
      await createUserRequest(payload);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const toggleActive = async (u) => {
    await updateUserRequest(u.id, { isActive: !u.isActive });
    await load();
  };

  if (!users) return <Loader />;

  return (
    <div className="pt-4 space-y-6">
      <h1 className="text-3xl font-bold">Staff Accounts</h1>

      <form onSubmit={submit} className="card grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Username"
          value={form.username}
          onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
        />
        <input
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Display name"
          value={form.displayName}
          onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
        />
        <input
          type="password"
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          placeholder="Temporary password"
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        />
        <select
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          value={form.role}
          onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
        >
          <option value="staff">Staff</option>
          <option value="admin">Admin</option>
        </select>
        <select
          className="rounded-xl border-2 border-maroon-100 px-3 py-2"
          value={form.assignedCounter}
          onChange={(e) => setForm((f) => ({ ...f, assignedCounter: e.target.value }))}
        >
          <option value="">No counter assigned</option>
          {counters.map((c) => (
            <option key={c._id} value={c._id}>
              {c.counterId} — {c.name}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-xl bg-maroon-500 text-white font-semibold px-4 py-2">
          Create Account
        </button>
      </form>

      {error && <div className="bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl px-4 py-3 text-lg">{error}</div>}

      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="card flex items-center justify-between">
            <div>
              <p className="text-xl font-bold">
                {u.displayName} ({u.username})
              </p>
              <p className="text-ink/60">
                {u.role} · {u.assignedCounter?.name || "No counter"}
              </p>
            </div>
            <button
              className={`px-4 py-2 rounded-xl font-semibold ${u.isActive ? "bg-leaf-500 text-white" : "bg-ink/10 text-ink/60"}`}
              onClick={() => toggleActive(u)}
            >
              {u.isActive ? "Active" : "Inactive"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
