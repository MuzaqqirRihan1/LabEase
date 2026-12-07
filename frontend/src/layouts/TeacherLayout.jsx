import { useState } from "react";
import { NavLink, useNavigate } from "react-router";

import useAuth from "../hooks/useAuth";
import Icon from "../components/Icon";
import NotificationBell from "../components/NotificationBell";

// ================= TEACHER NAVIGATION =================

const navigation = [
  {
    label: "Dashboard",
    icon: "dashboard",
    path: "/teacher/dashboard",
  },
  {
    label: "Browse Labs",
    icon: "building",
    path: "/teacher/labs",
  },
  {
    label: "Equipment",
    icon: "monitor",
    path: "/teacher/equipment",
  },
  {
    label: "My Bookings",
    icon: "calendar",
    path: "/teacher/bookings",
  },
  {
    label: "Booking History",
    icon: "clock",
    path: "/teacher/history",
  },
  {
    label: "Weekly Calendar",
    icon: "calendar-days",
    path: "/teacher/calendar",
  },
];

// ================= TEACHER LAYOUT =================

export default function TeacherLayout({ pageTitle = "Dashboard", children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ================= LOGOUT =================

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  // ================= GLOBAL SEARCH =================

  function handleSearch(event) {
    event.preventDefault();

    const targetPage =
      pageTitle === "Equipment" ? "/teacher/equipment" : "/teacher/labs";

    navigate(`${targetPage}?q=${encodeURIComponent(search.trim())}`);

    setMobileMenuOpen(false);
  }

  // ================= NOTIFICATIONS =================

  function showNotice(message) {
    setNotice(message);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-[#142b2d] [font-family:Inter,'Segoe_UI',sans-serif] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      {/* ================= MOBILE HEADER ================= */}

      <div className="flex items-center justify-between bg-[#102c2e] px-5 py-4 text-white lg:hidden">
        <span className="text-2xl font-bold tracking-tight">LabEase</span>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((previous) => !previous)}
          className="rounded-lg bg-[#24494a] p-2.5"
        >
          {mobileMenuOpen ? (
            <span className="text-xl">×</span>
          ) : (
            <Icon name="list" />
          )}
        </button>
      </div>

      {/* ================= SIDEBAR ================= */}

      <aside
        className={`${
          mobileMenuOpen ? "flex" : "hidden"
        } flex-col bg-[#102c2e] px-4 py-7 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto`}
      >
        {/* Brand */}

        <div className="px-3">
          <NavLink
            to="/teacher/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-block text-[30px] font-bold tracking-tight"
          >
            LabEase
          </NavLink>

          <p className="mt-3 text-xs text-[#a7c3c2]">East West University</p>
        </div>

        <div className="mx-2 my-8 border-t border-[#345456]" />

        {/* Navigation Heading */}

        <p className="px-3 text-[10px] font-semibold tracking-wide text-[#a7c3c2]">
          TEACHER WORKSPACE
        </p>

        {/* Navigation Menu */}

        <nav aria-label="Teacher navigation" className="mt-6 space-y-2">
          {navigation.map((item) => {
            const baseClass =
              "flex w-full items-center gap-3 rounded-lg px-4 py-3.5 text-left text-sm transition-colors duration-200";

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path !== "/teacher/bookings"}
                onClick={() => {
                  setMobileMenuOpen(false);
                  setNotice("");
                }}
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
                      className={`shrink-0 ${isActive ? "text-[#d4ef9c]" : ""}`}
                    >
                      <Icon name={item.icon} />
                    </span>

                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* ================= SIDEBAR BOTTOM ================= */}

        <div className="mt-auto pt-10">
          {/* Support Card */}

          <div className="mx-1 rounded-xl bg-[#1c3b3d] p-4">
            <div className="text-[#d4ef9c]">
              <Icon name="help" size={20} />
            </div>

            <h3 className="mt-4 text-sm font-semibold">Need a hand?</h3>

            <p className="mt-2 text-xs leading-relaxed text-[#a7c3c2]">
              Your lab administrator is here to help.
            </p>

            <button
              type="button"
              onClick={() =>
                showNotice(
                  "Please contact your university lab administrator for assistance.",
                )
              }
              className="mt-3 text-xs font-medium text-[#d4ef9c] hover:underline"
            >
              Contact support ↗
            </button>
          </div>

          {/* Logout */}

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm text-[#a7c3c2] transition hover:bg-[#24494a] hover:text-white"
          >
            <Icon name="logout" />
            <span>Log out</span>
          </button>

          <p className="mt-5 px-3 text-[11px] text-[#a7c3c2]">
            Fall 2026 · Teacher portal
          </p>
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}

      <div className="flex min-h-screen min-w-0 flex-col">
        {/* ================= HEADER ================= */}

        <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#dce5e2] bg-white px-5 py-5 sm:px-8">
          {/* Breadcrumb */}

          <div className="flex items-center gap-3 text-sm text-[#526e70]">
            <NavLink
              to="/teacher/dashboard"
              className="transition hover:text-[#0b766e]"
            >
              Teacher workspace
            </NavLink>

            <span>/</span>

            <span className="font-medium">{pageTitle}</span>
          </div>

          {/* Header Actions */}

          <div className="flex w-full flex-wrap items-center gap-4 sm:w-auto">
            {/* Search */}

            <form
              onSubmit={handleSearch}
              className="relative min-w-0 flex-1 sm:w-64 sm:flex-none xl:w-[350px]"
            >
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#526e70]">
                <Icon name="search" size={19} />
              </span>

              <input
                type="search"
                aria-label="Search laboratories or equipment"
                placeholder={
                  pageTitle === "Equipment" ? "Search equipment" : "Search labs"
                }
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-11 w-full rounded-lg border border-[#dce5e2] bg-[#f4f7f6] pl-11 pr-4 text-sm outline-none transition focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]"
              />
            </form>

            {/* Notifications */}

            <NotificationBell />

            {/* Profile Dropdown */}

            <details className="relative border-l border-[#dce5e2] pl-4">
              <summary className="flex cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
                <div className="min-w-0">
                  <p className="max-w-[180px] truncate text-sm font-semibold">
                    {user?.full_name || "Teacher"}
                  </p>

                  <p className="mt-1 text-xs text-[#647876]">Teacher</p>
                </div>

                <Icon name="chevron" size={16} />
              </summary>

              <div className="absolute right-0 top-full z-30 mt-4 w-64 max-w-[85vw] rounded-xl border border-[#dce5e2] bg-white p-5 shadow-lg">
                <p className="text-[10px] font-semibold tracking-wide text-[#0b766e]">
                  YOUR ACCOUNT
                </p>

                <p className="mt-3 font-semibold">{user?.full_name}</p>

                <p className="mt-2 break-all text-xs text-[#647876]">
                  {user?.email}
                </p>

                <div className="my-4 border-t border-[#dce5e2]" />

                <div className="space-y-2 text-xs text-[#526e70]">
                  <p>University ID: {user?.university_id || "Not specified"}</p>

                  <p>Role: Teacher</p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-5 flex w-full items-center gap-3 rounded-lg bg-[#f1f6f4] px-4 py-3 text-sm font-semibold text-[#0b766e] transition hover:bg-[#d5f3e7]"
                >
                  <Icon name="logout" size={18} />
                  Log out
                </button>
              </div>
            </details>
          </div>
        </header>

        {/* ================= PAGE CONTENT ================= */}

        <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-5 py-8 sm:px-8">
          {/* Shared Notice */}

          {notice && (
            <div
              role="status"
              className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-[#b9ddd0] bg-[#e2f2eb] px-5 py-4 text-sm text-[#21694f]"
            >
              <p>{notice}</p>

              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setNotice("")}
                className="shrink-0 px-2 text-xl"
              >
                ×
              </button>
            </div>
          )}

          {/* Dynamic Content */}

          <div className="min-w-0 flex-1">{children}</div>

          {/* Footer */}

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 pt-4 text-[11px] text-[#647876]">
            <p>© 2026 LabEase · East West University</p>
            <p>Fall 2026</p>
          </footer>
        </main>
      </div>
    </div>
  );
}
