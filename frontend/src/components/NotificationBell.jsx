import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import useAuth from "../hooks/useAuth";
import Icon from "./Icon";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notification.service";

export default function NotificationBell() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef(null);
  const unread = items.filter((item) => !item.read_at).length;

  async function refresh() {
    if (!token) return;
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
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => window.clearInterval(timer);
  }, [token]);

  useEffect(() => {
    function close(event) {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function openItem(item) {
    if (!item.read_at) {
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
    setOpen(false);
    if (item.booking_id) {
      const rolePath = window.location.pathname.startsWith("/admin")
        ? "/admin/bookings"
        : window.location.pathname.startsWith("/teacher")
          ? "/teacher/bookings"
          : "/student/bookings";
      navigate(rolePath);
    }
  }

  async function markAll() {
    try {
      await markAllNotificationsRead(token);
      setItems((current) =>
        current.map((item) => ({
          ...item,
          read_at: item.read_at || new Date().toISOString(),
        })),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open) refresh();
        }}
        className="relative flex size-11 items-center justify-center rounded-lg border border-[#dce5e2] text-[#526e70] hover:bg-[#eaf3ef]"
      >
        <Icon name="bell" size={20} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#c74c45] px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-[80] mt-3 w-[min(92vw,390px)] overflow-hidden rounded-xl border border-[#dce5e2] bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-[#e6eeea] px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-[#142b2d]">
                Notifications
              </h3>
              <p className="text-xs text-[#647876]">{unread} unread</p>
            </div>
            <button
              type="button"
              onClick={markAll}
              disabled={!unread}
              className="text-xs font-semibold text-[#0b766e] disabled:opacity-40"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-[390px] overflow-y-auto">
            {loading && (
              <p className="p-5 text-sm text-[#647876]">
                Loading notifications...
              </p>
            )}
            {error && (
              <p role="alert" className="p-4 text-xs text-red-700">
                {error}
              </p>
            )}
            {!loading && !error && items.length === 0 && (
              <p className="p-6 text-center text-sm text-[#647876]">
                You're all caught up.
              </p>
            )}
            {items.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => openItem(item)}
                className={`block w-full border-b border-[#eef2f0] px-4 py-3 text-left hover:bg-[#f5f9f7] ${!item.read_at ? "bg-[#f0f8f4]" : "bg-white"}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-1 size-2 shrink-0 rounded-full ${item.read_at ? "bg-transparent" : "bg-[#0b766e]"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[#142b2d]">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-[#526e70]">
                      {item.message}
                    </span>
                    <span className="mt-2 block text-[10px] text-[#879795]">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </span>
                </div>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate("/notifications");
            }}
            className="w-full px-4 py-3 text-xs font-semibold text-[#0b766e] hover:bg-[#f5f9f7]"
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}
