import { useState } from "react";
import { Link } from "react-router";

const benefits = [
  "Discover labs & shared equipment",
  "Reserve without scheduling conflicts",
  "Keep every booking in one place",
];

const inputClass =
  "h-14 w-full rounded-lg border border-[#b1c5bf] bg-white px-4 text-sm outline-none transition placeholder:text-[#647876] focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

const labelClass = "mb-2 block text-sm font-semibold text-[#142b2d]";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    university_id: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [notice, setNotice] = useState("");

  // Update form input values
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // Registration API
  async function handleRegister(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setNotice("");

    if (
      !formData.full_name.trim() ||
      !formData.email.trim() ||
      !formData.university_id.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(formData.password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    if (
      !/[0-9]/.test(formData.password) ||
      !/[^a-zA-Z0-9\s]/.test(formData.password)
    ) {
      setError("Password must include a number and a symbol.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!agreed) {
      setError("Please confirm the account-use acknowledgment.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          full_name: formData.full_name.trim(),
          email: formData.email.trim().toLowerCase(),
          university_id: formData.university_id.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Registration failed.");
        return;
      }

      setSuccess("Account created successfully! You can now log in.");

      setFormData({
        full_name: "",
        email: "",
        university_id: "",
        password: "",
        confirmPassword: "",
      });

      setAgreed(false);
      setShowPassword(false);
      setShowConfirmPassword(false);
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#142b2d] [font-family:Inter,'Segoe_UI',sans-serif] lg:grid lg:grid-cols-[5fr_7fr]">
      {/* ============== LEFT BRAND PANEL ============== */}

      <aside className="flex flex-col bg-[#102c2e] px-7 py-10 text-white sm:px-12 lg:min-h-screen lg:px-14 lg:py-12">
        {/* Logo */}

        <Link to="/" className="w-fit text-[30px] font-bold tracking-tight">
          LabEase
        </Link>

        {/* Brand Heading */}

        <div className="mt-16 lg:mt-24">
          <h1 className="text-[clamp(2.3rem,3.4vw,3rem)] font-semibold leading-[1.17] tracking-tight">
            The right space.
            <br />
            The right tools.
            <br />
            Your next discovery.
          </h1>

          <p className="mt-10 max-w-[440px] text-base leading-[1.8] text-[#a7c3c2]">
            Join your campus workspace. Discover labs, reserve equipment, and
            bring your ideas to life.
          </p>
        </div>

        {/* Campus Benefits Card */}

        <div className="mt-14 rounded-2xl border border-[#345456] bg-[#1c3b3d] p-6 lg:mt-[68px]">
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

      {/* ============== RIGHT REGISTRATION PANEL ============== */}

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

        {/* Registration Form Container */}

        <div className="mx-auto w-full max-w-[520px] py-12 lg:pt-[76px] lg:pb-2">
          <h2 className="text-[38px] font-semibold leading-tight tracking-tight">
            Create your account
          </h2>

          <p className="mt-4 text-base text-[#526e70]">
            Join the LabEase workspace at East West University.
          </p>

          <form onSubmit={handleRegister} className="mt-9">
            {/* Role Selection */}

            <fieldset>
              <legend className={labelClass}>I am a</legend>

              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f1f6f4] p-1">
                <button
                  type="button"
                  aria-pressed={true}
                  onClick={() => setNotice("")}
                  className="rounded-lg border border-[#d5e4df] bg-white px-4 py-3 font-semibold text-[#0b766e] shadow-sm"
                >
                  Student
                </button>

                <button
                  type="button"
                  aria-pressed={false}
                  onClick={() =>
                    setNotice(
                      "Teacher accounts must be assigned by your university administrator. Public registration is available for students only.",
                    )
                  }
                  className="rounded-lg px-4 py-3 text-[#526e70] transition hover:text-[#0b766e]"
                >
                  Teacher
                </button>
              </div>
            </fieldset>

            {/* Full Name */}

            <div className="mt-6">
              <label htmlFor="full_name" className={labelClass}>
                Full name
              </label>

              <input
                id="full_name"
                name="full_name"
                type="text"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                autoComplete="name"
                maxLength={100}
                required
                className={inputClass}
              />
            </div>

            {/* University Email */}

            <div className="mt-5">
              <label htmlFor="email" className={labelClass}>
                University email
              </label>

              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your university email"
                autoComplete="email"
                maxLength={150}
                required
                className={inputClass}
              />
            </div>

            {/* Student ID */}

            <div className="mt-5">
              <label htmlFor="university_id" className={labelClass}>
                Student ID
              </label>

              <input
                id="university_id"
                name="university_id"
                type="text"
                value={formData.university_id}
                onChange={handleChange}
                placeholder="e.g. 2026-1-60-001"
                maxLength={30}
                required
                className={inputClass}
              />
            </div>

            {/* Password and Confirm Password */}

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {/* Password */}

              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className={`${inputClass} pr-16`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute inset-y-0 right-0 px-4 text-sm font-medium text-[#0b766e]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}

              <div>
                <label htmlFor="confirmPassword" className={labelClass}>
                  Confirm password
                </label>

                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    required
                    className={`${inputClass} pr-16`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                    className="absolute inset-y-0 right-0 px-4 text-sm font-medium text-[#0b766e]"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            </div>

            {/* Password Requirements */}

            <p className="mt-3 text-xs leading-relaxed text-[#526e70]">
              Use 8+ characters, including a number and a symbol.
            </p>

            {/* Account-use Acknowledgment */}

            <label className="mt-7 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#526e70]">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(event) => setAgreed(event.target.checked)}
                required
                className="mt-0.5 size-[18px] shrink-0 accent-[#0b766e]"
              />

              <span>
                I understand that this account is intended for university lab
                and equipment bookings.
              </span>
            </label>

            {/* Information Message */}

            {notice && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-[#d5e4df] bg-[#f1f6f4] p-3 text-sm leading-relaxed text-[#526e70]"
              >
                {notice}
              </div>
            )}

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Success Message */}

            {success && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
              >
                <p>{success}</p>

                <Link
                  to="/login"
                  className="mt-3 inline-block font-semibold underline"
                >
                  Continue to login →
                </Link>
              </div>
            )}

            {/* Create Account Button */}

            <button
              type="submit"
              disabled={loading || Boolean(success)}
              className="mt-7 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-[#0b766e] text-sm font-semibold text-white transition hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Creating account..."
                : success
                  ? "Account created"
                  : "Create account →"}
            </button>

            {/* Administrator Note */}

            <p className="mt-5 text-center text-xs leading-relaxed text-[#526e70]">
              Administrator access is assigned by your university.
            </p>
          </form>

          {/* Login Link */}

          <div className="mt-6 border-t border-[#d5e4df] pt-6 text-center">
            <p className="text-sm text-[#526e70]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#0b766e] hover:underline"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
