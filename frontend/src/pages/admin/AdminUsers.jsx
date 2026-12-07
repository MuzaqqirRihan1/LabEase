import { useEffect, useState } from "react";
import AdminLayout from "../../layouts/AdminLayout";
import useAuth from "../../hooks/useAuth";
import {
  getUsers,
  updateUserRole,
  updateUserStatus,
} from "../../services/adminExtras.service";

export default function AdminUsers() {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getUsers(token, search, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setUsers(data.users || []);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, search, reload]);
  async function changeRole(id, role) {
    setError("");
    setNotice("");
    try {
      const result = await updateUserRole(token, id, role);
      setUsers((list) =>
        list.map((item) => (item.id === result.user.id ? result.user : item)),
      );
      setNotice("User role updated successfully.");
    } catch (err) {
      setError(err.message);
    }
  }
  async function toggleActive(item) {
    setError("");
    setNotice("");
    try {
      const result = await updateUserStatus(token, item.id, !item.is_active);
      setUsers((list) =>
        list.map((u) => (u.id === result.user.id ? result.user : u)),
      );
      setNotice("User account status updated.");
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <AdminLayout pageTitle="User management">
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold">User management</h2>
          <p className="mt-2 text-sm text-[#647876]">
            Manage student, teacher and administrator access.
          </p>
        </div>
        <div className="rounded-xl border border-[#dce5e2] bg-white p-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or university ID"
            className="h-11 w-full rounded-lg border border-[#dce5e2] px-4 text-sm outline-none focus:border-[#0b766e]"
          />
        </div>
        {notice && (
          <p
            role="status"
            className="rounded-lg bg-[#e2f2eb] p-3 text-sm text-[#21694f]"
          >
            {notice}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="overflow-x-auto rounded-xl border border-[#dce5e2] bg-white">
          {loading ? (
            <p className="p-8 text-center text-sm text-[#647876]">
              Loading users...
            </p>
          ) : (
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#f4f7f6] text-xs text-[#647876]">
                <tr>
                  <th className="px-5 py-4">User</th>
                  <th className="px-4 py-4">University ID</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Account</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => (
                  <tr key={item.id} className="border-t border-[#edf1ef]">
                    <td className="px-5 py-4">
                      <p className="font-semibold">{item.full_name}</p>
                      <p className="mt-1 text-xs text-[#647876]">
                        {item.email}
                      </p>
                    </td>
                    <td className="px-4 py-4">{item.university_id || "—"}</td>
                    <td className="px-4 py-4">
                      <select
                        aria-label={`Role for ${item.full_name}`}
                        value={item.role}
                        disabled={String(item.id) === String(currentUser?.id)}
                        onChange={(e) => changeRole(item.id, e.target.value)}
                        className="rounded-lg border border-[#dce5e2] bg-white px-3 py-2 text-sm capitalize"
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${item.is_active ? "bg-[#e2f2eb] text-[#21694f]" : "bg-red-50 text-red-700"}`}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={String(item.id) === String(currentUser?.id)}
                        onClick={() => toggleActive(item)}
                        className="rounded-lg border border-[#dce5e2] px-3 py-2 text-xs font-semibold text-[#0b766e] disabled:opacity-40"
                      >
                        {item.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && users.length === 0 && (
            <p className="p-8 text-center text-sm text-[#647876]">
              No users found.
            </p>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
