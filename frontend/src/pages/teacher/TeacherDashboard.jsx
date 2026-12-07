import { useEffect, useState } from "react";
import { Link } from "react-router";

import TeacherLayout from "../../layouts/TeacherLayout";
import useAuth from "../../hooks/useAuth";
import Icon from "../../components/Icon";

import { getMyBookings } from "../../services/booking.service";
import { getResources } from "../../services/resource.service";

// ================= HELPERS =================

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getStatusStyle(status) {
  const styles = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-emerald-50 text-emerald-700",
    completed: "bg-sky-50 text-sky-700",
    cancelled: "bg-rose-50 text-rose-700",
    rejected: "bg-rose-50 text-rose-700",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
}

// ================= TEACHER DASHBOARD =================

export default function TeacherDashboard() {
  const { user, token, isLoading: authLoading } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [labs, setLabs] = useState([]);
  const [equipment, setEquipment] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // ================= FETCH DASHBOARD DATA =================

  useEffect(() => {
    if (authLoading || !token) {
      return;
    }

    const controller = new AbortController();

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [bookingData, labData, equipmentData] = await Promise.all([
          getMyBookings(token, controller.signal),
          getResources(token, "lab", controller.signal),
          getResources(token, "equipment", controller.signal),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        setBookings(bookingData);
        setLabs(labData);
        setEquipment(equipmentData);
      } catch (err) {
        if (err.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        console.error("Teacher dashboard error:", err);

        setError(err.message || "Failed to load dashboard information.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [token, authLoading, reloadKey]);

  // ================= STATISTICS =================

  const pendingBookings = bookings.filter(
    (booking) => booking.status === "pending",
  );

  const approvedBookings = bookings.filter(
    (booking) => booking.status === "approved",
  );

  const completedBookings = bookings.filter(
    (booking) => booking.status === "completed",
  );

  const upcomingBookings = bookings
    .filter(
      (booking) =>
        new Date(booking.starts_at) > new Date() &&
        !["cancelled", "rejected", "completed"].includes(booking.status),
    )
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));

  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at))
    .slice(0, 5);

  const firstName = user?.full_name?.trim().split(/\s+/)[0] || "Teacher";

  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  // ================= STAT CARD =================

  const statCards = [
    {
      label: "Total Bookings",
      value: bookings.length,
      description: "All your booking requests",
      icon: "calendar",
      color: "text-[#0b766e]",
      bg: "bg-[#e4f3ee]",
    },
    {
      label: "Pending",
      value: pendingBookings.length,
      description: "Awaiting admin approval",
      icon: "clock",
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Approved",
      value: approvedBookings.length,
      description: "Confirmed bookings",
      icon: "check",
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Active Labs",
      value: labs.length,
      description: "Active laboratories",
      icon: "building",
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Active Equipment",
      value: equipment.length,
      description: "Active equipment resources",
      icon: "monitor",
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
  ];

  // ================= PAGE =================

  return (
    <TeacherLayout pageTitle="Dashboard">
      {/* ================= WELCOME SECTION ================= */}

      <section className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="text-sm font-medium text-[#0b766e]">{today}</p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#142b2d] sm:text-4xl">
            Welcome back, {firstName}!
          </h1>

          <p className="mt-3 text-sm text-[#647876]">
            Manage your laboratory bookings and teaching resources.
          </p>
        </div>

        <Link
          to="/teacher/bookings/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#095e58]"
        >
          <Icon name="plus" size={18} />
          New Booking
        </Link>
      </section>

      {/* ================= ERROR MESSAGE ================= */}

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* ================= STATISTICS ================= */}

      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#142b2d]">
              Dashboard Overview
            </h2>

            <p className="mt-1 text-xs text-[#647876]">
              Your laboratory activity at a glance
            </p>
          </div>

          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            disabled={loading}
            className="rounded-lg border border-[#dce5e2] bg-white px-3 py-2 text-xs font-medium text-[#526e70] hover:bg-[#f1f6f4] disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-[#dce5e2] bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex size-11 items-center justify-center rounded-xl ${card.bg} ${card.color}`}
                >
                  <Icon name={card.icon} size={21} />
                </div>

                <span className="text-xs text-[#94a3a0]">Live data</span>
              </div>

              <p className="mt-5 text-sm font-medium text-[#647876]">
                {card.label}
              </p>

              <p className="mt-2 text-3xl font-bold text-[#142b2d]">
                {loading ? "—" : card.value}
              </p>

              <p className="mt-2 text-xs text-[#94a3a0]">{card.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= MAIN DASHBOARD CONTENT ================= */}

      <div className="mt-9 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
        {/* ================= UPCOMING BOOKINGS ================= */}

        <section className="overflow-hidden rounded-xl border border-[#dce5e2] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1ef] px-6 py-5">
            <div>
              <h2 className="font-bold text-[#142b2d]">Upcoming Bookings</h2>

              <p className="mt-1 text-xs text-[#647876]">
                Your next scheduled laboratory sessions
              </p>
            </div>

            <Link
              to="/teacher/bookings"
              className="text-xs font-semibold text-[#0b766e] hover:underline"
            >
              View all →
            </Link>
          </div>

          <div className="divide-y divide-[#edf1ef]">
            {loading ? (
              <div className="p-8 text-center text-sm text-[#647876]">
                Loading upcoming bookings...
              </div>
            ) : upcomingBookings.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#e4f3ee] text-[#0b766e]">
                  <Icon name="calendar" size={25} />
                </div>

                <h3 className="mt-4 font-semibold text-[#142b2d]">
                  No upcoming bookings
                </h3>

                <p className="mt-2 text-sm text-[#647876]">
                  Your future laboratory sessions will appear here.
                </p>

                <Link
                  to="/teacher/labs"
                  className="mt-5 inline-flex rounded-lg bg-[#0b766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#095e58]"
                >
                  Browse Laboratories
                </Link>
              </div>
            ) : (
              upcomingBookings.slice(0, 5).map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition hover:bg-[#fafcfb]"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#e4f3ee] text-[#0b766e]">
                      <Icon name="building" size={21} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#142b2d]">
                        {booking.purpose || "Laboratory booking"}
                      </p>

                      <p className="mt-1 text-xs text-[#647876]">
                        {booking.items
                          ?.map((item) => item.resource_name)
                          .filter(Boolean)
                          .join(", ") || "Resource details unavailable"}
                      </p>

                      <p className="mt-2 text-xs text-[#647876]">
                        {formatDate(booking.starts_at)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize ${getStatusStyle(booking.status)}`}
                  >
                    {booking.status?.replaceAll("_", " ")}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* ================= QUICK ACTIONS ================= */}

        <section className="rounded-xl border border-[#dce5e2] bg-white p-6 shadow-sm">
          <h2 className="font-bold text-[#142b2d]">Quick Actions</h2>

          <p className="mt-1 text-xs text-[#647876]">
            Frequently used teacher functions
          </p>

          <div className="mt-6 space-y-3">
            <Link
              to="/teacher/labs"
              className="flex items-center gap-4 rounded-xl border border-[#dce5e2] p-4 transition hover:border-[#0b766e] hover:bg-[#f5faf7]"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-[#e4f3ee] text-[#0b766e]">
                <Icon name="building" size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold text-[#142b2d]">
                  Browse Laboratories
                </p>

                <p className="mt-1 text-xs text-[#647876]">
                  Find available labs
                </p>
              </div>
            </Link>

            <Link
              to="/teacher/equipment"
              className="flex items-center gap-4 rounded-xl border border-[#dce5e2] p-4 transition hover:border-[#0b766e] hover:bg-[#f5faf7]"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Icon name="monitor" size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold text-[#142b2d]">
                  Browse Equipment
                </p>

                <p className="mt-1 text-xs text-[#647876]">
                  Explore available equipment
                </p>
              </div>
            </Link>

            <Link
              to="/teacher/bookings"
              className="flex items-center gap-4 rounded-xl border border-[#dce5e2] p-4 transition hover:border-[#0b766e] hover:bg-[#f5faf7]"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Icon name="calendar" size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold text-[#142b2d]">
                  My Bookings
                </p>

                <p className="mt-1 text-xs text-[#647876]">
                  Manage your reservations
                </p>
              </div>
            </Link>

            <Link
              to="/teacher/history"
              className="flex items-center gap-4 rounded-xl border border-[#dce5e2] p-4 transition hover:border-[#0b766e] hover:bg-[#f5faf7]"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                <Icon name="clock" size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold text-[#142b2d]">
                  Booking History
                </p>

                <p className="mt-1 text-xs text-[#647876]">
                  Review previous bookings
                </p>
              </div>
            </Link>
          </div>
        </section>
      </div>

      {/* ================= RECENT ACTIVITY ================= */}

      <section className="mt-8 overflow-hidden rounded-xl border border-[#dce5e2] bg-white shadow-sm">
        <div className="border-b border-[#edf1ef] px-6 py-5">
          <h2 className="font-bold text-[#142b2d]">
            Latest Scheduled Bookings
          </h2>

          <p className="mt-1 text-xs text-[#647876]">
            Your bookings ordered by scheduled start date
          </p>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-[#647876]">
            Loading activity...
          </p>
        ) : recentBookings.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#647876]">
            No booking activity yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-[#f7faf8] text-xs text-[#647876]">
                <tr>
                  <th className="px-6 py-4 font-semibold">Booking ID</th>

                  <th className="px-6 py-4 font-semibold">Purpose</th>

                  <th className="px-6 py-4 font-semibold">Booking Date</th>

                  <th className="px-6 py-4 font-semibold">Resources</th>

                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#edf1ef]">
                {recentBookings.map((booking) => (
                  <tr
                    key={booking.id}
                    className="transition hover:bg-[#fafcfb]"
                  >
                    <td className="px-6 py-4 font-medium text-[#0b766e]">
                      #{booking.id}
                    </td>

                    <td className="max-w-[220px] truncate px-6 py-4 text-[#142b2d]">
                      {booking.purpose}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-xs text-[#647876]">
                      {formatDate(booking.starts_at)}
                    </td>

                    <td className="px-6 py-4 text-[#526e70]">
                      {booking.items?.length || 0}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize ${getStatusStyle(booking.status)}`}
                      >
                        {booking.status?.replaceAll("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ================= COMPLETED BOOKINGS ================= */}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#dce5e2] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Icon name="check" size={22} />
          </div>

          <div>
            <p className="text-sm font-semibold text-[#142b2d]">
              Completed Sessions
            </p>

            <p className="mt-1 text-xs text-[#647876]">
              Successfully completed bookings
            </p>
          </div>
        </div>

        <p className="text-3xl font-bold text-[#0b766e]">
          {loading ? "—" : completedBookings.length}
        </p>
      </div>
    </TeacherLayout>
  );
}
