// Small display helpers shared by components.

// "Priya Nair" -> "PN" for avatar circles
export function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// Pick a stable colour from the name, so each person keeps their colour.
// Muted, desaturated tones — like Attio/Linear avatars, not candy colours.
const COLORS = ["#5b6b5a", "#7a5c48", "#4f6172", "#6e5a6e", "#71684a", "#4a6b66"];
export function avatarColor(name: string): string {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return COLORS[sum % COLORS.length];
}

// "2026-12-21T10:30:00Z" -> "21 Dec, 4:00 pm"
export function formatDate(value: string): string {
  const date = new Date(value);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) +
    ", " +
    date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

// "2026-12-21T10:30:00Z" -> "2h ago" / "3d ago" (lists read faster this way)
export function relativeTime(value: string): string {
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function statusLabel(status: string): string {
  return status.replace("_", " ");
}
