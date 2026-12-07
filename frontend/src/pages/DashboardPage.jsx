import { useNavigate } from "react-router";
import useAuth from "../hooks/useAuth";

export default function DashboardPage({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#f1f6f4]">
      <header className="flex items-center justify-between bg-[#102c2e] px-8 py-5 text-white">
        <h1 className="text-2xl font-bold">LabEase</h1>

        <button
          onClick={handleLogout}
          className="rounded-lg bg-[#0b766e] px-5 py-2 hover:bg-[#095e58]"
        >
          Log out
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-4xl font-bold text-[#142b2d]">{title}</h2>

        <p className="mt-4 text-[#526e70]">Welcome, {user.full_name}!</p>

        <div className="mt-8 rounded-xl border border-[#d5e4df] bg-white p-8 shadow-sm">
          <h3 className="text-xl font-semibold">Account information</h3>

          <div className="mt-5 space-y-3 text-[#526e70]">
            <p>Name: {user.full_name}</p>
            <p>Email: {user.email}</p>
            <p>University ID: {user.university_id}</p>
            <p>Role: {user.role}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
