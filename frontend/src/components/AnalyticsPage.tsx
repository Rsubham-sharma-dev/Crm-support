import { Bar } from "react-chartjs-2";
import { Chart, registerables } from "chart.js";
import { Stats } from "../types";

Chart.register(...registerables);

const statusColors = ["#4f46e5", "#f97316", "#10b981", "#6b7280", "#8b5cf7"];

export default function AnalyticsPage({ stats, user }: { stats: Stats | null; user: any }) {
  if (!stats) {
    return <p className="muted">Loading analytics...</p>;
  }

  if (user?.role !== "superadmin" && user?.role !== "admin") {
    return null;
  }

  const data = {
    labels: ["Total", "Open", "In Progress", "Resolved", "Closed"],
    datasets: [
      {
        label: "Tickets",
        data: [stats.total, stats.open, stats.in_progress, stats.resolved, stats.closed],
        backgroundColor: statusColors,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        beginAtZero: true,
        display: true,
        grid: { drawBorder: false, color: "rgba(0, 0, 0, 0.05)" },
        ticks: { color: "var(--muted)", font: { size: 12 } },
      },
    },
    maintainAspectRatio: false,
  };

  return (
    <div className="analytics-page">
      <section className="summary-strip">
        {[
          { label: "Total", value: stats.total, color: "#9ca3af" },
          { label: "Open", value: stats.open, color: "#f97316" },
          { label: "In Progress", value: stats.in_progress, color: "#10b981" },
          { label: "Resolved", value: stats.resolved, color: "#6b7280" },
          { label: "Closed", value: stats.closed, color: "#8b5cf7" },
        ].map((item) => (
          <button
            key={item.label}
            className="summary-item"
          >
            <span className="dot" style={{ background: item.color }} />
            <strong>{item.value}</strong>
            <span>{item.label}</span>
          </button>
        ))}
      </section>
      <div style={{ maxHeight: 420, width: "100%" }}>
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}