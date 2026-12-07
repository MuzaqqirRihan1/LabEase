import { useEffect, useState } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import AdminLayout from "../../layouts/AdminLayout";
import useAuth from "../../hooks/useAuth";
import { getAnalytics } from "../../services/adminExtras.service";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);
const card = "rounded-xl border border-[#dce5e2] bg-white p-5";
function dateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function AdminAnalytics() {
  const { token } = useAuth();
  const [to, setTo] = useState(dateString(new Date()));
  const [from, setFrom] = useState(
    dateString(new Date(Date.now() - 29 * 86400000)),
  );
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getAnalytics(token, from, to, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, from, to, reload]);
  const summary = data?.summary || {};
  const resourceChart = {
    labels: (data?.most_used_resources || []).map((r) => r.name),
    datasets: [
      {
        label: "Bookings",
        data: (data?.most_used_resources || []).map((r) =>
          Number(r.booking_count),
        ),
        backgroundColor: "#0b766e",
        borderRadius: 6,
      },
    ],
  };
  const dayChart = {
    labels: (data?.busiest_days || []).map((d) =>
      new Date(`${d.day}T00:00:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      }),
    ),
    datasets: [
      {
        label: "Bookings",
        data: (data?.busiest_days || []).map((d) => Number(d.bookings)),
        backgroundColor: "#8ab8a5",
        borderRadius: 5,
      },
    ],
  };
  const statusChart = {
    labels: ["Approved", "Pending", "Completed", "No-show", "Cancelled"],
    datasets: [
      {
        data: [
          summary.approved_bookings,
          summary.pending_bookings,
          summary.completed_bookings,
          summary.no_show_bookings,
          summary.cancelled_bookings,
        ].map(Number),
        backgroundColor: [
          "#0b766e",
          "#d6ad58",
          "#5b9bd5",
          "#bd6b6b",
          "#a8b9bc",
        ],
        borderWidth: 0,
      },
    ],
  };
  return (
    <AdminLayout pageTitle="Usage analytics">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Usage analytics</h2>
            <p className="mt-2 text-sm text-[#647876]">
              Resource demand, busiest days and booking outcomes.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-[#647876]">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 block rounded-lg border border-[#dce5e2] p-2 text-sm text-[#142b2d]"
              />
            </label>
            <label className="text-xs text-[#647876]">
              To
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 block rounded-lg border border-[#dce5e2] p-2 text-sm text-[#142b2d]"
              />
            </label>
            <button
              onClick={() => setReload((v) => v + 1)}
              className="rounded-lg bg-[#0b766e] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Refresh
            </button>
          </div>
        </div>
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}
        {loading ? (
          <div className={card}>Loading analytics...</div>
        ) : (
          data && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {[
                  ["Total bookings", summary.total_bookings],
                  ["Approved", summary.approved_bookings],
                  ["Pending", summary.pending_bookings],
                  ["Completed", summary.completed_bookings],
                  ["Booked hours", summary.booked_hours],
                ].map(([label, value]) => (
                  <article key={label} className={card}>
                    <p className="text-xs text-[#647876]">{label}</p>
                    <p className="mt-2 text-3xl font-bold">
                      {Number(value || 0).toLocaleString()}
                    </p>
                  </article>
                ))}
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <article className={card}>
                  <h3 className="font-semibold">Most-used resources</h3>
                  <p className="mb-4 mt-1 text-xs text-[#647876]">
                    Top five resources by confirmed bookings
                  </p>
                  {data.most_used_resources.length ? (
                    <Bar
                      data={resourceChart}
                      options={{
                        responsive: true,
                        plugins: { legend: { display: false } },
                        scales: {
                          y: { beginAtZero: true, ticks: { precision: 0 } },
                        },
                      }}
                    />
                  ) : (
                    <p className="py-10 text-center text-sm text-[#647876]">
                      No confirmed resource usage in this period.
                    </p>
                  )}
                </article>
                <article className={card}>
                  <h3 className="font-semibold">Booking outcomes</h3>
                  <p className="mb-4 mt-1 text-xs text-[#647876]">
                    Status distribution for selected period
                  </p>
                  <div className="mx-auto max-w-[330px]">
                    <Doughnut
                      data={statusChart}
                      options={{
                        responsive: true,
                        plugins: { legend: { position: "bottom" } },
                      }}
                    />
                  </div>
                </article>
                <article className={card}>
                  <h3 className="font-semibold">Busiest days</h3>
                  <p className="mb-4 mt-1 text-xs text-[#647876]">
                    Confirmed reservations by booking date
                  </p>
                  {data.busiest_days.length ? (
                    <Bar
                      data={dayChart}
                      options={{
                        responsive: true,
                        plugins: { legend: { display: false } },
                        scales: {
                          y: { beginAtZero: true, ticks: { precision: 0 } },
                        },
                      }}
                    />
                  ) : (
                    <p className="py-10 text-center text-sm text-[#647876]">
                      No bookings in this period.
                    </p>
                  )}
                </article>
                <article className={card}>
                  <h3 className="font-semibold">Busiest hours</h3>
                  <p className="mb-4 mt-1 text-xs text-[#647876]">
                    Reservation start times, Dhaka time
                  </p>
                  <div className="space-y-3">
                    {[...(data.busiest_hours || [])]
                      .sort((a, b) => Number(b.bookings) - Number(a.bookings))
                      .slice(0, 6)
                      .map((hour) => {
                        const value = Number(hour.hour);
                        const label = `${String(value).padStart(2, "0")}:00–${String((value + 1) % 24).padStart(2, "0")}:00`;
                        return (
                          <div
                            key={hour.hour}
                            className="flex items-center justify-between border-b border-[#edf1ef] pb-2"
                          >
                            <span className="text-sm font-medium">{label}</span>
                            <span className="text-sm font-bold">
                              {hour.bookings} bookings
                            </span>
                          </div>
                        );
                      })}
                    {!(data.busiest_hours || []).length && (
                      <p className="text-sm text-[#647876]">
                        No usage data for this period.
                      </p>
                    )}
                  </div>
                </article>
                <article className={card}>
                  <h3 className="font-semibold">Least-used resources</h3>
                  <p className="mb-4 mt-1 text-xs text-[#647876]">
                    Resources with lowest recorded confirmed usage
                  </p>
                  <div className="space-y-3">
                    {data.least_used_resources.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-3 border-b border-[#edf1ef] pb-3"
                      >
                        <div>
                          <p className="text-sm font-semibold">{r.name}</p>
                          <p className="text-xs text-[#647876]">
                            {r.resource_type} ·{" "}
                            {r.location || "Location not set"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold">{r.booking_count}</p>
                          <p className="text-[10px] text-[#647876]">bookings</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </div>
              <article className={`${card} overflow-x-auto`}>
                <h3 className="font-semibold">Resource utilization detail</h3>
                <table className="mt-4 w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[#dce5e2] text-xs text-[#647876]">
                    <tr>
                      <th className="py-3">Resource</th>
                      <th>Type</th>
                      <th>Bookings</th>
                      <th>Booked hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.resource_usage.map((r) => (
                      <tr key={r.id} className="border-b border-[#edf1ef]">
                        <td className="py-3 font-medium">{r.name}</td>
                        <td className="capitalize">{r.resource_type}</td>
                        <td>{r.booking_count}</td>
                        <td>{r.booked_hours}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
            </>
          )
        )}
      </div>
    </AdminLayout>
  );
}
