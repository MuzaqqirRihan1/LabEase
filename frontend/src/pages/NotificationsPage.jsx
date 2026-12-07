import { useEffect, useState } from "react";
import AdminLayout from "../layouts/AdminLayout";
import StudentLayout from "../layouts/StudentLayout";
import TeacherLayout from "../layouts/TeacherLayout";
import useAuth from "../hooks/useAuth";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notification.service";

export default function NotificationsPage() {
  const { user, token } = useAuth();
  const Layout =
    user?.role === "admin"
      ? AdminLayout
      : user?.role === "teacher"
        ? TeacherLayout
        : StudentLayout;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await getNotifications(token);
      setItems(data.notifications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [token]);
  async function readOne(item) {
    if (item.read_at) return;
    try {
      await markNotificationRead(token, item.id);
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, read_at: new Date().toISOString() }
            : entry,
        ),
      );
    } catch (err) {
      setError(err.message);
    }
  }
  async function readAll() {
    try {
      await markAllNotificationsRead(token);
      setItems((current) =>
        current.map((entry) => ({
          ...entry,
          read_at: entry.read_at || new Date().toISOString(),
        })),
      );
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <Layout pageTitle="Notifications">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Notifications</h2>
            <p className="mt-2 text-sm text-[#647876]">
              Booking approvals, rejections, reminders and system messages.
            </p>
          </div>
          <button
            onClick={readAll}
            className="rounded-lg border border-[#dce5e2] bg-white px-4 py-2.5 text-sm font-semibold text-[#0b766e]"
          >
            Mark all as read
          </button>
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="overflow-hidden rounded-xl border border-[#dce5e2] bg-white">
          {loading ? (
            <p className="p-8 text-center text-sm text-[#647876]">
              Loading notifications...
            </p>
          ) : items.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#647876]">
              No notifications yet.
            </p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                onClick={() => readOne(item)}
                className={`block w-full border-b border-[#edf1ef] p-5 text-left last:border-0 hover:bg-[#f6faf8] ${item.read_at ? "bg-white" : "bg-[#f0f8f4]"}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${item.read_at ? "bg-transparent" : "bg-[#0b766e]"}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{item.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#526e70]">
                      {item.message}
                    </p>
                    <p className="mt-2 text-xs text-[#879795]">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
