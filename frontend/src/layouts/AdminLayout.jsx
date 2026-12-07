import { useState } from "react";
import { NavLink, useNavigate } from "react-router";

import Icon from "../components/Icon";
import NotificationBell from "../components/NotificationBell";
import useAuth from "../hooks/useAuth";

// ================= ADMIN NAVIGATION =================

const navigation = [
  {
    label: "Dashboard",
    icon: "dashboard",
    path: "/admin/dashboard",
  },
  {
    label: "Labs",
    icon: "building",
    path: "/admin/labs",
  },
  {
    label: "Equipment",
    icon: "monitor",
    path: "/admin/equipment",
  },
  {
    label: "Maintenance",
    icon: "wrench",
    path: "/admin/maintenance",
  },
  {
    label: "Bookings",
    icon: "calendar",
    path: "/admin/bookings",
  },
  {
    label: "Booking history",
    icon: "clock",
    path: "/admin/history",
  },
  { label: "Weekly calendar", icon: "calendar-days", path: "/admin/calendar" },
  { label: "QR check-in", icon: "scan-qr-code", path: "/admin/qr-check-in" },
  {
    label: "Usage analytics",
    icon: "chart-no-axes-combined",
    path: "/admin/analytics",
  },
  { label: "User management", icon: "users", path: "/admin/users" },
  { label: "Booking rules", icon: "sliders-horizontal", path: "/admin/rules" },
  { label: "QR check-in", icon: "scan-qr-code", path: "/admin/qr-check-in" },
  {
    label: "Usage analytics",
    icon: "chart-no-axes-combined",
    path: "/admin/analytics",
  },
  { label: "User management", icon: "users", path: "/admin/users" },
  { label: "Booking rules", icon: "sliders-horizontal", path: "/admin/rules" },
  { label: "QR check-in", icon: "scan-qr-code", path: "/admin/qr-check-in" },
  {
    label: "Usage analytics",
    icon: "chart-no-axes-combined",
    path: "/admin/analytics",
  },
  { label: "User management", icon: "users", path: "/admin/users" },
  { label: "Booking rules", icon: "sliders-horizontal", path: "/admin/rules" },
  { label: "QR check-in", icon: "scan-qr-code", path: "/admin/qr-check-in" },
  {
    label: "Usage analytics",
    icon: "chart-no-axes-combined",
    path: "/admin/analytics",
  },
  { label: "User management", icon: "users", path: "/admin/users" },
  { label: "Booking rules", icon: "sliders-horizontal", path: "/admin/rules" },
];

// ================= ADMIN LAYOUT =================

export default function AdminLayout({ pageTitle, children }) {
  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  const baseClass =
    "flex w-full items-center gap-3 rounded-lg px-4 py-3.5 text-left text-sm transition";

  // ================= EVENT HANDLERS =================

  function handleLogout() {
    logout();

    navigate("/login", {
      replace: true,
    });
  }

  function handleSearch(event) {
    event.preventDefault();

    navigate(`/admin/bookings?q=${encodeURIComponent(search.trim())}`);
  }

  function showNotice(feature) {
    setNotice(`${feature} will be available in an upcoming development phase.`);
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-[#142b2d] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      {/* ================= SIDEBAR ================= */}

      <aside className="flex flex-col bg-[#102c2e] p-4 text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        {/* Logo */}

        <div className="px-3 pt-3">
          <h1 className="text-3xl font-bold tracking-tight">LabEase</h1>

          <p className="mt-2 text-xs text-[#a7c3c2]">East West University</p>
        </div>

        <div className="mx-2 my-7 border-t border-[#355254]" />

        <p className="mb-5 px-3 text-[10px] font-semibold uppercase text-[#a7c3c2]">
          Admin workspace
        </p>

        {/* Navigation */}

        <nav className="space-y-2">
          {navigation.map((item) =>
            item.pending ? (
              <button
                key={item.path}
                type="button"
                onClick={() => showNotice(item.label)}
                className={`${baseClass} text-[#a7c3c2] hover:bg-[#1c3b3d] hover:text-white`}
              >
                <Icon name={item.icon} size={19} />

                {item.label}
              </button>
            ) : (
              <NavLink
                key={item.path}
                to={item.path}
                end
                onClick={() => setNotice("")}
                className={({ isActive }) =>
                  `${baseClass} ${
                    isActive
                      ? "bg-[#24494a] font-semibold text-white"
                      : "text-[#a7c3c2] hover:bg-[#1c3b3d] hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={isActive ? "text-[#d4ef9c]" : "text-[#a7c3c2]"}
                    >
                      <Icon name={item.icon} size={19} />
                    </span>

                    {item.label}
                  </>
                )}
              </NavLink>
            ),
          )}
        </nav>

        {/* ================= SIDEBAR BOTTOM ================= */}

        <div className="mt-auto pt-10">
          {/* Support Card */}

          <div className="mx-1 rounded-xl bg-[#1c3b3d] p-4">
            <span className="text-[#d4ef9c]">
              <Icon name="help" size={19} />
            </span>

            <h3 className="mt-3 text-sm font-semibold">Need a hand?</h3>

            <p className="mt-2 text-xs leading-relaxed text-[#a7c3c2]">
              Get help with the admin workspace.
            </p>

            <button
              type="button"
              onClick={() => showNotice("Contact support")}
              className="mt-3 text-xs font-medium text-[#d4ef9c] hover:underline"
            >
              Contact support ↗
            </button>
          </div>

          {/* Logout */}

          <button
            type="button"
            onClick={handleLogout}
            className={`${baseClass} mt-4 text-[#a7c3c2] hover:bg-[#1c3b3d] hover:text-white`}
          >
            <Icon name="logout" size={19} />
            Log out
          </button>

          <p className="px-3 pb-2 pt-5 text-[11px] text-[#a7c3c2]">
            Fall 2026 · Admin portal
          </p>
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}

      <div className="flex min-h-screen min-w-0 flex-col">
        {/* ================= HEADER ================= */}

        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dce5e2] bg-white px-5 py-5 sm:px-8">
          {/* Breadcrumb */}

          <div className="flex items-center gap-3 text-sm">
            <span className="text-[#647876]">Admin workspace</span>

            <span className="text-[#647876]">/</span>

            <span className="font-semibold">{pageTitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Global Search */}

            <form onSubmit={handleSearch} className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#526e70]">
                <Icon name="search" size={18} />
              </span>

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search bookings or resources"
                placeholder="Search bookings or resources"
                className="h-11 w-full rounded-lg border border-[#dce5e2] bg-[#f4f7f6] pl-10 pr-4 text-sm outline-none focus:border-[#0b766e] sm:w-[350px]"
              />
            </form>

            {/* Notifications */}

            <NotificationBell />

            {/* Administrator Profile */}

            <details className="relative border-l border-[#dce5e2] pl-5">
              <summary className="flex cursor-pointer list-none items-center gap-8">
                <div>
                  <p className="text-sm font-semibold">
                    {user?.full_name || "Lab administrator"}
                  </p>

                  <p className="mt-1 text-xs text-[#647876]">Lab operations</p>
                </div>

                <span className="text-[#647876]">▾</span>
              </summary>

              <div className="absolute right-0 z-50 mt-4 w-64 rounded-xl border border-[#dce5e2] bg-white p-4 shadow-lg">
                <p className="break-words text-sm font-semibold">
                  {user?.full_name}
                </p>

                <p className="mt-2 break-words text-xs text-[#647876]">
                  {user?.email}
                </p>

                <p className="mt-2 text-xs capitalize text-[#647876]">
                  Role: {user?.role}
                </p>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-4 w-full rounded-lg bg-[#f4f7f6] px-4 py-2 text-sm font-semibold text-[#0b766e]"
                >
                  Log out
                </button>
              </div>
            </details>
          </div>
        </header>

        {/* ================= PAGE CONTENT ================= */}

        <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-5 py-8 sm:px-8">
          {notice && (
            <div
              role="status"
              className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-[#b9ddd0] bg-[#e2f2eb] p-4 text-sm text-[#21694f]"
            >
              <p>{notice}</p>

              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setNotice("")}
                className="text-xl"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex-1">{children}</div>
        </main>

        {/* ================= FOOTER ================= */}

        <footer className="flex flex-wrap items-center justify-between gap-3 px-5 pb-6 pt-5 text-xs text-[#647876] sm:px-8">
          <span>© 2026 LabEase · East West University</span>

          <span>Fall 2026</span>
        </footer>
      </div>
    </div>
  );
}
