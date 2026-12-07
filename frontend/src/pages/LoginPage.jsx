import useAuth from "../hooks/useAuth";
import { useState } from "react";
import { Link, Navigate } from "react-router";

const roles = [
  { label: "Student", value: "student" },
  { label: "Teacher", value: "teacher" },
  { label: "Administrator", value: "admin" },
];

const benefits = [
  "Discover labs & shared equipment",
  "Reserve without scheduling conflicts",
  "Keep every booking in one place",
];

export default function LoginPage() {
  const { login, user, isAuthenticated, isLoading } = useAuth();
  const [role, setRole] = useState("student");

  const [email, setEmail] = useState(
    () => localStorage.getItem("labease_email") || "",
  );

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(localStorage.getItem("labease_email")),
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [notice, setNotice] = useState("");

  async function handleLogin(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setNotice("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed.");
        return;
      }

      if (!data.token || !data.user) {
        setError("Invalid response from server.");
        return;
      }

      // The backend determines the actual account role.
      if (data.user.role !== role) {
        setError("Please select the role associated with your account.");
        return;
      }

      login(data.token, data.user);

      if (rememberMe) {
        localStorage.setItem("labease_email", email.trim());
      } else {
        localStorage.removeItem("labease_email");
      }

      setSuccess(`Login successful. Welcome, ${data.user.full_name}!`);

      setPassword("");
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f1f6f4]">
        <p className="font-medium text-[#0b766e]">Checking your session...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    switch (user.role) {
      case "student":
        return <Navigate to="/student/dashboard" replace />;

      case "teacher":
        return <Navigate to="/teacher/dashboard" replace />;

      case "admin":
        return <Navigate to="/admin/dashboard" replace />;

      default:
        return <Navigate to="/unauthorized" replace />;
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#142b2d] [font-family:Inter,'Segoe_UI',sans-serif] lg:grid lg:grid-cols-[5fr_7fr]">
      {/* ============== LEFT BRAND PANEL ============== */}

      <aside className="flex flex-col bg-[#102c2e] px-7 py-10 text-white sm:px-12 lg:min-h-screen lg:px-14 lg:py-12">
        {/* Brand Logo */}

        <Link to="/" className="w-fit text-[30px] font-bold tracking-tight">
          LabEase
        </Link>

        {/* Brand Heading */}

        <div className="mt-16 lg:mt-20">
          <h1 className="text-[clamp(2.3rem,3.4vw,3rem)] font-semibold leading-[1.17] tracking-tight">
            The right space.
            <br />
            The right tools.
            <br />
            One simple login.
          </h1>

          <p className="mt-8 max-w-[440px] text-base leading-[1.8] text-[#a7c3c2]">
            Pick up where your ideas left off. Access labs, equipment, and
            bookings in one connected place.
          </p>
        </div>

        {/* Campus Benefits Card */}

        <div className="mt-14 rounded-2xl border border-[#345456] bg-[#1c3b3d] p-6 lg:mt-[70px]">
          <p className="text-xs font-semibold text-[#d4ef9c]">
            YOUR CAMPUS, CONNECTED
          </p>

          <h2 className="mt-5 text-2xl font-semibold">
            More time for what matters.
          </h2>

          <ul className="mt-6 space-y-5">
            {benefits.map((benefit, index) => (
              <li key={benefit} className="flex items-center gap-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#2c5052] text-[11px] font-semibold text-[#d4ef9c]">
                  0{index + 1}
                </span>

                <span className="text-sm leading-relaxed">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Brand Footer */}

        <footer className="mt-auto pt-16 lg:pt-24">
          <div className="border-t border-[#345456] pt-7">
            <p className="text-sm text-[#a7c3c2]">
              Built for students, teachers, and administrators.
            </p>

            <p className="mt-5 text-xs text-[#a7c3c2]">© 2026 LabEase</p>
          </div>
        </footer>
      </aside>

      {/* ============== RIGHT LOGIN PANEL ============== */}

      <main className="flex min-w-0 flex-col bg-white px-6 py-9 sm:px-12 lg:px-16 lg:py-12">
        {/* Top Navigation */}

        <header className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="text-sm text-[#526e70] transition hover:text-[#0b766e]"
          >
            ← Back to home
          </Link>

          <button
            type="button"
            onClick={() =>
              setNotice(
                "Please contact your university lab administrator for assistance.",
              )
            }
            className="text-sm font-semibold text-[#0b766e] hover:underline"
          >
            Need help?
          </button>
        </header>

        {/* Login Form Container */}

        <div className="mx-auto w-full max-w-[472px] py-16 lg:pt-[82px] lg:pb-12">
          <h2 className="text-[38px] font-semibold leading-tight tracking-tight">
            Welcome back
          </h2>

          <p className="mt-4 text-base text-[#526e70]">
            Log in to your LabEase workspace.
          </p>

          <form onSubmit={handleLogin} className="mt-9">
            {/* Role Selection */}

            <fieldset>
              <legend className="mb-3 text-sm font-semibold">I am a</legend>

              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f1f6f4] p-1">
                {roles.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={role === item.value}
                    onClick={() => {
                      setRole(item.value);
                      setError("");
                    }}
                    className={`rounded-lg px-1 py-3 text-xs transition sm:text-sm ${
                      role === item.value
                        ? "border border-[#d5e4df] bg-white font-semibold text-[#0b766e] shadow-sm"
                        : "border border-transparent text-[#526e70] hover:text-[#0b766e]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* University Email */}

            <div className="mt-8">
              <label
                htmlFor="email"
                className="mb-3 block text-sm font-semibold"
              >
                University email
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your university email"
                autoComplete="username"
                maxLength={150}
                required
                className="h-14 w-full rounded-lg border border-[#b1c5bf] bg-white px-4 text-sm outline-none transition placeholder:text-[#647876] focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]"
              />
            </div>

            {/* Password */}

            <div className="mt-7">
              <label
                htmlFor="password"
                className="mb-3 block text-sm font-semibold"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="h-14 w-full rounded-lg border border-[#b1c5bf] bg-white px-4 pr-20 text-sm outline-none transition placeholder:text-[#647876] focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 px-5 text-sm font-semibold text-[#0b766e]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Remember Email & Forgot Password */}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#526e70]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="size-[18px] accent-[#0b766e]"
                />
                Remember my email
              </label>

              <button
                type="button"
                onClick={() =>
                  setNotice(
                    "Password reset is not available yet. Please contact your lab administrator.",
                  )
                }
                className="text-sm font-semibold text-[#0b766e] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Successful Login Message */}

            {success && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
              >
                {success}
              </div>
            )}

            {/* Help Message */}

            {notice && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-[#d5e4df] bg-[#f1f6f4] p-3 text-sm text-[#526e70]"
              >
                {notice}
              </div>
            )}

            {/* Login Button */}

            <button
              type="submit"
              disabled={loading}
              className="mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-[#0b766e] text-sm font-semibold text-white transition hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Log in →"}
            </button>

            {/* Account Permissions Note */}

            <p className="mt-5 text-center text-xs leading-relaxed text-[#526e70]">
              Access is based on your university account permissions.
            </p>
          </form>

          {/* Bottom Help Text */}

          <div className="mt-7 border-t border-[#d5e4df] pt-7 text-center">
            <p className="text-sm text-[#526e70]">
              New to LabEase?{" "}
              <Link
                to="/register"
                className="font-semibold text-[#0b766e] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
