import { Stats } from "../types";

interface Props {
  stats: Stats | null;
  onPickStatus: (status: string) => void;
}

// One slim summary strip instead of five big cards — real CRMs
// (Attio, Linear) keep numbers quiet and let the list do the talking.
// Clicking a number filters the list.
export default function StatsCards({ stats, onPickStatus }: Props) {
  if (!stats) return null;

  const items = [
    { label: "Total", value: stats.total, status: "", dot: "#9ca3af" },
    { label: "Open", value: stats.open, status: "open", dot: "#d97706" },
    { label: "In progress", value: stats.in_progress, status: "in_progress", dot: "#2563eb" },
    { label: "Resolved", value: stats.resolved, status: "resolved", dot: "#059669" },
    { label: "Urgent & open", value: stats.urgent_open, status: "open", dot: "#dc2626" },
  ];

  return (
    <section className="summary-strip">
      {items.map((item) => (
        <button
          key={item.label}
          className="summary-item"
          onClick={() => onPickStatus(item.status)}
        >
          <span className="dot" style={{ background: item.dot }} />
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </button>
      ))}
    </section>
  );
}
