export default function Icon({ name, size = 20 }) {
  const paths = {
    dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",

    building:
      "M4 21h16 M6 21V3h12v18 M9 7h1 M14 7h1 M9 11h1 M14 11h1 M9 15h1 M14 15h1 M10 21v-3h4v3",

    monitor: "M3 4h18v13H3z M8 21h8 M12 17v4",

    calendar: "M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M8 14h3",

    clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2",

    check: "M5 12l4 4L19 6",

    search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6",

    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",

    plus: "M12 5v14 M5 12h14",

    logout: "M10 3H4v18h6 M9 12h12 M17 8l4 4-4 4",

    help: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M9 9a3 3 0 1 1 4 3v2 M13 17h.01",

    bolt: "M13 2L4 14h7l-1 8 10-12h-8z",

    network: "M9 2h6v6H9z M2 16h6v6H2z M16 16h6v6h-6z M12 8v4 M5 16v-4h14v4",

    grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",

    list: "M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1",

    chevron: "M6 9l6 6 6-6",

    filter: "M4 4h16l-6 8v6l-4 2v-8z",

    location:
      "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z M12 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6",

    users:
      "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M22 21v-2a4 4 0 0 0-3-4 M17 3a4 4 0 0 1 0 8",
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.check} />
    </svg>
  );
}
