import { useState } from "react";
import { NavLink, useNavigate } from "react-router";

import useAuth from "../hooks/useAuth";
import Icon from "../components/Icon";
import NotificationBell from "../components/NotificationBell";

// ================= NAVIGATION ITEMS =================

const navigation = [
  {
    label: "Dashboard",
    icon: "dashboard",
    path: "/student/dashboard",
  },
  {
    label: "Browse labs",
    icon: "building",
    path: "/student/labs",
  },
  {
    label: "Equipment",
    icon: "monitor",
    path: "/student/equipment",
  },
  {
    label: "My bookings",
    icon: "calendar",
    path: "/student/bookings",
  },
  {
    label: "Booking history",
    icon: "clock",
    path: "/student/history",
  },
  {
    label: "Weekly calendar",
    icon: "calendar-days",
    path: "/student/calendar",
  },
];

// ================= STUDENT LAYOUT =================

export default function StudentLayout({ pageTitle = "Dashboard", children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Logout functionality
  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  // Global laboratory search
  function handleSearch(event) {
    event.preventDefault();

    const targetPage =
      pageTitle === "Equipment" ? "/student/equipment" : "/student/labs";

    navigate(`${targetPage}?q=${encodeURIComponent(search.trim())}`);

    setMobileMenuOpen(false);
  }

  // Temporary feedback for upcoming features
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
          aria-controls="student-sidebar"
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
        id="student-sidebar"
        className={`${
          mobileMenuOpen ? "flex" : "hidden"
        } flex-col bg-[#102c2e] px-4 py-7 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto`}
      >
        {/* Brand */}

        <div className="px-3">
          <NavLink
            to="/student/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-block text-[30px] font-bold leading-tight tracking-tight"
          >
            LabEase
          </NavLink>

          <p className="mt-3 text-xs text-[#a7c3c2]">East West University</p>
        </div>

        {/* Sidebar Divider */}

        <div className="mx-2 my-8 border-t border-[#345456]" />

        {/* Navigation Heading */}

        <p className="px-3 text-[10px] font-semibold tracking-wide text-[#a7c3c2]">
          STUDENT WORKSPACE
        </p>

        {/* Navigation Menu */}

        <nav aria-label="Student navigation" className="mt-6 space-y-2">
          {navigation.map((item) => {
            const baseClass =
              "flex w-full items-center gap-3 rounded-lg px-4 py-3.5 text-left text-sm transition-colors duration-200";

            // Upcoming pages
            if (item.pending) {
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() =>
                    showNotice(`${item.label} will be available soon.`)
                  }
                  className={`${baseClass} ${
                    item.label === "My bookings" &&
                    pageTitle === "My bookings / New booking"
                      ? "bg-[#24494a] font-semibold text-white"
                      : "text-[#a7c3c2] hover:bg-[#1c3b3d] hover:text-white"
                  }`}
                >
                  <span className="shrink-0">
                    <Icon name={item.icon} />
                  </span>

                  <span>{item.label}</span>
                </button>
              );
            }

            // Available pages
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path !== "/student/bookings"}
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
              Your lab administrator
              <br />
              is here to help.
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

          {/* Logout Button */}

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm text-[#a7c3c2] transition hover:bg-[#24494a] hover:text-white"
          >
            <Icon name="logout" />

            <span>Log out</span>
          </button>

          {/* Sidebar Footer */}

          <p className="mt-5 px-3 text-[11px] text-[#a7c3c2]">
            Fall 2026 · Student portal
          </p>
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}

      <div className="flex min-h-screen min-w-0 flex-col">
        {/* ================= SHARED HEADER ================= */}

        <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#dce5e2] bg-white px-5 py-5 sm:px-8">
          {/* Breadcrumb */}

          <div className="flex flex-wrap items-center gap-3 text-sm text-[#526e70]">
            <NavLink
              to="/student/dashboard"
              className="transition hover:text-[#0b766e]"
            >
              Student workspace
            </NavLink>

            <span className="text-[#94aaa6]">/</span>

            <span className="font-medium">{pageTitle}</span>
          </div>

          {/* Header Actions */}

          <div className="flex w-full flex-wrap items-center gap-4 sm:w-auto xl:gap-6">
            {/* Global Search */}

            <form
              onSubmit={handleSearch}
              className="relative min-w-0 flex-1 sm:w-64 sm:flex-none xl:w-[350px]"
            >
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#526e70]">
                <Icon name="search" size={19} />
              </span>

              <input
                type="search"
                aria-label={
                  pageTitle === "Equipment"
                    ? "Search equipment"
                    : "Search laboratories"
                }
                placeholder={
                  pageTitle === "Equipment" ? "Search equipment" : "Search labs"
                }
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-11 w-full rounded-lg border border-[#dce5e2] bg-[#f4f7f6] pl-11 pr-4 text-sm outline-none transition placeholder:text-[#647876] focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]"
              />
            </form>

            {/* Notification Button */}

            <NotificationBell />

            {/* Profile Dropdown */}

            <details className="relative border-l border-[#dce5e2] pl-4 xl:pl-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 [&::-webkit-details-marker]:hidden">
                <div className="min-w-0">
                  <p className="max-w-[180px] truncate text-sm font-semibold text-[#142b2d]">
                    {user?.full_name || "Student"}
                  </p>

                  <p className="mt-1 text-xs text-[#647876]">Student</p>
                </div>

                <span className="text-[#526e70]">
                  <Icon name="chevron" size={16} />
                </span>
              </summary>

              {/* Dropdown Content */}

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

                  <p>Role: Student</p>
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

          {/* Dynamic Content Slot */}

          <div className="min-w-0 flex-1">{children}</div>

          {/* ================= SHARED FOOTER ================= */}

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 pt-4 text-[11px] text-[#647876]">
            <p>© 2026 LabEase · East West University</p>

            <p>Fall 2026</p>
          </footer>
        </main>
      </div>
    </div>
  );
}
