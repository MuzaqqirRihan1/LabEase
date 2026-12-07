import { Link } from "react-router";

const features = [
  {
    number: "01",
    title: "Find the right space",
    description:
      "Discover university laboratories and check availability before planning your session.",
    action: "Browse labs",
    to: "/login",
  },
  {
    number: "02",
    title: "Book with confidence",
    description:
      "Choose a time slot and reserve your space without conflicting reservations.",
    action: "See how booking works",
    href: "#how-it-works",
  },
  {
    number: "03",
    title: "Get the tools you need",
    description:
      "Explore shared equipment and coordinate the resources your work depends on.",
    action: "Explore equipment",
    to: "/login",
  },
];

const steps = [
  {
    title: "Discover",
    description:
      "Browse labs and equipment, then find the right fit for your session.",
  },
  {
    title: "Reserve",
    description: "Select your date and time, and submit your booking request.",
  },
  {
    title: "Stay on track",
    description:
      "Check your booking status and manage your upcoming reservations.",
  },
];

const roles = [
  {
    role: "Students",
    title: "Make room for your ideas.",
    description:
      "Find a space for practical coursework, projects, and collaborative learning.",
    points: [
      "Discover available laboratories",
      "Reserve labs and equipment",
      "Track your booking requests",
    ],
  },
  {
    role: "Teachers",
    title: "Focus on the teaching.",
    description:
      "Coordinate practical sessions and access the resources your classes need.",
    points: [
      "Plan laboratory sessions",
      "Check resource availability",
      "Manage teaching reservations",
    ],
  },
  {
    role: "Administrators",
    title: "Keep the campus moving.",
    description:
      "Bring laboratory schedules and shared resources into one organized view.",
    points: [
      "Review booking requests",
      "Manage labs and equipment",
      "Monitor resource utilization",
    ],
  },
];

const container = "mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-[72px]";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b766e] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#095e58] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0b766e]";

const secondary =
  "inline-flex items-center justify-center rounded-lg border border-[#e0e8e5] bg-white px-6 py-3.5 text-sm font-semibold text-[#142b2d] transition hover:bg-[#e8f4ef]";

const eyebrow = "text-xs font-semibold uppercase tracking-wide text-[#0b766e]";

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

// Static workspace preview
function WorkspacePreview() {
  const labs = [
    {
      code: "CL",
      title: "Computer Lab",
      detail: "Programming & software development",
      note: "30 workstations",
    },
    {
      code: "EL",
      title: "Electronics Lab",
      detail: "Circuits, testing & hands-on learning",
      note: "Lab equipment",
    },
  ];

  return (
    <div
      className="relative mx-auto w-full max-w-[640px] pb-12 sm:pb-16"
      aria-label="Illustrative student workspace preview"
    >
      <div className="overflow-hidden rounded-2xl border border-[#e0e8e5] bg-white shadow-sm">
        {/* Workspace Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#e0e8e5] px-4 py-4 sm:px-5">
          <span className="text-base font-bold text-[#0b766e]">LabEase</span>

          <span className="rounded-full bg-[#f1f6f4] px-3 py-1.5 text-[10px] text-[#647876]">
            Student workspace
          </span>
        </div>

        <div className="grid sm:grid-cols-[130px_minmax(0,1fr)] lg:grid-cols-[140px_minmax(0,1fr)]">
          {/* Workspace Sidebar */}
          <div className="hidden flex-col gap-3 bg-[#f1f6f4] px-3 py-6 text-xs text-[#647876] sm:flex">
            <span className="px-2 text-[9px] font-semibold uppercase">
              Workspace
            </span>

            <span className="rounded-md bg-[#d5f3e7] px-2 py-2.5 font-semibold text-[#0b766e]">
              Find a lab
            </span>

            <span className="px-2 py-2">Equipment</span>

            <span className="px-2 py-2">My bookings</span>

            <span className="mt-auto px-2 pt-20">Help &amp; support</span>
          </div>

          {/* Workspace Content */}
          <div className="min-w-0 p-4 sm:p-5">
            <h2 className="text-xl font-bold tracking-tight">
              Find your next workspace
            </h2>

            <p className="mt-1 text-xs text-[#647876]">
              Choose a lab that fits your next session.
            </p>

            <div className="mt-4 rounded-md border border-[#e0e8e5] p-3 text-[11px] text-[#647876]">
              Search labs, equipment, or building...
            </div>

            {/* Lab Filters */}
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-semibold">
              {["All labs", "Computer", "Electronics"].map((label, index) => (
                <span
                  key={label}
                  className={`rounded-full px-3 py-1.5 ${
                    index === 0
                      ? "bg-[#0b766e] text-white"
                      : "bg-[#f1f6f4] text-[#647876]"
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>

            <div className="mb-2 mt-5 flex flex-wrap items-center justify-between gap-1 text-[9px] text-[#647876]">
              <span className="font-semibold uppercase">Available spaces</span>

              <span>Illustrative availability</span>
            </div>

            {/* Lab Cards */}
            <div className="space-y-2 pb-6">
              {labs.map((lab, index) => (
                <div
                  key={lab.code}
                  className="flex items-center gap-2 rounded-lg border border-[#e0e8e5] p-2.5 sm:gap-3 sm:p-3"
                >
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-[#0b766e] ${
                      index ? "bg-[#d5f3e7]" : "bg-[#f1f6f4]"
                    }`}
                  >
                    {lab.code}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold sm:text-sm">{lab.title}</p>

                    <p className="mt-1 text-[10px] leading-snug text-[#647876]">
                      {lab.detail}
                    </p>

                    <p className="mt-1 text-[9px] text-[#647876]">{lab.note}</p>
                  </div>

                  <span className="shrink-0 rounded-full bg-[#d5f3e7] px-2 py-1 text-[9px] font-semibold text-[#0b766e] sm:px-3">
                    Available
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Booking Confirmation */}
      <div className="absolute bottom-1 right-3 flex w-[78%] max-w-[360px] items-start gap-3 rounded-xl border border-[#e0e8e5] bg-white p-4 shadow-sm sm:right-6 sm:p-5">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#d5f3e7] font-bold text-[#0b766e]"
          aria-hidden="true"
        >
          ✓
        </span>

        <div>
          <p className="text-sm font-bold sm:text-base">
            Your space, reserved.
          </p>

          <p className="mt-1 text-xs text-[#647876]">
            No overlaps. No back-and-forth.
          </p>
        </div>
      </div>
    </div>
  );
}

// Main Landing Page
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#142b2d] [font-family:Inter,'Segoe_UI',sans-serif] selection:bg-[#d5f3e7]">
      {/* ================= NAVIGATION ================= */}

      <header className="border-b border-[#e0e8e5] bg-white">
        <nav
          aria-label="Main navigation"
          className={`${container} flex min-h-24 flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4`}
        >
          <Link to="/" className="text-2xl font-bold tracking-tight">
            LabEase
          </Link>

          <div className="order-3 flex w-full flex-wrap gap-x-6 gap-y-2 text-sm text-[#647876] md:order-none md:w-auto lg:gap-12">
            <a href="#features" className="hover:text-[#0b766e]">
              Labs &amp; equipment
            </a>

            <a href="#how-it-works" className="hover:text-[#0b766e]">
              How it works
            </a>

            <a href="#roles" className="hover:text-[#0b766e]">
              For your role
            </a>
          </div>

          <div className="flex items-center gap-4 sm:gap-8">
            <Link
              to="/login"
              className="text-sm font-semibold hover:text-[#0b766e]"
            >
              Log in
            </Link>

            <Link to="/register" className={primary}>
              Get started <Arrow />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* ================= HERO SECTION ================= */}

        <section className="bg-[#f1f6f4]">
          <div
            className={`${container} grid items-start gap-12 py-16 lg:grid-cols-2 lg:gap-12 lg:py-[76px]`}
          >
            <div>
              <p className="inline-flex w-full max-w-[270px] justify-center rounded-full bg-[#d5f3e7] px-4 py-1.5 text-xs font-semibold text-[#0b766e]">
                Built to simplify things
              </p>

              <h1 className="mt-8 text-[clamp(2.55rem,4.1vw,4rem)] font-bold leading-[1.08] tracking-[-0.035em]">
                Less booking hassle.
                <br />
                More breakthroughs.
              </h1>

              <p className="mt-8 max-w-[530px] text-lg leading-relaxed text-[#647876]">
                Your next great idea needs the right space. Find a lab, reserve
                equipment, and manage every booking in one place.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/login" className={primary}>
                  Find a lab <Arrow />
                </Link>

                <Link to="/login" className={secondary}>
                  Explore equipment
                </Link>
              </div>

              <p className="mt-5 text-sm text-[#647876]">
                For students, teachers, and administrators.
              </p>

              <div className="mt-9 max-w-[510px] border-t border-[#dce7e2] pt-7">
                <p className={eyebrow}>One campus. One connected system.</p>

                <div className="mt-4 flex flex-wrap gap-x-12 gap-y-2 font-medium">
                  <span>Clear availability</span>
                  <span>Conflict-free booking</span>
                </div>
              </div>
            </div>

            <WorkspacePreview />
          </div>
        </section>

        {/* ================= PURPOSE SECTION ================= */}

        <section className={container}>
          <div className="grid items-center gap-3 border-b border-[#e0e8e5] py-10 md:grid-cols-[1.35fr_1fr]">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              A better way to share campus resources.
            </h2>

            <p className="leading-relaxed text-[#647876]">
              One place to discover. One schedule to trust.
              <br />
              Less paperwork for everyone.
            </p>
          </div>
        </section>

        {/* ================= FEATURES SECTION ================= */}

        <section
          id="features"
          className={`${container} scroll-mt-8 py-16 lg:py-[76px]`}
        >
          <p className={eyebrow}>A more connected campus</p>

          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-[42px]">
            Everything your lab day needs.
          </h2>

          <p className="mt-3 text-[#647876]">
            From the first search to the final session, keep resources and
            reservations in sync.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="flex min-h-[270px] flex-col rounded-xl bg-[#f1f6f4] p-7"
              >
                <span className="w-fit rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0b766e]">
                  {feature.number}
                </span>

                <h3 className="mt-7 text-xl font-bold">{feature.title}</h3>

                <p className="mt-3 text-sm leading-relaxed text-[#647876]">
                  {feature.description}
                </p>

                <div className="mt-auto pt-8 text-sm font-semibold text-[#0b766e]">
                  {feature.href ? (
                    <a href={feature.href} className="hover:underline">
                      {feature.action} <Arrow />
                    </a>
                  ) : (
                    <Link to={feature.to} className="hover:underline">
                      {feature.action} <Arrow />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ================= HOW IT WORKS ================= */}

        <section
          id="how-it-works"
          className="scroll-mt-0 bg-[#102c2e] text-white"
        >
          <div
            className={`${container} grid gap-12 py-16 lg:grid-cols-2 lg:gap-16 lg:py-[72px]`}
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#d4ef9c]">
                From plan to practice
              </p>

              <h2 className="mt-5 max-w-[470px] text-4xl font-semibold leading-tight tracking-tight sm:text-[44px]">
                Your next session,
                <br />
                sorted in three steps.
              </h2>

              <p className="mt-6 max-w-xs leading-relaxed text-[#a7c3c2]">
                Less coordination. More time for the work that matters.
              </p>

              <Link
                to="/login"
                className="mt-8 inline-flex items-center gap-3 rounded-lg bg-[#d4ef9c] px-8 py-3.5 text-sm font-semibold text-[#142b2d] hover:bg-[#e2f6b9]"
              >
                Start a booking <Arrow />
              </Link>
            </div>

            <ol className="divide-y divide-[#2c494b]">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="flex gap-5 py-5 first:pt-0 last:pb-0"
                >
                  <span className="h-fit rounded-full bg-[#24494a] px-3 py-1.5 text-xs font-semibold text-[#d4ef9c]">
                    0{index + 1}
                  </span>

                  <div>
                    <h3 className="text-xl font-semibold">{step.title}</h3>

                    <p className="mt-2 max-w-[320px] text-sm leading-relaxed text-[#a7c3c2]">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ================= USER ROLES ================= */}

        <section
          id="roles"
          className={`${container} scroll-mt-8 py-16 lg:py-[76px]`}
        >
          <p className={eyebrow}>One platform. Every perspective.</p>

          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-[42px]">
            Built for the people behind the progress.
          </h2>

          <p className="mt-3 text-[#647876]">
            The right access and tools for every member of your university.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {roles.map((role, index) => (
              <article
                key={role.role}
                className={`flex min-h-[295px] flex-col rounded-xl border border-[#e0e8e5] p-6 sm:p-7 ${
                  index === 2 ? "bg-[#f1f6f4]" : "bg-white"
                }`}
              >
                <p className={eyebrow}>{role.role}</p>

                <h3 className="mt-5 text-xl font-bold">{role.title}</h3>

                <p className="mt-3 text-sm leading-relaxed text-[#647876]">
                  {role.description}
                </p>

                <ul className="mt-auto space-y-2 pt-7 text-sm">
                  {role.points.map((point) => (
                    <li key={point} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="font-bold text-[#0b766e]"
                      >
                        ✓
                      </span>

                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* ================= CALL TO ACTION ================= */}

        <section className="bg-[#d5f3e7]">
          <div
            className={`${container} flex flex-col items-start justify-between gap-8 py-14 md:flex-row md:items-center lg:py-[64px]`}
          >
            <div>
              <p className="inline-flex rounded-full bg-white px-5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#0b766e]">
                Less friction. More possibility.
              </p>

              <h2 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Your next lab session
                <br />
                starts here.
              </h2>

              <p className="mt-4 text-[#647876]">
                Find the space and equipment to bring your work to life.
              </p>
            </div>

            <div className="w-full max-w-[250px] text-center">
              <Link to="/register" className={`${primary} w-full`}>
                Get started <Arrow />
              </Link>

              <Link
                to="/login"
                className="mt-4 block text-xs text-[#647876] hover:underline"
              >
                Log in with your university account
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}

      <footer className="bg-[#102c2e] text-white">
        <div className={`${container} pt-14 pb-8`}>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_0.8fr_0.8fr]">
            {/* Footer Branding */}
            <div>
              <Link to="/" className="text-3xl font-bold">
                LabEase
              </Link>

              <p className="mt-4 text-sm leading-relaxed text-[#a7c3c2]">
                Better access. Better utilization.
                <br />A smarter university laboratory experience.
              </p>
            </div>

            {/* Footer Navigation */}
            <div>
              <p className="text-xs font-semibold uppercase text-[#a7c3c2]">
                Explore
              </p>

              <div className="mt-5 grid gap-3 text-sm">
                <Link to="/login" className="hover:underline">
                  Laboratories
                </Link>

                <Link to="/login" className="hover:underline">
                  Equipment
                </Link>

                <a href="#how-it-works" className="hover:underline">
                  How it works
                </a>
              </div>
            </div>

            {/* Project Information */}
          </div>
        </div>
      </footer>
    </div>
  );
}
